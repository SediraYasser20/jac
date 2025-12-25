<?php
class CategoryController {
    private $db;
    public function __construct() { $this->db = getDB(); }
    
    public function getAll() {
        $type = $_GET['type'] ?? '';
        $sql = "SELECT * FROM categories WHERE is_active = 1";
        $params = [];
        if ($type) {
            $sql .= " AND category_type = ?";
            $params[] = $type;
        }
        $sql .= " ORDER BY category_name";
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        echo json_encode(['success' => true, 'data' => $stmt->fetchAll()]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("SELECT * FROM categories WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'data' => $stmt->fetch()]);
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        $stmt = $this->db->prepare("INSERT INTO categories (category_name, category_type, description) VALUES (?, ?, ?)");
        $stmt->execute([$data['category_name'], $data['category_type'], $data['description'] ?? null]);
        echo json_encode(['success' => true, 'id' => $this->db->lastInsertId()]);
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        $stmt = $this->db->prepare("UPDATE categories SET category_name = ?, description = ? WHERE id = ?");
        $stmt->execute([$data['category_name'], $data['description'] ?? null, $id]);
        echo json_encode(['success' => true]);
    }
    
    public function delete($id) {
        $stmt = $this->db->prepare("UPDATE categories SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true]);
    }
    
    public function handleAction($action, $id) {}
}
