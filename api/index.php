<?php
/**
 * API Router
 * JAC Service Center Management System
 */

header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

require_once __DIR__ . '/../config/database.php';
require_once __DIR__ . '/controllers/ProductController.php';
require_once __DIR__ . '/controllers/ServiceController.php';
require_once __DIR__ . '/controllers/ClientController.php';
require_once __DIR__ . '/controllers/InvoiceController.php';
require_once __DIR__ . '/controllers/PaymentController.php';
require_once __DIR__ . '/controllers/BankController.php';
require_once __DIR__ . '/controllers/DashboardController.php';
require_once __DIR__ . '/controllers/ReportController.php';
require_once __DIR__ . '/controllers/SupplierController.php';
require_once __DIR__ . '/controllers/CategoryController.php';
require_once __DIR__ . '/controllers/QuoteController.php';

// Simple Migration Check (ERP Style - ensure schema is up to date)
try {
    $db = getDB();
    $db->query("SELECT is_active FROM invoices LIMIT 1");
} catch (Exception $e) {
    try {
        $db->exec("ALTER TABLE invoices ADD COLUMN is_active BOOLEAN DEFAULT TRUE AFTER notes");
    } catch (Exception $e2) {
        // Ignore if fails
    }
}

// Quotes Migration
try {
    $db = getDB();
    $db->query("SELECT 1 FROM quotes LIMIT 1");
} catch (Exception $e) {
    try {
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
    } catch (Exception $e2) {
        // Ignore
    }
}

// Get request method and URI
$method = $_SERVER['REQUEST_METHOD'];
$request_uri = $_SERVER['REQUEST_URI'];

// Parse the URI
$uri_parts = explode('?', $request_uri);
$path = $uri_parts[0];

// Remove base path if exists
$base_path = '/api';
if (strpos($path, $base_path) === 0) {
    $path = substr($path, strlen($base_path));
}

// Split path into segments
$segments = array_filter(explode('/', $path));
$segments = array_values($segments);

// Get resource and ID
$resource = isset($segments[0]) ? $segments[0] : '';
$id = isset($segments[1]) ? $segments[1] : null;
$action = isset($segments[2]) ? $segments[2] : null;

// Route the request
try {
    switch ($resource) {
        case 'products':
            $controller = new ProductController();
            break;
        case 'services':
            $controller = new ServiceController();
            break;
        case 'clients':
            $controller = new ClientController();
            break;
        case 'invoices':
            $controller = new InvoiceController();
            break;
        case 'payments':
            $controller = new PaymentController();
            break;
        case 'bank':
            $controller = new BankController();
            break;
        case 'dashboard':
            $controller = new DashboardController();
            break;
        case 'reports':
            $controller = new ReportController();
            break;
        case 'suppliers':
            $controller = new SupplierController();
            break;
        case 'categories':
            $controller = new CategoryController();
            break;
        case 'quotes':
            $controller = new QuoteController();
            break;
        case 'reports':
            $controller = new ReportController();
            break;
        default:
            http_response_code(404);
            echo json_encode(['error' => 'Resource not found']);
            exit();
    }
    
    // Handle the request based on method
    switch ($method) {
        case 'GET':
            if ($action) {
                $controller->handleAction($action, $id);
            } elseif ($id) {
                $controller->getOne($id);
            } else {
                $controller->getAll();
            }
            break;
        case 'POST':
            if ($action) {
                $controller->handleAction($action, $id);
            } else {
                $controller->create();
            }
            break;
        case 'PUT':
            $controller->update($id);
            break;
        case 'DELETE':
            $controller->delete($id);
            break;
        default:
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
            break;
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'error' => 'Server error',
        'message' => $e->getMessage()
    ]);
}
