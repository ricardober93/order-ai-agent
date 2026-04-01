import test from 'node:test'
import assert from 'node:assert/strict'
import { MyMindset } from './MyMindset.ts'

test('MyMindset: workflow covers the complete sales flow', async () => {
  const mindset = new MyMindset()
  const workflow = await mindset.workflow()

  assert.ok(workflow.includes('detecta la intención principal'))
  assert.ok(workflow.includes('Clasifica la intención'))
  assert.ok(workflow.includes('Valida disponibilidad, precio y reglas de modificadores'))
  assert.ok(workflow.includes('solicita y confirma la dirección'))
  assert.ok(workflow.includes('generar el link Bold'))
  assert.ok(workflow.includes('Cuando el webhook confirme el pago'))
  assert.ok(workflow.includes('Si el negocio está cerrado'))
})
