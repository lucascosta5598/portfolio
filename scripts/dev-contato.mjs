// Servidor local do contato: mesma lógica da produção, com envio de mentira.
// Uso: node scripts/dev-contato.mjs (outra porta: variável CONTATO_PORTA)
import { createServer } from 'node:http';
import { LIMITE_CORPO, tratarContato } from '../netlify/functions/lib/contato.mjs';

const PORTA = Number(process.env.CONTATO_PORTA) || 8788;
const ENV = { RESEND_API_KEY: 'local', CONTATO_PARA: 'para@example.test', CONTATO_DE: 'de@example.test' };

const buscarFalso = async () => {
  console.log('mensagem recebida');
  return new Response('{}', { status: 200 });
};

// O proxy do Astro pode trocar o Host, então aqui vale qualquer origem da própria máquina.
function origemLocal(request) {
  try {
    return ['localhost', '127.0.0.1', '[::1]'].includes(new URL(request.headers.get('origin')).hostname);
  } catch {
    return false;
  }
}

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://127.0.0.1:${PORTA}`);
    if (url.pathname !== '/api/contato') {
      res.writeHead(404).end();
      return;
    }
    const partes = [];
    let total = 0;
    for await (const parte of req) {
      total += parte.length;
      // Guarda só o bastante para a lógica perceber que passou do limite.
      if (total - parte.length <= LIMITE_CORPO) partes.push(parte);
    }
    const temCorpo = req.method !== 'GET' && req.method !== 'HEAD';
    const headers = new Headers();
    for (const nome of ['origin', 'content-type']) {
      if (req.headers[nome]) headers.set(nome, req.headers[nome]);
    }
    const resposta = await tratarContato(
      new Request(url, { method: req.method, headers, body: temCorpo ? Buffer.concat(partes) : undefined }),
      { env: ENV, buscar: buscarFalso, origemPermitida: origemLocal },
    );
    res.writeHead(resposta.status, Object.fromEntries(resposta.headers));
    res.end(await resposta.text());
  } catch {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  }
}).listen(PORTA, '127.0.0.1', () => console.log(`contato local em http://127.0.0.1:${PORTA}/api/contato`));
