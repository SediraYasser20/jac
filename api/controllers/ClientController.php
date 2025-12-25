<?php
/**
 * Client Controller
 */

class ClientController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $search = $_GET['search'] ?? '';
        
        $sql = "SELECT * FROM clients WHERE is_active = 1";
        $params = [];
        
        if ($search) {
            $sql .= " AND (first_name LIKE ? OR last_name LIKE ? OR phone LIKE ? OR vehicle_vin LIKE ? OR client_code LIKE ?)";
            $searchTerm = "%$search%";
            $params = [$searchTerm, $searchTerm, $searchTerm, $searchTerm, $searchTerm];
        }
        
        $sql .= " ORDER BY created_at DESC LIMIT 100";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $clients = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'data' => $clients]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("SELECT * FROM clients WHERE id = ?");
        $stmt->execute([$id]);
        $client = $stmt->fetch();
        
        if ($client) {
            // Get invoices
            $invoicesStmt = $this->db->prepare("
                SELECT * FROM invoices WHERE client_id = ? ORDER BY created_at DESC LIMIT 20
            ");
            $invoicesStmt->execute([$id]);
            $client['invoices'] = $invoicesStmt->fetchAll();
            
            echo json_encode(['success' => true, 'data' => $client]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Client not found']);
        }
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Generate client code
        $clientCode = $this->generateClientCode();
        
        // Determine warranty status
        $warrantyStatus = 'none';
        if (!empty($data['warranty_end_date'])) {
            $warrantyStatus = (strtotime($data['warranty_end_date']) > time()) ? 'active' : 'expired';
        }
        
        $stmt = $this->db->prepare("
            INSERT INTO clients (
                client_code, first_name, last_name, email, phone, mobile, address, city, postal_code, country,
                vehicle_model, vehicle_vin, vehicle_year, vehicle_color, vehicle_plate, purchase_date,
                warranty_start_date, warranty_end_date, warranty_status, warranty_type, credit_limit, notes
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $clientCode,
            $data['first_name'],
            $data['last_name'],
            $data['email'] ?? null,
            $data['phone'],
            $data['mobile'] ?? null,
            $data['address'] ?? null,
            $data['city'] ?? null,
            $data['postal_code'] ?? null,
            $data['country'] ?? 'USA',
            $data['vehicle_model'] ?? null,
            $data['vehicle_vin'] ?? null,
            $data['vehicle_year'] ?? null,
            $data['vehicle_color'] ?? null,
            $data['vehicle_plate'] ?? null,
            $data['purchase_date'] ?? null,
            $data['warranty_start_date'] ?? null,
            $data['warranty_end_date'] ?? null,
            $warrantyStatus,
            $data['warranty_type'] ?? null,
            $data['credit_limit'] ?? 0,
            $data['notes'] ?? null
        ]);
        
        echo json_encode([
            'success' => true,
            'message' => 'Client created successfully',
            'id' => $this->db->lastInsertId(),
            'client_code' => $clientCode
        ]);
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $warrantyStatus = 'none';
        if (!empty($data['warranty_end_date'])) {
            $warrantyStatus = (strtotime($data['warranty_end_date']) > time()) ? 'active' : 'expired';
        }
        
        $stmt = $this->db->prepare("
            UPDATE clients SET
                first_name = ?, last_name = ?, email = ?, phone = ?, mobile = ?, address = ?, city = ?, postal_code = ?, country = ?,
                vehicle_model = ?, vehicle_vin = ?, vehicle_year = ?, vehicle_color = ?, vehicle_plate = ?, purchase_date = ?,
                warranty_start_date = ?, warranty_end_date = ?, warranty_status = ?, warranty_type = ?, credit_limit = ?, notes = ?
            WHERE id = ?
        ");
        
        $stmt->execute([
            $data['first_name'],
            $data['last_name'],
            $data['email'] ?? null,
            $data['phone'],
            $data['mobile'] ?? null,
            $data['address'] ?? null,
            $data['city'] ?? null,
            $data['postal_code'] ?? null,
            $data['country'] ?? 'USA',
            $data['vehicle_model'] ?? null,
            $data['vehicle_vin'] ?? null,
            $data['vehicle_year'] ?? null,
            $data['vehicle_color'] ?? null,
            $data['vehicle_plate'] ?? null,
            $data['purchase_date'] ?? null,
            $data['warranty_start_date'] ?? null,
            $data['warranty_end_date'] ?? null,
            $warrantyStatus,
            $data['warranty_type'] ?? null,
            $data['credit_limit'] ?? 0,
            $data['notes'] ?? null,
            $id
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Client updated successfully']);
    }
    
    public function delete($id) {
        $stmt = $this->db->prepare("UPDATE clients SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Client deleted successfully']);
    }
    
    public function handleAction($action, $id) {
        // No special actions for now
        http_response_code(404);
        echo json_encode(['error' => 'Action not found']);
    }
    
    private function generateClientCode() {
        $prefix = 'CL';
        $stmt = $this->db->query("SELECT COUNT(*) as count FROM clients");
        $count = $stmt->fetch()['count'];
        return $prefix . '-' . str_pad($count + 1, 6, '0', STR_PAD_LEFT);
    }
}
