// Draws the town of town.js with the graphics card (WebGL 2), without any library: sun and shadows, lamps, wet ground that
// mirrors the building, glass, glow, and a camera you can turn, that can look into a floor, and that can walk in through the door.
import { build, move, knock, Boxes, STRIDE, FLOORS } from './town.js';

const LIB = `#version 300 es
precision highp float; precision highp int;
uniform vec3 uEye; uniform float uDay, uT; uniform vec3 uSunD, uSun, uSkyC, uGnd; uniform mat4 uShM; uniform highp sampler2DShadow uShadow; uniform float uLit[7]; uniform vec4 uLamp[8]; uniform vec3 uLampC[8]; uniform float uHot;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float hash3(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 sky(vec3 d, float detail){
  float h=max(d.y,0.); vec3 glowD=normalize(vec3(-.62,.03,-.78)); float g=max(dot(normalize(vec3(d.x,d.y*1.7,d.z)),glowD),0.);
  vec3 night=mix(vec3(.070,.150,.185),vec3(.006,.020,.042),pow(h,.42)); night+=vec3(1.05,.40,.13)*pow(g,9.)*exp(-h*9.)*.85+vec3(.26,.13,.15)*pow(g,3.)*exp(-h*5.)*.18;
  vec3 day=mix(vec3(.80,.90,.96),vec3(.17,.40,.74),pow(h,.5)); vec3 c=mix(night,day,uDay);
  if(detail>.5){ vec2 q=d.xz/(h+.12); float cl=smoothstep(.48,.86,fbm(q*.9+vec2(uT*.006,3.))); float edge=smoothstep(.02,.22,h);
    vec3 cn=vec3(.05,.075,.1)+vec3(.95,.33,.16)*pow(g,3.)*.55, cd=vec3(1.05); c=mix(c,mix(cn,cd,uDay),cl*edge*mix(.62,.8,uDay));
    vec2 sp=vec2(atan(d.x,d.z)*95.,d.y*110.); float st=hash(floor(sp)); vec2 sf=fract(sp)-.5; c+=vec3(.8,.9,1.)*step(.988,st)*smoothstep(.16,.0,length(sf))*(1.-uDay)*(1.-cl)*smoothstep(.06,.4,h)*(.45+.35*sin(uT*1.5+st*900.)); }
  if(d.y<0.) c=mix(c,uGnd*.6,clamp(-d.y*6.,0.,1.));
  return c; }
float shade(vec3 p, vec3 n){ vec4 s=uShM*vec4(p+n*.09,1.); vec3 q=s.xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.) return 1.; float v=0.; float e=1./2048.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) v+=texture(uShadow,vec3(q.xy+vec2(x,y)*e*1.1,q.z-.0009)); return v/9.; }
vec3 lit(vec3 p, vec3 n, float fl){
  vec3 c=uSun*max(dot(n,uSunD),0.)*shade(p,n), am=mix(uGnd,uSkyC,n.y*.5+.5);
  if(fl>-.5){ float l=uLit[int(fl+.5)]; vec3 w=fl>3.5&&fl<4.5?vec3(.80,.95,1.16):vec3(1.14,.90,.62); c=c*.8+am*.3+w*l*(.40+.52*max(n.y,0.)+.16*max(-n.y,0.)+.14*abs(n.z)+.05*n.x); }
  else { c+=am*mix(.62+.38*smoothstep(-.2,2.2,p.y),1.,step(.5,n.y)); for(int i=0;i<8;i++){ vec3 L=uLamp[i].xyz-p; float d2=dot(L,L); c+=uLampC[i]*max(dot(n,L*inversesqrt(d2)),0.)/(1.+d2*uLamp[i].w); } }
  return c; }
vec3 fog(vec3 c, vec3 p){ float d=distance(p,uEye), f=1.-exp(-max(d-52.,0.)*mix(.0058,.0030,uDay)); vec3 v=normalize(p-uEye); return mix(c,sky(normalize(vec3(v.x,.10,v.z)),0.),f*exp(-max(p.y-10.,0.)*.006)); }
`;
const BOX_V = `${LIB}
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec3 i0; layout(location=3) in vec3 i1; layout(location=4) in vec3 i2; layout(location=5) in vec3 i3; layout(location=6) in vec4 aC; layout(location=7) in vec4 aQ;
uniform mat4 uVP; out vec3 vP, vN, vL, vM; flat out vec4 vC, vQ; flat out vec3 vS;
void main(){ vec3 s=vec3(length(i0),length(i1),length(i2)); vec3 w=i0*aP.x+i1*aP.y+i2*aP.z+i3; if(aC.w>4.5&&aC.w<5.5){ w.xz+=vec2(sin(uT*1.1+w.x*.6+w.y),cos(uT*.9+w.z*.5))*.028*clamp(w.y*.2,0.,1.); } vP=w; vL=aP*s; vM=aN; vS=s; vN=i0/s.x*aN.x+i1/s.y*aN.y+i2/s.z*aN.z; vC=aC; vQ=aQ; gl_Position=uVP*vec4(w,1.); }`;
const BOX_F = `${LIB}
in vec3 vP, vN, vL, vM; flat in vec4 vC, vQ; flat in vec3 vS; uniform float uPick; out vec4 o;
void main(){ vec3 n=normalize(vN), v=normalize(uEye-vP), a=vC.rgb, e=vec3(0.); float m=floor(vC.w+.5), fl=vQ.x, gloss=0., f0=.04; vec2 uv=abs(vM.y)>.5?vL.xz:abs(vM.x)>.5?vL.zy:vL.xy;
  if(m==1.){ float q=fbm(uv*1.7+vQ.y*3.),r=noise(uv*22.); a*=.80+.26*q+.06*r; vec2 j=abs(fract(uv/vec2(2.9,1.95)+.5)-.5)*vec2(2.9,1.95); a*=1.-.28*(1.-smoothstep(.0,.022,min(j.x,j.y)))*step(2.,max(vS.x,vS.z)); if(abs(n.y)<.5) a*=1.-.16*smoothstep(.35,.9,noise(vec2(uv.x*3.2,uv.y*.35))); gloss=.12; }
  else if(m==2.){ vec2 q=vS.y>max(vS.x,vS.z)?uv.yx:uv; float b=floor(q.y/.17), g=noise(vec2(q.x*1.2+b*7.+vQ.y*5.,q.y*34.)); a*=.68+.32*hash(vec2(b,vQ.y+3.))+.24*(g-.5); a*=1.-.35*(1.-smoothstep(.0,.012,abs(fract(q.y/.17+.5)-.5)*.17))*step(.4,vS.x+vS.z-1.); gloss=.25; }
  else if(m==3.){ gloss=.55; f0=.3; }
  else if(m==4.){ float k=vQ.z; if(fl>=0.) k*=.12+.95*uLit[int(fl+.5)]; if(vQ.y>8.5) k*=.25+step(0.,sin(uT*2.4)); k*=mix(1.,vQ.y>.5?.10:.42,uDay); if(a.r>.9&&a.g<.25) a=mix(a,vec3(1.,.02,.01),uHot); o=vec4(fog(a*k,vP),1.); return; }
  else if(m==5.){ vec3 c=floor(vL*7.+vQ.y*31.); float q=hash3(c+vM*3.); a*=.58+.62*q; e+=a*uSun*.16*max(dot(-v,uSunD),0.); }
  else if(m==6.){ gloss=.95; f0=.07; e+=vec3(1.,.8,.5)*vQ.z*(1.-uDay)*.5; }
  else if(m==7.){ vec2 g=vec2(2.6,3.3), c=floor(uv/g), f=fract(uv/g); float side=abs(vM.y)>.5?0.:1.; float w=smoothstep(.12,.17,f.x)*smoothstep(.88,.83,f.x)*smoothstep(.2,.25,f.y)*smoothstep(.86,.81,f.y)*side, on=step(.62,hash(c+floor(vQ.y*97.)+vM.xz*13.)); vec3 t=mix(vec3(1.,.66,.33),vec3(.75,.9,1.),step(.8,hash(c+5.))); a=mix(a,vec3(.025,.035,.04),w); gloss=w*.7; e+=t*w*on*(.35+.6*hash(c+2.))*(1.-uDay)*.8; }
  else if(m==8.){ vec2 q=floor(uv*vec2(34.,38.)); float l=step(.45,hash(vec2(q.y,floor(vQ.y*50.)+floor(uT*.4+vQ.y*7.))))*step(hash(vec2(floor(q.x*.25),q.y+vQ.y*9.)),.7); o=vec4((mix(vec3(.05,.12,.2),a,.25+l*.6))*vQ.z*mix(.9,.55,uDay),1.); return; }
  else if(m==9.){ vec3 c=floor(vL/.055+.01); a*=.84+.30*hash3(c+floor(vQ.y*40.)); }
  else if(m==10.){ a*=.82+.3*noise(uv*26.); vec2 j=fract(uv/1.2); a*=.93+.12*step(.5,fract(floor(uv.x/1.2)*.5+floor(uv.y/1.2)*.5)); }
  else if(m==11.){ a*=.85+.2*fbm(uv*.8); vec2 j=abs(fract(uv/1.4)-.5); a*=1.-.3*step(.488,max(j.x,j.y)); gloss=.8; }
  vec3 c=a*lit(vP,n,fl); if(gloss>0.){ float fr=f0+(1.-f0)*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); vec3 s=sky(vec3(r.x,abs(r.y),r.z),0.); if(fl>-.5) s=vec3(.9,.7,.45)*uLit[int(fl+.5)]*.5; c=mix(c,s,fr*gloss); vec3 h=normalize(v+uSunD); if(fl<-.5) c+=uSun*pow(max(dot(n,h),0.),mix(20.,160.,gloss))*gloss*.6*shade(vP,n); }
  if(uPick>-.5&&abs(vP.y-(uPick))<.5) c+=vec3(1.,.30,.05)*.0;
  o=vec4(fog(c+e,vP),1.); }`;
const GLASS_F = `${LIB}
in vec3 vP, vN, vL, vM; flat in vec4 vC, vQ; flat in vec3 vS; uniform float uPick; out vec4 o;
void main(){ vec3 n=normalize(vN), v=normalize(uEye-vP); if(dot(n,v)<0.) n=-n; float wob=(noise(vP.xy*.7+vP.z)-.5)*.018; vec3 r=reflect(-v,normalize(n+wob)); float fr=.045+.955*pow(1.-max(dot(n,v),0.),4.2); vec3 s=sky(vec3(r.x,abs(r.y),r.z),1.);
  float az=atan(r.x,r.z)*26., b=floor(az), h=.05+.17*hash(vec2(b,4.)); if(r.y>0.&&r.y<h){ vec2 q=vec2(fract(az)*4.,r.y*90.); float w=step(.62,hash(floor(q)+b))*step(.25,fract(q.x))*step(.3,fract(q.y)); s=mix(s*.42,vec3(1.1,.7,.35),w*(1.-uDay)*.7); }
  float pick=uPick>-.5&&abs(vQ.x-uPick)<.5?1.:0.; vec3 h2=normalize(v+uSunD); s+=uSun*pow(max(dot(n,h2),0.),420.)*5.*shade(vP,n);
  float al=clamp(fr*mix(1.,.95,uDay)+.05+.03*uDay,0.,.96); vec3 c=s*(fr*(1.-.3*uDay)+.04)+vec3(.0,.012,.012); float ed=min(min(vL.y,vS.y-vL.y),1.); c+=vec3(1.,.36,.08)*pick*(.05+.55*exp(-ed*5.)); o=vec4(c,al); }`;
const GROUND_V = `${LIB}
uniform mat4 uVP; out vec3 vP; void main(){ vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vP=vec3(q.x*420.,0.,q.y*420.); gl_Position=uVP*vec4(vP,1.); }`;
const GROUND_F = `${LIB}
in vec3 vP; uniform sampler2D uMir; uniform vec2 uRes; uniform vec4 uCar[10]; out vec4 o;
void main(){ vec2 p=vP.xz; vec3 a, n=vec3(0.,1.,0.), v=normalize(uEye-vP); float wet=0., px=fwidth(p.x)+fwidth(p.y), far=smoothstep(.6,.05,px); float puddle=smoothstep(.42,.66,fbm(p*.16+3.));
  bool road=p.y>25.4&&p.y<35.4, walk=(p.y>21.6&&p.y<25.4)||(p.y>35.4&&p.y<39.4), plaza=abs(p.x)<27.&&p.y>-13.&&p.y<=21.6;
  if(road){ float g=noise(p*9.)*.5+noise(p*31.)*.5; a=vec3(.040,.044,.047)*(.75+.5*g*far+.2*fbm(p*.4)); float d=step(abs(p.y-30.4),.08)*step(fract(p.x/5.),.55), k=step(abs(p.y-25.9),.06)+step(abs(p.y-34.9),.06), z=step(abs(p.x),2.6)*step(.5,fract(p.y/1.1)); a=mix(a,vec3(.62,.6,.54)*(.75+.3*g),clamp(d+k+z,0.,1.)*.9); wet=.34+.55*puddle; }
  else if(walk){ vec2 q=p/vec2(.6,.6); vec2 c=floor(q),f=abs(fract(q)-.5); a=vec3(.30,.29,.27)*(.80+.24*hash(c)*far+.16*fbm(p*.9)); a*=1.-.35*step(.475,max(f.x,f.y))*far; if(abs(p.y-25.2)<.2||abs(p.y-35.6)<.2) a=vec3(.44,.43,.4); wet=.16+.38*puddle; }
  else if(plaza){ vec2 q=vec2(p.x/1.8+.5*step(1.,mod(floor(p.y/.9),2.)),p.y/.9); vec2 c=floor(q),f=abs(fract(q)-.5)*vec2(1.8,.9); a=mix(vec3(.36,.35,.32),vec3(.25,.255,.25),step(.66,hash(c))); a*=.80+.22*hash(c+9.)*far+.18*fbm(p*.7); float j=min(.9-f.x,.45-f.y); a*=1.-.4*(1.-smoothstep(.0,.02+px*.4,j))*far; wet=.24+.62*puddle; if(abs(p.x)<2.3&&p.y>7.&&p.y<21.6){ a=mix(a,vec3(.16,.17,.165)*(.8+.3*hash(floor(p*vec2(1.,4.)))),.8); } }
  else { vec2 c=floor(p*3.); a=mix(vec3(.055,.115,.040),vec3(.085,.16,.05),hash(c))*(.7+.6*fbm(p*.22)); wet=0.; }
  vec3 l=lit(vP,n,-1.); for(int i=0;i<10;i++){ vec2 q=(p-uCar[i].xy)*vec2(uCar[i].z,1.); float fw=q.x; l+=vec3(1.,.9,.72)*2.4*(1.-uDay)*step(0.,fw)*smoothstep(1.1+fw*.24,.0,abs(q.y))*exp(-fw*.13)*smoothstep(0.,1.6,fw); vec2 u=(p-uCar[i].xy)*vec2(uCar[i].z,1.)+vec2(2.2,0.); l*=1.-.72*smoothstep(3.1,1.7,length(u*vec2(1.,2.1))); }
  float sp=smoothstep(4.6+max(p.y-7.,0.)*.35,1.,abs(p.x))*exp(-max(p.y-7.3,0.)*.17)*step(7.3,p.y); l+=vec3(1.15,.80,.45)*sp*1.0*(1.-uDay*.85);
  vec3 c=a*l; if(wet>0.){ vec2 w=(vec2(noise(p*6.+uT*.25),noise(p*6.+9.-uT*.2))-.5)*(.010+.02*(1.-puddle)); vec2 uv=gl_FragCoord.xy/uRes+w*vec2(.5,1.6); vec3 r=(texture(uMir,uv).rgb*2.+texture(uMir,uv+vec2(0.,.006)).rgb+texture(uMir,uv-vec2(0.,.006)).rgb)*.25; float fr=.05+.95*pow(1.-max(v.y,0.),4.); c=mix(c,r,clamp(fr*wet*mix(1.35,.55,uDay),0.,.92)); }
  o=vec4(fog(c,vP),1.); }`;
const SKY_F = `${LIB}
in vec2 vU; uniform mat3 uRay; out vec4 o; void main(){ o=vec4(sky(normalize(uRay*vec3(vU,1.)),1.),1.); }`;
const FULL_V = `#version 300 es
out vec2 vU; void main(){ vU=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); gl_Position=vec4(vU,.999999,1.); }`;
const SHADOW_V = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in vec3 i0; layout(location=3) in vec3 i1; layout(location=4) in vec3 i2; layout(location=5) in vec3 i3; uniform mat4 uVP; void main(){ gl_Position=uVP*vec4(i0*aP.x+i1*aP.y+i2*aP.z+i3,1.); }`;
const POST = `#version 300 es
precision highp float; in vec2 vU; out vec4 o; uniform sampler2D uA, uB, uD; uniform vec2 uPx; uniform vec4 uK;
`;
const DOWN_F = `${POST}void main(){ vec2 u=vU*.5+.5; vec3 c=(texture(uA,u+uPx*vec2(-1.,-1.)).rgb+texture(uA,u+uPx*vec2(1.,-1.)).rgb+texture(uA,u+uPx*vec2(-1.,1.)).rgb+texture(uA,u+uPx).rgb)*.25; if(uK.x>.5){ c=min(c,vec3(14.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(.85,2.2,l); } o=vec4(c,1.); }`;
const UP_F = `${POST}void main(){ vec2 u=vU*.5+.5; vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture(uB,u+uPx*vec2(x,y)*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(texture(uA,u).rgb+c/16.*uK.x,1.); }`;
const AO_F = `${POST}float z(vec2 u){ float d=texture(uD,u).r*2.-1.; return 2.*uK.x*uK.y/(uK.y+uK.x-d*(uK.y-uK.x)); } float r(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
void main(){ vec2 u=(floor((vU*.5+.5)/uPx)+.5)*uPx; float c=z(u); if(c>150.){ o=vec4(1.); return; } float s=0., rad=uK.z/c, a=r(gl_FragCoord.xy)*6.283; for(int i=0;i<12;i++){ float k=(float(i)+.5)/12., t=a+float(i)*2.4; vec2 d=vec2(cos(t)*uK.w,sin(t))*rad*sqrt(k); d=floor(d/uPx+.5)*uPx; float q=c-z(u+d), w=c-z(u-d); float m=max(q+w,0.); s+=smoothstep(.02,.35,m)*smoothstep(3.2,.6,m); } o=vec4(1.-s/12.*.85*smoothstep(150.,95.,c)); }`;
const FINAL_F = `${POST}uniform float uWhite, uDim; vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 u=vU*.5+.5; vec3 c=texture(uA,u).rgb; float ao=0.; for(int x=0;x<2;x++) for(int y=0;y<2;y++) ao+=texture(uD,u+(vec2(x,y)*2.-1.)*uPx).r; ao*=.25; float l=dot(c,vec3(.3,.6,.1)); c*=mix(ao,1.,smoothstep(.5,1.6,l)); c+=texture(uB,u).rgb*uK.y; c*=uK.x*uDim; float g=dot(vU,vU); c*=1.-.13*g; c=aces(c); c=mix(c,c*c*(3.-2.*c),.16); c=pow(c,vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/190.; o=vec4(mix(c,vec3(.902,.925,.918),uWhite),1.); }`;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, both = (t) => { t = clamp(t); return t * t * t * (t * (t * 6 - 15) + 10); }, out = (t) => 1 - (1 - clamp(t)) ** 3;
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const NEAR = .3, FAR = 700;

export function world(canvas, { names = [], day = 0, area = () => null, onFloor = () => {}, onPick = () => {}, onReady = () => {} } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const hdr = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLOR = hdr ? gl.RGBA16F : gl.RGBA8, KIND = hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const program = (v, f) => { const p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, v), b = shader(gl.FRAGMENT_SHADER, f); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); return { p, a, b }; };
  const EMPTY = '#version 300 es\nprecision mediump float; void main(){}', made = { box: program(BOX_V, BOX_F), glass: program(BOX_V, GLASS_F), ground: program(GROUND_V, GROUND_F), sky: program(FULL_V, SKY_F), shadow: program(SHADOW_V, EMPTY), down: program(FULL_V, DOWN_F), up: program(FULL_V, UP_F), ao: program(FULL_V, AO_F), final: program(FULL_V, FINAL_F) };
  for (const [k, m] of Object.entries(made)) { if (!gl.getProgramParameter(m.p, gl.LINK_STATUS) && !gl.isContextLost()) { console.error(k, gl.getShaderInfoLog(m.a), gl.getShaderInfoLog(m.b), gl.getProgramInfoLog(m.p)); return null; } m.u = new Map(); }
  const loc = (m, n) => { if (!m.u.has(n)) m.u.set(n, gl.getUniformLocation(m.p, n)); return m.u.get(n); };

  // ---------- Shapes ----------
  const pos = [], ind = []; for (const [n, a, b] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { const o = pos.length / 6; for (const [s, t] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 1, 2].map((i) => (n[i] + a[i] * s + b[i] * t) / 2); pos.push(p[0], p[1] + .5, p[2], ...n); } ind.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const cube = gl.createBuffer(), cubeI = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cube); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pos), gl.STATIC_DRAW);
  const holder = (data, use) => { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, cube); for (const [i, o] of [[0, 0], [1, 12]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, o); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cubeI); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, use); [3, 3, 3, 3, 4, 4].reduce((o, n, i) => { gl.enableVertexAttribArray(i + 2); gl.vertexAttribPointer(i + 2, n, gl.FLOAT, false, STRIDE * 4, o * 4); gl.vertexAttribDivisor(i + 2, 1); return o + n; }, 0); gl.bindVertexArray(null); return { vao, buf, n: 0 }; };
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, cubeI); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ind), gl.STATIC_DRAW);
  const town = build(names), moving = new Boxes(1600), S = { t: 4, dt: 0, open: 0 }; for (let i = 0; i < 60; i++) { S.dt = .3; if (i > 55) S.dt = .02; move(moving, town, S); }
  const fixed = holder(town.still.data.subarray(0, town.still.n * STRIDE), gl.STATIC_DRAW), panes = holder(town.glass.data.subarray(0, town.glass.n * STRIDE), gl.STATIC_DRAW), alive = holder(new Float32Array(2600 * STRIDE), gl.DYNAMIC_DRAW); fixed.n = town.still.n; panes.n = town.glass.n; const empty = gl.createVertexArray();
  const boxes = (h) => { gl.bindVertexArray(h.vao); gl.drawElementsInstanced(gl.TRIANGLES, 36, gl.UNSIGNED_SHORT, 0, h.n); };

  // ---------- Places to draw into ----------
  const texture = (w, h, inside, format, kind, filter = gl.LINEAR) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inside, w, h, 0, format, kind, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const target = (w, h, depth = false) => { w = Math.max(1, w | 0); h = Math.max(1, h | 0); const f = gl.createFramebuffer(), t = texture(w, h, COLOR, gl.RGBA, KIND); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (depth) { d = texture(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, d, 0); } return { f, t, d, w, h }; };
  const SH = 2048, sun = { t: texture(SH, SH, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT), f: gl.createFramebuffer() }; gl.bindTexture(gl.TEXTURE_2D, sun.t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.bindFramebuffer(gl.FRAMEBUFFER, sun.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sun.t, 0);
  let R = null, W = 1, HH = 1, quality = 1, samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
  const drop = (x) => { if (!x) return; gl.deleteFramebuffer(x.f); if (x.t) gl.deleteTexture(x.t); if (x.d) gl.deleteTexture(x.d); if (x.rc) gl.deleteRenderbuffer(x.rc); if (x.rd) gl.deleteRenderbuffer(x.rd); };
  function size() {
    const r = canvas.getBoundingClientRect(); W = r.width || 1; HH = r.height || 1; const full = Math.min(devicePixelRatio || 1, 1.5), s = full * quality, w = Math.max(2, Math.round(W * s)), h = Math.max(2, Math.round(HH * s)), cw = Math.max(2, Math.round(W * full)), ch = Math.max(2, Math.round(HH * full)); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; } if (R && R.w === w && R.h === h && R.samples === samples) return; // setting the size wipes the canvas, so only when the window really changed
    if (R) { drop(R.ms); drop(R.main); drop(R.mirror); drop(R.ao); R.glow.forEach(drop); R.back.forEach(drop); }
    const ms = samples > 1 ? { f: gl.createFramebuffer(), rc: gl.createRenderbuffer(), rd: gl.createRenderbuffer() } : null; if (ms) { gl.bindRenderbuffer(gl.RENDERBUFFER, ms.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, COLOR, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, ms.rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, ms.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, ms.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, ms.rd); }
    R = { w, h, samples, ms, main: target(w, h, true), mirror: target(w / 2, h / 2, true), ao: target(w / 2, h / 2), glow: [2, 4, 8, 16, 32].map((k) => target(w / k, h / k)), back: [2, 4, 8, 16].map((k) => target(w / k, h / k)) };
  }

  // ---------- Camera ----------
  const fit = () => { const b = area(), w = b ? (b[2] - b[0]) / W : 1; return clamp(37 / (2 * (W / HH < .9 ? .36 : .30) * (W / HH) * w), 70, 108); };
  const HOME = { az: .56, el: .13, dist: 74, x: 0, y: 14.2, z: 0 }, want = { ...HOME }, cam = { ...HOME, az: 1.25, el: .3, dist: 118, sx: 0, sy: 0 }; let focus = null, hover = null, flight = null, drag = null, white = 0, dim = 1, hot = 0, light = day, lightTo = day, paused = false, over = false, view = null, idle = 0, spin = 0, came = 0;
  const lampPlaces = [...town.lamps.map(([x, y, z]) => [x, y, z, .055]), [0, 3.3, 10.2, .10], [0, 5, 16, .05]], litNow = FLOORS.map(() => 1);
  function look() {
    const ce = Math.cos(cam.el), t = [cam.x, cam.y, cam.z], f = norm([-Math.sin(cam.az) * ce, -Math.sin(cam.el), -Math.cos(cam.az) * ce]), eye = t.map((v, i) => v - f[i] * cam.dist); if (eye[1] < .7) eye[1] = .7;
    const r = norm(cross(f, [0, 1, 0])), u = cross(r, f), aspect = W / HH, tan = Math.tan((flight ? mix(.30, .52, both(flight.k * 1.25)) : aspect < .9 ? .36 : .30)), box = area(), sx = box ? (box[0] + box[2]) / W - 1 : 0, sy = box ? 1 - (box[1] + box[3]) / HH : 0, go = flight ? both(flight.k * 1.6) : 0; cam.sx += (sx * (1 - go) - cam.sx) * (came < 2 ? 1 : .12); cam.sy += (sy * (1 - go) - cam.sy) * (came < 2 ? 1 : .12);
    const P = new Float32Array([1 / (tan * aspect), 0, 0, 0, 0, 1 / tan, 0, 0, -cam.sx, -cam.sy, -(FAR + NEAR) / (FAR - NEAR), -1, 0, 0, -2 * FAR * NEAR / (FAR - NEAR), 0]), V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]);
    view = { eye, f, r, u, tan, aspect, P, V, VP: mul(P, V) };
  }
  const project = (p) => { const m = view.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w * .5 * W + W / 2, HH / 2 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w * .5 * HH, w]; };
  function pick(x, y) { // which floor is under the pointer
    const a = (x / W * 2 - 1 - cam.sx) * view.tan * view.aspect, b = (1 - y / HH * 2 - cam.sy) * view.tan, d = [0, 1, 2].map((i) => view.f[i] + view.r[i] * a + view.u[i] * b); let best = null, near = 1e9;
    FLOORS.forEach((f, i) => { let lo = 0, hi = 1e9; for (const [k, m, n] of [[0, f.x0, f.x1], [1, f.y0, f.y1], [2, f.z0, f.z1]]) { const p = (m - view.eye[k]) / d[k], q = (n - view.eye[k]) / d[k]; lo = Math.max(lo, Math.min(p, q)); hi = Math.min(hi, Math.max(p, q)); } if (lo < hi && lo < near) { near = lo; best = i; } }); pick.near = near; return best;
  }
  function who(x, y) { // which person in the street is under the pointer, when no floor stands in front
    if (still || paused || flight || focus !== null || !view) return null; pick(x, y); let best = null, close = 1e9;
    for (const w of S.street ?? []) { const p = w.spot, a = project([p.x, p.y, p.z]), b = project([p.x, p.y + 1.9, p.z]), high = a[1] - b[1], off = Math.abs(x - a[0]); if (a[2] <= 0 || a[2] > pick.near || off > Math.max(9, high * .34) || y < b[1] - 5 || y > a[1] + 5 || off >= close) continue; close = off; best = w; } return best;
  }

  // ---------- One picture ----------
  function common(m, VP, eye) {
    gl.useProgram(m.p); gl.uniformMatrix4fv(loc(m, 'uVP'), false, VP); gl.uniform3fv(loc(m, 'uEye'), eye); gl.uniform1f(loc(m, 'uDay'), light); gl.uniform1f(loc(m, 'uT'), S.t); gl.uniform1f(loc(m, 'uHot'), hot);
    const n = 1 - light; gl.uniform3fv(loc(m, 'uSunD'), SUN); gl.uniform3f(loc(m, 'uSun'), .30 * n + 3.1 * light, .37 * n + 2.75 * light, .52 * n + 2.25 * light); gl.uniform3f(loc(m, 'uSkyC'), .135 * n + .62 * light, .20 * n + .78 * light, .255 * n + .98 * light); gl.uniform3f(loc(m, 'uGnd'), .06 * n + .34 * light, .068 * n + .33 * light, .07 * n + .30 * light);
    gl.uniformMatrix4fv(loc(m, 'uShM'), false, SHM); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sun.t); gl.uniform1i(loc(m, 'uShadow'), 0); gl.uniform1fv(loc(m, 'uLit[0]'), litNow.map((v) => v * mix(1, .62, light))); gl.uniform4fv(loc(m, 'uLamp[0]'), lampPlaces.flat()); gl.uniform3fv(loc(m, 'uLampC[0]'), lampPlaces.flatMap((l, i) => { const k = n * (i === 6 ? 3.2 : i === 7 ? .5 : 3.4); return i === 6 && hot > .01 ? [k, k * .72 * (1 - hot), k * .42 * (1 - hot)] : S.flash && i === 7 ? (S.flash[2] ? [7, .25, .2] : [.3, .9, 11]).map((v) => v * (.35 + n)) : [k, k * .72, k * .42]; })); gl.uniform1f(loc(m, 'uPick'), hover ?? -1);
  }
  const SUN = norm([-.52, .62, .60]), SHM = (() => { const f = SUN.map((v) => -v), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), c = [0, 10, 8], eye = c.map((v, i) => v + SUN[i] * 90), a = 1 / 50, b = 1 / 42, V = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -dot(r, eye), -dot(u, eye), dot(f, eye), 1]); return mul(new Float32Array([a, 0, 0, 0, 0, b, 0, 0, 0, 0, -2 / 178, 0, 0, 0, -(180 + 2) / 178, 1]), V); })();
  const paint = (m, to, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to?.f ?? null); gl.viewport(0, 0, to?.w ?? canvas.width, to?.h ?? canvas.height); gl.useProgram(m.p); set((n, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc(m, n), i); }); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  function scenery(VP, eye, mirror) {
    common(made.box, VP, eye); boxes(fixed); boxes(alive); const ray = (k) => [view.r[k] * view.tan * view.aspect, view.u[k] * view.tan, view.f[k] - view.r[k] * view.tan * view.aspect * cam.sx - view.u[k] * view.tan * cam.sy], q = [ray(0), ray(1).map((v) => v * (mirror ? -1 : 1)), ray(2)];
    common(made.sky, VP, eye); gl.uniformMatrix3fv(loc(made.sky, 'uRay'), false, [q[0][0], q[1][0], q[2][0], q[0][1], q[1][1], q[2][1], q[0][2], q[1][2], q[2][2]]); gl.bindVertexArray(empty); gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.CULL_FACE);
    if (!mirror) { common(made.ground, VP, eye); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, R.mirror.t); gl.uniform1i(loc(made.ground, 'uMir'), 1); gl.uniform2f(loc(made.ground, 'uRes'), R.w, R.h); gl.uniform4fv(loc(made.ground, 'uCar[0]'), S.lights.flat()); gl.bindVertexArray(empty); gl.disable(gl.CULL_FACE); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.enable(gl.CULL_FACE); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); common(made.glass, VP, eye); boxes(panes); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  function draw() {
    look(); alive.n = Math.min(moving.n, 2600); gl.bindBuffer(gl.ARRAY_BUFFER, alive.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, moving.data.subarray(0, alive.n * STRIDE)); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, sun.f); gl.viewport(0, 0, SH, SH); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(made.shadow.p); gl.uniformMatrix4fv(loc(made.shadow, 'uVP'), false, SHM); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); boxes(fixed); boxes(alive); gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, R.mirror.f); gl.viewport(0, 0, R.mirror.w, R.mirror.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); const flip = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); gl.frontFace(gl.CW); scenery(mul(view.VP, flip), [view.eye[0], -view.eye[1], view.eye[2]], true); gl.frontFace(gl.CCW);
    const to = R.ms ?? R.main; gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, R.w, R.h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); scenery(view.VP, view.eye, false);
    if (R.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, R.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, R.main.f); gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.blitFramebuffer(0, 0, R.w, R.h, 0, 0, R.w, R.h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); }
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(empty); let from = R.main; R.glow.forEach((g, i) => { const src = from; paint(made.down, g, (tex) => { tex('uA', src.t, 0); gl.uniform2f(loc(made.down, 'uPx'), .5 / src.w, .5 / src.h); gl.uniform4f(loc(made.down, 'uK'), i ? 0 : 1, 0, 0, 0); }); from = g; });
    for (let i = 3; i >= 0; i--) { const low = i === 3 ? R.glow[4] : R.back[i + 1]; paint(made.up, R.back[i], (tex) => { tex('uA', R.glow[i].t, 0); tex('uB', low.t, 1); gl.uniform2f(loc(made.up, 'uPx'), 1 / low.w, 1 / low.h); gl.uniform4f(loc(made.up, 'uK'), .9, 0, 0, 0); }); }
    paint(made.ao, R.ao, (tex) => { tex('uD', R.main.d, 0); gl.uniform2f(loc(made.ao, 'uPx'), 1 / R.w, 1 / R.h); gl.uniform4f(loc(made.ao, 'uK'), NEAR, FAR, .95 / view.tan * .5, 1 / view.aspect); });
    paint(made.final, null, (tex) => { tex('uA', R.main.t, 0); tex('uB', R.back[0].t, 1); tex('uD', R.ao.t, 2); gl.uniform2f(loc(made.final, 'uPx'), 1 / R.ao.w, 1 / R.ao.h); gl.uniform4f(loc(made.final, 'uK'), mix(1.28, .92, light), .20, 0, 0); gl.uniform1f(loc(made.final, 'uWhite'), white); gl.uniform1f(loc(made.final, 'uDim'), dim); });
  }

  // ---------- Time ----------
  function live(dt) {
    S.dt = dt; S.t += dt; came++; idle += dt; light += (lightTo - light) * (1 - Math.exp(-dt * 1.6)); if (Math.abs(lightTo - light) < .002) light = lightTo; hot += (0 - hot) * (1 - Math.exp(-dt * 2.2)); dim += (1 - dim) * (1 - Math.exp(-dt * 5));
    FLOORS.forEach((f, i) => { const to = flight ? 1.15 : focus !== null ? (i === focus ? 1.25 : .3) : hover !== null ? (i === hover ? 1.55 : .55) : typed ? (i <= typed / 3 ? 1.35 : .42) : .95; litNow[i] += (to - litNow[i]) * (1 - Math.exp(-dt * 7)); });
    if (flight) {
      const k = flight.k = clamp((performance.now() - flight.t0) / flight.long), a = flight.from, turn = both(k * 2.1), near = both(k * 1.9), inn = both((k - .36) / .60); cam.az = mix(a.az, 0, turn); cam.el = mix(a.el, .012, both(k * 1.7)); cam.x = mix(a.x, 0, turn); cam.y = mix(mix(a.y, 4.6, near), 1.75, both((k - .22) / .4)); cam.z = mix(a.z, -6, near); cam.dist = mix(mix(a.dist, 38, near), 4.6, inn); S.open = k > .12 ? 1 : 0; S.clear = { k: both(k * 3), z: cam.z + cam.dist }; S.lift = out((k - .74) / .16); white = both((k - .76) / .08);
      if (k >= .845 && flight.done) { /* all light now, the page comes out of it */ flight.done(); flight.done = null; }
    } else {
      if (!drag && focus === null && idle > 5) want.az += dt * .035 * Math.min(1, (idle - 5) / 3); if (!drag && Math.abs(spin) > .0004) { want.az += spin; spin *= Math.exp(-dt * 3.4); }
      const e = 1 - Math.exp(-dt * (came < 200 ? 1.7 : drag ? 16 : 3.6)); for (const q of ['az', 'el', 'dist', 'x', 'y', 'z']) cam[q] += (want[q] * (q === 'dist' && focus === null ? 1 - Math.min(typed, 24) / 24 * .13 : 1) - cam[q]) * e; S.call = focus; S.open = 0; S.lift = 0;
    }
    move(moving, town, S); lampPlaces[7] = S.flash ? [S.flash[0], 2.6, S.flash[1], .035] : [0, 5, 16, .05];
  }
  let resize = false, typed = 0, calmRuns = 0, climbs = 0, last = 0, sum = 0, count = 0, told = '';
  function tell() { const i = flight || focus !== null ? null : hover; let p = null; if (i !== null) { const f = FLOORS[i], l = [[f.x1, f.z1], [f.x0, f.z1], [f.x1, f.z0], [f.x0, f.z0]].map(([x, z]) => project([x, (f.y0 + f.y1) / 2, z])); p = l.reduce((a, b) => (b[0] > a[0] ? b : a)); } const s = `${i} ${p?.[0] | 0} ${p?.[1] | 0}`; if (s !== told) { told = s; onFloor(i, p?.[0], p?.[1]); } }
  function frame(now) {
    if (over || !canvas.isConnected) return end(); requestAnimationFrame(frame); if (document.hidden) { last = 0; return; } const gap = last ? now - last : 16; last = now; const dt = Math.min(.05, gap / 1000); if (paused && !flight && !drag && came > 4) { if (focus === null && hover === null && Math.abs(want.az - cam.az) < .001) return; }
    if (paused && !flight) { const t = S.t; live(dt); S.t = t; } else live(dt); if (resize) { resize = false; size(); } draw(); tell(); // a new size is always drawn at once, never shown empty
    if (came === 2) onReady(); if (gap < 250 && came > 20 && !flight) { sum += gap; if (++count === 45) { const ms = sum / count; stats.ms = ms; if (ms > 21 && quality > .5) { quality *= .82; if (quality < .75 && samples > 1) samples = Math.min(samples, 2); resize = true; calmRuns = 0; } else if (ms < 17.6 && quality < 1 && climbs < 2 && ++calmRuns === 5) { quality = Math.min(1, quality / .82); climbs++; calmRuns = 0; resize = true; } sum = count = 0; } }
  }
  const stats = { ms: 0, get quality() { return quality; }, get boxes() { return fixed.n + panes.n + alive.n; }, cam, want, get samples() { return samples; } };

  // ---------- Mouse, finger, wheel ----------
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }, redraw = () => { if (still) { Object.assign(cam, want); live(0); draw(); tell(); } };
  function floor(i) { focus = i; hover = null; idle = 0; spin = 0; if (i === null) Object.assign(want, HOME, { az: HOME.az + Math.round((want.az - HOME.az) / (Math.PI * 2)) * Math.PI * 2 }); else { const f = FLOORS[i]; Object.assign(want, { az: .30 + Math.round(want.az / (Math.PI * 2)) * Math.PI * 2, el: i ? .10 : .07, dist: i ? 31 : 34, x: (f.x0 + f.x1) / 2 * .55, y: (f.y0 + f.y1) / 2 + (i ? 0 : .8), z: f.z1 - 4 }); } redraw(); }
  const down = (e) => { if (flight || e.button) return; const [x, y] = at(e); drag = { x, y, az: want.az, el: want.el, moved: 0, lx: x }; spin = 0; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add('held'); };
  const over2 = (e) => { if (flight) return; const [x, y] = at(e); idle = 0; if (drag) { drag.moved = Math.max(drag.moved, Math.hypot(x - drag.x, y - drag.y)); if (drag.moved > 5) { want.az = drag.az - (x - drag.x) / W * (focus === null ? 4.2 : 2); want.el = clamp(drag.el + (e.pointerType === 'touch' ? 0 : (y - drag.y) / HH * 1.5), .035, 1.05); spin = clamp(-(x - drag.lx) / W * 1.5, -.02, .02); drag.lx = x; hover = null; redraw(); } return; } if (e.pointerType === 'touch') return; const man = who(x, y), i = !man && view && focus === null ? pick(x, y) : null; canvas.classList.toggle('hot', !!man || i !== null); if (i !== hover) { hover = i; redraw(); } };
  const up = (e) => { if (!drag) return; const d = drag; drag = null; canvas.classList.remove('held'); if (d.moved > 5 || e.type === 'pointercancel') { if (still) spin = 0; return; } spin = 0; const [x, y] = at(e), man = who(x, y), i = pick(x, y); if (man) return knock(S, man); if (focus !== null) { if (i !== focus) onPick(i); } else if (i !== null) onPick(i); };
  const leave = () => { if (!drag && hover !== null) { hover = null; canvas.classList.remove('hot'); redraw(); } }, wheel = (e) => { if (flight || innerWidth <= 980) return; e.preventDefault(); idle = 0; want.dist = clamp(want.dist * Math.exp(e.deltaY * .0011), focus === null ? 34 : 15, focus === null ? 116 : 48); redraw(); }, lost = (e) => { e.preventDefault(); end(); canvas.dispatchEvent(new Event('gone')); };
  const sized = () => { size(); HOME.dist = fit(); if (focus === null) want.dist = HOME.dist; if (still || paused) draw(); };
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', over2); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', leave); canvas.addEventListener('wheel', wheel, { passive: false }); canvas.addEventListener('webglcontextlost', lost); addEventListener('resize', sized);
  function end() { if (over) return; over = true; removeEventListener('resize', sized); gl.getExtension('WEBGL_lose_context')?.loseContext(); }

  size(); HOME.dist = want.dist = fit(); if (still) { Object.assign(cam, HOME); came = 1; live(0); draw(); setTimeout(onReady); } else { S.dt = 0; requestAnimationFrame(frame); }
  return {
    still, stats, floor, end, get focus() { return focus; },
    hover(i) { if (flight || focus !== null) return; hover = i; idle = 0; redraw(); },
    day(v) { lightTo = v ? 1 : 0; if (still) light = lightTo; redraw(); },
    pause(v) { paused = v; }, type(n = 0) { idle = 0; typed = n; redraw(); },
    wrong() { hot = 1; dim = .45; redraw(); },
    enter() { if (still) return Promise.resolve(); hover = null; focus = null; canvas.classList.remove('hot'); const a = cam.az - Math.round(cam.az / (Math.PI * 2)) * Math.PI * 2; cam.az = a; want.az = a; return new Promise((done) => { flight = { t0: performance.now(), long: 2500, k: 0, from: { ...cam }, done }; setTimeout(done, 2700); /* also ends when the page is not being drawn */ }); },
    skip() { if (flight) flight.t0 = Math.min(flight.t0, performance.now() - flight.long * .74); },
  };
}
