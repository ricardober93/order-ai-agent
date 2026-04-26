// Cart Service - Application Layer
// Manages shopping cart before order confirmation
// Cart is transient (stored in memory/context) until confirmed

import { singleton } from '@wabot-dev/framework'
import { Order } from '../entities/Order.ts'
import { ORDER_STATUS, SERVICE_MODE, type ICart, type ICartItem, type ServiceMode } from '../types/OrderTypes.ts'
import type { Product } from '../../catalog/entities/Product.ts'
import type { Customer } from '../../customers/entities/Customer.ts'
import type { Money } from '../../shared/types.ts'
import { NotFoundError, ValidationError, CartError } from '../../shared/errors.ts'

// In-memory cart storage (could be replaced with Redis for multi-instance)
const cartStore = new Map<string, ICart>()

export interface AddToCartRequest {
  customerId: string
  customerPhone: string
  productId: string
  quantity: number
  selectedModifiers: Array<{ groupId: string; modifierId: string }>
  notes?: string
}

export interface UpdateCartItemRequest {
  customerId: string
  productId: string
  quantity: number
}

export interface OrderRepositoryPort {
  create(order: Order): Promise<void>
}

export interface ProductRepositoryPort {
  findById(id: string): Promise<Product | undefined>
}

export interface CustomerRepositoryPort {
  findById(id: string): Promise<Customer | undefined>
}

@singleton()
export class CartService {
  constructor(
    private orderRepo: OrderRepositoryPort,
    private productRepo: ProductRepositoryPort,
    private customerRepo: CustomerRepositoryPort,
  ) {}

  // Get or create cart
  async getOrCreateCart(customerId: string, customerPhone: string): Promise<ICart> {
    const existingCart = cartStore.get(customerId)
    if (existingCart) {
      return existingCart
    }

    // Verify customer exists
    const customer = await this.customerRepo.findById(customerId)
    if (!customer) {
      throw new NotFoundError('Customer', customerId)
    }

    const newCart: ICart = {
      customerId,
      customerPhone,
      serviceMode: SERVICE_MODE.DELIVERY,
      items: [],
      total: 0,
      deliveryFee: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    }

    cartStore.set(customerId, newCart)
    return newCart
  }

  // Add item to cart
  async addToCart(request: AddToCartRequest): Promise<ICart> {
    const { customerId, customerPhone, productId, quantity, selectedModifiers, notes } = request

    if (quantity < 1) {
      throw new ValidationError('Quantity must be at least 1')
    }

    // Get product
    const product = await this.productRepo.findById(productId)
    if (!product) {
      throw new NotFoundError('Product', productId)
    }

    if (!product.isAvailable) {
      throw new ValidationError(`Product "${product.name}" is currently unavailable`)
    }

    // Validate modifiers
    const validation = product.validateModifiers(selectedModifiers)
    if (!validation.valid) {
      throw new ValidationError(validation.errors.join(', '))
    }

    // Get or create cart
    const cart = await this.getOrCreateCart(customerId, customerPhone)

    // Calculate price
    const unitPrice = product.calculatePrice(selectedModifiers)
    const subtotal = unitPrice * quantity

    // Build modifier info
    const modifierInfo = selectedModifiers.map((sel) => {
      const found = product.findModifier(sel.modifierId)
      return {
        groupId: sel.groupId,
        modifierId: sel.modifierId,
        modifierName: found?.modifier.name || 'Unknown',
        priceAdjustment: found?.modifier.priceAdjustment || 0,
      }
    })

    // Check if item already exists (same product + modifiers)
    const existingItemIndex = cart.items.findIndex((item) => {
      const sameProduct = item.productId === productId
      const sameModifiers =
        JSON.stringify(item.selectedModifiers.map((m) => m.modifierId).sort()) ===
        JSON.stringify(selectedModifiers.map((m) => m.modifierId).sort())
      return sameProduct && sameModifiers
    })

    if (existingItemIndex >= 0) {
      // Update quantity
      cart.items[existingItemIndex].quantity += quantity
      cart.items[existingItemIndex].subtotal =
        cart.items[existingItemIndex].unitPrice * cart.items[existingItemIndex].quantity
    } else {
      // Add new item
      const cartItem: ICartItem = {
        productId,
        productName: product.name,
        productSnapshot: product.createSnapshot(),
        quantity,
        selectedModifiers: modifierInfo,
        notes,
        unitPrice,
        subtotal,
      }
      cart.items.push(cartItem)
    }

    // Update cart
    cart.updatedAt = new Date()
    this.recalculateCart(cart)
    cartStore.set(customerId, cart)

    return cart
  }

  // Update item quantity
  async updateQuantity(request: UpdateCartItemRequest): Promise<ICart> {
    const { customerId, productId, quantity } = request

    const cart = cartStore.get(customerId)
    if (!cart) {
      throw new NotFoundError('Cart', customerId)
    }

    const itemIndex = cart.items.findIndex((item) => item.productId === productId)
    if (itemIndex === -1) {
      throw new NotFoundError('Cart item', productId)
    }

    if (quantity < 1) {
      // Remove item
      cart.items.splice(itemIndex, 1)
    } else {
      cart.items[itemIndex].quantity = quantity
      cart.items[itemIndex].subtotal = cart.items[itemIndex].unitPrice * quantity
    }

    cart.updatedAt = new Date()
    this.recalculateCart(cart)
    cartStore.set(customerId, cart)

    return cart
  }

  // Remove item from cart
  async removeFromCart(customerId: string, productId: string): Promise<ICart> {
    const cart = cartStore.get(customerId)
    if (!cart) {
      throw new NotFoundError('Cart', customerId)
    }

    cart.items = cart.items.filter((item) => item.productId !== productId)
    cart.updatedAt = new Date()
    this.recalculateCart(cart)
    cartStore.set(customerId, cart)

    return cart
  }

  // Clear cart
  async clearCart(customerId: string): Promise<void> {
    cartStore.delete(customerId)
  }

  // Get cart
  async getCart(customerId: string): Promise<ICart | undefined> {
    return cartStore.get(customerId)
  }

  // Confirm cart and create order
  async confirmCart(
    customerId: string,
    deliveryAddress: string,
    deliveryFee: Money,
    notes?: string,
    serviceMode: ServiceMode = SERVICE_MODE.DELIVERY,
  ): Promise<Order> {
    const cart = cartStore.get(customerId)
    if (!cart) {
      throw new CartError('No active cart found')
    }

    if (cart.items.length === 0) {
      throw new ValidationError('Cannot confirm empty cart')
    }

    if (serviceMode === SERVICE_MODE.DELIVERY && !deliveryAddress.trim()) {
      throw new ValidationError('Delivery address is required')
    }

    const effectiveDeliveryFee = serviceMode === SERVICE_MODE.PICKUP ? 0 : deliveryFee
    const effectiveAddress = deliveryAddress.trim()

    // Build order data
    const orderData = {
      _type: 'order' as const,
      customerId: cart.customerId,
      customerPhone: cart.customerPhone,
      status: ORDER_STATUS.CART,
      items: cart.items.map((item) => ({
        orderId: '', // Will be set after order creation
        productSnapshot: item.productSnapshot,
        quantity: item.quantity,
        selectedModifiers: item.selectedModifiers.map((m) => ({
          groupName: '', // Group name will be populated
          modifierId: m.modifierId,
          modifierName: m.modifierName,
          priceAdjustment: m.priceAdjustment,
        })),
        notes: item.notes,
        unitPrice: item.unitPrice,
        subtotal: item.subtotal,
      })),
      total: cart.total + effectiveDeliveryFee,
      serviceMode,
      deliveryAddress: effectiveAddress,
      deliveryFee: effectiveDeliveryFee,
      notes,
    }

    const order = new Order(orderData)
    order.confirmOrder(effectiveAddress, effectiveDeliveryFee, serviceMode)

    await this.orderRepo.create(order)

    // Clear cart after successful order creation
    cartStore.delete(customerId)

    return order
  }

  // Update delivery fee (for dynamic pricing)
  async updateDeliveryFee(customerId: string, deliveryFee: Money): Promise<ICart> {
    const cart = cartStore.get(customerId)
    if (!cart) {
      throw new NotFoundError('Cart', customerId)
    }

    cart.deliveryFee = deliveryFee
    cart.updatedAt = new Date()
    this.recalculateCart(cart)
    cartStore.set(customerId, cart)

    return cart
  }

  // Helper methods

  private recalculateCart(cart: ICart): void {
    const itemsTotal = cart.items.reduce((sum, item) => sum + item.subtotal, 0)
    cart.total = itemsTotal + cart.deliveryFee
  }

  // Get cart summary for display
  getCartSummary(cart: ICart): {
    itemCount: number
    itemsTotal: Money
    deliveryFee: Money
    total: Money
  } {
    return {
      itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0),
      itemsTotal: cart.total - cart.deliveryFee,
      deliveryFee: cart.deliveryFee,
      total: cart.total,
    }
  }
}
