/* AI 智學羅盤 — AnA.（亞納蓋尼西 Αναγέννηση）3D 模型：WebGL 光線步進（SDF）即時算圖，低解析度放大呈現像素風 */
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
vec2 U(vec2 a,float d,float m){return d<a.x?vec2(d,m):a;}
float bob(){return sin(T*2.2)*.025+WALK*abs(sin(T*7.))*.03;}
vec3 world(vec3 p){p.y-=bob();p.xy=rot(LEAN)*p.xy;p.xz=rot(YAW)*p.xz;return p;}
vec3 headQ(vec3 p){vec3 h=p-vec3(0.,.12,0.);h.xz=rot(LX*.5)*h.xz;h.yz=rot(-LY*.25)*h.yz;return h-vec3(0.,.40,0.);}
void arm(float s,out vec3 S,out vec3 E,out vec3 H){
 S=vec3(s*.44,-.04,0.);E=vec3(s*.53,-.27,.03);H=vec3(s*.56,-.48,.07);
 float sw=sin(T*7.)*.09*WALK*s;E.z+=sw*.5;H.z+=sw;
 if(POSE>.5&&POSE<1.5&&s>0.){E=vec3(.64,.14,.05);H=vec3(.70+.07*sin(T*9.),.42,.08);}
 if(POSE>1.5&&POSE<2.5&&s>0.){E=vec3(.56,-.21,.22);H=vec3(.62,-.17,.44);}
 if(POSE>2.5&&s<0.){E=vec3(-.63,-.04,.22);H=vec3(-.76,.02,.42);}
}
vec2 map(vec3 p){
 p=world(p);vec2 r=vec2(1e3,0.);
 vec3 q=headQ(p);
 r=U(r,sdRB(q,vec3(.50,.37,.42),.27),1.);
 r=U(r,sdRB(q-vec3(0.,-.02,.09),vec3(.40,.24,.355),.2),3.);
 vec3 e=q;e.x=abs(e.x)-.5;
 r=U(r,sdCyl(e.yxz,.155,.07),2.);
 r=U(r,length(vec2(length(e.yz)-.10,e.x-.075))-.026,5.);
 float sway=sin(T*1.7)*.03+LEAN*-.25;
 r=U(r,sdCyl(q-vec3(0.,.39,0.),.08,.035),7.);
 r=U(r,sdCap(q,vec3(0.,.4,0.),vec3(sway,.63,0.),.022),7.);
 r=U(r,length(q-vec3(sway,.69,0.))-.068,4.);
 r=U(r,sdCyl(p-vec3(0.,.13,0.),.10,.06),2.);
 vec3 b=p-vec3(0.,-.22,0.);
 r=U(r,sdRB(b,vec3(.34,.27,.24),.1),1.);
 r=U(r,sdRB(b-vec3(0.,.04,.02),vec3(.25,.15,.235),.05),8.);
 r=U(r,sdRB(b-vec3(0.,-.18,.24),vec3(.08,.022,.012),.01),4.);
 r=U(r,sdRB(p-vec3(0.,-.53,0.),vec3(.18,.08,.15),.06),2.);
 r=U(r,sdCyl((b-vec3(0.,.02,-.25)).xzy,.075,.03),2.);
 r=U(r,sdCap(p,vec3(0.,-.2,-.27),vec3(0.,-.09,-.37),.02),6.);
 vec3 l=p-vec3(0.,-.05,-.39);l.x=abs(l.x)-.1;l.xy=rot(-.45)*l.xy;
 r=U(r,sdEll(l,vec3(.1,.055,.025)),6.);
 for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec3 S,E,H;arm(s,S,E,H);
  r=U(r,length(p-S)-.115,1.);r=U(r,length(p-S-vec3(s*.07,0.,0.))-.05,5.);
  r=U(r,sdCap(p,S,E,.058),1.);r=U(r,length(p-E)-.06,2.);r=U(r,sdCap(p,E,H,.052),1.);
  r=U(r,length(p-H)-.068,2.);
  if(POSE>2.5&&s<0.){vec3 d=normalize(H-E);r=U(r,sdCap(p,H,H+d*.13+vec3(0.,.07,0.),.025),2.);r=U(r,sdCap(p,H,H+d*.13-vec3(0.,.07,0.),.025),2.);}
  else{r=U(r,sdCap(p,H,H+vec3(s*.02,-.09,.02),.022),2.);r=U(r,sdCap(p,H,H+vec3(-s*.03,-.08,.05),.02),2.);}
  float ph=T*7.+(s>0.?0.:3.1416);
  vec3 top=vec3(s*.2,-.58,0.),bot=vec3(s*.28,-.88,0.);
  bot.y+=max(0.,sin(ph))*.07*WALK;bot.z+=cos(ph)*.07*WALK;
  r=U(r,sdRC(p,top,bot,.07,.15),9.);
  r=U(r,sdCyl(p-bot-vec3(0.,-.165,0.),.125,.05),2.);
  r=U(r,sdCyl(p-bot-vec3(0.,-.225,0.),.085,.014),4.);
 }
 if(POSE>1.5&&POSE<2.5){vec3 h=p-vec3(.5,.3,.66);h.xz=rot(.45)*h.xz;r=U(r,sdRB(h,vec3(.24,.16,.006),.01),10.);}
 return r;
}
vec3 nrm(vec3 p){vec2 e=vec2(.002,-.002);return normalize(e.xyy*map(p+e.xyy).x+e.yyx*map(p+e.yyx).x+e.yxy*map(p+e.yxy).x+e.xxx*map(p+e.xxx).x);}
float ell(vec2 u,vec2 r){return length(u/r);}
vec3 eyeCol(vec2 uv,float side){
 float ex=EXPR;vec2 u=uv-vec2(side*.17,-.03);float on=0.;float hi=0.;
 bool arc=(ex>.5&&ex<1.5)||(ex>3.5&&ex<4.5)||(ex>1.5&&ex<2.5&&side>0.);
 if(ex>4.5){on=step(abs(u.y),.016)*step(abs(u.x),.075);}
 else if(arc){vec2 a=u-vec2(0.,-.035);float d=abs(length(a/vec2(1.,.85))-.072);on=step(d,.019)*step(-.01,a.y);}
 else{float sc=ex>2.5?1.15:1.;float by=mix(1.,.12,BLINK);float d=ell(u,vec2(.075,.1*by)*sc);on=step(d,1.);hi=step(length(u-vec2(.022,.035*by)*sc),.025*sc)+step(length(u-vec2(-.025,-.04*by)*sc),.012*sc);
  if(on>0.&&d<.62)on=.72;}
 vec3 c=vec3(0.);c+=on*vec3(.33,.78,1.)*1.25+hi*vec3(1.);
 return c;}
vec3 shade(vec3 pos,vec3 n,vec3 rd,float m){
 vec3 p=world(pos);vec3 base=vec3(.93,.89,.82);vec3 emi=vec3(0.);float spec=.25,gloss=24.;
 if(m<1.5){base=vec3(.93,.89,.82);}
 else if(m<2.5){base=vec3(.25,.27,.30);spec=.4;}
 else if(m<3.5){base=vec3(.03,.05,.09);spec=1.;gloss=60.;vec3 q=headQ(p);
  if(q.z>.2){vec2 uv=q.xy;emi+=eyeCol(uv,1.)+eyeCol(uv,-1.);
   if((EXPR>.5&&EXPR<1.5)||(EXPR>3.5&&EXPR<4.5)){vec2 c=vec2(abs(uv.x)-.2,uv.y+.13);emi+=step(ell(c,vec2(.05,.022)),1.)*vec3(.95,.45,.6)*.8;}
   if(EXPR>2.5&&EXPR<3.5)emi+=step(ell(uv-vec2(0.,-.14),vec2(.022,.026)),1.)*vec3(.95,.45,.6);}}
 else if(m<4.5){base=vec3(1.,.55,.12);emi=base*.35;}
 else if(m<5.5){base=vec3(.25,.6,.95);emi=vec3(.3,.75,1.)*.9;}
 else if(m<6.5){base=vec3(.42,.74,.22);}
 else if(m<7.5){base=vec3(.72,.56,.30);spec=.6;}
 else if(m<8.5){base=vec3(.04,.07,.11);spec=.8;gloss=50.;vec3 b=p-vec3(0.,-.18,0.);
  if(b.z>.2){vec2 u=b.xy;float ring=step(abs(length(u-vec2(-.12,.01))-.065),.012)+step(length(u-vec2(-.12,.01)),.015);
   float bars=0.;for(int i=0;i<4;i++){float x=.03+float(i)*.05;float h=.04+.03*float(i)+.02*sin(T*3.+float(i));bars+=step(abs(u.x-x),.016)*step(-.09,u.y)*step(u.y,-.09+h+.04);}
   float dash=step(abs(u.y+.12),.008)*step(.5,fract(u.x*14.))*step(abs(u.x),.2);
   emi+=(ring+bars+dash)*vec3(.3,.75,1.);}}
 else if(m<9.5){base=vec3(.93,.89,.82);if(p.y<-.76&&p.y>-.81&&dot(n,vec3(0.,0.,1.))>-.2)emi=vec3(.3,.75,1.)*.9;}
 else{base=vec3(.15,.4,.7);vec3 h=p-vec3(.5,.3,.66);h.xz=rot(.45)*h.xz;float g=step(.85,fract(h.x*12.))+step(.85,fract(h.y*12.));emi=vec3(.3,.75,1.)*(.55+g*.6);}
 vec3 L=normalize(vec3(-.5,.75,.65));float dif=max(dot(n,L),0.);dif=mix(dif,floor(dif*3.+.5)/3.,.55);
 float fil=max(dot(n,normalize(vec3(.7,.2,.4))),0.)*.25;float rim=pow(1.-max(dot(n,-rd),0.),3.)*.35;
 float sp=pow(max(dot(reflect(-L,n),-rd),0.),gloss)*spec;
 vec3 c=base*(.32+dif*.78+fil)+vec3(.55,.75,1.)*rim*.6+sp;
 return c+emi;}
void main(){
 vec2 uv=(gl_FragCoord.xy-.5*R)/R.y;
 vec3 ro=vec3(0.,.02+PITCH,3.7);vec3 ta=vec3(0.,.0,0.);vec3 f=normalize(ta-ro),rgt=normalize(cross(f,vec3(0.,1.,0.))),up=cross(rgt,f);
 vec3 rd=normalize(uv.x*rgt+uv.y*up+1.25*f);
 float t=2.2,mn=1e3;vec2 h;bool hit=false;
 for(int i=0;i<90;i++){vec3 p=ro+rd*t;h=map(p);mn=min(mn,h.x/t);if(h.x<.0015){hit=true;break;}t+=h.x*.9;if(t>6.)break;}
 if(hit){vec3 p=ro+rd*t;vec3 n=nrm(p);vec3 c=shade(p,n,rd,h.y);float edge=smoothstep(.0,.35,dot(n,-rd));c*=mix(.55,1.,edge);
  gl_FragColor=vec4(pow(c,vec3(.9)),1.);}
 else if(OUTLINE>.5&&mn<1.6/R.y){gl_FragColor=vec4(.07,.09,.13,1.);}
 else gl_FragColor=vec4(0.);
}`;

const EXPRS = { calm: 0, smile: 1, confused: 2, surprise: 3, happy: 4, relax: 5 };
const POSES = { wave: 1, project: 2, tool: 3 };
/* 狀態 → 表情與姿勢 */
const STATE = { calm: [0, 0, 0], smile: [1, 0, 0], confused: [2, 0, 0], surprise: [3, 0, 0], happy: [4, 0, 0], relax: [5, 0, 0],
  walk: [0, 0, 1], wave: [1, 1, 0], project: [0, 2, 0], tool: [3, 3, 0] };

function mount(canvas, opts = {}) {
  let gl = null;
  try { gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, antialias: false }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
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
  m.resize = () => { const px = opts.pixel || 2, r = canvas.getBoundingClientRect(); const w = Math.max(24, Math.round((r.width || canvas.width) / px)), h = Math.max(32, Math.round((r.height || canvas.height) / px)); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } gl.viewport(0, 0, w, h); };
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
  if (!snapM) { snapCv = document.createElement('canvas'); snapCv.width = 96; snapCv.height = 128; snapM = mount(snapCv, { static: true, pixel: 1, pitch: .14 }); if (!snapM) { snapFail = true; return null; } }
  snapM.set(state); snapM.setYaw(yaw || 0); snapM.look(0, 0); snapM.draw();
  const out = document.createElement('canvas'), g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  if (face) { out.width = 120; out.height = 120; g.drawImage(snapCv, 18, 4, 60, 60, 0, 0, 120, 120); }
  else { out.width = 192; out.height = 256; g.drawImage(snapCv, 0, 0, 96, 128, 0, 0, 192, 256); }
  try { snapCache[key] = out.toDataURL('image/png'); } catch (e) { snapFail = true; return null; }
  return snapCache[key];
}
EC.ana3d = { mount, snapshot, STATE, EXPRS, POSES, FS, VS };
})();
