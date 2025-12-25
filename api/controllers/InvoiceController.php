<?php
/**
 * Invoice Controller
 * Handles invoice creation, validation, and management
 */

class InvoiceController {
    private $db;
    
    public function __construct() {
        $this->db = getDB();
    }
    
    public function getAll() {
        $status = $_GET['status'] ?? '';
        $client = $_GET['client'] ?? '';
        $from = $_GET['from'] ?? '';
        $to = $_GET['to'] ?? '';
        
        $sql = "SELECT i.*, 
                CONCAT(c.first_name, ' ', c.last_name) as client_name,
                c.phone as client_phone,
                u.full_name as created_by_name
                FROM invoices i
                INNER JOIN clients c ON i.client_id = c.id
                LEFT JOIN users u ON i.created_by = u.id
                WHERE i.is_active = 1" ;
        
        $params = [];
        
        if ($status) {
            $sql .= " AND i.status = ?";
            $params[] = $status;
        }
        
        if ($client) {
            $sql .= " AND i.client_id = ?";
            $params[] = $client;
        }
        
        if ($from) {
            $sql .= " AND i.invoice_date >= ?";
            $params[] = $from;
        }
        
        if ($to) {
            $sql .= " AND i.invoice_date <= ?";
            $params[] = $to;
        }
        
        $sql .= " ORDER BY i.created_at DESC LIMIT 100";
        
        $stmt = $this->db->prepare($sql);
        $stmt->execute($params);
        $invoices = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'data' => $invoices]);
    }
    
    public function getOne($id) {
        $stmt = $this->db->prepare("
            SELECT i.*, 
                CONCAT(c.first_name, ' ', c.last_name) as client_name,
                c.phone as client_phone,
                c.email as client_email,
                c.address as client_address,
                c.warranty_status,
                u.full_name as created_by_name
            FROM invoices i
            INNER JOIN clients c ON i.client_id = c.id
            LEFT JOIN users u ON i.created_by = u.id
            WHERE i.id = ?
        ");
        $stmt->execute([$id]);
        $invoice = $stmt->fetch();
        
        if ($invoice) {
            // Get invoice items
            $itemsStmt = $this->db->prepare("
                SELECT ii.*,
                    CASE 
                        WHEN ii.item_type = 'product' THEN p.product_name
                        WHEN ii.item_type = 'service' THEN s.service_name
                        WHEN ii.item_type = 'custom' THEN ii.description
                        ELSE ii.description
                    END as item_name
                FROM invoice_items ii
                LEFT JOIN products p ON ii.product_id = p.id
                LEFT JOIN services s ON ii.service_id = s.id
                WHERE ii.invoice_id = ?
            ");
            $itemsStmt->execute([$id]);
            $invoice['items'] = $itemsStmt->fetchAll();
            
            // Get payments
            $paymentsStmt = $this->db->prepare("
                SELECT pt.*, u.full_name as received_by_name
                FROM payment_transactions pt
                LEFT JOIN users u ON pt.received_by = u.id
                WHERE pt.invoice_id = ?
                ORDER BY pt.payment_date DESC
            ");
            $paymentsStmt->execute([$id]);
            $invoice['payments'] = $paymentsStmt->fetchAll();
            
            echo json_encode(['success' => true, 'data' => $invoice]);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Invoice not found']);
        }
    }
    
    public function create() {
        $data = json_decode(file_get_contents("php://input"), true);
        
        if (empty($data['client_id'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Client is required']);
            return;
        }

        if (empty($data['items'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Invoice must have at least one item']);
            return;
        }
        
        try {
            $this->db->beginTransaction();
            
            // Generate invoice number
            $invoiceNumber = $this->generateInvoiceNumber();
            
            // Get tax rate
            $taxRate = 0;
            if (isset($data['use_tva']) && $data['use_tva']) {
                $taxRateStmt = $this->db->query("SELECT setting_value FROM system_settings WHERE setting_key = 'tax_rate'");
                $taxRate = $taxRateStmt->fetch()['setting_value'] ?? 0;
            }

            // Create invoice header
            $stmt = $this->db->prepare("
                INSERT INTO invoices (
                    invoice_number, client_id, invoice_date, due_date, status, notes, terms_conditions, tax_rate
                ) VALUES (?, ?, ?, ?, 'draft', ?, ?, ?)
            ");
            $stmt->execute([
                $invoiceNumber,
                $data['client_id'],
                $data['invoice_date'] ?? date('Y-m-d'),
                $data['due_date'] ?? null,
                $data['notes'] ?? null,
                $data['terms_conditions'] ?? null,
                $taxRate
            ]);
            
            $invoiceId = $this->db->lastInsertId();

            // Add items
            foreach ($data['items'] as $item) {
                $lineTotal = $item['quantity'] * $item['price'];
                
                $itemStmt = $this->db->prepare("
                    INSERT INTO invoice_items (
                        invoice_id, item_type, product_id, service_id, description, 
                        quantity, unit_price, line_total
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ");
                
                $itemStmt->execute([
                    $invoiceId,
                    $item['type'],
                    $item['type'] === 'product' ? $item['id'] : null,
                    $item['type'] === 'service' ? $item['id'] : null,
                    $item['name'],
                    $item['quantity'],
                    $item['price'],
                    $lineTotal
                ]);
            }
            
            // Recalculate totals
            $this->recalculateInvoice($invoiceId, $taxRate);
            
            $this->db->commit();
            
            echo json_encode([
                'success' => true,
                'message' => 'Invoice created successfully',
                'id' => $invoiceId,
                'invoice_number' => $invoiceNumber
            ]);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            http_response_code(500);
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        }
    }
    
    public function update($id) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Check if invoice is in draft status
        $checkStmt = $this->db->prepare("SELECT status FROM invoices WHERE id = ?");
        $checkStmt->execute([$id]);
        $invoice = $checkStmt->fetch();
        
        if (!$invoice) {
            http_response_code(404);
            echo json_encode(['success' => false, 'error' => 'Invoice not found']);
            return;
        }
        
        if ($invoice['status'] !== 'draft') {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Only draft invoices can be updated']);
            return;
        }
        
        $stmt = $this->db->prepare("
            UPDATE invoices SET
                client_id = ?, invoice_date = ?, due_date = ?, notes = ?, terms_conditions = ?
            WHERE id = ?
        ");
        $stmt->execute([
            $data['client_id'],
            $data['invoice_date'],
            $data['due_date'] ?? null,
            $data['notes'] ?? null,
            $data['terms_conditions'] ?? null,
            $id
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Invoice updated successfully']);
    }
    public function delete($id) {
        // ERP Style: Soft delete instead of hard delete
        $stmt = $this->db->prepare("UPDATE invoices SET is_active = 0 WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(['success' => true, 'message' => 'Invoice deleted successfully (archived)']);
    }
    public function handleAction($action, $id) {
        switch ($action) {
            case 'add-item':
                $this->addItem($id);
                break;
            case 'remove-item':
                $this->removeItem($id);
                break;
            case 'validate':
                $this->validateInvoice($id);
                break;
            case 'cancel':
                $this->cancelInvoice($id);
                break;
            case 'pdf':
                $this->generatePDF($id);
                break;
            default:
                http_response_code(404);
                echo json_encode(['error' => 'Action not found']);
        }
    }
    
    private function addItem($invoiceId) {
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Check invoice status
        $checkStmt = $this->db->prepare("SELECT status FROM invoices WHERE id = ?");
        $checkStmt->execute([$invoiceId]);
        $invoice = $checkStmt->fetch();
        
        if ($invoice['status'] !== 'draft') {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Cannot modify validated invoice']);
            return;
        }
        
        // Calculate line total
        $quantity = $data['quantity'];
        $unitPrice = $data['unit_price'];
        $discountPercentage = $data['discount_percentage'] ?? 0;
        $warrantyCoverage = $data['warranty_coverage_percentage'] ?? 0;
        
        $lineTotal = $quantity * $unitPrice * (1 - $discountPercentage / 100) * (1 - $warrantyCoverage / 100);
        
        $stmt = $this->db->prepare("
            INSERT INTO invoice_items (
                invoice_id, item_type, product_id, service_id, description, 
                quantity, unit_price, discount_percentage, is_warranty, 
                warranty_coverage_percentage, line_total
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $invoiceId,
            $data['item_type'],
            $data['product_id'] ?? null,
            $data['service_id'] ?? null,
            $data['description'],
            $quantity,
            $unitPrice,
            $discountPercentage,
            $data['is_warranty'] ?? 0,
            $warrantyCoverage,
            $lineTotal
        ]);
        
        // Recalculate invoice totals
        $this->recalculateInvoice($invoiceId);
        
        echo json_encode(['success' => true, 'message' => 'Item added successfully']);
    }
    
    private function removeItem($invoiceId) {
        $data = json_decode(file_get_contents("php://input"), true);
        $itemId = $data['item_id'];
        
        // Check invoice status
        $checkStmt = $this->db->prepare("SELECT status FROM invoices WHERE id = ?");
        $checkStmt->execute([$invoiceId]);
        $invoice = $checkStmt->fetch();
        
        if ($invoice['status'] !== 'draft') {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Cannot modify validated invoice']);
            return;
        }
        
        $stmt = $this->db->prepare("DELETE FROM invoice_items WHERE id = ? AND invoice_id = ?");
        $stmt->execute([$itemId, $invoiceId]);
        
        // Recalculate invoice totals
        $this->recalculateInvoice($invoiceId);
        
        echo json_encode(['success' => true, 'message' => 'Item removed successfully']);
    }
    
    private function validateInvoice($id) {
        try {
            $this->db->beginTransaction();
            
            // Get invoice with items
            $invoiceStmt = $this->db->prepare("SELECT * FROM invoices WHERE id = ?");
            $invoiceStmt->execute([$id]);
            $invoice = $invoiceStmt->fetch();
            
            if (!$invoice) {
                throw new Exception('Invoice not found');
            }
            
            if ($invoice['status'] !== 'draft') {
                throw new Exception('Invoice is not in draft status');
            }
            
            // Get invoice items
            $itemsStmt = $this->db->prepare("SELECT * FROM invoice_items WHERE invoice_id = ?");
            $itemsStmt->execute([$id]);
            $items = $itemsStmt->fetchAll();
            
            if (empty($items)) {
                throw new Exception('Invoice has no items');
            }
            
            // Check stock availability for products and deduct stock
            foreach ($items as $item) {
                if ($item['item_type'] === 'product' && $item['product_id']) {
                    $productStmt = $this->db->prepare("SELECT current_stock, product_name FROM products WHERE id = ?");
                    $productStmt->execute([$item['product_id']]);
                    $product = $productStmt->fetch();
                    
                    if (!$product) {
                        throw new Exception("Product not found");
                    }
                    
                    if ($product['current_stock'] < $item['quantity']) {
                        throw new Exception("Insufficient stock for {$product['product_name']}. Available: {$product['current_stock']}, Required: {$item['quantity']}");
                    }
                    
                    // Deduct stock
                    $newStock = $product['current_stock'] - $item['quantity'];
                    $stockStatus = $newStock <= 0 ? 'out_of_stock' : 'in_stock';
                    
                    $updateStockStmt = $this->db->prepare("
                        UPDATE products 
                        SET current_stock = ?, stock_status = ?
                        WHERE id = ?
                    ");
                    $updateStockStmt->execute([$newStock, $stockStatus, $item['product_id']]);
                    
                    // Log stock movement
                    $movementStmt = $this->db->prepare("
                        INSERT INTO stock_movements 
                        (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, reference_id)
                        VALUES (?, 'out', ?, ?, ?, 'invoice', ?)
                    ");
                    $movementStmt->execute([
                        $item['product_id'],
                        $item['quantity'],
                        $product['current_stock'],
                        $newStock,
                        $id
                    ]);
                }
            }
            
            // Update invoice status
            $updateStmt = $this->db->prepare("
                UPDATE invoices 
                SET status = 'validated', validated_at = NOW(), balance_due = total_amount
                WHERE id = ?
            ");
            $updateStmt->execute([$id]);
            
            $this->db->commit();
            
            echo json_encode(['success' => true, 'message' => 'Invoice validated successfully']);
            
        } catch (Exception $e) {
            $this->db->rollBack();
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => $e->getMessage()]);
        }
    }
    
    private function cancelInvoice($id) {
        $stmt = $this->db->prepare("UPDATE invoices SET status = 'cancelled' WHERE id = ?");
        $stmt->execute([$id]);
        
        echo json_encode(['success' => true, 'message' => 'Invoice cancelled']);
    }
    
    private function recalculateInvoice($invoiceId, $taxRate = null) {
        // Get all items
        $stmt = $this->db->prepare("SELECT * FROM invoice_items WHERE invoice_id = ?");
        $stmt->execute([$invoiceId]);
        $items = $stmt->fetchAll();
        
        $subtotal = 0;
        $warrantyDiscount = 0;
        
        foreach ($items as $item) {
            $itemTotal = $item['quantity'] * $item['unit_price'];
            $subtotal += $itemTotal;
            
            if ($item['is_warranty']) {
                $warrantyDiscount += $itemTotal * ($item['warranty_coverage_percentage'] / 100);
            }
        }
        
        // Get tax rate if not provided
        if ($taxRate === null) {
            $taxRateStmt = $this->db->prepare("SELECT tax_rate FROM invoices WHERE id = ?");
            $taxRateStmt->execute([$invoiceId]);
            $taxRate = $taxRateStmt->fetch()['tax_rate'] ?? 0;
        }
        
        $taxableAmount = $subtotal - $warrantyDiscount;
        $taxAmount = $taxableAmount * ($taxRate / 100);
        $totalAmount = $taxableAmount + $taxAmount;
        
        // Update invoice
        $updateStmt = $this->db->prepare("
            UPDATE invoices 
            SET subtotal = ?, tax_rate = ?, tax_amount = ?, warranty_discount = ?, total_amount = ?
            WHERE id = ?
        ");
        $updateStmt->execute([$subtotal, $taxRate, $taxAmount, $warrantyDiscount, $totalAmount, $invoiceId]);
    }
    
    private function generateInvoiceNumber() {
        $stmt = $this->db->query("SELECT setting_value FROM system_settings WHERE setting_key = 'invoice_prefix'");
        $prefix = $stmt->fetch()['setting_value'] ?? 'INV';
        
        $stmt = $this->db->query("SELECT setting_value FROM system_settings WHERE setting_key = 'next_invoice_number'");
        $nextNumber = $stmt->fetch()['setting_value'] ?? 1001;
        
        // Update next number
        $this->db->query("UPDATE system_settings SET setting_value = setting_value + 1 WHERE setting_key = 'next_invoice_number'");
        
        return $prefix . '-' . str_pad($nextNumber, 6, '0', STR_PAD_LEFT);
    }
    
    private function generatePDF($id) {
        require_once __DIR__ . '/../utils/InvoicePDF.php';
        
        $invoice = $this->getInvoiceData($id);
        
        if (!$invoice) {
            http_response_code(404);
            echo json_encode(['error' => 'Invoice not found']);
            return;
        }
        
        $pdf = new InvoicePDF();
        $pdf->generate($invoice);
    }
    
    private function getInvoiceData($id) {
        $stmt = $this->db->prepare("
            SELECT i.*, 
                CONCAT(c.first_name, ' ', c.last_name) as client_name,
                c.phone as client_phone,
                c.email as client_email,
                c.address as client_address
            FROM invoices i
            INNER JOIN clients c ON i.client_id = c.id
            WHERE i.id = ?
        ");
        $stmt->execute([$id]);
        $invoice = $stmt->fetch();
        
        if ($invoice) {
            $itemsStmt = $this->db->prepare("
                SELECT ii.*,
                    CASE 
                        WHEN ii.item_type = 'product' THEN p.product_name
                        WHEN ii.item_type = 'service' THEN s.service_name
                        WHEN ii.item_type = 'custom' THEN ii.description
                        ELSE ii.description
                    END as item_name
                FROM invoice_items ii
                LEFT JOIN products p ON ii.product_id = p.id
                LEFT JOIN services s ON ii.service_id = s.id
                WHERE ii.invoice_id = ?
            ");
            $itemsStmt->execute([$id]);
            $invoice['items'] = $itemsStmt->fetchAll();
            
            // Get payments
            $paymentsStmt = $this->db->prepare("
                SELECT pt.*, u.full_name as received_by_name
                FROM payment_transactions pt
                LEFT JOIN users u ON pt.received_by = u.id
                WHERE pt.invoice_id = ?
                ORDER BY pt.payment_date DESC
            ");
            $paymentsStmt->execute([$id]);
            $invoice['payments'] = $paymentsStmt->fetchAll();
        }
        
        return $invoice;
    }
}
