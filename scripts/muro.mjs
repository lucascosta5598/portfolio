// Miniaturas leves das telas para o mural da abertura: node scripts/muro.mjs
import sharp from 'sharp'; import { mkdirSync } from 'node:fs';
const T = { 'lounge-1': 'lounge/1-visao-geral', 'lounge-2': 'lounge/2-estoque', 'lounge-3': 'lounge/3-vendas', 'lounge-5': 'lounge/5-ficha', 'core-1': 'core/1-visao-geral', 'core-2': 'core/2-perfil', 'core-4': 'core/4-produtos', nexo: 'nexotrader/limpo/1-operacao', sabara: 'sites/sabara', ayco: 'sites/ayco', hinovare: 'sites/hinovare', 'tento-1': 'tento/1-inicio', 'tento-2': 'tento/2-diario', 'tento-3': 'tento/3-radar', 'tento-4': 'tento/4-metas' };
mkdirSync('public/muro', { recursive: true });
for (const [n, f] of Object.entries(T)) { const i = await sharp(`public/projetos/${f}.webp`).resize({ width: n.startsWith('tento') ? 420 : 860 }).webp({ quality: 76 }).toFile(`public/muro/${n}.webp`); console.log(n, i.width, i.height, Math.round(i.size / 1024) + 'k'); }
