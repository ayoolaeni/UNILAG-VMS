const pool = require('../config/database');

const createTables = async () => {
  try {
    console.log('🚀 Creating database tables...');

    // Users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        user_type VARCHAR(20) NOT NULL CHECK (user_type IN ('admin', 'vendor')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Vendors table (extends users)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vendors (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        business_name VARCHAR(255) NOT NULL,
        nin VARCHAR(11) NOT NULL,
        contact_address TEXT NOT NULL,
        what_to_sell TEXT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Catchment Areas table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS catchment_areas (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL UNIQUE,
        description TEXT,
        created_by UUID REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Payments table (created before applications since applications reference it)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
        amount DECIMAL(10,2) NOT NULL,
        rrr_reference VARCHAR(50) NOT NULL,
        ticket_number VARCHAR(50) UNIQUE,
        payment_status VARCHAR(20) DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed')),
        payment_date TIMESTAMP,
        receipt_filename VARCHAR(255),
        payment_type VARCHAR(20) DEFAULT 'initial' CHECK (payment_type IN ('initial', 'renewal')),
        purpose VARCHAR(100) DEFAULT 'application_fee',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Vendor Applications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vendor_applications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        vendor_id UUID REFERENCES vendors(id) ON DELETE CASCADE,
        catchment_area_id UUID REFERENCES catchment_areas(id),
        business_name VARCHAR(255) NOT NULL,
        what_to_sell TEXT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'disapproved')),
        admin_comment TEXT,
        payment_receipt_url VARCHAR(500),
        rrr_reference VARCHAR(50),
        ticket_number VARCHAR(50),
        payment_ticket_number VARCHAR(50) REFERENCES payments(ticket_number),
        expiry_date DATE,
        is_renewal BOOLEAN DEFAULT FALSE,
        original_application_id UUID REFERENCES vendor_applications(id),
        application_type VARCHAR(20) DEFAULT 'new' CHECK (application_type IN ('new', 'renewal')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Notifications table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        type VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN DEFAULT FALSE,
        priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    console.log('✅ Tables created successfully!');

    // Add missing columns if they don't exist (for existing databases)
    console.log('🔧 Adding missing columns...');
    
    try {
      // Check if ticket_number column exists in payments table
      const ticketColumnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'payments' AND column_name = 'ticket_number'
      `);

      if (ticketColumnCheck.rows.length === 0) {
        await pool.query(`
          ALTER TABLE payments 
          ADD COLUMN ticket_number VARCHAR(50) UNIQUE
        `);
        console.log('✅ Added ticket_number column to payments table');
      }

      // Check if purpose column exists in payments table
      const purposeColumnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'payments' AND column_name = 'purpose'
      `);

      if (purposeColumnCheck.rows.length === 0) {
        await pool.query(`
          ALTER TABLE payments 
          ADD COLUMN purpose VARCHAR(100) DEFAULT 'application_fee'
        `);
        console.log('✅ Added purpose column to payments table');
      }

      // Check if payment_ticket_number column exists in vendor_applications table
      const paymentTicketColumnCheck = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'vendor_applications' AND column_name = 'payment_ticket_number'
      `);

      if (paymentTicketColumnCheck.rows.length === 0) {
        await pool.query(`
          ALTER TABLE vendor_applications 
          ADD COLUMN payment_ticket_number VARCHAR(50)
        `);
        console.log('✅ Added payment_ticket_number column to vendor_applications table');
      }

    } catch (error) {
      console.log('⚠️ Some columns may already exist:', error.message);
    }

    // Create indexes for better performance (after ensuring columns exist)
    console.log('🔧 Creating indexes...');
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_vendors_user_id ON vendors(user_id);
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_applications_vendor_id ON vendor_applications(vendor_id);
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_applications_status ON vendor_applications(status);
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_applications_payment_ticket ON vendor_applications(payment_ticket_number);
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_payments_vendor_id ON payments(vendor_id);
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_payments_rrr ON payments(rrr_reference);
    `);
    
    // Check if ticket_number column exists before creating index
    try {
      const ticketColumnExists = await pool.query(`
        SELECT column_name 
        FROM information_schema.columns 
        WHERE table_name = 'payments' AND column_name = 'ticket_number'
      `);

      if (ticketColumnExists.rows.length > 0) {
        await pool.query(`
          CREATE INDEX IF NOT EXISTS idx_payments_ticket_number ON payments(ticket_number);
        `);
        console.log('✅ Created ticket_number index');
      }
    } catch (error) {
      console.log('⚠️ Skipping ticket_number index:', error.message);
    }
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
    `);

    console.log('✅ Indexes created successfully!');

    // Create trigger for updated_at timestamps
    await pool.query(`
      CREATE OR REPLACE FUNCTION update_updated_at_column()
      RETURNS TRIGGER AS $$
      BEGIN
        NEW.updated_at = CURRENT_TIMESTAMP;
        RETURN NEW;
      END;
      $$ language 'plpgsql';
    `);

    // Apply triggers to tables
    const tables = ['users', 'vendors', 'catchment_areas', 'vendor_applications', 'payments'];
    for (const table of tables) {
      await pool.query(`
        DROP TRIGGER IF EXISTS update_${table}_updated_at ON ${table};
        CREATE TRIGGER update_${table}_updated_at
          BEFORE UPDATE ON ${table}
          FOR EACH ROW
          EXECUTE FUNCTION update_updated_at_column();
      `);
    }

    console.log('✅ Triggers created successfully!');
    console.log('✅ Database migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Error creating tables:', error);
    throw error;
  }
};

// Run migration
if (require.main === module) {
  createTables()
    .then(() => {
      console.log('✅ Migration completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    });
}

module.exports = { createTables };