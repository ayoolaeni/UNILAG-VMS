const express = require('express');
const pool = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { emitToRole } = require('../config/socket');

const router = express.Router();

// Get vendors for a specific catchment area
router.get('/:id/vendors', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // First verify the catchment area exists
    const areaCheck = await pool.query(
      'SELECT id, name FROM catchment_areas WHERE id = $1',
      [id]
    );

    if (areaCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Catchment area not found' });
    }

    // Get vendors for this catchment area
    const vendorsQuery = `
      SELECT DISTINCT u.id, u.email, u.full_name, u.created_at,
             v.business_name, v.nin, v.contact_address, v.what_to_sell,
             va.ticket_number, va.expiry_date, va.status as application_status,
             va.created_at as application_date,
             CASE 
               WHEN va.status = 'approved' AND va.expiry_date > CURRENT_DATE THEN 'active'
               WHEN va.status = 'approved' AND va.expiry_date <= CURRENT_DATE THEN 'expired'
               WHEN va.status = 'pending' THEN 'pending'
               WHEN va.status = 'disapproved' THEN 'disapproved'
               ELSE 'no_application'
             END as registration_status
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id AND va.catchment_area_id = $1
      WHERE va.id IS NOT NULL OR EXISTS (
        SELECT 1 FROM vendor_applications va2 
        WHERE va2.vendor_id = v.id AND va2.catchment_area_id = $1
      )
      ORDER BY u.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const vendorsResult = await pool.query(vendorsQuery, [id, limit, offset]);

    // Get total count
    const countQuery = `
      SELECT COUNT(DISTINCT u.id)
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id AND va.catchment_area_id = $1
      WHERE va.id IS NOT NULL OR EXISTS (
        SELECT 1 FROM vendor_applications va2 
        WHERE va2.vendor_id = v.id AND va2.catchment_area_id = $1
      )
    `;

    const countResult = await pool.query(countQuery, [id]);

    res.json({
      catchment_area: areaCheck.rows[0],
      vendors: vendorsResult.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    });

  } catch (error) {
    console.error('Fetch catchment area vendors error:', error);
    res.status(500).json({ error: 'Failed to fetch vendors for catchment area' });
  }
});

// Get vendors for a specific catchment area
router.get('/:id/vendors', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    // First verify the catchment area exists
    const areaCheck = await pool.query(
      'SELECT id, name FROM catchment_areas WHERE id = $1',
      [id]
    );

    if (areaCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Catchment area not found' });
    }

    // Get vendors for this catchment area
    const vendorsQuery = `
      SELECT DISTINCT u.id, u.email, u.full_name, u.created_at,
             v.business_name, v.nin, v.contact_address, v.what_to_sell,
             va.ticket_number, va.expiry_date, va.status as application_status,
             va.created_at as application_date,
             CASE 
               WHEN va.status = 'approved' AND va.expiry_date > CURRENT_DATE THEN 'active'
               WHEN va.status = 'approved' AND va.expiry_date <= CURRENT_DATE THEN 'expired'
               WHEN va.status = 'pending' THEN 'pending'
               WHEN va.status = 'disapproved' THEN 'disapproved'
               ELSE 'no_application'
             END as registration_status
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id AND va.catchment_area_id = $1
      WHERE va.id IS NOT NULL OR EXISTS (
        SELECT 1 FROM vendor_applications va2 
        WHERE va2.vendor_id = v.id AND va2.catchment_area_id = $1
      )
      ORDER BY u.created_at DESC
      LIMIT $2 OFFSET $3
    `;

    const vendorsResult = await pool.query(vendorsQuery, [id, limit, offset]);

    // Get total count
    const countQuery = `
      SELECT COUNT(DISTINCT u.id)
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id AND va.catchment_area_id = $1
      WHERE va.id IS NOT NULL OR EXISTS (
        SELECT 1 FROM vendor_applications va2 
        WHERE va2.vendor_id = v.id AND va2.catchment_area_id = $1
      )
    `;

    const countResult = await pool.query(countQuery, [id]);

    res.json({
      catchment_area: areaCheck.rows[0],
      vendors: vendorsResult.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    });

  } catch (error) {
    console.error('Fetch catchment area vendors error:', error);
    res.status(500).json({ error: 'Failed to fetch vendors for catchment area' });
  }
});

// Get all catchment areas
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT ca.*, u.full_name as created_by_name,
              COUNT(va.id) as active_vendors
       FROM catchment_areas ca
       LEFT JOIN users u ON ca.created_by = u.id
       LEFT JOIN vendor_applications va ON ca.id = va.catchment_area_id AND va.status = 'approved'
       GROUP BY ca.id, u.full_name
       ORDER BY ca.created_at DESC`
    );

    res.json({ catchment_areas: result.rows });

  } catch (error) {
    console.error('Fetch catchment areas error:', error);
    res.status(500).json({ error: 'Failed to fetch catchment areas' });
  }
});

// Get single catchment area
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT ca.*, u.full_name as created_by_name,
              COUNT(va.id) as active_vendors
       FROM catchment_areas ca
       LEFT JOIN users u ON ca.created_by = u.id
       LEFT JOIN vendor_applications va ON ca.id = va.catchment_area_id AND va.status = 'approved'
       WHERE ca.id = $1
       GROUP BY ca.id, u.full_name`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Catchment area not found' });
    }

    res.json({ catchment_area: result.rows[0] });

  } catch (error) {
    console.error('Fetch catchment area error:', error);
    res.status(500).json({ error: 'Failed to fetch catchment area' });
  }
});

// Create catchment area (Admin only)
router.post('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { name, description } = req.body;
    const adminId = req.user.id;

    // Check if catchment area with same name exists
    const existingArea = await pool.query(
      'SELECT id FROM catchment_areas WHERE LOWER(name) = LOWER($1)',
      [name]
    );

    if (existingArea.rows.length > 0) {
      return res.status(400).json({ error: 'Catchment area with this name already exists' });
    }

    const result = await pool.query(
      `INSERT INTO catchment_areas (name, description, created_by)
       VALUES ($1, $2, $3) RETURNING *`,
      [name, description, adminId]
    );

    // Emit real-time update to all admins
    emitToRole('admin', 'catchment-area-created', result.rows[0]);

    res.status(201).json({
      message: 'Catchment area created successfully',
      catchment_area: result.rows[0]
    });

  } catch (error) {
    console.error('Create catchment area error:', error);
    res.status(500).json({ error: 'Failed to create catchment area' });
  }
});

// Update catchment area (Admin only)
router.put('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;

    // Check if catchment area exists
    const existingArea = await pool.query(
      'SELECT id FROM catchment_areas WHERE id = $1',
      [id]
    );

    if (existingArea.rows.length === 0) {
      return res.status(404).json({ error: 'Catchment area not found' });
    }

    // Check if another area with same name exists
    const duplicateName = await pool.query(
      'SELECT id FROM catchment_areas WHERE LOWER(name) = LOWER($1) AND id != $2',
      [name, id]
    );

    if (duplicateName.rows.length > 0) {
      return res.status(400).json({ error: 'Another catchment area with this name already exists' });
    }

    const result = await pool.query(
      `UPDATE catchment_areas 
       SET name = $1, description = $2
       WHERE id = $3 RETURNING *`,
      [name, description, id]
    );

    // Emit real-time update to all admins
    emitToRole('admin', 'catchment-area-updated', result.rows[0]);

    res.json({
      message: 'Catchment area updated successfully',
      catchment_area: result.rows[0]
    });

  } catch (error) {
    console.error('Update catchment area error:', error);
    res.status(500).json({ error: 'Failed to update catchment area' });
  }
});

// Delete catchment area (Admin only)
router.delete('/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { id } = req.params;

    // Check if catchment area exists
    const existingArea = await client.query(
      'SELECT id FROM catchment_areas WHERE id = $1',
      [id]
    );

    if (existingArea.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Catchment area not found' });
    }

    // Check if there are active applications for this area
    const activeApplications = await client.query(
      'SELECT COUNT(*) FROM vendor_applications WHERE catchment_area_id = $1 AND status = $2',
      [id, 'approved']
    );

    if (parseInt(activeApplications.rows[0].count) > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: 'Cannot delete catchment area with active vendor applications' 
      });
    }

    // Delete the catchment area
    await client.query('DELETE FROM catchment_areas WHERE id = $1', [id]);

    // Emit real-time update to all admins
    emitToRole('admin', 'catchment-area-deleted', { id });

    await client.query('COMMIT');

    res.json({ message: 'Catchment area deleted successfully' });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete catchment area error:', error);
    res.status(500).json({ error: 'Failed to delete catchment area' });
  } finally {
    client.release();
  }
});

module.exports = router;