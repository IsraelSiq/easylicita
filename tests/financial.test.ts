import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateViability } from '../src/financial';

test('calcula tributos e margem líquida sobre a receita', () => {
  const result = calculateViability({
    acquisitionCost: 100,
    quantity: 10,
    freight: 50,
    operationalCosts: 50,
    taxesPct: 10,
    desiredMarginPct: 20,
  });

  assert.equal(result.totalAcquisition, 1000);
  assert.equal(Number(result.totalSalePrice.toFixed(2)), 1571.43);
  assert.equal(Number(result.totalTaxes.toFixed(2)), 157.14);
  assert.equal(Number(result.netProfit.toFixed(2)), 314.29);
  assert.equal(Number(result.netMarginPct.toFixed(2)), 20);
});

test('aceita custos zero', () => {
  const result = calculateViability({
    acquisitionCost: 0,
    quantity: 1,
    freight: 0,
    operationalCosts: 0,
    taxesPct: 0,
    desiredMarginPct: 0,
  });
  assert.equal(result.totalSalePrice, 0);
});

test('rejeita quantidade zero e percentuais inválidos', () => {
  assert.throws(() => calculateViability({
    acquisitionCost: 10,
    quantity: 0,
    freight: 0,
    operationalCosts: 0,
    taxesPct: 10,
    desiredMarginPct: 10,
  }), /Quantidade/);

  assert.throws(() => calculateViability({
    acquisitionCost: 10,
    quantity: 1,
    freight: 0,
    operationalCosts: 0,
    taxesPct: 100,
    desiredMarginPct: 10,
  }), /Tributos/);
});
