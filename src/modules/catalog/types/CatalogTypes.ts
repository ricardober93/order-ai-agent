// Catalog domain interfaces for WhatsApp Order Bot
// Following Wabot pattern: IEntityData -> Entity -> PgCrudRepository

import type { IEntityData } from '@wabot-dev/framework'
import type { Money } from '../../shared/types.ts'

// ============== Category ==============

export interface ICategoryData extends IEntityData {
  _type?: 'category'
  name: string
  description?: string
  sortOrder: number
  isActive: boolean
}

// ============== Modifiers ==============

export interface IModifierData {
  id: string
  name: string
  description?: string
  priceAdjustment: Money
  type: 'add' | 'remove' | 'replace' | 'size'
}

export interface IModifierGroupData {
  id: string
  name: string
  description?: string
  required: boolean
  multiSelect: boolean
  minSelect?: number
  maxSelect?: number
  modifiers: IModifierData[]
}

// ============== Product ==============

export interface IProductData extends IEntityData {
  _type?: 'product'
  name: string
  description?: string
  basePrice: Money
  imageUrl?: string
  categoryId?: string
  isAvailable: boolean
  modifierGroups: IModifierGroupData[]
}

// ============== Enums ==============

export enum ModifierType {
  ADD = 'add',
  REMOVE = 'remove',
  REPLACE = 'replace',
  SIZE = 'size',
}

// ============== Snapshot (for orders) ==============

export interface IProductSnapshot {
  id: string
  name: string
  description?: string
  basePrice: Money
  imageUrl?: string
}
