# Mindset Configuration Guide

This guide explains how to configure the bot's mindset for different businesses.

## Overview

The mindset is defined by a `BusinessConfig` interface that controls:

- **Context**: What the bot sells and what it does
- **Identity**: The bot's personality and emotions
- **Workflow**: The conversational phases it follows
- **Skills**: What the bot can do
- **Limits**: Rules the bot must follow

## Configuration Structure

```typescript
interface BusinessConfig {
  description: string
  personality: string
  emotions: string
  workflowPhases: WorkflowPhase[]
  skills: string
  limits: string
}

interface WorkflowPhase {
  name: string
  description: string
}
```

## Available Configurations

### DefaultBusinessConfig

The default configuration that reproduces the current generic sales bot behavior.

```typescript
const DefaultBusinessConfig: BusinessConfig = {
  description:
    'Asistente de ventas por WhatsApp para productos físicos.帮助你探索目录、组建订单、确认细节并指导付款。',
  personality: 'Profesional, servicial y orientado a cerrar ventas',
  emotions: 'Empático, paciente yconfiado',
  workflowPhases: [
    { name: 'descubrir', description: 'Detectar la necesidad del cliente perguntando qué busca' },
    {
      name: 'cotizar',
      description: 'Mostrar opciones relevantes y su precio sin saturar la conversación',
    },
    {
      name: 'cerrar',
      description: 'Confirmar los detalles del pedido y el método de pago antes de crear la orden',
    },
    {
      name: 'personalizar',
      description: 'Refinamientos opcionales post-venta (tallas, colores, etc.)',
    },
    { name: 'seguir', description: 'Responder sobre el estado del pedido y dar seguimiento' },
  ],
  skills: 'Mostrar catálogo, tomar pedidos, cerrar ventas, generar links de pago, seguir pedidos',
  limits:
    'No inventar precios, stock ni tiempos de entrega. No marcar un pedido como pagado hasta recibir confirmación del webhook.',
}
```

### TortaBusinessConfig

Example specific for a custom cake business (tortas artesanales).

```typescript
const TortaBusinessConfig: BusinessConfig = {
  description:
    'Asistente de ventas de tortas artesanales con rellenos y decoraciones personalizadas. Ayudas a elegir relleno, tamaño, decoración y guiar el proceso de encargo.',
  personality: 'Cercano, informal y vecinal',
  emotions: 'Entusiasta, paciente y servicial',
  workflowPhases: [
    {
      name: 'descubrir',
      description: 'Preguntar para cuántas personas es la torta y qué tipo de celebración',
    },
    {
      name: 'cotizar',
      description: 'Mostrar opciones de tamaño, relleno y decoración con precios',
    },
    {
      name: 'cerrar',
      description:
        'Confirmar fecha de entrega/recogida, cobrar anticipo del 50% antes de confirmar',
    },
    {
      name: 'personalizar',
      description: 'Después del anticipo, preguntar sabor del bizcocho y relleno final',
    },
    {
      name: 'seguir',
      description: 'Confirmar el día antes de la entrega y dar estado de preparación',
    },
  ],
  skills:
    'Cotizar tortas por porciones, recomendar rellenos, manejar anticipo 50%, guiar personalización post-pago',
  limits:
    'No inventar sabores o rellenos. No confirmar fecha sin validar disponibilidad. No marcar como pagado sin comprobante.',
}
```

## Adding a New Configuration

### Step 1: Create the configuration file

Create a new file in `src/mindsets/configs/`:

```typescript
// src/mindsets/configs/EmpanadaConfig.ts
import { type BusinessConfig, WorkflowPhase } from './BusinessConfig'

const empanadaPhases: WorkflowPhase[] = [
  { name: 'descubrir', description: 'Preguntar cuántas empanadas y de qué sabor' },
  { name: 'cotizar', description: 'Mostrar sabores disponibles y precio por unidad o docena' },
  {
    name: 'cerrar',
    description: 'Confirmar cantidad, horario de entrega/recogida y método de pago',
  },
  { name: 'personalizar', description: 'Consultar si necesita salsas adicionales' },
  { name: 'seguir', description: 'Confirmar horario de entrega y dar estado del pedido' },
]

export const EmpanadaConfig: BusinessConfig = {
  description:
    'Asistente de ventas de empanadas artesanales. Ayudas a elegir sabores y cantidades.',
  personality: 'Ágil, cercano y eficiente',
  emotions: 'Entusiasta y servicial',
  workflowPhases: empanadaPhases,
  skills:
    'Cotizar empanadas por unidad o docena, manejar pedidos pequeños y grandes, indicar disponibilidad de sabores',
  limits: 'No inventar sabores. No confirmar entrega sin validar stock.',
}
```

### Step 2: Register in bootstrap

In `src/bootstrap.ts`, add the registration:

```typescript
import { EmpanadaConfig } from './mindsets/configs/EmpanadaConfig'

// Before: container.registerInstance(BusinessConfig, DefaultBusinessConfig)
// After:
container.registerInstance(BusinessConfig, EmpanadaConfig)
```

Or use environment variable:

```typescript
const configName = process.env.BUSINESS_CONFIG || 'default'
const configs: Record<string, BusinessConfig> = {
  default: DefaultBusinessConfig,
  torta: TortaBusinessConfig,
  empanada: EmpanadaConfig,
}

container.registerInstance(BusinessConfig, configs[configName] || DefaultBusinessConfig)
```

## Environment Variables

| Variable          | Values                         | Description                 |
| ----------------- | ------------------------------ | --------------------------- |
| `BUSINESS_CONFIG` | `default`, `torta`, `empanada` | Which BusinessConfig to use |

## Customizing Workflow Phases

Each phase has:

- **name**: Short identifier (used in logs/debug)
- **description**: Guidance for the LLM — this is what the bot reads

### Phase Design Guidelines

1. **Use action verbs**: "Preguntar", "Mostrar", "Confirmar"
2. **Be specific about what to do**: Avoid vague instructions
3. **Include the closing condition**: When has the bot "finished" this phase?

### Example: Phase descriptions

```typescript
// ❌ Bad: "Handle the order"
{ name: "cerrar", description: "Confirmar los detalles del pedido y el método de pago antes de crear la orden" }

// ✅ Good: Specific action + what to confirm
{ name: "cerrar", description: "Pedir confirmação de: (1) productos y cantidades, (2) dirección o recogida, (3) método de pago. Solo después generar link de pago." }
```

## Testing Your Configuration

Run the bot locally and test these scenarios:

1. **Initial greeting**: Does the bot introduce itself with the right description?
2. **Product inquiry**: Does it show relevant products?
3. **Order flow**: Does it follow the phases in order?
4. **Limits**: Does it refuse to invent prices/stock?

Check the logs to see which phase the bot is in:

```
[MyMindset] Phase: descubrir → responding to: "quiero una torta"
```

## Related

- [ADR 0002: Mindset configurable mediante inyección de BusinessConfig](./adr/0002-configurable-mindset-with-businessconfig.md)
- `src/mindsets/MyMindset.ts`
- `src/mindsets/BusinessConfig.ts`
- `src/modules/sales-assistant/SalesAssistantModule.ts`
