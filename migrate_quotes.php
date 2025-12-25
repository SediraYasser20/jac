<?php
require_once 'config/database.php';

try {
    $db = getDB();
    
    // Create Quotes Table
    $db->exec("CREATE TABLE IF NOT EXISTS quotes (
        id INT AUTO_INCREMENT PRIMARY KEY,
        quote_number VARCHAR(20) UNIQUE NOT NULL,
        client_id INT NOT NULL,
        quote_date DATE NOT NULL,
        valid_until DATE,
        status ENUM('draft', 'validated', 'accepted', 'rejected') DEFAULT 'draft',
        subtotal_amount DECIMAL(10,2) DEFAULT 0,
        tax_amount DECIMAL(10,2) DEFAULT 0,
        total_amount DECIMAL(10,2) DEFAULT 0,
        notes TEXT,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (client_id) REFERENCES clients(id)
    )");
    
    // Create Quote Items Table
    $db->exec("CREATE TABLE IF NOT EXISTS quote_items (
        id INT AUTO_INCREMENT PRIMARY KEY,
        quote_id INT NOT NULL,
        item_type ENUM('product', 'service') NOT NULL,
        product_id INT,
        service_id INT,
        description TEXT,
        quantity INT NOT NULL DEFAULT 1,
        unit_price DECIMAL(10,2) NOT NULL,
        line_total DECIMAL(10,2) NOT NULL,
        FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
    )");
    
    echo "Migration successful";
} catch (Exception $e) {
    echo "Error: " . $e->getMessage();
}
