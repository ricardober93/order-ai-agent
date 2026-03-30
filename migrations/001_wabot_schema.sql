-- Migration: 001_wabot_schema.sql
-- WhatsApp Order Bot - Wabot Framework Schema Pattern
-- One schema per module, single 'data' table per schema with JSONB

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CATALOG MODULE (order_bot_catalog)
-- ============================================
CREATE SCHEMA IF NOT EXISTS order_bot_catalog;

CREATE TABLE order_bot_catalog.data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Catalog
CREATE INDEX idx_catalog_data_type ON order_bot_catalog.data((data->>'_type'));
CREATE INDEX idx_catalog_category_active ON order_bot_catalog.data((data->>'isActive'))
    WHERE data->>'_type' = 'category';
CREATE INDEX idx_catalog_product_available ON order_bot_catalog.data((data->>'isAvailable'))
    WHERE data->>'_type' = 'product';
CREATE INDEX idx_catalog_product_category ON order_bot_catalog.data((data->>'categoryId'))
    WHERE data->>'_type' = 'product';
CREATE INDEX idx_catalog_product_name ON order_bot_catalog.data USING gin ((data->>'name') gin_trgm_ops);

-- ============================================
-- ORDERS MODULE (order_bot_orders)
-- ============================================
CREATE SCHEMA IF NOT EXISTS order_bot_orders;

CREATE TABLE order_bot_orders.data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Orders
CREATE INDEX idx_orders_data_type ON order_bot_orders.data((data->>'_type'));
CREATE INDEX idx_orders_status ON order_bot_orders.data((data->>'status'))
    WHERE data->>'_type' = 'order';
CREATE INDEX idx_orders_customer ON order_bot_orders.data((data->>'customerId'))
    WHERE data->>'_type' = 'order';
CREATE INDEX idx_orders_created ON order_bot_orders.data(created_at DESC);
CREATE INDEX idx_orders_expires ON order_bot_orders.data((data->>'expiresAt'))
    WHERE data->>'_type' = 'order';

-- ============================================
-- CUSTOMERS MODULE (order_bot_customers)
-- ============================================
CREATE SCHEMA IF NOT EXISTS order_bot_customers;

CREATE TABLE order_bot_customers.data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Customers
CREATE INDEX idx_customers_data_type ON order_bot_customers.data((data->>'_type'));
CREATE INDEX idx_customers_phone ON order_bot_customers.data((data->>'phoneNumber'))
    WHERE data->>'_type' = 'customer';

-- ============================================
-- PAYMENTS MODULE (order_bot_payments)
-- ============================================
CREATE SCHEMA IF NOT EXISTS order_bot_payments;

CREATE TABLE order_bot_payments.data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Payments
CREATE INDEX idx_payments_data_type ON order_bot_payments.data((data->>'_type'));
CREATE INDEX idx_payments_order ON order_bot_payments.data((data->>'orderId'))
    WHERE data->>'_type' = 'payment';
CREATE INDEX idx_payments_status ON order_bot_payments.data((data->>'status'))
    WHERE data->>'_type' = 'payment';
CREATE INDEX idx_payments_provider ON order_bot_payments.data((data->>'providerPaymentId'))
    WHERE data->>'_type' = 'payment';

-- ============================================
-- CONFIG MODULE (order_bot_config)
-- ============================================
CREATE SCHEMA IF NOT EXISTS order_bot_config;

CREATE TABLE order_bot_config.data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for Config
CREATE INDEX idx_config_key ON order_bot_config.data((data->>'key'))
    WHERE data->>'_type' = 'config';

-- ============================================
-- TRIGGERS FOR updated_at
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Attach triggers
CREATE TRIGGER update_catalog_updated_at BEFORE UPDATE ON order_bot_catalog.data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON order_bot_orders.data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON order_bot_customers.data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON order_bot_payments.data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_config_updated_at BEFORE UPDATE ON order_bot_config.data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ENABLE PG_TRGM FOR TEXT SEARCH
-- ============================================
CREATE EXTENSION IF NOT EXISTS pg_trgm;
