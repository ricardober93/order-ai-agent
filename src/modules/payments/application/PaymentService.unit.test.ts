import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PaymentService,
  type OrderRepositoryPort,
  type NotificationServicePort,
} from './PaymentService.ts'
import { Payment, PAYMENT_STATUS } from '../domain/Payment.ts'
import { BoldClient } from '../infrastructure/BoldClient.ts'
import { Order } from '../../orders/domain/Order.ts'
import { ORDER_STATUS, SERVICE_MODE } from '../../orders/domain/OrderTypes.ts'
import { BusinessHoursError, ValidationError } from '../../shared/errors.ts'
import { ScheduleService } from '../../scheduling/application/ScheduleService.ts'

function buildOrder(overrides: Record<string, unknown> = {}) {
  return new Order({
    _type: 'order',
    id: 'order-1',
    createdAt: Date.now(),
    customerId: 'cust-1',
    customerPhone: '+573001234567',
    serviceMode: SERVICE_MODE.DELIVERY,
    status: ORDER_STATUS.PENDING_PAYMENT,
    items: [
      {
        orderId: '',
        productSnapshot: {
          id: 'prod-1',
          name: 'Pan',
          basePrice: 3000,
        },
        quantity: 2,
        selectedModifiers: [],
        unitPrice: 3000,
        subtotal: 6000,
      },
    ],
    total: 6500,
    deliveryAddress: 'Calle 1',
    deliveryFee: 500,
    ...overrides,
  })
}

function buildRepos(order: Order) {
  const payments: Payment[] = []
  const paymentRepo = {
    findById: async () => undefined,
    findByOrderId: async (orderId: string) =>
      payments.find((payment) => payment.orderId === orderId),
    findByProviderPaymentId: async (providerPaymentId: string) =>
      payments.find((payment) => payment.providerPaymentId === providerPaymentId),
    findByStatus: async () =>
      payments.filter((payment) => payment.status === PAYMENT_STATUS.PENDING),
    findPendingBefore: async () =>
      payments.filter((payment) => payment.status === PAYMENT_STATUS.PENDING),
    findAwaitingValidation: async () =>
      payments.filter((payment) => payment.status === PAYMENT_STATUS.AWAITING_VALIDATION),
    findAwaitingValidationOlderThan: async (minutes: number) =>
      payments.filter((payment) => payment.status === PAYMENT_STATUS.AWAITING_VALIDATION),
    create: async (payment: Payment) => {
      payments.push(payment)
    },
    update: async (payment: Payment) => {
      const index = payments.findIndex((item) => item.id === payment.id)
      if (index >= 0) {
        payments[index] = payment
      }
    },
    delete: async () => {},
    findAll: async () => payments,
  }

  const orderRepo: OrderRepositoryPort = {
    findById: async (orderId: string) => (order.id === orderId ? order : undefined),
    findByPaymentId: async (paymentId: string) =>
      order.paymentId === paymentId ? order : undefined,
    update: async () => {},
  }

  return { paymentRepo, orderRepo, payments }
}

function buildNotifications(
  overrides: Partial<NotificationServicePort> = {},
): NotificationServicePort {
  return {
    notifyPaymentLinkSent: async () => {},
    notifyNewPaidOrder: async () => {},
    notifyPaymentExpired: async () => {},
    notifyPaymentScreenshotReceived: async () => {},
    notifyPaymentValidated: async () => {},
    notifyPaymentRejected: async () => {},
    notifyAdminPaymentReminder: async () => {},
    notifyAdminPaymentApproved: async () => {},
    ...overrides,
  }
}

function buildBusinessHoursService(overrides: Partial<ScheduleService> = {}): ScheduleService {
  return {
    assertBusinessOpen: async () => {},
    getNextOpenTime: async () => undefined,
    isOpen: async () => true,
    getCurrentSchedule: async () => undefined,
    saveCurrentSchedule: async () => {},
    seedDefaultSchedule: async () => {},
    ...overrides,
  } as ScheduleService
}

test('PaymentService: createPaymentLink creates and attaches a payment', async () => {
  const order = buildOrder()
  const { paymentRepo, orderRepo, payments } = buildRepos(order)
  let called = 0

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    new BoldClient({
      apiKey: 'api-key',
      transport: async (_url, init) => {
        called += 1
        assert.equal(init?.method, 'POST')
        return {
          ok: true,
          status: 200,
          json: async () => ({
            payload: {
              payment_link: 'LNK_123',
              url: 'https://checkout.bold.co/LNK_123',
            },
            errors: [],
          }),
          text: async () => '',
        }
      },
    }),
    buildNotifications(),
    buildBusinessHoursService(),
  )

  const payment = await service.createPaymentLink(order.id, {
    callbackUrl: 'https://example.com/webhooks/bold',
  })

  assert.equal(called, 1)
  assert.equal(payment.checkoutUrl, 'https://checkout.bold.co/LNK_123')
  assert.equal(payment.providerPaymentId, 'LNK_123')
  assert.equal(order.paymentId, payment.id)
  assert.equal(payments.length, 1)
})

test('PaymentService: processPaymentWebhook marks payment and order as completed', async () => {
  const order = buildOrder()
  const { paymentRepo, orderRepo, payments } = buildRepos(order)
  const payment = new Payment({
    id: 'payment-1',
    createdAt: Date.now(),
    _type: 'payment',
    orderId: order.id,
    provider: 'bold',
    amount: order.total,
    currency: 'COP',
    status: PAYMENT_STATUS.PENDING,
  })
  payment.attachCheckoutLink('LNK_123', 'https://checkout.bold.co/LNK_123')
  payments.push(payment)
  order.attachPayment(payment.id)

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({
        payment_link: 'LNK_123',
        url: 'https://checkout.bold.co/LNK_123',
      }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications(),
    buildBusinessHoursService(),
  )

  const result = await service.processPaymentWebhook(
    JSON.stringify({
      payment_id: 'LNK_123',
      status: 'SALE_APPROVED',
    }),
    'valid-signature',
  )

  assert.equal(result.status, PAYMENT_STATUS.COMPLETED)
  assert.equal(order.status, ORDER_STATUS.PAID)
  assert.ok(order.paymentId)
  assert.ok(order.status === ORDER_STATUS.PAID)
})

test('PaymentService: invalid webhook signature is rejected', async () => {
  const order = buildOrder()
  const { paymentRepo, orderRepo } = buildRepos(order)

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({
        payment_link: 'LNK_123',
        url: 'https://checkout.bold.co/LNK_123',
      }),
      verifyWebhookSignature: () => false,
    },
    buildNotifications(),
    buildBusinessHoursService(),
  )

  await assert.rejects(
    () =>
      service.processPaymentWebhook(
        JSON.stringify({
          payment_id: 'LNK_123',
          status: 'SALE_APPROVED',
        }),
        'invalid',
      ),
    ValidationError,
  )
})

test('PaymentService: createPaymentLink is blocked when business is closed', async () => {
  const order = buildOrder()
  const { paymentRepo, orderRepo } = buildRepos(order)

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({
        payment_link: 'LNK_123',
        url: 'https://checkout.bold.co/LNK_123',
      }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications(),
    buildBusinessHoursService({
      assertBusinessOpen: async () => {
        throw new BusinessHoursError(
          'Business is currently closed',
          new Date('2026-04-07T13:00:00.000Z'),
        )
      },
    }),
  )

  await assert.rejects(
    () =>
      service.createPaymentLink(order.id, {
        callbackUrl: 'https://example.com/webhooks/bold',
      }),
    BusinessHoursError,
  )
})

test('PaymentService: validateManualPayment advances order from awaiting_deposit to pending_payment (deposit)', async () => {
  const order = buildOrder({ status: ORDER_STATUS.AWAITING_DEPOSIT, depositAmount: 3250, depositPaid: false })
  const payment = new Payment({
    id: 'payment-1',
    createdAt: Date.now(),
    _type: 'payment',
    orderId: order.id,
    provider: 'manual',
    amount: 3250, // deposit (50% = 3250)
    currency: 'COP',
    status: PAYMENT_STATUS.AWAITING_VALIDATION,
  })
  payment.attachScreenshot('https://example.com/screenshot.jpg')
  order.attachPayment(payment.id)
  
  const paymentRepo = {
    findById: async (id: string) => id === payment.id ? payment : undefined,
    findByOrderId: async () => undefined,
    findByProviderPaymentId: async () => undefined,
    findByStatus: async () => [],
    findPendingBefore: async () => [],
    findAwaitingValidation: async () => [],
    findAwaitingValidationOlderThan: async () => [],
    create: async () => {},
    update: async () => {},
    delete: async () => {},
    findAll: async () => [],
  }
  
  const orderRepo = {
    findById: async (orderId: string) => order.id === orderId ? order : undefined,
    findByPaymentId: async (paymentId: string) => order.paymentId === paymentId ? order : undefined,
    update: async () => {},
  }

  let validatedNotificationSent = false
  let adminApprovalNotificationSent = false

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({ payment_link: '', url: '' }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications({
      notifyPaymentValidated: async () => { validatedNotificationSent = true },
      notifyAdminPaymentApproved: async () => { adminApprovalNotificationSent = true },
    }),
    buildBusinessHoursService(),
  )

  await service.validateManualPayment(payment.id, 'admin-1')

  assert.equal(order.status, ORDER_STATUS.PENDING_PAYMENT)
  assert.equal(order.depositPaid, true)
  assert.equal(validatedNotificationSent, true)
  assert.equal(adminApprovalNotificationSent, false) // no admin notification for deposit only
})

test('PaymentService: validateManualPayment advances order from awaiting_deposit to paid (full payment)', async () => {
  const order = buildOrder({ status: ORDER_STATUS.AWAITING_DEPOSIT, depositAmount: 3250, depositPaid: false })
  const payment = new Payment({
    id: 'payment-1',
    createdAt: Date.now(),
    _type: 'payment',
    orderId: order.id,
    provider: 'manual',
    amount: 6500, // full payment
    currency: 'COP',
    status: PAYMENT_STATUS.AWAITING_VALIDATION,
  })
  payment.attachScreenshot('https://example.com/screenshot.jpg')
  order.attachPayment(payment.id)
  
  const paymentRepo = {
    findById: async (id: string) => id === payment.id ? payment : undefined,
    findByOrderId: async () => undefined,
    findByProviderPaymentId: async () => undefined,
    findByStatus: async () => [],
    findPendingBefore: async () => [],
    findAwaitingValidation: async () => [],
    findAwaitingValidationOlderThan: async () => [],
    create: async () => {},
    update: async () => {},
    delete: async () => {},
    findAll: async () => [],
  }
  
  const orderRepo = {
    findById: async (orderId: string) => order.id === orderId ? order : undefined,
    findByPaymentId: async (paymentId: string) => order.paymentId === paymentId ? order : undefined,
    update: async () => {},
  }

  let validatedNotificationSent = false
  let adminApprovalNotificationSent = false

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({ payment_link: '', url: '' }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications({
      notifyPaymentValidated: async () => { validatedNotificationSent = true },
      notifyAdminPaymentApproved: async () => { adminApprovalNotificationSent = true },
    }),
    buildBusinessHoursService(),
  )

  await service.validateManualPayment(payment.id, 'admin-1')

  assert.equal(order.status, ORDER_STATUS.PAID)
  assert.equal(order.depositPaid, true)
  assert.equal(validatedNotificationSent, true)
  assert.equal(adminApprovalNotificationSent, true) // admin notified for full payment
})
  const { paymentRepo, orderRepo, payments } = buildRepos(order)

  const payment = new Payment({
    id: 'payment-1',
    createdAt: Date.now(),
    _type: 'payment',
    orderId: order.id,
    provider: 'manual',
    amount: 3250, // deposit (50% = 3250)
    currency: 'COP',
    status: PAYMENT_STATUS.AWAITING_VALIDATION,
  })
  payment.attachScreenshot('https://example.com/screenshot.jpg')
  payments.push(payment)
  order.attachPayment(payment.id)

  let validatedNotificationSent = false
  let adminApprovalNotificationSent = false

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({ payment_link: '', url: '' }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications({
      notifyPaymentValidated: async () => {
        validatedNotificationSent = true
      },
      notifyAdminPaymentApproved: async () => {
        adminApprovalNotificationSent = true
      },
    }),
    buildBusinessHoursService(),
  )

  await service.validateManualPayment(payment.id, 'admin-1')

  assert.equal(order.status, ORDER_STATUS.PENDING_PAYMENT)
  assert.equal(order.depositPaid, true)
  assert.equal(validatedNotificationSent, true)
  assert.equal(adminApprovalNotificationSent, false) // no admin notification for deposit only
})

test('PaymentService: validateManualPayment advances order from awaiting_deposit to paid (full payment)', async () => {
  const order = buildOrder({
    status: ORDER_STATUS.AWAITING_DEPOSIT,
    depositAmount: 3250,
    depositPaid: false,
  })
  const { paymentRepo, orderRepo, payments } = buildRepos(order)

  const payment = new Payment({
    id: 'payment-1',
    createdAt: Date.now(),
    _type: 'payment',
    orderId: order.id,
    provider: 'manual',
    amount: 6500, // full payment
    currency: 'COP',
    status: PAYMENT_STATUS.AWAITING_VALIDATION,
  })
  payment.attachScreenshot('https://example.com/screenshot.jpg')
  payments.push(payment)
  order.attachPayment(payment.id)

  let validatedNotificationSent = false
  let adminApprovalNotificationSent = false

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({ payment_link: '', url: '' }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications({
      notifyPaymentValidated: async () => {
        validatedNotificationSent = true
      },
      notifyAdminPaymentApproved: async () => {
        adminApprovalNotificationSent = true
      },
    }),
    buildBusinessHoursService(),
  )

  await service.validateManualPayment(payment.id, 'admin-1')

  assert.equal(order.status, ORDER_STATUS.PAID)
  assert.equal(order.depositPaid, true)
  assert.equal(validatedNotificationSent, true)
  assert.equal(adminApprovalNotificationSent, true) // admin notified for full payment
})

test('PaymentService: processPaymentWebhook advances order from awaiting_deposit to paid', async () => {
  const order = buildOrder({
    status: ORDER_STATUS.AWAITING_DEPOSIT,
    depositAmount: 3250,
    depositPaid: false,
  })
  const { paymentRepo, orderRepo, payments } = buildRepos(order)

  const payment = new Payment({
    id: 'payment-1',
    createdAt: Date.now(),
    _type: 'payment',
    orderId: order.id,
    provider: 'bold',
    amount: order.total,
    currency: 'COP',
    status: PAYMENT_STATUS.PENDING,
  })
  payment.attachCheckoutLink('LNK_123', 'https://checkout.bold.co/LNK_123')
  payments.push(payment)
  order.attachPayment(payment.id)

  let adminNotificationSent = false

  const service = new PaymentService(
    paymentRepo,
    orderRepo,
    {
      createPaymentLink: async () => ({ payment_link: '', url: '' }),
      verifyWebhookSignature: () => true,
    },
    buildNotifications({
      notifyNewPaidOrder: async () => {
        adminNotificationSent = true
      },
    }),
    buildBusinessHoursService(),
  )

  await service.processPaymentWebhook(
    JSON.stringify({
      payment_id: 'LNK_123',
      status: 'SALE_APPROVED',
    }),
    'valid-signature',
  )

  assert.equal(order.status, ORDER_STATUS.PAID)
  assert.equal(order.depositPaid, true)
  assert.equal(adminNotificationSent, true)
})
