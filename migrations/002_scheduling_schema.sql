-- Migration: 002_scheduling_schema.sql
-- WhatsApp Order Bot - Scheduling Module Schema

CREATE SCHEMA IF NOT EXISTS order_bot_scheduling;

CREATE TABLE order_bot_scheduling.data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_scheduling_data_type ON order_bot_scheduling.data((data->>'_type'));
CREATE INDEX idx_scheduling_key ON order_bot_scheduling.data((data->>'key'))
    WHERE data->>'_type' = 'business_hours';

CREATE TRIGGER update_scheduling_updated_at BEFORE UPDATE ON order_bot_scheduling.data
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

