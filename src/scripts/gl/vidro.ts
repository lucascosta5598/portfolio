// Lente de vidro do menu do celular: calcula a refração do menu preto dentro da lente, em qualquer navegador.
const VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}';
const FRAG = `precision highp float;varying vec2 v;uniform vec2 T,L;uniform float bx,bw,bh,r,px,f;
float cx(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float barra(vec2 p,float k,float e){vec2 s=p*vec2(1.-k*1.5*e,1.-k*e);return smoothstep(px,-px,cx(s-vec2(bx,0.),vec2(bw,bh),bh));}
void main(){vec2 p=v*T*vec2(1.,-1.);float d=cx(p,L,r);if(d>px*2.){gl_FragColor=vec4(0.);return;}
 vec2 u=p/L;float q=dot(u,u),e=q*q*(.42+.58*q);
 float a=barra(p,.108*f,e),b=barra(p,.118*f,e),c=barra(p,.128*f,e),pr=max(a,max(b,c));
 vec2 n=normalize(p/(L*L));float fund=-d,luz=dot(n,normalize(vec2(-.55,-.83)));
 vec4 o=vec4(vec3(.035)*pr,pr);
 // vidro limpo fora do menu
 float g=(1.-pr)*(.10+.16*smoothstep(8.,0.,fund));o=vec4(o.rgb+g,o.a+g*(1.-o.a));
 // franja azul na borda refratada
 float fr=clamp(abs(a-c),0.,1.);o.rgb=mix(o.rgb,vec3(.13,.42,.95),fr*.8);o.a=max(o.a,fr*.8);
 // luz que entra pelos lados e o fio brilhante da borda
 float lado=pow(clamp(abs(u.x),0.,1.),7.)*smoothstep(9.,0.,fund)*(.30+.34*max(-luz,0.));o.rgb+=lado;o.a=max(o.a,lado);
 float fio=smoothstep(1.1,.25,abs(fund-.55))*(.34+.62*pow(abs(luz),1.6));o.rgb+=fio*(1.-o.rgb);o.a=max(o.a,fio);
 float m=smoothstep(px*.7,-px*.7,d);gl_FragColor=vec4(o.rgb,o.a)*m;}`;
export function criaVidro(tela: HTMLCanvasElement) {
  const gl = tela.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const pr = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(pr, sh); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('vidro:', ...gl.getAttachedShaders(pr)!.map((s) => gl.getShaderInfoLog(s))); return null; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); const a = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u: Record<string, WebGLUniformLocation | null> = {}; for (const n of ['T', 'L', 'bx', 'bw', 'bh', 'r', 'px', 'f']) u[n] = gl.getUniformLocation(pr, n); let W = 0, H = 0, D = 1;
  return {
    tamanho(w: number, h: number) { W = w; H = h; D = Math.min(devicePixelRatio || 1, 3); tela.width = Math.round(w * D); tela.height = Math.round(h * D); gl.viewport(0, 0, tela.width, tela.height); },
    /** centro do menu em relação à lente, meia largura e meia altura do menu, meia lente e força da refração */
    pinta(bx: number, bw: number, bh: number, lx: number, ly: number, f: number) { gl.uniform2f(u.T, W / 2, H / 2); gl.uniform2f(u.L, lx, ly); gl.uniform1f(u.bx, bx); gl.uniform1f(u.bw, bw); gl.uniform1f(u.bh, bh); gl.uniform1f(u.r, Math.min(lx, ly) * .86); gl.uniform1f(u.px, .6 / D + .25); gl.uniform1f(u.f, f); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); },
    fecha() { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
