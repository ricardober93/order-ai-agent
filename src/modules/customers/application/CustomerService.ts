import { singleton } from '@wabot-dev/framework'
import { Customer } from '../domain/Customer.ts'
import { CustomerRepository } from '../infrastructure/CustomerRepository.ts'
import { NotFoundError, ValidationError } from '../../shared/errors.ts'
import { PhoneNumber } from '../../shared/types.ts'

export interface CustomerContext {
  id: string
  phoneNumber: string
  name?: string
  defaultAddress?: string
}

@singleton()
export class CustomerService {
  constructor(private readonly customerRepo: CustomerRepository) {}

  normalizeSenderId(senderId?: string): string {
    const raw = senderId?.trim() ?? ''
    if (!raw) {
      throw new ValidationError('Customer sender id is required')
    }

    const cleaned = raw.split('@')[0].replace(/\s/g, '')
    if (!cleaned) {
      throw new ValidationError('Customer sender id is required')
    }

    try {
      return PhoneNumber.fromWhatsAppFormat(cleaned)
    } catch {
      throw new ValidationError(`Invalid WhatsApp sender id: ${senderId}`)
    }
  }

  async resolveOrCreateFromSender(senderId?: string, name?: string): Promise<Customer> {
    const phoneNumber = this.normalizeSenderId(senderId)
    const customer = await this.customerRepo.findOrCreate(phoneNumber, name?.trim() || undefined)

    if (!customer.name && name?.trim()) {
      customer.changeName(name.trim())
      await this.customerRepo.update(customer)
    }

    return customer
  }

  async getContextBySender(senderId?: string, name?: string): Promise<CustomerContext> {
    const customer = await this.resolveOrCreateFromSender(senderId, name)
    return customer.toContext()
  }

  async getCustomer(customerId: string): Promise<Customer> {
    const customer = await this.customerRepo.findById(customerId)
    if (!customer) {
      throw new NotFoundError('Customer', customerId)
    }
    return customer
  }

  async updateName(customerId: string, name: string): Promise<Customer> {
    const trimmed = name.trim()
    if (!trimmed) {
      throw new ValidationError('Customer name is required')
    }

    const customer = await this.getCustomer(customerId)
    customer.changeName(trimmed)
    await this.customerRepo.update(customer)
    return customer
  }

  async updateDefaultAddress(customerId: string, address: string): Promise<Customer> {
    const trimmed = address.trim()
    if (!trimmed) {
      throw new ValidationError('Customer default address is required')
    }

    const customer = await this.getCustomer(customerId)
    customer.updateDefaultAddress(trimmed)
    await this.customerRepo.update(customer)
    return customer
  }

  async clearDefaultAddress(customerId: string): Promise<Customer> {
    const customer = await this.getCustomer(customerId)
    customer.clearDefaultAddress()
    await this.customerRepo.update(customer)
    return customer
  }
}
