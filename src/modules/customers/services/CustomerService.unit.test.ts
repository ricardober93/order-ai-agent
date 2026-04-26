import test from 'node:test'
import assert from 'node:assert/strict'
import { CustomerService } from './CustomerService.ts'
import { Customer } from '../entities/Customer.ts'
import { NotFoundError, ValidationError } from '../../shared/errors.ts'

function buildRepo(existing?: Customer) {
  const store = existing ? [existing] : []

  return {
    findById: async (id: string) => store.find((customer) => customer.id === id),
    findByPhone: async (phone: string) => store.find((customer) => customer.phoneNumber === phone),
    findOrCreate: async (phone: string, name?: string) => {
      const found = store.find((customer) => customer.phoneNumber === phone)
      if (found) {
        return found
      }

      const customer = new Customer({
        _type: 'customer',
        id: `cust-${store.length + 1}`,
        createdAt: Date.now(),
        phoneNumber: phone,
        name,
      })
      store.push(customer)
      return customer
    },
    create: async (customer: Customer) => {
      store.push(customer)
    },
    update: async (customer: Customer) => {
      const index = store.findIndex((item) => item.id === customer.id)
      if (index >= 0) {
        store[index] = customer
      }
    },
  }
}

test('CustomerService: normalizes WhatsApp sender ids and resolves or creates customers', async () => {
  const service = new CustomerService(buildRepo() as never)

  assert.equal(service.normalizeSenderId(' 573001234567@c.us '), '+573001234567')

  const customer = await service.resolveOrCreateFromSender('573001234567@c.us', 'Ana')
  assert.equal(customer.phoneNumber, '+573001234567')
  assert.equal(customer.name, 'Ana')
})

test('CustomerService: updates and clears profile details', async () => {
  const customer = new Customer({
    _type: 'customer',
    id: 'cust-1',
    createdAt: Date.now(),
    phoneNumber: '+573001234567',
    name: 'Old',
    defaultAddress: 'Calle 1',
  })
  const service = new CustomerService(buildRepo(customer) as never)

  const renamed = await service.updateName(customer.id, 'Nuevo Nombre')
  assert.equal(renamed.name, 'Nuevo Nombre')

  const addressed = await service.updateDefaultAddress(customer.id, 'Cra 10 # 20-30')
  assert.equal(addressed.defaultAddress, 'Cra 10 # 20-30')

  const cleared = await service.clearDefaultAddress(customer.id)
  assert.equal(cleared.defaultAddress, undefined)
})

test('CustomerService: rejects invalid sender ids and missing customers', async () => {
  const service = new CustomerService(buildRepo() as never)

  assert.throws(() => service.normalizeSenderId('invalid'), ValidationError)
  await assert.rejects(() => service.getCustomer('missing'), NotFoundError)
})
