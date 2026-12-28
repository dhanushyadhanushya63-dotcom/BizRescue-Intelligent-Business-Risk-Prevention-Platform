-- BizRescue Sample Seed Data (MySQL 8)
USE bizrescue;

INSERT INTO businesses (id, name, industry)
VALUES (1, 'Apex Retail & Supply Co.', 'Retail & Distribution')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO suppliers (business_id, name, category, dependency_level, total_deliveries, late_deliveries, lead_days) VALUES
(1, 'MetroPack Industries', 'Packaging', 'HIGH', 10, 4, 6),
(1, 'Sri Lakshmi Logistics', 'Freight', 'CRITICAL', 14, 5, 5),
(1, 'Vanguard Components', 'Electronics', 'MEDIUM', 20, 2, 4),
(1, 'Delta Fresh Wholesale', 'Consumables', 'HIGH', 16, 5, 3),
(1, 'EverGreen Textiles', 'Materials', 'LOW', 12, 1, 7),
(1, 'Orion Plastics Pvt Ltd', 'Containers', 'MEDIUM', 15, 3, 4);

INSERT INTO inventory_items (business_id, sku, name, category, quantity, safe_level, excess_level, days_cover, unit_cost) VALUES
(1, 'INV-101', 'Thermal Shipping Labels (Roll)', 'Packaging', 42, 120, 400, 3, 180.00),
(1, 'INV-102', 'Corrugated Box - Medium', 'Packaging', 85, 200, 700, 4, 32.00),
(1, 'INV-103', 'Smart Barcode Scanner X2', 'Hardware', 6, 15, 60, 5, 4200.00),
(1, 'INV-104', 'Industrial Shrink Wrap', 'Materials', 18, 50, 180, 4, 650.00),
(1, 'INV-105', 'A4 Thermal Paper Pack', 'Office', 24, 60, 220, 6, 340.00),
(1, 'INV-106', 'POS Receipt Printer Roll', 'Consumables', 19, 75, 260, 3, 95.00),
(1, 'INV-107', 'Eco Carry Bags (Large)', 'Packaging', 130, 250, 900, 5, 14.00),
(1, 'INV-108', 'USB-C Power Adapter 65W', 'Hardware', 142, 40, 100, 48, 980.00),
(1, 'INV-109', 'Wireless Label Dock', 'Hardware', 54, 30, 85, 21, 2150.00),
(1, 'INV-110', 'Bubble Mailer Pack (50s)', 'Packaging', 210, 110, 420, 18, 240.00);

INSERT INTO invoices (business_id, invoice_code, customer_name, amount, due_date, days_overdue, status, history_note) VALUES
(1, 'INV-2041', 'Kovai Mart Retail', 145000.00, '2026-11-28', 30, 'OVERDUE', 'Usually 12d late'),
(1, 'INV-2044', 'Starline Traders', 88500.00, '2026-12-03', 25, 'OVERDUE', 'Repeat delay'),
(1, 'INV-2048', 'Southern Foods LLP', 212000.00, '2026-12-06', 22, 'OVERDUE', 'High value'),
(1, 'INV-2050', 'Chennai Home Needs', 64200.00, '2026-12-09', 19, 'OVERDUE', 'First delay'),
(1, 'INV-2052', 'Prime Bazaar Co.', 52800.00, '2026-12-11', 17, 'OVERDUE', 'Occasional'),
(1, 'INV-2074', 'Sunrise Hardware', 129000.00, '2027-01-05', 0, 'PAID', 'Always on time');

INSERT INTO expenses (business_id, category, period_month, actual_amount, previous_amount, budget_amount) VALUES
(1, 'Freight & Fuel', '2026-12', 428000.00, 315000.00, 340000.00),
(1, 'Packaging Supplies', '2026-12', 245000.00, 205000.00, 220000.00),
(1, 'Warehouse Utilities', '2026-12', 162000.00, 138000.00, 150000.00),
(1, 'Staff Overtime', '2026-12', 134000.00, 112000.00, 120000.00),
(1, 'Software & Tools', '2026-12', 68000.00, 66000.00, 70000.00);

INSERT INTO sales (business_id, branch, product_line, q3_revenue, q4_revenue) VALUES
(1, 'Chennai Central', 'Smart Retail Kits', 1840000.00, 1960000.00),
(1, 'Coimbatore West', 'Packaging Bundles', 1320000.00, 1110000.00),
(1, 'Madurai South', 'POS Accessories', 980000.00, 912000.00),
(1, 'Bengaluru East', 'Bulk Consumables', 2150000.00, 2390000.00),
(1, 'Salem Hub', 'Warehouse Labels', 740000.00, 618000.00),
(1, 'Trichy Depot', 'Barcode Hardware', 890000.00, 945000.00);

INSERT INTO risks (business_id, category, title, likelihood, impact, score, reason, recommendation, status) VALUES
(1, 'SUPPLIER', 'MetroPack late delivery rate hit 40%', 4, 5, 20, '4 late deliveries out of 10 total (threshold: 30%).', 'Split packaging volume with secondary vendor.', 'OPEN'),
(1, 'PAYMENT', 'Southern Foods invoice overdue by 22 days', 5, 4, 20, 'INR 2,12,000 receivable past 15-day grace window.', 'Escalate call with finance lead.', 'OPEN'),
(1, 'FINANCE', 'Freight & fuel costs spiked +35.8% MoM', 4, 5, 20, 'INR 4.28L spend vs INR 3.15L previous month.', 'Consolidate regional dispatch runs.', 'OPEN'),
(1, 'INVENTORY', 'Thermal Shipping Labels down to 3 days stock', 4, 4, 16, '42 rolls remaining vs 120 safe minimum.', 'Place urgent reorder of 250 rolls.', 'OPEN'),
(1, 'SALES', 'Salem Hub revenue dropped 16.5% vs Q3', 3, 4, 12, 'Warehouse Labels demand weakened.', 'Review pricing and launch bundle promo.', 'OPEN');

INSERT INTO risk_actions (business_id, risk_id, title, module_name, owner_name, due_date, severity, status, note) VALUES
(1, 1, 'Onboard backup packaging vendor', 'Supplier', 'Ananya R.', '2027-01-04', 'CRITICAL', 'IN_PROGRESS', 'Shortlisted 2 quotes.'),
(1, 2, 'Collect INR 2.12L from Southern Foods', 'Payment', 'Praveen K.', '2026-12-30', 'CRITICAL', 'OPEN', 'Payment promised Tuesday.'),
(1, 4, 'Urgent PO: 250 Thermal Label rolls', 'Inventory', 'Divya M.', '2026-12-29', 'HIGH', 'IN_PROGRESS', 'PO drafted for approval.');

INSERT INTO audit_logs (business_id, actor, action_type, description) VALUES
(1, 'Rule Engine', 'ALERT', 'Flagged MetroPack Industries (40% late rate > 30% threshold)'),
(1, 'Rule Engine', 'ALERT', 'Detected Freight & Fuel spike (+35.8% MoM)'),
(1, 'System', 'SYSTEM', 'Initialized BizRescue sample seed data for Apex Retail & Supply Co.');
