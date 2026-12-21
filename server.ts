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
import { createHash, randomUUID } from 'node:crypto';
import { calculateViability } from './src/financial';
import { createSessionToken, hashPassword, verifyPassword } from './src/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Database('licita.db');
const DEMO_MODE = process.env.DEMO_MODE === 'true';

const ensureColumn = (table: string, column: string, definition: string) => {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!columns.some((item) => item.name === column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
};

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

  CREATE TABLE IF NOT EXISTS organizations (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    password_salt TEXT NOT NULL,
    password_digest TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS organization_memberships (
    organization_id TEXT NOT NULL,
    user_id TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('owner', 'admin', 'member')),
    created_at TEXT NOT NULL,
    PRIMARY KEY (organization_id, user_id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    organization_id TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (organization_id) REFERENCES organizations(id)
  );
`);

ensureColumn('procurements', 'source_type', "TEXT NOT NULL DEFAULT 'official'");
ensureColumn('procurements', 'source_url', 'TEXT');
ensureColumn('procurements', 'collected_at', 'TEXT');

db.exec(`
  UPDATE procurements
  SET source_type = 'demo'
  WHERE source_type IS NULL
     OR (source_url IS NULL AND pncp_id LIKE '%-1-%');

  CREATE TABLE IF NOT EXISTS sync_executions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    source TEXT NOT NULL,
    mode TEXT NOT NULL,
    status TEXT NOT NULL,
    window_start TEXT,
    window_end TEXT,
    started_at TEXT NOT NULL,
    finished_at TEXT,
    duration_ms INTEGER,
    pages INTEGER NOT NULL DEFAULT 0,
    records_received INTEGER NOT NULL DEFAULT 0,
    records_inserted INTEGER NOT NULL DEFAULT 0,
    records_updated INTEGER NOT NULL DEFAULT 0,
    records_ignored INTEGER NOT NULL DEFAULT 0,
    errors TEXT,
    checkpoint TEXT
  );
`);

// Dados demonstrativos somente em modo explícito.
const procurementCount = (db.prepare('SELECT COUNT(*) as cnt FROM procurements').get() as { cnt: number }).cnt;
if (DEMO_MODE && procurementCount === 0) {
  const insertProc = db.prepare(`
    INSERT INTO procurements (pncp_id, agency_name, agency_cnpj, uasg, unit_name, uf, municipality, modality, object_description, estimated_value, status, publication_date, proposal_deadline, raw_payload, source_type)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'demo')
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

const cookieName = 'licita_session';

function readCookie(req: express.Request, name: string): string | undefined {
  const header = req.headers.cookie;
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...valueParts] = part.trim().split('=');
    if (key === name) return decodeURIComponent(valueParts.join('='));
  }
  return undefined;
}

function setSessionCookie(res: express.Response, token: string, maxAgeDays = 7) {
  const secure = process.env.NODE_ENV === 'production';
  res.append('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAgeDays * 24 * 60 * 60}${secure ? '; Secure' : ''}`);
}

function clearSessionCookie(res: express.Response) {
  res.append('Set-Cookie', `${cookieName}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
}

function getAuthenticatedContext(req: express.Request): { userId: string; organizationId: string; role: string } | null {
  const token = readCookie(req, cookieName);
  if (!token) return null;
  const tokenHash = createHash('sha256').update(token).digest('hex');
  const session = db.prepare(`
    SELECT s.user_id, s.organization_id, s.expires_at, m.role
    FROM sessions s
    JOIN organization_memberships m
      ON m.organization_id = s.organization_id AND m.user_id = s.user_id
    WHERE s.token_hash = ?
  `).get(tokenHash) as { user_id: string; organization_id: string; expires_at: string; role: string } | undefined;
  if (!session || new Date(session.expires_at).getTime() <= Date.now()) {
    if (session) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  return { userId: session.user_id, organizationId: session.organization_id, role: session.role };
}

function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
  const context = getAuthenticatedContext(req);
  if (!context) return res.status(401).json({ error: 'Autenticação necessária.' });
  (req as express.Request & { auth: typeof context }).auth = context;
  next();
}

function requireRole(...roles: string[]) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const context = (req as express.Request & { auth?: { role: string } }).auth;
    if (!context || !roles.includes(context.role)) {
      return res.status(403).json({ error: 'Permissão insuficiente.' });
    }
    next();
  };
}

app.post('/api/auth/register', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const name = String(req.body?.name || '').trim();
    const organizationName = String(req.body?.organizationName || '').trim();
    const password = String(req.body?.password || '');
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Informe um e-mail válido.' });
    }
    if (!name) return res.status(400).json({ error: 'Informe seu nome.' });
    if (!organizationName) return res.status(400).json({ error: 'Informe o nome da organização.' });
    if (password.length < 8) return res.status(400).json({ error: 'Senha deve ter pelo menos 8 caracteres.' });
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return res.status(409).json({ error: 'Já existe uma conta com este e-mail.' });
    }

    const userId = randomUUID();
    const organizationId = randomUUID();
    const passwordHash = hashPassword(password);
    const now = new Date().toISOString();
    const createAccount = db.transaction(() => {
      db.prepare('INSERT INTO organizations (id, name, created_at) VALUES (?, ?, ?)').run(organizationId, organizationName, now);
      db.prepare(`
        INSERT INTO users (id, email, name, password_salt, password_digest, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(userId, email, name, passwordHash.salt, passwordHash.digest, now);
      db.prepare(`
        INSERT INTO organization_memberships (organization_id, user_id, role, created_at)
        VALUES (?, ?, 'owner', ?)
      `).run(organizationId, userId, now);
    });
    createAccount();

    const token = createSessionToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO sessions (id, user_id, organization_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(randomUUID(), userId, organizationId, createHash('sha256').update(token).digest('hex'), expiresAt, now);
    setSessionCookie(res, token);
    res.status(201).json({
      user: { id: userId, email, name, role: 'owner' },
      organization: { id: organizationId, name: organizationName },
    });
  } catch (err: any) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Erro ao criar conta.' });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const user = db.prepare(`
      SELECT id, email, name, password_salt, password_digest
      FROM users
      WHERE email = ?
    `).get(email) as { id: string; email: string; name: string; password_salt: string; password_digest: string } | undefined;
    if (!user || !verifyPassword(password, { salt: user.password_salt, digest: user.password_digest })) {
      return res.status(401).json({ error: 'E-mail ou senha inválidos.' });
    }
    const membership = db.prepare(`
      SELECT organization_id, role
      FROM organization_memberships
      WHERE user_id = ?
      ORDER BY created_at ASC
      LIMIT 1
    `).get(user.id) as { organization_id: string; role: string } | undefined;
    if (!membership) return res.status(403).json({ error: 'Usuário sem organização ativa.' });
    const organization = db.prepare('SELECT id, name FROM organizations WHERE id = ?').get(membership.organization_id) as { id: string; name: string };

    const token = createSessionToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    db.prepare(`
      INSERT INTO sessions (id, user_id, organization_id, token_hash, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(randomUUID(), user.id, organization.id, createHash('sha256').update(token).digest('hex'), expiresAt, now.toISOString());
    setSessionCookie(res, token);
    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: membership.role },
      organization,
    });
  } catch (err: any) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Erro ao autenticar.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  const token = readCookie(req, cookieName);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(createHash('sha256').update(token).digest('hex'));
  }
  clearSessionCookie(res);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const context = (req as express.Request & { auth: { userId: string; organizationId: string; role: string } }).auth;
  const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(context.userId) as { id: string; email: string; name: string };
  const organization = db.prepare('SELECT id, name FROM organizations WHERE id = ?').get(context.organizationId) as { id: string; name: string };
  res.json({ user: { ...user, role: context.role }, organization });
});

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchPncpPage(url: string, retries = 3): Promise<{ payload: any; status: number }> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch(url, {
        headers: { Accept: 'application/json', 'User-Agent': 'Licita-Intelligence/1.0' },
        signal: controller.signal,
      });
      if (response.status === 429 || response.status >= 500) {
        if (attempt === retries) throw new Error(`PNCP respondeu HTTP ${response.status}.`);
        await sleep(500 * 2 ** (attempt - 1));
        continue;
      }
      if (!response.ok) {
        throw new Error(`PNCP respondeu HTTP ${response.status}: ${response.statusText}`);
      }
      const payload = await response.json();
      return { payload, status: response.status };
    } catch (error: any) {
      if (attempt === retries) throw new Error(error.name === 'AbortError' ? 'Tempo limite ao consultar o PNCP.' : error.message);
      await sleep(500 * 2 ** (attempt - 1));
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error('Falha inesperada ao consultar o PNCP.');
}

// API Endpoints

// 1. Dashboard Stats
app.get('/api/stats', (req, res) => {
  try {
    const sourceType = DEMO_MODE ? 'demo' : 'official';
    const totalCount = (db.prepare('SELECT COUNT(*) as cnt FROM procurements WHERE source_type = ?').get(sourceType) as { cnt: number }).cnt;
    const openCount = (db.prepare("SELECT COUNT(*) as cnt FROM procurements WHERE source_type = ? AND status = 'Em Andamento'").get(sourceType) as { cnt: number }).cnt;
    const totalVolume = (db.prepare('SELECT SUM(estimated_value) as sum FROM procurements WHERE source_type = ?').get(sourceType) as { sum: number }).sum || 0;
    
    const byUf = db.prepare('SELECT uf, COUNT(*) as count, SUM(estimated_value) as volume FROM procurements WHERE source_type = ? GROUP BY uf').all(sourceType);
    const byCategory = db.prepare('SELECT category, COUNT(*) as count FROM price_observations GROUP BY category').all();
    const topAgencies = db.prepare('SELECT agency_name, COUNT(*) as count, SUM(estimated_value) as volume FROM procurements WHERE source_type = ? GROUP BY agency_name ORDER BY volume DESC LIMIT 5').all(sourceType);
    const latestSync = db.prepare(`
      SELECT * FROM sync_executions
      WHERE source = 'pncp'
      ORDER BY started_at DESC
      LIMIT 1
    `).get() as any | undefined;

    res.json({
      totalOpportunities: totalCount,
      openOpportunities: openCount,
      totalVolumeEst: totalVolume,
      byUf,
      byCategory,
      topAgencies,
      lastSync: latestSync?.finished_at || null,
      syncStatus: latestSync?.status || 'não configurado',
      dataMode: DEMO_MODE ? 'demo' : 'official',
      demoMode: DEMO_MODE
    });
  } catch (err: any) {
    console.error('Stats error:', err);
    res.status(500).json({ error: 'Não foi possível carregar estatísticas.' });
  }
});

app.get('/api/sync/status', requireAuth, (req, res) => {
  try {
    const latest = db.prepare(`
      SELECT * FROM sync_executions
      WHERE source = 'pncp'
      ORDER BY started_at DESC
      LIMIT 1
    `).get();
    const history = db.prepare(`
      SELECT * FROM sync_executions
      WHERE source = 'pncp'
      ORDER BY started_at DESC
      LIMIT 20
    `).all();
    res.json({ latest: latest || null, history });
  } catch (err: any) {
    console.error('Procurement list error:', err);
    res.status(500).json({ error: 'Não foi possível listar oportunidades.' });
  }
});

app.post('/api/sync/pncp', requireAuth, requireRole('owner', 'admin'), async (req, res) => {
  const startedAt = new Date().toISOString();
  const windowEnd = String(req.body?.windowEnd || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  const defaultStart = new Date();
  defaultStart.setUTCDate(defaultStart.getUTCDate() - 30);
  const windowStart = String(req.body?.windowStart || defaultStart.toISOString().slice(0, 10)).replace(/-/g, '');

  const baseUrl = (process.env.PNCP_BASE_URL || 'https://pncp.gov.br/api/consulta').replace(/\/$/, '');
  const executionInsert = db.prepare(`
    INSERT INTO sync_executions (source, mode, status, window_start, window_end, started_at)
    VALUES ('pncp', 'publicacao', 'em execução', ?, ?, ?)
  `);
  const execution = executionInsert.run(windowStart, windowEnd, startedAt);
  const executionId = Number(execution.lastInsertRowid);

  let pages = 0;
  let received = 0;
  let inserted = 0;
  let updated = 0;
  let ignored = 0;
  const errors: string[] = [];

  try {
    const upsert = db.prepare(`
      INSERT INTO procurements (
        pncp_id, agency_name, agency_cnpj, uasg, unit_name, uf, municipality,
        modality, object_description, estimated_value, status, publication_date,
        proposal_deadline, raw_payload, source_type, source_url, collected_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'official', ?, ?)
      ON CONFLICT(pncp_id) DO UPDATE SET
        agency_name = excluded.agency_name,
        agency_cnpj = excluded.agency_cnpj,
        uasg = excluded.uasg,
        unit_name = excluded.unit_name,
        uf = excluded.uf,
        municipality = excluded.municipality,
        modality = excluded.modality,
        object_description = excluded.object_description,
        estimated_value = excluded.estimated_value,
        status = excluded.status,
        publication_date = excluded.publication_date,
        proposal_deadline = excluded.proposal_deadline,
        raw_payload = excluded.raw_payload,
        source_type = 'official',
        source_url = excluded.source_url,
        collected_at = excluded.collected_at
    `);

    for (let page = 1; page <= 1000; page++) {
      const url = new URL(`${baseUrl}/v1/contratacoes/publicacao`);
      url.searchParams.set('dataInicial', windowStart);
      url.searchParams.set('dataFinal', windowEnd);
      url.searchParams.set('pagina', String(page));
      url.searchParams.set('tamanhoPagina', '50');
      if (req.body?.codigoModalidadeContratacao) {
        url.searchParams.set('codigoModalidadeContratacao', String(req.body.codigoModalidadeContratacao));
      }

      const { payload } = await fetchPncpPage(url.toString());
      pages++;
      const records = Array.isArray(payload?.data) ? payload.data : Array.isArray(payload) ? payload : [];
      if (records.length === 0) break;
      received += records.length;

      const transaction = db.transaction((items: any[]) => {
        for (const item of items) {
          const pncpId = item.numeroControlePNCP || item.numeroControlePncp || item.numeroControle || item.id;
          if (!pncpId) {
            ignored++;
            continue;
          }
          const existing = db.prepare('SELECT id FROM procurements WHERE pncp_id = ?').get(String(pncpId));
          const cnpj = String(item.orgaoEntidade?.cnpj || item.cnpjOrgao || item.cnpj || '').replace(/\D/g, '');
          const sequential = item.numeroSequencialPNCP || item.numeroSequencial || item.sequencialCompra;
          const year = item.anoCompra || item.ano || String(windowEnd).slice(0, 4);
          const sourceUrl = cnpj && year && sequential
            ? `${baseUrl}/v1/orgaos/${cnpj}/compras/${year}/${sequential}`
            : `${baseUrl}/v1/contratacoes/publicacao`;

          upsert.run(
            String(pncpId),
            item.orgaoEntidade?.razaoSocial || item.razaoSocialOrgao || item.orgao || null,
            cnpj || null,
            item.unidadeOrgao?.codigoUnidade || item.codigoUnidade || null,
            item.unidadeOrgao?.nomeUnidade || item.nomeUnidade || null,
            item.unidadeOrgao?.ufSigla || item.ufUnidade || item.uf || null,
            item.unidadeOrgao?.municipioNome || item.municipioNome || null,
            item.modalidadeNome || item.modalidade?.nome || null,
            item.objetoCompra || item.objeto || item.descricao || null,
            Number(item.valorTotalEstimado || item.valorEstimado || 0) || 0,
            item.situacaoCompraNome || item.situacaoNome || item.status || null,
            item.dataPublicacaoPncp || item.dataPublicacao || null,
            item.dataAberturaProposta || item.dataEncerramentoProposta || null,
            JSON.stringify(item),
            sourceUrl,
            startedAt,
          );
          if (existing) updated++;
          else inserted++;
        }
      });
      transaction(records);

      const totalPages = Number(payload?.totalPaginas || payload?.totalPages || 0);
      if (totalPages > 0 && page >= totalPages) break;
      if (!totalPages && records.length < 50) break;
    }

    const finishTime = new Date().toISOString();
    const status = errors.length > 0 ? 'concluído com avisos' : 'concluído';
    db.prepare(`
      UPDATE sync_executions
      SET status = ?, finished_at = ?, duration_ms = ?, pages = ?, records_received = ?,
          records_inserted = ?, records_updated = ?, records_ignored = ?, errors = ?, checkpoint = ?
      WHERE id = ?
    `).run(status, finishTime, Date.now() - Date.parse(startedAt), pages, received, inserted, updated, ignored, errors.length ? JSON.stringify(errors) : null, windowEnd, executionId);

    res.json({
      status,
      windowStart,
      windowEnd,
      pages,
      recordsReceived: received,
      recordsInserted: inserted,
      recordsUpdated: updated,
      recordsIgnored: ignored,
      errors,
    });
  } catch (err: any) {
    console.error('PNCP sync error:', err);
    const finishTime = new Date().toISOString();
    db.prepare(`
      UPDATE sync_executions
      SET status = 'falhou', finished_at = ?, duration_ms = ?, pages = ?, records_received = ?,
          records_inserted = ?, records_updated = ?, records_ignored = ?, errors = ?, checkpoint = ?
      WHERE id = ?
    `).run(finishTime, Date.now() - Date.parse(startedAt), pages, received, inserted, updated, ignored, JSON.stringify(['Falha na sincronização com a fonte PNCP.']), windowEnd, executionId);
    res.status(502).json({ status: 'falhou', error: 'Falha na sincronização com o PNCP.' });
  }
});

// 2. Radar Search & List Procurements
app.get('/api/procurements', (req, res) => {
  try {
    const { q, uf, modality, status, min_value, max_value } = req.query;
    const sourceType = DEMO_MODE ? 'demo' : 'official';
    let query = 'SELECT * FROM procurements WHERE source_type = ?';
    const params: any[] = [sourceType];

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
    console.error('Procurement detail error:', err);
    res.status(500).json({ error: 'Não foi possível carregar a oportunidade.' });
  }
});

// 3. Procurement Details with Items
app.get('/api/procurements/:id', (req, res) => {
  try {
    const { id } = req.params;
    const sourceType = DEMO_MODE ? 'demo' : 'official';
    const procurement = db.prepare('SELECT * FROM procurements WHERE id = ? AND source_type = ?').get(id, sourceType);
    if (!procurement) {
      return res.status(404).json({ error: 'Oportunidade não encontrada' });
    }
    const items = db.prepare('SELECT * FROM procurement_items WHERE procurement_id = ?').all(id);
    const context = getAuthenticatedContext(req);
    const tracking = context
      ? db.prepare('SELECT * FROM opportunity_tracking WHERE procurement_id = ? AND organization_id = ?').get(id, context.organizationId)
      : null;

    res.json({
      ...(procurement as any),
      items,
      tracking: tracking || { internal_status: 'Nova', notes: '', assigned_to: '' }
    });
  } catch (err: any) {
    console.error('Procurement detail error:', err);
    res.status(500).json({ error: 'Não foi possível carregar a oportunidade.' });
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
    console.error('Price search error:', err);
    res.status(500).json({ error: 'Não foi possível consultar os preços.' });
  }
});

// 5. Viability Simulation & Calculations
app.post('/api/viability', requireAuth, (req, res) => {
  try {
    const context = (req as express.Request & { auth: { organizationId: string } }).auth;
    const { product_name, acquisition_cost, quantity, freight, taxes_pct, operational_costs, desired_margin_pct } = req.body;
    const result = calculateViability({
      productName: product_name,
      acquisitionCost: Number(acquisition_cost),
      quantity: Number(quantity),
      freight: Number(freight),
      operationalCosts: Number(operational_costs),
      taxesPct: Number(taxes_pct),
      desiredMarginPct: Number(desired_margin_pct),
    });

    const insert = db.prepare(`
      INSERT INTO viability_analyses (organization_id, product_name, acquisition_cost, quantity, freight, taxes_pct, operational_costs, desired_margin_pct, calculated_total_cost, calculated_sale_price, calculated_profit, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);

    const info = insert.run(
      context.organizationId,
      result.productName,
      Number(acquisition_cost),
      Number(quantity),
      Number(freight),
      Number(taxes_pct),
      Number(operational_costs),
      Number(desired_margin_pct),
      result.totalCost,
      result.totalSalePrice,
      result.netProfit
    );

    res.json({
      id: info.lastInsertRowid,
      ...result,
      totalAcquisition: Number(result.totalAcquisition.toFixed(2)),
      unitAcquisition: Number(result.unitAcquisition.toFixed(2)),
      totalFreight: Number(result.totalFreight.toFixed(2)),
      totalOperationalCosts: Number(result.totalOperationalCosts.toFixed(2)),
      totalTaxes: Number(result.totalTaxes.toFixed(2)),
      totalCost: Number(result.totalCost.toFixed(2)),
      totalSalePrice: Number(result.totalSalePrice.toFixed(2)),
      unitSalePrice: Number(result.unitSalePrice.toFixed(2)),
      grossProfit: Number(result.grossProfit.toFixed(2)),
      netProfit: Number(result.netProfit.toFixed(2)),
      grossMarginPct: Number(result.grossMarginPct.toFixed(2)),
      netMarginPct: Number(result.netMarginPct.toFixed(2)),
      minimumSalePrice: Number(result.minimumSalePrice.toFixed(2)),
      marginPct: Number(result.netMarginPct.toFixed(2)),
    });
  } catch (err: any) {
    console.error('Viability error:', err);
    res.status(400).json({ error: 'Dados da simulação inválidos ou erro ao salvar a análise.' });
  }
});

app.get('/api/viability', requireAuth, (req, res) => {
  try {
    const context = (req as express.Request & { auth: { organizationId: string } }).auth;
    const list = db.prepare('SELECT * FROM viability_analyses WHERE organization_id = ? ORDER BY id DESC').all(context.organizationId);
    res.json(list);
  } catch (err: any) {
    console.error('Viability list error:', err);
    res.status(500).json({ error: 'Não foi possível listar as simulações.' });
  }
});

// 6. CRM Opportunity Tracking
app.get('/api/tracking', requireAuth, (req, res) => {
  try {
    const context = (req as express.Request & { auth: { organizationId: string } }).auth;
    const list = db.prepare(`
      SELECT t.*, p.object_description, p.agency_name, p.estimated_value, p.uf, p.proposal_deadline, p.pncp_id 
      FROM opportunity_tracking t
      JOIN procurements p ON t.procurement_id = p.id
      WHERE t.organization_id = ?
      ORDER BY t.updated_at DESC
    `).all(context.organizationId);
    res.json(list);
  } catch (err: any) {
    console.error('Tracking list error:', err);
    res.status(500).json({ error: 'Não foi possível listar o acompanhamento.' });
  }
});

app.post('/api/tracking', requireAuth, (req, res) => {
  try {
    const context = (req as express.Request & { auth: { organizationId: string } }).auth;
    const { procurement_id, internal_status, notes, assigned_to } = req.body;
    
    const stmt = db.prepare(`
      INSERT INTO opportunity_tracking (organization_id, procurement_id, internal_status, notes, assigned_to, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(organization_id, procurement_id) 
      DO UPDATE SET internal_status = excluded.internal_status, notes = excluded.notes, assigned_to = excluded.assigned_to, updated_at = datetime('now')
    `);

    stmt.run(context.organizationId, procurement_id, internal_status || 'Nova', notes || '', assigned_to || 'Equipe Comercial');
    res.json({ success: true });
  } catch (err: any) {
    console.error('Tracking update error:', err);
    res.status(500).json({ error: 'Não foi possível atualizar o acompanhamento.' });
  }
});

// 7. AI Edital Analyzer using Gemini API (@google/genai)
app.post('/api/ai/analyze-edital', requireAuth, requireRole('owner', 'admin'), async (req, res) => {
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
    res.status(500).json({ error: 'Erro ao processar análise com Inteligência Artificial.' });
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
