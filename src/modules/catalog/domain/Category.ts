// Category Entity - Wabot Pattern
// Extends Entity<IStorableData> with business logic

import { Entity } from '@wabot-dev/framework';
import type { ICategoryData } from './CatalogTypes.js';

export class Category extends Entity<ICategoryData> {
  get name(): string {
    return this.data.name;
  }

  get description(): string | undefined {
    return this.data.description;
  }

  get sortOrder(): number {
    return this.data.sortOrder;
  }

  get isActive(): boolean {
    return this.data.isActive;
  }

  // Business logic methods
  changeName(newName: string): void {
    this.data.name = newName;
  }

  changeDescription(description: string): void {
    this.data.description = description;
  }

  activate(): void {
    this.data.isActive = true;
  }

  deactivate(): void {
    this.data.isActive = false;
  }

  updateSortOrder(order: number): void {
    this.data.sortOrder = order;
  }
}
