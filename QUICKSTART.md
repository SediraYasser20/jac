# JAC Service Center - Quick Start Guide

## 🚀 5-Minute Setup

### Step 1: Prerequisites Check
Ensure you have:
- ✅ XAMPP/WAMP/LAMP installed (includes Apache, MySQL, PHP)
- ✅ Modern browser (Chrome, Firefox, Edge)

### Step 2: Database Setup (2 minutes)

1. **Start MySQL** (via XAMPP Control Panel or `sudo service mysql start`)

2. **Open phpMyAdmin** or MySQL command line

3. **Create database:**
   ```sql
   CREATE DATABASE jac_service_center CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

4. **Import schema:**
   - Option A (phpMyAdmin): Import → Select `database/schema.sql` → Go
   - Option B (Command line):
     ```bash
     mysql -u root -p jac_service_center < database/schema.sql
     ```

5. **Import sample data (optional):**
   ```bash
   mysql -u root -p jac_service_center < database/sample_data.sql
   ```

### Step 3: Configure Database (1 minute)

Edit `config/database.php`:

```php
private $host = "localhost";
private $db_name = "jac_service_center";
private $username = "root";        // Your MySQL username
private $password = "";           // Your MySQL password (empty for XAMPP default)
```

### Step 4: Deploy Application (1 minute)

**For XAMPP:**
1. Copy the entire `q` folder to `C:\xampp\htdocs\`
2. Rename to `jac-service` (optional)
3. Start Apache from XAMPP Control Panel

**For other servers:**
- Place in your web root directory (e.g., `/var/www/html/`)
- Ensure Apache is running

### Step 5: Access & Login (1 minute)

1. **Open browser:** Navigate to `http://localhost/q/` (or `http://localhost/jac-service/`)

2. **Login with default credentials:**
   - Username: `admin`
   - Password: `admin123`

3. **🎉 You're in!** The dashboard should load with sample data.

---

## 📋 First Steps After Login

### 1. Explore the Dashboard
- View today's revenue
- Check pending invoices
- Monitor low stock alerts
- See recent activity

### 2. Add Your First Real Product
1. Navigate to **Products** in sidebar
2. Click **Add Product**
3. Fill in:
   - Product Code (e.g., `JAC-TEST-001`)
   - Product Name
   - Unit Price
   - Initial Stock
   - Warranty status
4. Click **Add Product**

### 3. Add Your First Client
1. Navigate to **Clients**
2. Click **Add Client**
3. Enter customer details:
   - Name, phone (required)
   - Vehicle information
   - Warranty dates
4. Click **Add Client**

### 4. Create a Test Invoice
1. Navigate to **Invoices**
2. Click **Create Invoice**
3. Select a client
4. Add products/services
5. Save as draft
6. Click **Validate** when ready
   - Stock will be automatically deducted
7. Record payment when received

---

## 🔧 Troubleshooting

### "Database connection error"
**Fix:**
1. Check MySQL service is running
2. Verify credentials in `config/database.php`
3. Ensure database `jac_service_center` exists

### "404 Not Found" on API calls
**Fix:**
1. Ensure `.htaccess` exists in `/api/` folder
2. Enable mod_rewrite in Apache:
   ```bash
   # For XAMPP, edit httpd.conf and uncomment:
   # LoadModule rewrite_module modules/mod_rewrite.so
   ```
3. Restart Apache

### Dashboard shows no data
**Normal if:**
- Fresh installation without sample data
- Solution: Import `database/sample_data.sql`

### Can't login
**Check:**
1. Database imported correctly
2. Users table has admin user
3. Clear browser cache
4. Default credentials: `admin` / `admin123`

---

## 💡 Pro Tips

### Change Admin Password
```sql
-- Run this in phpMyAdmin or MySQL CLI
UPDATE users 
SET password = '$2y$10$NEW_HASHED_PASSWORD' 
WHERE username = 'admin';
```

### Backup Database
```bash
mysqldump -u root -p jac_service_center > backup_$(date +%Y%m%d).sql
```

### Reset Sample Data
```bash
mysql -u root -p jac_service_center < database/schema.sql
mysql -u root -p jac_service_center < database/sample_data.sql
```

### Enable Debug Mode
In `config/database.php`, add:
```php
ini_set('display_errors', 1);
error_reporting(E_ALL);
```

---

## 📱 Mobile Access

The system is fully responsive! Access from:
- Tablets
- Smartphones
- Desktop computers

Sidebar automatically adapts to screen size.

---

## 🎯 Common Workflows

### Daily Opening Checklist
1. ✅ Check dashboard for pending items
2. ✅ Review low stock alerts
3. ✅ Check pending invoices
4. ✅ Verify outstanding client balances

### Processing a Customer
1. Search/Add client
2. Create invoice
3. Add services and parts needed
4. Validate invoice (deducts stock)
5. Record payment
6. Generate PDF receipt (future feature)

### End of Day
1. Review today's revenue
2. Reconcile cash/card payments
3. Check stock levels
4. Backup database

---

## 🔐 Security Recommendations

### After Installation:
1. **Change default password** immediately
2. **Remove sample data** in production
3. **Set strong MySQL root password**
4. **Restrict database access** to localhost only
5. **Enable HTTPS** for production use
6. **Regular backups** - daily recommended

### File Permissions (Linux):
```bash
chmod 755 -R /path/to/jac-service
chmod 775 -R /path/to/jac-service/assets
chown -R www-data:www-data /path/to/jac-service
```

---

## 📞 Need Help?

### Check:
1. ✅ README.md - Full documentation
2. ✅ Database schema - `database/schema.sql`
3. ✅ Sample data - `database/sample_data.sql`

### Common Issues:
- **Blank page**: Check PHP error log
- **Slow loading**: Check MySQL query performance
- **Stock not updating**: Verify invoice validation process

---

## 🎓 Learn the System

### Key Concepts:

**Invoice Workflow:**
```
Draft → Validate (stock deducted) → Payment → Paid
```

**Stock Status:**
- In Stock: Above minimum threshold
- Low Stock: At or below threshold
- Out of Stock: Zero quantity

**Warranty Coverage:**
- Parts can be 100% warranty covered
- Services can have partial warranty coverage
- Warranty discount auto-calculated in invoices

**Payment Tracking:**
- Supports partial payments
- Auto-updates invoice status
- Creates bank transaction records
- Updates client outstanding balance

---

## ✅ Post-Setup Checklist

- [ ] Database created and schema imported
- [ ] Database credentials configured
- [ ] Apache/Web server running
- [ ] Successfully logged in
- [ ] Dashboard loads correctly
- [ ] Can view products/clients/services
- [ ] Can create test invoice
- [ ] Admin password changed from default
- [ ] Sample data imported (optional)
- [ ] Backup strategy in place

---

**You're all set!** 🎉

Start managing your JAC Service Center efficiently!

For detailed features and API documentation, see `README.md`
