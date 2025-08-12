const pool = require('../config/database');
const bcrypt = require('bcryptjs');

const seedDatabase = async () => {
  try {
    console.log('🌱 Seeding database...');

    // Create admin user
    const adminPassword = await bcrypt.hash('admin123', 12);
    
    // Check if admin already exists
    const existingAdmin = await pool.query('SELECT id FROM users WHERE email = $1', ['admin@unilag.edu.ng']);
    
    let adminId;
    if (existingAdmin.rows.length === 0) {
      const adminResult = await pool.query(`
        INSERT INTO users (email, password_hash, full_name, user_type)
        VALUES ($1, $2, $3, $4)
        RETURNING id
      `, ['admin@unilag.edu.ng', adminPassword, 'System Administrator', 'admin']);
      adminId = adminResult.rows[0].id;
    } else {
      adminId = existingAdmin.rows[0].id;
    }

    // Create sample catchment areas
    const catchmentAreas = [
      { name: 'Faculty of Science', description: 'Main science faculty building and surrounding areas' },
      { name: 'Engineering Complex', description: 'Engineering faculty and workshop areas' },
      { name: 'Main Library', description: 'University main library and study areas' },
      { name: 'Student Union Building', description: 'Student union complex and recreational areas' },
      { name: 'Faculty of Arts', description: 'Arts faculty and related departments' },
      { name: 'Medical School', description: 'College of Medicine and health sciences' }
    ];

    const createdAreas = [];
    for (const area of catchmentAreas) {
      // Check if area already exists
      const existingArea = await pool.query('SELECT id, name FROM catchment_areas WHERE name = $1', [area.name]);
      
      if (existingArea.rows.length === 0) {
        const result = await pool.query(`
          INSERT INTO catchment_areas (name, description, created_by)
          VALUES ($1, $2, $3)
          RETURNING id, name
        `, [area.name, area.description, adminId]);
        createdAreas.push(result.rows[0]);
        console.log(`✅ Created catchment area: ${area.name}`);
      } else {
        createdAreas.push(existingArea.rows[0]);
        console.log(`ℹ️ Catchment area already exists: ${area.name}`);
      }
    }

    // Create sample vendor users
    const vendors = [
      {
        email: 'john.doe@example.com',
        full_name: 'John Doe',
        business_name: 'Fresh Foods Ltd',
        nin: '12345678901',
        contact_address: '123 Lagos Street, Yaba, Lagos',
        what_to_sell: 'Fresh fruits and vegetables'
      },
      {
        email: 'mary.johnson@example.com',
        full_name: 'Mary Johnson',
        business_name: 'Tech Solutions',
        nin: '98765432109',
        contact_address: '456 University Road, Akoka, Lagos',
        what_to_sell: 'Computer accessories and repairs'
      },
      {
        email: 'david.smith@example.com',
        full_name: 'David Smith',
        business_name: 'Campus Bookstore',
        nin: '11223344556',
        contact_address: '789 Academic Road, Akoka, Lagos',
        what_to_sell: 'Textbooks and stationery'
      }
    ];

    const vendorPassword = await bcrypt.hash('vendor123', 12);
    const createdVendors = [];
    
    for (const vendor of vendors) {
      // Check if user already exists
      const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [vendor.email]);
      
      if (existingUser.rows.length === 0) {
        // Create user
        const userResult = await pool.query(`
          INSERT INTO users (email, password_hash, full_name, user_type)
          VALUES ($1, $2, $3, $4)
          RETURNING id
        `, [vendor.email, vendorPassword, vendor.full_name, 'vendor']);

        const userId = userResult.rows[0].id;
        
        // Create vendor profile
        const vendorResult = await pool.query(`
          INSERT INTO vendors (user_id, business_name, nin, contact_address, what_to_sell)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING id
        `, [userId, vendor.business_name, vendor.nin, vendor.contact_address, vendor.what_to_sell]);
        
        createdVendors.push(vendorResult.rows[0]);
        console.log(`✅ Created vendor: ${vendor.full_name}`);
      } else {
        // Get existing vendor
        const existingVendor = await pool.query('SELECT id FROM vendors WHERE user_id = $1', [existingUser.rows[0].id]);
        if (existingVendor.rows.length > 0) {
          createdVendors.push(existingVendor.rows[0]);
          console.log(`ℹ️ Vendor already exists: ${vendor.full_name}`);
        }
      }
    }

    // Create sample applications if we have vendors and catchment areas
    if (createdAreas.length > 0 && createdVendors.length > 0) {
      // Check if applications already exist
      const existingApps = await pool.query('SELECT COUNT(*) FROM vendor_applications');
      
      if (parseInt(existingApps.rows[0].count) === 0) {
        // Create approved application
        const approvedApp = await pool.query(`
          INSERT INTO vendor_applications (vendor_id, catchment_area_id, business_name, what_to_sell, status, ticket_number, expiry_date)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          RETURNING id
        `, [
          createdVendors[0].id,
          createdAreas[0].id,
          'Fresh Foods Ltd',
          'Fresh fruits and vegetables',
          'approved',
          'UNILAG-2024-001',
          '2024-12-31'
        ]);

        // Create pending application
        await pool.query(`
          INSERT INTO vendor_applications (vendor_id, catchment_area_id, business_name, what_to_sell, status)
          VALUES ($1, $2, $3, $4, $5)
        `, [
          createdVendors[1].id,
          createdAreas[1].id,
          'Tech Solutions',
          'Computer accessories and repairs',
          'pending'
        ]);

        // Create payment for approved application
        if (approvedApp.rows.length > 0) {
          await pool.query(`
            INSERT INTO payments (application_id, vendor_id, amount, rrr_reference, payment_status, payment_date)
            VALUES ($1, $2, $3, $4, $5, $6)
          `, [
            approvedApp.rows[0].id,
            createdVendors[0].id,
            50000,
            'RRR123456789',
            'completed',
            new Date()
          ]);
        }
        
        console.log('✅ Created sample applications and payments');
      } else {
        console.log('ℹ️ Sample applications already exist');
      }
    }

    console.log('✅ Database seeded successfully!');
    console.log('👤 Admin credentials: admin@unilag.edu.ng / admin123');
    console.log('👤 Vendor credentials: john.doe@example.com / vendor123');
    
  } catch (error) {
    console.error('❌ Error seeding database:', error);
    throw error;
  }
};

// Run seeding
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('✅ Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };