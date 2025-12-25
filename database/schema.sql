-- JAC Service Center Management System Database Schema
-- Created: 2025-12-19

-- Drop tables if exists (for fresh installation)
DROP TABLE IF EXISTS payment_transactions;
DROP TABLE IF EXISTS invoice_items;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS bank_transactions;
DROP TABLE IF EXISTS service_history;
DROP TABLE IF EXISTS clients;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS stock_movements;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS suppliers;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS system_settings;

-- System Settings
CREATE TABLE system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(50) DEFAULT 'string',
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert default settings
INSERT INTO system_settings (setting_key, setting_value, setting_type, description) VALUES
('company_name', 'JAC Service Center', 'string', 'Company name'),
('company_address', '123 Service Road, Auto City', 'string', 'Company address'),
('company_phone', '+1 234 567 8900', 'string', 'Company phone'),
('company_email', 'info@jacservice.com', 'string', 'Company email'),
('tax_rate', '20', 'number', 'Default tax rate percentage'),
('currency_symbol', '$', 'string', 'Currency symbol'),
('low_stock_threshold', '10', 'number', 'Default low stock threshold'),
('invoice_prefix', 'INV', 'string', 'Invoice number prefix'),
('next_invoice_number', '1001', 'number', 'Next invoice number');

-- Users and Authentication
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    email VARCHAR(200) UNIQUE NOT NULL,
    role ENUM('admin', 'manager', 'cashier', 'technician') DEFAULT 'cashier',
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert default admin user (password: admin123)
INSERT INTO users (username, password, full_name, email, role) VALUES
('admin', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'System Administrator', 'admin@jacservice.com', 'admin');

-- Suppliers
CREATE TABLE suppliers (
    id INT PRIMARY KEY AUTO_INCREMENT,
    supplier_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(200),
    email VARCHAR(200),
    phone VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    country VARCHAR(100),
    tax_id VARCHAR(100),
    payment_terms VARCHAR(100),
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Categories
CREATE TABLE categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    category_name VARCHAR(200) NOT NULL,
    category_type ENUM('product', 'service') DEFAULT 'product',
    description TEXT,
    parent_id INT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert default categories
INSERT INTO categories (category_name, category_type, description) VALUES
('Engine Parts', 'product', 'JAC Engine components and parts'),
('Body Parts', 'product', 'Vehicle body and exterior parts'),
('Electrical Parts', 'product', 'Electrical components and systems'),
('Interior Parts', 'product', 'Interior components and accessories'),
('Fluids & Consumables', 'product', 'Oils, fluids, and consumable items'),
('Maintenance', 'service', 'Regular maintenance services'),
('Repair', 'service', 'Repair and diagnostic services'),
('Installation', 'service', 'Parts installation services');

-- Products (Parts Inventory)
CREATE TABLE products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_code VARCHAR(100) UNIQUE NOT NULL,
    product_name VARCHAR(300) NOT NULL,
    description TEXT,
    category_id INT,
    supplier_id INT,
    unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    cost_price DECIMAL(12, 2) DEFAULT 0.00,
    current_stock INT DEFAULT 0,
    min_stock_threshold INT DEFAULT 10,
    max_stock_threshold INT DEFAULT 1000,
    unit VARCHAR(50) DEFAULT 'piece',
    warranty_eligible BOOLEAN DEFAULT FALSE,
    warranty_period_months INT DEFAULT 0,
    stock_status ENUM('in_stock', 'low_stock', 'out_of_stock') DEFAULT 'in_stock',
    barcode VARCHAR(100),
    location VARCHAR(100),
    image_url VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
    INDEX idx_product_code (product_code),
    INDEX idx_stock_status (stock_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Stock Movements
CREATE TABLE stock_movements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id INT NOT NULL,
    movement_type ENUM('in', 'out', 'adjustment') NOT NULL,
    quantity INT NOT NULL,
    reference_type VARCHAR(50),
    reference_id INT,
    previous_stock INT NOT NULL,
    new_stock INT NOT NULL,
    unit_cost DECIMAL(12, 2),
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_product_movement (product_id, created_at),
    INDEX idx_reference (reference_type, reference_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Services
CREATE TABLE services (
    id INT PRIMARY KEY AUTO_INCREMENT,
    service_code VARCHAR(100) UNIQUE NOT NULL,
    service_name VARCHAR(300) NOT NULL,
    description TEXT,
    category_id INT,
    labor_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    estimated_duration INT DEFAULT 60 COMMENT 'Duration in minutes',
    warranty_covered BOOLEAN DEFAULT FALSE,
    warranty_labor_percentage DECIMAL(5, 2) DEFAULT 0.00 COMMENT 'Percentage of labor covered under warranty',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_service_code (service_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Clients
CREATE TABLE clients (
    id INT PRIMARY KEY AUTO_INCREMENT,
    client_code VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(150) NOT NULL,
    last_name VARCHAR(150) NOT NULL,
    email VARCHAR(200),
    phone VARCHAR(50) NOT NULL,
    mobile VARCHAR(50),
    address TEXT,
    city VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'USA',
    
    -- Vehicle Information
    vehicle_model VARCHAR(200),
    vehicle_vin VARCHAR(100) UNIQUE,
    vehicle_year INT,
    vehicle_color VARCHAR(50),
    vehicle_plate VARCHAR(50),
    purchase_date DATE,
    
    -- Warranty Information
    warranty_start_date DATE,
    warranty_end_date DATE,
    warranty_status ENUM('active', 'expired', 'none') DEFAULT 'none',
    warranty_type VARCHAR(100),
    
    -- Financial
    credit_limit DECIMAL(12, 2) DEFAULT 0.00,
    outstanding_balance DECIMAL(12, 2) DEFAULT 0.00,
    
    notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_client_code (client_code),
    INDEX idx_vehicle_vin (vehicle_vin),
    INDEX idx_warranty_status (warranty_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Service History
CREATE TABLE service_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    client_id INT NOT NULL,
    service_id INT,
    service_date DATE NOT NULL,
    mileage INT,
    notes TEXT,
    technician_id INT,
    status ENUM('scheduled', 'in_progress', 'completed', 'cancelled') DEFAULT 'scheduled',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
    FOREIGN KEY (technician_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Invoices
CREATE TABLE invoices (
    id INT PRIMARY KEY AUTO_INCREMENT,
    invoice_number VARCHAR(100) UNIQUE NOT NULL,
    client_id INT NOT NULL,
    invoice_date DATE NOT NULL,
    due_date DATE,
    
    -- Status workflow: draft -> validated -> paid
    status ENUM('draft', 'validated', 'partially_paid', 'paid', 'cancelled') DEFAULT 'draft',
    
    -- Financial fields
    subtotal DECIMAL(12, 2) DEFAULT 0.00,
    tax_rate DECIMAL(5, 2) DEFAULT 0.00,
    tax_amount DECIMAL(12, 2) DEFAULT 0.00,
    discount_amount DECIMAL(12, 2) DEFAULT 0.00,
    warranty_discount DECIMAL(12, 2) DEFAULT 0.00 COMMENT 'Parts covered under warranty',
    total_amount DECIMAL(12, 2) DEFAULT 0.00,
    paid_amount DECIMAL(12, 2) DEFAULT 0.00,
    balance_due DECIMAL(12, 2) DEFAULT 0.00,
    
    notes TEXT,
    terms_conditions TEXT,
    
    validated_at TIMESTAMP NULL,
    validated_by INT,
    
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE RESTRICT,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (validated_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_invoice_number (invoice_number),
    INDEX idx_status (status),
    INDEX idx_client (client_id),
    INDEX idx_date (invoice_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Invoice Items
CREATE TABLE invoice_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    invoice_id INT NOT NULL,
    item_type ENUM('product', 'service') NOT NULL,
    product_id INT,
    service_id INT,
    
    description VARCHAR(500) NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL DEFAULT 1,
    unit_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    discount_percentage DECIMAL(5, 2) DEFAULT 0.00,
    
    -- Warranty handling
    is_warranty BOOLEAN DEFAULT FALSE,
    warranty_coverage_percentage DECIMAL(5, 2) DEFAULT 0.00,
    
    line_total DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
    FOREIGN KEY (service_id) REFERENCES services(id) ON DELETE SET NULL,
    INDEX idx_invoice (invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Payment Transactions
CREATE TABLE payment_transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    invoice_id INT NOT NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    payment_method ENUM('cash', 'card', 'bank_transfer', 'check', 'other') DEFAULT 'cash',
    reference_number VARCHAR(200),
    bank_account VARCHAR(200),
    notes TEXT,
    received_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT,
    FOREIGN KEY (received_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_invoice_payment (invoice_id),
    INDEX idx_payment_date (payment_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Bank Transactions (Financial Module)
CREATE TABLE bank_transactions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    transaction_date DATE NOT NULL,
    transaction_type ENUM('income', 'expense') NOT NULL,
    category VARCHAR(100) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    
    -- Link to invoice payment if applicable
    payment_transaction_id INT,
    
    description TEXT NOT NULL,
    reference_number VARCHAR(200),
    payment_method ENUM('cash', 'card', 'bank_transfer', 'check', 'other'),
    bank_account VARCHAR(200),
    
    -- For expenses
    supplier_id INT,
    expense_category VARCHAR(100),
    
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (payment_transaction_id) REFERENCES payment_transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_transaction_date (transaction_date),
    INDEX idx_type (transaction_type),
    INDEX idx_category (category)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create views for reporting

-- Stock Status View
CREATE OR REPLACE VIEW v_stock_status AS
SELECT 
    p.id,
    p.product_code,
    p.product_name,
    c.category_name,
    p.current_stock,
    p.min_stock_threshold,
    p.stock_status,
    p.unit_price,
    p.current_stock * p.unit_price AS stock_value,
    s.supplier_name
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN suppliers s ON p.supplier_id = s.id
WHERE p.is_active = TRUE;

-- Low Stock Alert View
CREATE OR REPLACE VIEW v_low_stock_alerts AS
SELECT 
    p.id,
    p.product_code,
    p.product_name,
    c.category_name,
    p.current_stock,
    p.min_stock_threshold,
    p.min_stock_threshold - p.current_stock AS stock_deficit,
    s.supplier_name,
    s.phone AS supplier_phone
FROM products p
LEFT JOIN categories c ON p.category_id = c.id
LEFT JOIN suppliers s ON p.supplier_id = s.id
WHERE p.is_active = TRUE 
AND (p.stock_status = 'low_stock' OR p.stock_status = 'out_of_stock');

-- Invoice Summary View
CREATE OR REPLACE VIEW v_invoice_summary AS
SELECT 
    i.id,
    i.invoice_number,
    i.invoice_date,
    i.status,
    CONCAT(c.first_name, ' ', c.last_name) AS client_name,
    c.phone AS client_phone,
    i.total_amount,
    i.paid_amount,
    i.balance_due,
    i.warranty_discount,
    u.full_name AS created_by_name
FROM invoices i
INNER JOIN clients c ON i.client_id = c.id
LEFT JOIN users u ON i.created_by = u.id;

-- Daily Revenue View
CREATE OR REPLACE VIEW v_daily_revenue AS
SELECT 
    payment_date,
    COUNT(*) AS payment_count,
    SUM(amount) AS total_revenue
FROM payment_transactions
GROUP BY payment_date
ORDER BY payment_date DESC;

-- Client Outstanding Balance View
CREATE OR REPLACE VIEW v_client_balances AS
SELECT 
    c.id,
    c.client_code,
    CONCAT(c.first_name, ' ', c.last_name) AS client_name,
    c.phone,
    c.outstanding_balance,
    COUNT(i.id) AS unpaid_invoices,
    SUM(CASE WHEN i.status IN ('validated', 'partially_paid') THEN i.balance_due ELSE 0 END) AS total_due
FROM clients c
LEFT JOIN invoices i ON c.id = i.client_id AND i.status IN ('validated', 'partially_paid')
WHERE c.is_active = TRUE
GROUP BY c.id, c.client_code, c.first_name, c.last_name, c.phone, c.outstanding_balance
HAVING c.outstanding_balance > 0 OR total_due > 0;
