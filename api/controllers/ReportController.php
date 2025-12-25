<?php
class ReportController {
    private $db;
    public function __construct() { $this->db = getDB(); }
    public function getAll() {
        // Default to dashboard summary
        $this->getDashboardStats();
    }

    public function handleAction($action, $id) {
        $from = $_GET['from'] ?? date('Y-m-01');
        $to = $_GET['to'] ?? date('Y-m-t');

        switch ($action) {
            case 'sales':
                $this->getSalesStats($from, $to);
                break;
            case 'stock':
                $this->getStockStats();
                break;
            case 'financial':
                $this->getFinancialStats($from, $to);
                break;
            default:
                http_response_code(404);
                echo json_encode(['error' => 'Report type not found']);
        }
    }

    private function getDashboardStats() {
        // ... (Keep existing dashboard logic if needed, or redirect)
    }

    private function getSalesStats($from, $to) {
        // Revenue over time
        $revenueStmt = $this->db->prepare("
            SELECT DATE(invoice_date) as date, SUM(total_amount) as total
            FROM invoices
            WHERE status != 'cancelled' AND invoice_date BETWEEN ? AND ?
            GROUP BY DATE(invoice_date)
            ORDER BY date
        ");
        $revenueStmt->execute([$from, $to]);
        
        // Top Products
        $productsStmt = $this->db->prepare("
            SELECT p.product_name, SUM(ii.quantity) as quantity, SUM(ii.line_total) as revenue
            FROM invoice_items ii
            JOIN products p ON ii.product_id = p.id
            JOIN invoices i ON ii.invoice_id = i.id
            WHERE i.status != 'cancelled' AND i.invoice_date BETWEEN ? AND ?
            GROUP BY p.id
            ORDER BY revenue DESC
            LIMIT 10
        ");
        $productsStmt->execute([$from, $to]);

        // Top Services
        $servicesStmt = $this->db->prepare("
            SELECT s.service_name, COUNT(*) as count, SUM(ii.line_total) as revenue
            FROM invoice_items ii
            JOIN services s ON ii.service_id = s.id
            JOIN invoices i ON ii.invoice_id = i.id
            WHERE i.status != 'cancelled' AND i.invoice_date BETWEEN ? AND ?
            GROUP BY s.id
            ORDER BY revenue DESC
            LIMIT 10
        ");
        $servicesStmt->execute([$from, $to]);

        echo json_encode([
            'success' => true,
            'data' => [
                'revenue_chart' => $revenueStmt->fetchAll(),
                'top_products' => $productsStmt->fetchAll(),
                'top_services' => $servicesStmt->fetchAll()
            ]
        ]);
    }

    private function getStockStats() {
        // Stock Value
        $valueStmt = $this->db->query("
            SELECT SUM(current_stock * unit_price) as total_value, COUNT(*) as total_items
            FROM products
            WHERE is_active = 1
        ");
        
        // Low Stock
        $lowStockStmt = $this->db->query("
            SELECT product_name, current_stock, min_stock_level
            FROM products
            WHERE is_active = 1 AND current_stock <= min_stock_level
            ORDER BY current_stock ASC
        ");

        echo json_encode([
            'success' => true,
            'data' => [
                'inventory_summary' => $valueStmt->fetch(),
                'low_stock_items' => $lowStockStmt->fetchAll()
            ]
        ]);
    }

    private function getFinancialStats($from, $to) {
        // Income vs Expenses
        $stmt = $this->db->prepare("
            SELECT 
                SUM(CASE WHEN transaction_type = 'income' THEN amount ELSE 0 END) as total_income,
                SUM(CASE WHEN transaction_type = 'expense' THEN amount ELSE 0 END) as total_expense
            FROM bank_transactions
            WHERE transaction_date BETWEEN ? AND ?
        ");
        $stmt->execute([$from, $to]);
        
        echo json_encode([
            'success' => true,
            'data' => $stmt->fetch()
        ]);
    }
}
