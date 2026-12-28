import type { APIRoute } from 'astro';
import { perfil } from '../lib/dados';
export const GET: APIRoute = ({ site }) => { const u = ['/', '/projetos/', ...perfil.projetos.map((p) => `/projetos/${p.slug}/`)].map((c) => `<url><loc>${site ? new URL(c, site).href : c}</loc></url>`).join(''); return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${u}</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } }); };
