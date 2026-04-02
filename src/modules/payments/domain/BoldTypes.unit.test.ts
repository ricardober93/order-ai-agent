import test from 'node:test'
import assert from 'node:assert/strict'
import { BOLD_AMOUNT_TYPE, BOLD_PAYMENT_METHOD } from './BoldTypes.ts'

test('Bold types expose the expected payment enums', () => {
  assert.equal(BOLD_AMOUNT_TYPE.OPEN, 'OPEN')
  assert.equal(BOLD_AMOUNT_TYPE.CLOSE, 'CLOSE')
  assert.equal(BOLD_PAYMENT_METHOD.CREDIT_CARD, 'CREDIT_CARD')
  assert.equal(BOLD_PAYMENT_METHOD.PSE, 'PSE')
  assert.equal(BOLD_PAYMENT_METHOD.BOTON_BANCOLOMBIA, 'BOTON_BANCOLOMBIA')
  assert.equal(BOLD_PAYMENT_METHOD.NEQUI, 'NEQUI')
  assert.equal(BOLD_PAYMENT_METHOD.PAY_BY_LINK, 'PAY_BY_LINK')
})
