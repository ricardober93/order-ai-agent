// Customer Entity - Wabot Pattern
// Extends Entity<ICustomerData> with business logic

import { Entity } from '@wabot-dev/framework'
import type { IEntityData } from '@wabot-dev/framework'

export interface ICustomerData extends IEntityData {
  _type?: 'customer'
  phoneNumber: string
  name?: string
  defaultAddress?: string
}

export class Customer extends Entity<ICustomerData> {
  get phoneNumber(): string {
    return this.data.phoneNumber
  }

  get name(): string | undefined {
    return this.data.name
  }

  get defaultAddress(): string | undefined {
    return this.data.defaultAddress
  }

  // Business logic methods
  changeName(name: string): void {
    this.data.name = name
  }

  updateDefaultAddress(address: string): void {
    this.data.defaultAddress = address
  }

  clearDefaultAddress(): void {
    delete this.data.defaultAddress
  }

  toContext(): {
    id: string
    phoneNumber: string
    name?: string
    defaultAddress?: string
  } {
    return {
      id: this.id,
      phoneNumber: this.phoneNumber,
      name: this.name,
      defaultAddress: this.defaultAddress,
    }
  }
}
