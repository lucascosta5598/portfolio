// Gosma: massas arredondadas e tentáculos longos que cobrem as imagens, esticam até a tela de baixo e constroem o quadro seguinte.
// Quem manda é a rolagem; o relógio só dá o balanço. Rolar para cima desfaz tudo.
// A tela é dividida em ladrilhos: só os que têm gosma são desenhados, e cada um calcula só as peças que passam por ele.
export const MAXF = 30, MAXC = 7;
const MAXI = 16, LADO = 72, FOLGA = 64;
const VERT = `#version 300 es
in vec2 a, b; in vec4 i0, i1, i2, i3; in float qn; uniform vec2 R; flat out vec4 l0, l1, l2, l3; flat out float nI;
void main(){ l0 = i0; l1 = i1; l2 = i2; l3 = i3; nI = qn; vec2 p = (b + a) * ${LADO}.; gl_Position = vec4(p.x / R.x * 2. - 1., 1. - p.y / R.y * 2., 0., 1.); }`;
const FRAG = `#version 300 es
precision highp float; out vec4 sai;
uniform vec2 R; uniform float D, t; uniform vec4 M0, M1, M2; flat in vec4 l0, l1, l2, l3; flat in float nI;
uniform vec4 X[${MAXC}], Y[${MAXC}], Z[${MAXC}], F[${MAXF}], G[${MAXF}], H[${MAXF}]; uniform sampler2D A;
// X: centro e metade do tamanho. Y: canto, cobertura (0 imagem limpa, 1 só gosma), qual imagem (6 = quadro), junção. Z: cor, balanço
// M: manto que escorre sobre o quadro. M0 centro e metade; M1 canto, frente que desce, frente que solta, altura das ondas; M2 cor, fase
// F: ponta de cima e de baixo. G: grossura em cima, no meio, embaixo, curva. H: cor, fase
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float gr(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.); vec4 a = vec4(h1(i), h1(i + vec2(1, 0)), h1(i + vec2(0, 1)), h1(i + 1.)) * 6.2832;
  return .5 + .72 * mix(mix(dot(vec2(cos(a.x), sin(a.x)), f), dot(vec2(cos(a.y), sin(a.y)), f - vec2(1, 0)), u.x), mix(dot(vec2(cos(a.z), sin(a.z)), f - vec2(0, 1)), dot(vec2(cos(a.w), sin(a.w)), f - 1.), u.x), u.y); }
float caixa(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float massa(int i, vec2 p){ float b = Z[i].w; vec2 q = p - X[i].xy; if (b > 0.) q += b * vec2(sin(p.y * .021 + t * 1.6 + float(i)), sin(p.x * .017 - t * 1.3 + float(i) * 2.)); return caixa(q, X[i].zw, Y[i].x); }
float fio(int i, vec2 p){
  vec2 a = F[i].xy, v = F[i].zw - a; float L = length(v); if (L < 3.) return length(p - a) - min(G[i].z, G[i].x) * .6; v /= L; float s = dot(p - a, v), h = clamp(s / L, 0., 1.), e = h * L; vec4 g = G[i]; g.w = clamp(g.w, -L * .16, L * .16); g.x = min(g.x, g.y + L * .5); // fio curto não entorta nem incha
  float lado = dot(p - a, vec2(-v.y, v.x)) - g.w * 16. * h * h * (1. - h) * (1. - h) - sin(h * 6. + t * 1.1 + H[i].w) * min(L * .022, 15.) * sin(3.1416 * h) * sin(3.1416 * h);
  float r = g.y * (1. + .3 * sin(e / 46. - t * 2. + H[i].w)) + (g.x - g.y) * exp(-e * e / (g.x * g.x * 4. + 1.)) + (g.z - g.y) * exp(-(L - e) * (L - e) / (g.z * g.z * 5. + 1.));
  float inc = g.w * 32. * h * (1. - h) * (1. - 2. * h) / L; return length(vec2(lado / sqrt(1. + inc * inc), s - e)) - r;
}
int peca(int k){ vec4 v = k < 4 ? l0 : k < 8 ? l1 : k < 12 ? l2 : l3; return int(v[k & 3] + .5); }
float junta(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float corta(float a, float b, float k){ return -junta(-a, -b, k); }
float manto(vec2 p){ float w = M0.z, x = (p.x - M0.x) / w, A = M1.w; vec2 q = p - M0.xy + vec2(sin(p.y * .017 + t * 1.3), sin(p.x * .015 - t)) * 2.5; float d = caixa(q, M0.zw + 5., M1.x);
  float o1 = sin(x * 5.1 + M2.w) * .5 + sin(x * 11.3 - M2.w * 2. + t * .5) * .32 + sin(x * 19. + 1.) * .12, o2 = sin(x * 6.3 - M2.w) * .5 + sin(x * 13.1 + M2.w - t * .4) * .34;
  return corta(corta(d, (p.y - M1.y - o1 * A) / 1.35, 46.), (M1.z + o2 * A - p.y) / 1.35, 46.); }
float so_d(vec2 p){ float d = 1e4; int n = int(nI + .5); for (int k = 0; k < n; k++){ int j = peca(k); d = j == 99 ? junta(d, manto(p), 34.) : j < 10 ? junta(d, massa(j, p), Y[j].w) : junta(d, fio(j - 10, p), 30.); } return d; }
float cena(vec2 p, out vec3 cor){
  float d = 1e4, w = 0.; cor = vec3(0.); int n = int(nI + .5);
  for (int k = 0; k < n; k++){ int j = peca(k); float e; vec3 c;
    if (j == 99) { e = manto(p); d = junta(d, e, 34.); c = M2.rgb; } else if (j < 10) { e = massa(j, p); d = junta(d, e, Y[j].w); c = Z[j].rgb; } else { e = fio(j - 10, p); d = junta(d, e, 30.); c = H[j - 10].rgb; }
    float g = exp(-max(e, -14.) / 13.); cor += c * g; w += g; }
  cor /= max(w, 1e-12); return d;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, R.y * D - gl_FragCoord.y) / D; vec3 c; float d = cena(p, c);
  float so = d < -2. || d > 60. ? 0. : (1. - smoothstep(-30., 26., so_d(p + vec2(10., -20.)))) * .34; vec4 fundo = vec4(vec3(.016, .063, .247) * so, so);
  if (d > 1.5) { sai = fundo; return; }
  // onde ainda se vê a imagem e onde a gosma já cobriu
  float ve = 0., beira = 0., mexe = 0.; vec3 im = vec3(0.);
  int nn = int(nI + .5); float fura = 0.; for (int kk = 0; kk < nn; kk++){
    int i = peca(kk); if (i > 9) continue; float e = -massa(i, p); if (e < -1.) continue; float co = Y[i].y; mexe = max(mexe, min(co * 8., 1.));
    float q = e / min(X[i].z, X[i].w), n = gr(p / 82. + vec2(0., -t * .16)) * .82 + gr(p / 37. + 5.) * .18, lim = mix(-.5, 1.42, co), k = q - (n - .5) * .95 * min(co * 5., 1.) - lim, v = smoothstep(-.02, .02, k);
    if (v <= 0. && k < -.3) continue;
    vec2 u = (p - X[i].xy) / X[i].zw * .5 + .5; vec3 m;
    // quadro de destino: onde a gosma abre, fica transparente e aparece o quadro de verdade, que está embaixo
    if (Y[i].z > 5.5) { fura = 1.; m = vec3(0.); } else { fura = 0.; m = texture(A, vec2((Y[i].z + clamp(u.x, .003, .997)) / 6., clamp(u.y, .003, .997))).rgb; }
    im = m; ve = v; beira = (1. - smoothstep(0., .2, abs(k + .02))) * min(co * 6., 1.);
  }
  vec3 g = c; float len = 1.;
  if ((ve < 1. || d > -3.) && d < -34.) { vec2 s = vec2(p.x / 118., p.y / 190. - t * .2); float o = gr(s); vec3 N = normalize(vec3(vec2(gr(s + vec2(.1, 0.)) - o, gr(s + vec2(0., .1)) - o) * 1.15 + vec2(0., beira * .5 * (1. - ve)), .62)); g = c * (.8 + .24 * N.z - .3 * smoothstep(.1, 1., N.y)) + pow(max(dot(N, normalize(vec3(-.42, -.62, .66))), 0.), 46.) * .95 + pow(max(dot(N, normalize(vec3(.72, .12, .62))), 0.), 22.) * .2; }
  else if (ve < 1. || d > -3.){
    float ax = so_d(p + vec2(1.5, 0.)), ay = so_d(p + vec2(0., 1.5)); vec2 dg = vec2(ax - d, ay - d) / 1.5; len = max(length(dg), .35);
    float gros = clamp(-d / len / 24., 0., 1.); vec2 n = dg / len * pow(1. - gros, 1.25);
    vec2 s = vec2(p.x / 118., p.y / 190. - t * .2); float o = gr(s); n += vec2(gr(s + vec2(.1, 0.)) - o, gr(s + vec2(0., .1)) - o) * 1.15; n.y += beira * .5 * (1. - ve);
    vec3 N = normalize(vec3(n, .62)); float l1 = pow(max(dot(N, normalize(vec3(-.42, -.62, .66))), 0.), 46.), l2 = pow(max(dot(N, normalize(vec3(.72, .12, .62))), 0.), 22.);
    g = c * (.8 + .24 * N.z - .3 * smoothstep(.1, 1., n.y)); g += l1 * .95 + l2 * .2 + smoothstep(.5, 1., -n.y) * .12;
  }
  g = mix(c, g, max(mexe, 1. - ve)); im *= 1. - beira * .28 * ve;
  float al = 1. - smoothstep(-.7, .7, d / len); vec4 q = fura * ve > 0. ? vec4(g, 1.) * (1. - ve) + vec4(0., 0., 0., beira * .28 * ve) : vec4(mix(g, im, ve), 1.); sai = clamp(q, 0., 1.) * al + fundo * (1. - al) * (1. - fura * ve);
}`;
export type Cor = [number, number, number];
export interface Massa { x: number; y: number; w: number; h: number; r: number; co: number; i: number; k: number; cor: Cor; b: number }
export interface Fio { a: [number, number]; b: [number, number]; ra: number; rm: number; rb: number; curva: number; cor: Cor; f: number }
export interface Manto { x: number; y: number; w: number; h: number; r: number; desce: number; solta: number; onda: number; cor: Cor; f: number }
export const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as Cor;
export function criaGosma(tela: HTMLCanvasElement, imgs: HTMLImageElement[], cores: string[], falhou: () => void, fino = false) {
  const gl = tela.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const sh = (tipo: number, src: string) => { const s = gl.createShader(tipo)!; gl.shaderSource(s, src); gl.compileShader(s); return s; }, pr = gl.createProgram()!;
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('gosma:', gl.getProgramInfoLog(pr), ...gl.getAttachedShaders(pr)!.map((s) => gl.getShaderInfoLog(s))); return null; }
  gl.useProgram(pr); const liga = (n: string, t: number, passo: number, de: number, div: number) => { const l = gl.getAttribLocation(pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, t, gl.FLOAT, false, passo, de); gl.vertexAttribDivisor(l, div); };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); liga('a', 2, 0, 0, 0);
  const CAMPO = 3 + MAXI, lista = new Float32Array(CAMPO * 1600); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, lista.byteLength, gl.DYNAMIC_DRAW); liga('b', 2, CAMPO * 4, 0, 1); liga('qn', 1, CAMPO * 4, 8, 1); [0, 1, 2, 3].forEach((k) => liga('i' + k, 4, CAMPO * 4, 12 + k * 16, 1));
  const L: Record<string, WebGLUniformLocation | null> = {}, u = (n: string) => (n in L ? L[n] : (L[n] = gl.getUniformLocation(pr, n)));
  for (const un of [0]) { gl.activeTexture(gl.TEXTURE0 + un); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.uniform1i(u('A'), 0);
  let W = 0, H = 0, D = 1, prop = 0, viva = true, corte = 1, media = 16, conta = 0; const folha = document.createElement('canvas');
  const some = (e: Event) => { e.preventDefault(); viva = false; falhou(); }; tela.addEventListener('webglcontextlost', some);
  // as seis imagens lado a lado numa textura só, já com o fundo colorido
  const monta = () => { if (!imgs.length) return; const lw = 512, lh = Math.round(512 * prop), cx = folha.getContext('2d')!; folha.width = lw * 6; folha.height = lh; imgs.forEach((im, i) => { cx.fillStyle = cores[i]; cx.fillRect(i * lw, 0, lw, lh); if (!im.complete || !im.naturalWidth) return; const e = Math.min(lw / im.naturalWidth, lh / im.naturalHeight) * 1.02, w = im.naturalWidth * e, h = im.naturalHeight * e; cx.save(); cx.beginPath(); cx.rect(i * lw, 0, lw, lh); cx.clip(); cx.drawImage(im, i * lw + (lw - w) / 2, (lh - h) / 2, w, h); cx.restore(); }); if (!viva) return; gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, folha); };
  imgs.forEach((im) => { if (!im.complete) im.addEventListener('load', () => { if (prop) monta(); }, { once: true }); });
  const X = new Float32Array(MAXC * 4), Y = X.slice(), Z = X.slice(), F = new Float32Array(MAXF * 4), G = F.slice(), Q = F.slice();
  const eu = {
    tamanho(w: number, h: number, p: number) { W = w; H = h; D = Math.min(devicePixelRatio || 1, imgs.length || fino ? 1.5 : 1) * corte; tela.width = Math.round(W * D); tela.height = Math.round(H * D); gl.viewport(0, 0, tela.width, tela.height); if (Math.abs(p - prop) > .002) { prop = p; monta(); } },
    // aparelho fraco: desenha com menos pontos até a rolagem ficar lisa
    ritmo(dt: number) { if (dt > 200) return; media += (dt - media) * .08; if (++conta > 24 && media > 21 && corte > .5) { corte = Math.max(.5, corte * .8); conta = 0; media = 16; eu.tamanho(W, H, prop); } },
    pinta(t: number, ms: Massa[], fs: Fio[], mt: Manto | null = null) {
      if (!viva) return; const nc = Math.min(ms.length, MAXC), nf = Math.min(fs.length, MAXF);
      for (let i = 0; i < nc; i++) { const m = ms[i]; X.set([m.x, m.y, m.w / 2, m.h / 2], i * 4); Y.set([m.r, m.co, m.i, Math.max(m.k, .5)], i * 4); Z.set([...m.cor, m.b], i * 4); }
      for (let i = 0; i < nf; i++) { const f = fs[i]; F.set([...f.a, ...f.b], i * 4); G.set([f.ra, f.rm, f.rb, f.curva], i * 4); Q.set([...f.cor, f.f], i * 4); }
      gl.uniform2f(u('R'), W, H); gl.uniform1f(u('D'), D); gl.uniform1f(u('t'), t % 3600); 
      if (mt) { gl.uniform4f(u('M0'), mt.x, mt.y, mt.w / 2, mt.h / 2); gl.uniform4f(u('M1'), mt.r, mt.desce, mt.solta, mt.onda); gl.uniform4f(u('M2'), ...mt.cor, mt.f); }
      gl.uniform4fv(u('X'), X); gl.uniform4fv(u('Y'), Y); gl.uniform4fv(u('Z'), Z); gl.uniform4fv(u('F'), F); gl.uniform4fv(u('G'), G); gl.uniform4fv(u('H'), Q);
      // quais peças passam por cada ladrilho
      let q = 0; const raio = LADO * .7072 + FOLGA, cols = Math.ceil(W / LADO), lins = Math.ceil(H / LADO);
      for (let l = 0; l < lins; l++) for (let c = 0; c < cols && q < 1600; c++) {
        const px = (c + .5) * LADO, py = (l + .5) * LADO, o = q * CAMPO; let k = 0;
        if (mt) { const a = Math.max(mt.solta - mt.onda, mt.y - mt.h / 2), b = Math.min(mt.desce + mt.onda, mt.y + mt.h / 2); if (b > a && Math.abs(px - mt.x) < mt.w / 2 + raio && py > a - raio && py < b + raio) lista[o + 3 + k++] = 99; }
        for (let i = 0; i < nc; i++) { const m = ms[i]; if (Math.hypot(Math.max(Math.abs(px - m.x) - m.w / 2, 0), Math.max(Math.abs(py - m.y) - m.h / 2, 0)) < raio + m.b * 1.5) lista[o + 3 + k++] = i; }
        for (let i = 0; i < nf && k < MAXI; i++) { const f = fs[i], ax = f.a[0], ay = f.a[1], vx = f.b[0] - ax, vy = f.b[1] - ay, L2 = vx * vx + vy * vy, h = L2 ? Math.min(1, Math.max(0, ((px - ax) * vx + (py - ay) * vy) / L2)) : 0, g = Math.max(f.ra, f.rm * 1.3, f.rb) + Math.min(Math.abs(f.curva), Math.sqrt(L2) * .16) + 15; const dx = px - ax - vx * h, dy = py - ay - vy * h; if (dx * dx + dy * dy < (raio + g) ** 2) lista[o + 3 + k++] = 10 + i; }
        if (k) { lista[o] = c; lista[o + 1] = l; lista[o + 2] = k; q++; }
      }
      gl.clear(gl.COLOR_BUFFER_BIT); // sem isto, quando nada é desenhado, a gosma anterior ficava parada na tela
      if (q) { gl.bufferSubData(gl.ARRAY_BUFFER, 0, lista, 0, q * CAMPO); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q); }
    },
    fecha() { viva = false; tela.removeEventListener('webglcontextlost', some); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
  return eu;
}
