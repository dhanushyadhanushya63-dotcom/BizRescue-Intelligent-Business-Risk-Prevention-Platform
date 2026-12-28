-- BizRescue Core MySQL Schema
-- Every business record is scoped by business_id for clean multi-tenant isolation.

CREATE TABLE IF NOT EXISTS businesses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    industry VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(40) NOT NULL DEFAULT 'OWNER',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_users_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS suppliers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80),
    dependency_level ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') DEFAULT 'MEDIUM',
    lead_days INT DEFAULT 5,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_suppliers_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS deliveries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    supplier_id BIGINT NOT NULL,
    expected_date DATE NOT NULL,
    actual_date DATE,
    is_late BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_deliveries_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    CONSTRAINT fk_deliveries_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id)
);

CREATE TABLE IF NOT EXISTS products (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    sku VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80),
    unit_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_products_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    UNIQUE KEY uq_business_sku (business_id, sku)
);

CREATE TABLE IF NOT EXISTS inventory (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    quantity INT NOT NULL DEFAULT 0,
    safe_level INT NOT NULL DEFAULT 10,
    excess_level INT NOT NULL DEFAULT 200,
    days_cover INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_inventory_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    CONSTRAINT fk_inventory_product FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE IF NOT EXISTS customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    name VARCHAR(160) NOT NULL,
    payment_pattern VARCHAR(120),
    CONSTRAINT fk_customers_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS invoices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,
    invoice_code VARCHAR(64) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    due_date DATE NOT NULL,
    status ENUM('OPEN', 'OVERDUE', 'PAID') NOT NULL DEFAULT 'OPEN',
    CONSTRAINT fk_invoices_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    CONSTRAINT fk_invoices_customer FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS expenses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    category VARCHAR(100) NOT NULL,
    period_month CHAR(7) NOT NULL,
    actual_amount DECIMAL(12, 2) NOT NULL,
    budget_amount DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_expenses_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS sales (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    branch VARCHAR(120) NOT NULL,
    product_line VARCHAR(120),
    period_label VARCHAR(20) NOT NULL,
    revenue DECIMAL(14, 2) NOT NULL,
    CONSTRAINT fk_sales_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS risks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    category ENUM('SUPPLIER', 'INVENTORY', 'PAYMENT', 'FINANCE', 'SALES') NOT NULL,
    title VARCHAR(200) NOT NULL,
    likelihood TINYINT NOT NULL,
    impact TINYINT NOT NULL,
    score TINYINT NOT NULL,
    reason VARCHAR(400) NOT NULL,
    recommendation VARCHAR(400),
    status ENUM('OPEN', 'ACKNOWLEDGED', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_risks_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS risk_actions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    risk_id BIGINT,
    title VARCHAR(200) NOT NULL,
    owner_name VARCHAR(120) NOT NULL,
    due_date DATE,
    severity ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    status ENUM('OPEN', 'IN_PROGRESS', 'RESOLVED') NOT NULL DEFAULT 'OPEN',
    note VARCHAR(400),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_actions_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    CONSTRAINT fk_actions_risk FOREIGN KEY (risk_id) REFERENCES risks(id)
);

CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    actor VARCHAR(120) NOT NULL,
    action_type VARCHAR(40) NOT NULL,
    description VARCHAR(400) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_audit_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);
