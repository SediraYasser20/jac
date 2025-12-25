<?php
class BankController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $from = $_GET['from'] ?? '';
        $to = $_GET['to'] ?? '';
        $type = $_GET['type'] ?? '';
        
        $sql = "SELECT * FROM bank_transactions WHERE 1=1";
        $params = [];
        
        if ($from) {
            $sql .= " AND transaction_date >= ?";
            $params[] = $from;
        }
        if ($to) {
            $sql .= " AND transaction_date <= ?";
            $params[] = $to;
        }
        if ($type) {
            $sql .= " AND transaction_type = ?";
            $params[] = $type;
        }
        
        $sql .= " ORDER BY transaction_date DESC, created_at DESC LIMIT 200";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("SELECT * FROM bank_transactions WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'data' => $stmt->fetch()]);
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $stmt = $this->db->prepare("
            INSERT INTO bank_transactions (transaction_date, transaction_type, category, amount, description, reference_number, payment_method, bank_account, supplier_id, expense_category, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $data['transaction_date'] ?? date('Y-m-d'),
            $data['transaction_type'],
            $data['category'],
            $data['amount'],
            $data['description'],
            $data['reference_number'] ?? null,
            $data['payment_method'] ?? null,
            $data['bank_account'] ?? null,
            $data['supplier_id'] ?? null,
            $data['expense_category'] ?? null,
            $data['notes'] ?? null
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Transaction created', 'id' => $this->db->lastInsertId()]);
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $stmt = $this->db->prepare("
            UPDATE bank_transactions SET transaction_date = ?, category = ?, amount = ?, description = ?, reference_number = ?, notes = ?
            WHERE id = ?
        ");
        
        $stmt->execute([
            $data['transaction_date'],
            $data['category'],
            $data['amount'],
            $data['description'],
            $data['reference_number'] ?? null,
            $data['notes'] ?? null,
            $id
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Transaction updated']);
    }
    
    public function delete($id) {
        $stmt = $this->db->prepare("DELETE FROM bank_transactions WHERE id = ? AND payment_transaction_id IS NULL");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Transaction deleted']);
    }
    
    public function handleAction($action, $id) {
        if ($action === 'summary') {
            $this->getSummary();
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Action not found']);
        }
    }
    
    private function getSummary() {
        $from = $_GET['from'] ?? date('Y-m-01');
        $to = $_GET['to'] ?? date('Y-m-d');
        
        $stmt = $this->db->prepare("
            SELECT 
                SUM(CASE WHEN transaction_type = 'income' THEN amount ELSE 0 END) as total_income,
                SUM(CASE WHEN transaction_type = 'expense' THEN amount ELSE 0 END) as total_expense
            FROM bank_transactions
            WHERE transaction_date BETWEEN ? AND ?
        ");
        $stmt->execute([$from, $to]);
        $summary = $stmt->fetch();
        
        $summary['net_cash_flow'] = $summary['total_income'] - $summary['total_expense'];
        
        echo json_encode(['success' => true, 'data' => $summary]);
    }
}
