// Shared domain types for WhatsApp Order Bot

/**
 * Money value object representing amounts in cents
 * to avoid floating point arithmetic issues
 *
 * In Colombia, amounts are stored as cents (1 peso = 100 cents)
 * Example: $15.500 COP = 1550000 cents
 */
export type Money = number;

export const Money = {
  fromCents(cents: number): Money {
    return Math.round(cents);
  },

  fromPesos(pesos: number): Money {
    return Math.round(pesos * 100);
  },

  toPesos(cents: Money): number {
    return cents / 100;
  },

  format(cents: Money, locale = 'es-CO'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(this.toPesos(cents));
  },

  add(a: Money, b: Money): Money {
    return a + b;
  },

  subtract(a: Money, b: Money): Money {
    return a - b;
  },

  multiply(amount: Money, factor: number): Money {
    return Math.round(amount * factor);
  },

  isPositive(amount: Money): boolean {
    return amount >= 0;
  },

  isZero(amount: Money): boolean {
    return amount === 0;
  },
};

/**
 * Phone number value type with validation
 */
export type PhoneNumber = string;

export const PhoneNumber = {
  fromString(phone: string): PhoneNumber {
    const cleaned = phone.replace(/\s/g, '').replace(/^0/, '');

    // Validate Colombian format
    if (!cleaned.match(/^\+57[0-9]{10}$/)) {
      throw new Error(`Invalid phone number format: ${phone}. Expected: +573XXXXXXXXX`);
    }

    return cleaned;
  },

  toWhatsAppFormat(phone: PhoneNumber): string {
    // Remove + for WhatsApp API
    return phone.replace(/^\+/, '');
  },

  fromWhatsAppFormat(phone: string): PhoneNumber {
    // Add + if missing
    if (phone.startsWith('+')) {
      return this.fromString(phone);
    }
    return this.fromString(`+${phone}`);
  },

  mask(phone: PhoneNumber): string {
    // Show only last 4 digits
    return `****${phone.slice(-4)}`;
  },
};

/**
 * UUID type alias
 */
export type UUID = string;

export const UUID = {
  generate(): UUID {
    return crypto.randomUUID();
  },

  isValid(id: string): boolean {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
  },
};

/**
 * Result type for operations that can fail
 */
export type Result<T, E = Error> =
  | { success: true; value: T }
  | { success: false; error: E };

export const Result = {
  ok<T>(value: T): Result<T, never> {
    return { success: true, value };
  },

  err<E>(error: E): Result<never, E> {
    return { success: false, error };
  },

  map<T, U, E>(result: Result<T, E>, fn: (value: T) => U): Result<U, E> {
    if (result.success) {
      return { success: true, value: fn(result.value) };
    }
    return result;
  },

  flatMap<T, U, E>(result: Result<T, E>, fn: (value: T) => Result<U, E>): Result<U, E> {
    if (result.success) {
      return fn(result.value);
    }
    return result;
  },
};

/**
 * Optional type utilities
 */
export type Optional<T> = T | undefined;

export const Optional = {
  some<T>(value: T): Optional<T> {
    return value;
  },

  none<T>(): Optional<T> {
    return undefined;
  },

  isSome<T>(value: Optional<T>): value is T {
    return value !== undefined;
  },

  isNone<T>(value: Optional<T>): value is undefined {
    return value === undefined;
  },

  getOrElse<T>(value: Optional<T>, defaultValue: T): T {
    return value !== undefined ? value : defaultValue;
  },

  map<T, U>(value: Optional<T>, fn: (value: T) => U): Optional<U> {
    return value !== undefined ? fn(value) : undefined;
  },
};

/**
 * Timestamp type
 */
export type Timestamp = Date;

export const Timestamp = {
  now(): Timestamp {
    return new Date();
  },

  addMinutes(date: Timestamp, minutes: number): Timestamp {
    return new Date(date.getTime() + minutes * 60 * 1000);
  },

  addHours(date: Timestamp, hours: number): Timestamp {
    return new Date(date.getTime() + hours * 60 * 60 * 1000);
  },

  addDays(date: Timestamp, days: number): Timestamp {
    return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
  },

  isBefore(date: Timestamp, other: Timestamp): boolean {
    return date.getTime() < other.getTime();
  },

  isAfter(date: Timestamp, other: Timestamp): boolean {
    return date.getTime() > other.getTime();
  },

  isExpired(date: Timestamp): boolean {
    return this.isBefore(date, this.now());
  },

  format(date: Timestamp, locale = 'es-CO'): string {
    return date.toLocaleString(locale, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  },
};

/**
 * Paginated result type
 */
export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  hasMore: boolean;
}

/**
 * Sort direction
 */
export type SortDirection = 'asc' | 'desc';

/**
 * Query filters
 */
export interface QueryFilters {
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDirection?: SortDirection;
}
