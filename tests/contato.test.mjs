import assert from 'node:assert/strict';
import { test } from 'node:test';
import { tratarContato } from '../netlify/functions/lib/contato.mjs';
import funcao, { config } from '../netlify/functions/contato.mts';

const AGORA = 1_800_000_000_000;
const ENV = { RESEND_API_KEY: 'chave-teste', CONTATO_PARA: 'dono@example.test', CONTATO_DE: 'Site <site@example.test>' };
const BASE = {
  nome: 'Ana Souza',
  email: 'ana@empresa.com.br',
  empresa: 'Empresa X',
  mensagem: 'Olá, gostei do seu trabalho.',
  site: '',
  inicio: AGORA - 20_000,
};

async function enviar(dados = {}, { corpo, headers, method = 'POST', ...opcoes } = {}) {
  const chamadas = [];
  const registros = [];
  const request = new Request('https://site.test/api/contato', {
    method,
    headers: { origin: 'https://site.test', 'content-type': 'application/json', ...headers },
    body: method === 'GET' ? undefined : (corpo ?? JSON.stringify({ ...BASE, ...dados })),
  });
  if (headers?.origin === null) request.headers.delete('origin');
  const resposta = await tratarContato(request, {
    env: ENV,
    agora: () => AGORA,
    registrar: (t) => registros.push(t),
    ...opcoes,
    buscar: async (url, init) => {
      chamadas.push({ url, init, email: JSON.parse(init.body) });
      return opcoes.buscar ? opcoes.buscar(url, init) : new Response('{"id":"1"}');
    },
  });
  return { status: resposta.status, json: await resposta.json(), chamadas, registros };
}

test('envia a mensagem', async () => {
  const r = await enviar();
  assert.equal(r.status, 200);
  assert.deepEqual(r.json, { ok: true });
  assert.equal(r.chamadas.length, 1);
  const { url, init, email } = r.chamadas[0];
  assert.equal(url, 'https://api.resend.com/emails');
  assert.equal(init.headers.Authorization, 'Bearer chave-teste');
  assert.equal(email.reply_to, BASE.email);
  assert.deepEqual(email.to, [ENV.CONTATO_PARA]);
  assert.equal(email.from, ENV.CONTATO_DE);
  assert.ok(email.text.includes(BASE.mensagem));
});

test('empresa é opcional', async () => {
  assert.equal((await enviar({ empresa: undefined })).status, 200);
});

for (const [campo, valor, motivo] of [
  ['nome', '', 'obrigatorio'],
  ['nome', '   ', 'obrigatorio'],
  ['nome', 'A', 'curto'],
  ['nome', 'a'.repeat(101), 'longo'],
  ['nome', { a: 1 }, 'invalido'],
  ['email', undefined, 'obrigatorio'],
  ['email', 'sem-arroba', 'invalido'],
  ['email', 'a@semponto', 'invalido'],
  ['email', 'a@b.com, c@d.com', 'invalido'],
  ['email', `a@${'b'.repeat(260)}.com`, 'longo'],
  ['empresa', 'e'.repeat(121), 'longo'],
  ['mensagem', '', 'obrigatorio'],
  ['mensagem', 'oi', 'curto'],
  ['mensagem', 'm'.repeat(5001), 'longo'],
  ['inicio', undefined, 'invalido'],
  ['inicio', 'ontem', 'invalido'],
]) {
  test(`recusa ${campo} ${motivo}: ${String(JSON.stringify(valor)).slice(0, 24)}`, async () => {
    const r = await enviar({ [campo]: valor });
    assert.equal(r.status, 422);
    assert.deepEqual(r.json, { ok: false, codigo: 'campos_invalidos', campos: { [campo]: motivo } });
    assert.equal(r.chamadas.length, 0);
  });
}

test('honeypot e envio rápido demais fingem sucesso sem enviar', async () => {
  for (const dados of [
    { site: 'http://spam.test' },
    { inicio: AGORA - 2499 },
    { inicio: 1000, envio: 2000 },
  ]) {
    const r = await enviar(dados);
    assert.equal(r.status, 200);
    assert.deepEqual(r.json, { ok: true });
    assert.equal(r.chamadas.length, 0);
  }
});

test('relógio errado do visitante não descarta a mensagem', async () => {
  assert.equal((await enviar({ inicio: AGORA + 60_000 })).chamadas.length, 1);
  assert.equal((await enviar({ inicio: AGORA - 1000, envio: AGORA + 9000 })).chamadas.length, 1);
});

test('falta de qualquer variável devolve 503', async () => {
  for (const nome of Object.keys(ENV)) {
    const r = await enviar({}, { env: { ...ENV, [nome]: undefined } });
    assert.equal(r.status, 503);
    assert.deepEqual(r.json, { ok: false, codigo: 'nao_configurado' });
    assert.equal(r.chamadas.length, 0);
  }
});

test('falhas do provedor não vazam dados nos registros', async () => {
  const recusa = await enviar({}, { buscar: async () => new Response(BASE.email, { status: 422 }) });
  assert.equal(recusa.status, 502);
  assert.equal(recusa.json.codigo, 'falha_envio');
  const rede = await enviar({}, { buscar: async () => { throw new TypeError(BASE.mensagem); } });
  assert.equal(rede.status, 502);
  const registros = [...recusa.registros, ...rede.registros];
  assert.equal(registros.length, 2);
  for (const dado of [BASE.email, BASE.nome, BASE.mensagem, ENV.CONTATO_PARA]) {
    assert.ok(!registros.join().includes(dado));
  }
});

test('provedor lento é interrompido', async () => {
  const r = await enviar({}, {
    tempoLimiteMs: 30,
    buscar: (_url, { signal }) => new Promise((resolve, reject) => {
      const espera = setTimeout(() => resolve(new Response('{}')), 2000);
      signal.addEventListener('abort', () => { clearTimeout(espera); reject(signal.reason); });
    }),
  });
  assert.equal(r.status, 504);
  assert.equal(r.json.codigo, 'tempo_esgotado');
});

test('quebra de linha não injeta cabeçalhos', async () => {
  const r = await enviar({ nome: 'Ana\r\nBcc: x@y.com', empresa: 'X\nCc: z@y.com' });
  assert.equal(r.status, 200);
  assert.doesNotMatch(r.chamadas[0].email.subject, /[\r\n]/);
  const email = await enviar({ email: 'a@b.com\r\nBcc: x@y.com' });
  assert.equal(email.json.campos.email, 'invalido');
});

test('escapa HTML', async () => {
  const r = await enviar({ nome: '<b>Ana</b>', mensagem: '<script>alert("1")</script> & \'fim\'' });
  const { html } = r.chamadas[0].email;
  assert.doesNotMatch(html, /<script|<b>/);
  assert.ok(html.includes('&lt;script&gt;alert(&quot;1&quot;)&lt;/script&gt; &amp; &#39;fim&#39;'));
});

test('recusa origem de fora ou ausente', async () => {
  for (const origin of ['https://outro.test', 'https://site.test.outro.test', 'null', null]) {
    const r = await enviar({}, { headers: { origin } });
    assert.equal(r.status, 403, String(origin));
    assert.equal(r.json.codigo, 'origem_invalida');
    assert.equal(r.chamadas.length, 0);
  }
});

test('recusa método, tipo, tamanho e JSON errados', async () => {
  assert.equal((await enviar({}, { method: 'GET' })).status, 405);
  assert.equal((await enviar({}, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await enviar({}, { corpo: `"${'x'.repeat(10 * 1024)}"` })).status, 413);
  for (const corpo of ['{', 'null', '[]', '"a"', '']) {
    assert.equal((await enviar({}, { corpo })).json.codigo, 'json_invalido');
  }
});

test('a função da Netlify carrega e usa a mesma lógica', async () => {
  assert.equal(config.path, '/api/contato');
  const r = await funcao(new Request('https://site.test/api/contato', { method: 'POST' }));
  assert.equal(r.status, 403);
});
