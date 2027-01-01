// Zámek stránky. Obsah i soubory ke stažení jsou zašifrované (AES-256-GCM), klíč vzniká z hesla přímo v prohlížeči.
// Heslo se nikam neposílá. Šifruje nastroje/zamek.js.
(async()=>{
const $=s=>document.querySelector(s),C=crypto.subtle,sys=/Android/.test(navigator.userAgent)?'android':'windows';
// starý způsob hraní na webu: uklidit uloženou stránku, hry v prohlížeči nechat
if('serviceWorker'in navigator)navigator.serviceWorker.getRegistrations().then(l=>l.filter(r=>r.scope.startsWith(location.origin+location.pathname)).forEach(r=>r.update().catch(()=>r.unregister()))).catch(()=>{});
// kód z QR jde předat hře i bez hesla
const spoj=()=>{const m=/^#spojit=([0-9a-f]{20,40}\.[\w-]{22})$/.exec(location.hash);if(!m||!$('#predat'))return;$('#predat').hidden=false;$('#doHry').href=sys==='android'?`intent://spojit/${m[1]}#Intent;scheme=kpoplegacy;package=io.github.levascue.kpoplegacy;S.browser_fallback_url=${encodeURIComponent(location.origin+location.pathname)};end`:'kpoplegacy://spojit/'+m[1]};
spoj();addEventListener('hashchange',spoj);

// ---------- zapamatovaný klíč (prohlížeč ho nevydá ven, jen s ním umí rozšifrovat) ----------
const db=(f,z)=>new Promise((ok,ne)=>{const r=indexedDB.open('kpl-zamek',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onerror=()=>ne(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('k',z?'readwrite':'readonly'),q=f(t.objectStore('k'));t.oncomplete=()=>{d.close();ok(q.result)};t.onerror=()=>{d.close();ne(t.error)}}});
const bajty=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),utf=new TextEncoder();
const Z=await(await fetch('zamek.json',{cache:'no-cache'})).json();
const klicZ=async h=>C.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:bajty(Z.sul),iterations:Z.kol},await C.importKey('raw',utf.encode(h.toLowerCase().replace(/[^a-z0-9]/g,'')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['decrypt']);
const otevri=(k,jm,d)=>C.decrypt({name:'AES-GCM',iv:d.subarray(0,12),additionalData:utf.encode(jm)},k,d.subarray(12));
const nacti=async(jm,dil)=>{const r=await fetch(jm,{cache:jm==='obsah.bin'?'no-cache':'default'});if(!r.ok||!r.body)throw Error('soubor se nenačetl ('+r.status+')');const c=[];let n=0;for(const q=r.body.getReader();;){const{done,value}=await q.read();if(done)break;c.push(value);n+=value.length;dil&&dil(value.length)}const a=new Uint8Array(n);let i=0;for(const x of c){a.set(x,i);i+=x.length}return a};
let obsah=null;const odemkni=async k=>{obsah=obsah||await nacti('obsah.bin');return JSON.parse(new TextDecoder().decode(await otevri(k,'obsah.bin',obsah)))};

// ---------- odemčená stránka ----------
function ukazStranku(k,o){let{html,css,js}=o;for(const[n,b]of Object.entries(o.obr)){const u=URL.createObjectURL(new Blob([bajty(b)],{type:n.endsWith('png')?'image/png':'image/webp'}));html=html.replaceAll('obr/'+n,u);css=css.replaceAll('obr/'+n,u)}
  window.ZAMEK={soubory:o.soubory,zamkni:async()=>{await db(s=>s.clear(),1).catch(()=>{});location.reload()},
    // postupně stáhne a rozšifruje díly, pak je předá prohlížeči jako jeden soubor
    stahni:async(co,hlas)=>{const f=o.soubory[co],dily=[];let hot=0;for(const d of f.dily){let x=null;for(let i=0;!x;i++){const zp=hot;try{x=new Blob([await otevri(k,d,await nacti(d,n=>{hot+=n;hlas(Math.min(1,hot/f.velikost))}))])}catch(e){hot=zp;if(i>2)throw e;await new Promise(r=>setTimeout(r,1500*(i+1)))}}dily.push(x)}
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(dily,{type:co==='android'?'application/vnd.android.package-archive':'application/octet-stream'}));a.download=f.jmeno;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e5)}};
  document.querySelector('link[rel=stylesheet]').remove();const st=document.createElement('style');st.textContent=css;document.head.append(st);document.body.innerHTML=html;const s=document.createElement('script');s.textContent=js;document.body.append(s);scrollTo(0,0)}

const F=$('#heslo'),stav=t=>$('#stav').textContent=t;
try{const k=await db(s=>s.get('klic'));if(k){ukazStranku(k,await odemkni(k));return}}catch(e){console.warn('zapamatovaný klíč nesedí',e.name)}
F.hidden=false;if(!/Android|iPhone|iPad/.test(navigator.userAgent)&&$('#predat').hidden)$('#h').focus();
$('#ukaz').onclick=()=>{const v=$('#h').type==='password';$('#h').type=v?'text':'password';$('#ukaz').textContent=v?'Skrýt':'Ukázat';$('#ukaz').setAttribute('aria-pressed',v)};
F.onsubmit=async e=>{e.preventDefault();$('#odemkni').disabled=true;stav('Odemykám…');try{const k=await klicZ($('#h').value),o=await odemkni(k);if($('#pamatuj').checked)await db(s=>s.put(k,'klic'),1).catch(()=>{});ukazStranku(k,o)}catch(x){$('#odemkni').disabled=false;if(x.name==='OperationError'){stav('Heslo nesedí. Zkus to znovu.');$('#h').select()}else stav('Nepovedlo se načíst stránku. Zkontroluj připojení.')}};
})();
