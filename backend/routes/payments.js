const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Generate payment ticket for application fee (Vendor only)
router.post('/generate-ticket', authenticateToken, requireRole(['vendor']), async (req, res) => {
  try {
    const userId = req.user.id;
    const amount = 50000; // Standard application fee

    // Get vendor ID
    const vendorResult = await pool.query(
      'SELECT id FROM vendors WHERE user_id = $1',
      [userId]
    );

    if (vendorResult.rows.length === 0) {
      return res.status(404).json({ error: 'Vendor profile not found' });
    }

    const vendorId = vendorResult.rows[0].id;

    // Generate RRR and ticket number
    const rrr = 'RRR' + Date.now().toString().slice(-9);
    const ticketNumber = 'TKT' + Date.now().toString().slice(-9);

    // Create payment record
    const paymentResult = await pool.query(
      `INSERT INTO payments (vendor_id, amount, rrr_reference, ticket_number, payment_type, purpose)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [vendorId, amount, rrr, ticketNumber, 'initial', 'application_fee']
    );

    res.json({
      message: 'Payment ticket generated successfully',
      payment: paymentResult.rows[0],
      rrr_reference: rrr,
      ticket_number: ticketNumber,
      amount: amount
    });

  } catch (error) {
    console.error('Generate payment ticket error:', error);
    res.status(500).json({ error: 'Failed to generate payment ticket' });
  }
});

// Verify ticket number (Vendor only)
router.get('/verify-ticket/:ticketNumber', authenticateToken, requireRole(['vendor']), async (req, res) => {
  try {
    const { ticketNumber } = req.params;
    const userId = req.user.id;

    // Verify ticket belongs to vendor and payment is completed
    const result = await pool.query(
      `SELECT p.*, u.full_name as vendor_name
       FROM payments p
       JOIN vendors v ON p.vendor_id = v.id
       JOIN users u ON v.user_id = u.id
       WHERE p.ticket_number = $1 AND u.id = $2`,
      [ticketNumber, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found or does not belong to you' });
    }

    const payment = result.rows[0];

    if (payment.payment_status !== 'completed') {
      return res.status(400).json({ 
        error: 'Payment not completed. Please complete payment before using this ticket.',
        payment_status: payment.payment_status
      });
    }

    // Check if ticket has already been used for an application
    const applicationCheck = await pool.query(
      'SELECT id FROM vendor_applications WHERE payment_ticket_number = $1',
      [ticketNumber]
    );

    if (applicationCheck.rows.length > 0) {
      return res.status(400).json({ error: 'This ticket has already been used for an application' });
    }

    res.json({
      valid: true,
      ticket: payment,
      message: 'Ticket is valid and ready for use'
    });

  } catch (error) {
    console.error('Verify ticket error:', error);
    res.status(500).json({ error: 'Failed to verify ticket' });
  }
});

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/receipts');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 // 5MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (JPEG, JPG, PNG) and PDF files are allowed'));
    }
  }
});

// Generate RRR reference
router.post('/generate-rrr', authenticateToken, requireRole(['vendor']), async (req, res) => {
  try {
    const { application_id } = req.body;
    const userId = req.user.id;

    // Verify application belongs to vendor
    const applicationResult = await pool.query(
      `SELECT va.id, va.vendor_id 
       FROM vendor_applications va
       JOIN vendors v ON va.vendor_id = v.id
       WHERE va.id = $1 AND v.user_id = $2`,
      [application_id, userId]
    );

    if (applicationResult.rows.length === 0) {
      return res.status(404).json({ error: 'Application not found' });
    }

    // Generate RRR (mock implementation)
    const rrr = 'RRR' + Date.now().toString().slice(-9);
    const amount = 50000; // Standard application fee

    // Create payment record
    const paymentResult = await pool.query(
      `INSERT INTO payments (application_id, vendor_id, amount, rrr_reference, payment_type)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [application_id, applicationResult.rows[0].vendor_id, amount, rrr, 'initial']
    );

    res.json({
      message: 'RRR generated successfully',
      payment: paymentResult.rows[0],
      rrr_reference: rrr,
      amount: amount
    });

  } catch (error) {
    console.error('Generate RRR error:', error);
    res.status(500).json({ error: 'Failed to generate RRR' });
  }
});

// Upload payment receipt
router.post('/upload-receipt', authenticateToken, requireRole(['vendor']), upload.single('receipt'), async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { payment_id, rrr_reference } = req.body;
    const userId = req.user.id;

    if (!req.file) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Receipt file is required' });
    }

    // Verify payment belongs to vendor
    const paymentResult = await client.query(
      `SELECT p.id, p.application_id, p.vendor_id
       FROM payments p
       JOIN vendors v ON p.vendor_id = v.id
       WHERE p.id = $1 AND p.rrr_reference = $2 AND v.user_id = $3`,
      [payment_id, rrr_reference, userId]
    );

    if (paymentResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Payment not found' });
    }

    // Update payment with receipt
    const updatedPayment = await client.query(
      `UPDATE payments 
       SET receipt_filename = $1, payment_status = 'completed', payment_date = CURRENT_TIMESTAMP
       WHERE id = $2 RETURNING *`,
      [req.file.filename, payment_id]
    );

    // Update application with payment info
    await client.query(
      `UPDATE vendor_applications 
       SET payment_receipt_url = $1, rrr_reference = $2
       WHERE id = $3`,
      [req.file.filename, rrr_reference, paymentResult.rows[0].application_id]
    );

    await client.query('COMMIT');

    res.json({
      message: 'Receipt uploaded successfully',
      payment: updatedPayment.rows[0]
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Upload receipt error:', error);
    res.status(500).json({ error: 'Failed to upload receipt' });
  } finally {
    client.release();
  }
});

// Get vendor's payments
router.get('/my-payments', authenticateToken, requireRole(['vendor']), async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await pool.query(
      `SELECT p.*, va.business_name, va.ticket_number, ca.name as catchment_area_name
       FROM payments p
       JOIN vendors v ON p.vendor_id = v.id
       JOIN vendor_applications va ON p.application_id = va.id
       LEFT JOIN catchment_areas ca ON va.catchment_area_id = ca.id
       WHERE v.user_id = $1
       ORDER BY p.created_at DESC`,
      [userId]
    );

    res.json({ payments: result.rows });

  } catch (error) {
    console.error('Fetch vendor payments error:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// Get all payments (Admin only)
router.get('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '';
    let queryParams = [limit, offset];
    
    if (status && ['pending', 'completed', 'failed'].includes(status)) {
      whereClause = 'WHERE p.payment_status = $3';
      queryParams.push(status);
    }

    const result = await pool.query(
      `SELECT p.*, va.business_name, va.ticket_number, ca.name as catchment_area_name,
              u.full_name as vendor_name, u.email as vendor_email
       FROM payments p
       JOIN vendors v ON p.vendor_id = v.id
       JOIN users u ON v.user_id = u.id
       JOIN vendor_applications va ON p.application_id = va.id
       LEFT JOIN catchment_areas ca ON va.catchment_area_id = ca.id
       ${whereClause}
       ORDER BY p.created_at DESC
       LIMIT $1 OFFSET $2`,
      queryParams
    );

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM payments p ${whereClause}`,
      status ? [status] : []
    );

    res.json({
      payments: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    });

  } catch (error) {
    console.error('Fetch all payments error:', error);
    res.status(500).json({ error: 'Failed to fetch payments' });
  }
});

// Download receipt
router.get('/receipt/:filename', authenticateToken, (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '../uploads/receipts', filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'Receipt not found' });
    }

    res.download(filePath);

  } catch (error) {
    console.error('Download receipt error:', error);
    res.status(500).json({ error: 'Failed to download receipt' });
  }
});

// Get payment statistics (Admin only)
router.get('/stats/revenue', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_payments,
        COUNT(CASE WHEN payment_status = 'completed' THEN 1 END) as completed_payments,
        COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_payments,
        COALESCE(SUM(CASE WHEN payment_status = 'completed' THEN amount END), 0) as total_revenue,
        COALESCE(SUM(CASE WHEN payment_status = 'completed' AND payment_date >= CURRENT_DATE - INTERVAL '30 days' THEN amount END), 0) as monthly_revenue
      FROM payments
    `);

    // Get monthly revenue data for the last 6 months
    const monthlyData = await pool.query(`
      SELECT 
        DATE_TRUNC('month', payment_date) as month,
        COUNT(*) as payment_count,
        SUM(amount) as revenue
      FROM payments 
      WHERE payment_status = 'completed' 
        AND payment_date >= CURRENT_DATE - INTERVAL '6 months'
      GROUP BY DATE_TRUNC('month', payment_date)
      ORDER BY month DESC
    `);

    res.json({
      stats: stats.rows[0],
      monthly_data: monthlyData.rows
    });

  } catch (error) {
    console.error('Fetch payment stats error:', error);
    res.status(500).json({ error: 'Failed to fetch payment statistics' });
  }
});

module.exports = router;