// Product Entity - Wabot Pattern
// Extends Entity<IStorableData> with business logic

import { Entity } from '@wabot-dev/framework'
import type { IProductData, IModifierGroupData, IModifierData } from '../types/CatalogTypes.ts'
import type { Money } from '../../shared/types.ts'

export class Product extends Entity<IProductData> {
  get name(): string {
    return this.data.name
  }

  get description(): string | undefined {
    return this.data.description
  }

  get basePrice(): Money {
    return this.data.basePrice
  }

  get imageUrl(): string | undefined {
    return this.data.imageUrl
  }

  get categoryId(): string | undefined {
    return this.data.categoryId
  }

  get isAvailable(): boolean {
    return this.data.isAvailable
  }

  get modifierGroups(): IModifierGroupData[] {
    return this.data.modifierGroups || []
  }

  // Calculate price with modifiers
  calculatePrice(selectedModifiers: Array<{ groupId: string; modifierId: string }>): Money {
    let total = this.data.basePrice

    for (const selection of selectedModifiers) {
      const group = this.findModifierGroup(selection.groupId)
      if (group) {
        const modifier = group.modifiers.find((m) => m.id === selection.modifierId)
        if (modifier) {
          total += modifier.priceAdjustment
        }
      }
    }

    return total
  }

  // Find modifier group by ID
  findModifierGroup(groupId: string): IModifierGroupData | undefined {
    return this.data.modifierGroups?.find((g) => g.id === groupId)
  }

  // Find modifier by ID across all groups
  findModifier(
    modifierId: string,
  ): { group: IModifierGroupData; modifier: IModifierData } | undefined {
    for (const group of this.data.modifierGroups || []) {
      const modifier = group.modifiers.find((m) => m.id === modifierId)
      if (modifier) {
        return { group, modifier }
      }
    }
    return undefined
  }

  // Validate modifier selections
  validateModifiers(selectedModifiers: Array<{ groupId: string; modifierId: string }>): {
    valid: boolean
    errors: string[]
  } {
    const errors: string[] = []
    const selectionsByGroup = new Map<string, string[]>()

    // Group selections
    for (const selection of selectedModifiers) {
      const existing = selectionsByGroup.get(selection.groupId) || []
      existing.push(selection.modifierId)
      selectionsByGroup.set(selection.groupId, existing)
    }

    // Validate each group
    for (const group of this.data.modifierGroups || []) {
      const selections = selectionsByGroup.get(group.id) || []

      // Check required
      if (group.required && selections.length === 0) {
        errors.push(`Debe seleccionar al menos una opción de "${group.name}"`)
      }

      // Check multiSelect limit
      if (!group.multiSelect && selections.length > 1) {
        errors.push(`Solo puede seleccionar una opción de "${group.name}"`)
      }

      // Check min/max
      if (group.minSelect && selections.length < group.minSelect) {
        errors.push(`Debe seleccionar al menos ${group.minSelect} opción(es) de "${group.name}"`)
      }
      if (group.maxSelect && selections.length > group.maxSelect) {
        errors.push(`Debe seleccionar máximo ${group.maxSelect} opción(es) de "${group.name}"`)
      }
    }

    return { valid: errors.length === 0, errors }
  }

  // Business logic methods
  changeName(newName: string): void {
    this.data.name = newName
  }

  changeDescription(description: string): void {
    this.data.description = description
  }

  changeBasePrice(price: Money): void {
    this.data.basePrice = price
  }

  changeImageUrl(url: string): void {
    this.data.imageUrl = url
  }

  clearImageUrl(): void {
    delete this.data.imageUrl
  }

  assignToCategory(categoryId: string): void {
    this.data.categoryId = categoryId
  }

  removeFromCategory(): void {
    delete this.data.categoryId
  }

  activate(): void {
    this.data.isAvailable = true
  }

  deactivate(): void {
    this.data.isAvailable = false
  }

  setModifierGroups(groups: IModifierGroupData[]): void {
    this.data.modifierGroups = groups
  }

  // Create snapshot for orders
  createSnapshot(): {
    id: string
    name: string
    description?: string
    basePrice: Money
    imageUrl?: string
  } {
    return {
      id: this.id,
      name: this.data.name,
      description: this.data.description,
      basePrice: this.data.basePrice,
      imageUrl: this.data.imageUrl,
    }
  }
}
