const express = require('express');
const pool = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { v4: uuidv4 } = require('uuid');
const { emitToRole, emitToUser } = require('../config/socket');

const router = express.Router();

// Submit new application (Vendor only)
router.post('/', authenticateToken, requireRole(['vendor']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { catchment_area_id, business_name, what_to_sell, payment_ticket_number, is_renewal, original_application_id } = req.body;
    const userId = req.user.id;

    console.log('Application submission data:', { catchment_area_id, business_name, what_to_sell, payment_ticket_number, userId });

    // Verify payment ticket
    if (!payment_ticket_number) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Payment ticket number is required' });
    }

    // Get vendor ID from user ID first
    const vendorResult = await client.query(
      'SELECT id FROM vendors WHERE user_id = $1',
      [userId]
    );

    if (vendorResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const vendorId = vendorResult.rows[0].id;
    console.log('Found vendor ID:', vendorId);

    // Check if ticket exists and belongs to this vendor
    const ticketResult = await client.query(
      `SELECT p.* FROM payments p
       WHERE p.ticket_number = $1 AND p.vendor_id = $2 AND p.payment_status = 'completed'`,
      [payment_ticket_number, vendorId]
    );

    if (ticketResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid ticket number or payment not completed' });
    }

    // Check if ticket has already been used
    const usedTicketCheck = await client.query(
      'SELECT id FROM vendor_applications WHERE payment_ticket_number = $1',
      [payment_ticket_number]
    );

    if (usedTicketCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'This ticket has already been used for an application' });
    }

    // Validate catchment_area_id is a valid UUID
    if (!catchment_area_id || !catchment_area_id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Invalid catchment area selected' });
    }

    // Verify catchment area exists
    const areaCheck = await client.query(
      'SELECT id FROM catchment_areas WHERE id = $1',
      [catchment_area_id]
    );

    if (areaCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Selected catchment area does not exist' });
    }

    // Create application
    const applicationResult = await client.query(
      `INSERT INTO vendor_applications (vendor_id, catchment_area_id, business_name, what_to_sell, status, payment_ticket_number, payment_receipt_url, is_renewal, original_application_id)
       VALUES ($1, $2, $3, $4, 'pending', $5, $6, $7, $8) RETURNING *`,
      [vendorId, catchment_area_id, business_name, what_to_sell, payment_ticket_number, ticketResult.rows[0].receipt_filename, is_renewal || false, original_application_id || null]
    );

    console.log('Application created:', applicationResult.rows[0]);

    await client.query('COMMIT');

    // Get application with related data for real-time update
    const fullApplicationResult = await pool.query(
      `SELECT va.*, ca.name as catchment_area_name, ca.description as catchment_area_description,
              u.full_name as vendor_name, u.email as vendor_email, v.business_name as vendor_business_name
       FROM vendor_applications va
       JOIN vendors v ON va.vendor_id = v.id
       JOIN users u ON v.user_id = u.id
       JOIN catchment_areas ca ON va.catchment_area_id = ca.id
       WHERE va.id = $1`,
      [applicationResult.rows[0].id]
    );

    const applicationData = fullApplicationResult.rows[0];
    console.log('Full application data:', applicationData);

    // Emit real-time notification to admins
    if (emitToRole) {
      emitToRole('admin', 'new-application', applicationData);
      console.log('Emitted new-application event to admins');
    }

    res.status(201).json({
      message: 'Application submitted successfully',
      application: applicationData
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Submit application error:', error);
    res.status(500).json({ error: 'Failed to submit application' });
  } finally {
    client.release();
  }
});

// Get all applications (Admin only)
router.get('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let queryParams = [limit, offset];
    
    if (status && ['pending', 'approved', 'disapproved'].includes(status)) {
      whereClause = 'WHERE va.status = $3';
      queryParams.push(status);
    }

    const result = await pool.query(
      `SELECT va.*, ca.name as catchment_area_name, ca.description as catchment_area_description,
              u.full_name as vendor_name, u.email as vendor_email, v.business_name as vendor_business_name
       FROM vendor_applications va
       JOIN vendors v ON va.vendor_id = v.id
       JOIN users u ON v.user_id = u.id
       JOIN catchment_areas ca ON va.catchment_area_id = ca.id
       ${whereClause}
       ORDER BY va.created_at DESC
       LIMIT $1 OFFSET $2`,
      queryParams
    );

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM vendor_applications va ${whereClause}`,
      status ? [status] : []
    );

    console.log(`Admin fetched ${result.rows.length} applications`);

    res.json({
      applications: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    });

  } catch (error) {
    console.error('Fetch all applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Get vendor's applications
router.get('/my-applications', authenticateToken, requireRole(['vendor']), async (req, res) => {
  try {
    const userId = req.user.id;
    console.log('Fetching applications for user ID:', userId);

    const result = await pool.query(
      `SELECT va.*, ca.name as catchment_area_name, ca.description as catchment_area_description
       FROM vendor_applications va
       JOIN vendors v ON va.vendor_id = v.id
       JOIN catchment_areas ca ON va.catchment_area_id = ca.id
       WHERE v.user_id = $1
       ORDER BY va.created_at DESC`,
      [userId]
    );

    console.log(`Vendor fetched ${result.rows.length} applications`);

    res.json({ applications: result.rows });

  } catch (error) {
    console.error('Fetch vendor applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications' });
  }
});

// Update application status (Admin only)
router.patch('/:id/status', authenticateToken, requireRole(['admin']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;
    const { action, admin_comment } = req.body;
    const adminId = req.user.id;

    console.log('Updating application status:', { id, action, admin_comment });

    // Get application
    const applicationResult = await client.query(
      'SELECT * FROM vendor_applications WHERE id = $1',
      [id]
    );

    if (applicationResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Application not found' });
    }

    const application = applicationResult.rows[0];

    if (application.status !== 'pending') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Only pending applications can be updated' });
    }

    let updateData = {
      status: action === 'approve' ? 'approved' : 'disapproved',
      admin_comment: admin_comment || null
    };

    // If approving, generate ticket number and expiry date
    if (action === 'approve') {
      const ticketNumber = `UNILAG-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`;
      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 1); // 1 year validity

      updateData.ticket_number = ticketNumber;
      updateData.expiry_date = expiryDate.toISOString().split('T')[0];
    }

    // Update application
    const updatedApplication = await client.query(
      `UPDATE vendor_applications 
       SET status = $1, admin_comment = $2, ticket_number = $3, expiry_date = $4, updated_at = CURRENT_TIMESTAMP
       WHERE id = $5 RETURNING *`,
      [updateData.status, updateData.admin_comment, updateData.ticket_number, updateData.expiry_date, id]
    );

    // Create notification for vendor
    const vendorResult = await client.query(
      'SELECT user_id FROM vendors WHERE id = $1',
      [application.vendor_id]
    );

    if (vendorResult.rows.length > 0) {
      const notificationTitle = action === 'approve' ? 'Application Approved' : 'Application Disapproved';
      const notificationMessage = action === 'approve' 
        ? `Your application has been approved. Ticket number: ${updateData.ticket_number}`
        : `Your application has been disapproved. ${admin_comment || ''}`;

      await client.query(
        `INSERT INTO notifications (user_id, type, title, message, priority)
         VALUES ($1, $2, $3, $4, $5)`,
        [vendorResult.rows[0].user_id, 'application_update', notificationTitle, notificationMessage, 'high']
      );

      // Emit real-time notification to vendor
      if (emitToUser) {
        emitToUser(vendorResult.rows[0].user_id, 'application-status-update', {
          application_id: id,
          status: updateData.status,
          ticket_number: updateData.ticket_number,
          admin_comment: updateData.admin_comment,
          title: notificationTitle,
          message: notificationMessage
        });
        console.log('Emitted status update to vendor:', vendorResult.rows[0].user_id);
      }
    }

    // Emit real-time update to admins
    if (emitToRole) {
      emitToRole('admin', 'application-updated', updatedApplication.rows[0]);
      console.log('Emitted application-updated to admins');
    }

    await client.query('COMMIT');

    res.json({
      message: `Application ${action}d successfully`,
      application: updatedApplication.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Update application status error:', error);
    res.status(500).json({ error: 'Failed to update application status' });
  } finally {
    client.release();
  }
});

// Get application statistics (Admin only)
router.get('/stats/overview', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_applications,
        COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_applications,
        COUNT(CASE WHEN status = 'approved' THEN 1 END) as approved_applications,
        COUNT(CASE WHEN status = 'disapproved' THEN 1 END) as disapproved_applications
      FROM vendor_applications
    `);

    res.json({ stats: stats.rows[0] });

  } catch (error) {
    console.error('Fetch application stats error:', error);
    res.status(500).json({ error: 'Failed to fetch application statistics' });
  }
});

module.exports = router;