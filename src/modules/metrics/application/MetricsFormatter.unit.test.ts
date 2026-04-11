import test from 'node:test'
import assert from 'node:assert/strict'
import { MetricsFormatter } from './MetricsFormatter.ts'
import type { MetricSummary } from '../domain/MetricTypes.ts'

function buildSummary(overrides: Partial<MetricSummary> = {}): MetricSummary {
  return {
    period: 'today',
    label: 'de Hoy (10 Abr)',
    totalClosed: 10,
    totalAbandoned: 3,
    totalWithHuman: 2,
    totalOrders: 10,
    totalPayments: 8,
    revenue: 50000,
    ticketAverage: 5000,
    conversionRate: 10 / 13,
    ...overrides,
  }
}

test('MetricsFormatter: formatSummary includes all fields', () => {
  const summary = buildSummary()
  const formatter = new MetricsFormatter()
  const formatted = formatter.formatSummary(summary)

  assert.ok(formatted.includes('📊 Métricas'))
  assert.ok(formatted.includes('Conversaciones cerradas:'))
  assert.ok(formatted.includes('Conversaciones con humano:'))
  assert.ok(formatted.includes('Conversaciones abandonadas:'))
  assert.ok(formatted.includes('Órdenes creadas:'))
  assert.ok(formatted.includes('Pagos completados:'))
  assert.ok(formatted.includes('Revenue total:'))
  assert.ok(formatted.includes('Ticket promedio:'))
  assert.ok(formatted.includes('Tasa de conversión:'))
})

test('MetricsFormatter: formatSummary handles empty data', () => {
  const summary = buildSummary({
    totalClosed: 0,
    totalAbandoned: 0,
    totalWithHuman: 0,
    totalOrders: 0,
    totalPayments: 0,
    revenue: 0,
    ticketAverage: 0,
    conversionRate: 0,
  })
  const formatter = new MetricsFormatter()
  const formatted = formatter.formatSummary(summary)

  assert.ok(formatted.includes('📊 Métricas'))
  assert.ok(formatted.includes('0'))
  // Should not show ticket average or conversion rate when no data
  assert.ok(!formatted.includes('Ticket promedio:'))
  assert.ok(!formatted.includes('Tasa de conversión:'))
})

test('MetricsFormatter: periodLabel returns correct labels', () => {
  const today = MetricsFormatter.periodLabel('today')
  const yesterday = MetricsFormatter.periodLabel('yesterday')
  const week = MetricsFormatter.periodLabel('week')

  assert.ok(today.includes('Hoy'))
  assert.ok(yesterday.includes('Ayer'))
  assert.ok(week.includes('Semana'))
})

test('MetricsFormatter: helpMessage includes all subcommands', () => {
  const help = MetricsFormatter.helpMessage()

  assert.ok(help.includes('@admin metrics'))
  assert.ok(help.includes('@admin metrics today'))
  assert.ok(help.includes('@admin metrics yesterday'))
  assert.ok(help.includes('@admin metrics week'))
})

test('MetricsFormatter: formatEmpty returns empty message', () => {
  const formatter = new MetricsFormatter()
  const empty = formatter.formatEmpty('today')

  assert.ok(empty.includes('📊 Métricas'))
  assert.ok(empty.includes('No hay métricas registradas'))
})
