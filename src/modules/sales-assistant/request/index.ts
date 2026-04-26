import { description, isBoolean, isNumber, isString } from '@wabot-dev/framework'
import { SERVICE_MODE } from './../../orders/types/OrderTypes'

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
