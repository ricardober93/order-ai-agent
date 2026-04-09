-- Payment Manual Validation Migration
-- Execute this script on your PostgreSQL database

-- This project uses JSONB storage pattern - all payment data is stored in the 'data' JSONB column
-- The queries in PaymentRepository.ts access fields like: (data->>'fieldName')

-- Since we use JSONB, no actual table changes are needed for the payment entity
-- All new fields (provider, screenshot_url, validation_method, etc.) are handled in the JSONB 'data' column

-- Optional: Create index for querying payments awaiting validation (performance)
CREATE INDEX IF NOT EXISTS idx_payments_awaiting_validation 
ON order_bot_payments.data 
WHERE (data->>'status') = 'awaiting_validation';

-- Optional: Create index for payments by provider
CREATE INDEX IF NOT EXISTS idx_payments_provider 
ON order_bot_payments.data 
WHERE (data->>'provider') IS NOT NULL;

-- Note: The Payment entity handles all field mapping. No schema changes required.
-- The JSONB pattern means all new fields are automatically supported.