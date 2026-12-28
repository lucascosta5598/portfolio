// Um único canvas fixo para o site todo: vidro canelado, monograma e a planta das camadas.
import {
  Color, ExtrudeGeometry, Group, LinearFilter, Mesh, NoToneMapping, OrthographicCamera, PerspectiveCamera,
  PlaneGeometry, Scene, ShaderMaterial, Shape, Vector2, WebGLRenderer, WebGLRenderTarget,
} from 'three';

export interface Estado { vidro: number; sentido: number; mono: number; camadas: number; andar: number; saida: number; mx: number; my: number; contato: number }
export const estado: Estado = { vidro: 0, sentido: 0, mono: 0, camadas: 0, andar: 0, saida: 0, mx: 0, my: 0, contato: 0 };

const LUZ = `precision highp float; uniform vec2 uRes; uniform float uTime,uRibs,uBend,uModo; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float blob(vec2 p,vec2 c,vec2 r){ vec2 d=(p-c)/r; return exp(-dot(d,d)); }
vec3 light(vec2 p){ float t=uTime*.15; float y=.10*sin(p.x*2.2+t*2.)+.06*sin(p.x*4.1-t);
  float a=blob(p,vec2(.35*sin(t)+.1,y+.02),vec2(.95,.17)); float b=blob(p,vec2(.5+.12*cos(t*.8),-.28),vec2(.26,.5));
  float k1=clamp(a*.92+.8*b,0.,1.);
  float arco=blob(p,vec2(.12*sin(t),-.62+.03*sin(t*1.7)),vec2(.85,.36)); float k=mix(k1,clamp(arco*1.15,0.,1.),uModo);
  vec3 base=vec3(.012,.014,.024),glow=vec3(.05,.22,1.),hot=vec3(.86,.93,1.);
  return mix(mix(base,glow,smoothstep(.05,.68,k)),hot,smoothstep(.68,1.,k)); }
void main(){ vec2 uv=vUv; float asp=uRes.x/uRes.y; float s=uv.x*uRibs,id=floor(s),x=fract(s)*2.-1.; float n=x*sqrt(max(1.-.75*x*x,0.));
  vec2 p=vec2((uv.x-.5)*min(asp,1.9),uv.y-.5); p.x-=n*uBend; p.y+=(hash(vec2(id,3.))-.5)*.05;
  vec3 c=vec3(light(p+vec2(.006,0)).r,light(p).g,light(p-vec2(.006,0)).b); float aa=2.*uRibs/uRes.x; float gr=smoothstep(1.-aa*2.,1.,abs(x));
  c*=mix(1.,.72,gr)*(.90+.10*(1.-x*x)); c+=.05*(1.-smoothstep(0.,.25,abs(x+.55)))*dot(c,vec3(.33));
  c+=(hash(gl_FragCoord.xy)-.5)/255.*2.; gl_FragColor=vec4(c,1.); }`;
const VERT = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;

function formaMonograma() {
  // o C mora dentro do ângulo do L
  const e = .4, l = new Shape(); l.moveTo(-1.6, 1.3); l.lineTo(-1.6 + e, 1.3); l.lineTo(-1.6 + e, -1.3 + e); l.lineTo(1.6, -1.3 + e); l.lineTo(1.6, -1.3); l.lineTo(-1.28, -1.3); l.quadraticCurveTo(-1.6, -1.3, -1.6, -.98); l.closePath();
  const c = new Shape(), x0 = -.9, x1 = 1.6, y0 = 1.3, y1 = -.6, r = .72, q = r - e;
  c.moveTo(x1, y0); c.lineTo(x0 + r, y0); c.absarc(x0 + r, y0 - r, r, Math.PI / 2, Math.PI, false); c.lineTo(x0, y1 + r); c.absarc(x0 + r, y1 + r, r, Math.PI, Math.PI * 1.5, false); c.lineTo(x1, y1); c.lineTo(x1, y1 + e); c.lineTo(x0 + r, y1 + e);
  c.absarc(x0 + r, y1 + r, q, Math.PI * 1.5, Math.PI, true); c.lineTo(x0 + e, y0 - r); c.absarc(x0 + r, y0 - r, q, Math.PI, Math.PI / 2, true); c.lineTo(x1, y0 - e); c.closePath();
  return [l, c];
}

export function iniciarPalco(canvas: HTMLCanvasElement, op: { leve: boolean; parado: boolean }) {
  const r = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setClearColor(0, 0); r.autoClear = false; r.toneMapping = NoToneMapping;
  let dpr = Math.min(devicePixelRatio, op.leve ? 1.25 : 1.75);
  const orto = new OrthographicCamera(-1, 1, 1, -1, 0, 1), cam = new PerspectiveCamera(30, 1, .1, 60);
  const alvo = new WebGLRenderTarget(4, 4, { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
  const quad = new PlaneGeometry(2, 2);
  const luz = new ShaderMaterial({ vertexShader: VERT, fragmentShader: LUZ, uniforms: { uRes: { value: new Vector2() }, uTime: { value: 4 }, uRibs: { value: 48 }, uBend: { value: .16 }, uModo: { value: 0 } } });
  const cLuz = new Scene(); cLuz.add(new Mesh(quad, luz));
  // cobre a tela com o vidro, com borda canelada
  const cobre = new ShaderMaterial({ vertexShader: VERT, transparent: true, premultipliedAlpha: false, depthTest: false, depthWrite: false,
    uniforms: { uTex: { value: alvo.texture }, uW: { value: 0 }, uS: { value: 0 }, uRibs: luz.uniforms.uRibs, uTime: luz.uniforms.uTime },
    fragmentShader: `precision highp float; uniform sampler2D uTex; uniform float uW,uS,uRibs; varying vec2 vUv; float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ float s=vUv.x*uRibs,id=floor(s),x=fract(s)*2.-1.; float ond=.10*sin(id*.55)+.12*hash(vec2(id,9.))-.05*x*x;
      float y=mix(vUv.y,1.-vUv.y,uS); float edge=uW*1.5-.25+ond; float a=1.-smoothstep(edge-.10,edge+.02,y); vec3 c=texture2D(uTex,vUv).rgb; float beira=smoothstep(.0,.16,a)*(1.-smoothstep(.5,1.,a)); c+=vec3(.05,.2,.9)*beira*.5; gl_FragColor=vec4(c,a); }` });
  const cCobre = new Scene(); cCobre.add(new Mesh(quad, cobre));
  // monograma: refrata o vidro atrás, com fresnel e reflexos de estúdio
  const mm = new ShaderMaterial({ transparent: true, uniforms: { uTex: { value: alvo.texture }, uRes: luz.uniforms.uRes, uA: { value: 0 }, uAzul: { value: 0 }, uTime: luz.uniforms.uTime },
    vertexShader: `varying vec3 vN,vV,vW; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `precision highp float; uniform sampler2D uTex; uniform vec2 uRes; uniform float uA,uTime,uAzul; varying vec3 vN,vV,vW;
      vec3 est(vec3 d){ float k=smoothstep(.55,.62,d.y)*smoothstep(.98,.9,d.y); float t=smoothstep(.62,.7,d.x)*smoothstep(.95,.86,d.x)*smoothstep(-.7,-.3,d.y); float b=smoothstep(-.55,-.66,d.x)*smoothstep(-.2,.3,d.y);
        return vec3(.03,.045,.09)+vec3(.92,.96,1.)*(k*.95+t*.8)+vec3(.1,.3,1.)*b*.9+vec3(.04,.1,.4)*smoothstep(.2,-1.,d.y); }
      void main(){ vec3 n=normalize(vN),v=normalize(vV); if(!gl_FrontFacing) n=-n; vec2 uv=gl_FragCoord.xy/uRes; float f=pow(1.-max(dot(n,v),0.),2.6);
        vec2 o=n.xy*.16; vec3 rf=vec3(texture2D(uTex,uv-o*1.035+vec2(.0,.06)).r,texture2D(uTex,uv-o+vec2(.0,.06)).g,texture2D(uTex,uv-o*.965+vec2(.0,.06)).b);
        vec3 e=est(reflect(-v,n)); vec3 c=rf*vec3(.72,.82,1.)*.85+vec3(.02,.03,.06); c=mix(c,e*1.25+rf*.25,.26+.74*f); c+=vec3(.55,.7,1.)*f*.35; c+=uAzul*(vec3(.06,.2,.95)*(.35+.65*max(n.y*.6+n.x*.5+.35,0.))+vec3(.5,.62,.9)*f); gl_FragColor=vec4(c,uA); }` });
  const mono = new Group(); for (const s of formaMonograma()) { const g = new ExtrudeGeometry(s, { depth: .42, bevelEnabled: true, bevelThickness: .07, bevelSize: .06, bevelSegments: op.leve ? 4 : 7, curveSegments: 20 }); g.translate(0, 0, -.21); mono.add(new Mesh(g, mm)); }
  const cMono = new Scene(); cMono.add(mono); cam.position.set(0, 0, 9);
  const fundo = new Color('#07080b');

  let W = 1, H = 1;
  const medir = () => { W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight; r.setPixelRatio(dpr); r.setSize(W, H, false); const e = op.leve ? .8 : 1; alvo.setSize(Math.round(W * dpr * e), Math.round(H * dpr * e)); luz.uniforms.uRes.value.set(W * dpr, H * dpr); luz.uniforms.uRibs.value = W < 700 ? 20 : Math.round(W / 30); luz.uniforms.uBend.value = W < 700 ? .12 : .16; for (const c of [cam]) { c.aspect = W / H; c.updateProjectionMatrix(); } };
  medir();

  let vivo = true, id = 0, ant = performance.now(), lentos = 0, sx = 0, sy = 0; const t0 = ant;
  
  function quadro(agora: number) {
    if (!vivo) return; id = requestAnimationFrame(quadro);
    const e = estado, ativo = e.vidro > .001 || e.camadas > .001;
    canvas.style.visibility = ativo ? 'visible' : 'hidden'; const dt = agora - ant; ant = agora; if (!ativo || document.hidden) return;
    desenhar(op.parado ? 4 : 4 + (agora - t0) / 1000);
    // cai a resolução se os quadros atrasarem
    lentos = dt > 34 && dt < 400 ? lentos + 1 : Math.max(0, lentos - .5); if (lentos > 40 && dpr > .75) { dpr = Math.max(.75, dpr * .8); lentos = 0; medir(); }
  }
  function desenhar(t: number) {
    const e = estado; luz.uniforms.uTime.value = t; sx += (e.mx - sx) * .06; sy += (e.my - sy) * .06;
    r.setClearColor(fundo, e.camadas > .001 ? 1 : 0); r.setRenderTarget(null); r.clear();
    if (e.vidro > .001) {
      luz.uniforms.uModo.value = e.contato; r.setRenderTarget(alvo); r.clear(); r.render(cLuz, orto); r.setRenderTarget(null);
      cobre.uniforms.uW.value = e.vidro; cobre.uniforms.uS.value = e.sentido; r.render(cCobre, orto);
      if (e.mono > .001) { const estreito = W / H < .8; mm.uniforms.uA.value = Math.min(1, e.mono * 1.6); mm.uniforms.uAzul.value = e.contato; const s = (estreito ? .52 : .82) * (.72 + .28 * e.mono) * (1 + e.saida * 1.4) * (e.contato > .5 ? .5 : 1); mono.scale.setScalar(s);
        mono.position.set(e.contato > .5 ? 0 : estreito ? 0 : 1.95, e.contato > .5 ? (estreito ? 1.75 : 1.38) : estreito ? .95 : .12, e.saida * 3); mono.rotation.set(.12 + sy * .22 + Math.sin(t * .5) * .05, -.52 + sx * .4 + Math.sin(t * .37) * .16 + (1 - e.mono) * 1.5 + e.saida * 1.1, .02); r.clearDepth(); r.render(cMono, cam); }
    }
  }
  const mouse = (ev: PointerEvent) => { if (ev.pointerType !== 'mouse') return; estado.mx = ev.clientX / innerWidth * 2 - 1; estado.my = ev.clientY / innerHeight * 2 - 1; };
  const ro = new ResizeObserver(medir); ro.observe(canvas); if (!op.parado) addEventListener('pointermove', mouse, { passive: true });
  r.compile(cMono, cam); r.compile(cLuz, orto); r.compile(cCobre, orto); // evita engasgo na primeira aparição
  id = requestAnimationFrame(quadro);
  return { desenhar, parar() { vivo = false; cancelAnimationFrame(id); ro.disconnect(); removeEventListener('pointermove', mouse); r.dispose(); alvo.dispose(); r.forceContextLoss(); } };
}
