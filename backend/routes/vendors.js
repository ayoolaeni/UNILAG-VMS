const express = require('express');
const pool = require('../config/database');
const { authenticateToken, requireRole } = require('../middleware/auth');

const router = express.Router();

// Get all vendors (Admin only)
router.get('/', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { search, status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let whereConditions = [];
    let queryParams = [];
    let paramCount = 0;

    // Search functionality
    if (search) {
      paramCount++;
      whereConditions.push(`(
        LOWER(u.full_name) LIKE LOWER($${paramCount}) OR 
        LOWER(v.business_name) LIKE LOWER($${paramCount}) OR 
        LOWER(u.email) LIKE LOWER($${paramCount}) OR
        va.ticket_number ILIKE $${paramCount}
      )`);
      queryParams.push(`%${search}%`);
    }

    // Status filter
    if (status && ['active', 'expired', 'pending'].includes(status)) {
      if (status === 'active') {
        whereConditions.push(`va.status = 'approved' AND va.expiry_date > CURRENT_DATE`);
      } else if (status === 'expired') {
        whereConditions.push(`va.status = 'approved' AND va.expiry_date <= CURRENT_DATE`);
      } else if (status === 'pending') {
        whereConditions.push(`va.status = 'pending'`);
      }
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Add pagination parameters
    queryParams.push(limit, offset);
    const limitOffset = `LIMIT $${queryParams.length - 1} OFFSET $${queryParams.length}`;

    const query = `
      SELECT DISTINCT u.id, u.email, u.full_name, u.created_at,
             v.business_name, v.nin, v.contact_address, v.what_to_sell,
             va.ticket_number, va.expiry_date, va.status as application_status,
             ca.name as catchment_area_name
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id
      LEFT JOIN catchment_areas ca ON va.catchment_area_id = ca.id
      ${whereClause}
      ORDER BY u.created_at DESC
      ${limitOffset}
    `;

    const result = await pool.query(query, queryParams);

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(DISTINCT u.id)
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id
      LEFT JOIN catchment_areas ca ON va.catchment_area_id = ca.id
      ${whereClause}
    `;

    const countResult = await pool.query(countQuery, queryParams.slice(0, -2)); // Remove limit and offset

    res.json({
      vendors: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total: parseInt(countResult.rows[0].count),
        pages: Math.ceil(countResult.rows[0].count / limit)
      }
    });

  } catch (error) {
    console.error('Fetch vendors error:', error);
    res.status(500).json({ error: 'Failed to fetch vendors' });
  }
});

// Search vendors by ticket number or business name
router.get('/search/:query', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    const { query } = req.params;

    const result = await pool.query(
      `SELECT u.id, u.email, u.full_name, u.created_at,
              v.business_name, v.nin, v.contact_address, v.what_to_sell,
              va.ticket_number, va.expiry_date, va.status as application_status,
              ca.name as catchment_area_name,
              CASE 
                WHEN va.expiry_date IS NULL THEN 'no_expiry'
                WHEN va.expiry_date < CURRENT_DATE THEN 'expired'
                WHEN va.expiry_date <= CURRENT_DATE + INTERVAL '30 days' THEN 'expiring'
                ELSE 'valid'
              END as ticket_status
       FROM users u
       JOIN vendors v ON u.id = v.user_id
       LEFT JOIN vendor_applications va ON v.id = va.vendor_id
       LEFT JOIN catchment_areas ca ON va.catchment_area_id = ca.id
       WHERE LOWER(v.business_name) LIKE LOWER($1) 
          OR LOWER(u.full_name) LIKE LOWER($1)
          OR LOWER(u.email) LIKE LOWER($1)
          OR va.ticket_number ILIKE $1
       ORDER BY u.created_at DESC`,
      [`%${query}%`]
    );

    res.json({ vendors: result.rows });

  } catch (error) {
    console.error('Search vendors error:', error);
    res.status(500).json({ error: 'Failed to search vendors' });
  }
});

// Get vendor statistics (Admin only)
router.get('/stats/overview', authenticateToken, requireRole(['admin']), async (req, res) => {
  try {
    // Get comprehensive vendor statistics
    const vendorStats = await pool.query(`
      SELECT 
        COUNT(DISTINCT u.id) as total_vendors,
        COUNT(DISTINCT CASE WHEN va.status = 'approved' AND va.expiry_date > CURRENT_DATE THEN va.vendor_id END) as active_vendors,
        COUNT(DISTINCT CASE WHEN va.status = 'approved' AND va.expiry_date <= CURRENT_DATE + INTERVAL '30 days' AND va.expiry_date > CURRENT_DATE THEN va.vendor_id END) as expiring_soon,
        COUNT(DISTINCT CASE WHEN va.status = 'approved' AND va.expiry_date <= CURRENT_DATE THEN va.vendor_id END) as expired_vendors,
        COUNT(DISTINCT CASE WHEN va.status = 'pending' THEN va.vendor_id END) as pending_vendors,
        COUNT(DISTINCT CASE WHEN va.status = 'disapproved' THEN va.vendor_id END) as disapproved_vendors
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id
    `);

    // Get revenue stats
    const revenueStats = await pool.query(`
      SELECT 
        COALESCE(SUM(CASE WHEN payment_status = 'completed' THEN amount END), 0) as total_revenue,
        COUNT(CASE WHEN payment_status = 'completed' THEN 1 END) as completed_payments,
        COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_payments,
        COALESCE(SUM(CASE WHEN payment_status = 'completed' AND payment_date >= CURRENT_DATE - INTERVAL '30 days' THEN amount END), 0) as monthly_revenue
      FROM payments
    `);

    res.json({ 
      stats: vendorStats.rows[0],
      revenue: revenueStats.rows[0]
    });

  } catch (error) {
    console.error('Fetch vendor stats error:', error);
    res.status(500).json({ error: 'Failed to fetch vendor statistics' });
  }
});

// Get vendor dashboard statistics (Vendor only)
router.get('/dashboard/stats', authenticateToken, requireRole(['vendor']), async (req, res) => {
  try {
    const userId = req.user.id;
    
    const stats = await pool.query(`
      SELECT 
        COUNT(DISTINCT va.id) as total_applications,
        COUNT(DISTINCT CASE WHEN va.status = 'approved' THEN va.id END) as approved_applications,
        COUNT(DISTINCT CASE WHEN va.status = 'pending' THEN va.id END) as pending_applications,
        COUNT(DISTINCT CASE WHEN va.status = 'disapproved' THEN va.id END) as disapproved_applications,
        COALESCE(SUM(CASE WHEN p.payment_status = 'completed' THEN p.amount END), 0) as total_payments
      FROM users u
      JOIN vendors v ON u.id = v.user_id
      LEFT JOIN vendor_applications va ON v.id = va.vendor_id
      LEFT JOIN payments p ON va.id = p.application_id
      WHERE u.id = $1
    `, [userId]);

    // Get recent applications
    const recentApplications = await pool.query(`
      SELECT va.*, ca.name as catchment_area_name
      FROM vendor_applications va
      JOIN vendors v ON va.vendor_id = v.id
      LEFT JOIN catchment_areas ca ON va.catchment_area_id = ca.id
      WHERE v.user_id = $1
      ORDER BY va.created_at DESC
      LIMIT 5
    `, [userId]);

    res.json({
      stats: stats.rows[0],
      recent_applications: recentApplications.rows
    });

  } catch (error) {
    console.error('Fetch vendor dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
  }
});

module.exports = router;