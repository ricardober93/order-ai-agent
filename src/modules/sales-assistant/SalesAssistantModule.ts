import {
  Chat,
  description,
  isBoolean,
  isNumber,
  isString,
  mindsetModule,
} from '@wabot-dev/framework'
import { CustomerService } from '../customers/application/CustomerService.ts'
import { ProductService } from '../catalog/application/ProductService.ts'
import { CartService } from '../orders/application/CartService.ts'
import { OrderService } from '../orders/application/OrderService.ts'
import { NotificationService } from '../notifications/application/NotificationService.ts'
import { PaymentService, isManualPaymentEnabled } from '../payments/application/PaymentService.ts'
import { Money } from '../shared/types.ts'
import { ValidationError } from '../shared/errors.ts'
import { ORDER_STATUS, SERVICE_MODE, type ServiceMode } from '../orders/domain/OrderTypes.ts'
import { formatOrderSummary } from '../notifications/templates/OrderTemplates.ts'
import type { MetricsCollector } from '../metrics/application/MetricsCollector.ts'

type ModifierSelection = {
  groupId: string
  modifierId: string
}

export class CatalogQueryRequest {
  @isString()
  @description('Texto de búsqueda opcional para filtrar productos por nombre o contenido relevante')
  search: string = ''

  @isString()
  @description('Identificador de categoría opcional para listar solo productos de esa categoría')
  categoryId: string = ''

  @isBoolean()
  @description('Si es true, solo muestra productos disponibles para la venta')
  availableOnly: boolean = true
}

export class AddToCartRequest {
  @isString()
  @description('Identificador del producto que el cliente quiere agregar al carrito')
  productId: string = ''

  @isNumber()
  @description('Cantidad de unidades a agregar al carrito')
  quantity: number = 1

  @isString()
  @description('Selecciones de modificadores en formato JSON array con groupId y modifierId')
  selectedModifiersJson: string = '[]'

  @isString()
  @description('Notas opcionales para el ítem del carrito')
  notes: string = ''
}

export class UpdateCartItemRequest {
  @isString()
  @description('Identificador del producto cuyo ítem se quiere actualizar')
  productId: string = ''

  @isNumber()
  @description('Nueva cantidad del ítem en el carrito')
  quantity: number = 1
}

export class RemoveFromCartRequest {
  @isString()
  @description('Identificador del producto que se quiere eliminar del carrito')
  productId: string = ''
}

export class ConfirmOrderRequest {
  @isString()
  @description('Dirección de entrega; puede quedar vacía si el cliente recoge en tienda')
  deliveryAddress: string = ''

  @isString()
  @description('Modo de servicio: delivery o pickup')
  serviceMode: string = SERVICE_MODE.DELIVERY

  @isNumber()
  @description('Valor del envío en pesos colombianos')
  deliveryFeePesos: number = 0

  @isString()
  @description('Notas opcionales para el pedido')
  notes: string = ''
}

export class PaymentLinkRequest {
  @isString()
  @description('URL de callback para Bold. Si viene vacío, se usa la configuración del entorno')
  callbackUrl: string = ''

  @isString()
  @description('Correo opcional del pagador para Bold')
  payerEmail: string = ''

  @isString()
  @description('URL opcional de la imagen asociada al pago')
  imageUrl: string = ''
}

export class CustomerAddressRequest {
  @isString()
  @description('Nueva dirección por defecto del cliente')
  address: string = ''
}

export class PaymentScreenshotRequest {
  @isString()
  @description('URL de la imagen del comprobante de pago (screenshot)')
  imageUrl: string = ''

  @isString()
  @description(
    'Descripción del cliente sobre el pago: monto transferencia, fecha, referencia, número de transacción, etc.',
  )
  paymentDescription: string = ''
}

@mindsetModule({ language: 'spanish' })
export class SalesAssistantModule {
  constructor(
    private readonly chat: Chat,
    private readonly customerService: CustomerService,
    private readonly productService: ProductService,
    private readonly cartService: CartService,
    private readonly orderService: OrderService,
    private readonly paymentService: PaymentService,
    private readonly notificationService: NotificationService,
    private readonly metricsCollector: MetricsCollector,
  ) {}

  @description('Devuelve el contexto del cliente actual para continuar una conversación de ventas')
  async getCustomerContext() {
    const customer = await this.resolveCustomer()
    return customer.toContext()
  }

  @description('Lista el catálogo disponible para ayudar al cliente a elegir productos')
  async showCatalog(request: CatalogQueryRequest) {
    const products = await this.productService.listProducts(this.buildCatalogQuery(request))
    const visibleProducts = request.availableOnly
      ? products.filter((product) => product.isAvailable)
      : products
    return {
      customer: await this.resolveCustomerContext(),
      message: this.formatCatalog(visibleProducts),
      products: visibleProducts.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        basePrice: product.basePrice,
        isAvailable: product.isAvailable,
        imageUrl: product.imageUrl,
        categoryId: product.categoryId,
      })),
    }
  }

  @description('Agrega un producto al carrito actual usando cantidad y modificadores seleccionados')
  async addToCart(request: AddToCartRequest) {
    const customer = await this.resolveCustomer()
    const selectedModifiers = this.parseModifiers(request.selectedModifiersJson)
    const cart = await this.cartService.addToCart({
      customerId: customer.id,
      customerPhone: customer.phoneNumber,
      productId: request.productId.trim(),
      quantity: request.quantity,
      selectedModifiers,
      notes: request.notes.trim() || undefined,
    })

    return {
      customer: customer.toContext(),
      message: this.formatCart(cart),
      cart: this.serializeCart(cart),
    }
  }

  @description('Actualiza la cantidad de un producto ya agregado al carrito actual')
  async updateCartItem(request: UpdateCartItemRequest) {
    const customer = await this.resolveCustomer()
    const cart = await this.cartService.updateQuantity({
      customerId: customer.id,
      productId: request.productId.trim(),
      quantity: request.quantity,
    })

    return {
      customer: customer.toContext(),
      message: this.formatCart(cart),
      cart: this.serializeCart(cart),
    }
  }

  @description('Elimina un producto del carrito actual del cliente')
  async removeFromCart(request: RemoveFromCartRequest) {
    const customer = await this.resolveCustomer()
    const cart = await this.cartService.removeFromCart(customer.id, request.productId.trim())

    return {
      customer: customer.toContext(),
      message: this.formatCart(cart),
      cart: this.serializeCart(cart),
    }
  }

  @description('Vacía el carrito actual para reiniciar el flujo de compra')
  async clearCart() {
    const customer = await this.resolveCustomer()
    await this.cartService.clearCart(customer.id)
    return {
      customer: customer.toContext(),
      message: 'Carrito vaciado correctamente.',
    }
  }

  @description('Actualiza la dirección por defecto del cliente para futuros pedidos')
  async setDefaultAddress(request: CustomerAddressRequest) {
    const customer = await this.resolveCustomer()
    const updatedCustomer = await this.customerService.updateDefaultAddress(
      customer.id,
      request.address.trim(),
    )

    return {
      customer: updatedCustomer.toContext(),
      message: 'Dirección por defecto actualizada correctamente.',
    }
  }

  @description('Confirma el carrito actual y crea el pedido listo para pago')
  async confirmOrder(request: ConfirmOrderRequest) {
    const customer = await this.resolveCustomer()
    const serviceMode = this.normalizeServiceMode(request.serviceMode)
    const deliveryAddress = this.resolveDeliveryAddress(customer.defaultAddress, request)
    const deliveryFee = Money.fromPesos(request.deliveryFeePesos)
    const order = await this.cartService.confirmCart(
      customer.id,
      deliveryAddress,
      deliveryFee,
      request.notes.trim() || undefined,
      serviceMode,
    )

    await this.notificationService.notifyOrderConfirmed(order)
    await this.notificationService.notifyNewOrder(order)
    await this.metricsCollector.trackConversationClosed(customer.id, order)
    await this.metricsCollector.trackOrderCreated(customer.id, order)

    return {
      customer: customer.toContext(),
      message: formatOrderSummary(order),
      order: this.serializeOrder(order),
    }
  }

  @description('Genera o reutiliza el link de pago Bold para el pedido actual pendiente de pago')
  async createPaymentLink(request: PaymentLinkRequest) {
    let order = await this.findLatestAwaitingDepositOrder()
    let isDepositLink = false

    if (!order) {
      order = await this.findLatestPendingPaymentOrder()
    } else {
      isDepositLink = true
    }

    if (!order) {
      throw new ValidationError('No hay un pedido pendiente de pago para generar el link')
    }

    const callbackUrl = this.resolveCallbackUrl(request.callbackUrl)
    const amountOverride = isDepositLink ? (order.depositAmount ?? order.total / 2) : undefined

    const payment = await this.paymentService.createPaymentLink(order.id, {
      callbackUrl,
      payerEmail: request.payerEmail.trim() || undefined,
      imageUrl: request.imageUrl.trim() || undefined,
      amountOverride,
    })

    const messagePrefix = isDepositLink ? 'Anticipo (50%)' : 'Pago'

    return {
      orderId: order.id,
      payment: this.serializePayment(payment),
      message: payment.checkoutUrl
        ? `${messagePrefix} - Link de pago generado para el pedido ${order.id}. Total: ${Money.format(order.total)}`
        : `${messagePrefix} preparado para el pedido ${order.id}.`,
    }
  }

  @description('Devuelve el pedido más reciente del cliente con su estado actual')
  async getLatestOrderStatus() {
    const order = await this.findLatestOrder()
    if (!order) {
      return {
        message: 'El cliente aún no tiene pedidos creados.',
        order: null,
      }
    }

    return {
      message: formatOrderSummary(order),
      order: this.serializeOrder(order),
    }
  }

  @description(
    'Procesa el screenshot del pago enviado por el cliente cuando indica que es el comprobante de transferencia. ' +
      'Solo funciona cuando PAYMENT_PROVIDER=manual. Notifica al administrador para validación.',
  )
  async processPaymentScreenshot(request: PaymentScreenshotRequest) {
    if (!isManualPaymentEnabled()) {
      return {
        success: false,
        message:
          'El sistema de pagos está configurado para usar enlaces automáticos. Por favor usa el link de pago enviado.',
      }
    }

    const imageUrl = request.imageUrl?.trim()
    if (!imageUrl) {
      return {
        success: false,
        message: 'No se recibió la imagen del comprobante de pago.',
      }
    }

    const order = await this.findOrderWithPendingPayment()

    if (!order) {
      return {
        success: false,
        message:
          'No tienes un pedido activo esperando pago. Confirma primero un pedido para poder procesar el pago.',
      }
    }

    const payment = await this.paymentService.getPaymentByOrderId(order.id)
    if (!payment) {
      return {
        success: false,
        message: 'El pedido no tiene un pago asociado. Por favor contacta al administrador.',
      }
    }

    await this.paymentService.attachScreenshot(payment.id, imageUrl)

    const customerData = {
      amount: order.total,
      customerPhone: order.customerPhone,
      paymentDescription: request.paymentDescription?.trim(),
    }

    await this.notificationService.notifyPaymentScreenshotReceived(order, imageUrl, customerData)

    return {
      success: true,
      message:
        'Gracias! Hemos recibido tu comprobante de pago. Te notificaremos cuando sea validado por nuestro equipo. Por lo general takes few minutos.',
      orderId: order.id,
    }
  }

  private async resolveCustomer() {
    const senderId = this.getSenderId()
    return this.customerService.resolveOrCreateFromSender(senderId)
  }

  private async resolveCustomerContext() {
    const customer = await this.resolveCustomer()
    return customer.toContext()
  }

  private getSenderId(): string {
    const connection =
      this.chat.getConnectionByChannel('whatsapp') ??
      this.chat.getConnectionByChannel('cmd') ??
      this.chat.connections[0]

    if (!connection?.id) {
      throw new ValidationError('No se pudo resolver el contexto del chat actual')
    }

    return connection.id
  }

  private buildCatalogQuery(request: CatalogQueryRequest) {
    const search = request.search.trim()
    const categoryId = request.categoryId.trim()
    const availableOnly = request.availableOnly

    if (search) {
      return { search, availableOnly }
    }

    if (categoryId) {
      return { categoryId, availableOnly }
    }

    return { availableOnly }
  }

  private parseModifiers(raw: string): ModifierSelection[] {
    const trimmed = raw.trim()
    if (!trimmed || trimmed === '[]') {
      return []
    }

    let parsed: unknown
    try {
      parsed = JSON.parse(trimmed)
    } catch {
      throw new ValidationError('selectedModifiersJson debe ser un JSON válido')
    }

    if (!Array.isArray(parsed)) {
      throw new ValidationError('selectedModifiersJson debe ser un arreglo JSON')
    }

    return parsed.map((selection, index) => {
      if (!selection || typeof selection !== 'object') {
        throw new ValidationError(`selectedModifiersJson[${index}] debe ser un objeto`)
      }

      const groupId = (selection as { groupId?: unknown }).groupId
      const modifierId = (selection as { modifierId?: unknown }).modifierId

      if (typeof groupId !== 'string' || typeof modifierId !== 'string') {
        throw new ValidationError(
          `selectedModifiersJson[${index}] debe incluir groupId y modifierId como texto`,
        )
      }

      return {
        groupId: groupId.trim(),
        modifierId: modifierId.trim(),
      }
    })
  }

  private normalizeServiceMode(value: string): ServiceMode {
    const normalized = value.trim().toLowerCase()
    if (normalized === SERVICE_MODE.DELIVERY) {
      return SERVICE_MODE.DELIVERY
    }
    if (normalized === SERVICE_MODE.PICKUP) {
      return SERVICE_MODE.PICKUP
    }
    throw new ValidationError('serviceMode debe ser delivery o pickup')
  }

  private resolveDeliveryAddress(
    defaultAddress: string | undefined,
    request: ConfirmOrderRequest,
  ): string {
    const explicitAddress = request.deliveryAddress.trim()
    if (explicitAddress) {
      return explicitAddress
    }

    if (request.serviceMode.trim().toLowerCase() === SERVICE_MODE.PICKUP) {
      return ''
    }

    if (defaultAddress?.trim()) {
      return defaultAddress.trim()
    }

    throw new ValidationError('La dirección de entrega es obligatoria para pedidos a domicilio')
  }

  private resolveCallbackUrl(callbackUrl: string): string {
    const explicit = callbackUrl.trim()
    if (explicit) {
      return explicit
    }

    const envCallback =
      process.env.BOLD_CALLBACK_URL?.trim() || process.env.PUBLIC_BASE_URL?.trim() || ''

    if (!envCallback) {
      throw new ValidationError(
        'Falta configurar BOLD_CALLBACK_URL o enviar callbackUrl para crear el link de pago',
      )
    }

    return envCallback
  }

  private async findLatestOrder() {
    const customer = await this.resolveCustomer()
    const orders = await this.orderService.listOrders({ customerId: customer.id })
    return orders[0]
  }

  private async findLatestAwaitingDepositOrder() {
    const customer = await this.resolveCustomer()
    const orders = await this.orderService.listOrders({ customerId: customer.id })
    return orders.find((order) => order.status === ORDER_STATUS.AWAITING_DEPOSIT)
  }

  private async findLatestPendingPaymentOrder() {
    const customer = await this.resolveCustomer()
    const orders = await this.orderService.listOrders({ customerId: customer.id })
    return orders.find((order) => order.status === ORDER_STATUS.PENDING_PAYMENT)
  }

  private async findOrderWithPendingPayment() {
    const customer = await this.resolveCustomer()
    const orders = await this.orderService.listOrders({ customerId: customer.id })

    const pendingPaymentOrder = orders.find(
      (order) =>
        order.status === ORDER_STATUS.PENDING_PAYMENT ||
        order.status === ORDER_STATUS.AWAITING_DEPOSIT,
    )

    return pendingPaymentOrder ?? null
  }

  private async findOrderForFlavorSelection() {
    const customer = await this.resolveCustomer()
    const orders = await this.orderService.listOrders({ customerId: customer.id })
    const paidOrder = orders.find(
      (order) =>
        order.status === ORDER_STATUS.PAID ||
        order.status === ORDER_STATUS.PREPARING ||
        order.status === ORDER_STATUS.READY ||
        order.status === ORDER_STATUS.IN_TRANSIT,
    )
    return paidOrder ?? null
  }

  private serializeCart(cart: {
    customerId: string
    customerPhone: string
    total: number
    deliveryFee: number
    items: Array<{
      productId: string
      productName: string
      quantity: number
      unitPrice: number
      subtotal: number
      notes?: string
    }>
  }) {
    return {
      customerId: cart.customerId,
      customerPhone: cart.customerPhone,
      total: cart.total,
      deliveryFee: cart.deliveryFee,
      itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      items: cart.items,
    }
  }

  private serializeOrder(order: {
    id: string
    status: string
    customerId: string
    customerPhone: string
    total: number
    deliveryAddress: string
    deliveryFee: number
    serviceMode: ServiceMode
    paymentId?: string
  }) {
    return {
      id: order.id,
      status: order.status,
      customerId: order.customerId,
      customerPhone: order.customerPhone,
      total: order.total,
      deliveryAddress: order.deliveryAddress,
      deliveryFee: order.deliveryFee,
      serviceMode: order.serviceMode,
      paymentId: order.paymentId,
    }
  }

  private serializePayment(payment: {
    id: string
    orderId: string
    amount: number
    status: string
    checkoutUrl?: string
    providerPaymentId?: string
  }) {
    return {
      id: payment.id,
      orderId: payment.orderId,
      amount: payment.amount,
      status: payment.status,
      checkoutUrl: payment.checkoutUrl,
      providerPaymentId: payment.providerPaymentId,
    }
  }

  private formatCatalog(
    products: Array<{ id: string; name: string; basePrice: number; isAvailable: boolean }>,
  ) {
    if (products.length === 0) {
      return 'No hay productos disponibles para mostrar.'
    }

    return [
      'Catálogo disponible:',
      ...products.map((product) => {
        const status = product.isAvailable ? 'disponible' : 'no disponible'
        return `- ${product.id} | ${product.name} | ${Money.format(product.basePrice)} | ${status}`
      }),
    ].join('\n')
  }

  private formatCart(cart: {
    items: Array<{
      productName: string
      quantity: number
      unitPrice: number
      subtotal: number
      notes?: string
    }>
    deliveryFee: number
    total: number
  }) {
    if (cart.items.length === 0) {
      return 'El carrito está vacío.'
    }

    const lines = cart.items.map((item, index) => {
      const noteLine = item.notes ? ` | Nota: ${item.notes}` : ''
      return `${index + 1}. ${item.quantity} x ${item.productName} (${Money.format(item.subtotal)})${noteLine}`
    })

    return [
      'Carrito actualizado:',
      ...lines,
      `Envío: ${Money.format(cart.deliveryFee)}`,
      `Total: ${Money.format(cart.total)}`,
    ].join('\n')
  }
}
