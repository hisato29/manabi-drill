/* =========================================================
   クラウド同期（Firebase Authentication + Cloud Firestore）
   - アプリ本体はこれまでどおり localStorage に保存する
   - このファイルが localStorage の学習記録をクラウドへ写し、
     別の端末（スマホ・PC）で同じ記録を使えるようにする
   - firebase-config.js が空のままなら何もしない（今までどおり動く）
   ========================================================= */
import firebaseConfig from './firebase-config.js';

// 同期する localStorage のキー。HTML 側の <script src="cloud.js" data-keys="..."> で指定する
// （小4: mainichi-drill-g4 / 中1: chu1-manabi-v1）
const KEYS = ((document.querySelector('script[src*="cloud.js"]')||{}).dataset||{}).keys?.split(',').map(s=>s.trim()).filter(Boolean) || [];
const isKey = k => KEYS.includes(k);
// ログインIDをメールアドレスの形に変える（Firebase のメール/パスワード方式を使うため）
const ID_DOMAIN = 'manabi.example.com';
const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
const META = 'cloud-sync-meta'; // {uid, keys:{[key]:{rev, h(最後に同期した内容のハッシュ), at(この端末で変えた時刻)}}}

const configured = firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId;
// アプリ側から使う小さな窓口（延長券の「おうちの人の設定」で、ログインのあいことばを確かめる）
window.manabiCloud = { configured: !!configured };

/* ---------- メタ情報（この端末がどこまで同期したか） ---------- */
const rawSet = Storage.prototype.setItem;
const rawGet = Storage.prototype.getItem;
function readMeta(){ try { return JSON.parse(rawGet.call(localStorage, META)) || {keys:{}}; } catch(e){ return {keys:{}}; } }
function writeMeta(m){ try { rawSet.call(localStorage, META, JSON.stringify(m)); } catch(e){} }
let meta = readMeta(); meta.keys = meta.keys || {};

/* ---------- 画面（右下の小さなボタンとログイン窓） ---------- */
const css = `
#cl-btn{position:fixed;right:max(10px,env(safe-area-inset-right,0px));bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:50;
  display:flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:999px;border:1.5px solid #cfdae5;background:#fff;color:#1d3557;
  font:700 13px/1 "Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif;box-shadow:0 2px 8px rgba(0,0,0,.12);cursor:pointer;opacity:.92}
#cl-btn.mini{width:30px;height:30px;padding:0;justify-content:center;opacity:.8}#cl-btn.mini .t{display:none}
#cl-btn .dot{width:9px;height:9px;border-radius:50%;background:#9aa9b6}
#cl-btn.ok .dot{background:#2f9e5b} #cl-btn.busy .dot{background:#e0a020} #cl-btn.err .dot{background:#d0453a}
#cl-ov{position:fixed;inset:0;z-index:60;background:rgba(10,20,30,.55);display:grid;place-items:center;padding:16px}
#cl-box{width:min(380px,100%);box-sizing:border-box;background:#fff;color:#1d3557;border-radius:16px;padding:22px 20px;
  font:500 15px/1.6 "Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.3)}
#cl-box h2{margin:0 0 6px;font-size:20px;font-weight:900}
#cl-box p{margin:0 0 12px;color:#5b6f86;font-size:14px}
#cl-box label{display:block;font-weight:700;margin:10px 0 4px}
#cl-box input{width:100%;box-sizing:border-box;font:inherit;font-size:18px;padding:10px 12px;border:2px solid #cfdae5;border-radius:10px;background:#f8faf6;color:#1d3557}
#cl-box .row{display:flex;gap:10px;margin-top:16px;flex-wrap:wrap}
#cl-box button{font:inherit;font-weight:900;border-radius:10px;padding:10px 16px;border:1.5px solid #cfdae5;background:#fff;color:#1d3557;cursor:pointer}
#cl-box button.main{background:#2668a8;border-color:#2668a8;color:#fff;flex:1}
#cl-box .msg{min-height:1.4em;color:#d0453a;font-size:14px;margin-top:8px}
#cl-bar{position:fixed;left:50%;top:calc(10px + env(safe-area-inset-top,0px));transform:translateX(-50%);z-index:55;width:min(92vw,420px);box-sizing:border-box;
  background:#1d3557;color:#fff;border-radius:12px;padding:10px 14px;display:flex;gap:10px;align-items:center;justify-content:space-between;
  font:700 14px/1.4 "Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25)}
#cl-bar button{font:inherit;border:none;border-radius:8px;padding:6px 12px;background:#fff;color:#1d3557;cursor:pointer;white-space:nowrap}
@media (prefers-color-scheme:dark){#cl-btn,#cl-box,#cl-box button:not(.main){background:#192a34;color:#e7eff4;border-color:#2c4352}#cl-box input{background:#132028;color:#e7eff4;border-color:#2c4352}#cl-box p{color:#9db1c0}}
@media print{#cl-btn,#cl-bar{display:none}}`;
function el(html){ const d=document.createElement('div'); d.innerHTML=html.trim(); return d.firstChild; }
let btn;
function ui(){
  if (btn) return;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  btn=el('<button id="cl-btn" type="button" aria-label="クラウド保存"><span class="dot"></span><span class="t">ログイン</span></button>');
  document.body.appendChild(btn);
  btn.addEventListener('click', ()=> user ? openAccount() : openLogin());
}
let miniT;
function setBtn(state, text){
  if(!btn) return; btn.className=state||''; btn.querySelector('.t').textContent=text; btn.title=text;
  clearTimeout(miniT); if(state==='ok') miniT=setTimeout(()=>btn.classList.add('mini'),3000); // 同期できたら小さな丸だけにする
}
function closeOv(){ const o=document.getElementById('cl-ov'); if(o) o.remove(); }
function overlay(inner){
  closeOv();
  const o=el(`<div id="cl-ov" role="dialog" aria-modal="true"><div id="cl-box">${inner}</div></div>`);
  o.addEventListener('click', e=>{ if(e.target===o) closeOv(); });
  document.body.appendChild(o); return o;
}
function openLogin(){
  const o=overlay(`<h2>ログイン</h2>
    <p>ログインすると、記録がクラウドに保存されて、スマホでもPCでも同じ記録でつづきができるよ。</p>
    <form id="cl-f"><label for="cl-id">ID</label><input id="cl-id" autocomplete="username" autocapitalize="off" spellcheck="false" required>
    <label for="cl-pw">あいことば</label><input id="cl-pw" type="password" autocomplete="current-password" required>
    <div class="msg" id="cl-msg"></div>
    <div class="row"><button type="button" id="cl-x">あとで</button><button class="main" type="submit">ログイン</button></div></form>`);
  o.querySelector('#cl-x').onclick=closeOv;
  o.querySelector('#cl-id').focus();
  o.querySelector('#cl-f').onsubmit=async e=>{
    e.preventDefault();
    const id=o.querySelector('#cl-id').value.trim().toLowerCase(), pw=o.querySelector('#cl-pw').value;
    const msg=o.querySelector('#cl-msg'); msg.textContent='ログイン中…';
    try { await fb.signIn(id.includes('@')?id:`${id}@${ID_DOMAIN}`, pw); closeOv(); }
    catch(err){ msg.textContent = /network/i.test(err.code||'') ? 'ネットにつながっていないみたい。' : 'IDかあいことばがちがうよ。'; }
  };
}
function openAccount(){
  const id=(user.email||'').replace('@'+ID_DOMAIN,'');
  const o=overlay(`<h2>クラウド保存</h2>
    <p><b>${id}</b> でログイン中。記録は自動でクラウドに保存されているよ。</p>
    <p class="small">最後に保存：${lastSaved?new Date(lastSaved).toLocaleString('ja-JP'):'まだ'}</p>
    <div class="row"><button type="button" id="cl-out">ログアウト</button><button class="main" type="button" id="cl-x">とじる</button></div>`);
  o.querySelector('#cl-x').onclick=closeOv;
  o.querySelector('#cl-out').onclick=async()=>{ closeOv(); await fb.signOut(); };
}
function bar(text, label, fn){
  document.getElementById('cl-bar')?.remove();
  const b=el(`<div id="cl-bar" role="status"><span>${text}</span>${label?`<button type="button">${label}</button>`:''}</div>`);
  if(label) b.querySelector('button').onclick=fn; else setTimeout(()=>b.remove(),4000);
  document.body.appendChild(b);
}

/* ---------- 同期の本体 ---------- */
let fb=null, user=null, lastSaved=0, reloading=false;
const timers={}, unsub=[];
const synced={};   // この画面を開いてから、クラウドの記録を1度でも確かめられたキー。確かめるまでは送らない
function km(key){ return meta.keys[key] || (meta.keys[key]={rev:0,h:''}); }
function hash(s){ let h=5381; for(let i=0;i<(s||'').length;i++) h=((h<<5)+h+s.charCodeAt(i))|0; return (s==null?'n':'')+h.toString(36)+':'+(s||'').length; }
// 学習した日が1日でもある記録か（空の記録で、中身のあるクラウドの記録を上書きしないため）
function hasStudy(json){ try { return Object.values(JSON.parse(json).days||{}).some(d=>d&&d.n>0); } catch(e){ return false; } }
function wouldErase(json, doc){ return !!doc && !hasStudy(json) && hasStudy(doc.json); }
// この端末で一度も同期できていないキー（初めてのブラウザ、または前回の初回読みこみに失敗したとき）
function isFresh(key){ return !km(key).rev; }
function keepLocal(key, json){ if (json!=null && hasStudy(json)) rawSet.call(localStorage, key+'.before-cloud', json); }
function dirty(key){ const m=km(key); return hash(rawGet.call(localStorage,key)) !== m.h; }

// アプリが保存したら、印をつけてクラウドへ送る（2秒まとめて）
Storage.prototype.setItem = function(k, v){
  if (this===localStorage && isKey(k)) {
    if (reloading) return;                 // 読みこみ直し中は古い画面からの保存を止める
    rawSet.call(this, k, v);
    km(k).at=Date.now(); writeMeta(meta);
    if (user) { clearTimeout(timers[k]); timers[k]=setTimeout(()=>push(k), 2000); }
    return;
  }
  return rawSet.call(this, k, v);
};

function useCloud(key, doc){
  // クラウドの記録をこの端末に入れて、画面を読みこみ直す
  rawSet.call(localStorage, key, doc.json);
  meta.keys[key]={rev:doc.rev, h:hash(doc.json), at:doc.at||0}; writeMeta(meta);
  reloading=true; location.reload();
}
async function push(key){
  if(!user||reloading) return;
  if(!synced[key]) { syncAll(); return; }   // まだクラウドを確かめられていない → 先に確かめる
  const json=rawGet.call(localStorage,key); if(json==null) return;
  const m=km(key);
  setBtn('busy','保存中…');
  try{
    const r = await fb.save(user.uid, key, json, m.rev);
    if (r.conflict) { // ほかの端末が先に保存していた
      if (wouldErase(json, r.doc)) { useCloud(key, r.doc); return; }
      if ((r.doc.at||0) > (m.at||0)) { setBtn('ok','同期ずみ'); bar('別の端末の記録のほうが新しいので、そちらを読みこみます。'); setTimeout(()=>useCloud(key,r.doc),1500); return; }
      m.rev=r.doc.rev; writeMeta(meta); return push(key);
    }
    m.rev=r.rev; m.h=hash(json); writeMeta(meta);
    lastSaved=Date.now(); setBtn('ok','保存ずみ');
  }catch(e){ console.warn('[cloud] save failed', e); setBtn('err','オフライン'); }
}
async function syncKey(key){
  const doc = await fb.load(user.uid, key);
  const m = km(key), local = rawGet.call(localStorage, key);
  if (!doc) { synced[key]=true; if (local!=null) await push(key); return; }
  if (isFresh(key) || (local!=null && wouldErase(local, doc))) {
    // この端末で初めての同期、または端末の記録が空：クラウドの記録を使う（端末に学習の記録があれば念のため残す）
    if (local!==doc.json) { keepLocal(key, local); return useCloud(key, doc); }
    m.rev=doc.rev; m.h=hash(doc.json); writeMeta(meta); synced[key]=true; return;
  }
  const d = dirty(key);
  if (d && !m.at) m.at = Date.now();
  if (doc.rev > m.rev) {
    if (!d || (doc.at||0) > (m.at||0)) return useCloud(key, doc);
    m.rev = doc.rev;  // この端末の方が新しい → 上書き
  }
  synced[key]=true;
  if (d) await push(key);
}
/* ---------- 消えた記録をもどす（users/{uid}/plans/restore） ----------
   コーチが {id, apps:{キー: 前の記録のJSON}} を置いておくと、いまの記録に前の記録を1回だけ足す。
   足したしるし（restored）は記録そのものに入るので、2回足されることはない。小4の記録の形だけに対応 */
const RESTORE_KEYS = ['mainichi-drill-g4'];
export function mergeState(o, n, id){
  const add=(a,b)=>{ const r={...(a||{})}; for(const k in (b||{})) r[k]=(r[k]||0)+b[k]; return r; };
  const m={...o, ...n}, N=k=>(o[k]||0)+(n[k]||0);
  for (const k of ['xp','totalOk','cleared','coins','pulls','pity']) m[k]=N(k);
  m.best=Math.max(o.best||0, n.best||0);
  m.days={...o.days}; for (const [d,x] of Object.entries(n.days||{})) { const y=m.days[d]; m.days[d] = y ? {...y, ...x, n:y.n+x.n, ok:y.ok+x.ok, xp:(y.xp||0)+(x.xp||0), sec:(y.sec||0)+(x.sec||0), min:(y.min||0)+(x.min||0), sk:add(y.sk,x.sk)} : x; }
  m.qlog={...o.qlog}; for (const [d,x] of Object.entries(n.qlog||{})) m.qlog[d]=[...(m.qlog[d]||[]), ...x];
  Object.keys(m.qlog).sort().slice(0,-14).forEach(k=>delete m.qlog[k]);
  m.skills={...o.skills}; for (const [k,b] of Object.entries(n.skills||{})) { const a=m.skills[k]||{n:0,ok:0,rec:[]}; m.skills[k]={...a, ...b, n:a.n+b.n, ok:a.ok+b.ok, rec:[...a.rec,...b.rec].slice(-20)}; }
  m.mistakes=[...(o.mistakes||[]), ...(n.mistakes||[])].slice(-60);
  m.tickets=[...(o.tickets||[]), ...(n.tickets||[])];
  m.gear=add(o.gear,n.gear); m.owned=add(o.owned,n.owned);
  m.mastered={...o.mastered, ...n.mastered};
  m.equip={...n.equip, ...o.equip};
  m.boss={...o.boss, ...n.boss, beat:add((o.boss||{}).beat,(n.boss||{}).beat)};
  for (const k of ['ticketCfg','extraLim','name']) if (o[k]!=null && o[k]!=='') m[k]=o[k];
  if (n.curUnit==='m_big') m.curUnit=o.curUnit;   // 記録が消えたあとに変わっていた単元を、前の設定にもどす
  m.updatedAt=Date.now(); m.restored=id;
  return m;
}
async function applyRestore(key){
  if (!RESTORE_KEYS.includes(key) || !synced[key]) return;
  try{
    const r = await fb.loadRestore(user.uid), old = r && r.id && r.apps && r.apps[key];
    if (typeof old!=='string') return;
    const local = rawGet.call(localStorage, key); if (local==null) return;
    const now = JSON.parse(local); if (now.restored===r.id) return;
    const json = JSON.stringify(mergeState(JSON.parse(old), now, r.id)), m = km(key);
    if (rawGet.call(localStorage, key)!==local || reloading) return;
    const res = await fb.save(user.uid, key, json, m.rev);
    if (res.conflict) return;                                    // ほかの端末が先に保存した → 次に開いたときにやり直す
    rawSet.call(localStorage, key+'.before-restore', local);
    useCloud(key, {json, rev:res.rev, at:Date.now()});
  }catch(e){ console.warn('[cloud] restore failed', e); }
}
function watch(key){
  unsub.push(fb.watch(user.uid, key, doc=>{
    if (!doc || reloading) return;
    const m=km(key);
    if (doc.rev > m.rev && doc.json !== rawGet.call(localStorage,key)) {
      bar('別の端末で記録が進んだよ。', '読みこむ', ()=>useCloud(key, doc));
    }
  }));
}
/* ---------- コーチの問題セット（users/{uid}/plans/{日付}） ----------
   apps[キー]  … 毎晩コーチが書く「きょうのメニュー」→ localStorage 'ai-plan:<キー>'、'ai-plan' イベント
   extra[キー] … 勉強中にコーチが作り足す「新作セット」→ localStorage 'ai-extra:<キー>'、'ai-extra' イベント
   今日のドキュメントを見張り（onSnapshot）、作り足されたらすぐアプリに届ける。日付が変わったら見張り直す */
let planDay='', planUnsub=null;
function localDay(){ const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function putAi(kind, k, j){
  if (typeof j!=='string' || rawGet.call(localStorage, kind+':'+k)===j) return;
  rawSet.call(localStorage, kind+':'+k, j); window.dispatchEvent(new CustomEvent(kind,{detail:{key:k}}));
}
function loadPlan(){
  if(!user||reloading) return;
  const day=localDay(); if(day===planDay && planUnsub) return;
  if (planUnsub) { planUnsub(); planUnsub=null; }
  planDay=day;
  try{
    planUnsub=fb.watchPlan(user.uid, day, doc=>{
      if(!doc) return;
      for(const k of KEYS){ putAi('ai-plan', k, doc.apps&&doc.apps[k]); putAi('ai-extra', k, doc.extra&&doc.extra[k]); }
    });
  }catch(e){ console.warn('[cloud] plan watch failed', e); planUnsub=null; }
}
/* ---------- ログイン必須と、IDごとのページ振り分け ---------- */
// ID → その子のページ。ここにないID（コーチなど）はどのページでも開ける
export const ROUTES = { shusuke:'c1.html', sosuke:'g4.html' };
const LOGIN_PAGE = 'index.html';
const hideCss = document.createElement('style');
hideCss.textContent = 'body{visibility:hidden!important}';
function lock(){ if (configured && KEYS.length) document.head.appendChild(hideCss); }
function unlock(){ hideCss.remove(); }
function here(){ return location.pathname.split('/').pop() || 'index.html'; }
function goLogin(){ reloading=true; location.replace(LOGIN_PAGE); }
lock();

async function onUser(u){
  unsub.splice(0).forEach(f=>f&&f());
  if (planUnsub) { planUnsub(); planUnsub=null; }
  user=u;
  if(!u){ goLogin(); return; }
  const id=(u.email||'').split('@')[0].toLowerCase();
  const to=ROUTES[id];
  if (to && here()!==to) { reloading=true; location.replace(to); return; }
  try { rawSet.call(localStorage, 'cloud-last-user', id); } catch(e){}
  if (meta.uid !== u.uid) { meta={uid:u.uid, keys:{}}; writeMeta(meta); }
  KEYS.forEach(k=>delete synced[k]);
  await syncAll();
}
let syncing=false;
async function syncAll(){
  if (!user || syncing || reloading) return;
  syncing=true;
  // 初めての端末では、クラウドの記録を読みこむまで画面を出さない（空の記録で始めてしまわないように）
  const fresh = KEYS.some(isFresh);
  if (!fresh) unlock();
  setBtn('busy','同期中…');
  try{
    for (const k of KEYS) { await syncKey(k); if (reloading) return; await applyRestore(k); if (reloading) return; }
    waitScreen(false); unlock();
    unsub.splice(0).forEach(f=>f&&f());
    KEYS.forEach(watch);
    lastSaved=Date.now(); setBtn('ok','同期ずみ');
    loadPlan();
  }catch(e){ console.warn('[cloud] sync failed', e); setBtn('err','オフライン'); if (fresh) waitScreen(true); }
  finally{ syncing=false; }
}
// 初めての端末で記録を読みこめなかったときの案内
function waitScreen(on){
  document.getElementById('cl-wait')?.remove();
  if (!on) return;
  const w=el('<div id="cl-wait" role="alert" style="visibility:visible;position:fixed;inset:0;z-index:70;background:#f8faf6;color:#1d3557;display:grid;place-content:center;justify-items:center;gap:16px;padding:16px;text-align:center;font:700 18px/1.7 sans-serif"><span>きみの記録を読みこめなかったよ。<br>インターネットにつないで、もう一度ためしてね。</span><button type="button" style="font:inherit;padding:10px 20px;border-radius:10px;border:none;background:#2668a8;color:#fff">もう一度</button></div>');
  w.querySelector('button').onclick=()=>location.reload();
  document.body.appendChild(w);
}
const allSynced = () => KEYS.every(k=>synced[k]);

async function start(){
  ui();
  if (!configured || !KEYS.length) { btn.remove(); unlock(); return; }
  try {
    const [{initializeApp},A,F] = await Promise.all([import(SDK+'firebase-app.js'),import(SDK+'firebase-auth.js'),import(SDK+'firebase-firestore.js')]);
    const app=initializeApp(firebaseConfig), auth=A.getAuth(app), db=F.getFirestore(app);
    const ref=(uid,key)=>F.doc(db,'users',uid,'apps',key);
    fb={
      signIn:(e,p)=>A.signInWithEmailAndPassword(auth,e,p),
      signOut:()=>A.signOut(auth),
      loadRestore:async uid=>{ const s=await F.getDoc(F.doc(db,'users',uid,'plans','restore')); return s.exists()?s.data():null; },
      load:async(uid,key)=>{ const s=await F.getDoc(ref(uid,key)); return s.exists()?s.data():null; },
      save:(uid,key,json,baseRev)=>F.runTransaction(db, async tx=>{
        const s=await tx.get(ref(uid,key)); const cur=s.exists()?s.data():null;
        if (cur && (cur.rev!==baseRev || wouldErase(json, cur))) return {conflict:true, doc:cur};
        const rev=(cur?cur.rev:0)+1;
        tx.set(ref(uid,key), {json, rev, at:Date.now(), device:navigator.userAgent.slice(0,120), savedAt:F.serverTimestamp()});
        return {rev};
      }),
      watchPlan:(uid,day,cb)=>F.onSnapshot(F.doc(db,'users',uid,'plans',day), s=>cb(s.exists()?s.data():null), e=>console.warn('[cloud] plan watch', e)),
      watch:(uid,key,cb)=>F.onSnapshot(ref(uid,key), s=>cb(s.exists()?s.data():null), ()=>{}),
    };
    // あいことばの確認（ログイン中のIDで再認証するだけ。ログイン状態は変わらない）
    window.manabiCloud.verify = async pw => {
      const u = auth.currentUser; if (!u) throw Object.assign(new Error('not signed in'), {code:'auth/no-user'});
      await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, pw));
      return true;
    };
    A.onAuthStateChanged(auth, onUser);
    // ネットがもどったら未送信分を送る
    addEventListener('online', ()=>{ if(user && !allSynced()) { syncAll(); return; } if(user) KEYS.forEach(k=>{ if(dirty(k)) push(k); }); });
    document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState!=='visible') return; if(user && !allSynced()) syncAll(); else loadPlan(); });
    setInterval(()=>{ if(localDay()!==planDay) loadPlan(); }, 60000);   // 夜をまたいで開きっぱなしのとき
    document.addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden' && user) Object.keys(timers).forEach(k=>{ clearTimeout(timers[k]); if(dirty(k)) push(k); }); });
  } catch(e) {
    console.warn('[cloud] init failed', e); setBtn('err','オフライン');
    // ネットにつながらないとき：この端末で前にログインしていれば、端末の記録でそのまま使える
    let last=null; try { last=rawGet.call(localStorage,'cloud-last-user'); } catch(_){}
    if (last && meta.uid && !KEYS.some(isFresh)) { unlock(); return; }
    unlock(); document.body.innerHTML='<main style="padding:40px 16px;text-align:center;font:700 18px/1.7 sans-serif">インターネットにつないでから、もう一度ひらいてね。</main>';
  }
}
if (document.readyState==='loading') document.addEventListener('DOMContentLoaded', start); else start();
