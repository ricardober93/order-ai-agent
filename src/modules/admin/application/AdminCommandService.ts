import { singleton } from '@wabot-dev/framework'
import { Money } from '../../shared/types.ts'
import { isDomainError, NotFoundError, ValidationError } from '../../shared/errors.ts'
import { ORDER_STATUS } from '../../orders/domain/OrderTypes.ts'
import type { ProductService } from '../../catalog/application/ProductService.ts'
import type { OrderService } from '../../orders/application/OrderService.ts'
import { AdminAuthorization } from './AdminAuthorization.ts'
import { AdminConfig } from './AdminConfig.ts'
import { parseAdminCommand } from './AdminCommandParser.ts'
import {
  buildAdminHelpMessage,
  buildMissingAdminsMessage,
  buildOrderCurrentStatusMessage,
  buildOrderDetailMessage,
  buildOrderStatusUpdatedMessage,
  buildOrdersMessage,
  buildProductUpdatedMessage,
  buildProductsMessage,
  buildUnauthorizedMessage,
  buildUnknownCommandMessage,
} from './AdminMessageFormatter.ts'

type AdminOrderStatus =
  | typeof ORDER_STATUS.PREPARING
  | typeof ORDER_STATUS.READY
  | typeof ORDER_STATUS.IN_TRANSIT
  | typeof ORDER_STATUS.DELIVERED
  | typeof ORDER_STATUS.CANCELLED

@singleton()
export class AdminCommandService {
  constructor(
    private readonly authorization: AdminAuthorization,
    private readonly config: AdminConfig,
    private readonly productService: ProductService,
    private readonly orderService: OrderService,
  ) {}

  canHandle(text?: string): boolean {
    return Boolean(parseAdminCommand(text, this.config.prefix))
  }

  async handle(text: string | undefined, senderId?: string): Promise<string | null> {
    const command = parseAdminCommand(text, this.config.prefix)
    if (!command) {
      return null
    }

    try {
      if (!this.authorization.hasAdminsConfigured()) {
        return buildMissingAdminsMessage()
      }

      if (!this.authorization.isAdmin(senderId)) {
        return buildUnauthorizedMessage()
      }

      switch (command.command) {
        case 'help':
        case '?':
          return buildAdminHelpMessage()
        case 'products':
        case 'list-products':
          return buildProductsMessage(await this.productService.listProducts({ availableOnly: false }))
        case 'update-price':
          return await this.updatePrice(command.args)
        case 'disable-product':
          return await this.toggleProduct(command.args, false)
        case 'enable-product':
          return await this.toggleProduct(command.args, true)
        case 'orders':
          return await this.listOrders(command.args)
        case 'order':
          return await this.orderCommand(command.args)
        default:
          return buildUnknownCommandMessage()
      }
    } catch (error) {
      if (isDomainError(error) || error instanceof ValidationError || error instanceof NotFoundError) {
        return error.message
      }
      throw error
    }
  }

  private async updatePrice(args: string[]): Promise<string> {
    const productId = args[0]
    const priceArg = args.find((arg) => arg.startsWith('--price='))
    const priceValue = priceArg?.split('=').slice(1).join('=')

    if (!productId || !priceValue) {
      throw new ValidationError('Usage: @admin update-price <productId> --price=<pesos>')
    }

    const pesos = Number.parseInt(priceValue, 10)
    if (!Number.isFinite(pesos) || pesos < 0) {
      throw new ValidationError('Price must be a positive integer in pesos')
    }

    const product = await this.productService.updateProduct(productId, {
      basePrice: Money.fromPesos(pesos),
    })

    return buildProductUpdatedMessage(product)
  }

  private async toggleProduct(args: string[], enabled: boolean): Promise<string> {
    const productId = args[0]
    if (!productId) {
      throw new ValidationError(`Usage: @admin ${enabled ? 'enable' : 'disable'}-product <productId>`)
    }

    const product = enabled
      ? await this.productService.activateProduct(productId)
      : await this.productService.deactivateProduct(productId)

    return buildProductUpdatedMessage(product)
  }

  private async listOrders(args: string[]): Promise<string> {
    const today = args.includes('--today')
    const orders = await this.orderService.listOrders({ today })
    return buildOrdersMessage(orders)
  }

  private async orderCommand(args: string[]): Promise<string> {
    const orderId = args[0]
    if (!orderId) {
      throw new ValidationError('Usage: @admin order <orderId> [status [<new-status>]]')
    }

    const action = args[1]?.toLowerCase()
    if (!action || action === 'detail') {
      const order = await this.orderService.getOrder(orderId)
      return buildOrderDetailMessage(order)
    }

    if (action === 'status' && args.length === 2) {
      const order = await this.orderService.getOrder(orderId)
      return buildOrderCurrentStatusMessage(order)
    }

    if (action === 'status') {
      const newStatus = args[2] as AdminOrderStatus | undefined
      if (!newStatus || !isAllowedOrderStatus(newStatus)) {
        throw new ValidationError(
          'Usage: @admin order <orderId> status <preparing|ready|in_transit|delivered|cancelled>',
        )
      }

      const order = await this.orderService.updateOrderStatus({
        orderId,
        newStatus,
      })
      return buildOrderStatusUpdatedMessage(order)
    }

    const order = await this.orderService.getOrder(orderId)
    return buildOrderDetailMessage(order)
  }
}

function isAllowedOrderStatus(status: string): status is AdminOrderStatus {
  return [
    ORDER_STATUS.PREPARING,
    ORDER_STATUS.READY,
    ORDER_STATUS.IN_TRANSIT,
    ORDER_STATUS.DELIVERED,
    ORDER_STATUS.CANCELLED,
  ].includes(status as AdminOrderStatus)
}
