<?php
class QuoteController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $stmt = $this->db->query("
            SELECT q.*, CONCAT(c.first_name, ' ', c.last_name) as client_name
            FROM quotes q
            INNER JOIN clients c ON q.client_id = c.id
            ORDER BY q.created_at DESC
            LIMIT 100
        ");
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("
            SELECT q.*, 
                CONCAT(c.first_name, ' ', c.last_name) as client_name,
                c.phone as client_phone,
                c.email as client_email,
                c.address as client_address
            FROM quotes q
            INNER JOIN clients c ON q.client_id = c.id
            WHERE q.id = ?
        ");
        $stmt->execute([$id]);
        $quote = $stmt->fetch();
        
        if ($quote) {
            $itemsStmt = $this->db->prepare("
                SELECT qi.*,
                    CASE 
                        WHEN qi.item_type = 'product' THEN p.product_name
                        WHEN qi.item_type = 'service' THEN s.service_name
                    END as item_name
                FROM quote_items qi
                LEFT JOIN products p ON qi.product_id = p.id
                LEFT JOIN services s ON qi.service_id = s.id
                WHERE qi.quote_id = ?
            ");
            $itemsStmt->execute([$id]);
            $quote['items'] = $itemsStmt->fetchAll();
            echo json_encode(['success' => true, 'data' => $quote]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Quote not found']);
        }
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        try {
            $this->db->beginTransaction();
            
            // Generate Quote Number
            $stmt = $this->db->query("SELECT COUNT(*) as count FROM quotes");
            $count = $stmt->fetch()['count'];
            $quoteNumber = 'Q-' . date('Y') . '-' . str_pad($count + 1, 4, '0', STR_PAD_LEFT);
            
            $stmt = $this->db->prepare("
                INSERT INTO quotes (quote_number, client_id, quote_date, valid_until, notes)
                VALUES (?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $quoteNumber,
                $data['client_id'],
                $data['quote_date'] ?? date('Y-m-d'),
                $data['valid_until'] ?? date('Y-m-d', strtotime('+30 days')),
                $data['notes'] ?? null
            ]);
            
            $quoteId = $this->db->lastInsertId();
            
            // Add Items
            $total = 0;
            foreach ($data['items'] as $item) {
                $lineTotal = $item['quantity'] * $item['price'];
                $total += $lineTotal;
                
                $itemStmt = $this->db->prepare("
                    INSERT INTO quote_items (quote_id, item_type, product_id, service_id, description, quantity, unit_price, line_total)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                $itemStmt->execute([
                    $quoteId,
                    $item['type'],
                    $item['type'] === 'product' ? $item['id'] : null,
                    $item['type'] === 'service' ? $item['id'] : null,
                    $item['name'],
                    $item['quantity'],
                    $item['price'],
                    $lineTotal
                ]);
            }
            
            // Update Totals
            $tax = $total * 0.19;
            $grandTotal = $total + $tax;
            
            $updateStmt = $this->db->prepare("UPDATE quotes SET subtotal_amount = ?, tax_amount = ?, total_amount = ? WHERE id = ?");
            $updateStmt->execute([$total, $tax, $grandTotal, $quoteId]);
            
            $this->db->commit();
            echo json_encode(['success' => true, 'message' => 'Quote created', 'id' => $quoteId]);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            http_response_code(500);
            echo json_encode(['error' => $e->getMessage()]);
        }
    }
    
    public function update($id) {
        // Implement update logic if needed
    }
    
    public function delete($id) {
        $stmt = $this->db->prepare("DELETE FROM quotes WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Quote deleted']);
    }
    
    public function handleAction($action, $id) {
        if ($action === 'convert-to-invoice') {
            $this->convertToInvoice($id);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Action not found']);
        }
    }
    
    private function convertToInvoice($id) {
        // Logic to convert quote to invoice
        // 1. Get Quote Data
        // 2. Create Invoice
        // 3. Update Quote Status to 'accepted'
    }
}
