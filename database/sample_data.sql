-- Sample Data for JAC Service Center Management System
-- Run this after schema.sql for demo/testing purposes

-- Insert sample suppliers
INSERT INTO suppliers (supplier_name, contact_person, email, phone, address, city, country) VALUES
('JAC Parts International', 'John Smith', 'john@jacparts.com', '+1-555-0101', '456 Industrial Blvd', 'Detroit', 'USA'),
('AutoParts Direct', 'Maria Garcia', 'maria@autopartsdirect.com', '+1-555-0102', '789 Commerce St', 'Chicago', 'USA'),
('Engine Solutions Inc', 'Robert Chen', 'robert@enginesolutions.com', '+1-555-0103', '321 Manufacturing Ave', 'Houston', 'USA');

-- Insert sample products
INSERT INTO products (product_code, product_name, description, category_id, supplier_id, unit_price, cost_price, current_stock, min_stock_threshold, warranty_eligible, warranty_period_months, stock_status) VALUES
('JAC-ENG-001', 'JAC 1.5T Engine Oil Filter', 'High-performance oil filter for 1.5T engines', 1, 1, 25.99, 15.00, 45, 10, 1, 12, 'in_stock'),
('JAC-ENG-002', 'JAC 2.0T Turbocharger', 'OEM turbocharger for 2.0T diesel engines', 1, 1, 850.00, 600.00, 12, 5, 1, 24, 'in_stock'),
('JAC-BDY-001', 'Front Bumper Assembly', 'Complete front bumper for JAC T8', 2, 1, 320.00, 220.00, 8, 3, 1, 12, 'in_stock'),
('JAC-BDY-002', 'Side Mirror Left', 'Electric side mirror - driver side', 2, 2, 95.00, 65.00, 15, 5, 1, 12, 'in_stock'),
('JAC-ELC-001', 'Headlight Assembly LED', 'LED headlight assembly', 3, 2, 180.00, 120.00, 20, 8, 1, 12, 'in_stock'),
('JAC-ELC-002', 'Battery 12V 70Ah', 'Maintenance-free battery', 3, 3, 125.00, 80.00, 25, 10, 1, 12, 'in_stock'),
('JAC-INT-001', 'Dashboard Trim Panel', 'Interior dashboard trim', 4, 1, 75.00, 45.00, 10, 5, 1, 6, 'in_stock'),
('JAC-FLU-001', 'Engine Oil 5W-30 (5L)', 'Synthetic engine oil', 5, 3, 35.00, 22.00, 50, 20, 0, 0, 'in_stock'),
('JAC-FLU-002', 'Brake Fluid DOT 4 (1L)', 'High-performance brake fluid', 5, 3, 12.99, 7.00, 30, 15, 0, 0, 'in_stock'),
('JAC-ENG-003', 'Air Filter', 'Engine air filter element', 1, 2, 18.50, 10.00, 6, 10, 1, 6, 'low_stock'),
('JAC-BDY-003', 'Hood Assembly', 'Complete hood with hinges', 2, 1, 280.00, 190.00, 2, 3, 1, 12, 'low_stock'),
('JAC-ENG-004', 'Timing Belt Kit', 'Complete timing belt replacement kit', 1, 1, 145.00, 95.00, 0, 5, 1, 24, 'out_of_stock');

-- Insert sample services
INSERT INTO services (service_code, service_name, description, category_id, labor_cost, estimated_duration, warranty_covered, warranty_labor_percentage) VALUES
('SRV-001', 'Oil Change Service', 'Complete engine oil and filter change', 6, 45.00, 30, 1, 100.00),
('SRV-002', 'Brake System Inspection', 'Comprehensive brake system check', 6, 65.00, 45, 1, 50.00),
('SRV-003', 'Engine Diagnostic', 'Complete engine diagnostic scan', 7, 85.00, 60, 1, 100.00),
('SRV-004', 'Transmission Service', 'Transmission fluid change and inspection', 6, 120.00, 90, 1, 50.00),
('SRV-005', 'AC System Repair', 'Air conditioning system repair and recharge', 7, 150.00, 120, 0, 0.00),
('SRV-006', 'Tire Rotation & Balance', 'Four-wheel tire rotation and balancing', 6, 40.00, 45, 0, 0.00),
('SRV-007', 'Headlight Installation', 'Professional headlight installation', 8, 35.00, 30, 0, 0.00),
('SRV-008', 'Major Engine Overhaul', 'Complete engine rebuild and overhaul', 7, 1200.00, 480, 0, 0.00);

-- Insert sample clients
INSERT INTO clients (client_code, first_name, last_name, email, phone, mobile, address, city, postal_code, vehicle_model, vehicle_vin, vehicle_year, vehicle_color, vehicle_plate, purchase_date, warranty_start_date, warranty_end_date, warranty_status, warranty_type, credit_limit) VALUES
('CL-000001', 'Michael', 'Johnson', 'michael.j@email.com', '555-0201', '555-0201', '123 Oak Street', 'Springfield', '62701', 'JAC T8 Pro', 'LJAC12345678901234', 2023, 'Silver', 'ABC1234', '2023-06-15', '2023-06-15', '2026-06-15', 'active', 'Full Coverage 3 Years', 5000.00),
('CL-000002', 'Sarah', 'Williams', 'sarah.w@email.com', '555-0202', '555-0202', '456 Maple Ave', 'Springfield', '62702', 'JAC T6 Pickup', 'LJAC23456789012345', 2024, 'White', 'XYZ5678', '2024-03-20', '2024-03-20', '2027-03-20', 'active', 'Full Coverage 3 Years', 3000.00),
('CL-000003', 'David', 'Brown', 'david.b@email.com', '555-0203', '555-0203', '789 Pine Road', 'Springfield', '62703', 'JAC S7 SUV', 'LJAC34567890123456', 2022, 'Black', 'DEF9012', '2022-11-10', '2022-11-10', '2025-11-10', 'active', 'Full Coverage 3 Years', 2000.00),
('CL-000004', 'Jennifer', 'Davis', 'jennifer.d@email.com', '555-0204', '555-0204', '321 Elm Street', 'Springfield', '62704', 'JAC T8', 'LJAC45678901234567', 2021, 'Blue', 'GHI3456', '2021-08-05', '2021-08-05', '2024-08-05', 'expired', 'Full Coverage 3 Years', 1000.00),
('CL-000005', 'Robert', 'Miller', 'robert.m@email.com', '555-0205', '555-0205', '654 Birch Lane', 'Springfield', '62705', 'JAC Refine M3', 'LJAC56789012345678', 2024, 'Red', 'JKL7890', '2024-01-15', '2024-01-15', '2027-01-15', 'active', 'Full Coverage 3 Years', 4000.00);

-- Insert sample draft invoice (for testing)
INSERT INTO invoices (invoice_number, client_id, invoice_date, due_date, status, subtotal, tax_rate, tax_amount, total_amount, notes) VALUES
('INV-001001', 1, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'draft', 0, 20, 0, 0, 'Regular maintenance service');

-- Insert sample invoice items
INSERT INTO invoice_items (invoice_id, item_type, product_id, service_id, description, quantity, unit_price, is_warranty, warranty_coverage_percentage, line_total) VALUES
(1, 'service', NULL, 1, 'Oil Change Service', 1, 45.00, 1, 100.00, 0.00),
(1, 'product', 1, NULL, 'JAC 1.5T Engine Oil Filter', 1, 25.99, 1, 100.00, 0.00),
(1, 'product', 8, NULL, 'Engine Oil 5W-30 (5L)', 2, 35.00, 0, 0.00, 70.00);

-- Note: Run this query to recalculate the draft invoice totals
UPDATE invoices SET 
    subtotal = (SELECT SUM(quantity * unit_price) FROM invoice_items WHERE invoice_id = 1),
    warranty_discount = (SELECT SUM(quantity * unit_price * (warranty_coverage_percentage / 100)) FROM invoice_items WHERE invoice_id = 1 AND is_warranty = 1),
    tax_amount = ((SELECT SUM(quantity * unit_price) FROM invoice_items WHERE invoice_id = 1) - 
                  (SELECT COALESCE(SUM(quantity * unit_price * (warranty_coverage_percentage / 100)), 0) FROM invoice_items WHERE invoice_id = 1 AND is_warranty = 1)) * 0.20,
    total_amount = ((SELECT SUM(quantity * unit_price) FROM invoice_items WHERE invoice_id = 1) - 
                    (SELECT COALESCE(SUM(quantity * unit_price * (warranty_coverage_percentage / 100)), 0) FROM invoice_items WHERE invoice_id = 1 AND is_warranty = 1)) * 1.20
WHERE id = 1;

-- Insert sample validated invoice with payment
INSERT INTO invoices (invoice_number, client_id, invoice_date, due_date, status, subtotal, tax_rate, tax_amount, warranty_discount, total_amount, paid_amount, balance_due, validated_at, validated_by) VALUES
('INV-001002', 2, DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'paid', 310.00, 20, 62.00, 0, 372.00, 372.00, 0, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 1);

INSERT INTO invoice_items (invoice_id, item_type, product_id, service_id, description, quantity, unit_price, is_warranty, warranty_coverage_percentage, line_total) VALUES
(2, 'service', NULL, 4, 'Transmission Service', 1, 120.00, 0, 0, 120.00),
(2, 'product', 5, NULL, 'Headlight Assembly LED', 1, 180.00, 0, 0, 180.00),
(2, 'service', NULL, 7, 'Headlight Installation', 1, 35.00, 0, 0, 35.00);

-- Insert payment for the validated invoice
INSERT INTO payment_transactions (invoice_id, payment_date, amount, payment_method, reference_number, received_by) VALUES
(2, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 372.00, 'card', 'CARD-789456123', 1);

-- Insert corresponding bank transaction
INSERT INTO bank_transactions (transaction_date, transaction_type, category, amount, payment_transaction_id, description, payment_method) VALUES
(DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'income', 'Customer Payment', 372.00, 1, 'Payment for invoice INV-001002', 'card');

-- Insert some expense transactions for financial tracking
INSERT INTO bank_transactions (transaction_date, transaction_type, category, amount, description, payment_method, expense_category) VALUES
(DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'expense', 'Inventory Purchase', 5000.00, 'Bulk parts order from JAC Parts International', 'bank_transfer', 'Inventory'),
(DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'expense', 'Operating Costs', 1200.00, 'Monthly rent payment', 'check', 'Rent'),
(DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'expense', 'Operating Costs', 450.00, 'Utilities and internet', 'bank_transfer', 'Utilities'),
(CURDATE(), 'expense', 'Operating Costs', 2500.00, 'Payroll expenses', 'bank_transfer', 'Payroll');

-- Insert stock movements for products that were sold
INSERT INTO stock_movements (product_id, movement_type, quantity, previous_stock, new_stock, reference_type, reference_id, created_at) VALUES
(5, 'out', 1, 21, 20, 'invoice', 2, DATE_SUB(CURDATE(), INTERVAL 5 DAY));

-- Summary
SELECT 'Sample data inserted successfully!' as message;
SELECT COUNT(*) as total_products FROM products;
SELECT COUNT(*) as total_clients FROM clients;
SELECT COUNT(*) as total_invoices FROM invoices;
SELECT COUNT(*) as total_services FROM services;
