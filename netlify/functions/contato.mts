import { tratarContato } from './lib/contato.mjs';

export default async (request: Request): Promise<Response> =>
  tratarContato(request, { env: process.env });

// Mesmo formato do tipo `Config` de @netlify/functions, sem precisar instalar o pacote.
export const config = {
  path: '/api/contato',
  method: 'POST',
  rateLimit: {
    windowLimit: 5,
    windowSize: 60,
    aggregateBy: ['ip', 'domain'],
  },
};
