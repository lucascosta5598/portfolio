// Bonecos provisórios, só para testar o giro. Nunca sobrescreve um arquivo que já existe.
import sharp from 'sharp'; import { existsSync, mkdirSync } from 'node:fs';
const cores = { heroi: ['#E5482D', '#17150F'], hardware: ['#17150F', '#E5482D'], rede: ['#F6BC2F', '#17150F'], sistema: ['#F6F4EE', '#0F3B2E'], servidor: ['#0F3B2E', '#17150F'], aplicativo: ['#E5482D', '#F6BC2F'], pessoa: ['#0F3B2E', '#E5482D'] };
const svg = (g, [camisa, calca]) => {
  const s = Math.sin(g), c = Math.cos(g), olho = (l) => { const a = g + l * .42, x = 500 + Math.sin(a) * 285; return Math.cos(a) > .15 ? `<ellipse cx="${x}" cy="452" rx="${34 * Math.cos(a)}" ry="40" fill="#17150F"/><circle cx="${x - 10}" cy="438" r="9" fill="#fff"/>` : ''; };
  let cab = ''; for (let i = 0; i < 26; i++) { const a = Math.PI * (1 + i / 25), r = 272; cab += `<circle cx="${500 + Math.cos(a) * r - s * 26}" cy="${345 + Math.sin(a) * 215}" r="68" fill="${i % 2 ? '#2a1c15' : '#22160f'}"/>`; }
  for (let i = 0; i < 9; i++) cab += `<circle cx="${300 + i * 50 + s * 50}" cy="${222 + (i % 2) * 22}" r="62" fill="${i % 2 ? '#2f2018' : '#26190f'}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1150"><rect x="${385 + s * 14}" y="920" width="96" height="190" rx="36" fill="${calca}"/><rect x="${519 + s * 14}" y="920" width="96" height="190" rx="36" fill="${calca}"/><rect x="${370 - 66 * c}" y="690" width="96" height="230" rx="48" fill="${camisa}"/><rect x="${534 + 66 * c}" y="690" width="96" height="230" rx="48" fill="${camisa}"/><rect x="355" y="660" width="290" height="310" rx="80" fill="${camisa}"/><rect x="205" y="190" width="590" height="520" rx="215" fill="#8a5636"/>${cab}${olho(-1)}${olho(1)}<ellipse cx="${500 + s * 310}" cy="520" rx="24" ry="18" fill="#6f4127"/></svg>`;
};
let n = 0;
for (const [nome, cor] of Object.entries(cores)) { const h = nome === 'heroi', q = h ? 25 : 17, d = `public/bonecos/${nome}/`; mkdirSync(d + 'm', { recursive: true });
  for (let i = 0; i < q; i++) for (const [p, w, a] of h ? [['', 1000, 1150], ['m/', 600, 690]] : [['', 900, 900], ['m/', 560, 560]]) { const f = d + p + String(i).padStart(2, '0') + '.webp'; if (existsSync(f)) continue; await sharp(Buffer.from(svg((i / (q - 1) - .5) * 2.2, cor))).resize(w, a, { fit: 'contain', background: '#0000' }).webp({ quality: 80 }).toFile(f); n++; } }
console.log(n + ' provisórios criados');
