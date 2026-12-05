/* =========================================================
   スクリーンタイム延長券（小4・中1 共通）
   - ガチャの景品として、レア度に応じた「延長券」が出る
   - 券は学習記録（localStorage の保存データ S.tickets）に入るので、cloud.js でそのままクラウド同期される
   - 使うときはスライダーを右端までスライド（誤操作防止）。使った直後10秒は「もどす」ができる
   - 延長時間・出る割合は「おうちの人の設定」で変えられる（ログインのあいことばで確認）
   使い方（各アプリ側）:
     Tickets.init({get:()=>S, save, toast})   起動時に1回
     Tickets.roll(S, 'SR')                     ガチャ1回ごと。券が出たら券オブジェクト、出なければ null
     Tickets.remove(S, t)                      引き直しで券を取り消すとき
     Tickets.badge(t) / Tickets.mini(t)        ガチャ結果に出す券の絵
     Tickets.section(S)                        券一覧（ガチャ画面に置く）
     Tickets.rateText(S) / Tickets.reportLine(S)
   ========================================================= */
(function(){
  'use strict';
  const RARS = ['N','R','SR','SSR'];
  // rates: そのレア度の景品が延長券になる割合（%）。レアな券ほど出にくい。全体で約5%（N60・R28・SR10・SSR2 の確率で重みづけ）
  const DEF = {on:true, rates:{N:6, R:4, SR:2.5, SSR:1.5}, min:{N:30, R:60, SR:120, SSR:-1}};   // min -1 ＝ 無制限
  const BASE = {N:60, R:28, SR:10, SSR:2};   // ガチャのレア度の確率（%）
  const MIN_OPTS = [0,5,10,15,20,30,45,60,90,120,180,240,-1];
  const COL = {N:'#5b8fc7', R:'#3fa86a', SR:'#d9a21b', SSR:'#c04fd6'};
  const UNDO_MS = 10000;
  let app = {get:()=>({}), save:()=>{}, toast:()=>{}};
  let filter = 'unused';
  let undo = null;           // {id, until}
  let unlockedUntil = 0;     // おうちの人の確認が通った時刻（5分有効）

  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clamp = (v,a,b,d) => { v = Math.round(Number(v)); return isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const md = ts => { const d = new Date(ts); return `${d.getMonth()+1}/${d.getDate()}`; };
  const mdhm = ts => { const d = new Date(ts); return `${md(ts)} ${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`; };
  const dayOf = ts => { const d = new Date(ts); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
  const pct = (v,d) => { v = Math.round(Number(v)*10)/10; return isFinite(v) && v >= 0 ? Math.min(100, v) : d; };
  const normMin = (v,d) => Number(v) === -1 ? -1 : clamp(v, 0, 1440, d);
  // 時間の表示：30分／1時間／1時間30分／無制限
  const label = m => m < 0 ? '無制限' : m >= 60 ? `${Math.floor(m/60)}時間${m%60 ? m%60+'分' : ''}` : `${m}分`;
  const bigHTML = m => m < 0 ? '無制限' : m >= 60 && !(m%60) ? `+${m/60}<small>時間</small>` : m >= 60 ? `+${Math.floor(m/60)}<small>時間</small>${m%60}<small>分</small>` : `+${m}<small>分</small>`;
  // 合計：有限の分を足し、無制限は枚数で添える
  const total = a => { const inf = a.filter(t=>t.min<0).length, sum = a.reduce((s,t)=>s+(t.min>0?t.min:0),0);
    return [sum || !inf ? label(sum) : '', inf ? `無制限${inf}枚` : ''].filter(Boolean).join('＋'); };
  const stars = r => '★'.repeat(RARS.indexOf(r)+1);

  function cfg(S){
    const c = (S && S.ticketCfg) || {}, m = c.min || {};
    const min = {}; RARS.forEach(r => min[r] = normMin(m[r], DEF.min[r]));
    const rates = {}, rr = c.rates || {}; RARS.forEach(r => rates[r] = pct(rr[r], DEF.rates[r]));
    // rate: 1回まわしたときに延長券が出る全体の確率（%）
    const rate = Math.round(RARS.reduce((s,r)=>s + BASE[r]*(min[r] ? rates[r] : 0)/100, 0)*10)/10;
    return {on: c.on !== false, rates, rate, min};
  }
  function list(S){ if (!Array.isArray(S.tickets)) S.tickets = []; return S.tickets; }

  /* ---------- ガチャから呼ぶ ---------- */
  function roll(S, r){
    const c = cfg(S);
    if (!c.on || !c.min[r] || Math.random()*100 >= c.rates[r]) return null;
    const t = {id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), r, min: c.min[r], got: Date.now(), used: 0};
    list(S).push(t);
    return t;
  }
  function remove(S, t){ const a = list(S), i = a.indexOf(t); if (i >= 0) a.splice(i, 1); }
  function rateText(S){
    const c = cfg(S);
    if (!c.on || !c.rate) return '';
    return `「スクリーンタイム延長券」が出る確率は1回あたり約${c.rate}%（${RARS.filter(r=>c.min[r]&&c.rates[r]).map(r=>`${r} ${label(c.min[r])}`).join('・')}。時間が長い券ほど出にくい）`;
  }

  /* ---------- 見た目 ---------- */
  const css = `
.tk-badge{--tc:#5b8fc7;position:relative;display:flex;align-items:stretch;width:min(290px,100%);min-height:118px;border-radius:14px;background:var(--tc);color:#fff;box-shadow:0 4px 0 rgba(0,0,0,.18);font-weight:900;text-align:left;overflow:hidden}
.tk-badge.SSR{background:linear-gradient(120deg,#ff5e5e,#ffb84d,#3fbf6b,#3a9ad9,#a45eff)}
.tk-badge.SR{color:#2a1d00}
.tk-badge .stub{width:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border-right:3px dashed rgba(255,255,255,.65);font-size:13px;letter-spacing:.04em}
.tk-badge .stub b{font-size:22px}
.tk-badge .body{flex:1;padding:12px 14px;display:flex;flex-direction:column;justify-content:center;gap:2px}
.tk-badge .ttl{font-size:13px;opacity:.95}
.tk-badge .min{font-size:40px;line-height:1.05}
.tk-badge .min small{font-size:18px}
.tk-badge::before,.tk-badge::after{content:"";position:absolute;left:52px;width:24px;height:24px;border-radius:50%;background:var(--tk-hole,rgba(0,0,0,.55))}
.tk-badge::before{top:-12px}.tk-badge::after{bottom:-12px}
.tk-mini{display:flex;flex-direction:column;align-items:center;justify-content:center;width:64px;height:64px;border-radius:10px;background:var(--tc,#5b8fc7);color:#fff;font-weight:900;line-height:1.1;font-size:11px;text-align:center}
.tk-mini.SSR{background:linear-gradient(120deg,#ff5e5e,#ffb84d,#3fbf6b,#3a9ad9,#a45eff)}.tk-mini.SR{color:#2a1d00}
.tk-mini b{font-size:20px}
#tk-sec{display:flex;flex-direction:column;gap:12px}
#tk-sec .tk-h{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:baseline;justify-content:space-between}
#tk-sec .tk-h h2,#tk-sec .tk-h h3{margin:0}
#tk-sec .tk-sum{font-size:14px;font-weight:700}
#tk-sec .tk-tabs{display:flex;gap:6px;flex-wrap:wrap}
#tk-sec .tk-tabs button{font:inherit;font-size:14px;font-weight:700;padding:6px 12px;border-radius:999px;border:2px solid var(--line,#ccd);background:transparent;color:inherit;cursor:pointer}
#tk-sec .tk-tabs button[aria-pressed="true"]{background:var(--ink,#1d3557);border-color:var(--ink,#1d3557);color:var(--card,var(--paper,#fff))}
.tk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.tk{--tc:#5b8fc7;position:relative;border-radius:14px;border:2px solid var(--line,#ccd);background:var(--card,var(--paper,#fff));color:var(--ink,#1d3557);display:flex;flex-direction:column;overflow:hidden;min-width:0}
.tk .top{display:flex;align-items:stretch}
.tk .stub{width:58px;flex:none;background:var(--tc);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;font-size:11px;padding:8px 0}
.tk.SSR .stub{background:linear-gradient(160deg,#ff5e5e,#ffb84d,#3fbf6b,#3a9ad9,#a45eff)}.tk.SR .stub{color:#2a1d00}
.tk .stub b{font-size:18px}
.tk .info{flex:1;padding:10px 12px;display:flex;flex-direction:column;gap:2px;min-width:0}
.tk .info .t{font-size:12px;font-weight:700;color:var(--muted,var(--sub,#667))}
.tk .info .m{font-size:28px;font-weight:900;line-height:1.1}
.tk .info .m small{font-size:15px}
.tk .info .d{font-size:12px;color:var(--muted,var(--sub,#667))}
.tk .foot{padding:0 12px 12px}
.tk-slide{position:relative;height:52px;border-radius:999px;background:color-mix(in srgb,var(--tc) 18%,var(--card,var(--paper,#fff)));border:2px solid var(--tc);overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:pan-y}
.tk-slide .fill{position:absolute;left:0;top:0;bottom:0;width:0;background:color-mix(in srgb,var(--tc) 45%,transparent)}
.tk-slide .lbl{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding-left:44px;font-size:14px;font-weight:900;color:var(--ink,#1d3557);pointer-events:none;letter-spacing:.04em}
.tk-slide .thumb{position:absolute;left:3px;top:3px;width:42px;height:42px;border-radius:50%;background:var(--tc);color:#fff;display:grid;place-items:center;font-size:18px;font-weight:900;cursor:grab;touch-action:none;box-shadow:0 2px 6px rgba(0,0,0,.25);border:none;padding:0}
.tk.SR .tk-slide .thumb{color:#2a1d00}
.tk-slide .thumb:focus-visible{outline:3px solid var(--ink,#1d3557);outline-offset:2px}
.tk-slide.drag .thumb{cursor:grabbing}
.tk-slide.snap .thumb,.tk-slide.snap .fill{transition:all .25s ease}
.tk.used{background:color-mix(in srgb,var(--line,#ccd) 35%,var(--card,var(--paper,#fff)));border-style:dashed}
.tk.used .stub{filter:grayscale(1);opacity:.55}
.tk.used .info .m{text-decoration:line-through;text-decoration-thickness:3px;opacity:.5}
.tk .stamp{position:absolute;right:12px;top:12px;transform:rotate(-12deg);border:3px solid #d0453a;color:#d0453a;border-radius:8px;padding:2px 8px;font-weight:900;font-size:16px;letter-spacing:.1em;background:color-mix(in srgb,var(--card,var(--paper,#fff)) 70%,transparent)}
.tk .usedat{font-size:13px;font-weight:700;color:#d0453a}
.tk .undo{margin-left:8px;font:inherit;font-size:13px;font-weight:700;border:2px solid currentColor;border-radius:8px;background:transparent;color:var(--ink,#1d3557);padding:2px 10px;cursor:pointer}
.tk.just{animation:tkpop .5s cubic-bezier(.2,1.6,.4,1)}
@keyframes tkpop{from{transform:scale(.9)}}
.tk-empty{font-size:14px;color:var(--muted,var(--sub,#667));padding:8px 0}
.tk-parent{font:inherit;font-size:13px;font-weight:700;background:none;border:none;color:var(--muted,var(--sub,#667));text-decoration:underline;cursor:pointer;padding:4px 0;align-self:flex-start}
#tk-ov{position:fixed;inset:0;z-index:70;background:rgba(10,20,30,.6);display:grid;place-items:center;padding:16px;overflow-y:auto}
#tk-box{width:min(420px,100%);box-sizing:border-box;background:var(--card,var(--paper,#fff));color:var(--ink,#1d3557);border-radius:16px;padding:20px;display:flex;flex-direction:column;gap:12px;font-size:15px;box-shadow:0 10px 40px rgba(0,0,0,.3)}
#tk-box h2{margin:0;font-size:20px}
#tk-box p{margin:0;font-size:13px;color:var(--muted,var(--sub,#667))}
#tk-box label{display:flex;align-items:center;justify-content:space-between;gap:10px;font-weight:700}
#tk-box input[type=number],#tk-box select,#tk-box input[type=password]{font:inherit;font-size:16px;width:7em;padding:6px 8px;border-radius:8px;border:2px solid var(--line,#ccd);background:transparent;color:inherit}
#tk-box input[type=password]{width:100%}
#tk-box .row{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
#tk-box button{font:inherit;font-weight:900;border-radius:10px;padding:8px 14px;border:2px solid var(--line,#ccd);background:transparent;color:inherit;cursor:pointer}
#tk-box button.main{background:#2668a8;border-color:#2668a8;color:#fff}
#tk-box .tk-rrow{display:grid;grid-template-columns:1fr 4.5em auto 7.5em;gap:6px;align-items:center;font-weight:700}
#tk-box .tk-rrow input{width:100%!important;box-sizing:border-box}
#tk-box .tk-rrow select{width:100%!important}
#tk-box .msg{min-height:1.3em;color:#d0453a;font-size:13px;font-weight:700}
#tk-box .used-list{display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto}
#tk-box .used-list div{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px}
#tk-box .used-list button{padding:3px 8px;font-size:12px}
#tk-box fieldset{border:1px solid var(--line,#ccd);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;margin:0}
#tk-box legend{font-weight:900;font-size:14px;padding:0 4px}
@media (prefers-reduced-motion:reduce){.tk.just{animation:none}.tk-slide.snap .thumb,.tk-slide.snap .fill{transition:none}}`;

  function badge(t){
    return `<div class="tk-badge ${t.r}" style="--tc:${COL[t.r]}"><div class="stub"><span>${stars(t.r)}</span><b>${t.r}</b></div>
      <div class="body"><span class="ttl">スクリーンタイム延長券</span><span class="min">${bigHTML(t.min)}</span></div></div>`;
  }
  function mini(t){ return `<div class="tk-mini ${t.r}" style="--tc:${COL[t.r]}"><span>延長券</span><b>${t.min<0?"∞":t.min>=60&&!(t.min%60)?"+"+t.min/60:"+"+t.min}</b><span>${t.min<0?"無制限":t.min>=60&&!(t.min%60)?"時間":"分"}</span></div>`; }

  function card(t){
    const used = !!t.used, canUndo = used && undo && undo.id === t.id && Date.now() < undo.until;
    return `<div class="tk ${t.r} ${used?'used':''} ${canUndo?'just':''}" style="--tc:${COL[t.r]}" data-tk-id="${esc(t.id)}">
      <div class="top"><div class="stub"><span>${stars(t.r)}</span><b>${t.r}</b></div>
        <div class="info"><span class="t">スクリーンタイム延長券</span><span class="m">${bigHTML(t.min)}</span><span class="d">${md(t.got)} にゲット</span></div></div>
      ${used ? `<span class="stamp" aria-hidden="true">${t.ex?'交換済み':'使用済み'}</span>` : ''}
      <div class="foot">${used
        ? `<span class="usedat">${mdhm(t.used)} に${t.ex?'そうびと交換したよ':'使ったよ'}</span>${canUndo?`<button type="button" class="undo" data-tk-undo="${esc(t.id)}">まちがえた！もどす</button>`:''}`
        : `<div class="tk-slide" data-tk-slide="${esc(t.id)}"><div class="fill"></div><span class="lbl">スライドして使う ≫</span>
            <button type="button" class="thumb" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="${label(t.min)}の延長券を使う（右へスライド）">▶</button></div>`}
      </div></div>`;
  }

  function section(S){
    const a = list(S), un = a.filter(t=>!t.used), us = a.filter(t=>t.used);
    const shown = filter==='unused' ? un.slice().sort((x,y)=>y.got-x.got)
                : filter==='used' ? us.slice().sort((x,y)=>y.used-x.used)
                : un.slice().sort((x,y)=>y.got-x.got).concat(us.slice().sort((x,y)=>y.used-x.used));
    const c = cfg(S);
    const empty = filter==='used' ? 'まだ使った券はないよ。' : a.length ? '未使用の券はないよ。ガチャやボス戦でねらおう！' : (c.on && c.rate ? 'ガチャを回すと、ときどき延長券が出るよ！' : 'いまは延長券はお休み中です。');
    return `<section id="tk-sec" aria-label="スクリーンタイム延長券">
      <div class="tk-h"><h2>スクリーンタイム延長券</h2><span class="tk-sum">未使用 <b>${un.length}</b>枚（合計 <b>${esc(total(un))}</b>）・使用済み ${us.length}枚</span></div>
      <div class="tk-tabs" role="group" aria-label="表示する券">${[['unused',`未使用（${un.length}）`],['used',`使用済み（${us.length}）`],['all','ぜんぶ']].map(([k,l])=>`<button type="button" data-tk-filter="${k}" aria-pressed="${filter===k}">${l}</button>`).join('')}</div>
      ${shown.length ? `<div class="tk-grid">${shown.map(card).join('')}</div>` : `<div class="tk-empty">${empty}</div>`}
      <p class="tk-empty" style="padding:0">使うときは、おうちの人に見せてからスライドしてね。右はしまでスライドすると「使用済み」になるよ（まちがえたときは10秒以内なら「もどす」が押せるよ）。</p>
      <button type="button" class="tk-parent" data-tk-parent>延長券の設定（おうちの人）</button>
    </section>`;
  }
  function refresh(){
    const el = document.getElementById('tk-sec'); if (!el) return;
    const y = window.scrollY;
    el.outerHTML = section(app.get());
    window.scrollTo(0, y);
  }

  function reportLine(S){
    const a = list(S); if (!a.length) return '';
    const un = a.filter(t=>!t.used), today = dayOf(Date.now()), ut = a.filter(t=>t.used && !t.ex && dayOf(t.used)===today), ux = a.filter(t=>t.ex && dayOf(t.used)===today);
    return `延長券：未使用 ${un.length}枚（${total(un)}）` + (ut.length ? `、今日使った ${ut.length}枚（${total(ut)}）` : '') + (ux.length ? `、今日そうびと交換 ${ux.length}枚` : '');
  }

  /* ---------- 使う・もどす ---------- */
  function useTicket(id){
    const S = app.get(), t = list(S).find(x=>x.id===id); if (!t || t.used) return;
    t.used = Date.now(); app.save();
    undo = {id, until: Date.now() + UNDO_MS};
    setTimeout(()=>{ if (undo && undo.id===id && Date.now() >= undo.until) { undo = null; refresh(); } }, UNDO_MS + 50);
    if (filter === 'unused') filter = 'all';
    refresh();
    app.toast(`${t.min<0?'無制限':'+'+label(t.min)}の延長券を使ったよ！おうちの人に見せてね`);
  }
  function undoTicket(id){
    const S = app.get(), t = list(S).find(x=>x.id===id);
    if (!t || !undo || undo.id !== id || Date.now() >= undo.until) { refresh(); return; }
    t.used = 0; undo = null; app.save(); refresh();
    app.toast('延長券を未使用にもどしたよ');
  }

  /* ---------- スライダー ---------- */
  let drag = null;
  function setPos(sl, x){
    const th = sl.querySelector('.thumb'), max = sl.clientWidth - th.offsetWidth - 6;
    x = Math.max(0, Math.min(max, x));
    th.style.left = (3 + x) + 'px';
    sl.querySelector('.fill').style.width = (x + th.offsetWidth/2 + 3) + 'px';
    const p = max > 0 ? Math.round(x / max * 100) : 0;
    th.setAttribute('aria-valuenow', p);
    return p;
  }
  function reset(sl){ sl.classList.add('snap'); setPos(sl, 0); sl.querySelector('.fill').style.width = '0'; setTimeout(()=>sl.classList.remove('snap'), 260); }
  function onDown(e){
    const th = e.target.closest('.tk-slide .thumb'); if (!th || (e.button !== undefined && e.button !== 0)) return;
    const sl = th.closest('.tk-slide');
    e.preventDefault();
    try { th.setPointerCapture(e.pointerId); } catch(_){}
    drag = {sl, th, id: e.pointerId, x0: e.clientX - (parseFloat(th.style.left)||3) + 3, p: 0};
    sl.classList.add('drag'); sl.classList.remove('snap');
  }
  function onMove(e){ if (!drag || e.pointerId !== drag.id) return; e.preventDefault(); drag.p = setPos(drag.sl, e.clientX - drag.x0); }
  function onUp(e){
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; d.sl.classList.remove('drag');
    if (e.type === 'pointerup' && d.p >= 96) useTicket(d.sl.dataset.tkSlide);
    else reset(d.sl);
  }
  function onKey(e){
    const th = e.target.closest && e.target.closest('.tk-slide .thumb'); if (!th) return;
    const sl = th.closest('.tk-slide'), max = sl.clientWidth - th.offsetWidth - 6;
    const cur = Number(th.getAttribute('aria-valuenow')) || 0;
    let p = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') p = cur + 25;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'Escape') p = e.key === 'Escape' ? 0 : cur - 25;
    if (p === null) return;
    e.preventDefault();
    p = setPos(sl, max * Math.max(0, Math.min(100, p)) / 100);
    if (p >= 100) useTicket(sl.dataset.tkSlide);
  }

  /* ---------- おうちの人の設定 ---------- */
  function closeOv(){ const o = document.getElementById('tk-ov'); if (o) o.remove(); }
  function overlay(inner){
    closeOv();
    const o = document.createElement('div'); o.id = 'tk-ov'; o.setAttribute('role','dialog'); o.setAttribute('aria-modal','true');
    o.innerHTML = `<div id="tk-box">${inner}</div>`;
    o.addEventListener('click', e=>{ if (e.target === o) closeOv(); });
    o.addEventListener('keydown', e=>{ if (e.key === 'Escape') closeOv(); });
    document.body.appendChild(o); return o;
  }
  /* おうちの人の確認（延長券・追加練習の上限など、おうちの人の設定すべてで使う）
     'open'＝確認いらない（5分以内に確認ずみ／クラウドを使っていない）、'need'＝あいことばが必要、'offline'＝確認できない */
  function parentState(){
    if (Date.now() < unlockedUntil) return 'open';
    const mc = window.manabiCloud, hasCloud = !!document.querySelector('script[src*="cloud.js"]');
    if (!hasCloud || (mc && mc.configured === false)) return 'open';
    return mc && mc.verify ? 'need' : 'offline';
  }
  async function parentCheck(pw){
    const st = parentState();
    if (st === 'open') return true;
    if (st === 'offline') throw new Error('インターネットにつないで、ログインしてからためしてください。');
    try { await window.manabiCloud.verify(pw || ''); unlockedUntil = Date.now() + 5*60*1000; return true; }
    catch(err){ const c = (err && err.code) || '';
      throw new Error(/network/i.test(c) ? 'インターネットにつながっていません。' : /too-many/i.test(c) ? '何度もまちがえたので、しばらく待ってからためしてください。' : 'あいことばがちがいます。'); }
  }
  function openParent(){
    const st = parentState();
    if (st === 'open') return parentForm();
    if (st === 'offline') {
      const o = overlay(`<h2>おうちの人の設定</h2><p>インターネットにつないで、ログインしてから開いてください。</p><div class="row"><button type="button" class="main" data-x>とじる</button></div>`);
      o.querySelector('[data-x]').onclick = closeOv; return;
    }
    const o = overlay(`<h2>おうちの人の設定</h2><p>このIDのあいことば（ログインのパスワード）を入れてください。</p>
      <form id="tk-f"><input type="password" id="tk-pw" autocomplete="current-password" aria-label="あいことば" required>
      <div class="msg" id="tk-msg" aria-live="polite"></div>
      <div class="row"><button type="button" data-x>やめる</button><button type="submit" class="main">ひらく</button></div></form>`);
    o.querySelector('[data-x]').onclick = closeOv;
    o.querySelector('#tk-pw').focus();
    o.querySelector('#tk-f').onsubmit = async e=>{
      e.preventDefault();
      const msg = o.querySelector('#tk-msg'); msg.textContent = 'たしかめています…';
      try { await parentCheck(o.querySelector('#tk-pw').value); parentForm(); }
      catch(err){ msg.textContent = err.message; }
    };
  }
  function parentForm(){
    const S = app.get(), c = cfg(S);
    const used = list(S).filter(t=>t.used && !t.ex).sort((x,y)=>y.used-x.used).slice(0, 20);
    const o = overlay(`<h2>延長券の設定（おうちの人）</h2>
      <form id="tk-cf" style="display:flex;flex-direction:column;gap:12px">
      <label><span>ガチャで延長券を出す</span><input type="checkbox" id="tk-on" ${c.on?'checked':''}></label>
      <fieldset><legend>レア度ごとの延長時間と出やすさ</legend>
        <p>出やすさ＝そのレア度が出たとき、景品が延長券になる割合（%）。いまの設定だと、1回まわして延長券が出る確率は約<b>${c.rate}%</b>です。</p>
        ${RARS.map(r=>`<div class="tk-rrow"><span>${stars(r)} ${r}</span><input type="number" id="tk-r-${r}" min="0" max="100" step="0.5" value="${c.rates[r]}" aria-label="${r}の出やすさ（%）"><span>%</span><select aria-label="${r}の延長時間" id="tk-m-${r}">${(MIN_OPTS.includes(c.min[r])?MIN_OPTS:MIN_OPTS.concat(c.min[r]).sort((a,b)=>(a<0?1e9:a)-(b<0?1e9:b))).map(v=>`<option value="${v}" ${v===c.min[r]?'selected':''}>${v===0?'出さない':label(v)}</option>`).join('')}</select></div>`).join('')}
        <p>「出さない」にしたレア度では延長券は出ません。変えた時間は、これから出る券に使われます（持っている券の時間は変わりません）。</p>
      </fieldset>
      <div class="row"><button type="button" data-x>やめる</button><button type="submit" class="main">保存</button></div></form>
      ${used.length ? `<fieldset><legend>使用済みの券を未使用にもどす</legend><p>まちがえて使ったときだけ、もどしてください。</p>
        <div class="used-list">${used.map(t=>`<div><span>${t.r} ${label(t.min)}（${mdhm(t.used)}に使用）</span><button type="button" data-tk-restore="${esc(t.id)}">もどす</button></div>`).join('')}</div></fieldset>` : ''}`);
    o.querySelector('[data-x]').onclick = closeOv;
    o.querySelector('#tk-cf').onsubmit = e=>{
      e.preventDefault();
      const S2 = app.get(), min = {}, rates = {};
      RARS.forEach(r=>{ min[r] = normMin(o.querySelector('#tk-m-'+r).value, DEF.min[r]); rates[r] = pct(o.querySelector('#tk-r-'+r).value, DEF.rates[r]); });
      S2.ticketCfg = {on: o.querySelector('#tk-on').checked, rates, min};
      app.save(); closeOv(); refresh();
      document.dispatchEvent(new CustomEvent('tickets-config'));
      app.toast('延長券の設定を保存しました');
    };
    o.querySelectorAll('[data-tk-restore]').forEach(b=> b.onclick = ()=>{
      const t = list(app.get()).find(x=>x.id===b.dataset.tkRestore); if (!t) return;
      t.used = 0; app.save(); refresh(); app.toast('未使用にもどしました'); parentForm();
    });
  }

  /* ---------- 起動 ---------- */
  function init(opts){
    app = Object.assign(app, opts || {});
    if (init.done) return; init.done = true;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove, {passive:false});
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onUp);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', e=>{
      const f = e.target.closest('[data-tk-filter]'); if (f) { filter = f.dataset.tkFilter; refresh(); return; }
      const u = e.target.closest('[data-tk-undo]'); if (u) { undoTicket(u.dataset.tkUndo); return; }
      if (e.target.closest('[data-tk-parent]')) openParent();
    });
  }

  window.Tickets = {init, label, total, parentState, parentCheck, roll, remove, badge, mini, section, refresh, rateText, reportLine, cfg, COL};
})();
