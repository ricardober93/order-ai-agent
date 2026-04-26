import { singleton, type ChatBot, type IReceivedMessage } from '@wabot-dev/framework'
import { AdminCommandService } from '../../admin/index'
import { CustomerService } from '../../customers/index'
import { BusinessHoursGuard } from '../../scheduling/index'
import { BotControlGuard, BotDisabledError } from '../../bot-control/index'
import { BusinessHoursError } from '../../shared/errors'
import { ProductService } from '../../catalog/services/ProductService.ts'
import { Money } from '../../shared/types.ts'
import { PaymentService } from '../../payments/services/PaymentService.ts'
import { NotificationService } from '../../notifications/services/NotificationService.ts'
import { OrderService } from '../../orders/services/OrderService.ts'
import { CartService } from '../../orders/services/CartService.ts'
import { ORDER_STATUS } from '../../orders/types/OrderTypes.ts'

@singleton()
export class ChatEntrypoint {
  constructor(
    private readonly adminService: AdminCommandService,
    private readonly botControlGuard: BotControlGuard,
    private readonly customerService: CustomerService,
    private readonly businessHoursGuard: BusinessHoursGuard,
    private readonly productService: ProductService,
    private readonly paymentService: PaymentService,
    private readonly notificationService: NotificationService,
    private readonly orderService: OrderService,
    private readonly cartService: CartService,
  ) {}

  async handle(context: IReceivedMessage, bot: ChatBot): Promise<void> {
    console.log('[DEBUG ChatEntrypoint] handle() called with message:', context.message.text)
    const fallback = 'Te ayudo a ver productos, armar tu pedido y pagar por WhatsApp.'
    const text = (context.message.text || '').toLowerCase()

    // Get senderId
    let senderId = context.message.senderId
    if (!senderId && 'chatConnection' in context && context.chatConnection) {
      senderId = String((context.chatConnection as { id: string }).id)
    }

    // Check for product intent before LLM
    if (this.isProductIntent(text)) {
      await this.handleProductList(context)
      return
    }

    // Check if message contains images (potential payment screenshot)
    if (context.message.images && context.message.images.length > 0) {
      await this.handlePaymentScreenshot(context, senderId)
      return
    }

    // Check for payment intent before LLM
    if (this.isPaymentIntent(text)) {
      await this.handlePaymentIntent(context, senderId)
      return
    }

    // Check for order intent (quiero la torta de chocolate, etc)
    if (this.isOrderIntent(text)) {
      await this.handleAddToCart(context, senderId, text)
      return
    }

    // 1. Admin commands bypass everything
    const adminReply = await this.adminService.handle(text, senderId)
    if (adminReply !== null) {
      await context.reply({ text: adminReply })
      return
    }

    // 2. Bot-control guard (silence if disabled)
    try {
      await this.botControlGuard.assertEnabled()
    } catch (error) {
      if (error instanceof BotDisabledError) {
        return
      }
      throw error
    }

    // 3. Customer resolution
    await this.customerService.resolveOrCreateFromSender(senderId, context.message.senderName)

    // 4. Business-hours guard
    try {
      await this.businessHoursGuard.assertCanSell()
    } catch (error) {
      if (error instanceof BusinessHoursError) {
        await context.reply({ text: this.businessHoursGuard.formatClosedMessage(error) })
        return
      }
      throw error
    }

    // 5. LLM flow
    console.log('[DEBUG ChatEntrypoint] calling bot.sendMessage()')
    await bot.sendMessage(context.message, async (replyMessage) => {
      console.log('[DEBUG ChatEntrypoint] LLM reply:', JSON.stringify(replyMessage))
      await context.reply(replyMessage ?? { text: fallback })
    })
    console.log('[DEBUG ChatEntrypoint] bot.sendMessage() completed')
  }

  private isProductIntent(text: string): boolean {
    // Normalizar texto: quitar acentos para comparación
    const normalizedText = text.normalize('NFD').replace(/[̀-ͯ]/g, '')
    // Buscar coincidencias parciales de "producto" o "catalogo"
    const productPatterns = [
      /producto/,  // matching: productos, producto, productow, productox
      /catalogo/, // matching: catalogo, catálogo
      /menu/,      // matching: menú, menu
      /qué tienen/, /que tienen/,
      /qué hay/, /que hay/,
      /disponibles/,
      /ver opciones/,
    ]
    return productPatterns.some(pattern => pattern.test(normalizedText))
  }

  private isPaymentIntent(text: string): boolean {
    const normalizedText = text.normalize('NFD').replace(/[̀-ͯ]/g, '')
    const paymentPatterns = [
      /pagar/, /pagé/, /pagué/, /voy a pagar/,
      /transferir/, /transferí/, /transferencia/,
      /comprobante/, /recibo/,
      /confirmar/, /confirmo/,
      /pedido/, /órdenes/, /orden/,
      /quiero.*orden/, /sí quiero/, /si quiero/,
    ]
    return paymentPatterns.some(pattern => pattern.test(normalizedText))
  }

  private isOrderIntent(text: string): boolean {
    const normalizedText = text.normalize('NFD').replace(/[̀-ͯ]/g, '')
    const orderPatterns = [
      /quiero/, /dame/, /necesito/, /busco/, /para hoy/, /para mañana/,
      /quiero.*torta/, /una torta/, /la torta/, /torta/,
      /quiero.*producto/, /un producto/,
    ]
    return orderPatterns.some(pattern => pattern.test(normalizedText))
  }

  private async handleAddToCart(
    context: IReceivedMessage,
    senderId: string | undefined,
    text: string,
  ): Promise<void> {
    console.log('[DEBUG ChatEntrypoint] handleAddToCart() called with text:', text)

    // Get customer
    const customer = await this.customerService.resolveOrCreateFromSender(
      senderId,
      context.message.senderName,
    )

    // Search for products matching the text
    const products = await this.productService.listProducts({})
    const availableProducts = products.filter(p => p.isAvailable)

    // Try to find a matching product by name
    const normalizedText = text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    let matchingProduct = null

    for (const product of availableProducts) {
      const productNameLower = product.name.toLowerCase()
      // Check if product name keywords are in the message
      const keywords = productNameLower.split(' ').filter(w => w.length > 3)
      const matchCount = keywords.filter(kw => normalizedText.includes(kw)).length
      if (matchCount > 0) {
        matchingProduct = product
        console.log('[DEBUG ChatEntrypoint] Matched product:', product.name, 'matchCount:', matchCount)
        break
      }
    }

    if (!matchingProduct) {
      // No matching product found, show catalog
      await this.handleProductList(context)
      return
    }

    // Add to cart
    try {
      const cart = await this.cartService.addToCart({
        customerId: customer.id,
        customerPhone: customer.phoneNumber,
        productId: matchingProduct.id,
        quantity: 1,
        selectedModifiers: [],
      })

      const lines: string[] = []
      lines.push(`✅ Agregado al carrito:`)
      lines.push(`${matchingProduct.name} - ${Money.format(matchingProduct.basePrice)}`)
      lines.push('')
      lines.push(`📦 Tu carrito:`)
      lines.push(`${cart.items.length} producto(s) - Total: ${Money.format(cart.total)}`)
      lines.push('')
      lines.push('¿Quieres algo más o confirmamos el pedido?')

      await context.reply({ text: lines.join('\n') })
    } catch (error) {
      console.error('[DEBUG ChatEntrypoint] Error adding to cart:', error)
      await context.reply({
        text: 'No pude agregar el producto al carrito. ¿Quieres ver el catálogo?',
      })
    }
  }

  private async handlePaymentIntent(
    context: IReceivedMessage,
    senderId: string | undefined,
  ): Promise<void> {
    console.log('[DEBUG ChatEntrypoint] handlePaymentIntent() called')

    // Get customer's cart/orders
    const customer = await this.customerService.resolveOrCreateFromSender(senderId, context.message.senderName)
    const orders = await this.orderService.listOrders({ customerId: customer.id })

    // Find pending order
    const pendingOrder = orders.find(
      (order) =>
        order.status === ORDER_STATUS.PENDING_PAYMENT ||
        order.status === ORDER_STATUS.AWAITING_DEPOSIT,
    )

    // Get payment info from environment
    const paymentInfo =
      process.env.PAYMENT_BANK_NAME && process.env.PAYMENT_ACCOUNT_NUMBER
        ? {
            bankName: process.env.PAYMENT_BANK_NAME,
            accountNumber: process.env.PAYMENT_ACCOUNT_NUMBER,
            accountType: process.env.PAYMENT_ACCOUNT_TYPE || 'móvil',
            accountHolder: process.env.PAYMENT_ACCOUNT_HOLDER || '',
          }
        : null

    const lines: string[] = []

    if (pendingOrder) {
      lines.push(`📋 Pedido #${pendingOrder.id}`)
      lines.push(`💰 Total a pagar: ${Money.format(pendingOrder.total)}`)
      lines.push('')
    }

    if (paymentInfo) {
      lines.push('📱 **Datos para tu transferencia:**')
      lines.push(`Banco: ${paymentInfo.bankName}`)
      lines.push(`Tipo: ${paymentInfo.accountType}`)
      lines.push(`Número: ${paymentInfo.accountNumber}`)
      lines.push(`Titular: ${paymentInfo.accountHolder}`)
      lines.push('')
      lines.push('Por favor realiza la transferencia y envía el comprobante de pago aquí.')
    } else {
      lines.push('Para confirmar tu pedido, primero agrega productos al carrito.')
      lines.push('¿Te gustaría ver el catálogo?')
    }

    await context.reply({ text: lines.join('\n') })
  }

  private async handleProductList(context: IReceivedMessage): Promise<void> {
    console.log('[DEBUG ChatEntrypoint] handleProductList() called')
    const products = await this.productService.listProducts({})
    console.log('[DEBUG ChatEntrypoint] products from DB:', products.length)

    const availableProducts = products.filter(p => p.isAvailable)

    if (availableProducts.length === 0) {
      await context.reply({
        text: 'No hay productos disponibles en este momento.'
      })
      return
    }

    const lines = ['Catálogo disponible:']
    for (const product of availableProducts) {
      lines.push(`- ${product.name} | ${Money.format(product.basePrice)}`)
    }
    lines.push('')
    lines.push('¿Te interesa algo? Puedo agregarlo al carrito.')

    await context.reply({ text: lines.join('\n') })
  }

  private async handlePaymentScreenshot(
    context: IReceivedMessage,
    senderId: string | undefined,
  ): Promise<void> {
    console.log('[DEBUG ChatEntrypoint] handlePaymentScreenshot() called')

    const images = context.message.images
    if (!images || images.length === 0) {
      await context.reply({ text: 'No se recibió ninguna imagen.' })
      return
    }

    const image = images[0]
    const imageUrl = image.publicUrl || image.base64Url

    if (!imageUrl) {
      await context.reply({ text: 'No se pudo procesar la imagen.' })
      return
    }

    // Find customer's pending payment order
    const customer = await this.customerService.resolveOrCreateFromSender(senderId, context.message.senderName)
    const orders = await this.orderService.listOrders({ customerId: customer.id })

    const pendingOrder = orders.find(
      (order) =>
        order.status === ORDER_STATUS.PENDING_PAYMENT ||
        order.status === ORDER_STATUS.AWAITING_DEPOSIT,
    )

    if (!pendingOrder) {
      await context.reply({
        text: 'No tienes un pedido pendiente de pago. Por favor confirma primero tu pedido.',
      })
      return
    }

    const payment = await this.paymentService.getPaymentByOrderId(pendingOrder.id)
    if (!payment) {
      await context.reply({
        text: 'Tu pedido no tiene un pago asociado. Contacta al administrador.',
      })
      return
    }

    // Attach screenshot to payment
    await this.paymentService.attachScreenshot(payment.id, imageUrl)

    // Notify admin
    const customerData = {
      amount: pendingOrder.total,
      customerPhone: pendingOrder.customerPhone,
    }
    await this.notificationService.notifyPaymentScreenshotReceived(
      pendingOrder,
      imageUrl,
      customerData,
    )

    await context.reply({
      text: 'Recibimos tu comprobante de pago. Te notificaremos cuando sea validado.',
    })
  }
}