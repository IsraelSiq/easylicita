/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Building2, Search, TrendingUp, Calculator, Bookmark, 
  FileText, ShieldCheck, DollarSign, Filter, RefreshCw, 
  ChevronRight, ExternalLink, Sparkles, CheckCircle2, AlertCircle, 
  PieChart as PieChartIcon, MapPin, Calendar, ArrowUpRight, Check, X
} from 'lucide-react';

interface Procurement {
  id: number;
  pncp_id: string;
  agency_name: string;
  agency_cnpj: string;
  uasg: string;
  unit_name: string;
  uf: string;
  municipality: string;
  modality: string;
  object_description: string;
  estimated_value: number;
  status: string;
  publication_date: string;
  proposal_deadline: string;
  items?: ProcurementItem[];
  tracking?: {
    internal_status: string;
    notes: string;
    assigned_to: string;
  };
}

interface ProcurementItem {
  id: number;
  item_number: number;
  description: string;
  quantity: number;
  unit_of_measure: string;
  estimated_unit_price: number;
  estimated_total_price: number;
}

interface PriceObservation {
  id: number;
  product_name: string;
  category: string;
  unit_price: number;
  quantity: number;
  agency_name: string;
  uf: string;
  date: string;
  supplier_name: string;
}

interface DashboardStats {
  totalOpportunities: number;
  openOpportunities: number;
  totalVolumeEst: number;
  byUf: { uf: string; count: number; volume: number }[];
  byCategory: { category: string; count: number }[];
  topAgencies: { agency_name: string; count: number; volume: number }[];
  lastSync: string | null;
  syncStatus: string;
  dataMode: 'official' | 'demo';
  demoMode: boolean;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'radar' | 'pricing' | 'viability' | 'crm' | 'ai'>('dashboard');
  
  // Dashboard state
  const [stats, setStats] = useState<DashboardStats | null>(null);
  
  // Radar state
  const [procurements, setProcurements] = useState<Procurement[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUf, setSelectedUf] = useState('');
  const [selectedModality, setSelectedModality] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedProcurement, setSelectedProcurement] = useState<Procurement | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);

  // Pricing Intelligence state
  const [productQuery, setProductQuery] = useState('Papel A4');
  const [priceData, setPriceData] = useState<{ product: string; count: number; stats: any; observations: PriceObservation[] } | null>(null);

  // Viability Simulator state
  const [simProduct, setSimProduct] = useState('Papel A4 75g/m² (Pacote 500fls)');
  const [simCost, setSimCost] = useState('22.50');
  const [simQty, setSimQty] = useState('50000');
  const [simFreight, setSimFreight] = useState('3500.00');
  const [simTaxes, setSimTaxes] = useState('10.5');
  const [simOps, setSimOps] = useState('1200.00');
  const [simMargin, setSimMargin] = useState('18');
  const [viabilityResult, setViabilityResult] = useState<any>(null);

  // CRM state
  const [crmList, setCrmList] = useState<any[]>([]);

  // AI Edital state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [editalTextSample, setEditalTextSample] = useState('');

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);
  const [syncLoading, setSyncLoading] = useState(false);
  const [authState, setAuthState] = useState<{ user: any; organization: any } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authOrganization, setAuthOrganization] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    fetchStats();
    fetchProcurements();
    fetchPrices();
    fetchAuth();
  }, []);

  const fetchAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) {
        setAuthState(null);
        setCrmList([]);
        return;
      }
      setAuthState(await res.json());
      await fetchCrm();
    } catch {
      setAuthState(null);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = authMode === 'login'
        ? { email: authEmail, password: authPassword }
        : { email: authEmail, password: authPassword, name: authName, organizationName: authOrganization };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Não foi possível autenticar.');
        return;
      }
      setAuthState(data);
      setAuthOpen(false);
      setAuthPassword('');
      await Promise.all([fetchCrm(), fetchStats(), fetchProcurements()]);
      showToast(authMode === 'login' ? 'Sessão iniciada.' : 'Organização criada.');
    } catch {
      showToast('Erro de conexão ao autenticar.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthState(null);
    setCrmList([]);
    showToast('Sessão encerrada.');
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/stats');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSyncPncp = async () => {
    setSyncLoading(true);
    try {
      const res = await fetch('/api/sync/pncp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: true })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Falha ao sincronizar o PNCP.');
        await fetchStats();
        return;
      }
      await Promise.all([fetchStats(), fetchProcurements()]);
      showToast(`Sincronização concluída: ${data.recordsReceived} registro(s).`);
    } catch (err) {
      console.error(err);
      showToast('Falha de conexão ao iniciar a sincronização.');
      await fetchStats();
    } finally {
      setSyncLoading(false);
    }
  };

  const fetchProcurements = async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('q', searchQuery);
      if (selectedUf) params.append('uf', selectedUf);
      if (selectedModality) params.append('modality', selectedModality);
      if (selectedStatus) params.append('status', selectedStatus);

      const res = await fetch(`/api/procurements?${params.toString()}`);
      const data = await res.json();
      setProcurements(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPrices = async () => {
    try {
      const res = await fetch(`/api/products/search?q=${encodeURIComponent(productQuery)}`);
      const data = await res.json();
      setPriceData(data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchCrm = async () => {
    try {
      const res = await fetch('/api/tracking');
      if (!res.ok) {
        setCrmList([]);
        return;
      }
      const data = await res.json();
      setCrmList(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchProcurements();
  };

  const handleSimulateViability = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch('/api/viability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product_name: simProduct,
          acquisition_cost: Number(simCost),
          quantity: Number(simQty),
          freight: Number(simFreight),
          taxes_pct: Number(simTaxes),
          operational_costs: Number(simOps),
          desired_margin_pct: Number(simMargin)
        })
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Dados da simulação inválidos.');
        return;
      }
      setViabilityResult(data);
      showToast('Simulação financeira calculada com sucesso.');
    } catch (err) {
      console.error(err);
      showToast('Erro ao calcular simulação.');
    }
  };

  const handleUpdateCrm = async (procurementId: number, status: string, notes: string) => {
    try {
      await fetch('/api/tracking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          procurement_id: procurementId,
          internal_status: status,
          notes: notes,
          assigned_to: 'Equipe Comercial'
        })
      });
      fetchCrm();
      showToast('Status CRM atualizado com sucesso.');
    } catch (err) {
      console.error(err);
    }
  };

  const handleAiAnalyze = async () => {
    if (!selectedProcurement) return;
    setAiLoading(true);
    setAiAnalysis(null);
    try {
      const res = await fetch('/api/ai/analyze-edital', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          objectDescription: selectedProcurement.object_description,
          editalText: editalTextSample || selectedProcurement.object_description
        })
      });
      const data = await res.json();
      if (data.error) {
        showToast(data.error);
      } else {
        setAiAnalysis(data);
        showToast('Análise de edital concluída com Inteligência Artificial.');
      }
    } catch (err: any) {
      console.error(err);
      showToast('Erro ao comunicar com o serviço de IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val);
  };

  const toggleFavorite = (id: number) => {
    if (favorites.includes(id)) {
      setFavorites(favorites.filter(f => f !== id));
      showToast('Removido dos favoritos.');
    } else {
      setFavorites([...favorites, id]);
      showToast('Adicionado aos favoritos.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-blue-600 selection:text-white">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-slate-700 text-slate-100 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <Sparkles className="w-5 h-5 text-blue-400 shrink-0" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-6 py-4 flex items-center justify-between gap-8">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-lg shadow-blue-500/20">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-lg font-bold tracking-tight text-white block leading-tight">LICITA INTELLIGENCE</span>
            <span className="text-xs text-slate-400 font-medium">Plataforma Nacional de Compras Públicas</span>
          </div>
        </div>

        <nav className="hidden lg:flex items-center gap-1 bg-slate-950/60 p-1.5 rounded-xl border border-slate-800 text-sm font-medium text-slate-400">
          <button 
            onClick={() => setActiveTab('dashboard')} 
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 text-white shadow-md' : 'hover:text-white hover:bg-slate-900'}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActiveTab('radar')} 
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'radar' ? 'bg-blue-600 text-white shadow-md' : 'hover:text-white hover:bg-slate-900'}`}
          >
            Radar de Oportunidades
          </button>
          <button 
            onClick={() => setActiveTab('pricing')} 
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'pricing' ? 'bg-blue-600 text-white shadow-md' : 'hover:text-white hover:bg-slate-900'}`}
          >
            Inteligência de Preços
          </button>
          <button 
            onClick={() => setActiveTab('viability')} 
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'viability' ? 'bg-blue-600 text-white shadow-md' : 'hover:text-white hover:bg-slate-900'}`}
          >
            Simulador Comercial
          </button>
          <button 
            onClick={() => setActiveTab('crm')} 
            className={`px-4 py-2 rounded-lg transition-all ${activeTab === 'crm' ? 'bg-blue-600 text-white shadow-md' : 'hover:text-white hover:bg-slate-900'}`}
          >
            Gestão de Oportunidades ({crmList.length})
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button 
            onClick={handleSyncPncp}
            disabled={syncLoading}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-lg border border-slate-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{syncLoading ? 'Sincronizando...' : 'Sincronizar PNCP'}</span>
          </button>
          {authState ? (
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 text-xs font-semibold text-slate-300 bg-slate-950 hover:bg-slate-800 rounded-lg border border-slate-700"
            >
              {authState.organization.name}
            </button>
          ) : (
            <button
              onClick={() => setAuthOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg"
            >
              Entrar
            </button>
          )}
        </div>
      </header>

      {authOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
          <form onSubmit={handleAuthSubmit} className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">{authMode === 'login' ? 'Entrar' : 'Criar conta'}</h2>
              <button type="button" onClick={() => setAuthOpen(false)} className="text-slate-400 hover:text-white">Fechar</button>
            </div>
            {authMode === 'register' && (
              <div className="mb-3 grid grid-cols-1 gap-3">
                <input value={authName} onChange={e => setAuthName(e.target.value)} placeholder="Seu nome" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
                <input value={authOrganization} onChange={e => setAuthOrganization(e.target.value)} placeholder="Nome da organização" className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </div>
            )}
            <input type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} placeholder="E-mail" className="mb-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <input type="password" value={authPassword} onChange={e => setAuthPassword(e.target.value)} placeholder="Senha (mínimo 8 caracteres)" className="mb-4 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
            <button type="submit" className="w-full rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white hover:bg-blue-500">
              {authMode === 'login' ? 'Entrar' : 'Criar organização'}
            </button>
            <button type="button" onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')} className="mt-3 w-full text-center text-xs text-slate-400 hover:text-white">
              {authMode === 'login' ? 'Criar uma conta' : 'Já tenho uma conta'}
            </button>
          </form>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {stats?.demoMode && (
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Modo demonstração.</strong> Os registros exibidos são dados fictícios e nunca devem ser tratados como contratações oficiais.
            </span>
          </div>
        )}
        
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && stats && (
          <div className="space-y-8 animate-in fade-in">
            {/* Top KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Oportunidades</span>
                  <FileText className="w-5 h-5 text-blue-500" />
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tracking-tight text-white">{stats.totalOpportunities}</span>
                  <span className="text-xs text-emerald-400 font-semibold">+12% este mês</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Registros oficiais indexados do PNCP</p>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Oportunidades Abertas</span>
                  <TrendingUp className="w-5 h-5 text-emerald-500" />
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tracking-tight text-emerald-400">{stats.openOpportunities}</span>
                  <span className="text-xs text-slate-400">Recebendo propostas</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Prontas para participação</p>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Volume Financeiro Estimado</span>
                  <DollarSign className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-mono tracking-tight text-white">{formatBRL(stats.totalVolumeEst)}</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Soma dos editais vigentes</p>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Última Sincronização</span>
                  <RefreshCw className="w-5 h-5 text-blue-400" />
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-lg font-bold font-mono tracking-tight text-white">
                    {stats.lastSync ? new Date(stats.lastSync).toLocaleString('pt-BR') : 'Ainda não realizada'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 capitalize">{stats.syncStatus}</p>
              </div>
            </div>

            {/* Grid Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Top Agencies */}
              <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Principais Órgãos Compradores</h3>
                    <p className="text-xs text-slate-400">Entidades com maior volume financeiro em licitações</p>
                  </div>
                  <Building2 className="w-5 h-5 text-slate-500" />
                </div>
                <div className="space-y-4">
                  {stats.topAgencies.map((agency, idx) => (
                    <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <div>
                        <h4 className="text-sm font-medium text-white">{agency.agency_name}</h4>
                        <span className="text-xs text-slate-400">{agency.count} licitação(ões) registrada(s)</span>
                      </div>
                      <div className="text-right font-mono font-semibold text-emerald-400">
                        {formatBRL(agency.volume)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* UF Distribution */}
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-lg font-semibold text-white">Distribuição por Estado (UF)</h3>
                    <p className="text-xs text-slate-400">Volume de contratações por região</p>
                  </div>
                  <MapPin className="w-5 h-5 text-slate-500" />
                </div>
                <div className="space-y-3">
                  {stats.byUf.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-950/50 border border-slate-800/80">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-lg bg-blue-600/20 text-blue-400 font-bold flex items-center justify-center text-xs">{item.uf}</span>
                        <span className="text-sm text-slate-300">{item.count} oportunidade(s)</span>
                      </div>
                      <span className="text-xs font-mono font-medium text-slate-400">{formatBRL(item.volume)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: RADAR DE OPORTUNIDADES */}
        {activeTab === 'radar' && (
          <div className="space-y-6 animate-in fade-in">
            {/* Search & Filter Bar */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2 relative">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Buscar por objeto, palavra-chave ou órgão..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <select 
                    value={selectedUf}
                    onChange={(e) => setSelectedUf(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Todos os Estados (UF)</option>
                    <option value="DF">Distrito Federal (DF)</option>
                    <option value="SP">São Paulo (SP)</option>
                    <option value="RJ">Rio de Janeiro (RJ)</option>
                    <option value="PR">Paraná (PR)</option>
                    <option value="MG">Minas Gerais (MG)</option>
                  </select>
                </div>
                <div>
                  <select 
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Todas as Situações</option>
                    <option value="Em Andamento">Em Andamento</option>
                    <option value="Homologado">Homologado</option>
                  </select>
                </div>
                <div>
                  <button 
                    type="submit" 
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-2.5 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-sm shadow-lg shadow-blue-600/20"
                  >
                    <Search className="w-4 h-4" />
                    <span>Filtrar Radar</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Procurements List */}
            <div className="space-y-4">
              {procurements.map((proc) => (
                <div key={proc.id} className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-400 font-semibold">{proc.modality}</span>
                      <span>·</span>
                      <span>{proc.agency_name}</span>
                      <span>·</span>
                      <span className="font-mono text-slate-300">{proc.uf} / {proc.municipality}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white leading-snug">{proc.object_description}</h3>
                    <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                      <span>PNCP: <strong className="font-mono text-slate-300">{proc.pncp_id}</strong></span>
                      <span>·</span>
                      <span>Publicação: {proc.publication_date}</span>
                      <span>·</span>
                      <span className="text-emerald-400 font-medium">Prazo: {proc.proposal_deadline ? new Date(proc.proposal_deadline).toLocaleString('pt-BR') : 'Não informado'}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-800">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Valor Estimado</span>
                      <span className="text-lg font-mono font-bold text-emerald-400">{formatBRL(proc.estimated_value)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => toggleFavorite(proc.id)}
                        className={`p-2.5 rounded-xl border transition-colors ${favorites.includes(proc.id) ? 'bg-amber-500/20 border-amber-500/50 text-amber-400' : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'}`}
                      >
                        <Bookmark className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={async () => {
                          const res = await fetch(`/api/procurements/${proc.id}`);
                          const data = await res.json();
                          setSelectedProcurement(data);
                        }}
                        className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl border border-slate-700 transition-colors flex items-center gap-1.5"
                      >
                        <span>Detalhes</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {procurements.length === 0 && (
                <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl">
                  <AlertCircle className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                  <h3 className="text-base font-medium text-white">Nenhuma oportunidade encontrada</h3>
                  <p className="text-xs text-slate-400 mt-1">Tente ajustar os filtros da pesquisa.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: PRICING INTELLIGENCE */}
        {activeTab === 'pricing' && (
          <div className="space-y-6 animate-in fade-in">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-2">Inteligência de Produtos e Preços Históricos</h3>
              <p className="text-xs text-slate-400 mb-6">Pesquise o histórico de preços praticados pelo governo em licitações anteriores para balizar sua proposta.</p>
              
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={productQuery}
                    onChange={(e) => setProductQuery(e.target.value)}
                    placeholder="Ex: Papel A4, Notebook i7, Cadeira Ergonômica..." 
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button 
                  onClick={fetchPrices}
                  className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm rounded-xl transition-colors shadow-lg shadow-blue-600/20"
                >
                  Analisar Preços
                </button>
              </div>
            </div>

            {priceData && priceData.stats && (
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Menor Preço</span>
                  <span className="text-xl font-mono font-bold text-emerald-400 mt-2 block">{formatBRL(priceData.stats.min)}</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Maior Preço</span>
                  <span className="text-xl font-mono font-bold text-amber-400 mt-2 block">{formatBRL(priceData.stats.max)}</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Preço Médio</span>
                  <span className="text-xl font-mono font-bold text-blue-400 mt-2 block">{formatBRL(priceData.stats.avg)}</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Mediana</span>
                  <span className="text-xl font-mono font-bold text-indigo-400 mt-2 block">{formatBRL(priceData.stats.median)}</span>
                </div>
                <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 text-center">
                  <span className="text-xs text-slate-400 uppercase tracking-wider block">Amostras Analisadas</span>
                  <span className="text-xl font-mono font-bold text-white mt-2 block">{priceData.count}</span>
                </div>
              </div>
            )}

            {priceData && priceData.observations.length > 0 && (
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
                <h4 className="text-sm font-semibold text-white mb-4">Registros Históricos de Contratações</h4>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold">
                        <th className="pb-3">Produto / Especificação</th>
                        <th className="pb-3">Órgão Comprador</th>
                        <th className="pb-3">UF</th>
                        <th className="pb-3">Fornecedor Vencedor</th>
                        <th className="pb-3 text-right">Preço Unitário</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {priceData.observations.map((obs) => (
                        <tr key={obs.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-4 text-white font-semibold">{obs.product_name}</td>
                          <td className="py-4 text-slate-300">{obs.agency_name}</td>
                          <td className="py-4 text-slate-300">{obs.uf}</td>
                          <td className="py-4 text-slate-300">{obs.supplier_name}</td>
                          <td className="py-4 text-right font-mono text-emerald-400 font-bold">{formatBRL(obs.unit_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: VIABILITY SIMULATOR */}
        {activeTab === 'viability' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-6">
                <Calculator className="w-6 h-6 text-blue-500" />
                <div>
                  <h3 className="text-lg font-semibold text-white">Simulador de Viabilidade Comercial</h3>
                  <p className="text-xs text-slate-400">Calcule custos, margens e preço mínimo de venda para disputas públicas.</p>
                </div>
              </div>

              <form onSubmit={handleSimulateViability} className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1.5">Produto / Serviço</label>
                  <input 
                    type="text" 
                    value={simProduct} 
                    onChange={e => setSimProduct(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-blue-500" 
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">Custo de Aquisição Unitário (R$)</label>
                    <input 
                      type="number" step="0.01" 
                      value={simCost} 
                      onChange={e => setSimCost(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">Quantidade</label>
                    <input 
                      type="number" 
                      value={simQty} 
                      onChange={e => setSimQty(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">Frete Total (R$)</label>
                    <input 
                      type="number" step="0.01" 
                      value={simFreight} 
                      onChange={e => setSimFreight(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">Tributos (%)</label>
                    <input 
                      type="number" step="0.1" 
                      value={simTaxes} 
                      onChange={e => setSimTaxes(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-300 block mb-1.5">Margem Desejada (%)</label>
                    <input 
                      type="number" step="0.1" 
                      value={simMargin} 
                      onChange={e => setSimMargin(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500" 
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-300 block mb-1.5">Custos Operacionais Variáveis (R$)</label>
                  <input 
                    type="number" step="0.01" 
                    value={simOps} 
                    onChange={e => setSimOps(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500" 
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full mt-4 bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl transition-colors text-sm shadow-lg shadow-blue-600/20"
                >
                  Calcular Viabilidade e Preço de Venda
                </button>
              </form>
            </div>

            {/* Results Panel */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-semibold text-white mb-2">Resultado da Simulação</h3>
                <p className="text-xs text-slate-400 mb-6">Demonstrativo financeiro projetado para o edital.</p>

                {viabilityResult ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-sm text-slate-300">Custo Total da Operação</span>
                      <span className="text-base font-mono font-bold text-white">{formatBRL(viabilityResult.totalAcquisition)}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-sm text-slate-300">Preço de Venda Sugerido (Total)</span>
                      <span className="text-lg font-mono font-bold text-emerald-400">{formatBRL(viabilityResult.totalSalePrice)}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-sm text-slate-300">Preço Unitário Recomendado</span>
                      <span className="text-base font-mono font-bold text-blue-400">{formatBRL(viabilityResult.unitSalePrice)}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-sm text-slate-300">Lucro Bruto Estimado</span>
                      <span className="text-base font-mono font-bold text-indigo-400">{formatBRL(viabilityResult.grossProfit)} ({viabilityResult.grossMarginPct}%)</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-sm text-slate-300">Lucro Líquido Estimado</span>
                      <span className="text-base font-mono font-bold text-emerald-400">{formatBRL(viabilityResult.netProfit)} ({viabilityResult.netMarginPct}%)</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 flex items-center justify-between">
                      <span className="text-sm text-slate-300">Tributos Estimados</span>
                      <span className="text-base font-mono font-bold text-amber-400">{formatBRL(viabilityResult.totalTaxes)}</span>
                    </div>
                    <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                      <p className="text-xs text-slate-400">
                        Margem líquida desejada calculada sobre a receita. Tributos são hipóteses informadas pelo usuário, não garantias fiscais.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-20 text-slate-500">
                    <Calculator className="w-12 h-12 mx-auto mb-3 opacity-40" />
                    <p className="text-sm">Preencha os dados e clique em Calcular para visualizar o resultado financeiro.</p>
                  </div>
                )}
              </div>

              <div className="mt-6 p-4 rounded-xl bg-blue-600/10 border border-blue-500/20 text-xs text-blue-300 leading-relaxed">
                <strong>Análise de Risco:</strong> O modelo aplica margem líquida considerando tributos sobre faturamento e despesas operacionais informadas. Certifique-se de validar alíquotas do Simples Nacional ou Lucro Presumido.
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: CRM PIPELINE */}
        {activeTab === 'crm' && (
          <div className="space-y-6 animate-in fade-in">
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-2">Gestão de Oportunidades e CRM</h3>
              <p className="text-xs text-slate-400">Acompanhe o status interno de participação em licitações.</p>
            </div>

            <div className="space-y-4">
              {crmList.map((item) => (
                <div key={item.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="px-2.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-400 font-semibold">{item.internal_status}</span>
                      <span>·</span>
                      <span className="text-slate-400">{item.agency_name}</span>
                    </div>
                    <h4 className="text-base font-semibold text-white">{item.object_description}</h4>
                    <p className="text-xs text-slate-400">Notas: {item.notes || 'Nenhuma observação registrada.'}</p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 w-full md:w-auto justify-between border-t md:border-t-0 pt-4 md:pt-0 border-slate-800">
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Estimado</span>
                      <span className="font-mono font-bold text-emerald-400">{formatBRL(item.estimated_value)}</span>
                    </div>
                    <select 
                      value={item.internal_status}
                      onChange={(e) => handleUpdateCrm(item.procurement_id, e.target.value, item.notes)}
                      className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="Nova">Nova</option>
                      <option value="Em Análise">Em Análise</option>
                      <option value="Aprovada">Aprovada</option>
                      <option value="Participando">Participando</option>
                      <option value="Vencida">Vencida</option>
                      <option value="Perdida">Perdida</option>
                    </select>
                  </div>
                </div>
              ))}
              {crmList.length === 0 && (
                <div className="text-center py-16 bg-slate-900/40 border border-slate-800 rounded-2xl">
                  <Bookmark className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                  <h3 className="text-base font-medium text-white">Nenhuma oportunidade no CRM</h3>
                  <p className="text-xs text-slate-400 mt-1">Adicione oportunidades do Radar para gerenciar seu pipeline.</p>
                </div>
              )}
            </div>
          </div>
        )}

      </main>

      {/* PROCUREMENT DETAILS & AI EDITAL MODAL */}
      {selectedProcurement && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-8 space-y-6 shadow-2xl relative">
            <button 
              onClick={() => { setSelectedProcurement(null); setAiAnalysis(null); }}
              className="absolute top-6 right-6 p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="px-2.5 py-0.5 rounded-md bg-blue-500/10 text-blue-400 font-semibold">{selectedProcurement.modality}</span>
                <span>·</span>
                <span>{selectedProcurement.agency_name}</span>
                <span>·</span>
                <span className="font-mono text-slate-300">{selectedProcurement.uf} / {selectedProcurement.municipality}</span>
              </div>
              <h2 className="text-xl font-bold text-white">{selectedProcurement.object_description}</h2>
              <p className="text-xs text-slate-400 font-mono">PNCP ID: {selectedProcurement.pncp_id} | UASG: {selectedProcurement.uasg}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs text-slate-400 block">Valor Estimado Total</span>
                <span className="text-lg font-mono font-bold text-emerald-400 mt-1 block">{formatBRL(selectedProcurement.estimated_value)}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs text-slate-400 block">Data de Publicação</span>
                <span className="text-base font-semibold text-white mt-1 block">{selectedProcurement.publication_date}</span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <span className="text-xs text-slate-400 block">Prazo de Propostas</span>
                <span className="text-base font-semibold text-emerald-400 mt-1 block">
                  {selectedProcurement.proposal_deadline ? new Date(selectedProcurement.proposal_deadline).toLocaleString('pt-BR') : 'Aberto'}
                </span>
              </div>
            </div>

            {/* Items Table */}
            {selectedProcurement.items && selectedProcurement.items.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-white">Itens da Licitação</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400 font-semibold">
                        <th className="pb-2">Item</th>
                        <th className="pb-2">Descrição</th>
                        <th className="pb-2">Qtd</th>
                        <th className="pb-2 text-right">Preço Unit. Est.</th>
                        <th className="pb-2 text-right">Total Est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {selectedProcurement.items.map((it) => (
                        <tr key={it.id}>
                          <td className="py-3 font-mono text-slate-400">{it.item_number}</td>
                          <td className="py-3 text-white font-medium">{it.description}</td>
                          <td className="py-3 text-slate-300">{it.quantity} {it.unit_of_measure}</td>
                          <td className="py-3 text-right font-mono text-slate-300">{formatBRL(it.estimated_unit_price)}</td>
                          <td className="py-3 text-right font-mono text-emerald-400 font-bold">{formatBRL(it.estimated_total_price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* AI Edital Analyzer Section */}
            <div className="border-t border-slate-800 pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-blue-400" />
                  <h3 className="text-base font-semibold text-white">Análise Inteligente de Edital (Licita AI)</h3>
                </div>
                <button 
                  onClick={handleAiAnalyze}
                  disabled={aiLoading}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-blue-600/20 transition-all flex items-center gap-2"
                >
                  {aiLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{aiLoading ? 'Analisando Edital...' : 'Executar Análise com Gemini'}</span>
                </button>
              </div>

              {aiAnalysis && (
                <div className="bg-slate-950/80 border border-blue-500/30 rounded-2xl p-6 space-y-4 animate-in fade-in">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-1">Resumo Executivo</h4>
                    <p className="text-sm text-slate-200">{aiAnalysis.resumoExecutivo}</p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">Exigências Técnicas</h4>
                      <ul className="space-y-1 text-xs text-slate-300 list-disc list-inside">
                        {aiAnalysis.exigenciasTecnicas?.map((req: string, i: number) => (
                          <li key={i}>{req}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-blue-400 mb-2">Riscos Potenciais</h4>
                      <ul className="space-y-1 text-xs text-amber-300 list-disc list-inside">
                        {aiAnalysis.riscosPotenciais?.map((risk: string, i: number) => (
                          <li key={i}>{risk}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="p-4 rounded-xl bg-blue-600/10 border border-blue-500/20 flex items-center justify-between">
                    <div>
                      <span className="text-xs text-slate-400 block">Recomendação Estratégica</span>
                      <span className="text-sm font-medium text-white">{aiAnalysis.recomendacaoEstrategica}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-slate-400 block">Preço Sugerido</span>
                      <span className="text-sm font-mono font-bold text-emerald-400">{aiAnalysis.precoSugeridoMargemSeguranca}</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="border-t border-slate-800 pt-6 flex items-center justify-between">
              <button 
                onClick={() => {
                  handleUpdateCrm(selectedProcurement.id, 'Em Análise', 'Importado do Radar via Detalhes');
                  showToast('Oportunidade adicionada ao seu CRM interno.');
                }}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                Adicionar ao Meu CRM
              </button>
              <button 
                onClick={() => setSelectedProcurement(null)}
                className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-lg shadow-blue-600/20"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
