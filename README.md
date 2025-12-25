# JAC Service Center Management System

A comprehensive, modern management system specifically designed for JAC brand automotive service centers. Built with PHP backend and vanilla JavaScript frontend featuring a premium dark theme UI.

## ✨ Features

### Core Modules

1. **Product Inventory Management**
   - Complete parts catalog with SKU tracking
   - **Dual pricing system**: Cost Price (buying) and Selling Price
   - **Profit margin calculation** displayed in product list
   - Real-time stock monitoring with automated alerts
   - Low stock/out of stock notifications
   - Stock movements logging
   - Warranty eligibility tracking
   - Multi-category organization

2. **Services Catalog**
   - Service offerings with labor costs
   - Time duration estimates
   - Warranty coverage management
   - Category-based organization

3. **Client Management**
   - Customer profile management
   - Vehicle information (model, VIN, year, color)
   - Warranty status tracking
   - Service history
   - Outstanding balance monitoring

4. **Invoice System**
   - Draft → Validated → Paid workflow
   - Multi-item invoices (products + services)
   - **Price override functionality** - modify prices on invoices as needed
   - **Custom line items** - add free-text items with custom prices for one-off services
   - Products auto-populate with selling price (can be overridden)
   - Automatic stock deduction on validation
   - Warranty discount application
   - Tax calculation
   - Payment tracking

5. **Payment Processing**
   - Multiple payment methods (cash, card, bank transfer, check)
   - Partial payment support
   - Payment history
   - Automatic invoice status updates

6. **Financial Management**
   - Income and expense tracking
   - Transaction categorization
   - Cash flow monitoring
   - Financial reports

7. **Dashboard & Analytics**
   - Real-time KPIs
   - Revenue metrics
   - Pending invoices overview
   - Low stock alerts
   - Recent activity feed

8. **Reporting**
   - Sales reports
   - Inventory reports
   - Financial statements
   - Client reports

## 🚀 Installation

### Prerequisites

- PHP 7.4 or higher
- MySQL 5.7 or higher
- Apache/Nginx web server
- Modern web browser

### Step 1: Database Setup

1. Create a new MySQL database:
```sql
CREATE DATABASE jac_service_center CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

2. Import the schema:
```bash
mysql -u your_username -p jac_service_center < database/schema.sql
```

3. Update database credentials in `config/database.php`:
```php
private $host = "localhost";
private $db_name = "jac_service_center";
private $username = "your_username";
private $password = "your_password";
```

### Step 2: Web Server Configuration

#### Apache

1. Ensure mod_rewrite is enabled:
```bash
sudo a2enmod rewrite
sudo service apache2 restart
```

2. Place the project in your web root (e.g., `/var/www/html/jac-service`)

3. The `.htaccess` files are already configured

#### Nginx

Add this configuration to your site config:

```nginx
location /api {
    try_files $uri $uri/ /api/index.php?$query_string;
}
```

### Step 3: File Permissions

Set appropriate permissions:
```bash
chmod -R 755 /path/to/jac-service
chmod -R 775 /path/to/jac-service/assets
```

### Step 4: Access the Application

Open your browser and navigate to:
```
http://localhost/jac-service
```

Default admin credentials:
- **Username:** admin
- **Password:** admin123

**⚠️ Important:** Change the default password immediately after first login!

## 📐 System Architecture

```
jac-service/
├── api/
│   ├── controllers/        # Business logic controllers
│   │   ├── ProductController.php
│   │   ├── ServiceController.php
│   │   ├── ClientController.php
│   │   ├── InvoiceController.php
│   │   ├── PaymentController.php
│   │   ├── BankController.php
│   │   └── DashboardController.php
│   └── index.php          # API router
├── assets/
│   ├── css/
│   │   └── main.css       # Premium dark theme styles
│   └── js/
│       └── app.js         # Frontend application logic
├── config/
│   └── database.php       # Database connection
├── database/
│   └── schema.sql         # Database schema
└── index.html             # Main application entry point
```

## 🎨 Design System

The system features a premium dark theme with:

- **Color Palette:** Carefully curated HSL-based colors for consistency
- **Typography:** Inter font family for modern, professional appearance
- **Components:** Glassmorphism effects, smooth gradients, micro-animations
- **Responsive:** Mobile-first design with breakpoints at 768px and 1024px
- **Accessibility:** High contrast ratios, semantic HTML, keyboard navigation

### Color Scheme

- **Primary:** Indigo (`#4F46E5`)
- **Success:** Emerald (`#10B981`)
- **Warning:** Amber (`#F59E0B`)
- **Danger:** Red (`#EF4444`)
- **Background:** Dark slate gradients

## 💼 Usage Guide

### Creating an Invoice

1. Navigate to **Invoices** → **Create Invoice**
2. Select client from dropdown
3. Add products and services as line items
4. Apply warranty discounts if applicable
5. Save as **Draft** to continue editing
6. Click **Validate** when ready
   - System checks stock availability
   - Deducts quantities from inventory
   - Logs stock movements
   - Sets status to "Validated"
7. Record payments as they're received
8. Invoice automatically updates to "Paid" when fully paid

### Stock Management

**Adding New Product:**
- Products → Add Product
- Fill in: code, name, price, initial stock, warranty info
- System automatically sets stock status

**Adjusting Stock:**
- Products → Select product → Adjust
- Enter positive number to add stock
- Enter negative number to reduce stock
- Add notes for audit trail

**Low Stock Alerts:**
- Dashboard shows count of low/out of stock items
- Products page highlights items below threshold
- Configurable threshold per product

### Client Management

**Adding New Client:**
- Clients → Add Client
- Enter personal info and contact details
- Add vehicle information (model, VIN, year)
- Set warranty dates if applicable
- System auto-calculates warranty status

### Payment Processing

**Recording Payment:**
- Find invoice in Invoices module
- Click "Record Payment"
- Enter amount, date, method, reference
- System automatically:
  - Updates invoice paid amount
  - Calculates new balance
  - Updates invoice status
  - Creates bank transaction record
  - Updates client outstanding balance

## 🔐 Security Features

- PDO prepared statements (SQL injection protection)
- Password hashing (bcrypt)
- Input validation and sanitization
- CORS headers configured
- Session management
- Role-based access control (admin, manager, cashier, technician)

## 📊 Database

### Key Tables

- **products** - Parts inventory with stock tracking
- **services** - Service catalog
- **clients** - Customer database
- **invoices** - Sales invoices
- **invoice_items** - Invoice line items
- **payment_transactions** - Payment records
- **bank_transactions** - Financial transactions
- **stock_movements** - Inventory movement log

### Views

- `v_stock_status` - Current inventory status
- `v_low_stock_alerts` - Items requiring restock
- `v_invoice_summary` - Invoice overview with client info
- `v_daily_revenue` - Daily sales aggregation
- `v_client_balances` - Outstanding balances by client

## 🛠️ API Endpoints

### Products
- `GET /api/products` - List all products
- `GET /api/products/{id}` - Get product details
- `POST /api/products` - Create product
- `PUT /api/products/{id}` - Update product
- `POST /api/products/{id}/adjust-stock` - Adjust inventory

### Invoices
- `GET /api/invoices` - List all invoices
- `GET /api/invoices/{id}` - Get invoice details
- `POST /api/invoices` - Create invoice
- `POST /api/invoices/{id}/add-item` - Add line item
- `POST /api/invoices/{id}/validate` - Validate and lock invoice

### Clients
- `GET /api/clients` - List all clients
- `GET /api/clients/{id}` - Get client details
- `POST /api/clients` - Create client
- `PUT /api/clients/{id}` - Update client

### Payments
- `GET /api/payments` - List all payments
- `POST /api/payments` - Record payment

### Dashboard
- `GET /api/dashboard` - Get dashboard metrics

## 🔄 Workflow

### Invoice Processing Workflow

```
1. CREATE (Draft)
   ↓
2. ADD ITEMS (Products/Services)
   ↓
3. VALIDATE
   - Check stock availability
   - Deduct inventory
   - Lock invoice
   - Status: Validated
   ↓
4. RECEIVE PAYMENT(S)
   - Record partial or full payment
   - Update invoice status
   - Create bank transaction
   ↓
5. COMPLETE (Paid)
```

### Stock Movement Workflow

```
PURCHASE → Stock IN → Increase inventory
SALE → Invoice Validation → Stock OUT → Decrease inventory
ADJUSTMENT → Manual → Increase/Decrease inventory
```

## 🎯 Best Practices

1. **Always validate invoices** before accepting payment
2. **Regular stock audits** - Use adjustment feature to correct discrepancies
3. **Backup database regularly** - Export via phpMyAdmin or mysqldump
4. **Update client warranty status** periodically
5. **Review low stock alerts** daily
6. **Reconcile bank transactions** monthly

## 🐛 Troubleshooting

### API Returns 404
- Check `.htaccess` is present in `/api` directory
- Verify mod_rewrite is enabled
- Check file permissions

### Database Connection Error
- Verify credentials in `config/database.php`
- Ensure MySQL service is running
- Check database exists

### Stock Not Deducting
- Ensure invoice is in "draft" status before validation
- Check product IDs are correct
- Verify sufficient stock availability

## 📝 License

Proprietary - JAC Service Center Management System
All rights reserved.

## 🤝 Support

For technical support or feature requests, contact your system administrator.

---

**Version:** 1.0.0  
**Last Updated:** December 2025  
**Developer:** Advanced Agentic Coding Team
