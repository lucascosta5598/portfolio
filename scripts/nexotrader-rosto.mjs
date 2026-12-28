// Copia as telas do NexoTrader trocando o rosto genérico pela inicial. Os originais não mudam.
import sharp from 'sharp'; import { mkdirSync } from 'node:fs';
const d = 'public/projetos/nexotrader/'; mkdirSync(d + 'limpo', { recursive: true });
for (const [n, x, y] of [['1-operacao', 1298, 73], ['2-painel', 1290, 64], ['3-aprendizado', 1294, 74]]) { const s = `<svg xmlns="http://www.w3.org/2000/svg" width="68" height="68"><circle cx="34" cy="34" r="31" fill="#fff"/><circle cx="34" cy="34" r="27" fill="#dfe7f5"/><text x="34" y="44" text-anchor="middle" font-family="Arial" font-weight="700" font-size="27" fill="#0b2a5b">L</text></svg>`;
  await sharp(d + n + '.webp').composite([{ input: Buffer.from(s), left: x - 34, top: y - 34 }]).webp({ quality: 88 }).toFile(d + 'limpo/' + n + '.webp'); }
