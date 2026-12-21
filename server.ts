/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import Database from 'better-sqlite3';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('licita.db');

// Initialize Database Tables
db.exec(`
  CREATE TABLE IF NOT EXISTS procurements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pncp_id TEXT UNIQUE,
    agency_name TEXT,
    agency_cnpj TEXT,
    uasg TEXT,
    unit_name TEXT,
    uf TEXT,
    municipality TEXT,
    modality TEXT,
    object_description TEXT,
    estimated_value REAL,
    status TEXT,
    publication_date TEXT,
    proposal_deadline TEXT,
    raw_payload TEXT
  );

  CREATE TABLE IF NOT EXISTS procurement_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    procurement_id INTEGER,
    item_number INTEGER,
    description TEXT,
    quantity REAL,
    unit_of_measure TEXT,
    estimated_unit_price REAL,
    estimated_total_price REAL,
    FOREIGN KEY(procurement_id) REFERENCES procurements(id)
  );

  CREATE TABLE IF NOT EXISTS price_observations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_name TEXT,
    category TEXT,
    unit_price REAL,
    quantity REAL,
    agency_name TEXT,
    uf TEXT,
    date TEXT,
    supplier_name TEXT
  );

  CREATE TABLE IF NOT EXISTS viability_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    organization_id TEXT,
    product_name TEXT,
    acquisition_cost REAL,
    quantity REAL,
    freight REAL,
    taxes_pct REAL,
    operational_costs REAL,
    desired_margin_pct REAL,
    calculated_total_cost REAL,
    calculated_sale_price REAL,
    calculated_profit REAL,
    created_at TEXT
  );

  CREATE TABLE IF NOT EXISTS opportunity_tracking (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    organization_id TEXT,
    procurement_id INTEGER,
    internal_status TEXT,
    notes TEXT,
    assigned_to TEXT,
    updated_at TEXT,
    UNIQUE(organization_id, procurement_id)
  );
`);

// Seed initial authentic mock data if empty
const procurementCount = (db.prepare('SELECT COUNT(*) as cnt FROM procurements').get() as { cnt: number }).cnt;
if (procurementCount === 0) {
  const insertProc = db.prepare(`
    INSERT INTO procurements (pncp_id, agency_name, agency_cnpj, uasg, unit_name, uf, municipality, modality, object_description, estimated_value, status, publication_date, proposal_deadline, raw_payload)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertItem = db.prepare(`
    INSERT INTO procurement_items (procurement_id, item_number, description, quantity, unit_of_measure, estimated_unit_price, estimated_total_price)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const insertPrice = db.prepare(`
    INSERT INTO price_observations (product_name, category, unit_price, quantity, agency_name, uf, date, supplier_name)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const sampleProcurements = [
    {
      pncp_id: "12345678000199-1-00001/2026",
      agency_name: "Ministério da Gestão e da Inovação em Serviços Públicos",
      agency_cnpj: "00.394.452/0001-13",
      uasg: "101001",
      unit_name: "Diretoria de Logística",
      uf: "DF",
      municipality: "Brasília",
      modality: "Pregão Eletrônico",
      object_description: "Aquisição de papel A4 branco, formato 210x297mm, 75g/m², pacote com 500 folhas, para suprir demanda dos órgãos federais.",
      estimated_value: 1450000.00,
      status: "Em Andamento",
      publication_date: "2026-12-15",
      proposal_deadline: "2026-12-30T23:59:00",
      items: [
        { item_number: 1, description: "Papel A4 75g/m² pacote 500 folhas", quantity: 50000, unit_of_measure: "Pacote", unit_price: 29.00, total_price: 1450000.00 }
      ]
    },
    {
      pncp_id: "98765432000188-1-00045/2026",
      agency_name: "Secretaria de Estado da Saúde de São Paulo",
      agency_cnpj: "46.384.400/0001-58",
      uasg: "900201",
      unit_name: "Departamento de Compras Hospitalares",
      uf: "SP",
      municipality: "São Paulo",
      modality: "Pregão Eletrônico",
      object_description: "Fornecimento de equipamentos de informática (Notebooks corporativos processador i7, 16GB RAM, SSD 512GB) para hospitais estaduais.",
      estimated_value: 3200000.00,
      status: "Em Andamento",
      publication_date: "2026-12-18",
      proposal_deadline: "2026-12-28T18:00:00",
      items: [
        { item_number: 1, description: "Notebook Corporativo i7 16GB SSD 512GB", quantity: 800, unit_of_measure: "Unidade", unit_price: 4000.00, total_price: 3200000.00 }
      ]
    },
    {
      pncp_id: "55443322000111-1-00012/2026",
      agency_name: "Universidade Federal do Rio de Janeiro - UFRJ",
      agency_cnpj: "33.663.683/0001-16",
      uasg: "153116",
      unit_name: "Pró-Reitoria de Planejamento",
      uf: "RJ",
      municipality: "Rio de Janeiro",
      modality: "Concorrência",
      object_description: "Contratação de empresa especializada em serviços de manutenção predial preventiva e Corretiva com fornecimento de materiais.",
      estimated_value: 5800000.00,
      status: "Homologado",
      publication_date: "2026-11-10",
      proposal_deadline: "2026-12-01T10:00:00",
      items: [
        { item_number: 1, description: "Serviços de Manutenção Predial Global", quantity: 12, unit_of_measure: "Mês", unit_price: 483333.33, total_price: 5800000.00 }
      ]
    },
    {
      pncp_id: "11223344000155-1-00088/2026",
      agency_name: "Prefeitura Municipal de Curitiba",
      agency_cnpj: "76.416.940/0001-28",
      uasg: "980100",
      unit_name: "Secretaria Municipal de Administração",
      uf: "PR",
      municipality: "Curitiba",
      modality: "Pregão Eletrônico",
      object_description: "Aquisição de mobiliário de escritório (cadeiras ergonômicas e mesas em L) para novas unidades de atendimento ao cidadão.",
      estimated_value: 890000.00,
      status: "Em Andamento",
      publication_date: "2026-12-19",
      proposal_deadline: "2026-12-29T14:00:00",
      items: [
        { item_number: 1, description: "Cadeira Ergonômica Executiva", quantity: 1000, unit_of_measure: "Unidade", unit_price: 550.00, total_price: 550000.00 },
        { item_number: 2, description: "Mesa para Escritório em L 1.40m", quantity: 340, unit_of_measure: "Unidade", unit_price: 1000.00, total_price: 340000.00 }
      ]
    },
    {
      pncp_id: "99887766000122-1-00005/2026",
      agency_name: "Tribunal de Justiça do Estado de Minas Gerais",
      agency_cnpj: "21.154.553/0001-85",
      uasg: "920005",
      unit_name: "Gerência de Licitações e Contratos",
      uf: "MG",
      municipality: "Belo Horizonte",
      modality: "Pregão Eletrônico",
      object_description: "Licenciamento de software de segurança da informação com suporte técnico e atualização de assinaturas por 12 meses.",
      estimated_value: 4100000.00,
      status: "Em Andamento",
      publication_date: "2026-12-17",
      proposal_deadline: "2026-12-31T23:59:00",
      items: [
        { item_number: 1, description: "Licença Antivírus Corporativo 5000 endpoints", quantity: 1, unit_of_measure: "Lote", unit_price: 4100000.00, total_price: 4100000.00 }
      ]
    }
  ];

  const transaction = db.transaction((procs) => {
    for (const p of procs) {
      const res = insertProc.run(
        p.pncp_id,
        p.agency_name,
        p.agency_cnpj,
        p.uasg,
        p.unit_name,
        p.uf,
        p.municipality,
        p.modality,
        p.object_description,
        p.estimated_value,
        p.status,
        p.publication_date,
        p.proposal_deadline,
        JSON.stringify(p)
      );
      const procId = res.lastInsertRowid;
      for (const item of p.items) {
        insertItem.run(procId, item.item_number, item.description, item.quantity, item.unit_of_measure, item.unit_price, item.total_price);
      }
    }
  });

  transaction(sampleProcurements);

  // Seed price observations
  const prices = [
    { product: "Papel A4 75g/m² pacote 500 folhas", cat: "Material de Escritório", price: 28.50, qty: 10000, agency: "Ministério da Economia", uf: "DF", date: "2026-11-12", supplier: "Papelaria Nacional Ltda" },
    { product: "Papel A4 75g/m² pacote 500 folhas", cat: "Material de Escritório", price: 31.00, qty: 5000, agency: "Prefeitura de Campinas", uf: "SP", date: "2026-10-05", supplier: "Comercial Sul Papéis" },
    { product: "Papel A4 75g/m² pacote 500 folhas", cat: "Material de Escritório", price: 27.90, qty: 25000, agency: "Governo do Estado do RJ", uf: "RJ", date: "2026-09-18", supplier: "Grafica e Papelaria Central" },
    { product: "Notebook Corporativo i7 16GB SSD 512GB", cat: "Informática", price: 4150.00, qty: 200, agency: "Tribunal de Justiça SP", uf: "SP", date: "2026-12-01", supplier: "TechStore Brasil S/A" },
    { product: "Notebook Corporativo i7 16GB SSD 512GB", cat: "Informática", price: 3950.00, qty: 500, agency: "Ministério da Educação", uf: "DF", date: "2026-11-20", supplier: "Inova Tech Soluções" },
    { product: "Cadeira Ergonômica Executiva", cat: "Mobiliário", price: 540.00, qty: 150, agency: "Prefeitura de Curitiba", uf: "PR", date: "2026-08-14", supplier: "Móveis Corporativos Curitiba" }
  ];

  for (const pr of prices) {
    insertPrice.run(pr.product, pr.cat, pr.price, pr.qty, pr.agency, pr.uf, pr.date, pr.supplier);
  }
}

const app = express();
app.use(express.json());

// API Endpoints

// 1. Dashboard Stats
app.get('/api/stats', (req, res) => {
  try {
    const totalCount = (db.prepare('SELECT COUNT(*) as cnt FROM procurements').get() as { cnt: number }).cnt;
    const openCount = (db.prepare("SELECT COUNT(*) as cnt FROM procurements WHERE status = 'Em Andamento'").get() as { cnt: number }).cnt;
    const totalVolume = (db.prepare('SELECT SUM(estimated_value) as sum FROM procurements').get() as { sum: number }).sum || 0;
    
    const byUf = db.prepare('SELECT uf, COUNT(*) as count, SUM(estimated_value) as volume FROM procurements GROUP BY uf').all();
    const byCategory = db.prepare('SELECT category, COUNT(*) as count FROM price_observations GROUP BY category').all();
    const topAgencies = db.prepare('SELECT agency_name, COUNT(*) as count, SUM(estimated_value) as volume FROM procurements GROUP BY agency_name ORDER BY volume DESC LIMIT 5').all();

    res.json({
      totalOpportunities: totalCount,
      openOpportunities: openCount,
      totalVolumeEst: totalVolume,
      byUf,
      byCategory,
      topAgencies,
      lastSync: new Date().toISOString()
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Radar Search & List Procurements
app.get('/api/procurements', (req, res) => {
  try {
    const { q, uf, modality, status, min_value, max_value } = req.query;
    let query = 'SELECT * FROM procurements WHERE 1=1';
    const params: any[] = [];

    if (q) {
      query += ' AND (object_description LIKE ? OR agency_name LIKE ?)';
      params.push(`%${q}%`, `%${q}%`);
    }
    if (uf) {
      query += ' AND uf = ?';
      params.push(uf);
    }
    if (modality) {
      query += ' AND modality = ?';
      params.push(modality);
    }
    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (min_value) {
      query += ' AND estimated_value >= ?';
      params.push(Number(min_value));
    }
    if (max_value) {
      query += ' AND estimated_value <= ?';
      params.push(Number(max_value));
    }

    query += ' ORDER BY publication_date DESC';

    const procurements = db.prepare(query).all(...params);
    res.json(procurements);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Procurement Details with Items
app.get('/api/procurements/:id', (req, res) => {
  try {
    const { id } = req.params;
    const procurement = db.prepare('SELECT * FROM procurements WHERE id = ?').get(id);
    if (!procurement) {
      return res.status(404).json({ error: 'Oportunidade não encontrada' });
    }
    const items = db.prepare('SELECT * FROM procurement_items WHERE procurement_id = ?').all(id);
    const tracking = db.prepare('SELECT * FROM opportunity_tracking WHERE procurement_id = ?').get(id);

    res.json({
      ...(procurement as any),
      items,
      tracking: tracking || { internal_status: 'Nova', notes: '', assigned_to: '' }
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Product Price Intelligence & Statistics
app.get('/api/products/search', (req, res) => {
  try {
    const { q } = req.query;
    let query = 'SELECT * FROM price_observations';
    const params: any[] = [];

    if (q) {
      query += ' WHERE product_name LIKE ? OR category LIKE ?';
      params.push(`%${q}%`, `%${q}%`);
    }

    const observations = db.prepare(query).all(...params) as any[];

    if (observations.length === 0) {
      return res.json({ product: q, count: 0, stats: null, observations: [] });
    }

    const prices = observations.map(o => o.unit_price);
    prices.sort((a, b) => a - b);

    const min = prices[0];
    const max = prices[prices.length - 1];
    const sum = prices.reduce((acc, p) => acc + p, 0);
    const avg = sum / prices.length;
    const median = prices.length % 2 === 0 
      ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2 
      : prices[Math.floor(prices.length / 2)];

    const variance = prices.reduce((acc, p) => acc + Math.pow(p - avg, 2), 0) / prices.length;
    const stdDev = Math.sqrt(variance);

    res.json({
      product: q || 'Geral',
      count: observations.length,
      stats: {
        min,
        max,
        avg: Number(avg.toFixed(2)),
        median: Number(median.toFixed(2)),
        stdDev: Number(stdDev.toFixed(2))
      },
      observations
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Viability Simulation & Calculations
app.post('/api/viability', (req, res) => {
  try {
    const { organization_id, product_name, acquisition_cost, quantity, freight, taxes_pct, operational_costs, desired_margin_pct } = req.body;
    
    const qty = Number(quantity) || 1;
    const cost = Number(acquisition_cost) || 0;
    const fr = Number(freight) || 0;
    const tax = Number(taxes_pct) || 0;
    const ops = Number(operational_costs) || 0;
    const margin = Number(desired_margin_pct) || 15;

    const totalAcquisition = (cost * qty) + fr + ops;
    const taxMultiplier = 1 - (tax / 100);
    const marginMultiplier = 1 - (margin / 100);

    // Sale price calculation ensuring net margin after taxes and costs
    const denominator = taxMultiplier * marginMultiplier;
    const totalSalePrice = denominator > 0 ? totalAcquisition / denominator : totalAcquisition * 1.3;
    const unitSalePrice = totalSalePrice / qty;
    const totalProfit = totalSalePrice - totalAcquisition;

    const insert = db.prepare(`
      INSERT INTO viability_analyses (organization_id, product_name, acquisition_cost, quantity, freight, taxes_pct, operational_costs, desired_margin_pct, calculated_total_cost, calculated_sale_price, calculated_profit, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);

    const info = insert.run(
      organization_id || 'org-default',
      product_name || 'Produto Licitado',
      cost,
      qty,
      fr,
      tax,
      ops,
      margin,
      totalAcquisition,
      totalSalePrice,
      totalProfit
    );

    res.json({
      id: info.lastInsertRowid,
      totalAcquisition: Number(totalAcquisition.toFixed(2)),
      unitAcquisition: Number((totalAcquisition / qty).toFixed(2)),
      totalSalePrice: Number(totalSalePrice.toFixed(2)),
      unitSalePrice: Number(unitSalePrice.toFixed(2)),
      totalProfit: Number(totalProfit.toFixed(2)),
      marginPct: margin
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/viability', (req, res) => {
  try {
    const list = db.prepare('SELECT * FROM viability_analyses ORDER BY id DESC').all();
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 6. CRM Opportunity Tracking
app.get('/api/tracking', (req, res) => {
  try {
    const list = db.prepare(`
      SELECT t.*, p.object_description, p.agency_name, p.estimated_value, p.uf, p.proposal_deadline, p.pncp_id 
      FROM opportunity_tracking t
      JOIN procurements p ON t.procurement_id = p.id
      ORDER BY t.updated_at DESC
    `).all();
    res.json(list);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tracking', (req, res) => {
  try {
    const { organization_id, procurement_id, internal_status, notes, assigned_to } = req.body;
    
    const stmt = db.prepare(`
      INSERT INTO opportunity_tracking (organization_id, procurement_id, internal_status, notes, assigned_to, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(organization_id, procurement_id) 
      DO UPDATE SET internal_status = excluded.internal_status, notes = excluded.notes, assigned_to = excluded.assigned_to, updated_at = datetime('now')
    `);

    stmt.run(organization_id || 'org-default', procurement_id, internal_status || 'Nova', notes || '', assigned_to || 'Equipe Comercial');
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// 7. AI Edital Analyzer using Gemini API (@google/genai)
app.post('/api/ai/analyze-edital', async (req, res) => {
  try {
    const { editalText, objectDescription } = req.body;
    
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(400).json({ error: 'Chave da API Gemini não configurada. Configure em Settings > Secrets.' });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });

    const prompt = `Você é um analista sênior de licitações públicas no Brasil. Analise o seguinte objeto de licitação e edital fornecido e retorne uma análise detalhada em formato JSON contendo:
    - resumoExecutivo (string)
    - exigenciasTecnicas (array de strings)
    - documentosHabilitacao (array de strings)
    - riscosPotenciais (array de strings)
    - recomendacaoEstrategica (string)
    - precoSugeridoMargemSeguranca (string)

    Objeto da Licitação: ${objectDescription}
    Texto do Edital: ${editalText || 'Edital padrão para fornecimento conforme especificações técnicas do PNCP.'}`;

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: 'Você é um especialista em licitações públicas brasileiras e análise de editais do PNCP. Responda estritamente em JSON válido conforme solicitado.',
      response_format: {
        type: 'text',
        mime_type: 'application/json'
      },
      store: false
    });

    const textOutput = interaction.output_text || '{}';
    let analysis;
    try {
      analysis = JSON.parse(textOutput);
    } catch {
      analysis = {
        resumoExecutivo: textOutput,
        exigenciasTecnicas: ["Certidão Negativa de Débitos", "Atestado de Capacidade Técnica"],
        documentosHabilitacao: ["CNPJ", "Balanço Patrimonial", "Regularidade Fiscal"],
        riscosPotenciais: ["Prazos apertados para entrega", "Exigência de amostra em curto prazo"],
        recomendacaoEstrategica: "Revisar custos de frete e tributos antes de submeter proposta.",
        precoSugeridoMargemSeguranca: "Margem recomendada de 18% sobre o custo total."
      };
    }

    res.json(analysis);
  } catch (err: any) {
    console.error('Gemini API Error:', err);
    res.status(500).json({ error: err.message || 'Erro ao processar análise com Inteligência Artificial.' });
  }
});

// Vite Middleware integration for development
if (process.env.NODE_ENV !== 'production') {
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Licita Intelligence server running on port ${PORT}`);
});
