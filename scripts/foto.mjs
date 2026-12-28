// npm run foto -- <retrato|sobre|menu|bancada> "C:\caminho\da\foto.jpg"
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
const vagas = { retrato: [1100, 1250, 'png'], sobre: [1000, 1250, 'jpg'], menu: [1100, 1300, 'jpg'], bancada: [1400, 950, 'jpg'] };
const [, , vaga, origem] = process.argv;
const pasta = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'fotos');
if (!vagas[vaga] || !origem) { console.log('Uso: npm run foto -- <retrato|sobre|menu|bancada> "caminho da foto"\n\nretrato  pessoa recortada, PNG com fundo transparente, da cintura para cima\nsobre    foto em pé\nmenu     foto em pé, de preferência de lado\nbancada  foto deitada, trabalhando'); process.exit(1); }
if (!existsSync(origem)) { console.error('Não achei a foto: ' + origem); process.exit(1); }
mkdirSync(pasta, { recursive: true });
const [w, h, ext] = vagas[vaga], saida = join(pasta, `${vaga}.${ext}`);
let im = sharp(origem).rotate();
if (vaga === 'retrato') {
  const { hasAlpha } = await sharp(origem).metadata(); const st = hasAlpha ? await sharp(origem).stats() : null;
  if (!hasAlpha || st.isOpaque) { console.error('O retrato precisa ter o fundo transparente (PNG recortado). Sem isso o nome não consegue passar por trás da pessoa.\nRecorte a foto em qualquer removedor de fundo e rode de novo.'); process.exit(1); }
  const cort = await im.trim({ threshold: 8 }).toBuffer();
  await sharp(cort).resize(w, h, { fit: 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 } }).grayscale().png({ compressionLevel: 9 }).toFile(saida);
  await sharp(saida).webp({ quality: 86, alphaQuality: 90 }).toFile(join(pasta, 'retrato.webp'));
} else await im.resize(w, h, { fit: 'cover', position: 'attention' }).jpeg({ quality: 86, mozjpeg: true }).toFile(saida);
console.log('Pronto: ' + saida + '\nRode "npm run build" (ou recarregue o modo dev) para ver no site.');
