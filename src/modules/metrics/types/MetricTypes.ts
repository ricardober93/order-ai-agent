// Metrics domain types

import type { Money } from '../../shared/types.ts'

export const METRIC_TYPE = {
  CONVERSATION_CLOSED: 'conversation_closed',
  CONVERSATION_ABANDONED: 'conversation_abandoned',
  CONVERSATION_WITH_HUMAN: 'conversation_with_human',
  ORDER_CREATED: 'order_created',
  PAYMENT_COMPLETED: 'payment_completed',
} as const

export type MetricType = (typeof METRIC_TYPE)[keyof typeof METRIC_TYPE]

export type TimePeriod = 'today' | 'yesterday' | 'week'

export interface MetricSummary {
  period: TimePeriod
  label: string
  totalClosed: number
  totalAbandoned: number
  totalWithHuman: number
  totalOrders: number
  totalPayments: number
  revenue: Money
  ticketAverage: Money
  conversionRate: number
}

export interface AbandonContext {
  lastActivityAt: string
  lastState?: string
  cartValue?: Money
}
