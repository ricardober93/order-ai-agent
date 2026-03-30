// Domain errors for WhatsApp Order Bot

/**
 * Base domain error
 */
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly context?: Record<string, unknown>
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      context: this.context,
    };
  }
}

/**
 * Validation error for invalid inputs
 */
export class ValidationError extends DomainError {
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'VALIDATION_ERROR', context);
  }
}

/**
 * Not found error for missing entities
 */
export class NotFoundError extends DomainError {
  constructor(
    entity: string,
    identifier: string | Record<string, unknown>
  ) {
    super(
      `${entity} not found: ${JSON.stringify(identifier)}`,
      'NOT_FOUND',
      { entity, identifier }
    );
  }
}

/**
 * Conflict error for duplicate or conflicting operations
 */
export class ConflictError extends DomainError {
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'CONFLICT', context);
  }
}

/**
 * Unauthorized error for permission issues
 */
export class UnauthorizedError extends DomainError {
  constructor(
    message = 'Unauthorized access',
    context?: Record<string, unknown>
  ) {
    super(message, 'UNAUTHORIZED', context);
  }
}

/**
 * Payment error for payment processing failures
 */
export class PaymentError extends DomainError {
  constructor(
    message: string,
    public readonly providerError?: unknown,
    context?: Record<string, unknown>
  ) {
    super(message, 'PAYMENT_ERROR', context);
  }
}

/**
 * Order state error for invalid transitions
 */
export class OrderStateError extends DomainError {
  constructor(
    currentStatus: string,
    targetStatus: string,
    reason?: string
  ) {
    super(
      `Cannot transition order from ${currentStatus} to ${targetStatus}` +
        (reason ? `: ${reason}` : ''),
      'ORDER_STATE_ERROR',
      { currentStatus, targetStatus, reason }
    );
  }
}

/**
 * Product unavailable error
 */
export class ProductUnavailableError extends DomainError {
  constructor(
    productId: string,
    productName: string
  ) {
    super(
      `Product "${productName}" is currently unavailable`,
      'PRODUCT_UNAVAILABLE',
      { productId, productName }
    );
  }
}

/**
 * Invalid modifier error
 */
export class InvalidModifierError extends DomainError {
  constructor(
    message: string,
    productId: string,
    modifierGroup?: string,
    modifier?: string
  ) {
    super(message, 'INVALID_MODIFIER', {
      productId,
      modifierGroup,
      modifier,
    });
  }
}

/**
 * Business hours error
 */
export class BusinessHoursError extends DomainError {
  constructor(
    message = 'Business is currently closed',
    public readonly nextOpenTime?: Date
  ) {
    super(message, 'BUSINESS_HOURS_ERROR', { nextOpenTime });
  }
}

/**
 * Cart error
 */
export class CartError extends DomainError {
  constructor(
    message: string,
    context?: Record<string, unknown>
  ) {
    super(message, 'CART_ERROR', context);
  }
}

/**
 * Timeout error
 */
export class TimeoutError extends DomainError {
  constructor(
    operation: string,
    timeoutMs: number
  ) {
    super(
      `Operation "${operation}" timed out after ${timeoutMs}ms`,
      'TIMEOUT',
      { operation, timeoutMs }
    );
  }
}

/**
 * External service error
 */
export class ExternalServiceError extends DomainError {
  constructor(
    service: string,
    message: string,
    public readonly originalError?: unknown
  ) {
    super(
      `External service "${service}" error: ${message}`,
      'EXTERNAL_SERVICE_ERROR',
      { service, originalError }
    );
  }
}

/**
 * Error codes enum for type safety
 */
export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  UNAUTHORIZED: 'UNAUTHORIZED',
  PAYMENT_ERROR: 'PAYMENT_ERROR',
  ORDER_STATE_ERROR: 'ORDER_STATE_ERROR',
  PRODUCT_UNAVAILABLE: 'PRODUCT_UNAVAILABLE',
  INVALID_MODIFIER: 'INVALID_MODIFIER',
  BUSINESS_HOURS_ERROR: 'BUSINESS_HOURS_ERROR',
  CART_ERROR: 'CART_ERROR',
  TIMEOUT: 'TIMEOUT',
  EXTERNAL_SERVICE_ERROR: 'EXTERNAL_SERVICE_ERROR',
} as const;

export type ErrorCode = typeof ErrorCode[keyof typeof ErrorCode];

/**
 * Check if error is a specific domain error type
 */
export function isDomainError(error: unknown): error is DomainError {
  return error instanceof DomainError;
}

export function isValidationError(error: unknown): error is ValidationError {
  return error instanceof ValidationError;
}

export function isNotFoundError(error: unknown): error is NotFoundError {
  return error instanceof NotFoundError;
}

export function isPaymentError(error: unknown): error is PaymentError {
  return error instanceof PaymentError;
}

export function isOrderStateError(error: unknown): error is OrderStateError {
  return error instanceof OrderStateError;
}
