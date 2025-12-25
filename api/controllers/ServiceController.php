<?php
class ServiceController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $stmt = $this->db->query("
            SELECT s.*, c.category_name 
            FROM services s
            LEFT JOIN categories c ON s.category_id = c.id
            WHERE s.is_active = 1
            ORDER BY s.service_name
        ");
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("
            SELECT s.*, c.category_name 
            FROM services s
            LEFT JOIN categories c ON s.category_id = c.id
            WHERE s.id = ?
        ");
        $stmt->execute([$id]);
        $service = $stmt->fetch();
        
        echo json_encode(['success' => true, 'data' => $service]);
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $stmt = $this->db->prepare("
            INSERT INTO services (service_code, service_name, description, category_id, labor_cost, estimated_duration, warranty_covered, warranty_labor_percentage)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $data['service_code'],
            $data['service_name'],
            $data['description'] ?? null,
            $data['category_id'] ?? null,
            $data['labor_cost'] ?? 0,
            $data['estimated_duration'] ?? 60,
            $data['warranty_covered'] ?? 0,
            $data['warranty_labor_percentage'] ?? 0
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Service created', 'id' => $this->db->lastInsertId()]);
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $stmt = $this->db->prepare("
            UPDATE services SET service_name = ?, description = ?, category_id = ?, labor_cost = ?, estimated_duration = ?, warranty_covered = ?, warranty_labor_percentage = ?
            WHERE id = ?
        ");
        
        $stmt->execute([
            $data['service_name'],
            $data['description'] ?? null,
            $data['category_id'] ?? null,
            $data['labor_cost'] ?? 0,
            $data['estimated_duration'] ?? 60,
            $data['warranty_covered'] ?? 0,
            $data['warranty_labor_percentage'] ?? 0,
            $id
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Service updated']);
    }
    
    public function delete($id) {
        $stmt = $this->db->prepare("UPDATE services SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Service deleted']);
    }
    
    public function handleAction($action, $id) {
        if ($action === 'stats') {
            $this->getStats($id);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Action not found']);
        }
    }
    
    private function getStats($id) {
        $from = $_GET['from'] ?? date('Y-m-01');
        $to = $_GET['to'] ?? date('Y-m-t');
        
        // Get usage count and total revenue
        $stmt = $this->db->prepare("
            SELECT 
                COUNT(*) as usage_count,
                COALESCE(SUM(ii.line_total), 0) as total_revenue
            FROM invoice_items ii
            INNER JOIN invoices i ON ii.invoice_id = i.id
            WHERE ii.service_id = ? 
            AND i.status != 'cancelled'
            AND i.invoice_date BETWEEN ? AND ?
        ");
        $stmt->execute([$id, $from, $to]);
        $summary = $stmt->fetch();
        
        // Get transaction details
        $stmt = $this->db->prepare("
            SELECT 
                i.invoice_date as date,
                i.invoice_number,
                CONCAT(c.first_name, ' ', c.last_name) as client_name,
                ii.line_total as amount
            FROM invoice_items ii
            INNER JOIN invoices i ON ii.invoice_id = i.id
            INNER JOIN clients c ON i.client_id = c.id
            WHERE ii.service_id = ? 
            AND i.status != 'cancelled'
            AND i.invoice_date BETWEEN ? AND ?
            ORDER BY i.invoice_date DESC
        ");
        $stmt->execute([$id, $from, $to]);
        $transactions = $stmt->fetchAll();
        
        echo json_encode([
            'success' => true, 
            'data' => [
                'usage_count' => $summary['usage_count'],
                'total_revenue' => $summary['total_revenue'],
                'transactions' => $transactions
            ]
        ]);
    }
}
