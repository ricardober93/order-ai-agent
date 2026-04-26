import { Pool } from 'pg'
import { container } from '@wabot-dev/framework'
import { BoldClient, MockBoldClient } from '../modules/payments/index.ts'
import { NotificationTargets } from '../modules/notifications/config/NotificationTargets.ts'
import { NotificationService } from '../modules/notifications/services/NotificationService.ts'
import { WhatsAppNotificationTransport } from '../modules/notifications/transports/WhatsAppNotificationTransport.ts'
import { NoOpNotificationTransport } from '../modules/notifications/transports/NoOpNotificationTransport.ts'
import { ScheduleRepository } from '../modules/scheduling/repositories/ScheduleRepository.ts'
import { ScheduleService } from '../modules/scheduling/services/ScheduleService.ts'
import { CustomerRepository } from '../modules/customers/repositories/CustomerRepository.ts'
import { CustomerService } from '../modules/customers/services/CustomerService.ts'
import { BotControlRepository } from '../modules/bot-control/repositories/BotControlRepository.ts'
import { BotControlService } from '../modules/bot-control/services/BotControlService.ts'
import { BotControlGuard } from '../modules/bot-control/guards/BotControlGuard.ts'
import { BotAdminHandler } from '../modules/bot-control/handlers/BotAdminHandler.ts'
import { BusinessHoursGuard } from '../modules/scheduling/guards/BusinessHoursGuard.ts'
import { ChatEntrypoint } from '../modules/chat-entrypoint/services/ChatEntrypoint.ts'
import { MetricRepository } from '../modules/metrics/repositories/MetricRepository.ts'
import { MetricsCollector } from '../modules/metrics/services/MetricsCollector.ts'
import { MetricsQueryService } from '../modules/metrics/services/MetricsQueryService.ts'
import { MetricsFormatter } from '../modules/metrics/formatters/MetricsFormatter.ts'
import { MetricsAdminHandler } from '../modules/metrics/handlers/MetricsAdminHandler.ts'
import { AdminAuthorization } from '../modules/admin/services/AdminAuthorization.ts'
import { AdminConfig } from '../modules/admin/config/AdminConfig.ts'
import { AdminCommandService } from '../modules/admin/services/AdminCommandService.ts'
import { OrderRepository } from '../modules/orders/repositories/OrderRepository.ts'
import { OrderService } from '../modules/orders/services/OrderService.ts'
import { CartService } from '../modules/orders/services/CartService.ts'
import { PaymentRepository } from '../modules/payments/repositories/PaymentRepository.ts'
import { PaymentService } from '../modules/payments/services/PaymentService.ts'
import { BoldWebhookService } from '../modules/payments/services/BoldWebhookService.ts'
import { BoldPaymentLinkService } from '../modules/payments/services/BoldPaymentLinkService.ts'
import { ProductRepository } from '../modules/catalog/repositories/ProductRepository.ts'
import { CategoryRepository } from '../modules/catalog/repositories/CategoryRepository.ts'
import { ImageService } from '../modules/media/services/ImageService.ts'
import { ProductService } from '../modules/catalog/services/ProductService.ts'
import {
  FileSystemStorageProvider,
  MediaConfig,
  MEDIA_STORAGE_PROVIDER,
  StorageProvider,
  SupabaseStorageProvider,
  SupabaseMediaConfig,
} from '../modules/media/index.ts'
import type { Env } from '@wabot-dev/framework'

export interface Infra {
  pool: Pool
  orderRepository: OrderRepository
  paymentRepository: PaymentRepository
  scheduleRepository: ScheduleRepository
  customerRepository: CustomerRepository
  botControlRepository: BotControlRepository
  metricRepository: MetricRepository
  productRepository: ProductRepository
  categoryRepository: CategoryRepository
  notificationService: NotificationService
  scheduleService: ScheduleService
  orderService: OrderService
  paymentService: PaymentService
  productService: ProductService
  customerService: CustomerService
  botControlService: BotControlService
  botControlGuard: BotControlGuard
  businessHoursGuard: BusinessHoursGuard
  chatEntrypoint: ChatEntrypoint
  boldClient: BoldClient | MockBoldClient
  boldWebhookService: BoldWebhookService
  boldPaymentLinkService: BoldPaymentLinkService
  adminCommandService: AdminCommandService
}

export function buildInfra(env: Env): Infra {
  const pool = container.resolve(Pool)

  // Repositories
  const orderRepository = new OrderRepository(pool)
  const paymentRepository = new PaymentRepository(pool)
  const scheduleRepository = new ScheduleRepository(pool)
  const customerRepository = new CustomerRepository(pool)
  const botControlRepository = new BotControlRepository(pool)
  const metricRepository = new MetricRepository(pool)
  const productRepository = new ProductRepository(pool)
  const categoryRepository = new CategoryRepository(pool)

  // Register repositories with container
  container.registerInstance(OrderRepository, orderRepository)
  container.registerInstance(PaymentRepository, paymentRepository)
  container.registerInstance(ScheduleRepository, scheduleRepository)
  container.registerInstance(CustomerRepository, customerRepository)
  container.registerInstance(BotControlRepository, botControlRepository)
  container.registerInstance(MetricRepository, metricRepository)
  container.registerInstance(ProductRepository, productRepository)
  container.registerInstance(CategoryRepository, categoryRepository)

  // Media
  const mediaConfig = new MediaConfig(env)
  const storageProvider =
    mediaConfig.storageProvider === MEDIA_STORAGE_PROVIDER.SUPABASE
      ? new SupabaseStorageProvider(new SupabaseMediaConfig(env))
      : new FileSystemStorageProvider(mediaConfig)
  const imageService = new ImageService(storageProvider, mediaConfig)
  container.registerInstance(ImageService, imageService)

  // Notification transport
  const businessNumber = env.requireString('WHATSAPP_BUSINESS_NUMBER', { default: '' })
  const adminNumber = process.env.ADMIN_PHONE_NUMBER?.trim() || businessNumber
  const notificationTargets = new NotificationTargets(businessNumber, adminNumber)
  const notificationTransport = process.env.WHATSAPP_BUSINESS_NUMBER
    ? container.resolve(WhatsAppNotificationTransport)
    : container.resolve(NoOpNotificationTransport)
  const notificationService = new NotificationService(notificationTransport, notificationTargets)
  container.registerInstance(NotificationService, notificationService)

  // Services
  const scheduleService = new ScheduleService(scheduleRepository)
  const productService = new ProductService(productRepository, categoryRepository, imageService)
  const customerService = new CustomerService(customerRepository)
  const botControlService = new BotControlService(botControlRepository)
  const botControlGuard = new BotControlGuard(botControlService)
  const businessHoursGuard = new BusinessHoursGuard(scheduleService)

  container.registerInstance(ScheduleService, scheduleService)
  container.registerInstance(ProductService, productService)
  container.registerInstance(CustomerService, customerService)
  container.registerInstance(BotControlService, botControlService)
  container.registerInstance(BotControlGuard, botControlGuard)
  container.registerInstance(BusinessHoursGuard, businessHoursGuard)

  // Bold client
  const boldClient = createBoldClient(env)

  // Payment services
  const paymentService = new PaymentService(
    paymentRepository,
    orderRepository,
    boldClient,
    notificationService as any,
    scheduleService,
  )
  container.registerInstance(PaymentService, paymentService)

  // Order service
  const orderService = new OrderService(orderRepository, notificationService)
  container.registerInstance(OrderService, orderService)

  // Cart service
  const cartService = new CartService(orderRepository, productRepository, customerRepository)
  container.registerInstance(CartService, cartService)

  // Metrics
  const metricCollector = new MetricsCollector(metricRepository)
  const metricsQueryService = new MetricsQueryService(metricRepository)
  const metricsFormatter = new MetricsFormatter()
  const metricsAdminHandler = new MetricsAdminHandler(metricsQueryService, metricsFormatter)
  container.registerInstance(MetricsCollector, metricCollector)
  container.registerInstance(MetricsQueryService, metricsQueryService)
  container.registerInstance(MetricsFormatter, metricsFormatter)
  container.registerInstance(MetricsAdminHandler, metricsAdminHandler)

  // Bot admin
  const botAdminHandler = new BotAdminHandler(botControlService)
  container.registerInstance(BotAdminHandler, botAdminHandler)

  // Admin
  const adminConfig = new AdminConfig(env)
  const adminAuthorization = new AdminAuthorization(adminConfig)
  const adminCommandService = new AdminCommandService(
    adminAuthorization,
    adminConfig,
    productService,
    orderService,
    paymentService,
    notificationService,
    metricsAdminHandler,
    metricCollector,
    botAdminHandler,
  )
  container.registerInstance(AdminConfig, adminConfig)
  container.registerInstance(AdminAuthorization, adminAuthorization)
  container.registerInstance(AdminCommandService, adminCommandService)

  // ChatEntrypoint
  const chatEntrypoint = new ChatEntrypoint(
    adminCommandService,
    botControlGuard,
    customerService,
    businessHoursGuard,
    productService,
    paymentService,
    notificationService,
    orderService,
    cartService,
  )
  container.registerInstance(ChatEntrypoint, chatEntrypoint)

  // Webhook services
  const boldWebhookService = new BoldWebhookService(boldClient, orderService, metricCollector)
  const boldPaymentLinkService = new BoldPaymentLinkService(boldClient, orderRepository)
  container.registerInstance(BoldWebhookService, boldWebhookService)
  container.registerInstance(BoldPaymentLinkService, boldPaymentLinkService)

  return {
    pool,
    orderRepository,
    paymentRepository,
    scheduleRepository,
    customerRepository,
    botControlRepository,
    metricRepository,
    productRepository,
    categoryRepository,
    notificationService,
    scheduleService,
    orderService,
    paymentService,
    productService,
    customerService,
    botControlService,
    botControlGuard,
    businessHoursGuard,
    chatEntrypoint,
    boldClient,
    boldWebhookService,
    boldPaymentLinkService,
    adminCommandService,
  }
}

function createBoldClient(env: Env): BoldClient | MockBoldClient {
  const apiKey = env.requireString('BOLD_API_KEY', { default: '' })
  const secretKey = env.requireString('BOLD_SECRET_KEY', { default: '' })

  if (apiKey && secretKey) {
    return new BoldClient({ apiKey, secretKey })
  }

  console.log('[Payment] Using mock Bold client (no credentials configured)')
  return new MockBoldClient()
}