export interface ViabilityInput {
  productName?: string;
  acquisitionCost: number;
  quantity: number;
  freight: number;
  operationalCosts: number;
  taxesPct: number;
  desiredMarginPct: number;
}

export interface ViabilityResult {
  productName: string;
  totalAcquisition: number;
  unitAcquisition: number;
  totalFreight: number;
  totalOperationalCosts: number;
  totalTaxes: number;
  totalCost: number;
  totalSalePrice: number;
  unitSalePrice: number;
  grossProfit: number;
  netProfit: number;
  grossMarginPct: number;
  netMarginPct: number;
  minimumSalePrice: number;
  assumptions: string[];
}

export function calculateViability(input: ViabilityInput): ViabilityResult {
  const values = [
    ['Custo de aquisição', input.acquisitionCost],
    ['Quantidade', input.quantity],
    ['Frete', input.freight],
    ['Custos operacionais', input.operationalCosts],
    ['Tributos', input.taxesPct],
    ['Margem desejada', input.desiredMarginPct],
  ] as const;

  for (const [label, value] of values) {
    if (!Number.isFinite(value)) {
      throw new Error(`${label} deve ser um número válido.`);
    }
  }
  if (input.quantity <= 0) throw new Error('Quantidade deve ser maior que zero.');
  if (input.acquisitionCost < 0) throw new Error('Custo de aquisição não pode ser negativo.');
  if (input.freight < 0) throw new Error('Frete não pode ser negativo.');
  if (input.operationalCosts < 0) throw new Error('Custos operacionais não podem ser negativos.');
  if (input.taxesPct < 0 || input.taxesPct >= 100) throw new Error('Tributos devem estar entre 0% e 100%.');
  if (input.desiredMarginPct < 0 || input.desiredMarginPct >= 100) throw new Error('Margem desejada deve estar entre 0% e 100%.');

  const revenueFactor = 1 - input.taxesPct / 100 - input.desiredMarginPct / 100;
  if (revenueFactor <= 0) throw new Error('Tributos e margem não podem consumir 100% ou mais da receita.');

  const acquisition = input.acquisitionCost * input.quantity;
  const fixedAndVariableCosts = acquisition + input.freight + input.operationalCosts;
  const totalSalePrice = fixedAndVariableCosts / revenueFactor;
  const totalTaxes = totalSalePrice * input.taxesPct / 100;
  const grossProfit = totalSalePrice - acquisition - input.freight - input.operationalCosts;
  const netProfit = grossProfit - totalTaxes;
  const minimumSalePrice = fixedAndVariableCosts / (1 - input.taxesPct / 100);

  return {
    productName: input.productName?.trim() || 'Produto Licitado',
    totalAcquisition: acquisition,
    unitAcquisition: acquisition / input.quantity,
    totalFreight: input.freight,
    totalOperationalCosts: input.operationalCosts,
    totalTaxes,
    totalCost: fixedAndVariableCosts + totalTaxes,
    totalSalePrice,
    unitSalePrice: totalSalePrice / input.quantity,
    grossProfit,
    netProfit,
    grossMarginPct: (grossProfit / totalSalePrice) * 100,
    netMarginPct: (netProfit / totalSalePrice) * 100,
    minimumSalePrice,
    assumptions: [
      'Os tributos informados são hipóteses do usuário e não representam um regime tributário universal.',
      'A margem líquida desejada é calculada sobre a receita, não sobre o custo.',
      'Valores são estimativas e não garantem lucro, adjudicação ou viabilidade fiscal.',
    ],
  };
}
