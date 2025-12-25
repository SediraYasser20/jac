<?php
class DashboardController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $today = date('Y-m-d');
        $thisMonth = date('Y-m-01');
        
        // Today's revenue
        $revenueStmt = $this->db->prepare("
            SELECT COALESCE(SUM(amount), 0) as today_revenue 
            FROM payment_transactions 
            WHERE payment_date = ?
        ");
        $revenueStmt->execute([$today]);
        $todayRevenue = $revenueStmt->fetch()['today_revenue'];
        
        // Pending invoices
        $pendingStmt = $this->db->query("
            SELECT COUNT(*) as count, COALESCE(SUM(balance_due), 0) as total
            FROM invoices 
            WHERE is_active = 1 AND status IN ('validated', 'partially_paid')
        ");
        $pending = $pendingStmt->fetch();
        
        // Low stock items
        $lowStockStmt = $this->db->query("
            SELECT COUNT(*) as count 
            FROM products 
            WHERE is_active = 1 AND stock_status IN ('low_stock', 'out_of_stock')
        ");
        $lowStockCount = $lowStockStmt->fetch()['count'];
        
        // Monthly revenue
        $monthlyStmt = $this->db->prepare("
            SELECT COALESCE(SUM(amount), 0) as monthly_revenue 
            FROM payment_transactions 
            WHERE payment_date >= ?
        ");
        $monthlyStmt->execute([$thisMonth]);
        $monthlyRevenue = $monthlyStmt->fetch()['monthly_revenue'];
        
        // Recent invoices
        $recentInvoicesStmt = $this->db->query("
            SELECT i.*, CONCAT(c.first_name, ' ', c.last_name) as client_name
            FROM invoices i
            INNER JOIN clients c ON i.client_id = c.id
            WHERE i.is_active = 1
            ORDER BY i.created_at DESC
            LIMIT 10
        ");
        $recentInvoices = $recentInvoicesStmt->fetchAll();
        
        // Top products by sales
        $topProductsStmt = $this->db->query("
            SELECT p.product_name, SUM(ii.quantity) as total_sold, SUM(ii.line_total) as revenue
            FROM invoice_items ii
            INNER JOIN products p ON ii.product_id = p.id
            INNER JOIN invoices i ON ii.invoice_id = i.id
            WHERE i.is_active = 1 AND i.status != 'cancelled' AND i.invoice_date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
            GROUP BY p.id, p.product_name
            ORDER BY total_sold DESC
            LIMIT 5
        ");
        $topProducts = $topProductsStmt->fetchAll();
        
        // Bank Balance
        $bankStmt = $this->db->query("
            SELECT 
                SUM(CASE WHEN transaction_type = 'income' THEN amount ELSE 0 END) -
                SUM(CASE WHEN transaction_type = 'expense' THEN amount ELSE 0 END) as balance
            FROM bank_transactions
        ");
        $bankBalance = $bankStmt->fetch()['balance'] ?? 0;
        
        echo json_encode([
            'success' => true,
            'data' => [
                'today_revenue' => $todayRevenue,
                'monthly_revenue' => $monthlyRevenue,
                'pending_invoices_count' => $pending['count'],
                'pending_invoices_amount' => $pending['total'],
                'low_stock_count' => $lowStockCount,
                'bank_balance' => $bankBalance,
                'recent_invoices' => $recentInvoices,
                'top_products' => $topProducts
            ]
        ]);
    }
    
    public function getOne($id) {}
    public function create() {}
    public function update($id) {}
    public function delete($id) {}
    public function handleAction($action, $id) {}
}
