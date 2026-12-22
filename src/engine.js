/* ---------- Mesin edit (WebGL2) ---------- */
// kunci: [label, min, max, langkah, bawaan]
const SL={
 exp:['Pencahayaan',-5,5,.05,0],con:['Kontras',-100,100,1,0],hi:['Highlight',-100,100,1,0],sh:['Shadow',-100,100,1,0],wh:['Whites',-100,100,1,0],bl:['Blacks',-100,100,1,0],
 temp:['Suhu warna',-100,100,1,0],tint:['Rona hijau–magenta',-100,100,1,0],vib:['Vibrance',-100,100,1,0],sat:['Saturasi',-100,100,1,0],
 pH:['Highlight',-100,100,1,0],pL:['Terang',-100,100,1,0],pD:['Gelap',-100,100,1,0],pS:['Shadow',-100,100,1,0],ps1:['',5,90,1,25],ps2:['',10,95,1,50],ps3:['',15,98,1,75],
 tex:['Tekstur',-100,100,1,0],cla:['Clarity',-100,100,1,0],deh:['Dehaze',-100,100,1,0],
 vig:['Vignette',-100,100,1,0],vmid:['Titik tengah vignette',0,100,1,50],vfea:['Kelembutan vignette',0,100,1,50],vrnd:['',-100,100,1,0],
 gra:['Grain film',0,100,1,0],grs:['Ukuran grain',0,100,1,25],grr:['',0,100,1,50],
 shp:['Ketajaman',0,150,1,0],shr:['Radius ketajaman',.5,3,.1,1],nr:['Kurangi noise',0,100,1,0],cnr:['Kurangi noise warna',0,100,1,0],
 gBl:['Campuran',0,100,1,50],gBa:['Keseimbangan',-100,100,1,0],
 cT:['Rona shadow',-100,100,1,0],cRh:['Merah: hue',-100,100,1,0],cRs:['Merah: saturasi',-100,100,1,0],cGh:['Hijau: hue',-100,100,1,0],cGs:['Hijau: saturasi',-100,100,1,0],cBh:['Biru: hue',-100,100,1,0],cBs:['Biru: saturasi',-100,100,1,0],
 bw:['Hitam putih',0,1,1,0]};
const HUES=[['Merah','#e5383b'],['Oranye','#f3722c'],['Kuning','#f2c230'],['Hijau','#43aa4b'],['Aqua','#25b5b0'],['Biru','#2f6fe4'],['Ungu','#7d4fd6'],['Magenta','#d63fae']];
for(let i=0;i<8;i++){SL['hue'+i]=['Hue',-100,100,1,0];SL['sat'+i]=['Saturasi',-100,100,1,0];SL['lum'+i]=['Luminans',-100,100,1,0]}
for(const z of 'SMHG'){SL['g'+z+'h']=['Hue',0,360,1,0];SL['g'+z+'s']=['Saturasi',0,100,1,0];SL['g'+z+'l']=['Luminans',-100,100,1,0]}
const D={};for(const k in SL)D[k]=SL[k][4];
const NOSCALE=/^(g[SMHG]h|ps\d|vmid|vfea|vrnd|grs|grr|shr|gBl|gBa|bw)$/;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// kurva mulus monoton lewat titik-titik [[x,y]...]
function spline(pts){
  const p=pts.slice().sort((a,b)=>a[0]-b[0]).filter((q,i,a)=>!i||q[0]>a[i-1][0]),n=p.length;
  if(n<2)return ()=>p[0]?p[0][1]:0;
  const d=[],m=[];for(let i=0;i<n-1;i++)d[i]=(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0]);
  m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  let j=0;
  return x=>{if(x<=p[0][0])return p[0][1];if(x>=p[n-1][0])return p[n-1][1];while(j&&x<p[j][0])j--;while(x>p[j+1][0])j++;
    const h=p[j+1][0]-p[j][0],t=(x-p[j][0])/h,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*p[j][1]+(t3-2*t2+t)*h*m[j]+(3*t2-2*t3)*p[j+1][1]+(t3-t2)*h*m[j+1]};
}
const flat=c=>!c||(c.length===2&&c[0][0]===0&&c[0][1]===0&&c[1][0]===255&&c[1][1]===255);
function toneLUT(E,n=1024){
  const c=E.crv||{},id=x=>x,f=k=>{if(flat(c[k]))return id;const s=spline(c[k]);return x=>s(x*255)/255};
  const m=f('m'),r=f('r'),g=f('g'),b=f('b'),v=k=>(E[k]??D[k])/100,s1=v('ps1'),s2=v('ps2'),s3=v('ps3');
  const reg=[[s1/2,v('pS')],[(s1+s2)/2,v('pD')],[(s2+s3)/2,v('pL')],[(s3+1)/2,v('pH')]].filter(q=>q[1]);
  const o=new Float32Array(n*4);
  for(let i=0;i<n;i++){let x=i/(n-1),y=x;for(const [ce,a] of reg){const t=Math.abs(x-ce)/.32;if(t<1)y+=a*.17*Math.cos(t*Math.PI/2)**2*Math.min(1,x*(1-x)*7)}
    y=m(clamp(y,0,1));o[i*4]=clamp(r(y),0,1);o[i*4+1]=clamp(g(y),0,1);o[i*4+2]=clamp(b(y),0,1);o[i*4+3]=1}
  return o;
}
const hsv=(h,s)=>[5,3,1].map(n=>{const k=(n+h/60)%6;return 1-s*Math.max(0,Math.min(k,4-k,1))});
function calib(E){
  const M=[];['R','G','B'].forEach((c,i)=>{const a=hsv(((i*120+(E['c'+c+'h']||0)*.28)%360+360)%360,1),l=a[0]*.2126+a[1]*.7152+a[2]*.0722,s=1+(E['c'+c+'s']||0)/100*.8;M.push(a.map(v=>l+(v-l)*s))});
  const row=[0,1,2].map(j=>M[0][j]+M[1][j]+M[2][j]);return M.flatMap(c=>c.map((v,j)=>v/(Math.abs(row[j])<.05?.05:row[j]))); // kolom demi kolom
}
const wbGain=E=>{const t=(E.temp||0)/100,n=(E.tint||0)/100,g=[2**(.55*t+.25*n),2**(-.45*n),2**(-.75*t+.25*n)],l=g[0]*.2126+g[1]*.7152+g[2]*.0722;return g.map(v=>v/l)};
// geometri: titik hasil (px dari tengah, y ke bawah) -> titik sumber
function geoM(t,ang,uw,uh,flip){
  const a=ang*Math.PI/180,s=Math.abs(Math.sin(a)),f=Math.cos(a)+s*Math.max(uw/uh,uh/uw),c=Math.cos(a)/f,q=Math.sin(a)/f,fx=flip?-1:1;
  const r=[c*fx,q,-q*fx,c]; // X=r0*x+r1*y ; Y=r2*x+r3*y
  return t===1?[r[2],r[3],-r[0],-r[1]]:t===2?r.map(v=>-v):t===3?[-r[2],-r[3],r[0],r[1]]:r;
}

const VS='#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const HD=`#version 300 es
precision highp float;precision highp sampler2D;out vec4 o;uniform vec2 S;
const vec3 W=vec3(.2126,.7152,.0722);
float enc(float x){return pow(max(x,0.),1./2.2);}float dec(float x){return pow(max(x,0.),2.2);}
vec3 enc(vec3 x){return pow(max(x,vec3(0.)),vec3(1./2.2));}
vec3 sg(vec3 c){c=max(c,vec3(0.));return mix(12.92*c,1.055*pow(max(c,vec3(1e-6)),vec3(1./2.4))-.055,step(vec3(.0031308),c));}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
const FS={
base:`uniform sampler2D A,B;uniform mat2 M;uniform vec2 U,Z;uniform vec3 G;uniform mat3 K;uniform float ex,raw,sb;
void main(){vec2 u=gl_FragCoord.xy/S;vec2 s=M*((u-.5)*U)/Z+.5;vec3 c=texture(A,s).rgb*G;float g=exp2(ex);
if(raw>.5){c=max(c*g,vec3(0.));vec3 q=min(sqrt(c)*.5,vec3(.9995))*1023.;
 for(int i=0;i<3;i++){float f=floor(q[i]);c[i]=mix(texelFetch(B,ivec2(int(f),0),0).r,texelFetch(B,ivec2(min(int(f)+1,1023),0),0).r,q[i]-f);}
 float l=dot(c,W);c=max(l+(c-l)*sb,vec3(0.));}
else c=g>1.?c*g/(1.+c*(g-1.)*.55):c*g;
c=max(K*c,vec3(0.));o=vec4(c,1.);}`,
nr:`uniform sampler2D A;uniform float n,cn,px;
void main(){vec2 u=gl_FragCoord.xy/S;vec3 c=enc(texture(A,u).rgb);float L=dot(c,W),a=0.,w=0.,z=.012+.09*n;vec3 h=vec3(0.);float hw=0.;
for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 d=vec2(x,y);float e=exp(-dot(d,d)/5.);vec3 q=enc(texture(A,u+d*px/S).rgb);float l=dot(q,W),k=e*exp(-(l-L)*(l-L)/(2.*z*z));a+=l*k;w+=k;
 vec3 r=enc(texture(A,u+d*px*3./S).rgb);float m=dot(r,W),j=e*exp(-(m-L)*(m-L)/.02);h+=(r-m)*j;hw+=j;}
float N=mix(L,a/w,min(1.,n*1.6));vec3 C=mix(c-L,h/hw,min(1.,cn*1.5));o=vec4(pow(max(N+C,vec3(0.)),vec3(2.2)),1.);}`,
lum:`uniform sampler2D A;void main(){vec3 c=texture(A,gl_FragCoord.xy/S).rgb;float L=enc(dot(c,W));o=vec4(L,L*L,enc(min(c.r,min(c.g,c.b))),1.);}`,
blur:`uniform sampler2D A;uniform vec2 d;uniform float r;void main(){vec2 u=gl_FragCoord.xy/S;vec4 a=vec4(0.);float w=0.;for(int i=-9;i<=9;i++){float f=float(i),k=exp(-f*f/(2.*r*r));a+=texture(A,u+d*f/S)*k;w+=k;}o=a/w;}`,
ab:`uniform sampler2D A;void main(){vec4 m=texture(A,gl_FragCoord.xy/S);float v=max(m.g-m.r*m.r,0.),a=v/(v+.012);o=vec4(a,m.r*(1.-a),m.b,1.);}`,
main:`uniform sampler2D A,B,C,T;uniform float con,hi,sh,wh,bl,vib,sat,tex,cla,deh,vig,vmid,vfea,vrnd,bw,cT,gBl,gBa;uniform vec3 H[8];uniform vec3 gS,gM,gH,gG;uniform vec4 crop;uniform vec2 asp;uniform float hsl,grd;
const float P[9]=float[9](0.,.5,1.,2.,3.,4.,4.55,5.25,6.);
vec3 h2(float h){return clamp(abs(mod(h+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);}
vec3 tnt(vec3 g){vec3 c=h2(g.x*6.);return (c-dot(c,W))*g.y*.32;}
void main(){vec2 u=gl_FragCoord.xy/S;vec3 c=texture(A,u).rgb;float l=dot(c,W),L=enc(l);vec4 m=texture(B,u);
float b=clamp(m.x*L+m.y,0.,1.6),d=L-b,n=b;
float w=smoothstep(.35,1.,b);n+=hi<0.?hi*w*(b-.3)*.42:hi*w*max(1.03-b,0.)*.5;
w=1.-smoothstep(0.,.55,b);n+=sh>0.?sh*w*.22*min(b/.1,1.):sh*w*.6*b;
float mid=1.-.6*pow(abs(2.*min(L,1.)-1.),2.);d*=cla>0.?1.+cla*1.1*mid:1.+cla*.75;
float N=n+d;if(tex!=0.)N+=tex*1.3*(L-texture(C,u).r);
c*=min(dec(N)/max(l,1e-5),12.);
if(deh!=0.){vec3 e=enc(c);if(deh>0.){float t=1.-deh*.75*clamp(m.z,0.,.95);e=(e-.97*(1.-t))/t;e=mix(e,e*1.04,deh);}else e=mix(e,vec3(.82),-deh*.4*(1.-.5*clamp(m.z,0.,1.)));c=pow(max(e,vec3(0.)),vec3(2.2));}
vec3 g=sg(c);g+=.24*wh*g*g*g;vec3 k=clamp(1.-g,0.,1.);g+=.15*bl*k*k*k;g=clamp(g,0.,1.);
g=con>0.?mix(g,g*g*(3.-2.*g),con*.62):mix(g,.46+(g-.46)*.5,-con);
vec3 q=g*1023.;for(int i=0;i<3;i++){float f=floor(q[i]);g[i]=mix(texelFetch(T,ivec2(int(f),0),0)[i],texelFetch(T,ivec2(min(int(f)+1,1023),0),0)[i],q[i]-f);}
float mx=max(g.r,max(g.g,g.b)),mn=min(g.r,min(g.g,g.b)),dl=mx-mn,Y=dot(g,W),s=dl/max(mx,.001),lg=0.;
if(hsl>.5&&dl>.002){float h=mx==g.r?mod((g.g-g.b)/dl,6.):mx==g.g?(g.b-g.r)/dl+2.:(g.r-g.g)/dl+4.;vec3 a=H[0];
 for(int i=0;i<8;i++)if(h>=P[i]&&h<=P[i+1])a=mix(H[i],H[i==7?0:i+1],smoothstep(0.,1.,(h-P[i])/(P[i+1]-P[i])));
 if(bw<.5&&a.x!=0.){g=mn+dl*h2(h+a.x*.55);g*=mix(1.,Y/max(dot(g,W),.001),.6);Y=dot(g,W);}
 g=Y+(g-Y)*(1.+a.y);float cw=smoothstep(.03,.35,s);lg=a.z*.6*cw;g*=1.+lg;Y=dot(g,W);}
if(bw>.5)g=vec3(Y);
else if(vib!=0.||sat!=0.){float sk=mx==g.r&&g.g>g.b?.55:1.;float v=1.+vib*(vib>0.?(1.-s)*1.1*mix(1.,sk,.7):.8);g=Y+(g-Y)*max(v*(1.+sat),0.);}
if(grd>.5){float o1=.5+gBa*.22,r=.18+.32*gBl;float a=1.-smoothstep(o1-.5,o1-.12+r,Y),z=smoothstep(o1+.12-r,o1+.5,Y),e=clamp(1.-a-z,0.,1.);
 g+=tnt(gS)*a*(.35+.65*smoothstep(0.,.25,Y))+tnt(gM)*e+tnt(gH)*z*(1.-.5*smoothstep(.85,1.,Y))+tnt(gG);g+=(gS.z*a*Y*1.2+gM.z*e*.3*Y+gH.z*z*.3+gG.z*Y*.5)*.5;}
g.g-=cT*.06*pow(1.-clamp(Y,0.,1.),2.)*smoothstep(0.,.1,Y);
if(vig!=0.){vec2 z=((u-crop.xy)/crop.zw*2.-1.);vec2 e=mix(z,z*asp,clamp(vrnd,0.,1.));float p=mix(2.,6.,clamp(-vrnd,0.,1.)),r=pow(pow(abs(e.x),p)+pow(abs(e.y),p),1./p)/1.4142;
 float md=mix(.25,1.05,vmid),f=mix(.03,.6,vfea);float v=smoothstep(md-f,md+f*.6,r);g=vig<0.?g*(1.+vig*v*.95):mix(g,vec3(1.),vig*v);}
o=vec4(clamp(g,0.,1.),1.);}`,
fin:`uniform sampler2D A;uniform float am,rd,gra,grs,grr,lo;
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y)/S;vec3 g=texture(A,u).rgb;
if(am>0.){float a=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 d=vec2(x,y);float k=exp(-dot(d,d)/(2.*rd*rd));a+=dot(texture(A,u+d*max(rd*.7,.7)/S).rgb,W)*k;w+=k;}
 float e=dot(g,W)-a/w;e*=smoothstep(.002,.02,abs(e));g+=clamp(e*am,-.14,.14);}
if(gra>0.){vec2 p=u*S/max(S.x,S.y)*lo/(1.+grs*3.);float n=vn(p)+vn(p*2.1+7.)*(.4+grr)-(.7+grr*.5);float Y=dot(g,W);g+=n*gra*.3*(1.-.65*abs(2.*Y-1.));}
g+=(hash(gl_FragCoord.xy)-.5)/255.;o=vec4(clamp(g,0.,1.),1.);}`};

let G=null,glBad='';
function glInit(){
  if(G||glBad)return G;
  const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  if(!gl){glBad='Browser ini tidak mendukung WebGL2';return null}
  const flt=!!gl.getExtension('EXT_color_buffer_float')||!!gl.getExtension('EXT_color_buffer_half_float');
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('Shader: '+gl.getShaderInfoLog(x));return x};
  const pr={},vs=sh(gl.VERTEX_SHADER,VS);
  try{for(const k in FS){const p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,sh(gl.FRAGMENT_SHADER,HD+FS[k]));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);pr[k]={p,u:{}}}}catch(e){glBad=e.message;return null}
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();G=null});
  return G={cv,gl,pr,flt,pool:{},fb:gl.createFramebuffer(),max:gl.getParameter(gl.MAX_TEXTURE_SIZE)};
}
const texP=(gl,f,wr)=>{gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,f===gl.NEAREST?f:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wr||gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wr||gl.CLAMP_TO_EDGE)};
function target(name,w,h,fmt){ // tekstur kerja yang dipakai ulang
  const {gl,pool,flt}=G,o=pool[name];if(o&&o.w===w&&o.h===h)return o;if(o)gl.deleteTexture(o.t);
  const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);const lv=fmt==='mip'?Math.floor(Math.log2(Math.max(w,h)))+1:1;
  gl.texStorage2D(gl.TEXTURE_2D,lv,fmt==='10'?gl.RGB10_A2:flt?gl.RGBA16F:gl.RGBA8,w,h);texP(gl,fmt==='mip'?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
  return pool[name]={t,w,h};
}
function lutTex(name,data){const {gl,pool}=G;let o=pool[name];if(!o){o=pool[name]={t:gl.createTexture()}}if(o.d!==data){gl.bindTexture(gl.TEXTURE_2D,o.t);gl.texImage2D(gl.TEXTURE_2D,0,data.length===1024?gl.R32F:gl.RGBA32F,1024,1,0,data.length===1024?gl.RED:gl.RGBA,gl.FLOAT,data);texP(gl,gl.NEAREST);o.d=data}return o}
function srcTex(s){
  if(s.tex&&s.tex.g===G)return s.tex.t;const {gl}=G,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  if(s.half){gl.pixelStorei(gl.UNPACK_ALIGNMENT,2);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB16F,s.w,s.h,0,gl.RGB,gl.HALF_FLOAT,s.half);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)}
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.SRGB8_ALPHA8,gl.RGBA,gl.UNSIGNED_BYTE,s.bm);
  texP(gl,gl.LINEAR);s.tex={g:G,t};return t;
}
function freeTex(s){if(s&&s.tex){if(s.tex.g===G&&G)G.gl.deleteTexture(s.tex.t);s.tex=null}}
function pass(name,out,W,H,tex,un){
  const {gl,pr,fb}=G,p=pr[name];gl.useProgram(p.p);
  if(out){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,out.t,0)}else gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  gl.viewport(0,0,W,H);const U=n=>n in p.u?p.u[n]:p.u[n]=gl.getUniformLocation(p.p,n);
  gl.uniform2f(U('S'),W,H);let i=0;for(const k in tex){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[k]);gl.uniform1i(U(k),i++)}
  gl.activeTexture(gl.TEXTURE0);
  for(const k in un){const v=un[k],l=U(k);if(!l)continue;if(typeof v==='number')gl.uniform1f(l,v);else if(k==='M')gl.uniformMatrix2fv(l,false,[v[0],v[2],v[1],v[3]]);else if(k==='K')gl.uniformMatrix3fv(l,false,v);else if(k==='H')gl.uniform3fv(l,v);else gl['uniform'+v.length+'fv'](l,v)}
  // gambar besar dikerjakan per pita supaya kartu grafis lemah tidak macet
  const n=Math.ceil(W*H/3e6);if(n<2){gl.drawArrays(gl.TRIANGLES,0,3);return}
  gl.enable(gl.SCISSOR_TEST);for(let j=0;j<n;j++){const y=Math.floor(H*j/n);gl.scissor(0,y,W,Math.floor(H*(j+1)/n)-y);gl.drawArrays(gl.TRIANGLES,0,3);gl.flush()}gl.disable(gl.SCISSOR_TEST);
}
const LRU1=[];const toneOf=E=>{const k=JSON.stringify([E.crv,E.pS,E.pD,E.pL,E.pH,E.ps1,E.ps2,E.ps3]);let o=LRU1.find(q=>q.k===k);if(!o){o={k,d:toneLUT(E)};LRU1.push(o);if(LRU1.length>12)LRU1.shift()}return o.d};
const NOLUT=new Float32Array(1024);
/* s: sumber {bm|half,w,h,turn,lut,sb}; E: edit; geo: {rot,ang,flip}; W,H ukuran hasil; crop: [x,y,w,h] bagian yang terlihat. Mengembalikan kanvas mesin (salin segera). */
function develop(s,E,geo,W,H,crop){
  if(!glInit())return null;const {gl,cv}=G,v=k=>E[k]??D[k],c=k=>v(k)/100;
  W=Math.max(1,Math.round(W));H=Math.max(1,Math.round(H));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const t=((s.turn||0)+(geo.rot||0))%4,uw=t%2?s.h:s.w,uh=t%2?s.w:s.h,lo=Math.max(W,H);
  let A=target('A',W,H,'mip');
  pass('base',A,W,H,{A:srcTex(s),B:lutTex('raw',s.lut||NOLUT).t},{M:geoM(t,geo.ang||0,uw,uh,geo.flip),U:[uw,uh],Z:[s.w,s.h],G:wbGain(E),K:calib(E),ex:v('exp'),raw:s.half?1:0,sb:s.sb||1});
  if(v('nr')||v('cnr')){const N=target('N',W,H,'mip');pass('nr',N,W,H,{A:A.t},{n:c('nr'),cn:c('cnr'),px:Math.max(1,lo/2000)});A=N}
  const loc=['hi','sh','cla','deh'].some(k=>v(k));
  if(loc||v('tex')){gl.bindTexture(gl.TEXTURE_2D,A.t);gl.generateMipmap(gl.TEXTURE_2D)}
  const f=Math.min(1,400/lo),w=Math.max(2,Math.round(W*f)),h=Math.max(2,Math.round(H*f)),a=target('s1',w,h),b=target('s2',w,h);
  if(loc){const r=4.5*Math.max(w,h)/400,z={r:Math.max(.6,r)};
    pass('lum',a,w,h,{A:A.t},{});pass('blur',b,w,h,{A:a.t},{...z,d:[1,0]});pass('blur',a,w,h,{A:b.t},{...z,d:[0,1]});pass('ab',b,w,h,{A:a.t},{});pass('blur',a,w,h,{A:b.t},{...z,d:[1,0]});pass('blur',b,w,h,{A:a.t},{...z,d:[0,1]})}
  let C=b;if(v('tex')){const f2=Math.min(1,1000/lo),x=Math.round(W*f2),y=Math.round(H*f2),r=Math.max(.5,2*Math.max(x,y)/1000);const m=target('t1',x,y),n=target('t2',x,y);C=n;pass('lum',n,x,y,{A:A.t},{});pass('blur',m,x,y,{A:n.t},{r,d:[1,0]});pass('blur',n,x,y,{A:m.t},{r,d:[0,1]})}
  const H8=[];let hs=0;for(let i=0;i<8;i++)for(const k of ['hue','sat','lum']){const q=c(k+i);H8.push(q);if(q)hs=1}
  const gr=z=>[v('g'+z+'h')/360,c('g'+z+'s'),c('g'+z+'l')],gd=['S','M','H','G'].some(z=>v('g'+z+'s')||v('g'+z+'l'))?1:0,cr=crop||[0,0,1,1],cw=cr[2]*W,ch=cr[3]*H,cm=Math.min(cw,ch);
  const o=target('o',W,H,'10');
  const un={H:H8,hsl:hs,grd:gd,gS:gr('S'),gM:gr('M'),gH:gr('H'),gG:gr('G'),crop:cr,asp:[cw/cm,ch/cm],bw:v('bw')};for(const k of ['con','hi','sh','wh','bl','vib','sat','tex','cla','deh','vig','vmid','vfea','vrnd','cT','gBl','gBa'])un[k]=c(k);
  pass('main',o,W,H,{A:A.t,B:loc?b.t:b.t,C:C.t,T:lutTex('tone',toneOf(E)).t},un);
  pass('fin',null,W,H,{A:o.t},{am:c('shp')*2.2+(s.half?.35:0),rd:v('shr')*Math.max(.6,Math.min(1.5,lo/1800)),gra:c('gra'),grs:c('grs'),grr:c('grr'),lo:Math.min(lo,1500)});
  if(gl.isContextLost())throw Error('Memori grafis habis');
  return cv;
}

/* ---------- RAW: samakan tampilan awal dengan JPEG kamera ---------- */
const h2f=(()=>{let T;return ()=>{if(!T){T=new Float32Array(65536);for(let i=0;i<65536;i++){const s=i>>15?-1:1,e=i>>10&31,m=i&1023;T[i]=s*(e?2**(e-25)*(1024+m):m*2**-24)}}return T}})();
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
function matchCam(o,cam){ // o: {w,h,data}; cam: ImageData JPEG kamera atau null
  const T=h2f(),n=o.w*o.h,st=Math.max(1,Math.floor(n/40000)),R=[];
  for(let i=0;i<n;i+=st){const j=i*3;R.push(Math.max(0,T[o.data[j]]*.2126+T[o.data[j+1]]*.7152+T[o.data[j+2]]*.0722))}
  let pts=[[0,0]];
  if(cam){const J=[],d=cam.data;for(let i=0;i<d.length;i+=4)J.push(lin(d[i]/255)*.2126+lin(d[i+1]/255)*.7152+lin(d[i+2]/255)*.0722);
    const a=Float32Array.from(R).sort(),b=Float32Array.from(J).sort(),q=(z,f)=>z[Math.min(z.length-1,Math.floor(f*z.length))];
    for(const f of [.01,.03,.07,.13,.2,.3,.4,.5,.6,.7,.8,.87,.93,.965,.985,.995]){const u=Math.sqrt(q(a,f)),v=q(b,f)**(1/2.2),l=pts[pts.length-1];if(u-l[0]<.012||v<=l[1])continue;pts.push([u,v]);if(v>.985)break}
  }
  if(pts.length<4)pts=[[0,0],[.1,.11],[.3,.45],[.5,.74],[.7,.92],[.85,1]];
  const L=pts[pts.length-1],K=pts[pts.length-2],sl=clamp((L[1]-K[1])/(L[0]-K[0])*.75,.35,1.6),f=spline(pts),lut=new Float32Array(1024);
  for(let i=0;i<1024;i++){const u=i/1023*2,v=u<=L[0]?f(u):L[1]+(u-L[0])*sl;lut[i]=Math.max(0,v)**2.2}
  let sb=1.12;
  if(cam){const g=x=>{const u=clamp(Math.sqrt(Math.max(0,x))*511.5,0,1023);return Math.min(1,lut[u|0]**(1/2.2))};let a=0,b=0,m=0;for(let i=0;i<n;i+=st){const j=i*3,r=g(T[o.data[j]]),e=g(T[o.data[j+1]]),c=g(T[o.data[j+2]]);a+=Math.max(r,e,c)-Math.min(r,e,c);m++}
    const d=cam.data;let k=0;for(let i=0;i<d.length;i+=4){b+=(Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]))/255;k++}sb=clamp((b/k)/Math.max(.004,a/m),.85,1.5)}
  return {lut,sb};
}
function kelvin(info){ // suhu warna as-shot dari pengali kamera
  try{const n=[1/info[3],1/info[4],1/info[5]],m=info.slice(7,16),[a,b,c,d,e,f,g,h,i]=m,A=e*i-f*h,B=f*g-d*i,C=d*h-e*g,det=a*A+b*B+c*C;if(!det)return 0;
    const X=(A*n[0]+(c*h-b*i)*n[1]+(b*f-c*e)*n[2])/det,Y=(B*n[0]+(a*i-c*g)*n[1]+(c*d-a*f)*n[2])/det,Z=(C*n[0]+(b*g-a*h)*n[1]+(a*e-b*d)*n[2])/det,s=X+Y+Z,x=X/s,y=Y/s,q=(x-.332)/(.1858-y),k=449*q**3+3525*q*q+6823.3*q+5520.33;return k>1500&&k<25000?Math.round(k):0}catch(e){return 0}
}

/* ---------- Preset ---------- */
const COL=['Red','Orange','Yellow','Green','Aqua','Blue','Purple','Magenta'];
const XM={Exposure2012:'exp',Contrast2012:'con',Highlights2012:'hi',Shadows2012:'sh',Whites2012:'wh',Blacks2012:'bl',Texture:'tex',Clarity2012:'cla',Dehaze:'deh',Vibrance:'vib',Saturation:'sat',IncrementalTemperature:'temp',IncrementalTint:'tint',
 ParametricShadows:'pS',ParametricDarks:'pD',ParametricLights:'pL',ParametricHighlights:'pH',ParametricShadowSplit:'ps1',ParametricMidtoneSplit:'ps2',ParametricHighlightSplit:'ps3',
 Sharpness:'shp',SharpenRadius:'shr',LuminanceSmoothing:'nr',ColorNoiseReduction:'cnr',
 SplitToningShadowHue:'gSh',SplitToningShadowSaturation:'gSs',SplitToningHighlightHue:'gHh',SplitToningHighlightSaturation:'gHs',SplitToningBalance:'gBa',ColorGradeMidtoneHue:'gMh',ColorGradeMidtoneSat:'gMs',ColorGradeShadowLum:'gSl',ColorGradeMidtoneLum:'gMl',ColorGradeHighlightLum:'gHl',ColorGradeBlending:'gBl',ColorGradeGlobalHue:'gGh',ColorGradeGlobalSat:'gGs',ColorGradeGlobalLum:'gGl',
 ShadowTint:'cT',RedHue:'cRh',RedSaturation:'cRs',GreenHue:'cGh',GreenSaturation:'cGs',BlueHue:'cBh',BlueSaturation:'cBs',
 PostCropVignetteAmount:'vig',PostCropVignetteMidpoint:'vmid',PostCropVignetteFeather:'vfea',PostCropVignetteRoundness:'vrnd',GrainAmount:'gra',GrainSize:'grs',GrainFrequency:'grr'};
COL.forEach((c,i)=>{XM['HueAdjustment'+c]='hue'+i;XM['SaturationAdjustment'+c]='sat'+i;XM['LuminanceAdjustment'+c]='lum'+i});
const OLD={Exposure:['exp',1],Contrast:['con',1],FillLight:['sh',1],HighlightRecovery:['hi',-1],Clarity:['cla',1]};
const unesc=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCodePoint(n)).replace(/&amp;/g,'&');
function fromFields(F,C){
  const e={},num=v=>{const n=parseFloat(v);return isFinite(n)?n:null},on=v=>/^true$/i.test(String(v));
  for(const k in XM)if(k in F){const v=num(F[k]),q=XM[k];if(v!=null)e[q]=clamp(v,SL[q][1],SL[q][2])}
  if(!('Exposure2012' in F)&&!('Contrast2012' in F))for(const k in OLD)if(k in F){const v=num(F[k]),[q,s]=OLD[k];if(v!=null&&!(q in e))e[q]=clamp(v*s,SL[q][1],SL[q][2])}
  if(on(F.ConvertToGrayscale)||/monochrome/i.test(F.CameraProfile||'')||/^B&W|monochrome/i.test(F.LookName||'')){e.bw=1;COL.forEach((c,i)=>{const v=num(F['GrayMixer'+c]);if(v!=null)e['lum'+i]=clamp(v,-100,100);delete e['sat'+i];delete e['hue'+i]})}
  const K=num(F.Temperature);if(K&&/custom/i.test(F.WhiteBalance||'')&&!('IncrementalTemperature' in F))e.K=clamp(K,2000,50000);
  const crv={};for(const [n,k] of [['','m'],['Red','r'],['Green','g'],['Blue','b']]){const c=C['ToneCurvePV2012'+n]||(!n&&C.ToneCurve);if(c&&c.length>1&&!flat(c))crv[k]=c.map(p=>[clamp(p[0],0,255),clamp(p[1],0,255)])}
  if(Object.keys(crv).length)e.crv=crv;
  for(const k in e)if(k!=='crv'&&k!=='K'&&e[k]===D[k])delete e[k];
  // bawaan Lightroom bukan bagian dari gaya
  return e;
}
function parseXMP(t){
  const warn=[];if(/MaskGroupBasedCorrections|GradientBasedCorrections|PaintBasedCorrections/.test(t.replace(/<crs:(\w+)\/>/g,'')))warn.push('masker');
  const lk=/<crs:Look>[\s\S]*?crs:Name="([^"]*)"/.exec(t)||/<crs:Look[\s\S]*?<crs:Name>([^<]*)/.exec(t);
  if(lk&&!/^Adobe (Color|Standard|Vivid|Landscape|Portrait|Neutral)$/.test(lk[1]))warn.push('profil');
  let s=t;for(const b of ['Look','MaskGroupBasedCorrections','GradientBasedCorrections','PaintBasedCorrections','CircularGradientBasedCorrections','RetouchAreas','RetouchInfo'])s=s.replace(new RegExp('<crs:'+b+'>[\\s\\S]*?</crs:'+b+'>','g'),'');
  const F={},C={};let m;const a=/crs:(\w+)\s*=\s*"([^"]*)"/g,b=/<crs:(\w+)>([^<]*)<\/crs:/g;while((m=a.exec(s)))F[m[1]]=m[2];while((m=b.exec(s)))if(!(m[1] in F))F[m[1]]=m[2];
  const c=/<crs:(ToneCurve\w*)>\s*<rdf:Seq>([\s\S]*?)<\/rdf:Seq>/g;while((m=c.exec(s)))C[m[1]]=[...m[2].matchAll(/<rdf:li>\s*([\d.]+)\s*,\s*([\d.]+)/g)].map(q=>[+q[1],+q[2]]);
  if(lk)F.LookName=unesc(lk[1]);
  const nm=/<crs:Name>\s*<rdf:Alt>\s*<rdf:li[^>]*>([^<]+)/.exec(t),gp=/<crs:Group>\s*<rdf:Alt>\s*<rdf:li[^>]*>([^<]+)/.exec(t);
  return {name:nm?unesc(nm[1]).trim():'',grp:gp?unesc(gp[1]).trim():'',e:fromFields(F,C),warn};
}
function parseLua(t){
  const F={},C={};let m;const a=/(\w+)\s*=\s*("([^"]*)"|-?[\d.]+|true|false)/g;while((m=a.exec(t)))if(!(m[1] in F))F[m[1]]=m[3]??m[2];
  const c=/(ToneCurve\w*)\s*=\s*\{([^{}]*)\}/g;while((m=c.exec(t))){const v=m[2].split(',').map(parseFloat).filter(isFinite),p=[];for(let i=0;i+1<v.length;i+=2)p.push([v[i],v[i+1]]);if(p.length)C[m[1]]=p}
  return {name:(F.title||'').replace(/^.*=/,''),grp:'',e:fromFields(F,C),warn:/MaskGroupBased|PaintBased|GradientBased/.test(t)?['masker']:[]};
}
// XMP bisa tertanam di DNG (preset Lightroom ponsel)
function xmpIn(b){const s=new TextDecoder('latin1').decode(b),i=s.indexOf('<x:xmpmeta'),j=i<0?-1:s.indexOf('</x:xmpmeta>',i);if(j<0)return null;return new TextDecoder().decode(b.subarray(i,j+12))}
const BUILT=[
 ['GOR terang',{exp:.35,con:8,hi:-25,sh:35,bl:-8,temp:-8,tint:5,vib:16,cla:8,nr:14}],
 ['Aksi tajam',{con:16,hi:-15,bl:-12,tex:22,cla:24,shp:45,vib:14,vig:-14}],
 ['Cerah bersih',{exp:.3,hi:-30,sh:26,wh:16,vib:14,sat:-4}],
 ['Hangat sore',{temp:20,tint:4,hi:-22,sh:14,vib:10,gHh:42,gHs:20,gSh:28,gSs:8}],
 ['Sinematik teal',{con:12,hi:-25,sh:10,sat:-8,vib:12,gSh:195,gSs:26,gHh:34,gHs:20,cBh:-28,vig:-12}],
 ['Film pudar',{sat:-14,hi:-15,gra:24,gHh:48,gHs:10,gSh:215,gSs:8,crv:{m:[[0,26],[62,72],[188,198],[255,240]]}}],
 ['Malam kontras',{con:14,hi:-40,sh:22,cla:24,deh:16,temp:-10,vib:18}],
 ['Kulit lembut',{hi:-18,sh:12,tex:-14,cla:-6,sat1:-8,lum1:14,lum0:6,hue0:6,vib:8}],
 ['Warna berani',{con:20,vib:32,sat:6,bl:-10,wh:10,cla:12,lum5:-12,sat5:12}],
 ['Hitam putih tegas',{bw:1,con:28,cla:18,bl:-10,lum0:-8,lum1:14,lum5:-26,gra:12}],
 ['Hitam putih lembut',{bw:1,sh:20,hi:-10,lum1:10,crv:{m:[[0,20],[128,132],[255,245]]}}]
].map(([name,e],i)=>({id:'b'+i,name,e,grp:'Bawaan'}));
