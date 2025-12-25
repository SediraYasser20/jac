<?php
class PaymentController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $stmt = $this->db->query("
            SELECT pt.*, i.invoice_number, CONCAT(c.first_name, ' ', c.last_name) as client_name
            FROM payment_transactions pt
            INNER JOIN invoices i ON pt.invoice_id = i.id
            INNER JOIN clients c ON i.client_id = c.id
            ORDER BY pt.payment_date DESC
            LIMIT 100
        ");
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("
            SELECT pt.*, i.invoice_number, CONCAT(c.first_name, ' ', c.last_name) as client_name
            FROM payment_transactions pt
            INNER JOIN invoices i ON pt.invoice_id = i.id
            INNER JOIN clients c ON i.client_id = c.id
            WHERE pt.id = ?
        ");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'data' => $stmt->fetch()]);
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        try {
            $this->db->beginTransaction();
            
            // Insert payment
            $stmt = $this->db->prepare("
                INSERT INTO payment_transactions (invoice_id, payment_date, amount, payment_method, reference_number, bank_account, notes)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['invoice_id'],
                $data['payment_date'] ?? date('Y-m-d'),
                $data['amount'],
                $data['payment_method'] ?? 'cash',
                $data['reference_number'] ?? null,
                $data['bank_account'] ?? null,
                $data['notes'] ?? null
            ]);
            
            $paymentId = $this->db->lastInsertId();
            
            // Update invoice
            $this->updateInvoicePaymentStatus($data['invoice_id']);
            
            // Create bank transaction for income
            $bankStmt = $this->db->prepare("
                INSERT INTO bank_transactions (transaction_date, transaction_type, category, amount, payment_transaction_id, description, payment_method, bank_account)
                VALUES (?, 'income', 'Customer Payment', ?, ?, ?, ?, ?)
            ");
            $bankStmt->execute([
                $data['payment_date'] ?? date('Y-m-d'),
                $data['amount'],
                $paymentId,
                "Payment for invoice",
                $data['payment_method'] ?? 'cash',
                $data['bank_account'] ?? null
            ]);
            
            $this->db->commit();
            echo json_encode(['success' => true, 'message' => 'Payment recorded', 'id' => $paymentId]);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        }
    }
    
    public function update($id) {
        http_response_code(400);
        echo json_encode(['error' => 'Payments cannot be updated']);
    }
    
    public function delete($id) {
        http_response_code(400);
        echo json_encode(['error' => 'Payments cannot be deleted']);
    }
    
    public function handleAction($action, $id) {
        http_response_code(404);
        echo json_encode(['error' => 'Action not found']);
    }
    
    private function updateInvoicePaymentStatus($invoiceId) {
        // Calculate total payments
        $stmt = $this->db->prepare("SELECT SUM(amount) as total_paid FROM payment_transactions WHERE invoice_id = ?");
        $stmt->execute([$invoiceId]);
        $totalPaid = $stmt->fetch()['total_paid'] ?? 0;
        
        // Get invoice total
        $invoiceStmt = $this->db->prepare("SELECT total_amount FROM invoices WHERE id = ?");
        $invoiceStmt->execute([$invoiceId]);
        $invoice = $invoiceStmt->fetch();
        $totalAmount = $invoice['total_amount'];
        
        $balanceDue = $totalAmount - $totalPaid;
        
        // Determine status
        if ($totalPaid >= $totalAmount) {
            $status = 'paid';
        } elseif ($totalPaid > 0) {
            $status = 'partially_paid';
        } else {
            $status = 'validated';
        }
        
        // Update invoice
        $updateStmt = $this->db->prepare("
            UPDATE invoices SET paid_amount = ?, balance_due = ?, status = ? WHERE id = ?
        ");
        $updateStmt->execute([$totalPaid, $balanceDue, $status, $invoiceId]);
        
        // Update client outstanding balance
        $clientStmt = $this->db->prepare("SELECT client_id FROM invoices WHERE id = ?");
        $clientStmt->execute([$invoiceId]);
        $clientId = $clientStmt->fetch()['client_id'];
        
        $balanceStmt = $this->db->prepare("
            SELECT SUM(balance_due) as total_balance 
            FROM invoices 
            WHERE client_id = ? AND status IN ('validated', 'partially_paid')
        ");
        $balanceStmt->execute([$clientId]);
        $totalBalance = $balanceStmt->fetch()['total_balance'] ?? 0;
        
        $updateClientStmt = $this->db->prepare("UPDATE clients SET outstanding_balance = ? WHERE id = ?");
        $updateClientStmt->execute([$totalBalance, $clientId]);
    }
}
