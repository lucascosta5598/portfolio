// Lógica do formulário de contato. Sem dependências; `buscar`, `env` e `agora` são injetáveis.

export const LIMITE_CORPO = 10 * 1024;
export const TEMPO_MINIMO_MS = 2500;
const RESEND_URL = 'https://api.resend.com/emails';

const CAMPOS = {
  nome: { min: 2, max: 100, obrigatorio: true },
  email: { min: 6, max: 254, obrigatorio: true },
  empresa: { min: 0, max: 120, obrigatorio: false },
  mensagem: { min: 10, max: 5000, obrigatorio: true },
};
const EMAIL = /^[^\s@<>(),;:\\"[\]]{1,64}@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

/** @param {number} status @param {Record<string, unknown>} corpo @param {Record<string, string>} [extra] */
function json(status, corpo, extra = {}) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extra,
    },
  });
}

/** @param {number} status @param {string} codigo @param {Record<string, string>} [campos] */
const erro = (status, codigo, campos) =>
  json(status, campos ? { ok: false, codigo, campos } : { ok: false, codigo });

/** @param {string} texto */
export function escaparHtml(texto) {
  return texto
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Tira quebras e caracteres de controle. @param {string} texto */
export function umaLinha(texto) {
  return texto.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ').replace(/ {2,}/g, ' ').trim();
}

/** @param {Record<string, unknown>} dados */
export function validar(dados) {
  /** @type {Record<string, string>} */
  const campos = {};
  const valores = { nome: '', email: '', empresa: '', mensagem: '' };

  for (const [nome, regra] of Object.entries(CAMPOS)) {
    const bruto = dados[nome] ?? '';
    if (typeof bruto !== 'string') {
      campos[nome] = 'invalido';
      continue;
    }
    const valor = bruto.trim();
    valores[/** @type {keyof typeof valores} */ (nome)] = valor;
    if (!valor) {
      if (regra.obrigatorio) campos[nome] = 'obrigatorio';
    } else if (valor.length > regra.max) campos[nome] = 'longo';
    else if (nome === 'email' && !EMAIL.test(valor)) campos[nome] = 'invalido';
    else if (valor.length < regra.min) campos[nome] = 'curto';
  }
  return { valores, campos };
}

/** Lê o corpo sem passar do limite; devolve null se estourar. @param {Request} request */
async function lerCorpo(request) {
  if (Number(request.headers.get('content-length')) > LIMITE_CORPO) return null;
  if (!request.body) return '';
  const leitor = request.body.getReader();
  const partes = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.byteLength;
    if (total > LIMITE_CORPO) {
      await leitor.cancel().catch(() => {});
      return null;
    }
    partes.push(value);
  }
  return Buffer.concat(partes).toString('utf8');
}

/** @param {Request} request */
export function mesmaOrigem(request) {
  try {
    const origem = new URL(request.headers.get('origin') ?? '').host;
    return origem === new URL(request.url).host || origem === request.headers.get('host');
  } catch {
    return false;
  }
}

/** @param {{nome: string, email: string, empresa: string, mensagem: string}} v */
export function montarEmail(v) {
  const nome = umaLinha(v.nome);
  const empresa = umaLinha(v.empresa);
  const linhas = [`Nome: ${nome}`, `E-mail: ${v.email}`, ...(empresa ? [`Empresa: ${empresa}`] : [])];
  return {
    subject: `Contato pelo portfólio: ${nome}${empresa ? ` (${empresa})` : ''}`,
    text: `${linhas.join('\n')}\n\n${v.mensagem}`,
    html:
      `<p>${linhas.map(escaparHtml).join('<br>')}</p>` +
      `<p style="white-space:pre-wrap">${escaparHtml(v.mensagem)}</p>`,
  };
}

/**
 * @param {Request} request
 * @param {{
 *   env: Record<string, string | undefined>,
 *   buscar?: typeof fetch,
 *   agora?: () => number,
 *   tempoLimiteMs?: number,
 *   origemPermitida?: (request: Request) => boolean,
 *   registrar?: (texto: string) => void,
 * }} opcoes
 */
export async function tratarContato(request, opcoes) {
  const {
    env,
    buscar = fetch,
    agora = Date.now,
    tempoLimiteMs = 8000,
    origemPermitida = mesmaOrigem,
    registrar = console.error,
  } = opcoes;

  if (request.method !== 'POST') {
    return json(405, { ok: false, codigo: 'metodo_invalido' }, { Allow: 'POST' });
  }
  if (!origemPermitida(request)) return erro(403, 'origem_invalida');
  const tipo = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  if (tipo !== 'application/json') return erro(415, 'tipo_invalido');

  let dados;
  try {
    const corpo = await lerCorpo(request);
    if (corpo === null) return erro(413, 'corpo_grande');
    dados = JSON.parse(corpo);
  } catch {
    return erro(400, 'json_invalido');
  }
  if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return erro(400, 'json_invalido');

  // Robôs recebem a mesma resposta de sucesso, mas nada é enviado.
  if (dados.site) return json(200, { ok: true });

  const { valores, campos } = validar(dados);
  if (!Number.isFinite(dados.inicio)) campos.inicio = 'invalido';
  if (Object.keys(campos).length) return erro(422, 'campos_invalidos', campos);

  // `envio` vem do mesmo relógio que `inicio`. Diferença negativa é relógio errado, não robô.
  const fim = Number.isFinite(dados.envio) ? dados.envio : agora();
  const decorrido = fim - dados.inicio;
  if (decorrido >= 0 && decorrido < TEMPO_MINIMO_MS) return json(200, { ok: true });

  const { RESEND_API_KEY, CONTATO_PARA, CONTATO_DE } = env;
  if (!RESEND_API_KEY || !CONTATO_PARA || !CONTATO_DE) return erro(503, 'nao_configurado');

  // Os registros levam só o motivo da falha, nunca dados da pessoa.
  try {
    const resposta = await buscar(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: CONTATO_DE,
        to: [CONTATO_PARA],
        reply_to: valores.email,
        ...montarEmail(valores),
      }),
      signal: AbortSignal.timeout(tempoLimiteMs),
    });
    if (resposta.ok) return json(200, { ok: true });
    registrar(`contato: provedor respondeu ${resposta.status}`);
    return erro(502, 'falha_envio');
  } catch (e) {
    const esgotou = e instanceof Error && e.name === 'TimeoutError';
    registrar(`contato: ${esgotou ? 'tempo esgotado' : 'falha de rede'}`);
    return esgotou ? erro(504, 'tempo_esgotado') : erro(502, 'falha_envio');
  }
}
