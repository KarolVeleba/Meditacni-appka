/* Data appky: všechno zůstává v telefonu. Hlavní kopie je v localStorage, druhá v IndexedDB. */
const KEY='meditace1';
let D;
const blank=()=>({v:1,rev:0,sessions:[],days:{},len:15,snd:0,mask:true,qs:Math.random()*1e9|0,qi:0,seen:[0,0],bk:0,tip:0,run:null});
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dayShift=(k,n)=>{const [y,m,d]=k.split('-').map(Number);return key(new Date(y,m-1,d+n,12))},dayBefore=k=>dayShift(k,-1);

/* kontrola a pročištění načtených údajů */
function parseData(txt){const o=JSON.parse(txt);if(!o||o.v!==1||!Array.isArray(o.sessions)||!o.days||typeof o.days!=='object'||Array.isArray(o.days))throw Error('format');
 const n=blank(),int=(x,a,b,d)=>Number.isInteger(x)&&x>=a&&x<=b?x:d;
 n.rev=int(o.rev,0,1e12,0);
 n.sessions=o.sessions.filter(x=>Array.isArray(x)&&Number.isFinite(x[0])&&x[0]>0&&x[0]<4e12&&Number.isInteger(x[1])&&x[1]>0&&x[1]<=600).map(x=>[x[0],x[1]]).sort((a,b)=>a[0]-b[0]);
 for(const k in o.days)if(/^\d{4}-\d\d-\d\d$/.test(k)&&dayShift(k,0)===k&&[0,1,2].includes(o.days[k]))n.days[k]=o.days[k];
 n.len=[7,12,15,18,21,25,30].includes(o.len)?o.len:15;n.snd=int(o.snd,0,8,0);n.mask=o.mask!==false;n.qs=int(o.qs,0,1e9,n.qs);n.qi=int(o.qi,0,1e9,0);n.bk=Number.isFinite(o.bk)?o.bk:0;n.tip=o.tip?1:0;
 if(Array.isArray(o.seen))n.seen=[int(o.seen[0],0,1e6,0),int(o.seen[1],0,1e6,0)];
 if(Array.isArray(o.run)&&Number.isFinite(o.run[0])&&Number.isInteger(o.run[1])&&o.run[1]<=60)n.run=[o.run[0],o.run[1]];
 return n}

/* IndexedDB */
let db;
const idb=new Promise(r=>{try{const q=indexedDB.open(KEY,1);q.onupgradeneeded=()=>q.result.createObjectStore('s');q.onsuccess=()=>{db=q.result;r(db)};q.onerror=()=>r(null)}catch{r(null)}});
const idbGet=()=>idb.then(b=>b&&new Promise(r=>{const q=b.transaction('s').objectStore('s').get('d');q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}));
const idbPut=t=>{idb.then(b=>{try{b?.transaction('s','readwrite').objectStore('s').put(t,'d')}catch{}})};
function save(){D.rev++;const t=JSON.stringify(D);try{localStorage.setItem(KEY,t)}catch{}idbPut(t)}
const ready=(async()=>{const read=t=>{try{return t?parseData(t):null}catch{return null}};let a=null;try{a=read(localStorage.getItem(KEY))}catch{}
 const b=read(await Promise.race([idbGet().catch(()=>null),new Promise(r=>setTimeout(r,a?600:4000))]));
 D=a&&b?(b.rev>a.rev?b:a):a||b||blank();
 navigator.storage?.persist?.().catch(()=>{})})();

/* záloha */
const exportData=()=>JSON.stringify({app:'meditace',exported:new Date().toISOString(),...D,run:null});
function replaceData(n){const rev=D.rev;D=n;D.rev=rev;D.run=null;D.tip=1;const t=replay(D.days,new Date());D.seen=[t.drops,t.dries];save()}

const addSession=(at,min)=>{if(D.sessions.some(x=>x[0]===at))return;D.sessions.push([at,min])};

/* citáty v náhodném pořadí, žádný se nezopakuje, dokud nepadnou všechny */
function nextQuote(){const n=QUOTES.length,order=[...Array(n).keys()],round=Math.floor(D.qi/n);let s=D.qs+round*7919|0;
 const r=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
 for(let i=n-1;i>0;i--){const j=r()*(i+1)|0;[order[i],order[j]]=[order[j],order[i]]}
 const q=QUOTES[order[D.qi%n]];D.qi++;save();return q}

/* Strom se vždy znovu spočítá z označených dní.
   days: 1 = bez cukru, 2 = bez cukru označené dodatečně, 0 = byl cukr */
function replay(days,now){const GROWN=30,T={s:0,forest:0,fallen:0,miss:0,dry:false,last:0,done:false,yest:false,fix:0,drops:0,dries:0},today=key(now),yst=dayBefore(today),am=now.getHours()<12;
 const first=Object.keys(days).filter(k=>k<=today).sort()[0];if(!first)return T;
 const plant=()=>{if(T.s>=GROWN){T.forest++;T.s=0;T.fallen=0}};
 const good=()=>{if(T.dry){T.dry=false;T.fallen=0}T.s=Math.min(GROWN,T.s+1);T.miss=0};
 const bad=()=>{if(T.dry||!T.s&&!T.miss)return;T.miss++;
  if(T.miss>=2){T.miss=0;if(T.last){T.dry=true;T.dries++;T.fallen+=6}T.s=0}
  else{T.last=T.s;T.s--;T.fallen++;T.drops++}};
 for(let d=first;d<today;d=dayShift(d,1)){plant();const v=days[d];
  if(d===yst&&v===undefined&&am&&!T.dry){T.yest=true;break}
  if(v)good();else bad()}
 plant();
 if(days[today]){good();T.done=true}
 if(am&&!T.dry&&!T.done&&(days[yst]===0||days[yst]===2))T.fix=days[yst]===0?1:2;
 return T}
