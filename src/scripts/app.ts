import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import type { Estado } from './gl/palco';
import { criaVidro } from './gl/vidro';
import { criaGosma, rgb, type Cor, type Fio, type Manto, type Massa } from './gl/gosma';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll<T>(s)];
const RM = matchMedia('(prefers-reduced-motion: reduce)');
let lenis: Lenis | null = null, mm: gsap.MatchMedia | null = null, limpar: (() => void)[] = [], sinal: AbortSignal | undefined, fecharMenu: ((foco?: boolean) => void) | null = null;
const tique = (t: number) => lenis?.raf(t * 1000);

const irPara = (alvo: string | HTMLElement | number, op = {}) => { if (lenis) lenis.scrollTo(alvo as any, { duration: 1.3, ...op }); else if (typeof alvo === 'number') scrollTo(0, alvo); else (typeof alvo === 'string' ? $(alvo) : alvo)?.scrollIntoView(); };
const prende = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));
const faixa = (p: number, a: number, b: number) => prende((p - a) / (b - a));
const suave = (n: number) => n * n * (3 - 2 * n);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const mix3 = (a: Cor, b: Cor, k: number): Cor => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];

/* ---------- palco 3D ---------- */
let E: Estado = { vidro: 0, sentido: 0, mono: 0, camadas: 0, andar: 0, saida: 0, mx: 0, my: 0, contato: 0 };
function palco() {
  const canvas = $<HTMLCanvasElement>('#palco'); if (!canvas || !$('[data-contato]') || RM.matches) return;
  let morto = false, p: { parar(): void } | null = null;
  const vai = async () => { if (morto) return; try { const m = await import('./gl/palco'); if (morto) return; Object.assign(m.estado, E); E = m.estado; p = m.iniciarPalco(canvas, { leve: innerWidth < 820 || (navigator.hardwareConcurrency || 8) <= 4, parado: false }); document.documentElement.classList.add('com-gl'); } catch (e) { document.documentElement.classList.add('sem-gl'); console.warn('Sem WebGL: usando a versão simples.'); } };
  const ocioso = 'requestIdleCallback' in window ? requestIdleCallback(vai, { timeout: 1800 }) : setTimeout(vai, 600);
  limpar.push(() => { morto = true; 'cancelIdleCallback' in window ? cancelIdleCallback(ocioso as number) : clearTimeout(ocioso); p?.parar(); document.documentElement.classList.remove('com-gl'); E = { ...E, vidro: 0, camadas: 0, mono: 0, saida: 0, contato: 0, sentido: 0 }; });
}

/* ---------- seções ---------- */
/** Mural da abertura: colunas em movimento, inclina com o mouse e mergulha ao rolar */
function abertura() {
  const s = $('[data-abertura]'); if (!s) return;
  const plano = $('.plano', s)!, muro = $('.muro', s)!, fitas = $$('.coluna', s).map((c) => ({ el: $('.fita', c)!, v: Number(c.dataset.v), y: 0, h: 1 })), lados = $$('.capa-txt,.dica,.muro-leg', s), topo = $('.topo')!;
  const estreito = innerWidth < 821, base = estreito ? { rx: 34, ry: 0, rz: -18 } : { rx: 30, ry: -20, rz: 12 }, ent = { v: 1 }; let mx = 0, my = 0, ax = 0, ay = 0, mergulho = 0, ultimo = scrollY, impulso = 0;
  const capa = $('.capa', s)!, mede = () => { fitas.forEach((f) => { f.h = f.el.scrollHeight / 2 || 1; }); capa.style.setProperty('--corte', $('.capa-txt', s)!.offsetTop + 'px'); }; mede(); addEventListener('load', mede, { signal: sinal }); ScrollTrigger.addEventListener('refresh', mede); limpar.push(() => ScrollTrigger.removeEventListener('refresh', mede));
  if (!sessionStorage.getItem('entrou')) { sessionStorage.setItem('entrou', '1'); ent.v = 0; gsap.to(ent, { v: 1, duration: 1.9, delay: .15, ease: 'power3.out' }); gsap.from($$('.c-nome>span', s), { yPercent: 105, duration: 1, stagger: .1, delay: .25, ease: 'power4.out', clearProps: 'all' }); gsap.from([$('.c-cargo', s), $('.capa-txt>p', s), $('.capa-bot', s)], { y: 26, opacity: 0, duration: .8, stagger: .09, delay: .7, ease: 'power3.out', clearProps: 'all' }); }
  if (matchMedia('(hover:hover)').matches) addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { signal: sinal, passive: true });
  const anda = (_t: number, dt: number) => {
    if (scrollY > innerHeight * 1.8) return; const k = Math.min(dt, 50) / 16.7; impulso += (Math.abs(scrollY - ultimo) * .32 - impulso) * .12 * k; ultimo = scrollY; ax += (mx - ax) * .06 * k; ay += (my - ay) * .06 * k;
    for (const f of fitas) { f.y = (f.y + f.v * (.62 + Math.min(impulso, 16)) * k + f.h) % f.h; f.el.style.transform = `translate3d(0,${-f.y}px,0)`; }
    const g = 1 - mergulho, e = 1 - ent.v; plano.style.transform = `translate3d(${ax * -46 * g}px,${ay * -34 * g}px,${mergulho * (estreito ? 380 : 420) - e * 1500}px) rotateX(${(base.rx + ay * -9) * g + e * 26}deg) rotateY(${(base.ry + ax * 16) * g}deg) rotateZ(${base.rz * g + e * 20}deg)`; muro.style.opacity = String(Math.min(1, ent.v * 1.6));
  };
  gsap.ticker.add(anda); limpar.push(() => { gsap.ticker.remove(anda); plano.style.transform = ''; muro.style.opacity = muro.style.translate = ''; });
  if (estreito) return; // no celular a abertura rola junto com a página, sem prender
  ScrollTrigger.create({ trigger: s, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate({ progress: p }) {
    const q = p * (s.offsetHeight / innerHeight - 1); mergulho = suave(faixa(q, 0, estreito ? 1.1 : .6)) * (estreito ? 1 : .9); if (estreito) muro.style.translate = `0 ${22 * mergulho}svh`;
    const l = 1 - faixa(q, .05, .3); capa.style.setProperty('--pe', String(faixa(q, .05, .45))); if (estreito) { capa.style.setProperty('--veu', String(1 - faixa(q, .1, .5))); for (const e of lados) { e.style.opacity = String(l); e.style.visibility = l < .02 ? 'hidden' : 'visible'; } } topo.style.opacity = String(l);
  } });
}

// manto que escorre: de 0 a 1 desce e cobre o quadro; de 1 a 2 continua descendo e deixa a imagem limpa
const derrama = (r: { left: number; top: number; width: number; height: number }, p: number, cor: Cor, f: number, alto: number, fs: Fio[], raio: number, seq = [1, 3, 0, 4, 2]) => {
  const { left: x, top: y, width: w, height: h } = r, fim = y + h, on = h * .085, v = seq.length;
  const desce = mix(y - on * 2.4, fim + on * 2.6, faixa(p, .2, .94) ** 1.35), solta = p < 1.02 ? y - on * 4 : mix(y - on * 2.2, fim + on * 2.4, faixa(p, 1.02, 1.8) ** 1.25);
  const mt: Manto = { x: x + w / 2, y: y + h / 2, w, h, r: raio, desce, solta, onda: on, cor, f };
  for (let j = 0; j < v; j++) {
    // cinco tentáculos: descem na frente do manto e, no fim, são os últimos a escorrer
    const k = seq[j], g0 = v > 5 ? w * .62 : w, bx = x + w * ((v > 5 ? .06 + k * .88 / (v - 1) : .12 + k * .19) + Math.sin(f + j * 2.3) * .025), ax = mix(bx, x + w / 2, .3), e = faixa(p, j * .07, .52 + j * .07) ** 1.5, z = faixa(p, 1.0 + j * .2 / (v - 1), 1.66 + j * .28 / (v - 1)) ** 1.45; if (e <= 0 || z >= 1) continue;
    const topoF = mix(alto, fim - h * .02, z), pe = mix(alto + 30, fim - h * (.05 + (j % 3) * .035), e), g = g0 * (j % 2 ? .75 : 1) * (1 - z * .55) * Math.min(1, (1 - z) * 5); if (pe - topoF < 4) continue;
    fs.push({ a: [mix(ax, bx, z), topoF], b: [bx, pe], ra: g * .03, rm: g * .021, rb: g * .05, curva: (k - (v - 1) / 2) * g0 * .02 + Math.sin(f + j) * w * .015, cor, f: j * 2.1 + f });
  }
  return mt;
};

/** Minhas habilidades: a fila desliza sozinha; ao rolar, uma gosma cobre cada imagem, estica até a tela de baixo e constrói o quadro. Depois o quadro fica parado e a gosma de cada habilidade desce do alto da tela, cobre a imagem e monta a seguinte. */
function correnteza(s: HTMLElement, mesa: boolean) {
  const api = { abre: (_i: number, _n: number) => {}, liga: false };
  const hab = $('.hab', s)!, dentro = $('.hab-in', hab)!, ul = $('ul', hab)!, lis = $$('li', hab), texto = $$('h2,p', dentro), itens = $$('.of-item', s), dentros = itens.map((i) => $('.of-in', i)!), textos = itens.map((i) => $('.of-txt', i)!), quadros = itens.map((i) => $('.of-quadro', i)!), tela = document.createElement('canvas'); tela.className = 'gosma'; tela.setAttribute('aria-hidden', 'true');
  const hex = lis.map((l) => $('a', l)!.style.getPropertyValue('--c').trim()), cores = hex.map(rgb), n = lis.length; let ligado = true;
  const desliga = () => { if (!ligado) return; ligado = false; gsap.ticker.remove(anda); ScrollTrigger.removeEventListener('refresh', mede); s.classList.remove('com-gosma'); hab.classList.remove('fluxo'); tela.remove(); [...quadros, ...dentros, ...textos].forEach((q) => q.removeAttribute('style')); [ul, ...lis, ...texto].forEach((e) => e.removeAttribute('style')); };
  const gosma = criaGosma(tela, lis.map((l) => $<HTMLImageElement>('img', l)!), hex, () => { desliga(); ScrollTrigger.refresh(); }); if (!gosma) return api; // sem placa de vídeo: fica a grade parada
  api.liga = true; hab.classList.add('fluxo'); s.classList.add('com-gosma'); s.append(tela);
  let W = 0, H = 0, F = 1, topo = 0, fimS = 0, lw = 0, lh = 0, passo = 0, y0 = 0, off = 0, vel = 1, sobre = false, rq = 38, ordem: { i: number; x: number }[] = [], tops: number[] = [], R = { left: 0, top: 0, width: 1, height: 1 };
  const poe = (e: HTMLElement, k: string, v: string) => { if (e.style.getPropertyValue(k) !== v) e.style.setProperty(k, v); };
  function mede() {
    W = document.documentElement.clientWidth; H = dentro.offsetHeight; F = hab.offsetHeight - H; topo = hab.getBoundingClientRect().top + scrollY; fimS = s.getBoundingClientRect().bottom + scrollY; rq = parseFloat(getComputedStyle(quadros[0]).borderTopLeftRadius) || 38;
    tops = itens.map((i) => i.getBoundingClientRect().top + scrollY); const d = dentros[0].getBoundingClientRect(), q = quadros[0].getBoundingClientRect(); R = { left: q.left, top: q.top - d.top, width: q.width, height: q.height };
    const p = $('p', dentro)!, livre = p.offsetTop + p.offsetHeight, chao = H - (H < 560 ? 40 : 128); lh = Math.min((chao - livre) * .84, W * (mesa ? .3 : .74)); const vao = mesa ? Math.max(18, W * .015) : 14; lw = Math.max(lh / 1.16, mesa ? W / (n - 1) - vao + 2 : W * .4); passo = lw + vao; // a fila precisa dar a volta sem deixar buraco
    y0 = livre + (chao - livre - lh) * .55;
    gosma!.tamanho(W, tela.offsetHeight || innerHeight, lh / lw); lis.forEach((li) => { li.style.width = lw + 'px'; li.style.height = lh + 'px'; });
  }
  mede(); off = parseFloat(getComputedStyle(dentro).paddingLeft) - (passo - lw) / 2; ScrollTrigger.addEventListener('refresh', mede);
  ul.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') sobre = true; }, { signal: sinal }); ul.addEventListener('pointerout', () => { sobre = false; }, { signal: sinal }); ul.addEventListener('focusin', (e) => { sobre = (e.target as HTMLElement).matches(':focus-visible'); }, { signal: sinal }); ul.addEventListener('focusout', () => { sobre = false; }, { signal: sinal });
  // a massa que cresce no lugar do quadro de destino, agarrando os cantos
  const nasce = (r: typeof R, g: number, agarra: number, forma: number, cor: Cor, ms: Massa[], fs: Fio[]) => {
    const G = suave(g), b = mix(r.width * .012, 2.5, forma), m: Massa = { x: r.left + r.width / 2, y: r.top + mix(r.height * .16, r.height / 2, G), w: r.width * mix(.1, 1, G) + 10 * forma, h: r.height * mix(.1, 1, G) + 10 * forma, r: 0, co: 1, i: 6, k: 34.5, cor, b }; m.r = mix(Math.min(m.w, m.h) / 2, rq, forma); ms.push(m);
    if (agarra > 0 && forma < 1) [[.07, .08], [.93, .08], [.07, .92], [.93, .92]].forEach(([x, y], k) => { const e = suave(faixa(agarra, k * .12, .64 + k * .12)); if (e > 0) fs.push({ a: [m.x, m.y], b: [mix(m.x, r.left + r.width * x, e), mix(m.y, r.top + r.height * y, e)], ra: r.width * .05, rm: r.width * .016, rb: r.width * .03, curva: (k % 2 ? -1 : 1) * r.width * .04, cor, f: k * 2 }); });
    return m;
  };
  function anda(t: number, dt: number) {
    const y = scrollY - topo; if (y < -H || scrollY > fimS) { if (tela.style.display !== 'none') tela.style.display = 'none'; return; }
    const ms: Massa[] = [], fs: Fio[] = []; let manto: Manto | null = null;
    // qual habilidade está na tela: todas param no mesmo lugar e só uma aparece
    let at = 0; while (at < n - 1 && scrollY >= tops[at + 1]) at++; const q = (scrollY - tops[at]) / H, prox = at < n - 1 ? (scrollY - tops[at + 1]) / H : -9;
    dentros.forEach((e, i) => poe(e, 'opacity', i === at ? '1' : '0'));
    if (y < F) {
      const base = Math.max(-y, 0), v = Math.max(y, 0) / H, m = prende((v - .05) / 1.4), k = Math.min(dt, 50) / 1000, volta = passo * n;
      vel += ((sobre ? .1 : 1) * (m > 0 ? 0 : 1) - vel) * Math.min(1, k * 7); off -= k * (mesa ? 62 : 40) * vel; if (off < -volta) off += volta;
      const lugar = (i: number) => ((i * passo + off + passo) % volta + volta) % volta - passo + passo / 2;
      const some = faixa(m, .08, .34); texto.forEach((e) => { e.style.opacity = String(1 - some); e.style.transform = `translate3d(0,${some * -70}px,0)`; });
      const vis = m > .06 ? 'hidden' : 'visible'; if (ul.style.visibility !== vis) ul.style.visibility = vis; if (m <= .06) lis.forEach((li, i) => { li.style.transform = `translate3d(${(lugar(i) - lw / 2).toFixed(1)}px,${y0.toFixed(1)}px,0)`; li.style.setProperty('--n', String(1 - faixa(m, 0, .04))); });
      if (m <= 0 || !ordem.length) ordem = lis.map((_, i) => ({ i, x: lugar(i) })).filter((o) => o.x > -lw * .5 && o.x < W + lw * .5).sort((a, b) => a.x - b.x);
      poe(quadros[0], 'visibility', v > 1.5 ? 'visible' : 'hidden'); api.abre(0, 0);
      const r = { ...R, top: R.top + tops[0] - scrollY }, q = ordem.length, dura = mesa ? .5 : .6, ini = (j: number) => q > 1 ? j / (q - 1) * (1 - dura) : 0; let g = 0; ordem.forEach((_, j) => { g += faixa((m - ini(j)) / dura, .5, .94) / q; });
      const mas = m > 0 && v < 1.52 ? nasce(r, faixa(g * .8 + faixa(v, 1.3, 1.55) * .2, 0, 1), faixa(v, 1.0, 1.4), suave(faixa(v, 1.28, 1.5)), cores[0], ms, fs) : null; if (v >= 1.52) manto = derrama(r, 1 + faixa(v, 1.52, 1.88), cores[0], 0, r.top + 14, fs, rq);
      ordem.forEach(({ i }, j) => {
        const x = lugar(i), u = (m - ini(j)) / dura, co = faixa(u, 0, .27), e = faixa(u, .1, .5) ** 1.8, d = suave(faixa(u, .4, .8)), z = faixa(u, .76, 1) ** 1.6; if (z >= 1) return;
        const w = lw * mix(1, .2, d) * (1 - faixa(z, 0, .3)), h = lh * mix(1, .14, d) * (1 - faixa(z, 0, .3)), cy = base + y0 + lh / 2 + d * lh * .5;
        if (w > 2) ms.push({ x, y: cy, w, h, r: Math.min(mix(mesa ? 26 : 20, Math.min(w, h) / 2, faixa(d, 0, .5)), Math.min(w, h) / 2), co, i, k: co > 0 ? 26 : .5, cor: cores[i], b: lw * .022 * faixa(u, 0, .2) });
        if (e <= 0 || !mas) return; const de: [number, number] = [x, cy + h * .3], ate: [number, number] = [mas.x + (j / Math.max(q - 1, 1) - .5) * mas.w * .62, mas.y - mas.h * .22], a: [number, number] = [mix(de[0], ate[0], z), mix(de[1], ate[1], z)], b: [number, number] = [mix(de[0], ate[0], e), mix(de[1], ate[1], e)], cv = (a[0] - b[0]) * -.2, g2 = 1 - z * .55;
        fs.push({ a, b, ra: lw * .24 * (1 - z * .8) * Math.min(1, e * 8), rm: lw * mix(.05, .085, Math.sin(d * Math.PI)) * g2 * Math.min(1, e * 6 + .3), rb: lw * .1 * g2 * Math.min(1, e * 6 + .3), curva: cv, cor: cores[i], f: i * 1.7 });
        // fios finos dos lados, que saem atrasados e grudam no tentáculo maior
        for (const l of [-1, 1]) { const e2 = faixa(u, l < 0 ? .16 : .22, .62) ** 1.9; if (e2 <= 0 || z > .5) continue; const a2: [number, number] = [mix(x + l * w * .36, a[0], z * 2), mix(cy + h * .34, a[1], z)], f2 = Math.min(e2 * .8, .62); fs.push({ a: a2, b: [mix(a2[0], b[0], f2) + l * lw * .1 * (1 - e2), mix(a2[1], b[1], f2)], ra: lw * .1 * (1 - z * 2), rm: lw * .017 * (1 - z * 2), rb: lw * .036 * (1 - z * 2), curva: cv * .5 - l * lw * .05, cor: cores[i], f: i + l * 3 }); }
      });
    } else {
      const troca = mesa ? .95 : .66; poe(quadros[0], 'visibility', 'visible'); api.abre(at, at ? faixa(q, .1, troca) : faixa(q, 0, mesa ? .58 : .46)); if (at < n - 1) api.abre(at + 1, 0);
      const sai = suave(faixa(prox, -.34, -.12)), entra = at ? suave(faixa(q, .06, .3)) : 1, tx = textos[at]; poe(tx, 'opacity', String(entra * (1 - sai))); poe(tx, 'transform', `translate3d(0,${((1 - entra) * 46 - sai * 40).toFixed(1)}px,0)`);
      // p: 0 a gosma entra pelo alto; 1 cobriu tudo e a imagem troca; 2 escorreu e a imagem nova está limpa
      const p = prox > -.5 ? (prox + .5) * 2 : at && q < .5 ? 1 + q * 2 : -1;
      if (p > 0) {
        const j = p < 1 ? at + 1 : at; manto = derrama(R, p, cores[j], j * 1.9, -90, fs, rq);
      }
    }
    const tem = !!manto || ms.length + fs.length > 0; if (tela.style.display !== (tem ? 'block' : 'none')) tela.style.display = tem ? 'block' : 'none'; poe(tela, 'z-index', y < F && y / H < 1.5 ? '0' : '3');
    if (tem) { if (fs.length) gosma!.ritmo(dt); gosma!.pinta(t, ms, fs, manto); }
  }
  // desenha uma vez escondido: a placa de vídeo prepara o efeito no carregamento, não na primeira rolagem
  gosma.pinta(0, [{ x: 9, y: 9, w: 9, h: 9, r: 2, co: .5, i: 0, k: 9, cor: cores[0], b: 1 }], [{ a: [9, 9], b: [9, 90], ra: 5, rm: 3, rb: 4, curva: 2, cor: cores[0], f: 0 }], { x: 9, y: 9, w: 9, h: 9, r: 2, desce: 9, solta: 0, onda: 1, cor: cores[0], f: 0 });
  gsap.ticker.add(anda); limpar.push(() => { desliga(); gosma.fecha(); });
  return api;
}

/** "Do cabo ao código": cada quadro chega inclinado, como no mural, e o objeto se monta conforme a rolagem */
function oficio(mesa: boolean) {
  const s = $('[data-oficio]'); if (!s) return;
  const fluxo = correnteza(s, mesa), abre: ((n: number) => void)[] = []; fluxo.abre = (i, n) => abre[i]?.(n);
  $$('.of-item', s).forEach((it, area) => {
    const T = Number(it.dataset.n), pulo = !mesa && T > 30 ? 2 : 1, N = (T - 1) / pulo + 1, quadro = $('.of-quadro', it)!, img = $<HTMLImageElement>('img', quadro)!, txt = $('.of-txt', it)!, tela = document.createElement('canvas'), cx = tela.getContext('2d')!, qs: (ImageBitmap | null)[] = Array(N).fill(null); let alvo = 0, visto = -1, vez = 0, meta = 0, vivo = 0;
    tela.setAttribute('aria-hidden', 'true');
    const desenha = () => { let k = -1; for (let d = 0; d < N && k < 0; d++) { if (qs[alvo - d]) k = alvo - d; else if (qs[alvo + d]) k = alvo + d; } if (k < 0 || k === visto) return; visto = k; const q = qs[k]!; if (tela.width !== q.width) { tela.width = q.width; tela.height = q.height; } cx.clearRect(0, 0, tela.width, tela.height); cx.drawImage(q, 0, 0); if (!tela.isConnected) { quadro.append(tela); img.style.visibility = 'hidden'; } };
    // os quadros ficam abertos na memória só enquanto a área está perto da tela
    const pede = async () => { const v = ++vez, base = it.dataset.pasta + (innerWidth * devicePixelRatio < 900 ? '/m/' : '/'); const todos = [...Array(N).keys()], lotes = [16, 8, 4, 2, 1].map((d) => todos.filter((n) => n % d === 0 && (d === 16 || n % (d * 2)))).flatMap((l) => { const g: number[][] = []; for (let i = 0; i < l.length; i += 4) g.push(l.slice(i, i + 4)); return g; }); for (const lote of lotes) { await Promise.all(lote.map(async (n) => { if (qs[n]) return; try { const b = await createImageBitmap(await (await fetch(`${base}${String(n * pulo).padStart(2, '0')}.webp`)).blob()); if (v !== vez) { b.close(); return; } qs[n] = b; desenha(); } catch { /* fica a imagem parada */ } })); if (v !== vez) return; } };
    const solta = () => { vez++; qs.forEach((b, n) => { b?.close(); qs[n] = null; }); visto = -1; };
    const io = new IntersectionObserver((e) => { e[e.length - 1].isIntersecting ? pede() : solta(); }, { rootMargin: '100% 0px' }); io.observe(it); limpar.push(() => { io.disconnect(); solta(); tela.remove(); img.style.visibility = ''; });
    const giro = { p: 0 }, incl = () => { const e = 1 - giro.p; quadro.style.transform = mesa ? `translate3d(0,${e * 6}vh,${e * -260}px) rotateX(${e * 44}deg) rotateY(${e * -26}deg) rotateZ(${e * 15}deg)` : `rotateX(${e * 24}deg) rotateZ(${e * -6}deg)`; };
    // com a gosma, ela constrói o quadro; sem ela, os quadros entram inclinados
    if (area && !fluxo.liga) { incl(); limpar.push(() => { quadro.style.transform = ''; }); }
    if (area && !fluxo.liga) gsap.to(giro, { p: 1, ease: 'none', onUpdate: incl, scrollTrigger: { trigger: it, start: 'top 95%', end: mesa ? 'top 5%' : 'top 35%', scrub: true } });
    // com a gosma, quem dá a etapa da montagem é a rolagem do trecho; o objeto persegue a etapa para não andar aos pulos
    if (fluxo.liga) { abre[area] = (n) => { meta = n * (N - 1); }; const segue = (_t: number, dt: number) => { if (meta === vivo) return; vivo += (meta - vivo) * (1 - Math.exp(-Math.min(dt, 50) / 70)); if (Math.abs(meta - vivo) < .05) vivo = meta; const a = Math.round(vivo); if (a !== alvo) { alvo = a; desenha(); } }; gsap.ticker.add(segue); limpar.push(() => gsap.ticker.remove(segue)); if (area) return; }
    else ScrollTrigger.create({ trigger: it, start: !area ? 'top top' : mesa ? 'top 24%' : 'top 44%', end: !area && !mesa ? () => '+=' + innerHeight * .5 : mesa ? 'bottom bottom' : 'top -4%', onUpdate({ progress: p }) { if (!area && p <= 0) return; alvo = Math.round(faixa(p, 0, .92) * (N - 1)); desenha(); } });
    gsap.from(txt.children, { y: 40, opacity: 0, duration: .7, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: txt, start: 'top 82%', once: true } });
  });
}

/** Habilidades no celular: a gosma acompanha o dedo, cobre o quadro e mostra a habilidade seguinte, que se monta */
function habilidadesCel(anima: boolean) {
  const s = $('[data-hc]'); if (!s) return; const quadro = $('[data-hc-quadro]', s)!, imgs = $$<HTMLImageElement>('img', quadro), abas = $$<HTMLButtonElement>('[role=tab]', s), txts = $$('.hc-txt', s), fila = $('.hc-abas', s)!, n = imgs.length, cores = imgs.map((i) => rgb(i.dataset.cor!));
  let at = 0, ir = 0, p = 0, ocupado = false, trocou = false, anim: gsap.core.Tween | null = null, espera = -1;
  /* montagem do objeto */
  const peca = document.createElement('canvas'), cx = peca.getContext('2d')!; peca.setAttribute('aria-hidden', 'true'); const guardados = new Map<number, (ImageBitmap | null)[]>(); let toca: gsap.core.Tween | null = null, perto = false, visto = false;
  const carrega = (i: number) => { if (!anima || guardados.has(i)) return; for (const k of guardados.keys()) if (k !== at && k !== i) { guardados.get(k)!.forEach((b) => b?.close()); guardados.delete(k); } const N = Math.floor((Number(imgs[i].dataset.n) - 1) / 2) + 1, l: (ImageBitmap | null)[] = Array(N).fill(null); guardados.set(i, l); l.forEach(async (_, k) => { try { const b = await createImageBitmap(await (await fetch(`${imgs[i].dataset.pasta}/m/${String(k * 2).padStart(2, '0')}.webp`)).blob()); if (guardados.get(i) !== l) b.close(); else l[k] = b; } catch { /* fica a imagem parada */ } }); };
  const limpa = () => { toca?.kill(); toca = null; peca.remove(); };
  const quadroDe = (l: (ImageBitmap | null)[], k: number) => { const b = l[k]; if (!b) return; if (peca.width !== b.width) { peca.width = b.width; peca.height = b.height; } cx.clearRect(0, 0, peca.width, peca.height); cx.drawImage(b, 0, 0); };
  const monta = (i: number, atraso = 0) => { limpa(); const l = guardados.get(i); if (!anima || !l || l.some((b) => !b)) return; peca.style.background = imgs[i].dataset.cor!; quadroDe(l, 0); quadro.append(peca); const o = { k: 0 }; let u = 0; toca = gsap.to(o, { k: l.length - 1, duration: 1.25, delay: atraso, ease: 'power1.inOut', onUpdate: () => { const k = Math.round(o.k); if (k !== u) { u = k; quadroDe(l, k); } }, onComplete: limpa }); };
  /* gosma */
  const tela = document.createElement('canvas'); tela.className = 'hc-gosma'; tela.setAttribute('aria-hidden', 'true'); let g: ReturnType<typeof criaGosma> | null = null, R = { left: 0, top: 0, width: 1, height: 1 }, raio = 26;
  const mede = () => { const a = s.getBoundingClientRect(), q = quadro.getBoundingClientRect(); R = { left: q.left - a.left, top: q.top - a.top, width: q.width, height: q.height }; raio = parseFloat(getComputedStyle(quadro).borderTopLeftRadius) || 26; g?.tamanho(s.clientWidth, s.offsetHeight, 1); };
  const liga = () => { if (g || !anima) return; s.append(tela); g = criaGosma(tela, [], [], () => { g = null; tela.remove(); }, true) || null; if (!g) { tela.remove(); return; } mede(); g.pinta(0, [], [{ a: [9, 9], b: [9, 40], ra: 5, rm: 3, rb: 4, curva: 2, cor: cores[0], f: 0 }], { x: 9, y: 9, w: 9, h: 9, r: 2, desce: 9, solta: 0, onda: 1, cor: cores[0], f: 0 }); tela.style.visibility = 'hidden'; };
  const marca = (i: number) => { abas.forEach((b, k) => { b.setAttribute('aria-selected', String(k === i)); b.tabIndex = k === i ? 0 : -1; }); const b = abas[i]; fila.scrollTo({ left: b.offsetLeft - (fila.clientWidth - b.offsetWidth) / 2, behavior: anima ? 'smooth' : 'auto' }); };
  const troca = (i: number) => { imgs.forEach((e, k) => e.classList.toggle('on', k === i)); txts.forEach((e, k) => e.classList.toggle('on', k === i)); limpa(); };
  const pinta = () => {
    if (!g) { quadro.style.opacity = String(p < 1 ? 1 - p : p - 1); } else { const on = p > .001 && p < 1.999; tela.style.visibility = on ? 'visible' : 'hidden'; if (on) { const fs: Fio[] = [], m = derrama(R, p, cores[ir], ir * 1.9, -40, fs, raio); g.pinta(performance.now() / 1000, [], fs, m); } }
    const t = p < 1 ? 1 - faixa(p, .35, .85) : faixa(p, 1.05, 1.5), v = txts[p < 1 ? at : ir]; v.style.opacity = String(t); v.style.transform = `translate3d(0,${((1 - t) * (p < 1 ? -14 : 18)).toFixed(1)}px,0)`;
  };
  const fecha = () => { p = 0; at = ir; ocupado = trocou = false; anim = null; tela.style.visibility = 'hidden'; txts.forEach((e) => e.removeAttribute('style')); quadro.style.opacity = ''; carrega((at + 1) % n); if (espera >= 0 && espera !== at) { const e = espera; espera = -1; vai(e); } else espera = -1; };
  const segue = () => { ocupado = true; marca(ir); const o = { v: p }; anim = gsap.timeline({ onComplete: fecha }).to(o, { v: 1, duration: .2 + .42 * (1 - p), ease: 'power1.in', onUpdate: () => { p = o.v; pinta(); } }).add(() => { if (trocou) return; trocou = true; troca(ir); monta(ir, .34); }).to(o, { v: 2, duration: .72, ease: 'power1.out', onUpdate: () => { p = o.v; pinta(); } }) as any; };
  const vai = (i: number) => { if (i === at && !ocupado) return; if (ocupado) { espera = i; return; } ir = i; if (!anima) { troca(i); marca(i); at = i; return; } carrega(i); p = 0; segue(); };
  abas.forEach((b, i) => b.addEventListener('click', () => vai(i), { signal: sinal }));
  fila.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const i = (abas.indexOf(document.activeElement as HTMLButtonElement) + d + n) % n; abas[i].focus({ preventScroll: true }); vai(i); }, { signal: sinal });
  /* dedo: para o lado troca, para cima e para baixo rola a página */
  let id = -1, x0 = 0, y0 = 0, vel = 0, ux = 0, ut = 0, puxa = false, lado = 0; const area = [quadro, $('.hc-txts', s)!];
  const solta = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (!puxa) return; puxa = false; const d = Math.abs(e.clientX - x0), rapido = d > 20 && Math.abs(vel) > .3 && Math.sign(vel) === lado; if (e.type === 'pointerup' && (p > .3 || rapido) && Math.sign(e.clientX - x0) === lado) { segue(); return; } ocupado = true; const o = { v: p }; anim = gsap.to(o, { v: 0, duration: .3, ease: 'power2.out', onUpdate: () => { p = o.v; pinta(); }, onComplete: () => { ir = at; fecha(); } }); };
  area.forEach((a) => a.addEventListener('pointerdown', (e) => { if (!anima || id >= 0) return; if (ocupado) { if (p <= 1) return; anim?.progress(1); } vel = 0; ux = e.clientX; ut = performance.now(); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; puxa = false; }, { signal: sinal }));
  addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - x0, dy = e.clientY - y0, ag = performance.now(); if (ag > ut) { vel = vel * .4 + (e.clientX - ux) / (ag - ut) * .6; ux = e.clientX; ut = ag; } if (!puxa) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy)) return; puxa = true; } const l = Math.sign(dx) || 1; if (l !== lado || ir === at) { lado = l; ir = (at + (l < 0 ? 1 : n - 1)) % n; carrega(ir); } p = Math.min(.96, Math.abs(dx) / (innerWidth * .62)); pinta(); }, { signal: sinal, passive: true });
  addEventListener('pointerup', solta, { signal: sinal }); addEventListener('pointercancel', solta, { signal: sinal });
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.target === s) { perto = e.isIntersecting; if (perto) { liga(); carrega(at); } } else if (e.isIntersecting && !visto && !ocupado) { visto = true; const ini = performance.now(), tenta = () => { if (at || ocupado || !quadro.isConnected) return; const l = guardados.get(0); if (l && !l.some((b) => !b)) { monta(0); carrega(1); } else if (performance.now() - ini < 1500) setTimeout(tenta, 120); else carrega(1); }; tenta(); } }), { threshold: [0, .5], rootMargin: '0px' }), io2 = new IntersectionObserver((es) => { if (es[0].isIntersecting) { liga(); carrega(at); } }, { rootMargin: '90% 0px' }); io.observe(quadro); io2.observe(s);
  addEventListener('resize', mede, { signal: sinal }); ScrollTrigger.addEventListener('refresh', mede);
  limpar.push(() => { io.disconnect(); io2.disconnect(); ScrollTrigger.removeEventListener('refresh', mede); anim?.kill(); limpa(); g?.fecha(); g = null; tela.remove(); guardados.forEach((l) => l.forEach((b) => b?.close())); guardados.clear(); txts.forEach((e) => e.removeAttribute('style')); quadro.style.opacity = ''; });
}

function galeria(mesa: boolean) {
  const s = $('[data-galeria]'); if (!s) return; const t = $('.trilha', s)!; if (!mesa) return;
  const d = () => t.scrollWidth - innerWidth; const alt = () => { s.style.height = innerHeight + d() + 'px'; }; alt(); ScrollTrigger.addEventListener('refreshInit', alt); limpar.push(() => { ScrollTrigger.removeEventListener('refreshInit', alt); s.style.height = ''; });
  const anda = gsap.to(t, { x: () => -d(), ease: 'none', scrollTrigger: { trigger: s, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
  $$('.painel', t).forEach((p) => {
    const tit = $$('.t-painel', p); if (!tit.length) return;
    const st = { trigger: p, containerAnimation: anda, start: 'left right', end: 'right left', scrub: true };
    gsap.fromTo(tit, { '--tx': '13vw' }, { '--tx': '-3vw', ease: 'none', scrollTrigger: st });
    gsap.fromTo($$('.vista .quadro', p), { x: '2.4vw' }, { x: '-2.4vw', ease: 'none', stagger: .0, scrollTrigger: st });
    gsap.from($$('.vista .quadro', p), { scale: .92, opacity: 0, duration: .8, stagger: .09, ease: 'power3.out', scrollTrigger: { trigger: p, containerAnimation: anda, start: 'left 78%', toggleActions: 'play none none none' } });
  });
  t.addEventListener('focusin', (e) => { const p = (e.target as HTMLElement).closest<HTMLElement>('.painel'); if (!p || !(e.target as HTMLElement).matches(':focus-visible')) return; t.parentElement!.scrollLeft = 0; irPara(s.offsetTop + prende(p.offsetLeft - innerWidth * .02, 0, d()), { duration: .6 }); }, { signal: sinal });
}

function comuns(anima: boolean) {
  // vídeos só tocam quando aparecem
  const io = new IntersectionObserver((es) => es.forEach((e) => { const v = e.target as HTMLVideoElement; if (e.isIntersecting && !RM.matches) v.play().catch(() => {}); else v.pause(); }), { threshold: .25 }); $$<HTMLVideoElement>('[data-video]').forEach((v) => io.observe(v)); limpar.push(() => io.disconnect());
  if (anima) {
    $$('[data-sobe]').forEach((e) => gsap.from(e, { y: 34, opacity: 0, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: e, start: 'top 90%', once: true } }));
    $$('.passo h3').forEach((h) => gsap.fromTo(h, { '--fs': '62%' }, { '--fs': innerWidth < 821 ? '100%' : '122%', ease: 'none', scrollTrigger: { trigger: h, start: 'top 98%', end: 'top 42%', scrub: true } }));
    // trajetória: o fio se enche com a rolagem e cada ano ganha cor quando ele chega
    const tj = $('[data-traj]'), lin = tj && $('.traj-lin', tj), fio = tj && $('.traj-fio', tj), mar = tj ? $$('.marco', tj) : [];
    if (tj && lin && fio) {
      const cs = mar.map((m) => getComputedStyle(m).getPropertyValue('--c')); let alt = 1, pos: number[] = [], cor = ''; tj.classList.add('viva'); limpar.push(() => tj.classList.remove('viva'));
      const mede = () => { alt = fio.offsetHeight || 1; pos = mar.map((m) => m.offsetTop - fio.offsetTop + $('.ano', m)!.offsetHeight / 2); };
      const enche = (p: number) => { const y = p * alt; let c = cs[0]; mar.forEach((m, i) => { const on = y >= pos[i] - 6; m.classList.toggle('on', on); if (on) c = cs[i]; }); fio.style.setProperty('--p', p.toFixed(4)); fio.style.setProperty('--y', y.toFixed(1) + 'px'); if (c !== cor) { cor = c; fio.style.setProperty('--c', c); } };
      mede(); ScrollTrigger.create({ trigger: lin, start: 'top 66%', end: 'bottom 70%', onRefresh(s) { mede(); enche(s.progress); }, onUpdate(s) { enche(s.progress); } });
    }
    $$('[data-foto] img').forEach((i) => gsap.fromTo(i, { scale: 1.07 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: i.parentElement!, start: 'top bottom', end: 'bottom top', scrub: true } }));
    $$('.lista .n').forEach((n) => gsap.from(n, { yPercent: 60, opacity: 0, duration: .7, ease: 'power3.out', scrollTrigger: { trigger: n, start: 'top 96%', once: true } }));
    $$('[data-palavras]').forEach((e) => { const s = SplitText.create(e, { type: 'words' }); limpar.push(() => s.revert()); gsap.fromTo(s.words, { opacity: .2 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: e, start: 'top 82%', end: 'bottom 52%', scrub: true } }); });
    const v = $('[data-vista]'); if (v) { gsap.from(v.children, { y: 160, duration: 1.1, stagger: .09, ease: 'power3.out', delay: .1 }); gsap.to(v, { yPercent: -9, ease: 'none', scrollTrigger: { trigger: v, start: 'top 60%', end: 'bottom top', scrub: true } }); }
    const h = $('.pj-topo h1,.pj-indice h1'); if (h) gsap.fromTo(h, { fontStretch: '62%' }, { fontStretch: '100%', duration: 1.1, ease: 'power3.out' });
  }
  conversa(anima); espia();
}

function conversa(anima: boolean) {
  const c = $('[data-conversa]'); if (!c) return; const ps = $$('.cv-corpo p', c), est = $('[data-estado]', c)!; const fim = 'Marina entrou na conversa';
  if (!anima) { est.textContent = fim; return; }
  gsap.set(ps, { display: 'none' }); const tl = gsap.timeline({ delay: .8 });
  ps.forEach((p, i) => tl.add(() => { p.style.display = ''; if (p.className === 'f-p') est.textContent = fim; gsap.from(p, { y: 18, opacity: 0, scale: .96, transformOrigin: p.className === 'f-c' ? '0 100%' : '100% 100%', duration: .4, ease: 'power3.out' }); }, i ? '+=' + (p.className === 'f-c' ? 1.3 : 1) : 0));
}

function espia() {
  const l = $('[data-lista]'), b = $('#espia'); if (!l || !b || !matchMedia('(hover:hover) and (min-width:821px)').matches || RM.matches) return; const im = $<HTMLImageElement>('img', b)!;
  const x = gsap.quickTo(b, 'x', { duration: .5, ease: 'power3' }), y = gsap.quickTo(b, 'y', { duration: .5, ease: 'power3' }); let vis = false, mx = 0, my = 0;
  const leva = (ja = false) => { const h = Math.max(b.offsetHeight, 180), px = Math.min(mx + 40, innerWidth - b.offsetWidth - 20), py = prende(my - h / 2, 10, innerHeight - h - 80); ja ? (x(px, px), y(py, py)) : (x(px), y(py)); };
  const alfa = (v: boolean) => { if (v === vis) return; vis = v; gsap.to(b, { autoAlpha: v ? 1 : 0, duration: v ? .25 : .15, overwrite: 'auto' }); };
  const op = { signal: sinal };
  l.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; leva(); }, op);
  $$('a', l).forEach((a) => a.addEventListener('pointerenter', (e) => { mx = e.clientX; my = e.clientY; const s = a.dataset.img; if (s && im.getAttribute('src') !== s) im.src = s; leva(!vis); alfa(!!s); }, op));
  im.addEventListener('load', () => leva(!vis), op);
  l.addEventListener('pointerleave', () => alfa(false), op);
  addEventListener('scroll', () => { if (!vis) return; const r = l.getBoundingClientRect(); if (my < r.top || my > r.bottom) alfa(false); }, { signal: sinal, passive: true });
}

function vaga() {
  const s = $('[data-vaga]'); if (!s) return; const cv = $<HTMLAnchorElement>('[data-cv]', s)!;
  const usa = (v: string, anima: boolean) => {
    s.dataset.vaga = v; $$('[data-v]', s).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v))); cv.href = cv.dataset[v]!;
    $$('.grupo ul', s).forEach((u) => { const li = $$('li', u), antes = new Map(li.map((e) => [e, [e.offsetLeft, e.offsetTop]])); const forte = (e: HTMLElement) => e.dataset.t!.split(' ').includes(v); li.forEach((e, i) => { e.dataset.o ??= String(i); e.classList.toggle('fraco', !forte(e)); }); li.sort((a, b) => +forte(b) - +forte(a) || +a.dataset.o! - +b.dataset.o!).forEach((e) => u.append(e)); if (anima && !RM.matches) li.forEach((e) => gsap.fromTo(e, { x: antes.get(e)![0] - e.offsetLeft, y: antes.get(e)![1] - e.offsetTop }, { x: 0, y: 0, duration: .6, ease: 'power3.inOut', clearProps: 'transform' })); });
  };
  const mais = $<HTMLButtonElement>('[data-mais]', s); mais?.addEventListener('click', () => { const t = s.classList.toggle('tudo'); mais.setAttribute('aria-expanded', String(t)); mais.textContent = t ? 'Ver menos' : 'Ver todas as habilidades'; ScrollTrigger.refresh(); });
  usa('dev', false); $$('[data-v]', s).forEach((b) => b.addEventListener('click', () => usa(b.dataset.v!, true)));
}

function formulario() {
  const f = $<HTMLFormElement>('#form'); if (!f) return; let enviando = false; const inicio = Date.now(), av = $('.aviso', f)!, bt = $<HTMLButtonElement>('button', f)!, mail = av.dataset.email!;
  const txt: Record<string, Record<string, string>> = { nome: { _: 'Escreva seu nome.', longo: 'O nome ficou longo demais.' }, email: { _: 'Confira o e-mail, por exemplo nome@empresa.com.' }, empresa: { _: 'Confira o nome da empresa.' }, mensagem: { _: 'Escreva pelo menos 10 letras.', longo: 'A mensagem passou de 5.000 letras.' } };
  const erros = (c: Record<string, string>) => { let p: HTMLElement | null = null; for (const n of Object.keys(txt)) { const i = f.elements.namedItem(n) as HTMLInputElement, m = c[n]; $('#e-' + n)!.textContent = m ? txt[n][m] ?? txt[n]._ : ''; m ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); if (m && !p) p = i; } p?.focus(); return !!p; };
  f.addEventListener('submit', async (e) => {
    e.preventDefault(); if (enviando) return; const d = Object.fromEntries(new FormData(f)) as Record<string, string>; av.textContent = ''; const c: Record<string, string> = {};
    if (d.nome.trim().length < 2) c.nome = 'curto'; if (!/^\S+@\S+\.\S{2,}$/.test(d.email.trim())) c.email = 'invalido'; if (d.mensagem.trim().length < 10) c.mensagem = 'curto'; if (erros(c)) return;
    enviando = true; bt.disabled = true; bt.textContent = 'Enviando';
    try { const r = await fetch('/api/contato', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...d, inicio, envio: Date.now() }) }); const j = await r.json().catch(() => ({})); if (r.status === 422 && j.campos) { erros(j.campos); return; } if (!r.ok || !j.ok) throw 0; f.reset(); av.textContent = 'Mensagem enviada. Obrigado, respondo por e-mail.'; }
    catch { av.innerHTML = 'Não consegui enviar agora. Seu texto continua aqui. '; const a = document.createElement('a'); a.href = `mailto:${mail}?subject=${encodeURIComponent('Contato pelo portfólio: ' + d.nome)}&body=${encodeURIComponent(d.mensagem)}`; a.textContent = 'Enviar pelo seu e-mail'; av.append(a); }
    finally { enviando = false; bt.disabled = false; bt.textContent = 'Enviar mensagem'; }
  });
}

function contato() {
  const s = $('[data-contato]'); if (!s) return; const r = $('.reserva', s)!, h = $$('h2,.contato-sub', s);
  gsap.set(h, { opacity: 0 });
  ScrollTrigger.create({ trigger: s, start: 'top bottom', end: 'top top', scrub: true, onUpdate({ progress: p }) { E.contato = 1; E.sentido = 0; E.saida = 0; E.camadas = 0; E.vidro = p < .8 ? Math.max(0, p - .06) * .74 : .5476 + (p - .8) * 2.262; E.mono = suave(faixa(p, .88, 1)); r.style.clipPath = `inset(${(1 - E.vidro) * 100}% 0 0)`; h.forEach((e, i) => { e.style.opacity = String(faixa(p, .66 + i * .06, .9 + i * .06)); e.style.transform = `translateY(${(1 - faixa(p, .62, 1)) * 60}px)`; }); } });
  ScrollTrigger.create({ trigger: s, start: 'top bottom', onLeaveBack: () => { E.vidro = 0; E.mono = 0; } });
  // a marca some logo que o conteúdo sobe, também quando a página é recarregada neste ponto
  const apaga = (st: ScrollTrigger) => { if (st.scroll() > st.start) E.mono = 1 - suave(faixa(st.scroll() - st.start, 0, innerHeight * .13)); };
  ScrollTrigger.create({ trigger: s, start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: apaga, onRefresh: apaga });
}

/* ---------- menu ---------- */
function menu() {
  const m = $('#menu'), ab = $('#abre-menu'), fe = $('#fecha-menu'); if (!m || !ab || !fe) return; const foto = $('.menu-foto', m), lado = $('.menu-lado', m); let aberto = false, garante = 0; const ac = new AbortController(); limpar.push(() => { ac.abort(); clearTimeout(garante); document.body.classList.remove('menu-aberto'); });
  const dur = () => .6;
  const abre = () => { aberto = true; clearTimeout(garante); document.body.classList.add('menu-aberto'); m.hidden = false; ab.setAttribute('aria-expanded', 'true'); lenis?.stop(); if (RM.matches) { gsap.set([foto, lado], { yPercent: 0 }); fe.focus({ preventScroll: true }); return; } gsap.killTweensOf([foto, lado]); gsap.fromTo(foto, { yPercent: 100 }, { yPercent: 0, duration: dur(), ease: 'power4.inOut' }); gsap.fromTo(lado, { yPercent: -100 }, { yPercent: 0, duration: dur(), ease: 'power4.inOut' }); if (dur()) gsap.from($$('li', m), { y: 60, opacity: 0, duration: .5, stagger: .05, delay: .35, ease: 'power3.out' }); fe.focus({ preventScroll: true }); };
  const fecha = (foco = true) => { if (!aberto) return; aberto = false; document.body.classList.remove('menu-aberto'); garante = window.setTimeout(() => { if (!aberto) m.hidden = true; }, 700); ab.setAttribute('aria-expanded', 'false'); lenis?.start(); if (foco) ab.focus({ preventScroll: true }); gsap.killTweensOf([foto, lado]); if (RM.matches) { m.hidden = true; return; } gsap.to(foto, { yPercent: 100, duration: dur() * .75, ease: 'power4.inOut' }); gsap.to(lado, { yPercent: -100, duration: dur() * .75, ease: 'power4.inOut', onComplete: () => { m.hidden = true; } }); };
  fecharMenu = fecha; limpar.push(() => { fecharMenu = null; });
  ab.addEventListener('click', () => (aberto ? fecha() : abre())); fe.addEventListener('click', () => fecha()); foto?.addEventListener('click', () => fecha()); lado?.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('a,button')) fecha(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && aberto) fecha(); }, { signal: ac.signal });
  m.addEventListener('keydown', (e) => { if (e.key === 'Tab') { const l = $$<HTMLElement>('a,button', m), a = l[0], z = l[l.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } } });
  $$('a', m).forEach((a) => a.addEventListener('click', () => fecha(false)));
}

/* ---------- ciclo de vida ---------- */
function inicio() {
  if (!RM.matches) { lenis = new Lenis({ autoRaf: false, lerp: .11, prevent: (n) => n.id === 'menu' }); lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(tique); gsap.ticker.lagSmoothing(0); }
  palco(); mm = gsap.matchMedia();
  mm.add({ anima: '(prefers-reduced-motion: no-preference)', mesa: '(min-width: 821px)', sempre: 'all' }, (c) => {
    // tudo que este contexto liga é desligado quando a largura cruza o corte
    const { anima, mesa } = c.conditions as Record<string, boolean>, ac = new AbortController(), geral = limpar, daqui: (() => void)[] = []; sinal = ac.signal; limpar = daqui;
    if (anima) { abertura(); if (mesa) oficio(mesa); galeria(mesa); } comuns(anima); if (anima) contato(); if (!mesa) habilidadesCel(anima);
    limpar = geral; return () => { ac.abort(); daqui.forEach((f) => f()); };
  });
  vaga(); formulario(); menu(); posicao(); doca(); barra(); lupa(); faixas();
  const anc = (e: MouseEvent) => { const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href*="#"]'); if (!a || a.origin !== location.origin || a.pathname !== location.pathname || e.ctrlKey || e.metaKey) return; const t = $(a.hash); if (!t) return; e.preventDefault(); e.stopPropagation(); if (a.closest('#menu')) fecharMenu?.(false); history.pushState(history.state, '', a.hash); irPara(t.id === 'contato' && !RM.matches ? t.offsetTop + 4 : t.matches('.com-gosma .of-item') ? t.getBoundingClientRect().top + scrollY + innerHeight * (t.id === 'area-1' ? .6 : innerWidth < 821 ? .68 : .97) : t); (t as HTMLElement).tabIndex = -1; t.focus({ preventScroll: true }); };
  document.addEventListener('click', anc, true); limpar.push(() => document.removeEventListener('click', anc, true));
}

/* menu do celular: uma lente de vidro corre sobre o menu, segue o dedo e aumenta o item embaixo dela */
function barra() {
  const b = $('[data-barra]'); if (!b || innerWidth > 820) return; const ac = new AbortController(), op = { signal: ac.signal }; limpar.push(() => ac.abort());
  $$('.folha a').forEach((a) => a.addEventListener('click', () => ($('#folha-cv') as any)?.hidePopover?.(), op));
  addEventListener('focusin', (e) => b.classList.toggle('fora', !!(e.target as HTMLElement).closest?.('form')), op); addEventListener('focusout', () => b.classList.remove('fora'), op);
  const dentro = $('.barra-in', b)!, lente = $('.lente', b)!, abas = $$<HTMLAnchorElement>('a', dentro), vidro = criaVidro($<HTMLCanvasElement>('canvas', lente)!); if (!vidro) b.classList.add('sem-vidro'); limpar.push(() => vidro?.fecha());
  let at = abas.findIndex((a) => a.hasAttribute('aria-current')), W = 0, H = 0, meio: number[] = [], x = 0, vx = 0, alvo = 0, g = 0, vg = 0, solto = true, quadro = 0, ult = 0, colado = false, impulso = false, rastro: { t: number; x: number }[] = []; const partes = abas.map((a) => [...a.children] as HTMLElement[]); b.classList.toggle('sem-ativo', at < 0);
  const CW = 92, CH = 76, poe = () => {
    const vel = Math.min(Math.abs(vx) / 2600, .2), lx = (Math.min(33, (meio[1] - meio[0]) * .58) + 1.5 * g) * (1 + vel * .6), ly = (28.5 + 1.5 * g) * (1 - vel * .3); lente.style.transform = `translate3d(${(x - CW / 2).toFixed(2)}px,-50%,0)`; lente.style.setProperty('--lx', lx * 2 + 'px'); lente.style.setProperty('--ly', ly * 2 + 'px');
    vidro?.pinta(W / 2 - x, W / 2, H / 2, lx, ly, 1 + g * .5);
    abas.forEach((a, i) => { const w = at < 0 && solto ? 0 : suave(1 - faixa(Math.abs(x - meio[i]), 4, meio[1] - meio[0])); const [luz, ic, nome] = partes[i]; ic.style.opacity = String(.5 + .5 * w); ic.style.transform = `translateY(${(-6.5 * w).toFixed(2)}px)`; luz.style.opacity = String(.5 * w); luz.style.transform = `translateY(${(-6.5 * w).toFixed(2)}px)`; nome.style.opacity = String(Math.max(0, w * 2.5 - 1.5)); nome.style.transform = `translateY(12.5px) scale(${(.8 + .2 * w).toFixed(3)})`; });
  };
  const passo = (t: number) => {
    let dt = Math.min((t - ult) / 1000, .034); ult = t; const k = solto ? 246 : 987, c = solto ? (impulso ? 25 : 31.4) : 62.8, ag = solto && Math.abs(vx) < 260 ? 0 : 1;
    for (; dt > 0; dt -= .008) { const h = Math.min(dt, .008); if (colado) { x = alvo; vx = rapidez(); } else { vx += ((alvo - x) * k - vx * c) * h; x += vx * h; if (!solto && Math.abs(alvo - x) < 1) colado = true; } vg += ((ag - g) * 300 - vg * 22) * h; g += vg * h; } poe();
    if (solto && Math.abs(alvo - x) < .05 && Math.abs(vx) < 2 && Math.abs(g) < .004 && Math.abs(vg) < .05) { x = alvo; vx = g = vg = 0; quadro = 0; poe(); } else quadro = requestAnimationFrame(passo);
  };
  const rapidez = () => { const a = performance.now(), l = rastro.filter((p) => a - p.t < 90); if (l.length < 2) return 0; const d = l[l.length - 1].t - l[0].t; return d > 4 ? (l[l.length - 1].x - l[0].x) / d * 1000 : 0; };
  const anda = () => { if (RM.matches) { x = alvo; vx = g = 0; poe(); return; } if (!quadro) { ult = performance.now(); quadro = requestAnimationFrame(passo); } }; limpar.push(() => cancelAnimationFrame(quadro));
  const vai = (i: number) => { at = i; b.classList.remove('sem-ativo'); abas.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); alvo = meio[i]; anda(); };
  const mede = () => { W = dentro.offsetWidth; H = dentro.offsetHeight; if (!W) return; meio = abas.map((a) => a.offsetLeft + a.offsetWidth / 2); vidro?.tamanho(CW, CH); alvo = meio[Math.max(at, 0)]; if (solto) { x = alvo; vx = 0; } poe(); }; mede(); addEventListener('resize', mede, op);
  /* dedo: a lente acompanha; ao soltar, abre o item mais perto */
  let id = -1, x0 = 0, moveu = false, engole = false, fixo = 0; const perto = () => meio.reduce((m, v, i) => (Math.abs(v - alvo) < Math.abs(meio[m] - alvo) ? i : m), 0), no = (e: PointerEvent) => { const r = dentro.getBoundingClientRect(); return prende((e.clientX - r.left) * W / r.width, meio[0], meio[meio.length - 1]); };
  dentro.addEventListener('pointerdown', (e) => { if (id >= 0 || e.button) return; id = e.pointerId; x0 = e.clientX; moveu = engole = false; b.classList.remove('mini'); solto = colado = impulso = false; alvo = no(e); rastro = [{ t: performance.now(), x: alvo }]; anda(); }, op);
  addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; if (Math.abs(e.clientX - x0) > 7) moveu = true; if (moveu) { b.classList.remove('sem-ativo'); alvo = no(e); rastro.push({ t: performance.now(), x: alvo }); if (rastro.length > 12) rastro.shift(); anda(); } }, { ...op, passive: true });
  const larga = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; const v = moveu ? prende(rapidez(), -2600, 2600) : 0; solto = true; colado = false; vx = v || vx; impulso = Math.abs(v) > 120; if (e.type === 'pointercancel') { if (at >= 0) vai(at); return; } alvo += v * .099; const i = perto(); if (moveu) { engole = true; setTimeout(() => { engole = false; }, 60); abre(i); } };
  const abre = (i: number) => { fixo = performance.now() + 1700; vai(i); passa = true; abas[i].click(); passa = false; }; let passa = false;
  addEventListener('pointerup', larga, op); addEventListener('pointercancel', larga, op);
  dentro.addEventListener('click', (e) => { if (engole && !passa) { e.preventDefault(); e.stopPropagation(); return; } if (passa) return; const i = abas.indexOf((e.target as HTMLElement).closest('a') as HTMLAnchorElement); if (i >= 0) { fixo = performance.now() + 1700; vai(i); } }, { ...op, capture: true });
  dentro.addEventListener('dragstart', (e) => e.preventDefault(), op); for (const t of ['touchstart', 'wheel']) addEventListener(t, (e) => { if (!b.contains(e.target as Node)) fixo = 0; }, { ...op, passive: true });
  /* rolando para baixo o menu encolhe um pouco; para cima, volta */
  const casa = !!$('[data-abertura]'), secs = casa ? abas.map((a) => $('#' + a.dataset.aba)) : [], tit = $('[data-nav-tit]'), h1 = $('main h1'); let y0 = scrollY, vez = 0;
  const ve = () => {
    vez = 0; const y = scrollY; if (Math.abs(y - y0) > 8) { b.classList.toggle('mini', y > y0 && y > 140 && id < 0 && performance.now() > fixo); y0 = y; }
    if (tit && h1) tit.classList.toggle('on', h1.getBoundingClientRect().bottom < 60);
    if (!casa || id >= 0 || performance.now() < fixo) return; let q = 0, m = -1e9; secs.forEach((e, i) => { const t = e ? e.getBoundingClientRect().top : 1e9; if (t < innerHeight * .45 && t > m) { m = t; q = i; } }); if (q !== at) vai(q);
  };
  addEventListener('scroll', () => { vez ||= requestAnimationFrame(ve); }, { ...op, passive: true }); ve();
}

/* todos os projetos no computador: a faixa apontada abre; no toque, o primeiro abre e o segundo entra */
function faixas() {
  const f = $('[data-faixas]'); if (!f || innerWidth < 821) return; const ac = new AbortController(), op = { signal: ac.signal }, as = $$<HTMLAnchorElement>(':scope>a', f); let espera = 0; limpar.push(() => { ac.abort(); clearTimeout(espera); });
  const abre = (a: HTMLElement) => as.forEach((x) => x.classList.toggle('on', x === a));
  as.forEach((a) => {
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; clearTimeout(espera); espera = window.setTimeout(() => abre(a), 70); }, op);
    a.addEventListener('pointerleave', () => clearTimeout(espera), op); a.addEventListener('focus', () => { if (a.matches(':focus-visible')) abre(a); }, op);
    let toque = false; a.addEventListener('pointerdown', (e) => { toque = e.pointerType === 'touch' && !a.classList.contains('on'); }, op);
    a.addEventListener('click', (e) => { if (!toque) return; toque = false; e.preventDefault(); e.stopPropagation(); abre(a); }, { ...op, capture: true });
  });
  if (!RM.matches) { const t = gsap.from(as, { yPercent: 18, opacity: 0, duration: .8, stagger: .045, ease: 'power3.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: f, start: 'top 86%', once: true } }); limpar.push(() => { t.scrollTrigger?.kill(); t.kill(); }); }
}

/* celular: tocar numa tela abre ela grande, para arrastar e ler */
function lupa() {
  if (innerWidth > 820) return; const alvos = $$('.pj-vista .quadro,.telas .quadro').filter((q) => $('img', q)); if (!alvos.length) return;
  const d = document.createElement('dialog'); d.className = 'lupa'; d.setAttribute('aria-label', 'Tela ampliada'); d.innerHTML = '<div class="lupa-in" data-lenis-prevent><img alt=""></div><p>Arraste para ver</p><button type="button">Fechar</button>'; document.body.append(d); limpar.push(() => { lenis?.start(); d.remove(); });
  const img = $<HTMLImageElement>('img', d)!, dentro = $('.lupa-in', d)!; $('button', d)!.addEventListener('click', () => d.close()); d.addEventListener('click', (e) => { if (e.target === dentro || e.target === d) d.close(); }); d.addEventListener('close', () => lenis?.start());
  alvos.forEach((q) => { const o = $<HTMLImageElement>('img', q)!, b = document.createElement('button'); b.type = 'button'; b.className = 'ampliar'; b.setAttribute('aria-label', 'Ampliar: ' + o.alt); b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>'; q.append(b); limpar.push(() => b.remove());
    b.addEventListener('click', () => { img.src = o.currentSrc || o.src; img.alt = o.alt; const r = o.naturalWidth / o.naturalHeight || 1.6; d.classList.toggle('em-pe', r < 1); img.style.aspectRatio = String(r); lenis?.stop(); d.showModal(); dentro.scrollLeft = dentro.scrollTop = 0; }); });
}

/* em tela pequena a doca sai enquanto a pessoa desce e volta quando ela sobe */
function doca() {
  const d = $('.doca'); if (!d) return; let y = scrollY; const ac = new AbortController(); limpar.push(() => ac.abort());
  // no formulário e no rodapé o menu flutuante sai da frente
  const cobre = new Set<Element>(), io = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? cobre.add(e.target) : cobre.delete(e.target))); d.classList.toggle('no-fim', cobre.size > 0); }, { rootMargin: '0px 0px -70px' }); $$('.contato-grade,[data-rodape]').forEach((e) => io.observe(e)); limpar.push(() => { io.disconnect(); d.classList.remove('no-fim'); });
  addEventListener('scroll', () => { const n = scrollY, fim = n + innerHeight > document.documentElement.scrollHeight - 40; if (Math.abs(n - y) < 6 && !fim) return; d.classList.toggle('fora', n > y && n > innerHeight * .3 && !fim); y = n; }, { signal: ac.signal, passive: true });
}

/* ---------- posição de rolagem: volta e recarrega no mesmo lugar ---------- */
type Lugar = { scrollY?: number; trilha?: number } | null;
let lugar: Lugar = history.state, voltou = !!history.state;
function posicao() {
  const t = $('.trilha'), alvo = voltou ? lugar : null, hash = !alvo && location.hash ? $(location.hash) : null; let mexeu = false, espera = 0; voltou = false;
  const ac = new AbortController(), op = { signal: ac.signal, passive: true }; limpar.push(() => { ac.abort(); clearTimeout(espera); });
  for (const e of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(e, () => { mexeu = true; }, op);
  const poe = () => {
    ScrollTrigger.refresh(); if (mexeu || (!alvo && !hash)) return;
    const y = alvo ? alvo.scrollY ?? 0 : hash!.getBoundingClientRect().top + scrollY + (hash!.id === 'contato' && !RM.matches ? 4 : 0);
    if (lenis) { lenis.resize(); lenis.scrollTo(y, { immediate: true, force: true }); } else scrollTo(0, y);
    if (t && alvo?.trilha) t.scrollLeft = alvo.trilha; ScrollTrigger.update();
  };
  poe(); document.fonts.ready.then(() => { if (!ac.signal.aborted) poe(); });
  trava = false; const anota = () => { clearTimeout(espera); espera = window.setTimeout(guarda, 120); }; t?.addEventListener('scroll', anota, op); addEventListener('scroll', anota, op);
}
// a entrada do histórico sempre leva a última posição parada
let trava = false;
const guarda = () => { if (!trava && history.state) history.replaceState({ ...history.state, scrollX, scrollY, trilha: $('.trilha')?.scrollLeft }, ''); };
function fim() { mm?.revert(); mm = null; ScrollTrigger.getAll().forEach((t) => t.kill()); limpar.forEach((f) => f()); limpar = []; gsap.ticker.remove(tique); lenis?.destroy(); lenis = null; }

/* ---------- troca de página: a gosma cobre a tela na cor do projeto e escorre mostrando a página nova ---------- */
const cort = () => ({ c: $('#cortina')!, t: $('.cortina-titulo')! });
let veu: ReturnType<typeof criaGosma> | false = null, veuCor: Cor = [.12, .29, 1], veuP = 0;
const preparaVeu = () => { if (veu !== null || RM.matches) return; const tela = $<HTMLCanvasElement>('.cortina-gosma'); veu = (tela && criaGosma(tela, [], [], () => { veu = false; })) || false; if (veu) { veu.tamanho(8, 8, 1); veu.pinta(0, [], [{ a: [1, 1], b: [1, 7], ra: 2, rm: 1, rb: 2, curva: 0, cor: veuCor, f: 0 }], { x: 4, y: 4, w: 4, h: 4, r: 1, desce: 4, solta: 0, onda: 1, cor: veuCor, f: 0 }); } };
const pintaVeu = () => {
  const { c } = cort(), W = innerWidth, H = innerHeight; if (!veu) { c.style.background = `rgb(${veuCor.map((n) => Math.round(n * 255))})`; c.style.transform = `translateY(${(veuP - 1) * 101}%)`; return; }
  const fs: Fio[] = [], m = derrama({ left: -40, top: -40, width: W + 80, height: H + 80 }, veuP, veuCor, 2.6, -120, fs, 8, W > 820 ? [2, 5, 0, 6, 3, 1, 4] : undefined); veu.pinta(performance.now() / 1000, [], fs, m);
};
const vaiVeu = (de: number, ate: number, duration: number, ease: string) => { const o = { p: de }; return gsap.to(o, { p: ate, duration, ease, onStart: () => { veuP = de; pintaVeu(); }, onUpdate: () => { veuP = o.p; pintaVeu(); } }); };
let coberto = false, semGL = false;
document.addEventListener('astro:before-swap', (ev: any) => { semGL = document.documentElement.classList.contains('sem-gl'); ev.newDocument.documentElement.classList.add('js', ...(semGL ? ['sem-gl'] : [])); });
document.addEventListener('astro:before-preparation', (ev: any) => {
  voltou = ev.navigationType === 'traverse'; if (!voltou) guarda(); trava = true;
  if (RM.matches) return; const orig = ev.loader, a = ev.sourceElement?.closest?.('a') as HTMLElement | null; const { c, t } = cort(), dono = a?.closest<HTMLElement>('[style*="--cor"]'), hex = (dono?.style.getPropertyValue('--cor') || '#1f4bff').trim();
  preparaVeu(); veuCor = rgb(hex); t.style.color = (dono && getComputedStyle(dono).getPropertyValue('--txt').trim()) || (veuCor[0] * .3 + veuCor[1] * .59 + veuCor[2] * .11 > .6 ? '#07080b' : '#fff'); if (veu) veu.tamanho(innerWidth, innerHeight, 1);
  document.documentElement.classList.remove('abrindo'); t.textContent = a?.dataset.titulo || ''; coberto = true; gsap.set(c, { visibility: 'visible' });
  veuP = 0; pintaVeu(); const cobre = gsap.timeline().add(vaiVeu(0, 1, .78, 'power1.in'), 0).fromTo(t, { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .32, ease: 'power3.out' }, .52);
  ev.loader = async () => { await Promise.all([orig(), cobre.then()]); };
});
// "Baixar currículo": abre as duas opções e fecha ao clicar fora, escolher ou apertar Esc
document.addEventListener('click', (e) => $$<HTMLDetailsElement>('[data-bcv][open]').forEach((d) => { const t = e.target as HTMLElement; if (!d.contains(t) || t.closest('a')) d.open = false; }));
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; $$<HTMLDetailsElement>('[data-bcv][open]').forEach((d) => { d.open = false; $('summary', d)?.focus(); }); });
// tocar um vídeo de referência pausa os outros
document.addEventListener('play', (e) => { const v = e.target as HTMLVideoElement; if (v.matches?.('[data-ref]')) $$<HTMLVideoElement>('[data-ref]').forEach((o) => { if (o !== v) o.pause(); }); }, true);
document.addEventListener('astro:before-swap', fim);
document.addEventListener('astro:after-swap', () => { document.documentElement.classList.add('js', ...(semGL ? ['sem-gl'] : [])); lugar = history.state; });
document.addEventListener('astro:page-load', () => {
  inicio(); 'requestIdleCallback' in window ? requestIdleCallback(preparaVeu, { timeout: 2500 }) : setTimeout(preparaVeu, 1200); if (!coberto) return; coberto = false; const { c, t } = cort(); if (!t.textContent) t.textContent = '';
  // a página nova termina de montar embaixo antes de a gosma escorrer
  requestAnimationFrame(() => requestAnimationFrame(() => gsap.timeline({ delay: .12, onComplete: () => { gsap.set(c, { visibility: 'hidden', clearProps: 'background,transform' }); } }).to(t, { opacity: 0, y: -40, duration: .24, ease: 'power2.in' }, 0).add(vaiVeu(1, 2, .95, 'power1.inOut'), .1)));
});
