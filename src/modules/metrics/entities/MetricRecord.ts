// MetricRecord Entity - Wabot Pattern

import { Entity, type IEntityData } from '@wabot-dev/framework'
import type { Money } from '../../shared/types.ts'
import type { MetricType } from '../types/MetricTypes.ts'

export interface IMetricRecordData extends IEntityData {
  _type: 'metric'
  metricType: MetricType
  customerId: string
  orderId?: string
  timestamp: string
  metadata: Record<string, unknown>
}

export class MetricRecord extends Entity<IMetricRecordData> {
  get metricType(): MetricType {
    return this.data.metricType
  }

  get customerId(): string {
    return this.data.customerId
  }

  get orderId(): string | undefined {
    return this.data.orderId
  }

  get timestamp(): Date {
    return new Date(this.data.timestamp)
  }

  get metadata(): Record<string, unknown> {
    return this.data.metadata
  }

  // Factory methods

  static conversationClosed(
    customerId: string,
    orderId: string,
    total: Money,
    itemCount: number,
  ): MetricRecord {
    return new MetricRecord({
      _type: 'metric',
      metricType: 'conversation_closed',
      customerId,
      orderId,
      timestamp: new Date().toISOString(),
      metadata: { total, itemCount },
    } as any)
  }

  static conversationAbandoned(
    customerId: string,
    context: { lastActivityAt: string; lastState?: string; cartValue?: Money },
  ): MetricRecord {
    return new MetricRecord({
      _type: 'metric',
      metricType: 'conversation_abandoned',
      customerId,
      timestamp: new Date().toISOString(),
      metadata: {
        lastActivityAt: context.lastActivityAt,
        lastState: context.lastState,
        cartValue: context.cartValue,
      },
    } as any)
  }

  static conversationWithHuman(customerId: string, adminPhone: string, reason?: string): MetricRecord {
    return new MetricRecord({
      _type: 'metric',
      metricType: 'conversation_with_human',
      customerId,
      timestamp: new Date().toISOString(),
      metadata: { adminPhone, reason },
    } as any)
  }

  static orderCreated(
    customerId: string,
    orderId: string,
    total: Money,
    itemCount: number,
    serviceMode?: string,
  ): MetricRecord {
    return new MetricRecord({
      _type: 'metric',
      metricType: 'order_created',
      customerId,
      orderId,
      timestamp: new Date().toISOString(),
      metadata: { total, itemCount, serviceMode },
    } as any)
  }

  static paymentCompleted(orderId: string, amount: Money, customerId: string, provider: string): MetricRecord {
    return new MetricRecord({
      _type: 'metric',
      metricType: 'payment_completed',
      customerId,
      orderId,
      timestamp: new Date().toISOString(),
      metadata: { amount, provider },
    } as any)
  }
}
