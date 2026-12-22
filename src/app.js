/* ---------- Dasar ---------- */
const $=i=>document.getElementById(i);
const R=[['asli','Asli',0,''],['3:4','3:4',3/4,'Feed'],['4:5','4:5',4/5,'Feed'],['1:1','1:1',1,'Kotak'],['9:16','9:16',9/16,'Story'],['1.91:1','1.91:1',1080/566,'Lebar'],['2:3','2:3',2/3,'4R'],['3:2','3:2',3/2,''],['4:3','4:3',4/3,''],['16:9','16:9',16/9,'']];
const ratio=k=>R.find(r=>r[0]===k)[2];
const RAWX=/\.(cr2|cr3|crw|nef|nrw|arw|sr2|srf|dng|raf|orf|rw2|pef|srw|raw|3fr|iiq|erf|mrw|rwl|gpr|kdc|dcr)$/i,IMGX=/\.(jpe?g|png|webp|avif|heic|heif|bmp|gif)$/i;
const S={k:'3:4',fit:'cover',bg:'blur',raw:'full',guide:false,more:[],res:'1080',resA:'0',fmt:'jpeg',q:92,suf:'_overlay',dest:'zip',pick:{},jenis:'',wbp:false,step:'preset',scope:'one',flt:'all'};
try{const o=JSON.parse(localStorage.getItem('tempel-overlay')||'{}');for(const k in S)if(k in o&&typeof o[k]===typeof S[k])S[k]=o[k];if(!R.some(r=>r[0]===S.k))S.k='3:4';if(!/^(full|cam)$/.test(S.raw))S.raw='full';S.step='preset';S.scope='one';S.flt='all'}catch(e){}
const keep=()=>{try{localStorage.setItem('tempel-overlay',JSON.stringify(S))}catch(e){}};
let ovs=[],photos=[],presets=[],sel=-1,busy=false,stop=false,cur=null,uid=1;
const X='<svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',STAR='<svg class="i" viewBox="0 0 24 24"><path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8z"/></svg>';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const say=(t,bad)=>{$('msg').textContent=t;$('msg').className='small'+(bad?' bad':'')};
const tick=()=>new Promise(r=>setTimeout(r));
const inClaude=!!window.claude,phone=matchMedia('(pointer:coarse)').matches;
const dlP=inClaude?Promise.resolve().then(()=>claude.use('downloads')).catch(()=>null):null;
const editing=()=>S.step==='preset'||S.step==='edit';
const PREV=phone?1300:1800,MAXPX=26e6;

/* ---------- Simpanan di browser ini: overlay, preset, dan edit per foto ---------- */
const idb=new Promise(r=>{try{const q=indexedDB.open('tempel-overlay',2);q.onupgradeneeded=()=>{const d=q.result;for(const s of ['ov','pre','ed'])if(!d.objectStoreNames.contains(s))d.createObjectStore(s,{keyPath:'id'})};q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();r(q.result)};q.onerror=q.onblocked=()=>r(null)}catch(e){r(null)}});
const put=async(s,o)=>{const d=await idb;try{d&&d.transaction(s,'readwrite').objectStore(s).put(o)}catch(e){}};
const del=async(s,id)=>{const d=await idb;try{d&&d.transaction(s,'readwrite').objectStore(s).delete(id)}catch(e){}};
const getAll=async s=>{const d=await idb;if(!d)return [];return new Promise(r=>{try{const q=d.transaction(s).objectStore(s).getAll();q.onsuccess=()=>r(q.result);q.onerror=()=>r([])}catch(e){r([])}})};

/* ---------- Overlay ---------- */
const ovSave=o=>{if(!o.demo)put('ov',{id:o.id,name:o.name,blob:o.blob,set:o.set})};
const loadImg=u=>new Promise((r,j)=>{const i=new Image;i.onload=()=>r(i);i.onerror=j;i.src=u});
// 'turnamen-1x1.png' dan 'turnamen-1080x1920.png' sama-sama berjenis 'Turnamen'
function jenisOf(name,a){
  const t=name.replace(/\.[^.]+$/,'').replace(/(\d+(?:\.\d+)?)\s*[x×:_\-. ]\s*(\d+(?:\.\d+)?)/g,(m,x,y)=>Math.abs(Math.log(x/y/a))<.05?' ':m).replace(/[_\-.\s]+/g,' ').trim().slice(0,30);
  return t?t[0].toUpperCase()+t.slice(1):'Overlay';
}
const uniqNm=(nm,k,self)=>{let n=nm,i=1;while(ovs.some(o=>o!==self&&o.set.k===k&&o.set.nm.toLowerCase()===n.toLowerCase()))n=nm+' '+(++i);return n};
async function makeOv(id,name,blob,set,demo,want){
  const url=URL.createObjectURL(blob),img=await loadImg(url);
  const w=img.naturalWidth||1080,h=img.naturalHeight||1080,a=w/h,big=Math.max(w,h)>=700;
  const near=R.slice(1).map(r=>[r[0],Math.abs(Math.log(a/r[2]))]).sort((x,y)=>x[1]-y[1])[0],std=near[1]<.03;
  const mine=big&&!std&&want&&want!=='asli'&&Math.abs(Math.log(a/ratio(want)))<.12; // hampir sama dengan rasio yang sedang dibuka
  set=set||{mode:big&&(std||mine)?'frame':'logo',fit:'stretch',x:1,y:1,size:25,mar:3,op:100};
  if(!set.k)set.k=set.mode==='frame'?(mine?want:near[0]):'*';
  if(!set.nm)set.nm=uniqNm(jenisOf(name,a),set.k);
  return {id,name,blob,url,img,w,h,a,demo,set};
}
async function addOvs(files){
  let bad=0;const fresh=[],had=ovs.some(o=>o.set.k===S.k);
  for(const f of files){try{const o=await makeOv(Date.now()+'-'+uid++,f.name,f,null,false,S.k);ovs.push(o);ovSave(o);fresh.push(o)}catch(e){bad++}}
  if(fresh.length){
    const here=fresh.filter(o=>o.set.k===S.k||o.set.k==='*');
    if(!here.length&&!had)S.k=fresh[0].set.k; // rasio ini masih kosong: buka rasio overlay yang baru masuk
    const o=fresh.filter(o=>o.set.k===S.k).pop()||here.pop();if(o){S.jenis=o.set.nm;if(S.k!=='asli')delete S.pick[S.k]}
    const n={};for(const o of fresh)n[o.set.k]=(n[o.set.k]||0)+1;say(Object.entries(n).map(([k,c])=>`${c} overlay masuk ke ${k==='*'?'Logo semua ukuran':k}`).join(', ')+'.'+(bad?` ${bad} file tidak bisa dibaca.`:''));
  }else if(bad)say(bad+' file overlay tidak bisa dibaca. Gunakan PNG transparan.',true);
  refresh();
}
const choose=(k,o)=>{S.pick[k]=o.id;S.jenis=o.set.nm};
const urut=o=>R.findIndex(r=>r[0]===o.set.k);
const pilihan=k=>ovs.filter(o=>k==='asli'?o.set.k!=='*':o.set.k===k).sort((x,y)=>urut(x)-urut(y)||x.set.nm.localeCompare(y.set.nm,'id',{numeric:true})),logos=()=>ovs.filter(o=>o.set.k==='*');
// overlay untuk ukuran k: pilihan Anda, atau jenis yang sama dengan pilihan terakhir, atau yang pertama
function ovFor(k,a){
  const p=S.pick[k];if(p==='none')return null;
  const m=p&&ovs.find(o=>o.id===p);if(m&&(k==='asli'||m.set.k===k||m.set.k==='*'))return m;
  const l=k==='asli'?pilihan(k).filter(o=>Math.abs(Math.log(o.a/a))<.04):pilihan(k),same=q=>q.find(o=>o.set.nm===S.jenis);
  return same(l)||l[0]||same(logos())||logos()[0]||null;
}

/* ---------- Edit per foto: p.ps = preset {id,name,e,amt}, p.e = koreksi manual di atasnya ---------- */
function scaled(ps,p){
  if(!ps)return {};const a=ps.amt/100,o={};
  for(const k in ps.e){const v=ps.e[k];
    if(k==='crv'){o.crv={};for(const c in v)o.crv[c]=v[c].map(([x,y])=>[x,clamp(x+(y-x)*a,0,255)])}
    else if(k==='K'){if(p&&p.K&&(S.wbp||/^lr/.test(ps.id||'')))o.temp=clamp(1e8*(1/p.K-1/v)/1.69/1e2*a,-100,100)}
    else if(NOSCALE.test(k))o[k]=a?v:D[k];
    else if(k in D)o[k]=clamp(D[k]+(v-D[k])*a,SL[k][1],SL[k][2])}
  return o;
}
const eff=p=>({...scaled(p.ps,p),...p.e});
const plain=E=>{for(const k in E)if(k==='crv'){for(const c in E.crv)if(!flat(E.crv[c]))return false}else if(E[k]!==D[k]&&!/^(ps\d|vmid|vfea|vrnd|grs|grr|shr|gBl|gBa|g[SMHG]h)$/.test(k))return false;return true};
const edited=p=>!plain(eff(p));
const snap=p=>JSON.stringify({e:p.e,ps:p.ps||null,ang:p.ang,rot:p.rot,flip:p.flip});
let past=[],future=[],pend=null;
const mark=list=>list.map(p=>[p,snap(p)]);
function commit(before){const b=before.filter(([p,s])=>snap(p)!==s);if(b.length){past.push(b);if(past.length>60)past.shift();future=[]}for(const [p] of b){saveEd(p);dirty(p)}toolsUI();presUI()}
function travel(from,to){const b=from.pop();if(!b)return;to.push(b.map(([p])=>[p,snap(p)]));for(const [p,s] of b){Object.assign(p,JSON.parse(s));saveEd(p);dirty(p)}const live=b.map(q=>q[0]).filter(p=>photos.includes(p));if(live.length===1&&photos[sel]!==live[0])go(photos.indexOf(live[0]));syncEdit();presUI();paint();toolsUI()}
const edKey=f=>f.name+'|'+f.size+'|'+f.lastModified;
const saveEd=p=>{if(p.demo)return;const id=edKey(p.file);if(!p.ps&&!Object.keys(p.e).length&&!p.ang&&!p.rot&&!p.flip&&!p.fl)del('ed',id);else put('ed',{id,s:snap(p),fl:!!p.fl,t:Date.now()})};

/* ---------- Membaca foto ---------- */
// cari orientasi (tag 0x112) di struktur TIFF mulai offset t
function tiffOri(b,t){
  if(t+8>b.length)return 0;const le=b[t]===0x49,v=new DataView(b.buffer,b.byteOffset,b.length);
  if(!(le&&b[t+1]===0x49)&&!(b[t]===0x4d&&b[t+1]===0x4d))return 0;
  const p=t+v.getUint32(t+4,le);if(p+2>b.length)return 0;const n=v.getUint16(p,le);
  for(let i=0;i<n&&p+14+i*12<=b.length;i++)if(v.getUint16(p+2+i*12,le)===0x112)return v.getUint16(p+10+i*12,le);
  return 0;
}
// semua JPEG (8-bit biasa) yang tertanam di file RAW
function jpegs(b){
  const out=[];let i=0;
  while((i=b.indexOf(0xff,i))>=0&&i<b.length-4){
    if(b[i+1]!==0xd8||b[i+2]!==0xff){i++;continue}
    let p=i+2,w=0,h=0,ori=0,ok=false;
    while(p<b.length-9&&b[p]===0xff){
      const m=b[p+1],l=b[p+2]<<8|b[p+3];if(m===0xff){p++;continue}if(l<2)break;
      if(m===0xe1&&b[p+4]===0x45&&b[p+5]===0x78)ori=tiffOri(b,p+10);
      if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc){if(m>0xc2||b[p+4]!==8)break;h=b[p+5]<<8|b[p+6];w=b[p+7]<<8|b[p+8]}
      if(m===0xda){ok=w>0&&h>0;break}
      p+=2+l;
    }
    if(ok){let e=p+2;while((e=b.indexOf(0xff,e))>=0&&e<b.length-1){const m=b[e+1];if(m===0xd9){e+=2;break}if(m===0||m===0xff||(m>=0xd0&&m<=0xd7)){e+=m===0xff?1:2;continue}if(m===0xd8)break;e+=2}
      if(e<0||e>b.length)e=b.length;
      out.push({s:i,e,w,h,ori});i=e}
    else i+=2;
  }
  return out.sort((a,c)=>c.w*c.h-a.w*a.h);
}
function rawOri(b){
  const o=tiffOri(b,0);if(o)return o;
  for(let i=0;i<Math.min(b.length,65536)-12;i++)if(b[i]===0x43&&b[i+1]===0x4d&&b[i+2]===0x54&&b[i+3]===0x31)return tiffOri(b,i+4); // CR3: CMT1
  return 0;
}
const ORI={3:2,6:1,8:3};
/* pekerja LibRaw */
let lrDead='',lrUrl='';const pool=[],LRN=phone?1:clamp(Math.floor((navigator.hardwareConcurrency||2)/3),1,3);
const WTAIL=`;let M=null;self.onmessage=async({data:{id,buf,half,max}})=>{try{if(!M)M=await LR();const p=M._lr_alloc(buf.byteLength);if(!p)throw Error('Memori tidak cukup');M.HEAPU8.set(new Uint8Array(buf),p);
const ck=e=>{if(e)throw Error(M.UTF8ToString(M._lr_err(e)))};let r;try{ck(M._lr_open(p,buf.byteLength));const o=M._lr_info()>>3,info=Array.from(M.HEAPF64.subarray(o,o+16));r={info};
if(half>=0){const h=half===2?(Math.max(info[0],info[1])/2>=max*.96?1:0):half;ck(M._lr_process(h,max));const w=M._lr_w(),hh=M._lr_h(),d=M._lr_data()>>1;r.w=w;r.h=hh;r.data=M.HEAPU16.slice(d,d+w*hh*3)}}finally{M._lr_close();M._free(p)}
self.postMessage({id,out:r},r.data?[r.data.buffer]:[])}catch(e){M=null;self.postMessage({id,error:String(e&&e.message||e)})}};`;
function libraw(buf,half,max){
  return new Promise((res,rej)=>{
    if(lrDead)return rej(Error(lrDead));
    let w=pool.find(q=>!q.n)||(pool.length<LRN?null:pool.slice().sort((a,b)=>a.n-b.n)[0]);
    if(!w){
      if(!lrUrl)lrUrl=URL.createObjectURL(new Blob([$('lr').textContent+WTAIL],{type:'text/javascript'}));
      w={n:0,job:new Map,id:0};try{w.w=new Worker(lrUrl)}catch(e){lrDead='Mesin RAW tidak bisa dijalankan di tampilan ini';return rej(Error(lrDead))}
      w.w.onmessage=({data:d})=>{const j=w.job.get(d.id);if(!j)return;w.job.delete(d.id);w.n--;clearTimeout(j.t);if(d.error){if(/WebAssembly|wasm|unsafe-eval|CompileError/i.test(d.error))lrDead='Mesin RAW tidak bisa dijalankan di tampilan ini';j.rej(Error(d.error))}else j.res(d.out)};
      w.kill=m=>{w.w.terminate();pool.splice(pool.indexOf(w),1);for(const j of w.job.values()){clearTimeout(j.t);j.rej(Error(m))}w.job.clear()};
      w.w.onerror=e=>{e.preventDefault&&e.preventDefault();if(!w.ok)lrDead='Mesin RAW tidak bisa dijalankan di tampilan ini';w.kill(lrDead||'Mesin RAW berhenti')};
      pool.push(w);
    }
    const id=w.id++;w.n++;w.job.set(id,{res:o=>{w.ok=1;res(o)},rej,t:setTimeout(()=>w.kill('Terlalu lama'),180000)});w.w.postMessage({id,buf,half,max},[buf]);
  });
}
async function shrink(bm,long){
  const s=long/Math.max(bm.width,bm.height);if(!(s<.98))return bm;
  const w=Math.max(1,Math.round(bm.width*s)),h=Math.max(1,Math.round(bm.height*s));
  try{const q=await createImageBitmap(bm,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'});if(q.width===w){bm.close();return q}q.close()}catch(e){}
  const c=el('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bm,0,0,w,h);bm.close();return createImageBitmap(c);
}
const scan=(p,b)=>{if(!p.js){p.js=jpegs(b).filter(j=>j.w>=120);p.ro=rawOri(b)}};
async function camera(p,b,long,small){ // JPEG buatan kamera di dalam RAW
  let js=p.js;if(small){const ok=js.filter(j=>j.w>=600);js=ok.length?ok.slice().reverse():js}
  for(const j of js){try{
    const bm=await createImageBitmap(new Blob([b.subarray(j.s,j.e)],{type:'image/jpeg'}),{imageOrientation:'from-image'});
    const already=bm.height>bm.width&&p.ro>4,turn=j.ori||already?0:ORI[p.ro]||0,L=js===p.js?j:p.js[0],fw=turn%2?bm.height:bm.width,fh=turn%2?bm.width:bm.height;
    if(!p.sens){const f=Math.max(L.w,L.h)/Math.max(fw,fh);p.fw=Math.round(fw*f);p.fh=Math.round(fh*f)}
    const s=await shrink(bm,long);return {bm:s,w:s.width,h:s.height,turn};
  }catch(e){}}
  return null;
}
const pix=(s,long)=>{const f=Math.min(1,long/Math.max(s.w,s.h)),c=el('canvas');c.width=Math.max(1,s.w*f|0);c.height=Math.max(1,s.h*f|0);const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(s.bm,0,0,c.width,c.height);return q.getImageData(0,0,c.width,c.height)};
const setSens=(p,i)=>{p.sens=1;const t=i[2]&4;p.fw=t?i[1]:i[0];p.fh=t?i[0]:i[1];p.K=kelvin(i)};
/* mode: 'cam' JPEG kamera, 'full' data RAW */
async function readSrc(p,long,mode){
  if(!p.raw){const bm=await createImageBitmap(p.file,{imageOrientation:'from-image'});p.fw=bm.width;p.fh=bm.height;const s=await shrink(bm,long);return {bm:s,w:s.width,h:s.height,turn:0,how:''}}
  const buf=await p.file.arrayBuffer(),b=new Uint8Array(buf);scan(p,b);
  if(mode==='full'&&!p.fell){
    try{
      const small=p.lut?null:await camera(p,b,420,true),cd=small&&pix(small,360),ct=small?small.turn:0;if(small)small.bm.close();
      const o=await libraw(buf,2,Math.min(long,99999));setSens(p,o.info);
      if(!p.lut)Object.assign(p,matchCam(o,cd,ct));
      const mu=o.info.slice(3,6),wp=mu[1]>0?mu[1]/Math.max(...mu):1; // batas jenuh kanal hijau
      return {half:o.data,w:o.w,h:o.h,turn:0,lut:p.lut,cm:p.cm,tn:p.tn,wp,ns:noiseOf(o,p.lut),how:'data RAW'};
    }catch(e){p.fell=lrDead||e.message;const c=await camera(p,new Uint8Array(await p.file.arrayBuffer()),long);if(c)return {...c,how:'JPEG kamera'};throw e}
  }
  const c=await camera(p,b,long);if(c)return {...c,how:'JPEG kamera'};
  if(mode!=='full'&&!p.fell)return readSrc(p,long,'full');
  throw Error('Tidak ada gambar yang bisa dibaca');
}
const freeSrc=s=>{if(!s)return;freeTex(s);if(s.bm)s.bm.close();s.bm=s.half=null};
// simpan beberapa pratinjau terakhir supaya pindah foto cepat
const cache=new Map,CMAX=phone?3:8;
function remember(key,s){cache.set(key,s);for(const [k,v] of cache){if(cache.size<=CMAX)break;if(cur&&cur.s===v)continue;cache.delete(k);freeSrc(v)}}
function forget(id){for(const [k,v] of [...cache])if(id==null||k.startsWith(id+'/')){cache.delete(k);if(!cur||cur.s!==v)freeSrc(v)}}

/* ---------- Komposisi ---------- */
const resFor=k=>k==='asli'?S.resA:S.res;
const place=(p,k)=>p.ed[k]||(p.ed[k]={z:1,x:0,y:0});
const dims=p=>p.rot%2?[p.fh,p.fw]:[p.fw,p.fh];
function outSize(p,k){
  const [sw,sh]=dims(p),a=ratio(k)||sw/sh;let w=+resFor(k);
  if(!w)w=S.fit==='contain'&&k!=='asli'?Math.max(sw,sh*a):Math.min(sw,sh*a)/place(p,k).z;
  if(k==='asli')w=Math.min(w,sw);
  w=Math.min(w,Math.sqrt((p.raw||edited(p)?MAXPX:48e6)*a),12000,12000*a);return [Math.max(1,Math.round(w)),Math.max(1,Math.round(w/a))];
}
function photoBox(p,k,W,H){
  const [sw,sh]=dims(p),e=place(p,k),s=(S.fit==='contain'?Math.min:Math.max)(W/sw,H/sh)*e.z,w=sw*s,h=sh*s;
  return [(W-w)/2+e.x*Math.abs(W-w)/2,(H-h)/2+e.y*Math.abs(H-h)/2,w,h];
}
const cropOf=(b,W,H)=>{const x=Math.max(0,-b[0]/b[2]),y=Math.max(0,-b[1]/b[3]);return [x,y,Math.min(1-x,W/b[2]),Math.min(1-y,H/b[3])]};
function ovBox(o,W,H){
  const t=o.set;
  if(t.mode==='frame'){if(t.fit==='stretch')return [0,0,W,H];const s=(t.fit==='cover'?Math.max:Math.min)(W/o.w,H/o.h);return [(W-o.w*s)/2,(H-o.h*s)/2,o.w*s,o.h*s]}
  const m=Math.min(W,H)*t.mar/100;let w=W*t.size/100,h=w/o.a;const f=Math.min(1,(W-2*m)/w,(H-2*m)/h);w*=f;h*=f;
  return [m+t.x*(W-2*m-w),m+t.y*(H-2*m-h),w,h];
}
// gambar foto tanpa mesin edit (tidak ada edit, atau WebGL tidak tersedia)
function drawPlain(c,s,p,x,y,w,h){
  const t=((s.turn||0)+p.rot)%4,a=(p.ang||0)*Math.PI/180,f=Math.cos(a)+Math.abs(Math.sin(a))*Math.max(w/h,h/w);
  c.save();c.beginPath();c.rect(x,y,w,h);if(a)c.clip();c.translate(x+w/2,y+h/2);if(p.flip)c.scale(-1,1);c.rotate(a+t*Math.PI/2);c.scale(f,f);
  if(t%2)c.drawImage(s.bm,-h/2,-w/2,h,w);else c.drawImage(s.bm,-w/2,-h/2,w,h);c.restore();
}
function compose(c,p,k,W,H,draw,ov=ovFor(k,W/H)){ // draw(ctx,x,y,w,h) menggambar foto
  c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
  c.fillStyle=S.bg==='blur'?'#fff':S.bg;c.fillRect(0,0,W,H);
  const b=photoBox(p,k,W,H);
  if(S.fit==='contain'&&S.bg==='blur'){
    let t=el('canvas'),q=t.getContext('2d');t.width=32;t.height=Math.max(8,Math.round(32*H/W));
    const [sw,sh]=dims(p),s=Math.max(t.width/sw,t.height/sh)*1.1;q.imageSmoothingQuality='high';draw(q,(t.width-sw*s)/2,(t.height-sh*s)/2,sw*s,sh*s);
    for(let i=0;i<3;i++){const n=el('canvas');n.width=t.width*2;n.height=t.height*2;const m=n.getContext('2d');m.imageSmoothingQuality='high';m.drawImage(t,0,0,n.width,n.height);t=n}
    c.drawImage(t,0,0,W,H);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(0,0,W,H);
  }
  draw(c,...b);
  const o=ov;if(o){c.globalAlpha=o.set.op/100;c.drawImage(o.img,...ovBox(o,W,H));c.globalAlpha=1}
}

/* ---------- Pratinjau ---------- */
let tok=0,V={z:1,x:0,y:0},before=false,picking=false;
const srcKey=(p,m)=>p.id+'/'+(p.raw?m:'j');
async function show(){
  const p=photos[sel],t=++tok;picking=false;$('view').classList.remove('pick');$('wb').setAttribute('aria-pressed',false);V={z:1,x:0,y:0};
  $('empty').hidden=!!p;$('actE').hidden=!p||!editing();$('actO').hidden=!p||editing();
  if(!p){cur=null;forget();$('cv').hidden=true;$('wait').hidden=true;$('pname').textContent='Belum ada foto';$('pinfo').textContent='Buka satu folder, atau pilih beberapa foto';syncEdit();panel();return}
  $('pname').textContent=p.file.name;$('star').setAttribute('aria-pressed',!!p.fl);
  const want=p.raw&&S.raw==='full'&&!p.fell?'full':'cam';
  const put1=s=>{cur={p,s};$('cv').hidden=false;syncEdit();panel();paint()};
  const wait=m=>{$('wait').textContent=m;$('wait').hidden=!m};
  const load=async m=>{const k=srcKey(p,m);let s=cache.get(k);if(s){cache.delete(k);cache.set(k,s);return s}s=await readSrc(p,PREV,m);if(!photos.includes(p)){freeSrc(s);return null}remember(k,s);return s};
  try{
    if(want==='full'&&!cache.has(srcKey(p,'full'))){wait('Membaca data RAW…');
      try{const s=await load('cam');if(t!==tok)return;if(s)put1(s)}catch(e){}
      const s=await load('full');if(t!==tok)return;if(s)put1(s);
    }else{if(!cache.has(srcKey(p,want)))wait('Membuka foto…');const s=await load(want);if(t!==tok)return;if(s)put1(s)}
    wait('');
    // siapkan foto berikutnya diam-diam
    const v=vis(),nx=photos[v[(v.indexOf(sel)+1)%v.length]];if(nx&&nx!==p&&!busy&&!phone&&!cache.has(srcKey(nx,want)))setTimeout(async()=>{if(t!==tok||busy)return;const m=nx.raw&&S.raw==='full'&&!nx.fell?'full':'cam',k=srcKey(nx,m);if(!cache.has(k))try{const s=await readSrc(nx,PREV,m);if(photos.includes(nx)&&!cache.has(k))remember(k,s);else freeSrc(s)}catch(e){}},500);
  }catch(e){if(t!==tok)return;wait('');p.st='no';cur=null;$('cv').hidden=true;$('pinfo').textContent='File ini tidak bisa dibaca. Coba ekspor sebagai JPEG.';reTh(p)}
}
let raf=0;const paint=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;try{paintNow()}catch(e){say('Pratinjau gagal: '+e.message,true)}})};
const devC=el('canvas');
function developed(p,s,W,H,crop,E){ // hasil edit di kanvas 2D, disimpan sampai ada yang berubah
  const key=[p.id,s.w,s.h,!!s.half,W|0,H|0,p.ang,p.rot,p.flip,crop?crop.map(v=>v.toFixed(4)):'',JSON.stringify(E)].join();
  if(devC._k===key)return devC;
  const c=develop(s,E,p,W,H,crop);if(!c)return null;
  devC.width=c.width;devC.height=c.height;devC.getContext('2d').drawImage(c,0,0);devC._k=key;return devC;
}
function paintNow(){
  if(!cur||cur.p!==photos[sel]||!cur.p.fw)return;const {p,s}=cur,v=$('view'),cv=$('cv'),ed=editing(),E=before?{}:eff(p);
  const [fw,fh]=dims(p),[ow,oh]=ed?[fw,fh]:outSize(p,S.k),a=ow/oh,mw=v.clientWidth-(phone?0:16),mh=v.clientHeight-(phone?0:16);
  const w=Math.min(mw,mh*a),h=w/a,d=Math.min(2,devicePixelRatio||1),W=Math.round(w*d),H=Math.round(h*d);
  cv.style.width=w+'px';cv.style.height=h+'px';if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
  const c=cv.getContext('2d'),t=((s.turn||0)+p.rot)%2,sw=t?s.h:s.w,sh=t?s.w:s.h;
  const draw=crop=>{if(plain(E)&&!s.half)return (x,...r)=>drawPlain(x,s,p,...r);const o=developed(p,s,sw,sh,E.vig?crop:null,E);return o?(x,...r)=>x.drawImage(o,...r):(x,...r)=>s.bm&&drawPlain(x,s,p,...r)};
  if(ed){
    const g=draw(null);V.x=clamp(V.x,1-V.z,0);V.y=clamp(V.y,1-V.z,0);c.imageSmoothingQuality='high';c.fillStyle='#000';c.fillRect(0,0,W,H);g(c,V.x*W,V.y*H,W*V.z,H*V.z);
    if(!before)histo(g,sw/sh);
  }else{
    compose(c,p,S.k,W,H,draw(cropOf(photoBox(p,S.k,ow,oh),ow,oh)));
    if(S.guide&&S.k!=='3:4'){const gw=Math.min(W,H*.75),gh=gw/.75;c.lineWidth=2*d;c.setLineDash([8*d,6*d]);for(const [col,of] of [['#0f1a30',0],['#c8f53c',7*d]]){c.strokeStyle=col;c.lineDashOffset=of;c.strokeRect((W-gw)/2+d,(H-gh)/2+d,gw-2*d,gh-2*d)}c.setLineDash([])}
    const o=ovFor(S.k,a),off=o&&o.set.mode==='frame'&&Math.abs(Math.log(o.a/a))>=.04;
    $('warn').hidden=!off;if(off)$('warn').textContent=`PNG ini berukuran ${o.w}×${o.h}, tidak sama dengan ${S.k==='asli'?'rasio foto ini':S.k}, jadi bentuknya bisa berubah.`;
    $('zoom').value=place(p,S.k).z*100;
  }
  const vv=vis(),up=ed?0:photoBox(p,S.k,ow,oh)[2]/fw;
  $('pinfo').textContent=`${vv.indexOf(sel)+1||'–'} dari ${vv.length} · ${fw}×${fh}`+(ed?'':` → ${ow}×${oh} px`)+(s.how?' · '+s.how:'')+(up>1.15?` · kurang tajam, diperbesar ${up.toFixed(1).replace('.',',')}×`:'');
  $('resI').textContent=ed?'':`Foto ini menjadi ${ow} × ${oh} px`+(!+resFor(S.k)&&Math.abs(ow*oh-MAXPX)<2e4?' (batas 26 MP untuk foto yang diedit)':'');
  $('rawNote').hidden=!(p.raw&&p.fell);if(p.fell)$('rawNote').textContent='Data RAW foto ini tidak bisa diproses ('+p.fell+'), jadi yang dipakai JPEG buatan kamera.';
}
const hC=el('canvas');
function histo(g,a){
  hC.width=a>1?200:Math.round(200*a);hC.height=a>1?Math.round(200/a):200;const q=hC.getContext('2d',{willReadFrequently:true});g(q,0,0,hC.width,hC.height);
  const d=q.getImageData(0,0,hC.width,hC.height).data,B=[0,1,2].map(()=>new Float32Array(128));for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)B[k][d[i+k]>>1]++;
  const sm=B.map(b=>b.map((v,i)=>(v+(b[i-1]||v)+(b[i+1]||v))/3)),mx=Math.max(...sm.map(b=>b.slice(2,126).reduce((x,y)=>Math.max(x,y),1))),c=$('hist'),x=c.getContext('2d'),W=c.width,H=c.height;
  x.globalCompositeOperation='source-over';x.fillStyle='#0b1428';x.fillRect(0,0,W,H);x.globalCompositeOperation='screen';
  sm.forEach((b,k)=>{x.fillStyle=['#e04848','#3fb950','#4a7dff'][k];x.beginPath();x.moveTo(0,H);for(let i=0;i<128;i++)x.lineTo(i/127*W,H-Math.min(1,b[i]/mx)**.7*(H-6));x.lineTo(W,H);x.fill()});
}
new ResizeObserver(()=>paint()).observe($('view'));

/* seret foto atau logo, cubit untuk zoom, pipet warna */
{const cv=$('cv'),pt=new Map;let drag=null,pinch=0,lastTap=0;
const at=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
const zoomAt=(q,z)=>{const n=clamp(z,1,6),ux=(q[0]/cv.width-V.x)/V.z,uy=(q[1]/cv.height-V.y)/V.z;V={z:n,x:q[0]/cv.width-ux*n,y:q[1]/cv.height-uy*n};paint()};
cv.onpointerdown=e=>{if(!cur||cur.p!==photos[sel])return;const q=at(e);
  if(picking){pickWB((q[0]/cv.width-V.x)/V.z,(q[1]/cv.height-V.y)/V.z);return}
  cv.setPointerCapture(e.pointerId);pt.set(e.pointerId,q);
  if(pt.size===2){const [a,b]=[...pt.values()];pinch=Math.hypot(a[0]-b[0],a[1]-b[1])/(editing()?V.z:place(cur.p,S.k).z);drag=null;return}
  if(editing()){const now=Date.now();if(now-lastTap<320){zoomAt(q,V.z>1?1:2.5);lastTap=0;return}lastTap=now;drag={v:1,q,x:V.x,y:V.y};return}
  const o=ovFor(S.k,cv.width/cv.height);
  if(o&&o.set.mode==='logo'){const b=ovBox(o,cv.width,cv.height);if(q[0]>=b[0]&&q[0]<=b[0]+b[2]&&q[1]>=b[1]&&q[1]<=b[1]+b[3]){drag={o,q,x:o.set.x,y:o.set.y};return}}
  const d=place(cur.p,S.k);drag={q,x:d.x,y:d.y}};
cv.onpointermove=e=>{if(!pt.has(e.pointerId)||!cur)return;const q=at(e);pt.set(e.pointerId,q);
  if(pt.size===2){const [a,b]=[...pt.values()],z=Math.hypot(a[0]-b[0],a[1]-b[1])/pinch;if(editing())zoomAt([(a[0]+b[0])/2,(a[1]+b[1])/2],z);else{place(cur.p,S.k).z=clamp(z,1,4);paint()}return}
  if(!drag)return;const dx=q[0]-drag.q[0],dy=q[1]-drag.q[1],W=cv.width,H=cv.height;
  if(drag.v){V.x=drag.x+dx/W;V.y=drag.y+dy/H}
  else if(drag.o){const t=drag.o.set,b=ovBox(drag.o,W,H),m=Math.min(W,H)*t.mar/100,fx=W-2*m-b[2],fy=H-2*m-b[3];if(fx>1)t.x=clamp(drag.x+dx/fx,0,1);if(fy>1)t.y=clamp(drag.y+dy/fy,0,1);posUI(drag.o)}
  else{const b=photoBox(cur.p,S.k,W,H),d=place(cur.p,S.k),fx=Math.abs(W-b[2])/2,fy=Math.abs(H-b[3])/2;if(fx>1)d.x=clamp(drag.x+dx/fx,-1,1);if(fy>1)d.y=clamp(drag.y+dy/fy,-1,1)}
  paint()};
cv.onpointerup=cv.onpointercancel=e=>{pt.delete(e.pointerId);if(drag&&drag.o){ovSave(drag.o);ovDraw()}drag=null};
cv.addEventListener('wheel',e=>{if(!e.ctrlKey||!cur)return;e.preventDefault();if(editing())zoomAt(at(e),V.z*Math.exp(-e.deltaY/200));else{const d=place(cur.p,S.k);d.z=clamp(d.z*Math.exp(-e.deltaY/200),1,4);paint()}},{passive:false})}
function pickWB(u,v){ // warna di titik ini dijadikan netral
  const {p,s}=cur,t=((s.turn||0)+p.rot)%4,uw=t%2?s.h:s.w,uh=t%2?s.w:s.h,m=geoM(t,p.ang||0,uw,uh,p.flip),X=(u-.5)*uw,Y=(v-.5)*uh,sx=Math.round(m[0]*X+m[1]*Y+s.w/2),sy=Math.round(m[2]*X+m[3]*Y+s.h/2),r=Math.max(2,Math.round(Math.max(s.w,s.h)/400));let a=[0,0,0];
  if(s.half){const T=h2f();for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){const j=(clamp(sy+y,0,s.h-1)*s.w+clamp(sx+x,0,s.w-1))*3;for(let k=0;k<3;k++)a[k]+=Math.max(0,T[s.half[j+k]])}}
  else{const c=el('canvas');c.width=c.height=2*r+1;const q=c.getContext('2d');q.drawImage(s.bm,-(sx-r),-(sy-r));const d=q.getImageData(0,0,2*r+1,2*r+1).data;for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)a[k]+=lin(d[i+k]/255)}
  $('wb').click();if(Math.min(...a)<=0)return say('Titik itu terlalu gelap untuk dijadikan patokan. Pilih bagian abu-abu atau putih.',true);
  const [lr,lg,lb]=a.map(Math.log2),T1=clamp((lb-lr)/1.3,-1,1),N=clamp((lg-lr-.55*T1)/.7,-1,1);change({temp:Math.round(T1*100),tint:Math.round(N*100)});say('');
}

/* ---------- Kontrol edit ---------- */
const GROUPS=[['cahaya','Cahaya',['exp','con','hi','sh','wh','bl']],['warna','Warna',['temp','tint','vib','sat']],['kurva','Kurva',['pH','pL','pD','pS']],['hsl','Campuran warna',[]],['grade','Gradasi warna',[]],['efek','Efek',['tex','cla','deh','vig','vmid','vfea','gra','grs']],['detail','Ketajaman dan noise',['shp','shr','nr','cnr']],['kal','Kalibrasi kamera',['cT','cRh','cRs','cGh','cGs','cBh','cBs']]];
const TR={temp:'linear-gradient(90deg,#3f7be0,#d9dde3,#f0b429)',tint:'linear-gradient(90deg,#3fa65a,#d9dde3,#c94fb4)',sat:'linear-gradient(90deg,#8b929c,#e25b4b,#f0b429,#43aa4b,#2f6fe4)',vib:'linear-gradient(90deg,#8b929c,#c98f6a,#7fa86b,#5f86c9)'},HUE360='linear-gradient(90deg,#e33,#dd3,#3c3,#3cc,#33e,#c3c,#e33)';
let hslI=0,grZ='S',crvC='m';const rows={};
const fmtV=(k,v)=>{const st=SL[k][3],n=st<1?+v.toFixed(2):Math.round(v);return (n>0&&SL[k][1]<0?'+':'')+String(n).replace('.',',')};
function row(k){
  if(rows[k])return rows[k].el;const d=el('div','sl'),l=el('label',0,SL[k][0]),n=el('input'),r=el('input');
  r.type='range';r.id='r-'+k;l.htmlFor=r.id;[r.min,r.max,r.step]=[SL[k][1],SL[k][2],SL[k][3]];n.type='text';n.inputMode='decimal';n.setAttribute('aria-label',SL[k][0]+', angka');
  const hue=/^hue(\d)$/.exec(k),tr=TR[k]||(/^g.h$/.test(k)?HUE360:hue?`linear-gradient(90deg,${HUES[(+hue[1]+7)%8][1]},${HUES[hue[1]][1]},${HUES[(+hue[1]+1)%8][1]})`:'');if(tr)r.style.setProperty('--tr',tr);
  l.title='Klik dua kali untuk mengembalikan';l.ondblclick=()=>reset1(k);r.ondblclick=()=>reset1(k);
  r.oninput=()=>live({[k]:+r.value});r.onchange=done;
  n.onchange=()=>{const v=parseFloat(n.value.replace(',','.'));if(isFinite(v))change({[k]:clamp(v,SL[k][1],SL[k][2])});else syncEdit()};n.onkeydown=e=>{if(e.key==='Enter')n.blur()};
  d.append(l,n,r);rows[k]={el:d,r,n};return d;
}
function setKeys(p,o){const b=scaled(p.ps,p);for(const k in o){if(k==='crv'){p.e.crv=o.crv;if(!b.crv&&['m','r','g','b'].every(c=>flat(o.crv[c])))delete p.e.crv}else if(o[k]===(b[k]??D[k]))delete p.e[k];else p.e[k]=o[k]}}
function live(o){const p=photos[sel];if(!p||busy)return;if(!pend)pend=mark([p]);setKeys(p,o);syncEdit();paint()}
function done(){if(pend){const b=pend;pend=null;commit(b)}}
function change(o){live(o);done()}
function reset1(k){const p=photos[sel];if(!p||busy)return;const b=mark([p]);if(k in p.e)delete p.e[k];else if(p.ps&&k in scaled(p.ps,p))p.e[k]=D[k];commit(b);syncEdit();paint()}
{
  const box=$('groups');
  for(const [id,name,keys] of GROUPS){
    const d=el('details'),s=el('summary',0,name),i=el('i'),c=el('div');i.hidden=true;s.append(i);d.append(s,c);d.id='g-'+id;d.open=id==='cahaya'||id==='warna';
    if(id==='kurva'){const g=el('div','seg');g.id='crvS';for(const [v,t] of [['m','RGB'],['r','Merah'],['g','Hijau'],['b','Biru']]){const b=el('button',0,t);b.dataset.v=v;g.append(b)}g.onclick=e=>{if(e.target.dataset.v){crvC=e.target.dataset.v;syncEdit()}};
      const cv=el('canvas','crv');cv.id='crv';cv.width=cv.height=640;const t=el('div','btns');const b1=el('button','btn','Hapus titik'),b2=el('button','btn','Kurva lurus');b1.id='crvD';b2.id='crvR';t.append(b1,b2);c.append(g,cv,t)}
    if(id==='hsl'){const g=el('div','dots');g.id='hslD';HUES.forEach(([n,col],i)=>{const b=el('button'),q=el('i');q.style.background=col;b.dataset.v=i;b.setAttribute('aria-label',n);b.append(q);g.append(b)});g.onclick=e=>{const b=e.target.closest('button');if(b){hslI=+b.dataset.v;dyn()}};const h=el('h3');h.id='hslN';const b=el('div');b.id='hslB';c.append(g,h,b)}
    if(id==='grade'){const g=el('div','seg');g.id='grS';for(const [v,t] of [['S','Shadow'],['M','Tengah'],['H','Highlight'],['G','Semua']]){const b=el('button',0,t);b.dataset.v=v;g.append(b)}g.onclick=e=>{if(e.target.dataset.v){grZ=e.target.dataset.v;dyn()}};const b=el('div');b.id='grB';c.append(g,b,row('gBl'),row('gBa'))}
    for(const k of keys)c.append(row(k));box.append(d);
  }
}
function dyn(){$('hslB').replaceChildren(row('hue'+hslI),row('sat'+hslI),row('lum'+hslI));$('hslN').textContent=HUES[hslI][0];$('grB').replaceChildren(row('g'+grZ+'h'),row('g'+grZ+'s'),row('g'+grZ+'l'));press($('hslD'),String(hslI));press($('grS'),grZ);syncEdit()}
const GK={hsl:/^(hue|sat|lum)\d$/,grade:/^g(\w[hsl]|Bl|Ba)$/,kurva:/^(p[HLDS]|ps\d|crv)$/};
function syncEdit(){
  const p=photos[sel],E=p?eff(p):{};
  for(const k in rows){const v=E[k]??D[k],o=rows[k];if(document.activeElement!==o.r||+o.r.value!==v)o.r.value=v;o.r.disabled=!p;o.n.disabled=!p;if(document.activeElement!==o.n)o.n.value=fmtV(k,v)}
  for(const [id,,keys] of GROUPS){const ks=GK[id]?Object.keys(E).filter(k=>GK[id].test(k)):keys;$('g-'+id).querySelector('i').hidden=!ks.some(k=>k==='crv'?Object.values(E.crv).some(c=>!flat(c)):(E[k]??D[k])!==D[k]&&!/^(ps\d|g[SMHG]h)$/.test(k))}
  $('bw').setAttribute('aria-pressed',!!E.bw);press($('crvS'),crvC);
  $('ang').value=p?p.ang:0;$('angO').textContent=(p?p.ang:0).toFixed(1).replace('.',',')+'°';
  curveUI(E);toolsUI();
}
/* kurva */
let crvSel=-1;
const curPts=E=>{const c=(E.crv||{})[crvC];return c&&c.length>1?c:[[0,0],[255,255]]};
function curveUI(E){
  const cv=$('crv'),x=cv.getContext('2d'),n=cv.width,pad=22,m=n-2*pad,P=(a,b)=>[pad+a/255*m,pad+(1-b/255)*m];
  x.fillStyle='#0b1428';x.fillRect(0,0,n,n);x.strokeStyle='#26365a';x.lineWidth=2;for(let i=0;i<=4;i++){x.beginPath();x.moveTo(pad+i*m/4,pad);x.lineTo(pad+i*m/4,n-pad);x.moveTo(pad,pad+i*m/4);x.lineTo(n-pad,pad+i*m/4);x.stroke()}
  x.setLineDash([8,8]);x.beginPath();x.moveTo(...P(0,0));x.lineTo(...P(255,255));x.stroke();x.setLineDash([]);
  const col={m:'#f3f7fc',r:'#ff6b62',g:'#5ee07a',b:'#6f9bff'}[crvC],pts=curPts(E);
  if(crvC==='m'){const T=toneOf({...E,crv:E.crv&&{m:E.crv.m}});x.strokeStyle='#c8f53c';x.lineWidth=3;x.beginPath();for(let i=0;i<1024;i+=8)x.lineTo(...P(i/1023*255,T[i*4]*255));x.stroke()}
  const f=spline(pts);x.strokeStyle=col;x.lineWidth=4;x.beginPath();for(let i=0;i<=255;i+=3)x.lineTo(...P(i,clamp(f(i),0,255)));x.stroke();
  pts.forEach((q,i)=>{x.beginPath();x.arc(...P(...q),i===crvSel?14:11,0,7);x.fillStyle=i===crvSel?'#c8f53c':col;x.fill();x.lineWidth=4;x.strokeStyle='#0b1428';x.stroke()});
}
{const cv=$('crv');let d=-1;
const at=e=>{const r=cv.getBoundingClientRect(),q=22/640;return [clamp(((e.clientX-r.left)/r.width-q)/(1-2*q)*255,0,255),clamp((1-((e.clientY-r.top)/r.height-q)/(1-2*q))*255,0,255)]};
const setC=pts=>{const p=photos[sel];if(!p)return;live({crv:{...(eff(p).crv||{}),[crvC]:pts}})};
cv.onpointerdown=e=>{const p=photos[sel];if(!p||busy)return;cv.setPointerCapture(e.pointerId);const q=at(e),pts=curPts(eff(p)).map(a=>a.slice());let i=pts.findIndex(a=>Math.hypot(a[0]-q[0],a[1]-q[1])<(phone?22:14));
  if(i<0){const inner=q[0]>4&&q[0]<251;if(!inner)i=q[0]<128?0:pts.length-1;else{pts.push(q.map(Math.round));pts.sort((a,b)=>a[0]-b[0]);i=pts.findIndex(a=>a[0]===Math.round(q[0]))}}
  d=crvSel=i;setC(pts)};
cv.onpointermove=e=>{if(d<0)return;const q=at(e),pts=curPts(eff(photos[sel])).map(a=>a.slice()),lo=d?pts[d-1][0]+3:0,hi=d<pts.length-1?pts[d+1][0]-3:255;pts[d]=[Math.round(clamp(q[0],lo,hi)),Math.round(q[1])];setC(pts)};
cv.onpointerup=cv.onpointercancel=()=>{d=-1;done()};
const rm=()=>{const p=photos[sel];if(!p)return;const pts=curPts(eff(p)).slice();if(pts.length<3)return;const i=crvSel>0&&crvSel<pts.length-1?crvSel:pts.length-2;pts.splice(i,1);crvSel=-1;setC(pts);done()};
cv.ondblclick=rm;$('crvD').onclick=rm;$('crvR').onclick=()=>{crvSel=-1;setC([[0,0],[255,255]]);done()}}
$('bw').onclick=()=>{const p=photos[sel];if(p)change({bw:eff(p).bw?0:1})};
$('wb').onclick=()=>{if(!cur)return;picking=!picking;$('wb').setAttribute('aria-pressed',picking);$('view').classList.toggle('pick',picking);if(picking)say('Ketuk bagian foto yang seharusnya putih atau abu-abu.');else say('')};
$('auto').onclick=()=>{ // pencahayaan otomatis dari sebaran terang-gelap
  if(!cur)return;const {p,s}=cur,c=el('canvas');c.width=c.height=160;const q=c.getContext('2d',{willReadFrequently:true});
  if(s.half){const g=develop(s,{},{rot:0,ang:0},300,300*s.h/s.w);if(!g)return;q.drawImage(g,0,0,160,160)}else q.drawImage(s.bm,0,0,160,160);
  const d=q.getImageData(0,0,160,160).data,L=[];for(let i=0;i<d.length;i+=4)L.push((d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722)/255);L.sort((a,b)=>a-b);const at=f=>L[Math.floor(f*(L.length-1))],m=L.reduce((a,b)=>a+b)/L.length;
  const ex=clamp(Math.log2((.45/Math.max(.05,m))**2.2)*.5,-1.2,1.6),hiP=at(.97),lo=at(.08);
  change({exp:Math.round(ex*20)/20,hi:Math.round(-clamp((hiP+ex*.12-.82)*220,0,60)),sh:Math.round(clamp((.2-lo)*200,0,40)),wh:Math.round(clamp((.93-at(.995)-ex*.1)*120,-10,30)),bl:Math.round(-clamp((lo-.03)*90,0,18)),con:6,vib:12});
};
$('ang').oninput=()=>{const p=photos[sel];if(!p)return;if(!pend)pend=mark([p]);p.ang=+$('ang').value;$('angO').textContent=p.ang.toFixed(1).replace('.',',')+'°';paint()};$('ang').onchange=done;$('ang').ondblclick=()=>{$('ang').value=0;$('ang').oninput();done()};
const geoCh=f=>{const p=photos[sel];if(!p||busy)return;const b=mark([p]);f(p);p.ed={};commit(b);paint()};
$('rot').onclick=()=>geoCh(p=>p.rot=(p.rot+1)%4);$('flip').onclick=()=>geoCh(p=>p.flip=!p.flip);
$('undo').onclick=()=>{if(!busy)travel(past,future)};$('redo').onclick=()=>{if(!busy)travel(future,past)};
{const b=$('before'),on=v=>{if(before!==v){before=v;b.setAttribute('aria-pressed',v);paint()}};b.onpointerdown=()=>on(true);b.onpointerup=b.onpointerleave=b.onpointercancel=()=>on(false);b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();on(true)}};b.onkeyup=()=>on(false);b.oncontextmenu=e=>e.preventDefault()}
$('resetE').onclick=()=>{const p=photos[sel];if(!p||busy)return;const b=mark([p]);p.e={};p.ps=null;p.ang=0;p.rot=0;p.flip=false;commit(b);syncEdit();presUI();paint()};
const copyTo=list=>{const p=photos[sel];if(!p||busy)return;const t=list.filter(q=>q!==p),b=mark(t);for(const q of t){q.e=structuredClone(p.e);q.ps=p.ps?{...p.ps}:null}commit(b);say(`Edit ${p.file.name} disalin ke ${t.length} foto. Bisa diurungkan.`)};
$('copyFlag').onclick=()=>copyTo(photos.filter(p=>p.fl));$('copyAll').onclick=()=>copyTo(photos);
function toolsUI(){const p=photos[sel],n=photos.filter(q=>q.fl).length,ed=p&&(p.ps||Object.keys(p.e).length||p.ang||p.rot||p.flip);$('undo').disabled=!past.length||busy;$('redo').disabled=!future.length||busy;$('before').disabled=!p;$('resetE').disabled=!ed||busy;$('copyAll').disabled=!p||photos.length<2||busy;$('copyFlag').disabled=!p||!n||busy;$('copyFlag').textContent=`Salin edit ke ditandai (${n})`;$('copyAll').textContent=`Salin edit ke semua (${photos.length})`}

/* ---------- Preset ---------- */
const scopeList=()=>S.scope==='all'?photos.slice():S.scope==='flag'?photos.filter(p=>p.fl):photos[sel]?[photos[sel]]:[];
function applyPreset(q){
  const l=scopeList();if(busy)return;if(!l.length)return say(photos.length?'Belum ada foto yang ditandai. Ketuk bintang pada foto dulu.':'Buka foto dulu, lalu pilih preset.',true);
  const b=mark(l);for(const p of l)p.ps=q?{id:q.id,name:q.name,e:q.e,amt:100}:null;commit(b);
  say(l.length>1?(q?`Preset ${q.name} dipakai di ${l.length} foto. Bisa diurungkan.`:`Preset dilepas dari ${l.length} foto.`):'');syncEdit();presUI();paint();
}
$('amt').oninput=()=>{const p=photos[sel];if(!p||!p.ps)return;const l=scopeList().filter(q=>q.ps&&q.ps.id===p.ps.id);if(!l.includes(p))l.push(p);if(!pend)pend=mark(l);for(const q of l)q.ps={...q.ps,amt:+$('amt').value};$('amtO').textContent=$('amt').value+'%';paint()};$('amt').onchange=()=>{done();syncEdit()};
const DEM=el('canvas');DEM.width=DEM.height=150; // gambar pengganti selama belum ada foto
{const c=DEM.getContext('2d'),g=c.createLinearGradient(0,0,0,150);g.addColorStop(0,'#8fb7d8');g.addColorStop(.45,'#e9d3b0');g.addColorStop(.5,'#3c7a5c');g.addColorStop(1,'#1c4236');c.fillStyle=g;c.fillRect(0,0,150,150);c.fillStyle='#c98f6a';c.beginPath();c.arc(75,72,26,0,7);c.fill();c.fillStyle='#c0392b';c.beginPath();c.ellipse(75,142,48,46,0,0,7);c.fill()}
let presTok=0,presIO=null;
function presUI(){
  $('wbpW').hidden=!presets.some(q=>q.e.K);$('wbp').checked=S.wbp;
  const p=photos[sel],on=p&&p.ps?p.ps.id:'';$('amtW').hidden=!(p&&p.ps);if(p&&p.ps){$('amtL').textContent='Kekuatan: '+p.ps.name;$('amt').value=p.ps.amt;$('amtO').textContent=p.ps.amt+'%'}
  for(const b of $('pres').querySelectorAll('.o'))b.setAttribute('aria-pressed',b.dataset.id===on);
  for(const b of $('scope').children){const v=b.dataset.v,n=photos.filter(q=>q.fl).length;b.setAttribute('aria-pressed',S.scope===v);if(v==='flag')b.textContent=`Ditandai (${n})`;if(v==='all')b.textContent=`Semua (${photos.length})`}
  $('savePre').disabled=!p||!edited(p);
}
function presList(){ // susun ulang daftar kartu
  const box=$('pres'),open=new Set([...box.querySelectorAll('details[open]')].map(d=>d.dataset.g)),first=!box.children.length,g=new Map;
  for(const q of [...presets,...BUILT]){if(!g.has(q.grp))g.set(q.grp,[]);g.get(q.grp).push(q)}
  if(presIO)presIO.disconnect();presIO=new IntersectionObserver(es=>{for(const e of es)e.target._v=e.isIntersecting;presDraw()},{rootMargin:'200px'});
  box.replaceChildren(...[...g].map(([name,l])=>{const d=el('details'),s=el('summary',0,name+' ('+l.length+')'),w=el('div'),c=el('div','pcs');d.dataset.g=name;d.open=first||open.has(name)||!box.querySelector(`[data-g="${CSS.escape(name)}"]`);
    if(name==='Bawaan')c.append(card({id:'',name:'Tanpa preset',e:{}},true));for(const q of l)c.append(card(q));w.append(c);d.append(s,w);d.ontoggle=()=>presDraw();return d}));
  presUI();presDraw();
}
function card(q,none){
  const d=el('div','pc'),b=el('button','o'),c=el('canvas');c.width=c.height=150;c._q=q;b.dataset.id=q.id;b.title=q.name;b.append(c,el('span',0,q.name));b.onclick=()=>applyPreset(none?null:q);d.append(b);presIO.observe(c);
  if(q.mine){const x=el('button','x');x.innerHTML=X;x.setAttribute('aria-label','Hapus preset '+q.name);x.onclick=()=>{presets=presets.filter(r=>r!==q);del('pre',q.id);presList()};d.append(x)}
  return d;
}
async function presDraw(){ // contoh tiap preset pada foto yang sedang dibuka
  if(S.step!=='preset')return;const t=++presTok,p=photos[sel],bm=p&&p.t0,key=(p?p.id:'x')+(bm?'':'-')+(p?p.rot+'|'+p.ang+'|'+p.flip:'');let n=0;
  for(const c of $('pres').querySelectorAll('details[open] canvas')){
    if(!c._v||c._k===key)continue;const s=bm?{bm,w:bm.width,h:bm.height,turn:p.tt}:{bm:DEM,w:150,h:150,turn:0},geo=bm?p:{rot:0,ang:0},x=c.getContext('2d');
    const k=(s.turn+geo.rot)%2,a=k?s.h/s.w:s.w/s.h;let g=null;try{g=develop(s,scaled({e:c._q.e,amt:100},p),geo,a>1?150*a:150,a>1?150:150/a)}catch(e){}freeTex(s);
    if(g)x.drawImage(g,(150-g.width)/2,(150-g.height)/2);else if(!bm)x.drawImage(DEM,0,0);c._k=key;if(++n%6===0){await tick();if(t!==presTok)return}
  }
}
async function importPresets(files){
  let ok=0,bad=0;const warn=new Set,add=(t,name,grp,lua)=>{const r=lua?parseLua(t):parseXMP(t);if(!Object.keys(r.e).length){bad++;return}r.warn.forEach(w=>warn.add(w));const q={id:'m'+Date.now()+'-'+uid++,name:r.name||name.replace(/\.[^.]+$/,'').split('/').pop(),grp:r.grp||grp,e:r.e,mine:true};const same=presets.findIndex(x=>x.name===q.name&&x.grp===q.grp);if(same>=0){q.id=presets[same].id;presets[same]=q}else presets.push(q);put('pre',q);ok++};
  const one=async(name,bytes,grp)=>{try{if(/\.lrtemplate$/i.test(name))add(new TextDecoder().decode(await bytes()),name,grp,true);else if(/\.xmp$/i.test(name))add(new TextDecoder().decode(await bytes()),name,grp);else if(/\.dng$/i.test(name)){const t=xmpIn(await bytes());if(t)add(t,name,grp);else bad++}}catch(e){bad++}};
  for(const f of files){
    if(/\.zip$/i.test(f.name)){try{const z=await JSZip.loadAsync(f);for(const n of Object.keys(z.files))if(!z.files[n].dir&&!/(^|\/)(\._|__MACOSX)/.test(n))await one(n,()=>z.files[n].async('uint8array'),f.name.replace(/\.zip$/i,''))}catch(e){bad++}}
    else await one(f.name,async()=>new Uint8Array(await f.arrayBuffer()),'Preset saya');
  }
  presets.sort((a,b)=>a.name.localeCompare(b.name,'id',{numeric:true}));
  say(ok?`${ok} preset masuk.`+(bad?` ${bad} file dilewati karena tidak berisi pengaturan yang dikenal.`:''):'Tidak ada pengaturan preset yang bisa dibaca dari file itu.',!ok);
  $('wbpW').hidden=!presets.some(q=>q.e.K);$('preWarn').hidden=!warn.size;$('preWarn').textContent='Sebagian preset memakai '+[warn.has('masker')?'masker':'',warn.has('profil')?'profil warna Adobe':''].filter(Boolean).join(' dan ')+'. Bagian itu tidak ikut, jadi hasilnya bisa berbeda dari Lightroom.';
  presList();
}
$('savePre').onclick=()=>{$('nameF').hidden=!$('nameF').hidden;if(!$('nameF').hidden)$('nameI').focus()};
$('nameF').onsubmit=e=>{e.preventDefault();const p=photos[sel],n=$('nameI').value.trim();if(!p||!n)return;const E=eff(p),o={};for(const k in E)if(k==='crv'||E[k]!==D[k])o[k]=E[k];const q={id:'m'+Date.now(),name:n,grp:'Preset saya',e:structuredClone(o),mine:true};presets.push(q);put('pre',q);$('nameI').value='';$('nameF').hidden=true;say(`Preset ${n} tersimpan di browser ini.`);presList()};

/* ---------- Foto ---------- */
const vis=()=>{const o=[];photos.forEach((p,i)=>{if(S.flt==='all'||(S.flt==='flag'&&p.fl)||(S.flt==='raw'&&p.raw)||(S.flt==='jpg'&&!p.raw))o.push(i)});return o};
async function addFiles(files,folder){
  if(busy)return;const list=[...files].filter(f=>!/^\./.test(f.name)),raws=new Set,side=new Map,pre=[];
  const base=f=>((f._path||f.webkitRelativePath||f.name).replace(/\.[^./]+$/,'')).toLowerCase();
  for(const f of list)if(RAWX.test(f.name))raws.add(base(f));
  for(const f of list)if(/\.xmp$/i.test(f.name)){const b=base(f),k=raws.has(b)?b:raws.has(b.replace(RAWX,''))?b.replace(RAWX,''):'';if(k)side.set(k,f);else if(!folder)pre.push(f)}else if(/\.(lrtemplate|zip)$/i.test(f.name)&&!folder)pre.push(f);
  let n=0,skip=0,lr=0,back=0;const seen=new Set(photos.map(p=>edKey(p.file))),fresh=[];
  for(const f of list){const raw=RAWX.test(f.name);if(!raw&&!/^image\//.test(f.type)&&!IMGX.test(f.name)){if(!/\.(xmp|lrtemplate|zip)$/i.test(f.name))skip++;continue}
    if(seen.has(edKey(f)))continue;fresh.push({id:uid++,file:f,raw,ed:{},rot:0,ang:0,flip:false,e:{},ps:null,fl:false,_b:base(f)})}
  fresh.sort((a,b)=>a._b.localeCompare(b._b,'id',{numeric:true}));
  const saved=fresh.length?new Map((await getAll('ed')).map(o=>[o.id,o])):new Map;
  for(const p of fresh){const o=saved.get(edKey(p.file));
    if(o){try{Object.assign(p,JSON.parse(o.s));p.fl=!!o.fl;back++}catch(e){}}
    else if(p.raw&&side.has(p._b)){try{const r=parseXMP(await side.get(p._b).text());if(!plain(Object.fromEntries(Object.entries(r.e).filter(([k])=>!/^(shp|cnr)$/.test(k))))||r.e.K){p.ps={id:'lr'+p.id,name:'Edit dari Lightroom',e:r.e,amt:100};lr++}}catch(e){}}
    photos.push(p);n++}
  if(n&&sel<0)sel=0;
  say([n&&folder?`${n} foto dari folder.`:'',back?`Edit sebelumnya dipulihkan di ${back} foto.`:'',lr?`Edit Lightroom (.xmp) dipakai di ${lr} foto.`:'',skip&&!folder?skip+' file dilewati karena bukan foto.':'',!n&&!pre.length?(list.length?'Tidak ada foto baru di pilihan itu.':'Folder itu kosong.'):''].filter(Boolean).join(' '),!n&&!pre.length);
  if(pre.length)await importPresets(pre);if(n){refresh();thumbs()}
}
let thb=false;const dirtyQ=new Set;const dirty=p=>{dirtyQ.add(p);thumbs()};
async function firstThumb(p){
  if(p.t0||p.tx)return;
  try{const s=p.raw?await (async()=>{const b=new Uint8Array(await p.file.arrayBuffer());scan(p,b);return await camera(p,b,240,true)||readSrc(p,240,'full')})():await readSrc(p,240);
    if(s.half){const g=develop(s,{},{rot:0,ang:0},s.w,s.h);p.t0=await createImageBitmap(g);p.tt=0;freeSrc(s)}else{p.t0=s.bm;p.tt=s.turn}
  }catch(e){p.tx=true;p.st='no'}
}
function drawThumb(p){
  if(!p.t0)return;const t=(p.tt+p.rot)%2,s={bm:p.t0,w:p.t0.width,h:p.t0.height,turn:p.tt},w=t?s.h:s.w,h=t?s.w:s.h,E=eff(p);if(!p.th)p.th=el('canvas');p.th.width=w;p.th.height=h;const x=p.th.getContext('2d');
  let g=null;if(!plain(E))try{g=develop(s,E,p,w,h)}catch(e){}if(g)x.drawImage(g,0,0);else drawPlain(x,s,p,0,0,w,h);freeTex(s);
}
async function thumbs(){
  if(thb)return;thb=true;await tick();let n=0;
  for(;;){
    if(busy){await new Promise(r=>setTimeout(r,300));continue}
    let p=dirtyQ.values().next().value;if(p)dirtyQ.delete(p);else p=photos.find(p=>!p.th&&!p.tx);if(!p)break;
    if(!photos.includes(p))continue;await firstThumb(p);drawThumb(p);reTh(p);if(p===photos[sel]){presDraw();ovDraw()}if(++n%4===0)await tick();
  }thb=false;
}
function reTh(p){const o=document.querySelector('.th[data-id="'+p.id+'"]');if(o)o.replaceWith(thEl(p))}
let lastFl=-1;
function flag(i,v,range){const a=range&&lastFl>=0?[Math.min(lastFl,i),Math.max(lastFl,i)]:[i,i];for(let j=a[0];j<=a[1];j++){const p=photos[j];p.fl=v;saveEd(p);reTh(p)}lastFl=i;fltUI();presUI();toolsUI();goUI();if(i===sel||range)$('star').setAttribute('aria-pressed',!!photos[sel].fl);if(S.flt==='flag')strip()}
function thEl(p){
  const d=el('div','th');d.dataset.id=p.id;if(photos[sel]===p)d.dataset.on=1;
  const b=el('button','o');b.title=p.file.name;b.setAttribute('aria-label','Buka '+p.file.name);if(p.th)b.append(p.th);else b.textContent=p.tx?'Gagal':'…';b.onclick=()=>go(photos.indexOf(p));
  const x=el('button','x');x.innerHTML=X;x.setAttribute('aria-label','Keluarkan '+p.file.name);x.onclick=()=>{if(busy)return;const i=photos.indexOf(p);photos.splice(i,1);forget(p.id);if(i<sel||sel>=photos.length)sel--;refresh()};
  const s=el('button','s');s.innerHTML=STAR;s.setAttribute('aria-label','Tandai '+p.file.name);s.setAttribute('aria-pressed',!!p.fl);s.onclick=e=>flag(photos.indexOf(p),!p.fl,e.shiftKey);
  d.append(b,x,s);
  const t=p.st==='ok'?['Selesai','ok']:p.st==='no'?['Gagal','no']:p.raw?['RAW','']:0;if(t)d.append(el('span','tag '+t[1],t[0]));
  if(p.ps||Object.keys(p.e).length)d.append(el('span','dot'));return d;
}
function fltUI(){const n=photos.length,f=photos.filter(p=>p.fl).length,r=photos.filter(p=>p.raw).length;$('flt').hidden=!n;const mk=(v,t)=>{const b=el('button',0,t);b.setAttribute('aria-pressed',S.flt===v);b.onclick=()=>{S.flt=v;const l=vis();strip();if(l.length&&!l.includes(sel))go(l[0]);else paint()};return b};
  const all=el('button',0,f===n&&n?'Hapus semua tanda':'Tandai semua');all.onclick=()=>{const v=f!==n;for(const p of photos){p.fl=v;saveEd(p)}refreshLite()};
  $('flt').replaceChildren(mk('all',`Semua ${n}`),mk('flag',`Ditandai ${f}`),...(r&&r<n?[mk('raw',`RAW ${r}`),mk('jpg',`JPEG ${n-r}`)]:[]),all)}
const refreshLite=()=>{strip();presUI();toolsUI();goUI();if(photos[sel])$('star').setAttribute('aria-pressed',!!photos[sel].fl)};
function strip(){const v=vis();$('ths').replaceChildren(...v.map(i=>thEl(photos[i])));$('count').textContent=photos.length?photos.length+' foto':'Foto';$('clear').hidden=!photos.length;$('hint').hidden=!!photos.length;$('prev').disabled=$('next').disabled=v.length<2;$('star').disabled=!photos.length;fltUI()}
function go(i){if(!photos[i])return;done();sel=i;crvSel=-1;for(const e of $('ths').children)delete e.dataset.on;const e=$('ths').querySelector('[data-id="'+photos[i].id+'"]');if(e){e.dataset.on=1;const s=$('ths');s.scrollLeft=e.offsetLeft-s.offsetLeft-s.clientWidth/2+48}show().then(()=>{presUI();presDraw();ovDraw()});presUI();syncEdit()}
const step=d=>{const v=vis();if(v.length)go(v[(v.indexOf(sel)+d+v.length)%v.length])};

/* ---------- Tampilan kontrol ---------- */
function press(box,v){for(const b of box.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v===v)}
function posUI(o){[...$('pos').children].forEach((b,i)=>b.setAttribute('aria-pressed',o.set.x===i%3/2&&o.set.y===(i/3|0)/2))}
const curOv=()=>{let a=ratio(S.k);if(!a){a=1;if(cur&&cur.p.fw){const [w,h]=dims(cur.p);a=w/h}}return ovFor(S.k,a)};
const ORDER=['preset','edit','overlay','unduh'];
function setStep(s){if(s!==S.step&&!busy)say('');S.step=s;for(const b of $('steps').children){if(b.dataset.s===s)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')}
  for(const e of document.querySelectorAll('[data-p]'))e.hidden=e.dataset.p!==s;$('tools').hidden=!editing();$('actE').hidden=!photos.length||!editing();$('actO').hidden=!photos.length||editing();$('scr').scrollTop=0;V={z:1,x:0,y:0};if(picking)$('wb').click();
  goUI();panel();paint();if(s==='preset')presDraw();if(s==='overlay')ovDraw()}
function refresh(){
  for(const box of document.querySelectorAll('.sizes'))box.replaceChildren(...R.map(r=>{const b=el('button'),i=el('i'),a=r[2]||1.3,n=r[0]==='asli'?0:pilihan(r[0]).length;i.style.cssText=`width:${a>1?20:20*a}px;height:${a>1?20/a:20}px`;const w=el('span','sq');w.append(i);b.append(w,el('b',0,r[1]),el('small',0,r[3]||'\u00a0'));if(n)b.append(el('em',0,n));b.setAttribute('aria-label',`${r[1]} ${r[3]}, ${n} overlay`);b.setAttribute('aria-pressed',r[0]===S.k);b.onclick=()=>{S.k=r[0];S.more=S.more.filter(k=>k!==S.k);refresh()};return b}));
  strip();panel();goUI();presUI();toolsUI();keep();if(!cur||cur.p!==photos[sel])show().then(presDraw);else paint();
}
function goUI(){
  const n=photos.length,f=photos.filter(p=>p.fl).length,m=1+S.more.length,last=S.step==='unduh',nx=ORDER[ORDER.indexOf(S.step)+1];
  $('nextS').hidden=last||busy;$('nextS').textContent=nx?'Lanjut ke '+({edit:'Edit',overlay:'Overlay',unduh:'Unduh'})[nx]:'';$('one').hidden=$('all').hidden=!last||busy;$('flagD').hidden=!last||busy||!f;
  $('one').disabled=$('all').disabled=!n;$('all').textContent=n?`Unduh semua (${n*m})`:'Unduh semua';$('flagD').textContent=`Unduh ditandai (${f*m})`;$('stop').hidden=!busy;
}
function ovCard(o,on){ // kartu pilihan: overlay di atas foto yang sedang dibuka
  const d=el('div','ov'),b=el('button'),c=el('canvas');c._o=o;b.append(c,el('span',0,o?o.set.nm:'Tanpa overlay'));if(o&&S.k==='asli'&&o.set.k!=='*')b.append(el('small',0,o.set.k));if(o)b.title=o.name;b.setAttribute('aria-pressed',!!on);
  b.onclick=()=>{if(o)choose(S.k,o);else if(on)delete S.pick[S.k];else S.pick[S.k]='none';keep();panel();paint()};d.append(b);return d;
}
function ovDraw(){
  if(S.step!=='overlay')return;const p=photos[sel],ok=p&&p.th&&p.fw;let a=ratio(S.k);if(!a){a=1;if(ok){const [w,h]=dims(p);a=w/h}}
  for(const c of document.querySelectorAll('#ovs canvas,#lgs canvas')){const W=a>1?240:Math.round(300*a),H=Math.round(W/a),x=c.getContext('2d');if(c.width!==W||c.height!==H){c.width=W;c.height=H}
    if(ok)compose(x,p,S.k,W,H,(q,...r)=>q.drawImage(p.th,...r),c._o);
    else{for(let i=0;i<W;i+=15)for(let j=0;j<H;j+=15){x.fillStyle=(i+j)/15%2?'#dbe3ee':'#f7f9fc';x.fillRect(i,j,15,15)}if(c._o){x.imageSmoothingQuality='high';x.globalAlpha=c._o.set.op/100;x.drawImage(c._o.img,...ovBox(c._o,W,H));x.globalAlpha=1}}}
}
function panel(){
  const asli=S.k==='asli',opt=pilihan(S.k),lg=logos(),act=curOv();
  $('ovFor').textContent=asli?'ukuran asli':S.k;
  $('ovHint').textContent=asli?(ovs.length?'Dipilih otomatis sesuai rasio tiap foto, kecuali Anda memilih satu di bawah.':'Tambahkan overlay di rasio lain dulu.'):opt.length?`${opt.length} pilihan. Ketuk salah satu untuk memakainya.`:`Belum ada overlay ${S.k}. Tambahkan PNG-nya, boleh beberapa sekaligus.`;
  const none=ovCard(null,S.pick[S.k]==='none'),add=el('div','ov add'),ab=el('button');ab.innerHTML='<span class="bx"><svg class="i" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span>';ab.append(el('span',0,'Tambah PNG'));ab.onclick=()=>$('fO').click();add.append(ab);
  $('ovs').replaceChildren(...opt.map(o=>ovCard(o,o===act)),...(ovs.length?[none]:[]),add);
  $('lgW').hidden=!lg.length;$('lgs').replaceChildren(...lg.map(o=>ovCard(o,o===act)));ovDraw();
  $('ovset').hidden=!act;if(!act)$('warn').hidden=true;
  if(act){const t=act.set,l=t.mode==='logo';press($('mode'),t.mode);$('ovNow').textContent='Atur: '+t.nm;if(document.activeElement!==$('onm'))$('onm').value=t.nm;$('okat').value=t.k;$('fFit').hidden=l;$('fPos').hidden=$('fSize').hidden=$('fMar').hidden=!l;$('ofit').value=t.fit;$('osize').value=t.size;$('omar').value=t.mar;$('oop').value=t.op;$('osizeO').textContent=t.size+'%';$('omarO').textContent=t.mar+'%';$('oopO').textContent=t.op+'%';posUI(act)}
  // langkah Unduh: overlay yang dipakai di tiap ukuran
  $('useOv').replaceChildren(...[S.k,...S.more].map(k=>{const d=el('div','use'),l=el('label',0,k==='asli'?'Asli':k),s=el('select'),op=(v,t)=>{const o=el('option',0,t);o.value=v;s.append(o)},q=pilihan(k),now=k===S.k?act:ovFor(k,ratio(k)||1);
    s.id='use-'+k.replace(/\W/g,'_');l.htmlFor=s.id;if(k==='asli')op('','Otomatis sesuai foto');for(const o of [...q,...lg])op(o.id,o.set.nm+(k==='asli'&&o.set.k!=='*'?' ('+o.set.k+')':o.set.k==='*'?' (semua ukuran)':''));op('none',q.length||lg.length||k==='asli'?'Tanpa overlay':'Belum ada overlay '+k);
    s.value=S.pick[k]==='none'?'none':k==='asli'?(ovs.some(o=>o.id===S.pick[k])?S.pick[k]:''):now?now.id:'none';s.onchange=()=>{const o=ovs.find(o=>o.id===s.value);if(o)S.pick[k]=o.id;else if(s.value)S.pick[k]='none';else delete S.pick[k];keep();panel();paint()};d.append(l,s);return d}));
  press($('fit'),S.fit);$('fBg').hidden=S.fit!=='contain';$('bg').value=S.bg;$('guide').checked=S.guide;$('raw').value=S.raw;
  $('res').value=resFor(S.k);$('fmt').value=S.fmt;$('q').value=S.q;$('qO').textContent=S.q;$('fQ').hidden=S.fmt!=='jpeg';$('suf').value=S.suf;$('dest').value=S.dest;
  $('multi').replaceChildren(...R.filter(r=>r[0]!==S.k).map(r=>{const b=el('button',0,r[1]);b.setAttribute('aria-pressed',S.more.includes(r[0]));b.onclick=()=>{S.more=S.more.includes(r[0])?S.more.filter(k=>k!==r[0]):[...S.more,r[0]];keep();panel();goUI()};return b}));
}
for(let i=0;i<9;i++){const b=el('button');b.setAttribute('aria-label','Posisi '+['atas','tengah','bawah'][i/3|0]+' '+['kiri','tengah','kanan'][i%3]);b.onclick=()=>{const o=curOv();o.set.x=i%3/2;o.set.y=(i/3|0)/2;ovSave(o);posUI(o);paint();ovDraw()};$('pos').append(b)}
const ovSet=(id,k,num)=>{$(id).oninput=()=>{const o=curOv();if(!o)return;o.set[k]=num?+$(id).value:$(id).value;const q=$(id+'O');if(q)q.textContent=o.set[k]+'%';paint()};$(id).onchange=()=>{const o=curOv();if(o){ovSave(o);ovDraw()}}};
ovSet('osize','size',1);ovSet('omar','mar',1);ovSet('oop','op',1);ovSet('ofit','fit');
$('mode').onclick=e=>{const v=e.target.dataset.v,o=curOv();if(v&&o){choose(S.k,o);o.set.mode=v;ovSave(o);refresh()}};
$('onm').onchange=()=>{const o=curOv(),v=$('onm').value.trim();if(!o)return;if(v){o.set.nm=uniqNm(v,o.set.k,o);choose(S.k,o);ovSave(o);keep()}$('onm').blur();panel()};$('onm').onkeydown=e=>{if(e.key==='Enter')$('onm').blur()};
for(const [v,t] of [...R.slice(1).map(q=>[q[0],q[0]+(q[3]?' '+q[3]:'')]),['*','Logo semua ukuran']]){const o=el('option',0,t);o.value=v;$('okat').append(o)}
$('okat').onchange=()=>{const o=curOv();if(!o)return;const v=$('okat').value;for(const k in S.pick)if(S.pick[k]===o.id)delete S.pick[k];o.set.k=v;o.set.nm=uniqNm(o.set.nm,v,o);if(v!=='*'){S.k=v;S.more=S.more.filter(k=>k!==v)}choose(S.k,o);ovSave(o);say(`${o.set.nm} dipindah ke ${v==='*'?'Logo semua ukuran':v}.`);refresh()};
{let t=0;const b=$('odel'),txt=b.textContent;b.onclick=()=>{const o=curOv();if(!o)return;if(Date.now()-t>3000||b._o!==o){t=Date.now();b._o=o;b.textContent='Yakin hapus '+o.set.nm+'?';setTimeout(()=>b.textContent=txt,3000);return}t=0;b.textContent=txt;ovs=ovs.filter(q=>q!==o);del('ov',o.id);URL.revokeObjectURL(o.url);say(`Overlay ${o.set.nm} dihapus.`);refresh()}}
$('fit').onclick=e=>{if(e.target.dataset.v){S.fit=e.target.dataset.v;refresh()}};
$('scope').onclick=e=>{const v=e.target.dataset.v;if(v){S.scope=v;presUI()}};
const set=(id,fn)=>$(id).onchange=()=>{fn($(id).value);refresh()};
set('bg',v=>S.bg=v);set('fmt',v=>S.fmt=v);set('dest',v=>S.dest=v);set('res',v=>S.k==='asli'?S.resA=v:S.res=v);
$('raw').onchange=()=>{S.raw=$('raw').value;keep();if(S.raw==='full'&&!lrDead)for(const p of photos)p.fell='';show()};
$('q').oninput=()=>{S.q=+$('q').value;$('qO').textContent=S.q;keep()};$('suf').oninput=()=>{S.suf=$('suf').value;keep()};
$('wbp').onchange=()=>{S.wbp=$('wbp').checked;keep();for(const p of photos)if(p.ps&&p.ps.e.K)dirty(p);syncEdit();paint()};
$('guide').onchange=()=>{S.guide=$('guide').checked;keep();paint()};
$('steps').onclick=e=>{const b=e.target.closest('button');if(b)setStep(b.dataset.s)};$('nextS').onclick=()=>setStep(ORDER[ORDER.indexOf(S.step)+1]);
$('zoom').oninput=()=>{if(cur){place(cur.p,S.k).z=$('zoom').value/100;paint()}};
$('reset').onclick=()=>{const p=photos[sel];if(p){p.ed={};paint()}};
$('same').onclick=()=>{const p=photos[sel];if(!p)return;const e=place(p,S.k);for(const q of photos)q.ed[S.k]={...e};say('Zoom dan posisi disamakan ke semua foto untuk ukuran ini.')};
$('star').onclick=()=>{if(photos[sel])flag(sel,!photos[sel].fl)};
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
addEventListener('keydown',e=>{const t=e.target,typing=t.tagName==='SELECT'||(t.tagName==='INPUT'&&t.type!=='range'&&t.type!=='checkbox');
  if((e.ctrlKey||e.metaKey)&&/^[zy]$/i.test(e.key)&&!typing){e.preventDefault();$(e.shiftKey||/y/i.test(e.key)?'redo':'undo').click();return}
  if(typing||t.type==='range'||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='ArrowLeft')step(-1);else if(e.key==='ArrowRight')step(1);else if(/^p$/i.test(e.key)&&photos[sel])flag(sel,!photos[sel].fl)});
if(!('webkitdirectory' in $('fD')))for(const b of document.querySelectorAll('[data-pick=fD]'))b.dataset.pick='fP';
for(const b of document.querySelectorAll('[data-pick]'))b.onclick=()=>$(b.dataset.pick).click();
$('fP').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};$('fD').onchange=e=>{addFiles([...e.target.files],true);e.target.value=''};$('fO').onchange=e=>{addOvs([...e.target.files]);e.target.value=''};$('fX').onchange=e=>{importPresets([...e.target.files]);e.target.value=''};
let armed=0;$('clear').onclick=()=>{if(busy)return;if(Date.now()-armed>3000){armed=Date.now();$('clear').textContent='Yakin hapus?';setTimeout(()=>$('clear').textContent='Hapus semua',3000);return}armed=0;$('clear').textContent='Hapus semua';photos=[];sel=-1;past=[];future=[];S.flt='all';say('');refresh()};
$('theme').onclick=()=>{const r=document.documentElement,d=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=d?'light':'dark'};
/* seret file atau folder ke halaman */
for(const t of ['dragenter','dragover'])addEventListener(t,e=>{e.preventDefault();$('view').classList.add('over')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)$('view').classList.remove('over')});
async function walk(en,out,path){if(en.isFile){const f=await new Promise((r,j)=>en.file(r,j)).catch(()=>null);if(f){f._path=path+f.name;out.push(f)}}else if(en.isDirectory){const rd=en.createReader();for(;;){const l=await new Promise((r,j)=>rd.readEntries(r,j)).catch(()=>[]);if(!l.length)break;for(const q of l)await walk(q,out,path+en.name+'/')}}}
addEventListener('drop',async e=>{e.preventDefault();$('view').classList.remove('over');const it=[...(e.dataTransfer.items||[])].map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean),plainF=[...e.dataTransfer.files],inSide=e.target.closest&&e.target.closest('.side');
  if(inSide&&S.step==='overlay')return addOvs(plainF);if(inSide&&S.step==='preset')return importPresets(plainF);
  if(it.some(i=>i.isDirectory)){const out=[];for(const i of it)await walk(i,out,'');addFiles(out,true)}else addFiles(plainF)});

/* ---------- Unduh ---------- */
const toBlob=(c,t,q)=>new Promise((r,j)=>c.toBlob(b=>b?r(b):j(Error('Gambar terlalu besar')),t,q));
const rawOn=p=>p.raw&&S.raw==='full'&&!p.fell;
async function prep(p,ks){ // baca sumber secukupnya untuk ukuran terbesar yang diminta
  if(rawOn(p)&&!p.sens){try{setSens(p,(await libraw(await p.file.arrayBuffer(),-1,0)).info)}catch(e){p.fell=lrDead||e.message}}
  if(!p.fw){const s=await readSrc(p,64,'cam');freeSrc(s)}
  let need=0;for(const k of ks){const [W,H]=outSize(p,k),b=photoBox(p,k,W,H);need=Math.max(need,b[2],b[3])}
  const L=Math.max(p.fw,p.fh),cap=p.raw||edited(p)?Math.min(L,L*Math.sqrt(MAXPX/(p.fw*p.fh))):L;need=Math.ceil(Math.min(need,cap));
  return readSrc(p,need>=L?1e6:need,rawOn(p)?'full':'cam');
}
async function render(p,s,k){
  const [w,h]=outSize(p,k),c=el('canvas');c.width=w;c.height=h;const E=eff(p),x=c.getContext('2d');let draw=(q,...r)=>drawPlain(q,s,p,...r);
  if(s.half||!plain(E)){const t=((s.turn||0)+p.rot)%2;let f=Math.min(1,Math.sqrt(MAXPX/(s.w*s.h)));if(glInit())f=Math.min(f,G.max/Math.max(s.w,s.h));const W=(t?s.h:s.w)*f,H=(t?s.w:s.h)*f;
    const g=develop(s,E,p,W,H,E.vig?cropOf(photoBox(p,k,w,h),w,h):null);if(!g){if(s.half||!s.bm)throw Error(glBad||'Mesin edit tidak tersedia')}else draw=(q,...r)=>q.drawImage(g,...r)}
  compose(x,p,k,w,h,draw);const b=await toBlob(c,'image/'+S.fmt,S.q/100);c.width=c.height=0;return b;
}
async function save(name,data){
  if(inClaude){const d=await dlP;if(!d)throw Error('Unduhan tidak tersedia di tampilan ini. Buka halaman ini di claude.ai lewat browser, atau pakai file HTML-nya.');await d.save({filename:name,data});return}
  const a=el('a'),u=URL.createObjectURL(data);a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);
}
const kdir=k=>k==='asli'?'asli':k.replace(':','x');
const why=e=>e&&e.code==='declined'?'Unduhan dibatalkan.':e&&e.code==='rate_limited'?'Terlalu banyak unduhan. Tunggu sebentar lalu coba lagi.':(e&&e.message)||'Gagal menyimpan.';
async function run(list){
  if(busy||!list.length)return;done();
  const ks=[S.k,...S.more],ext=S.fmt==='png'?'.png':'.jpg',total=list.length*ks.length,suf=S.suf.replace(/[\\/:*?"<>|]/g,'-');let dir=null;
  if(list.length>1&&S.dest==='dir'&&!$('fDest').hidden){try{dir=await showDirectoryPicker({mode:'readwrite'})}catch(e){say('Folder belum dipilih.');return}}
  busy=true;stop=false;goUI();toolsUI();$('bar').hidden=false;$('bar').firstChild.style.width='0';
  for(const p of list)if(p.st==='ok')p.st='';
  const used={},out=[],ahead=new Map,t0=Date.now();let bytes=0,part=0,n=0,ok=0,bad=0,err=null;
  const flush=async last=>{if(!out.length)return;const o=out.splice(0);bytes=0;part++;
    if(o.length===1&&last&&part===1){await save(o[0][0].split('/').pop(),o[0][1]);return}
    say('Menyiapkan ZIP…');const z=new JSZip;for(const [f,b] of o)z.file(f,b,{compression:'STORE',createFolders:false});
    await save('foto-overlay'+(part>1||!last?'-'+part:'')+'.zip',await z.generateAsync({type:'blob'}))};
  try{
    for(let i=0;i<list.length;i++){
      if(stop)break;const p=list[i];let s=null,good=true;
      for(let j=i;j<Math.min(list.length,i+LRN+(LRN>1?1:0));j++)if(!ahead.has(j))ahead.set(j,prep(list[j],ks).then(s=>({s}),e=>({e})));
      const left=i>1?Math.round((Date.now()-t0)/i*(list.length-i)/1000):0;
      say(`Memproses ${i+1} dari ${list.length}: ${p.file.name}`+(left>5?` · sisa sekitar ${left>90?Math.round(left/60)+' menit':left+' detik'}`:''));
      const r=await ahead.get(i);ahead.delete(i);s=r.s;if(!s){good=false;bad+=ks.length}
      if(s){for(const k of ks){try{
        const b=await render(p,s,k),base=p.file.name.replace(/\.[^.]+$/,'')+suf+(ks.length>1?'_'+kdir(k):''),d=ks.length>1?kdir(k)+'/':'';
        let f=d+base+ext,i=1;while(used[f.toLowerCase()])f=d+base+'-'+(++i)+ext;used[f.toLowerCase()]=1;
        if(dir){const h=d?await dir.getDirectoryHandle(kdir(k),{create:true}):dir,w=await (await h.getFileHandle(f.split('/').pop(),{create:true})).createWritable();await w.write(b);await w.close()}
        else{out.push([f,b]);bytes+=b.size}
        ok++}catch(e){good=false;bad++;p.err=e.message}}
        freeSrc(s)}
      n+=ks.length;p.st=good?'ok':'no';reTh(p);$('bar').firstChild.style.width=n/total*100+'%';
      if(bytes>7e8)await flush(false);
    }
    for(const r of ahead.values())r.then(o=>freeSrc(o.s));
    await flush(true);
  }catch(e){err=e}
  busy=false;$('bar').hidden=true;goUI();toolsUI();paint();
  if(err)say(why(err),true);
  else say((ok?`${ok} gambar selesai${dir?' dan tersimpan di folder':''}.`:'Tidak ada gambar yang selesai.')+(bad?` ${bad} gagal, lihat foto bertanda Gagal.`:'')+(stop?' Proses dihentikan.':''),bad&&!ok);
}
$('all').onclick=()=>run(photos.slice());$('flagD').onclick=()=>run(photos.filter(p=>p.fl));$('one').onclick=()=>run([photos[sel]]);$('stop').onclick=()=>{stop=true;say('Menghentikan setelah foto ini…')};
if(!inClaude&&window.showDirectoryPicker&&self===top)$('fDest').hidden=false;

/* ---------- Contoh ---------- */
$('demo').onclick=async()=>{
  if(busy)return;const mk=async(w,h,f,t)=>{const c=el('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);return toBlob(c,t||'image/png',.92)};
  if(!ovs.some(o=>o.demo))for(const [w,h,k] of [[1080,1440,'3:4'],[1080,1350,'4:5'],[1080,1080,'1:1'],[1080,1920,'9:16']])for(const nm of ['Contoh strip','Contoh bingkai']){
    const b=await mk(w,h,c=>{const strip=nm==='Contoh strip';
      if(strip){const g=c.createLinearGradient(0,h*.62,0,h);g.addColorStop(0,'rgba(8,16,36,0)');g.addColorStop(1,'rgba(8,16,36,.92)');c.fillStyle=g;c.fillRect(0,h*.62,w,h);c.fillStyle='#c8f53c';c.beginPath();c.moveTo(0,h-34);c.lineTo(w,h-90);c.lineTo(w,h);c.lineTo(0,h);c.fill()}
      else{c.lineWidth=56;c.strokeStyle='#111d38';c.strokeRect(28,28,w-56,h-56);c.lineWidth=8;c.strokeStyle='#c8f53c';c.strokeRect(62,62,w-124,h-124);c.fillStyle='#111d38';c.fillRect(0,h-260,w,260);c.fillStyle='#c8f53c';c.fillRect(0,h-268,w,8)}
      c.font='700 62px "Plus Jakarta Sans",sans-serif';c.fillStyle='#fff';c.fillText('Contoh overlay',strip?60:90,h-(strip?190:140));c.font='600 34px "Plus Jakarta Sans",sans-serif';c.fillStyle='#c8f53c';c.fillText('Ganti dengan PNG Anda',strip?62:92,h-(strip?136:84))});
    const o=await makeOv('demo-'+k+nm,nm+'.png',b,null,true);ovs.push(o)}
  let i=0;for(const [w,h,a,b2] of [[1800,1200,'#1b7f6b','#0d4f49'],[1200,1800,'#2d6fb5','#173a6b'],[1600,1600,'#c4622d','#74321b']]){i++;const f=new File([await mk(w,h,c=>{
    c.fillStyle=a;c.fillRect(0,0,w,h);const g=c.createRadialGradient(w/2,0,0,w/2,0,h);g.addColorStop(0,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(0,0,0,.25)');c.fillStyle=g;c.fillRect(0,0,w,h);
    const y=h*.55,m=w/2;c.fillStyle=b2;c.beginPath();c.moveTo(m-w*.22,y);c.lineTo(m+w*.22,y);c.lineTo(m+w*.6,h);c.lineTo(m-w*.6,h);c.fill();c.strokeStyle='#fff';c.lineWidth=8;for(const q of [-1,-.8,0,.8,1]){c.beginPath();c.moveTo(m+q*w*.22,y);c.lineTo(m+q*w*.6,h);c.stroke()}c.beginPath();c.moveTo(m-w*.3,y+h*.1);c.lineTo(m+w*.3,y+h*.1);c.stroke();
    c.save();c.translate(m+w*.08,h*.32);c.rotate(.6);c.fillStyle='#fff';c.beginPath();c.moveTo(-24,0);c.lineTo(24,0);c.lineTo(70,-130);c.lineTo(-70,-130);c.fill();c.strokeStyle=a;c.lineWidth=5;for(const q of [-.5,0,.5]){c.beginPath();c.moveTo(q*40,0);c.lineTo(q*120,-130);c.stroke()}c.fillStyle='#c8f53c';c.beginPath();c.arc(0,4,26,0,7);c.fill();c.restore()},'image/jpeg')],'contoh-lapangan-'+i+'.jpg',{type:'image/jpeg'});
    if(!photos.some(p=>p.demo&&p.file.name===f.name))photos.push({id:uid++,file:f,raw:false,ed:{},rot:0,ang:0,flip:false,e:{},ps:null,fl:false,demo:1})}
  if(sel<0)sel=0;refresh();thumbs();
};
// di layar sempit, kontrol di bawah pratinjau pindah ke panel supaya pratinjau tetap ringkas
{const m=matchMedia('(max-width:900px)'),f=()=>{const st=document.querySelector('.stage');if(m.matches){$('hist').after($('actE'));$('ovset').after($('actO'))}else st.append($('actE'),$('actO'))};m.onchange=f;f()}
dyn();presList();setStep('preset');refresh();
getAll('ov').then(async l=>{for(const r of l)try{const old=!r.set.nm,o=await makeOv(r.id,r.name,r.blob,r.set);ovs.push(o);if(old)ovSave(o)}catch(e){}if(l.length)refresh()});
getAll('pre').then(l=>{if(l.length){presets=l.map(q=>({...q,mine:true})).concat(presets).sort((a,b)=>a.name.localeCompare(b.name,'id',{numeric:true}));presList()}});
if(!glInit())say('Fitur edit tidak tersedia: '+glBad+'. Overlay tetap bisa dipakai.',true);
