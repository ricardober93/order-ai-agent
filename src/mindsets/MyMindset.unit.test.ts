import test from 'node:test'
import assert from 'node:assert/strict'
import { MyMindset } from './MyMindset.ts'
import { DefaultBusinessConfig } from './DefaultBusinessConfig.ts'
import { TortaBusinessConfig } from './TortaBusinessConfig.ts'

test('MyMindset: using DefaultBusinessConfig, context contains business description', async () => {
  const mindset = new MyMindset()
  const context = await mindset.context()

  assert.ok(context.includes('productos físicos'))
})

test('MyMindset: using DefaultBusinessConfig, identity includes personality and emotions', async () => {
  const mindset = new MyMindset()
  const identity = await mindset.identity()

  assert.strictEqual(identity.name, 'BuenMozo')
  assert.strictEqual(identity.language, 'Español')
  assert.ok(typeof identity.personality === 'string')
  assert.ok(identity.personality.length > 0)
  assert.ok(typeof identity.emotions === 'string')
  assert.ok(identity.emotions.length > 0)
})

test('MyMindset: using DefaultBusinessConfig, workflow renders phases', async () => {
  const mindset = new MyMindset()
  const workflow = await mindset.workflow()

  assert.ok(workflow.includes('descubrir'))
  assert.ok(workflow.includes('cotizar'))
  assert.ok(workflow.includes('cerrar'))
  assert.ok(workflow.includes('personalizar'))
  assert.ok(workflow.includes('seguir'))
})

test('MyMindset: skills returns config skills', async () => {
  const mindset = new MyMindset()
  const skills = await mindset.skills()

  assert.ok(skills.includes('Mostrar catálogo'))
  assert.ok(skills.includes('tomar pedidos'))
})

test('MyMindset: limits returns config limits', async () => {
  const mindset = new MyMindset()
  const limits = await mindset.limits()

  assert.ok(limits.includes('No inventes'))
  assert.ok(limits.includes('webhook'))
})

test('MyMindset: reproduces original hardcoded behavior', async () => {
  const mindset = new MyMindset()
  const context = await mindset.context()
  const skills = await mindset.skills()
  const limits = await mindset.limits()

  assert.ok(context.includes('productos físicos'))
  assert.ok(context.includes('módulos invocables'))
  assert.ok(skills.includes('Mostrar catálogo'))
  assert.ok(skills.includes('tomar pedidos'))
  assert.ok(limits.includes('No inventes precios'))
  assert.ok(limits.includes('webhook'))
})
