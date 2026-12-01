/* AI 智學羅盤 — AnA.（亞納蓋尼西 Αναγέννηση）3D 模型：WebGL 光線步進（SDF）即時算圖，依概念圖質感：平滑陰影、環境光遮蔽、外殼接縫、LED 面罩 */
(function () {
const W = typeof window !== 'undefined' ? window : globalThis;
const EC = W.EC = W.EC || {};

const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 R;uniform float T,YAW,PITCH,LEAN,EXPR,POSE,WALK,LX,LY,BLINK,OUTLINE;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sdRB(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float sdCap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-r;}
float sdCyl(vec3 p,float r,float h){vec2 d=abs(vec2(length(p.xz),p.y))-vec2(r,h);return min(max(d.x,d.y),0.)+length(max(d,0.));}
float sdEll(vec3 p,vec3 r){float k0=length(p/r);float k1=length(p/(r*r));return k0*(k0-1.)/k1;}
float sdRC(vec3 p,vec3 a,vec3 b,float r1,float r2){vec3 ba=b-a;float l2=dot(ba,ba);float rr=r1-r2;float a2=l2-rr*rr;float il2=1./l2;vec3 pa=p-a;float y=dot(pa,ba);float z=y-l2;vec3 xv=pa*l2-ba*y;float x2=dot(xv,xv);float y2=y*y*l2;float z2=z*z*l2;float k=sign(rr)*rr*rr*x2;
 if(sign(z)*a2*z2>k)return sqrt(x2+z2)*il2-r2;if(sign(y)*a2*y2<k)return sqrt(x2+y2)*il2-r1;return (sqrt(x2*a2*il2)+y*rr)*il2-r1;}
float sdCC(vec3 p,float h,float r1,float r2){vec2 q=vec2(length(p.xz),p.y);vec2 k1=vec2(r2,h);vec2 k2=vec2(r2-r1,2.*h);vec2 ca=vec2(q.x-min(q.x,(q.y<0.)?r1:r2),abs(q.y)-h);vec2 cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.,1.);float s=(cb.x<0.&&ca.y<0.)?-1.:1.;return s*sqrt(min(dot(ca,ca),dot(cb,cb)));}
float smin(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
float seg2(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h);}
vec2 U(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
float bob(){return sin(T*2.2)*.025+WALK*abs(sin(T*7.))*.03;}
vec3 world(vec3 p){p.y-=bob();p.xy=rot(LEAN)*p.xy;p.xz=rot(YAW)*p.xz;return p;}
vec3 headQ(vec3 p){vec3 h=p-vec3(0.,.12,0.);h.xz=rot(LX*.5)*h.xz;h.yz=rot(-LY*.25)*h.yz;return h-vec3(0.,.42,0.);}
void arm(float s,out vec3 S,out vec3 E,out vec3 H){
 S=vec3(s*.41,-.08,0.);E=vec3(s*.50,-.29,.03);H=vec3(s*.54,-.48,.07);
 float sw=sin(T*7.)*.09*WALK*s;E.z+=sw*.5;H.z+=sw;
 if(POSE>.5&&POSE<1.5&&s>0.){E=vec3(.62,.12,.05);H=vec3(.68+.07*sin(T*9.),.40,.08);}
 if(POSE>1.5&&POSE<2.5&&s>0.){E=vec3(.54,-.22,.22);H=vec3(.60,-.18,.44);}
 if(POSE>2.5&&s<0.){E=vec3(-.61,-.06,.22);H=vec3(-.74,0.,.42);}
}
vec2 map(vec3 p){
 p=world(p);vec2 r=vec2(1e3,0.);
 vec3 q=headQ(p);
 float hd=smin(sdRB(q,vec3(.57,.39,.45),.31),sdEll(q-vec3(0.,.05,0.),vec3(.57,.43,.46)),.06);
 r=U(r,hd,1.);
 r=U(r,sdRB(q-vec3(0.,-.03,.18),vec3(.45,.265,.30),.17),3.);
 vec3 e=q;e.x=abs(e.x)-.54;
 r=U(r,sdCyl(e.yxz,.18,.075),2.);
 r=U(r,sdCyl(e.yxz-vec3(0.,.05,0.),.13,.06),12.);
 r=U(r,length(vec2(length(e.yz)-.115,e.x-.10))-.02,5.);
 float sway=sin(T*1.7)*.03+LEAN*-.25;
 r=U(r,sdCyl(q-vec3(0.,.45,0.),.085,.035),7.);
 r=U(r,sdCap(q,vec3(0.,.47,0.),vec3(sway,.68,0.),.017),2.);
 r=U(r,length(q-vec3(sway,.74,0.))-.068,4.);
 r=U(r,sdCyl(p-vec3(0.,.09,0.),.12,.06),2.);
 vec3 b=p-vec3(0.,-.22,0.);
 r=U(r,sdRB(b,vec3(.31,.25,.22),.09),1.);
 r=U(r,sdRB(b-vec3(0.,.03,.03),vec3(.235,.155,.215),.045),8.);
 r=U(r,sdRB(b-vec3(0.,-.17,.215),vec3(.08,.022,.014),.012),4.);
 r=U(r,sdRB(p-vec3(0.,-.50,0.),vec3(.17,.075,.14),.05),2.);
 r=U(r,length(p-vec3(0.,-.57,.1))-.035,5.);
 r=U(r,length(p-vec3(0.,-.62,.05))-.03,4.);
 r=U(r,sdCyl((b-vec3(0.,.01,-.22)).xzy,.075,.025),7.);
 r=U(r,sdCap(p,vec3(0.,-.21,-.24),vec3(0.,-.07,-.35),.024),6.);
 vec3 l=p-vec3(0.,-.03,-.36);l.x=abs(l.x)-.115;l.xy=rot(-.45)*l.xy;
 r=U(r,sdEll(l,vec3(.125,.075,.03)),6.);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 S,E,H;arm(s,S,E,H);
  r=U(r,length(p-S)-.115,1.);r=U(r,length(p-S-vec3(s*.085,0.,.0))-.042,5.);
  r=U(r,sdCap(p,S,E,.05),1.);r=U(r,length(p-E)-.058,2.);
  vec3 d=normalize(H-E);
  r=U(r,sdRC(p,E+d*.03,H-d*.04,.06,.072),1.);
  r=U(r,length(p-H)-.055,2.);
  if(POSE>2.5&&s<0.){r=U(r,sdCap(p,H,H+d*.14+vec3(0.,.07,0.),.024),2.);r=U(r,sdCap(p,H,H+d*.14-vec3(0.,.07,0.),.024),2.);}
  else{r=U(r,sdCap(p,H,H+vec3(s*.03,-.10,.02),.02),2.);r=U(r,sdCap(p,H,H+vec3(-s*.03,-.095,.04),.019),2.);r=U(r,sdCap(p,H,H+vec3(0.,-.085,.075),.018),2.);}
  float ph=T*7.+(s>0.?0.:3.1416);
  vec3 bot=vec3(s*.27,-.94,0.);
  bot.y+=max(0.,sin(ph))*.07*WALK;bot.z+=cos(ph)*.07*WALK;
  vec3 lq=p-bot-vec3(0.,.13,0.);lq.xy=rot(s*.12)*lq.xy;
  r=U(r,sdCC(lq,.16,.175,.06)-.03,9.);
  r=U(r,sdCap(p,vec3(s*.15,-.52,0.),bot+vec3(-s*.02,.25,0.),.06),2.);
  r=U(r,sdCyl(p-bot-vec3(0.,-.06,0.),.17,.03),2.);
  r=U(r,sdCyl(p-bot-vec3(0.,-.11,0.),.115,.035),11.);
 }
 if(POSE>1.5&&POSE<2.5){vec3 h=p-vec3(.5,.3,.66);h.xz=rot(.45)*h.xz;r=U(r,sdRB(h,vec3(.24,.16,.006),.01),10.);}
 return r;
}
vec3 nrm(vec3 p){vec2 e=vec2(.0015,-.0015);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float ao(vec3 p,vec3 n){float o=0.,s=1.;for(int i=1;i<5;i++){float h=.025*float(i);o+=(h-map(p+n*h).x)*s;s*=.7;}return clamp(1.-o*2.2,0.,1.);}
float ell(vec2 u,vec2 r){return length(u/r);}
float led(vec2 u){vec2 g=abs(fract(u*95.)-.5);return .78+.22*step(max(g.x,g.y),.36);}
vec3 eyeCol(vec2 uv,float side){
 float ex=EXPR;vec2 u=uv-vec2(side*.18,-.03);vec3 c=vec3(0.);
 bool arc=(ex>.5&&ex<1.5)||(ex>3.5&&ex<4.5)||(ex>1.5&&ex<2.5&&side>0.);
 if(ex>4.5){float d=max(abs(u.y)-.013,abs(u.x)-.085);c=vec3(.35,.8,1.)*1.2*smoothstep(.006,-.002,d);}
 else if(arc){vec2 a=u-vec2(0.,-.035);float d=abs(length(a/vec2(1.,.85))-.085)-.019;c=vec3(.35,.82,1.)*1.25*smoothstep(.005,-.002,d)*step(-.012,a.y);}
 else{float sc=ex>2.5?1.12:1.;float by=mix(1.,.1,BLINK);vec2 r=vec2(.095,.128*by)*sc;float d=ell(u,r);
  float aa=.03;float on=smoothstep(1.+aa,1.-aa,d);
  vec3 rim=vec3(.45,.88,1.),mid=vec3(.18,.55,.98),pup=vec3(.06,.22,.62);
  vec3 col=mix(pup,mid,smoothstep(.42,.6,d));col=mix(col,rim,smoothstep(.72,.86,d));
  float hi=smoothstep(.026*sc,.018*sc,length(u-vec2(.028,.045*by)*sc))+smoothstep(.013*sc,.007*sc,length(u-vec2(-.03,-.05*by)*sc))*.8;
  c=(col*1.3+hi*vec3(1.))*on;}
 return c*led(uv);}
float digit(vec2 p,int n){float w=.016,h=.026,d=1e3;
 vec2 A1=vec2(-w,h),A2=vec2(w,h),M1=vec2(-w,0.),M2=vec2(w,0.),B1=vec2(-w,-h),B2=vec2(w,-h);
 d=min(d,seg2(p,A1,A2));d=min(d,seg2(p,A2,M2));d=min(d,seg2(p,M2,B2));
 if(n==8){d=min(d,seg2(p,M1,M2));d=min(d,seg2(p,B1,B2));d=min(d,seg2(p,A1,M1));d=min(d,seg2(p,M1,B1));}
 return smoothstep(.007,.003,d);}
vec3 screen(vec2 u){vec3 bl=vec3(.3,.78,1.),c=vec3(0.);
 vec2 rc=u-vec2(-.11,.03);float rr=length(rc);
 c+=bl*(smoothstep(.009,.003,abs(rr-.085))+smoothstep(.006,.002,abs(rr-.05))*.7+smoothstep(.012,.006,rr));
 float ang=T*1.5;vec2 dir=vec2(cos(ang),sin(ang));c+=bl*.5*smoothstep(.006,.002,seg2(rc,vec2(0.),dir*.08));
 for(int i=0;i<5;i++){float x=.04+float(i)*.035;float h=.03+.018*float(i)+.012*sin(T*3.+float(i)*1.7);c+=bl*smoothstep(.003,0.,max(abs(u.x-x)-.011,max(-.01-u.y,u.y-(-.01+h+.04))));}
 c+=bl*digit(u-vec2(.125,-.095),7)+bl*digit(u-vec2(.175,-.095),8);
 for(int i=0;i<5;i++){float x=-.2+float(i)*.04;vec3 dc=i==1||i==3?vec3(1.,.6,.2):bl;c+=dc*smoothstep(.003,0.,max(abs(u.x-x)-.013,abs(u.y+.1)-.006));}
 c+=bl*.35*smoothstep(.004,0.,abs(max(abs(u.x)-.215,abs(u.y)-.135)));
 return c;}
vec3 shade(vec3 pos,vec3 n,vec3 rd,float m){
 vec3 p=world(pos);vec3 nl=n;nl.xz=rot(YAW)*nl.xz;
 vec3 base=vec3(.92,.89,.82),emi=vec3(0.);float spec=.35,gloss=40.;
 if(m<1.5){vec3 q=headQ(p);
  if(length(q)<.75){float s=0.;s+=smoothstep(.007,.002,abs(abs(q.x)-.2))*step(.2,q.y);s+=smoothstep(.007,.002,abs(q.y-.17))*step(q.z,.2);s+=smoothstep(.007,.002,abs(q.z+.05))*step(.0,q.y)*step(.36,abs(q.x));base*=1.-.45*s;}
  else{vec3 b=p-vec3(0.,-.22,0.);if(abs(b.y)<.3&&abs(b.x)<.34){float s=smoothstep(.006,.002,abs(b.y+.1))*step(b.z,.18)+smoothstep(.006,.002,abs(abs(b.x)-.12))*step(b.z,-.15)*step(-.18,b.y);base*=1.-.4*s;}}}
 else if(m<2.5){base=vec3(.24,.26,.29);spec=.5;gloss=30.;}
 else if(m<3.5){base=vec3(.02,.035,.06);spec=1.2;gloss=90.;vec3 q=headQ(p);
  if(q.z>.25){vec2 uv=q.xy;emi+=eyeCol(uv,1.)+eyeCol(uv,-1.);
   vec2 bc=vec2(abs(uv.x)-.33,uv.y+.18);emi+=smoothstep(1.1,.9,ell(bc,vec2(.022,.012)))*vec3(.95,.5,.62)*.7;
   if((EXPR>.5&&EXPR<1.5)||(EXPR>3.5&&EXPR<4.5)){vec2 c=vec2(abs(uv.x)-.2,uv.y+.15);emi+=smoothstep(1.1,.9,ell(c,vec2(.05,.022)))*vec3(.95,.45,.6)*.55;}
   if(EXPR>2.5&&EXPR<3.5)emi+=smoothstep(1.1,.9,ell(uv-vec2(0.,-.16),vec2(.022,.026)))*vec3(.95,.45,.6);}}
 else if(m<4.5){base=vec3(1.,.55,.12);emi=vec3(1.,.55,.15)*.55;spec=.8;}
 else if(m<5.5){base=vec3(.25,.6,.95);emi=vec3(.3,.78,1.)*1.1;}
 else if(m<6.5){base=vec3(.40,.73,.20);spec=.5;}
 else if(m<7.5){base=vec3(.74,.57,.30);spec=.9;gloss=50.;}
 else if(m<8.5){base=vec3(.02,.04,.07);spec=1.;gloss=80.;vec3 b=p-vec3(0.,-.19,0.);if(b.z>.2)emi+=screen(b.xy)*led(b.xy*.8);}
 else if(m<9.5){vec3 lp=p;lp.x=abs(lp.x);if(lp.y<-.86&&lp.y>-.90&&nl.z>.25&&lp.x>.2){emi=vec3(.3,.78,1.)*1.15;base*=.4;}
  if(abs(lp.y+.70)<.004)base*=.6;}
 else if(m<10.5){base=vec3(.15,.4,.7);vec3 h=p-vec3(.5,.3,.66);h.xz=rot(.45)*h.xz;float g=step(.85,fract(h.x*12.))+step(.85,fract(h.y*12.));emi=vec3(.3,.75,1.)*(.55+g*.6);}
 else if(m<11.5){base=vec3(.2,.2,.22);float r=fract(p.y*28.);emi=vec3(1.,.55,.12)*(.6+.6*step(.5,r))*(.7+.3*sin(T*12.));}
 else{base=vec3(.17,.18,.2);spec=.6;}
 vec3 L=normalize(vec3(-.55,.7,.6));float dif=clamp(dot(n,L),0.,1.);
 float hemi=.5+.5*n.y;vec3 amb=mix(vec3(.22,.21,.22),vec3(.40,.44,.52),hemi);
 float o=ao(pos,n);
 float fil=clamp(dot(n,normalize(vec3(.8,.15,.4))),0.,1.);
 float sp=pow(clamp(dot(reflect(rd,n),L),0.,1.),gloss)*spec;
 float fr=pow(1.-clamp(dot(n,-rd),0.,1.),3.);
 vec3 c=base*(amb*o*1.15+dif*vec3(1.,.96,.88)*.95+fil*vec3(.55,.65,.8)*.22)+sp*vec3(1.,.97,.9)+fr*vec3(.55,.72,1.)*.28*o;
 return c+emi;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
 vec3 ro=vec3(0.,.02+PITCH,3.7);vec3 ta=vec3(0.,.0,0.);vec3 f=normalize(ta-ro),rgt=normalize(cross(f,vec3(0.,1.,0.))),up=cross(rgt,f);
 vec3 rd=normalize(uv.x*rgt+uv.y*up+1.25*f);
 float t=2.2,mn=1e3;vec2 h;bool hit=false;
 for(int i=0;i<96;i++){vec3 p=ro+rd*t;h=map(p);mn=min(mn,h.x/t);if(h.x<.0008*t){hit=true;break;}t+=h.x*.92;if(t>6.)break;}
 float px=1./R.y;
 if(hit){vec3 p=ro+rd*t;vec3 n=nrm(p);vec3 c=shade(p,n,rd,h.y);
  float edge=smoothstep(.0,.28,dot(n,-rd));c*=mix(.45,1.,edge);
  c=c/(1.+c*.12);gl_FragColor=vec4(pow(c,vec3(.92)),1.);}
 else if(OUTLINE>.5&&mn<2.2*px){float a=smoothstep(2.2*px,1.*px,mn);gl_FragColor=vec4(vec3(.08,.1,.14)*a,a);}
 else gl_FragColor=vec4(0.);
}`;

const EXPRS = { calm: 0, smile: 1, confused: 2, surprise: 3, happy: 4, relax: 5 };
const POSES = { wave: 1, project: 2, tool: 3 };
/* 狀態 → 表情與姿勢 */
const STATE = { calm: [0, 0, 0], smile: [1, 0, 0], confused: [2, 0, 0], surprise: [3, 0, 0], happy: [4, 0, 0], relax: [5, 0, 0],
  walk: [0, 0, 1], wave: [1, 1, 0], project: [0, 2, 0], tool: [3, 3, 0] };

function mount(canvas, opts = {}) {
  let gl = null;
  try { gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) return null;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const pr = gl.createProgram();
  try { gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); }
  catch (e) { console.warn('AnA 3D 無法啟用：', e.message); return null; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = {}; ['R', 'T', 'YAW', 'PITCH', 'LEAN', 'EXPR', 'POSE', 'WALK', 'LX', 'LY', 'BLINK', 'OUTLINE'].forEach(k => { u[k] = gl.getUniformLocation(pr, k); });
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const m = { canvas, gl, state: 'calm', yaw: opts.yaw || 0, yawT: opts.yaw || 0, lean: 0, leanT: 0, lx: 0, ly: 0, lxT: 0, lyT: 0, walk: 0, walkT: 0, pitch: opts.pitch ?? .12, spin: !!opts.spin, outline: opts.outline !== false, fps: opts.fps || 30, alive: true, t0: performance.now(), last: 0, nextBlink: 2 + Math.random() * 3, blinkT: -1 };
  m.set = (s) => { m.state = STATE[s] ? s : 'calm'; m.walkT = STATE[m.state][2]; if (reduce) draw(performance.now()); };
  m.look = (x, y) => { m.lxT = Math.max(-1, Math.min(1, x)); m.lyT = Math.max(-1, Math.min(1, y)); };
  m.setYaw = (a) => { m.yawT = a; }; m.setLean = (a) => { m.leanT = a; };
  m.resize = () => { const px = opts.pixel || 1 / Math.min(typeof devicePixelRatio !== 'undefined' ? devicePixelRatio : 1, opts.maxDpr || 1.5), r = canvas.getBoundingClientRect(); const w = Math.max(24, Math.round((r.width || canvas.width) / px)), h = Math.max(32, Math.round((r.height || canvas.height) / px)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); };
  m.destroy = () => { m.alive = false; try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch (e) {} };
  function draw(now) {
    const t = opts.static ? 0 : (now - m.t0) / 1000, k = opts.static ? 1 : 0.16;
    if (m.spin) m.yawT = t * .6;
    const k2 = opts.static ? 1 : .1; m.yaw += (m.yawT - m.yaw) * k; m.lean += (m.leanT - m.lean) * k; m.lx += (m.lxT - m.lx) * k2; m.ly += (m.lyT - m.ly) * k2; m.walk += (m.walkT - m.walk) * (opts.static ? 1 : .12);
    let blink = 0; if (!opts.static && t > m.nextBlink) { m.blinkT = t; m.nextBlink = t + 2.5 + Math.random() * 3.5; } if (m.blinkT >= 0 && t - m.blinkT < .16) blink = Math.sin((t - m.blinkT) / .16 * Math.PI);
    const st = STATE[m.state];
    gl.uniform2f(u.R, canvas.width, canvas.height); gl.uniform1f(u.T, reduce ? 0 : t); gl.uniform1f(u.YAW, m.yaw); gl.uniform1f(u.PITCH, m.pitch); gl.uniform1f(u.LEAN, m.lean);
    gl.uniform1f(u.EXPR, st[0]); gl.uniform1f(u.POSE, st[1]); gl.uniform1f(u.WALK, m.walk); gl.uniform1f(u.LX, m.lx); gl.uniform1f(u.LY, m.ly); gl.uniform1f(u.BLINK, blink); gl.uniform1f(u.OUTLINE, m.outline ? 1 : 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) {
    if (!m.alive) return;
    if (!canvas.isConnected) { m.destroy(); return; }
    if (!(typeof document !== 'undefined' && document.hidden) && now - m.last >= 1000 / m.fps - 2) { m.last = now; draw(now); }
    requestAnimationFrame(loop);
  }
  m.draw = () => draw(performance.now());
  m.resize(); draw(performance.now());
  if (!reduce && !opts.static) requestAnimationFrame(loop);
  return m;
}
/* 靜態快照：給頭像與縮圖使用（共用一個 WebGL 環境，結果快取成圖片網址） */
const snapCache = {}; let snapM = null, snapCv = null, snapFail = false;
function snapshot(state, face, yaw) {
  const key = state + '|' + (face ? 'f' : 'b') + '|' + (yaw || 0); if (snapCache[key]) return snapCache[key];
  if (snapFail || typeof document === 'undefined') return null;
  if (!snapM) { snapCv = document.createElement('canvas'); snapCv.width = 192; snapCv.height = 256; snapM = mount(snapCv, { static: true, pixel: 1, pitch: .14 }); if (!snapM) { snapFail = true; return null; } }
  snapM.set(state); snapM.setYaw(yaw || 0); snapM.look(0, 0); snapM.draw();
  const out = document.createElement('canvas'), g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  g.imageSmoothingEnabled = true;
  if (face) { out.width = 112; out.height = 112; g.drawImage(snapCv, 36, 22, 120, 120, 0, 0, 112, 112); }
  else { out.width = 192; out.height = 256; g.drawImage(snapCv, 0, 0); }
  try { snapCache[key] = out.toDataURL('image/png'); } catch (e) { snapFail = true; return null; }
  return snapCache[key];
}
EC.ana3d = { mount, snapshot, STATE, EXPRS, POSES, FS, VS };
})();
