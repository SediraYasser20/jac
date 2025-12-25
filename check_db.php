<?php
header('Content-Type: application/json');

try {
    require_once 'config/database.php';
    $db = Database::getInstance()->getConnection();
    
    // Try to query the database
    $stmt = $db->query("SELECT DATABASE() as db_name");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo json_encode([
        'connected' => true,
        'database' => $result['db_name']
    ]);
} catch (Exception $e) {
    echo json_encode([
        'connected' => false,
        'error' => $e->getMessage()
    ]);
}
