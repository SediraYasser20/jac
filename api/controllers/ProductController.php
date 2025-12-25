<?php
/**
 * Product Controller
 * Handles all product/inventory operations
 */

class ProductController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $search = $_GET['search'] ?? '';
        $category = $_GET['category'] ?? '';
        $status = $_GET['status'] ?? '';
        $page = isset($_GET['page']) ? (int)$_GET['page'] : 1;
        $limit = isset($_GET['limit']) ? (int)$_GET['limit'] : 50;
        $offset = ($page - 1) * $limit;
        
        $sql = "SELECT p.*, c.category_name, s.supplier_name,
                (p.current_stock * p.unit_price) as stock_value
                FROM products p
                LEFT JOIN categories c ON p.category_id = c.id
                LEFT JOIN suppliers s ON p.supplier_id = s.id
                WHERE p.is_active = 1";
        
        $params = [];
        
        if ($search) {
            $sql .= " AND (p.product_name LIKE ? OR p.product_code LIKE ? OR p.description LIKE ?)";
            $searchTerm = "%$search%";
            $params[] = $searchTerm;
            $params[] = $searchTerm;
            $params[] = $searchTerm;
        }
        
        if ($category) {
            $sql .= " AND p.category_id = ?";
            $params[] = $category;
        }
        
        if ($status) {
            $sql .= " AND p.stock_status = ?";
            $params[] = $status;
        }
        
        $sql .= " ORDER BY p.product_name LIMIT ? OFFSET ?";
        $params[] = $limit;
        $params[] = $offset;
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $products = $stmt->fetchAll();
        
        // Get total count
        $countSql = "SELECT COUNT(*) as total FROM products p WHERE p.is_active = 1";
        $countStmt = $this->db->query($countSql);
        $total = $countStmt->fetch()['total'];
        
        echo json_encode([
            'success' => true,
            'data' => $products,
            'pagination' => [
                'page' => $page,
                'limit' => $limit,
                'total' => $total,
                'pages' => ceil($total / $limit)
            ]
        ]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("
            SELECT p.*, c.category_name, s.supplier_name
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            WHERE p.id = ?
        ");
        $stmt->execute([$id]);
        $product = $stmt->fetch();
        
        if ($product) {
            // Get recent stock movements
            $movementsStmt = $this->db->prepare("
                SELECT sm.*, u.full_name as created_by_name
                FROM stock_movements sm
                LEFT JOIN users u ON sm.created_by = u.id
                WHERE sm.product_id = ?
                ORDER BY sm.created_at DESC
                LIMIT 20
            ");
            $movementsStmt->execute([$id]);
            $product['stock_movements'] = $movementsStmt->fetchAll();
            
            echo json_encode(['success' => true, 'data' => $product]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Product not found']);
        }
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Validation
        if (empty($data['product_code']) || empty($data['product_name'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Product code and name are required']);
            return;
        }
        
        // Check if product code already exists
        $checkStmt = $this->db->prepare("SELECT id FROM products WHERE product_code = ?");
        $checkStmt->execute([$data['product_code']]);
        if ($checkStmt->fetch()) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Product code already exists']);
            return;
        }
        
        // Determine stock status
        $stock = $data['current_stock'] ?? 0;
        $minThreshold = $data['min_stock_threshold'] ?? 10;
        $stockStatus = $stock <= 0 ? 'out_of_stock' : ($stock <= $minThreshold ? 'low_stock' : 'in_stock');
        
        $stmt = $this->db->prepare("
            INSERT INTO products (
                product_code, product_name, description, category_id, supplier_id,
                unit_price, cost_price, current_stock, min_stock_threshold, max_stock_threshold,
                unit, warranty_eligible, warranty_period_months, stock_status, barcode, location
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $data['product_code'],
            $data['product_name'],
            $data['description'] ?? null,
            $data['category_id'] ?? null,
            $data['supplier_id'] ?? null,
            $data['unit_price'] ?? 0,
            $data['cost_price'] ?? 0,
            $stock,
            $minThreshold,
            $data['max_stock_threshold'] ?? 1000,
            $data['unit'] ?? 'piece',
            $data['warranty_eligible'] ?? 0,
            $data['warranty_period_months'] ?? 0,
            $stockStatus,
            $data['barcode'] ?? null,
            $data['location'] ?? null
        ]);
        
        $productId = $this->db->lastInsertId();
        
        // Log initial stock if > 0
        if ($stock > 0) {
            $this->logStockMovement($productId, 'in', $stock, 0, $stock, 'Initial stock');
        }
        
        echo json_encode([
            'success' => true,
            'message' => 'Product created successfully',
            'id' => $productId
        ]);
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Get current product
        $currentStmt = $this->db->prepare("SELECT * FROM products WHERE id = ?");
        $currentStmt->execute([$id]);
        $current = $currentStmt->fetch();
        
        if (!$current) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Product not found']);
            return;
        }
        
        // Determine stock status
        $stock = $data['current_stock'] ?? $current['current_stock'];
        $minThreshold = $data['min_stock_threshold'] ?? $current['min_stock_threshold'];
        $stockStatus = $stock <= 0 ? 'out_of_stock' : ($stock <= $minThreshold ? 'low_stock' : 'in_stock');
        
        $stmt = $this->db->prepare("
            UPDATE products SET
                product_name = ?, description = ?, category_id = ?, supplier_id = ?,
                unit_price = ?, cost_price = ?, min_stock_threshold = ?, max_stock_threshold = ?,
                unit = ?, warranty_eligible = ?, warranty_period_months = ?, stock_status = ?,
                barcode = ?, location = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");
        
        $stmt->execute([
            $data['product_name'] ?? $current['product_name'],
            $data['description'] ?? $current['description'],
            $data['category_id'] ?? $current['category_id'],
            $data['supplier_id'] ?? $current['supplier_id'],
            $data['unit_price'] ?? $current['unit_price'],
            $data['cost_price'] ?? $current['cost_price'],
            $minThreshold,
            $data['max_stock_threshold'] ?? $current['max_stock_threshold'],
            $data['unit'] ?? $current['unit'],
            $data['warranty_eligible'] ?? $current['warranty_eligible'],
            $data['warranty_period_months'] ?? $current['warranty_period_months'],
            $stockStatus,
            $data['barcode'] ?? $current['barcode'],
            $data['location'] ?? $current['location'],
            $id
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Product updated successfully']);
    }
    
    public function delete($id) {
        // Soft delete
        $stmt = $this->db->prepare("UPDATE products SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        
        echo json_encode(['success' => true, 'message' => 'Product deleted successfully']);
    }
    
    public function handleAction($action, $id) {
        switch ($action) {
            case 'adjust-stock':
                $this->adjustStock($id);
                break;
            case 'stock-movements':
                // Check if ID is provided, otherwise fetch all
                $this->getStockMovements($id ?: null);
                break;
            case 'low-stock':
                $this->getLowStock();
                break;
            default:
                http_response_code(404);
                echo json_encode(['error' => 'Action not found']);
        }
    }
    
    private function adjustStock($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        $adjustment = (int)$data['adjustment'];
        $notes = $data['notes'] ?? '';
        
        // Get current stock
        $stmt = $this->db->prepare("SELECT current_stock, min_stock_threshold FROM products WHERE id = ?");
        $stmt->execute([$id]);
        $product = $stmt->fetch();
        
        if (!$product) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Product not found']);
            return;
        }
        
        $previousStock = $product['current_stock'];
        $newStock = $previousStock + $adjustment;
        
        if ($newStock < 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Insufficient stock']);
            return;
        }
        
        // Update stock
        $stockStatus = $newStock <= 0 ? 'out_of_stock' : 
                       ($newStock <= $product['min_stock_threshold'] ? 'low_stock' : 'in_stock');
        
        $updateStmt = $this->db->prepare("
            UPDATE products 
            SET current_stock = ?, stock_status = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");
        $updateStmt->execute([$newStock, $stockStatus, $id]);
        
        // Log movement
        $movementType = $adjustment > 0 ? 'in' : ($adjustment < 0 ? 'out' : 'adjustment');
        $this->logStockMovement($id, $movementType, abs($adjustment), $previousStock, $newStock, $notes);
        
        echo json_encode([
            'success' => true,
            'message' => 'Stock adjusted successfully',
            'previous_stock' => $previousStock,
            'new_stock' => $newStock
        ]);
    }
    
    private function logStockMovement($productId, $type, $quantity, $previousStock, $newStock, $notes = '') {
        $stmt = $this->db->prepare("
            INSERT INTO stock_movements 
            (product_id, movement_type, quantity, previous_stock, new_stock, notes, reference_type)
            VALUES (?, ?, ?, ?, ?, ?, 'manual')
        ");
        $stmt->execute([$productId, $type, $quantity, $previousStock, $newStock, $notes]);
    }
    
    private function getStockMovements($id = null) {
        $sql = "
            SELECT sm.*, p.product_name, p.product_code, u.full_name as created_by_name
            FROM stock_movements sm
            INNER JOIN products p ON sm.product_id = p.id
            LEFT JOIN users u ON sm.created_by = u.id
            WHERE 1=1
        ";
        
        $params = [];
        
        if ($id) {
            $sql .= " AND sm.product_id = ?";
            $params[] = $id;
        }
        
        // Filters
        if (isset($_GET['type']) && $_GET['type']) {
            $sql .= " AND sm.movement_type = ?";
            $params[] = $_GET['type'];
        }
        
        if (isset($_GET['from']) && $_GET['from']) {
            $sql .= " AND DATE(sm.created_at) >= ?";
            $params[] = $_GET['from'];
        }
        
        if (isset($_GET['to']) && $_GET['to']) {
            $sql .= " AND DATE(sm.created_at) <= ?";
            $params[] = $_GET['to'];
        }
        
        $sql .= " ORDER BY sm.created_at DESC LIMIT 200";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $movements = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'data' => $movements]);
    }
    
    private function getLowStock() {
        $stmt = $this->db->query("
            SELECT p.*, c.category_name, s.supplier_name,
                   (p.min_stock_threshold - p.current_stock) as deficit
            FROM products p
            LEFT JOIN categories c ON p.category_id = c.id
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            WHERE p.is_active = 1 
            AND p.stock_status IN ('low_stock', 'out_of_stock')
            ORDER BY p.stock_status DESC, deficit DESC
        ");
        $products = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'data' => $products]);
    }
}
