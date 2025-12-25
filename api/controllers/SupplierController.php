<?php
class SupplierController {
    private $db;
    public function __construct() { $this->db = getDB(); }
    
    public function getAll() {
        $stmt = $this->db->query("SELECT * FROM suppliers WHERE is_active = 1 ORDER BY supplier_name");
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("SELECT * FROM suppliers WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'data' => $stmt->fetch()]);
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        $stmt = $this->db->prepare("INSERT INTO suppliers (supplier_name, contact_person, email, phone, address, city, country) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->execute([$data['supplier_name'], $data['contact_person'] ?? null, $data['email'] ?? null, $data['phone'] ?? null, $data['address'] ?? null, $data['city'] ?? null, $data['country'] ?? null]);
        echo json_encode(['success' => true, 'id' => $this->db->lastInsertId()]);
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        $stmt = $this->db->prepare("UPDATE suppliers SET supplier_name = ?, contact_person = ?, email = ?, phone = ?, address = ?, city = ?, country = ? WHERE id = ?");
        $stmt->execute([$data['supplier_name'], $data['contact_person'] ?? null, $data['email'] ?? null, $data['phone'] ?? null, $data['address'] ?? null, $data['city'] ?? null, $data['country'] ?? null, $id]);
        echo json_encode(['success' => true]);
    }
    
    public function delete($id) {
        $stmt = $this->db->prepare("UPDATE suppliers SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true]);
    }
    
    public function handleAction($action, $id) {}
}
