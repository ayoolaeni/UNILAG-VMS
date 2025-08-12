# UNILAG Vendor Management System - Backend

A comprehensive Node.js backend API for the University of Lagos Vendor Management System.

## Features

- **Authentication & Authorization**: JWT-based auth with role-based access control
- **Vendor Management**: Complete vendor registration and profile management
- **Application Processing**: Vendor application submission and admin approval workflow
- **Payment Integration**: RRR generation and receipt upload functionality
- **Catchment Area Management**: Admin tools for managing vendor areas
- **Notification System**: Real-time notifications for users
- **File Upload**: Secure receipt and document upload handling
- **Search & Filtering**: Advanced search capabilities for vendors and applications

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **Authentication**: JWT (JSON Web Tokens)
- **File Upload**: Multer
- **Validation**: Joi
- **Security**: Helmet, CORS, Rate Limiting
- **Password Hashing**: bcryptjs

## Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   ```bash
   cp .env.example .env
   ```
   
   Update the `.env` file with your configuration:
   ```env
   DB_HOST=localhost
   DB_PORT=5432
   DB_NAME=unilag_vms
   DB_USER=postgres
   DB_PASSWORD=your_password
   JWT_SECRET=your_super_secret_jwt_key_here
   JWT_EXPIRES_IN=7d
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:5173
   ```

4. **Database Setup**
   
   Create the database:
   ```sql
   CREATE DATABASE unilag_vms;
   ```
   
   Run migrations:
   ```bash
   npm run migrate
   ```
   
   Seed initial data:
   ```bash
   npm run seed
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new vendor
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get current user profile

### Applications
- `POST /api/applications` - Submit new application
- `GET /api/applications` - Get all applications (Admin)
- `GET /api/applications/my-applications` - Get vendor's applications
- `GET /api/applications/:id` - Get single application
- `PATCH /api/applications/:id/status` - Update application status (Admin)

### Catchment Areas
- `GET /api/catchment-areas` - Get all catchment areas
- `POST /api/catchment-areas` - Create catchment area (Admin)
- `PUT /api/catchment-areas/:id` - Update catchment area (Admin)
- `DELETE /api/catchment-areas/:id` - Delete catchment area (Admin)

### Vendors
- `GET /api/vendors` - Get all vendors (Admin)
- `GET /api/vendors/:id` - Get single vendor
- `GET /api/vendors/search/:query` - Search vendors (Admin)
- `GET /api/vendors/stats/overview` - Get vendor statistics (Admin)

### Payments
- `POST /api/payments/generate-rrr` - Generate RRR reference
- `POST /api/payments/upload-receipt` - Upload payment receipt
- `GET /api/payments/my-payments` - Get vendor's payments
- `GET /api/payments` - Get all payments (Admin)
- `GET /api/payments/stats/revenue` - Get payment statistics (Admin)
- `GET /api/payments/receipt/:filename` - Download receipt

### Notifications
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications/:id/read` - Mark notification as read
- `PATCH /api/notifications/mark-all-read` - Mark all notifications as read
- `GET /api/notifications/counts` - Get notification counts
- `DELETE /api/notifications/:id` - Delete notification

## Database Schema

### Users Table
- `id` (UUID, Primary Key)
- `email` (VARCHAR, Unique)
- `password_hash` (VARCHAR)
- `full_name` (VARCHAR)
- `user_type` (ENUM: 'admin', 'vendor')
- `created_at`, `updated_at` (TIMESTAMP)

### Vendors Table
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key)
- `business_name` (VARCHAR)
- `nin` (VARCHAR)
- `contact_address` (TEXT)
- `what_to_sell` (TEXT)
- `created_at`, `updated_at` (TIMESTAMP)

### Catchment Areas Table
- `id` (UUID, Primary Key)
- `name` (VARCHAR)
- `description` (TEXT)
- `created_by` (UUID, Foreign Key)
- `created_at`, `updated_at` (TIMESTAMP)

### Vendor Applications Table
- `id` (UUID, Primary Key)
- `vendor_id` (UUID, Foreign Key)
- `catchment_area_id` (UUID, Foreign Key)
- `business_name` (VARCHAR)
- `what_to_sell` (TEXT)
- `status` (ENUM: 'pending', 'approved', 'disapproved')
- `admin_comment` (TEXT)
- `payment_receipt_url` (VARCHAR)
- `rrr_reference` (VARCHAR)
- `ticket_number` (VARCHAR, Unique)
- `expiry_date` (DATE)
- `is_renewal` (BOOLEAN)
- `original_application_id` (UUID, Foreign Key)
- `created_at`, `updated_at` (TIMESTAMP)

### Payments Table
- `id` (UUID, Primary Key)
- `application_id` (UUID, Foreign Key)
- `vendor_id` (UUID, Foreign Key)
- `amount` (DECIMAL)
- `rrr_reference` (VARCHAR)
- `payment_status` (ENUM: 'pending', 'completed', 'failed')
- `payment_date` (TIMESTAMP)
- `receipt_filename` (VARCHAR)
- `payment_type` (ENUM: 'initial', 'renewal')
- `created_at`, `updated_at` (TIMESTAMP)

### Notifications Table
- `id` (UUID, Primary Key)
- `user_id` (UUID, Foreign Key)
- `type` (VARCHAR)
- `title` (VARCHAR)
- `message` (TEXT)
- `is_read` (BOOLEAN)
- `priority` (ENUM: 'low', 'medium', 'high')
- `created_at` (TIMESTAMP)

## Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt with salt rounds
- **Rate Limiting**: Prevents API abuse
- **CORS Protection**: Configurable cross-origin requests
- **Helmet Security**: Security headers
- **Input Validation**: Joi schema validation
- **File Upload Security**: Type and size restrictions

## Default Credentials

After running the seed script:

**Admin Account:**
- Email: `admin@unilag.edu.ng`
- Password: `admin123`

**Vendor Account:**
- Email: `john.doe@example.com`
- Password: `vendor123`

## File Upload

Receipt files are stored in `/uploads/receipts/` directory with the following restrictions:
- **Allowed formats**: JPEG, JPG, PNG, PDF
- **Maximum size**: 5MB
- **Naming**: Automatic unique filename generation

## Error Handling

The API includes comprehensive error handling for:
- Validation errors
- Authentication/Authorization errors
- Database constraint violations
- File upload errors
- Rate limiting
- General server errors

## Development

```bash
# Install dependencies
npm install

# Run in development mode with auto-reload
npm run dev

# Run database migrations
npm run migrate

# Seed database with initial data
npm run seed
```

## Production Deployment

1. Set `NODE_ENV=production`
2. Use a process manager like PM2
3. Set up SSL/TLS certificates
4. Configure reverse proxy (nginx)
5. Set up database backups
6. Monitor logs and performance

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License.