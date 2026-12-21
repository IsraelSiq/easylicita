export interface PncpPageResult {
  records: any[];
  totalPages: number;
  receivedStatus: number;
}

export interface PncpFetchOptions {
  retries?: number;
  timeoutMs?: number;
  baseUrl?: string;
  sleep?: (ms: number) => Promise<void>;
  fetchImpl?: typeof fetch;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function fetchPncpPage(url: string, options: PncpFetchOptions = {}): Promise<PncpPageResult> {
  const retries = options.retries ?? 3;
  const timeoutMs = options.timeoutMs ?? 20_000;
  const sleep = options.sleep ?? delay;
  const fetchImpl = options.fetchImpl ?? fetch;

  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(url, {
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
      const records = Array.isArray(payload?.data)
        ? payload.data
        : Array.isArray(payload?.content)
          ? payload.content
          : Array.isArray(payload)
            ? payload
            : [];
      if (payload !== null && typeof payload === 'object' && records.length === 0 && 'data' in payload && !Array.isArray(payload.data)) {
        throw new Error('Resposta PNCP inválida: data não é uma lista.');
      }
      const totalPages = Number(payload?.totalPaginas || payload?.totalPages || payload?.totalPages || 0);
      return { records, totalPages, receivedStatus: response.status };
    } catch (error: any) {
      if (attempt === retries) {
        throw new Error(error.name === 'AbortError' ? 'Tempo limite ao consultar o PNCP.' : error.message);
      }
      if (error.name === 'AbortError' || error instanceof TypeError) {
        await sleep(500 * 2 ** (attempt - 1));
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  throw new Error('Falha inesperada ao consultar o PNCP.');
}

export function extractPncpId(item: any): string | null {
  const value = item?.numeroControlePNCP
    ?? item?.numeroControlePncp
    ?? item?.numeroControle
    ?? item?.id;
  return value === undefined || value === null || String(value).trim() === '' ? null : String(value);
}

export function buildPncpSourceUrl(baseUrl: string, item: any, windowEnd: string): string {
  const cnpj = String(item?.orgaoEntidade?.cnpj || item?.cnpjOrgao || item?.cnpj || '').replace(/\D/g, '');
  const sequential = item?.numeroSequencialPNCP || item?.numeroSequencial || item?.sequencialCompra;
  const year = item?.anoCompra || item?.ano || windowEnd.slice(0, 4);
  if (cnpj && year && sequential) {
    return `${baseUrl}/v1/orgaos/${cnpj}/compras/${year}/${sequential}`;
  }
  return `${baseUrl}/v1/contratacoes/publicacao`;
}
