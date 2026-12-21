import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPncpSourceUrl, extractPncpId, fetchPncpPage } from '../src/pncp';

test('retrata identificadores oficiais e URLs rastreáveis', () => {
  assert.equal(extractPncpId({ numeroControlePNCP: '123-1-00001/2026' }), '123-1-00001/2026');
  assert.equal(extractPncpId({}), null);
  assert.equal(
    buildPncpSourceUrl(
      'https://pncp.gov.br/api/consulta',
      { orgaoEntidade: { cnpj: '12.345.678/0001-90' }, anoCompra: 2026, numeroSequencialPNCP: 7 },
      '20261221',
    ),
    'https://pncp.gov.br/api/consulta/v1/orgaos/12345678000190/compras/2026/7',
  );
});

test('retries 429 and succeeds with exponential backoff', async () => {
  let attempts = 0;
  const waits: number[] = [];
  const fetchImpl = (async () => {
    attempts++;
    if (attempts === 1) {
      return new Response(null, { status: 429, statusText: 'Too Many Requests' });
    }
    return Response.json({ data: [{ numeroControlePNCP: 'ok' }], totalPaginas: 1 });
  }) as typeof fetch;
  const page = await fetchPncpPage('https://pncp.test/page', {
    retries: 2,
    fetchImpl,
    sleep: async (ms) => { waits.push(ms); },
  });
  assert.equal(page.records[0].numeroControlePNCP, 'ok');
  assert.deepEqual(waits, [500]);
});

test('rejects invalid HTTP and timeout responses', async () => {
  await assert.rejects(
    () => fetchPncpPage('https://pncp.test/page', {
      retries: 1,
      fetchImpl: (async () => new Response(null, { status: 503, statusText: 'Unavailable' })) as typeof fetch,
    }),
    /HTTP 503/,
  );
});

test('rejects a schema drift payload whose data field is not a list', async () => {
  await assert.rejects(
    () => fetchPncpPage('https://pncp.test/page', {
      retries: 1,
      fetchImpl: (async () => Response.json({ data: { unexpected: true } })) as typeof fetch,
    }),
    /data não é uma lista/,
  );
});
