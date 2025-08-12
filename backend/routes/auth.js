const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { emitToRole } = require('../config/socket');

const router = express.Router();

// Register vendor
router.post('/register', async (req, res) => {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const {
      email,
      password,
      full_name,
      business_name,
      nin,
      contact_address,
      what_to_sell
    } = req.body;

    // Check if user already exists
    const existingUser = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'User already exists with this email' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const userResult = await client.query(
      `INSERT INTO users (email, password_hash, full_name, user_type)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [email, passwordHash, full_name, 'vendor']
    );

    const userId = userResult.rows[0].id;

    // Create vendor profile
    await client.query(
      `INSERT INTO vendors (user_id, business_name, nin, contact_address, what_to_sell)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, business_name, nin, contact_address, what_to_sell]
    );

    await client.query('COMMIT');

    // Emit real-time notification to admins
    emitToRole('admin', 'new-vendor-registration', {
      id: userId,
      full_name,
      business_name,
      email,
      created_at: new Date().toISOString()
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId, email, user_type: 'vendor' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(201).json({
      message: 'Vendor registered successfully',
      token,
      user: {
        id: userId,
        email,
        full_name,
        user_type: 'vendor'
      }
    });

  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  } finally {
    client.release();
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    // Get user with password
    const userResult = await pool.query(
      'SELECT id, email, password_hash, full_name, user_type FROM users WHERE email = $1',
      [email]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = userResult.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, user_type: user.user_type },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        user_type: user.user_type
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    let query = `
      SELECT u.id, u.email, u.full_name, u.user_type, u.created_at
      FROM users u
      WHERE u.id = $1
    `;
    
    // If vendor, include vendor details
    if (req.user.user_type === 'vendor') {
      query = `
        SELECT u.id, u.email, u.full_name, u.user_type, u.created_at,
               v.business_name, v.nin, v.contact_address, v.what_to_sell
        FROM users u
        LEFT JOIN vendors v ON u.id = v.user_id
        WHERE u.id = $1
      `;
    }

    const result = await pool.query(query, [userId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });

  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

module.exports = router;