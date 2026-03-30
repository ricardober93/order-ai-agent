import test from 'node:test';
import assert from 'node:assert/strict';
import { Product } from './Product.ts';

function buildProduct() {
  return new Product({
    _type: 'product',
    name: 'Sándwich',
    basePrice: 10000,
    isAvailable: true,
    modifierGroups: [
      {
        id: 'size',
        name: 'Tamaño',
        required: true,
        multiSelect: false,
        modifiers: [
          { id: 'small', name: 'Pequeño', type: 'size', priceAdjustment: 0 },
          { id: 'large', name: 'Grande', type: 'size', priceAdjustment: 2000 },
        ],
      },
      {
        id: 'extras',
        name: 'Extras',
        required: false,
        multiSelect: true,
        minSelect: 1,
        maxSelect: 2,
        modifiers: [
          { id: 'queso', name: 'Queso', type: 'add', priceAdjustment: 1200 },
          { id: 'tocineta', name: 'Tocineta', type: 'add', priceAdjustment: 1800 },
          { id: 'huevo', name: 'Huevo', type: 'add', priceAdjustment: 900 },
        ],
      },
    ],
  });
}

test('Product: validates required modifier groups', () => {
  const product = buildProduct();
  const result = product.validateModifiers([]);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some((e) => e.includes('Tamaño')));
});

test('Product: validates minSelect and maxSelect constraints', () => {
  const product = buildProduct();

  const belowMin = product.validateModifiers([{ groupId: 'size', modifierId: 'small' }]);
  assert.equal(belowMin.valid, false);
  assert.ok(belowMin.errors.some((e) => e.includes('al menos 1')));

  const aboveMax = product.validateModifiers([
    { groupId: 'size', modifierId: 'small' },
    { groupId: 'extras', modifierId: 'queso' },
    { groupId: 'extras', modifierId: 'tocineta' },
    { groupId: 'extras', modifierId: 'huevo' },
  ]);
  assert.equal(aboveMax.valid, false);
  assert.ok(aboveMax.errors.some((e) => e.includes('máximo 2')));
});

test('Product: calculates price with modifier adjustments', () => {
  const product = buildProduct();
  const price = product.calculatePrice([
    { groupId: 'size', modifierId: 'large' },
    { groupId: 'extras', modifierId: 'queso' },
  ]);
  assert.equal(price, 13200);
});
