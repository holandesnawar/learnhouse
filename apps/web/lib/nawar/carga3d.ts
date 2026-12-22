/**
 * La «N» de Nawar en 3D que gira (22/12/2026). El efecto lo pasó el usuario
 * (nawar-carga-3d): la N da una vuelta que se frena de frente, y el pétalo salta
 * y vuelve a su sitio. Lo usa la entrada de la app (IntroApp).
 *
 * Aquí, el dibujo: WebGL2 sobre cualquier lienzo, sin tocar la página, para
 * que pueda ir en un hilo aparte (`carga3d.worker.ts`): mientras gira, la
 * escuela se está montando en el hilo principal y ahí daría tirones. El contorno
 * del logo viene ya en puntos (en el original se medía en la página).
 */

/** Segundos de cada vuelta. */
export const VUELTA = 2.2

// Contorno de las dos piezas (N y pétalo), en el espacio del dibujo: x, y, x, y…
const PIEZAS = [
  [-0.75,0.63,-0.71,0.618,-0.671,0.605,-0.633,0.591,-0.595,0.576,-0.557,0.56,-0.52,0.542,-0.484,0.524,-0.448,0.505,-0.412,0.484,-0.378,0.462,-0.344,0.44,-0.31,0.416,-0.277,0.392,-0.245,0.366,-0.214,0.34,-0.183,0.313,-0.153,0.285,-0.124,0.257,-0.096,0.227,-0.068,0.197,-0.041,0.167,-0.015,0.135,0.011,0.103,0.036,0.071,0.061,0.038,0.085,0.005,0.108,-0.028,0.131,-0.063,0.153,-0.097,0.174,-0.132,0.196,-0.167,0.216,-0.202,0.237,-0.237,0.255,-0.265,0.257,-0.224,0.26,-0.184,0.264,-0.143,0.27,-0.103,0.278,-0.062,0.287,-0.022,0.297,0.017,0.309,0.056,0.323,0.095,0.338,0.133,0.355,0.17,0.373,0.207,0.393,0.243,0.414,0.278,0.437,0.312,0.46,0.345,0.486,0.377,0.513,0.408,0.541,0.437,0.57,0.466,0.6,0.493,0.632,0.52,0.664,0.545,0.698,0.568,0.732,0.591,0.767,0.612,0.803,0.63,0.829,0.603,0.843,0.565,0.856,0.526,0.868,0.487,0.88,0.448,0.89,0.408,0.9,0.369,0.909,0.329,0.917,0.288,0.924,0.248,0.93,0.208,0.935,0.167,0.939,0.126,0.942,0.086,0.944,0.045,0.945,0.004,0.945,-0.037,0.943,-0.078,0.941,-0.119,0.938,-0.16,0.933,-0.2,0.927,-0.241,0.92,-0.281,0.912,-0.321,0.902,-0.361,0.891,-0.4,0.879,-0.439,0.866,-0.478,0.851,-0.516,0.835,-0.554,0.818,-0.591,0.799,-0.627,0.779,-0.663,0.758,-0.698,0.735,-0.732,0.712,-0.765,0.686,-0.797,0.658,-0.827,0.626,-0.853,0.591,-0.873,0.553,-0.887,0.513,-0.896,0.472,-0.9,0.431,-0.9,0.39,-0.9,0.349,-0.9,0.308,-0.9,0.268,-0.894,0.229,-0.883,0.192,-0.865,0.159,-0.84,0.132,-0.81,0.108,-0.777,0.085,-0.743,0.062,-0.709,0.04,-0.675,0.018,-0.64,-0.004,-0.606,-0.026,-0.571,-0.047,-0.536,-0.068,-0.501,-0.089,-0.466,-0.109,-0.43,-0.129,-0.394,-0.149,-0.358,-0.168,-0.322,-0.187,-0.286,-0.205,-0.25,-0.223,-0.213,-0.241,-0.176,-0.259,-0.139,-0.276,-0.102,-0.28,-0.128,-0.281,-0.169,-0.282,-0.21,-0.282,-0.251,-0.281,-0.292,-0.281,-0.333,-0.279,-0.374,-0.278,-0.415,-0.276,-0.455,-0.273,-0.496,-0.27,-0.537,-0.267,-0.578,-0.263,-0.619,-0.259,-0.659,-0.254,-0.7,-0.25,-0.741,-0.245,-0.781,-0.246,-0.822,-0.261,-0.86,-0.292,-0.886,-0.331,-0.898,-0.372,-0.9,-0.412,-0.9,-0.453,-0.9,-0.494,-0.9,-0.535,-0.895,-0.574,-0.883,-0.609,-0.862,-0.639,-0.834,-0.665,-0.803,-0.689,-0.77,-0.712,-0.736,-0.734,-0.701,-0.754,-0.666,-0.772,-0.629,-0.789,-0.592,-0.805,-0.555,-0.819,-0.516,-0.832,-0.477,-0.844,-0.438,-0.855,-0.399,-0.864,-0.359,-0.871,-0.319,-0.878,-0.278,-0.884,-0.238,-0.888,-0.197,-0.891,-0.156,-0.894,-0.115,-0.895,-0.075,-0.895,-0.034,-0.894,0.007,-0.893,0.048,-0.89,0.089,-0.886,0.13,-0.882,0.17,-0.877,0.211,-0.871,0.251,-0.863,0.292,-0.855,0.332,-0.847,0.372,-0.837,0.412,-0.827,0.451,-0.816,0.491,-0.804,0.53,-0.791,0.568,-0.778,0.607],
  [0.048,0.905,0.068,0.889,0.089,0.872,0.109,0.855,0.128,0.837,0.147,0.818,0.166,0.8,0.184,0.78,0.202,0.761,0.219,0.74,0.236,0.72,0.252,0.699,0.267,0.678,0.282,0.656,0.297,0.633,0.311,0.611,0.324,0.588,0.337,0.565,0.349,0.541,0.36,0.517,0.371,0.493,0.381,0.468,0.39,0.444,0.399,0.419,0.406,0.393,0.393,0.371,0.377,0.349,0.362,0.328,0.348,0.305,0.335,0.282,0.322,0.259,0.309,0.236,0.297,0.213,0.286,0.189,0.276,0.164,0.265,0.14,0.256,0.115,0.247,0.09,0.239,0.065,0.231,0.04,0.224,0.014,0.217,-0.011,0.206,-0.034,0.186,-0.019,0.171,0.003,0.157,0.025,0.141,0.046,0.126,0.068,0.11,0.089,0.094,0.11,0.078,0.132,0.062,0.152,0.045,0.173,0.029,0.193,0.011,0.213,-0.006,0.233,-0.024,0.253,-0.042,0.272,-0.06,0.291,-0.079,0.31,-0.098,0.329,-0.117,0.347,-0.136,0.365,-0.156,0.383,-0.176,0.4,-0.196,0.417,-0.217,0.433,-0.238,0.45,-0.259,0.466,-0.28,0.482,-0.275,0.507,-0.264,0.532,-0.254,0.556,-0.242,0.58,-0.23,0.603,-0.217,0.626,-0.204,0.649,-0.19,0.672,-0.175,0.694,-0.16,0.715,-0.144,0.736,-0.127,0.757,-0.11,0.778,-0.093,0.797,-0.075,0.817,-0.056,0.836,-0.037,0.854,-0.018,0.872,0.002,0.89,0.023,0.906],
]

export interface Dibujo {
  /** Pinta el momento `t` de la vuelta (0 a 1; 0 = de frente). */
  pintar(t: number): void
  /** Menos píxeles, para móviles que no llegan. */
  tamano(lado: number): void
  soltar(): void
}

type Lienzo = HTMLCanvasElement | OffscreenCanvas

/** Prepara el dibujo; `null` si el móvil no puede (sin WebGL2 de verdad). */
export function montar3d(lienzo: Lienzo, lado: number, oscuro: boolean): Dibujo | null {
  const gl = (lienzo as HTMLCanvasElement).getContext('webgl2', {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    failIfMajorPerformanceCaveat: true,
  }) as WebGL2RenderingContext | null
  if (!gl) return null

  // Distancia al borde de cada pieza.
  const G = 160
  const campo = new Float32Array(G * G * 4)
  PIEZAS.forEach((P, k) => {
    const m = P.length / 2
    for (let y = 0; y < G; y++)
      for (let x = 0; x < G; x++) {
        const X = ((x + 0.5) / G) * 2.8 - 1.4
        const Y = ((y + 0.5) / G) * 2.8 - 1.4
        let d = 1e9
        let dentro = false
        for (let i = 0; i < m; i++) {
          const a = i * 2
          const b = ((i + 1) % m) * 2
          const ax = P[a]
          const ay = P[a + 1]
          const ex = P[b] - ax
          const ey = P[b + 1] - ay
          const wx = X - ax
          const wy = Y - ay
          let h = (wx * ex + wy * ey) / (ex * ex + ey * ey + 1e-12)
          h = h < 0 ? 0 : h > 1 ? 1 : h
          const dx = wx - ex * h
          const dy = wy - ey * h
          const dd = dx * dx + dy * dy
          if (dd < d) d = dd
          if (ay > Y !== P[b + 1] > Y && X < (ex * (Y - ay)) / ey + ax) dentro = !dentro
        }
        campo[(y * G + x) * 4 + k] = (dentro ? -1 : 1) * Math.sqrt(d)
      }
  })
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, G, G, 0, gl.RGBA, gl.FLOAT, campo)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)

  const programa = gl.createProgram()!
  for (const [tipo, texto] of [
    [gl.VERTEX_SHADER, VERTICES],
    [gl.FRAGMENT_SHADER, FRAGMENTOS],
  ] as [number, string][]) {
    const s = gl.createShader(tipo)!
    gl.shaderSource(s, texto)
    gl.compileShader(s)
    gl.attachShader(programa, s)
  }
  gl.linkProgram(programa)
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null
  gl.useProgram(programa)
  const u = (n: string) => gl.getUniformLocation(programa, n)
  const uA = u('uA')
  const uB = u('uB')
  const uL = u('uL')
  gl.uniform1f(u('uC'), oscuro ? 1 : 0)

  const tamano = (px: number) => {
    lienzo.width = px
    lienzo.height = px
    gl.viewport(0, 0, px, px)
    gl.uniform1f(uL, px)
  }
  tamano(lado)

  // Giro que se frena de frente y acelera por detrás.
  const giro = (t: number) => 6.28318 * t - 0.8 * Math.sin(6.28318 * t)
  return {
    pintar(t) {
      const salto = 0.34 * Math.pow(Math.sin(Math.PI * t), 3)
      // Al aterrizar, el pétalo se hunde un pelín y vuelve.
      const r = (t + 0.12) % 1
      const bote = r < 0.24 ? -0.035 * Math.sin((r / 0.24) * Math.PI) : 0
      gl.uniform4f(uA, giro(t) - 0.22, 0.13 + 0.05 * Math.sin(6.28318 * t), 0.03 * Math.sin(6.28318 * t), 0)
      gl.uniform4f(uB, giro(t - 0.045) - giro(-0.045) - 0.22, salto + bote, 0, 0)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
    tamano,
    soltar() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}

/** Da vueltas hasta que se para. Si el móvil no llega, baja los píxeles. */
export function girar(dibujo: Dibujo, lado: number): () => void {
  const empezo = performance.now()
  let vivo = true
  let px = lado
  let antes = empezo
  let lentos = 0
  const paso = () => {
    if (!vivo) return
    const ahora = performance.now()
    lentos = ahora - antes > 30 ? lentos + 1 : Math.max(0, lentos - 1)
    antes = ahora
    if (lentos >= 6 && px > 200) {
      px = Math.round(px * 0.7)
      lentos = 0
      dibujo.tamano(px)
    }
    dibujo.pintar(((ahora - empezo) / 1000 / VUELTA) % 1)
    requestAnimationFrame(paso)
  }
  requestAnimationFrame(paso)
  return () => {
    vivo = false
  }
}

const VERTICES = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}`

const FRAGMENTOS = `#version 300 es
precision highp float;
uniform sampler2D T;uniform vec4 uA,uB;uniform float uL,uC;out vec4 O;
mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float solido(float d,float z,float h,float r){vec2 w=vec2(d+r,abs(z)-h);return min(max(w.x,w.y),0.)+length(max(w,0.))-r;}
float campo(vec2 p,int k){vec2 q=clamp(p,-1.38,1.38);vec4 v=texture(T,(q+1.4)/2.8);return (k==0?v.x:v.y)+length(p-q);}
vec3 aN(vec3 p){p.y-=uA.z;p.xz=R(uA.x)*p.xz;return p;}
vec3 aP(vec3 p){p.y-=uA.z+uB.y;p.xz=R(uB.x)*p.xz;return p;}
vec2 mapa(vec3 p){
  p.yz=R(uA.y)*p.yz;
  vec3 a=aN(p),b=aP(p);
  float n=solido(campo(a.xy,0),a.z,.07,.19),q=solido(campo(b.xy,1),b.z,.05,.21);
  return n<q?vec2(n,0):vec2(q,1);
}
vec3 normal(vec3 p){vec2 e=vec2(.014,-.014);
  return normalize(e.xyy*mapa(p+e.xyy).x+e.yyx*mapa(p+e.yyx).x+e.yxy*mapa(p+e.yxy).x+e.xxx*mapa(p+e.xxx).x);}
float caja2(vec2 p,vec2 b,float s){vec2 d=abs(p)-b;return smoothstep(s,-s,max(d.x,d.y));}
// Estudio de fotos: panel grande arriba, tira a la izquierda y contraluz
float estudio(vec3 r){
  float l=.10+.22*smoothstep(-.3,1.,r.y);
  if(r.y>0.)l+=1.5*caja2(r.xz/(r.y+.15)-vec2(-.25,.55),vec2(.95,.42),.6);
  if(r.x<0.)l+=1.0*caja2(r.yz/-r.x-vec2(.15,.55),vec2(1.1,.22),.5);
  if(r.x>0.)l+=.75*caja2(r.yz/r.x-vec2(.1,-.1),vec2(1.3,.3),.6);
  return l;}
void main(){
  vec2 uv=(gl_FragCoord.xy/uL*2.-1.);
  vec3 ro=vec3(0,.06,6.),rd=normalize(vec3(uv*.29,-1.));
  float px=.29*2./uL,t=4.4,m=1e9,cerca=1e9;vec2 h;bool da=false;
  for(int i=0;i<72;i++){h=mapa(ro+rd*t);float c=h.x/(px*t);
    if(c<cerca)cerca=c;
    if(h.x<.0012){da=true;break;}
    t+=h.x*.9;if(t>7.6)break;}
  float al=da?1.:clamp(1.-cerca,0.,1.);
  if(al<=0.){O=vec4(0);return;}
  if(!da){ // borde suavizado
    t=4.4;float tm=t,mm=1e9;for(int i=0;i<72;i++){h=mapa(ro+rd*t);if(h.x/t<mm){mm=h.x/t;tm=t;}t+=max(h.x*.9,.002);if(t>7.6)break;}t=tm;h=mapa(ro+rd*t);}
  vec3 p=ro+rd*t,n=normal(p),v=-rd,r=reflect(rd,n);
  vec3 q=p;q.yz=R(uA.y)*q.yz;
  float y=h.y<.5?aN(q).y:aP(q).y;
  vec3 col,brillo,borde;
  if(h.y<.5){
    float g=smoothstep(-.9,.9,y);
    col=mix(mix(vec3(.010,.0,.17),vec3(.028,.012,.42),g),mix(vec3(.50,.66,1.),vec3(.95,.97,1.),smoothstep(-.9,.3,y)),uC);
    brillo=mix(vec3(.30,.55,1.),vec3(1.),uC);borde=mix(vec3(.02,.25,1.),vec3(.18,.42,1.),uC);
  }else{
    float g=smoothstep(-.05,.95,y);
    col=mix(vec3(.012,.19,.86),vec3(.13,.47,1.),g);
    brillo=vec3(.72,.88,1.);borde=vec3(.12,.50,1.);
  }
  vec3 L=normalize(vec3(-.45,.85,.75));
  float ao=0.,k=1.;for(int i=1;i<5;i++){float e=.07*float(i);ao+=k*max(0.,e-mapa(p+n*e).x);k*=.7;}ao=clamp(1.-1.5*ao,0.,1.);
  float sh=1.,e=.05;for(int i=0;i<14;i++){float d=mapa(p+n*.02+L*e).x;sh=min(sh,7.*d/e);e+=clamp(d,.03,.2);if(sh<.01||e>2.)break;}sh=clamp(sh,0.,1.);
  float dif=max(dot(n,L),0.)*mix(.35,1.,sh),fr=pow(1.-max(dot(n,v),0.),4.);
  vec3 c=col*(dif*1.15+(.42+.30*n.y)*ao+.12);
  float ref=estudio(r)*mix(.35,1.,ao);
  c+=brillo*ref*(mix(.15,.09,h.y)+.32*fr)*mix(1.,.42,uC*(1.-h.y));
  c+=borde*pow(1.-max(dot(n,v),0.),2.2)*.38*ao;
  c+=brillo*pow(max(dot(n,normalize(L+v)),0.),28.)*.16*sh;
  float mx=max(max(c.r,c.g),c.b);c=mx>.8?mix(c*(.8+.2*(1.-exp(-(mx-.8)*2.)))/mx,vec3(1.),clamp((mx-1.)*.35,0.,.6)):c;
  c=pow(clamp(c,0.,1.),vec3(1./2.2));
  O=vec4(c*al,al);
}`
