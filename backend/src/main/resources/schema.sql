-- BizRescue Core MySQL 8 Schema
-- Aligned 1:1 with Spring Boot JPA entities.
-- Every record is scoped by business_id for multi-tenant isolation.

CREATE DATABASE IF NOT EXISTS bizrescue
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bizrescue;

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
    dependency_level VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    total_deliveries INT NOT NULL DEFAULT 0,
    late_deliveries INT NOT NULL DEFAULT 0,
    lead_days INT NOT NULL DEFAULT 5,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_suppliers_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS inventory_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    sku VARCHAR(64) NOT NULL,
    name VARCHAR(160) NOT NULL,
    category VARCHAR(80),
    quantity INT NOT NULL DEFAULT 0,
    safe_level INT NOT NULL DEFAULT 10,
    excess_level INT NOT NULL DEFAULT 200,
    days_cover INT NOT NULL DEFAULT 0,
    unit_cost DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_inventory_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    UNIQUE KEY uq_inv_business_sku (business_id, sku)
);

CREATE TABLE IF NOT EXISTS invoices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    invoice_code VARCHAR(64) NOT NULL,
    customer_name VARCHAR(160) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    due_date DATE NOT NULL,
    days_overdue INT NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'OVERDUE',
    history_note VARCHAR(120),
    CONSTRAINT fk_invoices_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS expenses (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    category VARCHAR(100) NOT NULL,
    period_month VARCHAR(20) NOT NULL,
    actual_amount DECIMAL(12, 2) NOT NULL,
    previous_amount DECIMAL(12, 2) NOT NULL,
    budget_amount DECIMAL(12, 2) NOT NULL,
    CONSTRAINT fk_expenses_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS sales (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    branch VARCHAR(120) NOT NULL,
    product_line VARCHAR(120),
    q3_revenue DECIMAL(14, 2) NOT NULL,
    q4_revenue DECIMAL(14, 2) NOT NULL,
    CONSTRAINT fk_sales_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS risks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    category VARCHAR(30) NOT NULL,
    title VARCHAR(200) NOT NULL,
    likelihood INT NOT NULL,
    impact INT NOT NULL,
    score INT NOT NULL,
    reason VARCHAR(400) NOT NULL,
    recommendation VARCHAR(400),
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_risks_business FOREIGN KEY (business_id) REFERENCES businesses(id)
);

CREATE TABLE IF NOT EXISTS risk_actions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    business_id BIGINT NOT NULL,
    risk_id BIGINT,
    title VARCHAR(200) NOT NULL,
    module_name VARCHAR(40) NOT NULL,
    owner_name VARCHAR(120) NOT NULL,
    due_date DATE,
    severity VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    note VARCHAR(400),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_actions_business FOREIGN KEY (business_id) REFERENCES businesses(id),
    CONSTRAINT fk_actions_risk FOREIGN KEY (risk_id) REFERENCES risks(id) ON DELETE SET NULL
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
