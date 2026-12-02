/* =========================================================
   そうび・主人公・ボス戦（小4・中1 共通）
   - ガチャの景品は「そうび」（武器／防具＝たて・あたま・からだ／アクセサリー）。小4・中1で同じリスト
   - 主人公のレベルは「正解した問題の数」(S.totalOk) で上がる。勉強するほど強くなる
   - そうびをつけると、こうげき・まもり・HP が上がる。同じそうびが重なると「強化」(+1〜+5)
   - ボスは10体。1日3回まで挑戦。勝つとコイン、ごくまれにスクリーンタイム延長券（1日1枚まで）
   - データは保存データの S.gear（持っている数）・S.equip（つけているそうび）・S.boss（ボス戦の記録）
     → cloud.js でそのままクラウド同期される
   使い方（各アプリ側）:
     Gear.init({get:()=>S, save, toast, render, coins:n=>…})   起動時に1回
     Gear.migrate(S)              起動時。旧モンスター／鉱物（S.owned）を同じレア度のそうびに引きつぐ
     Gear.draw(S, 'SR')           ガチャ1回ごと → {g, isNew, back}（だぶりは back コインを S.coins に足し済み）
     Gear.undraw(S, g, back)      引き直しで取り消すとき
     Gear.svg(g, size)            そうびの絵
     Gear.section(S)              主人公・ボス・そうび一覧（ガチャ画面に置く）
     Gear.reportLine(S)           おうちの人向けの1行
   ※ そうびの id は「部位の頭文字＋番号＋属性」。リストの並びを変えると id が変わるので、追加は各部位の末尾へ
   ========================================================= */
(function(){
  'use strict';
  const RARS = ['N','R','SR','SSR'];
  const RCOL = {N:'#5b8fc7', R:'#3fa86a', SR:'#d9a21b', SSR:'#c04fd6'};
  const BACK = {N:2, R:4, SR:8, SSR:20};          // だぶりのコイン返し（ガチャのルールと同じ）
  const SLOTS = [
    {k:'w', name:'武器',   stat:'こうげき'},
    {k:'s', name:'たて',   stat:'まもり'},
    {k:'h', name:'あたま', stat:'まもり'},
    {k:'b', name:'からだ', stat:'まもり・HP'},
    {k:'a', name:'アクセサリー', stat:'こうげき・まもり'},
  ];
  const SK = Object.fromEntries(SLOTS.map(s=>[s.k,s]));
  const ELEM = [
    {k:'f', pre:'ほのおの',   name:'ほのお',   c:'#e8503a'},
    {k:'i', pre:'こおりの',   name:'こおり',   c:'#3f9fe0'},
    {k:'t', pre:'かみなりの', name:'かみなり', c:'#e8b820'},
    {k:'g', pre:'かぜの',     name:'かぜ',     c:'#3fae64'},
  ];
  const EK = Object.fromEntries(ELEM.map(e=>[e.k,e]));
  // [部位, レア度, 名前, 絵の形, つよさ, せつめい]  ※各部位 N9・R6・SR3・SSR2 × 属性4 ＝ 80種、5部位で400種
  const BASE = `w|N|きのぼう|club|5|森でひろった、じょうぶな木のぼう。
w|N|えんぴつソード|pencil|6|けずりたての先がするどい。ノートの上では最強。
w|N|じょうぎブレード|ruler|6|30cmのじょうぎの剣。まっすぐ切れる。
w|N|ぶんどきブーメラン|boomer|7|半円の形で、投げると180°回ってもどってくる。
w|N|ショートソード|sword|8|はじめての冒険にぴったりの短い剣。
w|N|こんぼう|club|8|ずっしり重い。ふり回すと風の音がする。
w|N|パチンコ|sling|7|ゴムで小石を飛ばす。ねらいが大事。
w|N|きのゆみ|bow|9|手作りの弓。遠くの敵をねらえる。
w|N|たんけん|dagger|7|小さいけれど、すばやく何回も切りつけられる。
w|R|コンパスランス|spear|16|コンパスの針の形のやり。円をえがくようにつく。
w|R|ロングソード|sword|18|騎士が使う長い剣。
w|R|まほうのつえ|staff|17|先の宝石から、小さな光の玉が飛び出す。
w|R|バトルアックス|axe|20|両手で持つ大きなおの。
w|R|ウォーハンマー|hammer|21|かたいよろいもへこませる、重いハンマー。
w|R|クロスボウ|xbow|19|引き金をひくと、矢が一直線に飛ぶ。
w|SR|だいふでブレード|brush|34|書道の大筆が剣になった。一画で敵をなぎはらう。
w|SR|ドラゴンキラー|great|38|竜のうろこも切りさく大剣。
w|SR|けんじゃのつえ|staff|36|たくさん本を読んだ賢者だけが持てるつえ。
w|SSR|ゆうしゃのつるぎ|great|58|毎日がんばった子だけがぬける、伝説の剣。
w|SSR|ちしきのせいけん|sword|62|学んだことが多いほど、刃が明るく光る聖剣。
s|N|なべのふた|lid|4|台所から借りてきた。意外とじょうぶ。
s|N|きのたて|round|5|木の板を組み合わせた、まるいたて。
s|N|かわのたて|round|6|動物の皮をはった軽いたて。
s|N|ノートのたて|book|5|ぶあついノートをたてにした。ページで受け止める。
s|N|ランドセルシールド|bag|7|6年間使えるじょうぶさで、こうげきを防ぐ。
s|N|バックラー|round|6|小さくて動かしやすいたて。
s|N|どうのたて|kite|8|銅でできた、赤茶色のたて。
s|N|うろこのたて|kite|8|大きな魚のうろこをならべたたて。
s|N|まるいたて|round|7|かどがないので、こうげきを受け流す。
s|R|てつのたて|kite|16|鉄でできた、たよれるたて。
s|R|じしょのたて|book|17|国語辞典ほどの厚さ。どんな言葉のこうげきも受け止める。
s|R|カイトシールド|kite|18|しずくの形の、騎士のたて。
s|R|ミラーシールド|mirror|19|ぴかぴかの表面で、まほうをはね返す。
s|R|タワーシールド|tower|20|体がかくれるほど大きなたて。
s|R|かめのこうら|shell|17|大きなカメのこうら。かたくて軽い。
s|SR|ドラゴンシールド|kite|34|竜のうろこでできたたて。ほのおにも強い。
s|SR|まほうのかがみ|mirror|35|うつった相手のこうげきを弱める、ふしぎな鏡。
s|SR|せいなるたて|tower|37|光の紋章がえがかれた、聖なるたて。
s|SSR|ゆうしゃのたて|kite|56|伝説の勇者が持っていたたて。
s|SSR|はなまるシールド|round|60|大きなはなまるがかかれたたて。がんばりが守ってくれる。
h|N|ぼうし|cap|4|日ざしから頭を守る。
h|N|はちまき|band|4|ぎゅっとしめると、やる気が出る。
h|N|ヘアバンド|hairband|4|前がみをとめて、問題に集中できる。
h|N|かわのぼうし|cap|5|動物の皮でできた、冒険者のぼうし。
h|N|ヘルメット|helmet|6|自転車に乗るときも、冒険のときもかならずかぶる。
h|N|ねこみみ|ears|5|つけると耳がよくなる…気がする。
h|N|コックぼうし|chef|5|料理名人のぼうし。高いほどえらい。
h|N|まじょのぼうし|witch|6|とんがったぼうし。少しだけまほうが使える。
h|N|バンダナ|bandana|5|頭にまくと、海賊みたいでかっこいい。
h|R|てつかぶと|helmet|15|鉄でできたかぶと。
h|R|はかせぼうし|mortar|16|大学を卒業した人がかぶる四角いぼうし。
h|R|つのかぶと|horned|17|2本のつのがついた、勇ましいかぶと。
h|R|ゴーグル|goggles|15|水中でも砂あらしでもよく見える。
h|R|ナイトのかぶと|knight|18|顔まで守る、騎士のかぶと。
h|R|サムライかぶと|samurai|18|大きな前立てがついた、侍のかぶと。
h|SR|ドラゴンヘルム|horned|33|竜の頭の形をしたかぶと。
h|SR|けんじゃのかんむり|crown|35|かしこさがあふれる、賢者のかんむり。
h|SR|ティアラ|tiara|32|宝石がきらめく小さなかんむり。
h|SSR|ゆうしゃのかぶと|knight|55|伝説の勇者のかぶと。羽かざりが光る。
h|SSR|ちえのかんむり|crown|58|世界中の本の知識がつまったかんむり。
b|N|Tシャツ|shirt|4|動きやすいふだん着。
b|N|たいそうふく|shirt|5|運動会でもがんばれる。
b|N|ぬののふく|tunic|4|旅人がよく着ている服。
b|N|かわのよろい|armor|7|動物の皮でできた、軽いよろい。
b|N|はっぴ|happi|5|お祭りで着る服。元気が出る。
b|N|ジャージ|jersey|5|学校の体育で着る。ポケットが便利。
b|N|レインコート|coat|5|雨の日も平気。
b|N|マント|cape|6|風になびくと、ヒーローみたい。
b|N|どうぎ|gi|7|柔道や空手のときに着る、じょうぶな服。
b|R|くさりかたびら|mail|16|小さな鉄の輪をたくさんつないだよろい。
b|R|てつのよろい|armor|19|鉄でできた、がっしりしたよろい。
b|R|まほうのローブ|robe|16|まほう使いが着る、すそが長い服。
b|R|にんじゃしょうぞく|ninja|17|動きやすく、夜の闇にまぎれる。
b|R|はかせのはくい|labcoat|16|実験のときに着る白衣。
b|R|ナイトのよろい|plate|20|騎士が着る、全身のよろい。
b|SR|ドラゴンメイル|plate|35|竜のうろこを使った、最強クラスのよろい。
b|SR|けんじゃのローブ|robe|33|星のししゅうが入った、賢者のローブ。
b|SR|ミスリルアーマー|mail|36|伝説の金属でできた、羽のように軽いよろい。
b|SSR|ゆうしゃのよろい|plate|57|伝説の勇者のよろい。
b|SSR|ほしぞらのマント|cape|55|夜空のように星がまたたくマント。
a|N|おまもり|amulet|4|「がんばれ」の気持ちがこもったおまもり。
a|N|ゆびわ|ring|4|シンプルな銀色のゆびわ。
a|N|ペンダント|pendant|4|首からさげる、小さな石のペンダント。
a|N|うでわ|bracelet|4|ビーズでできたうでわ。
a|N|スニーカー|shoe|5|走るのがはやくなるくつ。
a|N|ベルト|belt|4|ぎゅっとしめると、気合いが入る。
a|N|リボン|ribbon|4|かわいいけれど、ふしぎな力がある。
a|N|バッジ|badge|5|がんばった証のバッジ。
a|N|てぶくろ|glove|5|手を守る、じょうぶなてぶくろ。
a|R|はやてのくつ|shoe|15|風のようにはやく動ける。
a|R|ちからのゆびわ|ring|16|つけると力がわいてくる。
a|R|まもりのペンダント|pendant|15|あぶないときに光って守ってくれる。
a|R|ほしのブローチ|badge|15|星の形のブローチ。
a|R|ぎんのうでどけい|watch|16|時間を大切にする人のための時計。
a|R|まほうのてぶくろ|glove|17|はめると、ふしぎな力がやどる。
a|SR|ドラゴンのキバ|fang|33|竜のキバのお守り。勇気がわいてくる。
a|SR|ぎんがのペンダント|pendant|34|中に小さな銀河がうずまいている。
a|SR|てんしのはね|wing|35|せなかにつけると、体が軽くなる。
a|SSR|ちしきのオーブ|orb|56|学んだことがすべて光となって集まった玉。
a|SSR|ゆうしゃのあかし|medal|58|勇者にだけおくられる金のメダル。`.split('\n').map(l=>{ const [s,r,name,type,pw,desc]=l.split('|'); return {s,r,name,type,pw:+pw,desc}; });

  const LIST = [], BY = {};
  { const idx = {}; BASE.forEach(b=>{ idx[b.s]=(idx[b.s]||0)+1; const n=String(idx[b.s]).padStart(2,'0');
      ELEM.forEach((e,j)=>{ const g = {id:b.s+n+e.k, s:b.s, r:b.r, name:e.pre+b.name, type:b.type, pw:b.pw+[0,1,1,0][j]*(b.r==='N'?0:1), e:e.k, desc:b.desc};
        LIST.push(g); BY[g.id]=g; }); }); }

  /* ---------- ボス ---------- */
  // hp・atk・def は「小4のペース（1日20問正解）で、1体目は1〜2週間・5体目は3〜4か月・10体目は1年半くらい、勉強とそうびを整えてやっと勝てる」くらいに調整（かなりむずかしめ）。中1は問題数が多いぶん早く強くなる。tk はたおしたときに出る延長券のレア度
  const BOSSES = [
    {id:'b1', name:'ねぼすけスライム',     hp:190, atk:78, def:54,  c:'#6cc4e8', tk:'N',  says:'ふわぁ…まだねてたい…'},
    {id:'b2', name:'ケアレスゴブリン',     hp:260, atk:100, def:72,  c:'#7ab04a', tk:'N',  says:'見直しなんてしなくていいって！'},
    {id:'b3', name:'わすれものゴースト',   hp:420, atk:156, def:116,  c:'#b8b0e0', tk:'N',  says:'宿題、家においてきたんじゃない？'},
    {id:'b4', name:'あそびたいデーモン',   hp:650, atk:240, def:180,  c:'#d0503a', tk:'R',  says:'勉強より、ずっと遊んでようぜ！'},
    {id:'b5', name:'なまけゴーレム',       hp:750, atk:276, def:210, c:'#8a7a6a', tk:'R',  says:'明日やればいいじゃないか…'},
    {id:'b6', name:'しゅくだいドラゴン',   hp:880, atk:322, def:248, c:'#3a8a5a', tk:'R',  says:'宿題を山のように積んでやる！'},
    {id:'b7', name:'ひっかけクイズキング', hp:1090, atk:388, def:304, c:'#c8a030', tk:'SR', says:'この問題、ひっかけだと気づけるかな？'},
    {id:'b8', name:'やるきドロボウ',       hp:1290, atk:458, def:360, c:'#5a4a8a', tk:'SR', says:'おまえのやる気、ぬすんでやる！'},
    {id:'b9', name:'テストのあくま',       hp:1460, atk:516, def:406, c:'#8a2a4a', tk:'SR', says:'時間切れまであと1分だぞ！'},
    {id:'b10',name:'まおう サボリーヌ',    hp:1730, atk:608, def:480, c:'#2a1a3a', tk:'SSR',says:'すべての勉強をサボらせてやろう…'},
  ];
  const BOSS_TRIES = 3;        // 1日に挑戦できる回数
  const BOSS_TK_PCT = 5;       // 勝ったときに延長券が出る確率（%）。1日1枚まで

  let app = {get:()=>({}), save:()=>{}, toast:()=>{}, render:()=>{}, coins:()=>{}};
  let ui = {slot:'w', rar:'all', own:false};

  const esc = s => String(s==null?'':s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pick = a => a[Math.floor(Math.random()*a.length)];
  const dayKey = () => { const d=new Date(); return `${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`; };
  function shade(hex,k){const n=parseInt(hex.slice(1),16);let r=n>>16,g=(n>>8)&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(k>0?v+(255-v)*k:v*(1+k))));return '#'+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,'0')).join('');}
  function hash(t){ let h=2166136261; for (const c of t){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }

  function st(S){
    if (!S.gear || typeof S.gear!=='object') S.gear = {};
    if (!S.equip || typeof S.equip!=='object') S.equip = {};
    if (!S.boss || typeof S.boss!=='object') S.boss = {};
    const B = S.boss; if (!B.beat) B.beat = {};
    if (B.day !== dayKey()){ B.day = dayKey(); B.tries = 0; B.tk = 0; }
    return S;
  }

  /* ---------- ガチャから呼ぶ ---------- */
  function draw(S, r){
    st(S);
    const g = pick(LIST.filter(x=>x.r===r));
    const isNew = !S.gear[g.id];
    S.gear[g.id] = (S.gear[g.id]||0) + 1;
    let back = 0; if (!isNew){ back = BACK[r]; S.coins = (S.coins||0) + back; }
    // 部位があいていたら、すぐにつける
    if (!S.equip[g.s]) S.equip[g.s] = g.id;
    return {g, isNew, back};
  }
  function undraw(S, g, back){
    st(S); if (!S.gear[g.id]) return;
    S.gear[g.id]--; if (!S.gear[g.id]){ delete S.gear[g.id]; if (S.equip[g.s]===g.id) delete S.equip[g.s]; }
    if (back) S.coins -= back;
  }
  // 旧モンスター（小4）・旧鉱物（中1）を、同じレア度のそうびに引きつぐ（id の頭文字 n/r/s/x がレア度）
  function migrate(S){
    st(S); if (S.gearMig) return false;
    const RM = {n:'N', r:'R', s:'SR', x:'SSR'};
    let n = 0;
    Object.entries(S.owned||{}).forEach(([id,c])=>{
      const r = RM[id[0]]; if (!r || !(c>0)) return;
      const pool = LIST.filter(x=>x.r===r), g = pool[hash(id+(S.name||''))%pool.length];
      S.gear[g.id] = (S.gear[g.id]||0) + c; n += c;
      if (!S.equip[g.s] || BY[S.equip[g.s]].pw < g.pw) S.equip[g.s] = g.id;
    });
    S.gearMig = 1;
    return n;
  }

  /* ---------- 主人公 ---------- */
  const heroLv = S => Math.min(99, Math.floor(Math.sqrt((S.totalOk||0)/4)) + 1);
  const okFor = l => 4*(l-1)*(l-1);     // そのレベルになるのに必要な正解数
  const plus = (S,g) => Math.min(5, Math.max(0, (S.gear[g.id]||1) - 1));   // 強化（だぶり1つで+1、最大+5）
  const power = (S,g) => Math.round(g.pw * (1 + plus(S,g)*0.1));
  function setBonus(S){
    const cnt = {}; Object.values(S.equip).forEach(id=>{ const g=BY[id]; if (g) cnt[g.e]=(cnt[g.e]||0)+1; });
    const best = Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
    if (!best || best[1] < 3) return null;
    return {e:best[0], n:best[1], pct: best[1]>=5 ? 25 : best[1]>=4 ? 15 : 10};
  }
  function stats(S){
    st(S);
    const lv = heroLv(S), eq = k => BY[S.equip[k]], p = k => eq(k) ? power(S, eq(k)) : 0;
    let atk = 8 + lv*5 + p('w') + Math.round(p('a')*0.6);
    let def = 5 + lv*4 + p('s') + p('h') + Math.round(p('b')*0.7) + Math.round(p('a')*0.4);
    let hp  = 100 + lv*20 + p('b')*3;
    const sb = setBonus(S);
    if (sb){ const k = 1 + sb.pct/100; atk = Math.round(atk*k); def = Math.round(def*k); hp = Math.round(hp*k); }
    return {lv, atk, def, hp, sb, total: Math.round(atk + def + hp/5)};
  }

  /* ---------- 絵 ---------- */
  const SW = (d,w) => `stroke="${d}" stroke-width="${w||2.5}" stroke-linejoin="round" stroke-linecap="round"`;
  const METAL = '#c8d0d8', MD = '#5a6470', WOOD = '#a8743a', WD = '#5a3a1a', SKIN = '#f6d2b0';
  const ICON = {
    club:   (c,l,d)=>`<path d="M30 86 L44 46 Q40 22 56 14 Q74 10 76 28 Q78 44 58 52 L42 90 Z" fill="${WOOD}" ${SW(WD)}/><circle cx="62" cy="26" r="4" fill="${c}"/><circle cx="54" cy="38" r="3" fill="${c}"/>`,
    pencil: (c,l,d)=>`<g transform="rotate(45 50 50)"><rect x="40" y="14" width="20" height="58" fill="${c}" ${SW(d)}/><rect x="40" y="8" width="20" height="10" rx="3" fill="#f0a0b0" ${SW(d)}/><path d="M40 72 L50 94 L60 72 Z" fill="#f2d4a0" ${SW(d)}/><path d="M46 86 L50 94 L54 86 Z" fill="#333"/><line x1="50" y1="18" x2="50" y2="72" stroke="${l}" stroke-width="3"/></g>`,
    ruler:  (c,l,d)=>`<g transform="rotate(45 50 50)"><rect x="40" y="6" width="20" height="74" rx="2" fill="${l}" ${SW(d)}/>${[14,22,30,38,46,54,62,70].map((y,i)=>`<line x1="40" y1="${y}" x2="${i%2?48:52}" y2="${y}" stroke="${d}" stroke-width="2"/>`).join('')}<rect x="44" y="80" width="12" height="14" fill="${WOOD}" ${SW(WD)}/></g>`,
    boomer: (c,l,d)=>`<path d="M14 70 A38 38 0 0 1 86 70 L72 70 A24 24 0 0 0 28 70 Z" fill="${c}" ${SW(d)}/>${[0,30,60,90,120,150,180].map(a=>{const r=a*Math.PI/180;return `<line x1="${50-31*Math.cos(r)}" y1="${70-31*Math.sin(r)}" x2="${50-37*Math.cos(r)}" y2="${70-37*Math.sin(r)}" stroke="${d}" stroke-width="2"/>`;}).join('')}`,
    sword:  (c,l,d)=>`<g transform="rotate(45 50 50)"><path d="M44 66 L44 12 L50 2 L56 12 L56 66 Z" fill="${METAL}" ${SW(MD)}/><line x1="50" y1="8" x2="50" y2="62" stroke="#fff" stroke-width="2"/><rect x="32" y="64" width="36" height="8" rx="3" fill="${c}" ${SW(d)}/><rect x="46" y="72" width="8" height="16" fill="${WOOD}" ${SW(WD)}/><circle cx="50" cy="92" r="5" fill="${c}" ${SW(d)}/></g>`,
    great:  (c,l,d)=>`<g transform="rotate(45 50 50)"><path d="M40 64 L40 10 L50 -2 L60 10 L60 64 Z" fill="${l}" ${SW(d)}/><path d="M50 4 L50 60" stroke="#fff" stroke-width="3"/><path d="M26 62 Q50 72 74 62 L74 70 Q50 80 26 70 Z" fill="#f2c230" ${SW('#8a6a10')}/><circle cx="50" cy="68" r="5" fill="${c}" ${SW(d)}/><rect x="45" y="74" width="10" height="16" fill="${WD}"/><circle cx="50" cy="94" r="5" fill="#f2c230" ${SW('#8a6a10')}/></g>`,
    sling:  (c,l,d)=>`<path d="M50 92 L50 56 M50 56 L30 20 M50 56 L70 20" fill="none" stroke="${WOOD}" stroke-width="9"/><path d="M50 92 L50 56 M50 56 L30 20 M50 56 L70 20" fill="none" stroke="${WD}" stroke-width="2"/><path d="M30 22 Q50 48 70 22" fill="none" stroke="${c}" stroke-width="4"/><circle cx="50" cy="38" r="6" fill="${MD}"/>`,
    bow:    (c,l,d)=>`<path d="M30 8 Q86 50 30 92" fill="none" stroke="${WOOD}" stroke-width="7"/><path d="M30 8 Q86 50 30 92" fill="none" stroke="${c}" stroke-width="2"/><line x1="30" y1="8" x2="30" y2="92" stroke="#eee" stroke-width="2"/><line x1="12" y1="50" x2="84" y2="50" stroke="${WD}" stroke-width="3"/><path d="M84 50 L74 44 L74 56 Z" fill="${METAL}" ${SW(MD,1.5)}/><path d="M12 50 L4 44 M12 50 L4 56" stroke="${c}" stroke-width="3"/>`,
    dagger: (c,l,d)=>`<g transform="rotate(45 50 50)"><path d="M44 56 L44 22 L50 10 L56 22 L56 56 Z" fill="${METAL}" ${SW(MD)}/><rect x="36" y="56" width="28" height="7" rx="3" fill="${c}" ${SW(d)}/><rect x="46" y="63" width="8" height="18" fill="${WD}"/></g>`,
    spear:  (c,l,d)=>`<g transform="rotate(45 50 50)"><rect x="47" y="24" width="6" height="74" fill="${WOOD}" ${SW(WD,2)}/><path d="M50 0 L60 26 L50 22 L40 26 Z" fill="${METAL}" ${SW(MD)}/><circle cx="50" cy="28" r="5" fill="${c}" ${SW(d)}/></g>`,
    staff:  (c,l,d)=>`<g transform="rotate(30 50 50)"><rect x="46" y="30" width="8" height="68" rx="3" fill="${WOOD}" ${SW(WD,2)}/><path d="M50 30 Q34 24 38 10 M50 30 Q66 24 62 10" fill="none" stroke="${WD}" stroke-width="4"/><circle cx="50" cy="16" r="11" fill="${c}" ${SW(d)}/><circle cx="46" cy="12" r="4" fill="#fff" opacity=".8"/></g>`,
    axe:    (c,l,d)=>`<g transform="rotate(30 50 50)"><rect x="46" y="10" width="8" height="86" rx="3" fill="${WOOD}" ${SW(WD,2)}/><path d="M54 14 Q86 12 88 36 Q86 56 54 50 Z M46 14 Q14 12 12 36 Q14 56 46 50 Z" fill="${METAL}" ${SW(MD)}/><rect x="44" y="24" width="12" height="16" fill="${c}" ${SW(d)}/></g>`,
    hammer: (c,l,d)=>`<g transform="rotate(30 50 50)"><rect x="46" y="30" width="8" height="66" rx="3" fill="${WOOD}" ${SW(WD,2)}/><rect x="20" y="8" width="60" height="28" rx="5" fill="${METAL}" ${SW(MD)}/><rect x="40" y="8" width="20" height="28" fill="${c}" ${SW(d)}/></g>`,
    xbow:   (c,l,d)=>`<rect x="44" y="20" width="12" height="72" rx="3" fill="${WOOD}" ${SW(WD,2)}/><path d="M10 40 Q50 18 90 40" fill="none" stroke="${c}" stroke-width="7"/><path d="M10 40 Q50 18 90 40" fill="none" stroke="${d}" stroke-width="2"/><line x1="10" y1="40" x2="50" y2="52" stroke="#eee" stroke-width="2"/><line x1="90" y1="40" x2="50" y2="52" stroke="#eee" stroke-width="2"/><path d="M50 4 L56 16 L44 16 Z" fill="${METAL}" ${SW(MD,1.5)}/>`,
    brush:  (c,l,d)=>`<g transform="rotate(45 50 50)"><rect x="44" y="4" width="12" height="60" rx="3" fill="${c}" ${SW(d)}/><path d="M42 64 L58 64 L60 80 Q50 100 40 80 Z" fill="#222" ${SW('#000')}/><rect x="42" y="60" width="16" height="6" fill="#f2c230"/><path d="M50 82 Q50 92 50 96" stroke="${l}" stroke-width="2"/></g>`,
    lid:    (c,l,d)=>`<ellipse cx="50" cy="56" rx="42" ry="32" fill="${METAL}" ${SW(MD)}/><ellipse cx="50" cy="56" rx="32" ry="22" fill="none" stroke="${MD}" stroke-width="2"/><rect x="38" y="20" width="24" height="12" rx="6" fill="${c}" ${SW(d)}/>`,
    round:  (c,l,d)=>`<circle cx="50" cy="50" r="42" fill="${c}" ${SW(d,3)}/><circle cx="50" cy="50" r="30" fill="${l}" ${SW(d,2)}/><circle cx="50" cy="50" r="10" fill="${METAL}" ${SW(MD)}/>${[0,90,180,270].map(a=>{const r=a*Math.PI/180;return `<circle cx="${50+36*Math.cos(r)}" cy="${50+36*Math.sin(r)}" r="3" fill="${METAL}"/>`;}).join('')}`,
    kite:   (c,l,d)=>`<path d="M14 14 L86 14 L86 46 Q86 78 50 94 Q14 78 14 46 Z" fill="${c}" ${SW(d,3)}/><path d="M24 22 L76 22 L76 46 Q76 70 50 84 Q24 70 24 46 Z" fill="${l}" opacity=".5"/><path d="M50 22 L50 84 M24 44 L76 44" stroke="${d}" stroke-width="4"/>`,
    book:   (c,l,d)=>`<rect x="16" y="10" width="68" height="80" rx="4" fill="${c}" ${SW(d,3)}/><rect x="24" y="10" width="6" height="80" fill="${d}"/><rect x="38" y="26" width="38" height="16" rx="2" fill="#fff" opacity=".85"/><path d="M84 14 L90 18 L90 92 L22 92 L16 90" fill="none" stroke="${d}" stroke-width="3"/>`,
    bag:    (c,l,d)=>`<path d="M22 24 Q22 12 34 12 L66 12 Q78 12 78 24 L80 86 Q80 92 74 92 L26 92 Q20 92 20 86 Z" fill="${c}" ${SW(d,3)}/><path d="M22 24 Q50 40 78 24 L78 50 Q50 62 22 50 Z" fill="${l}" ${SW(d,2)}/><rect x="44" y="50" width="12" height="10" rx="2" fill="#f2c230" ${SW('#8a6a10',2)}/>`,
    tower:  (c,l,d)=>`<rect x="18" y="6" width="64" height="88" rx="8" fill="${c}" ${SW(d,3)}/><rect x="26" y="14" width="48" height="72" rx="4" fill="${l}" opacity=".45"/><path d="M50 24 L50 76 M34 42 L66 42" stroke="#f2c230" stroke-width="7"/><path d="M50 24 L50 76 M34 42 L66 42" stroke="#8a6a10" stroke-width="1.5"/>`,
    shell:  (c,l,d)=>`<ellipse cx="50" cy="52" rx="42" ry="36" fill="${c}" ${SW(d,3)}/><path d="M50 22 L70 36 L66 60 L50 70 L34 60 L30 36 Z" fill="${l}" ${SW(d,2)}/><path d="M50 22 L50 16 M70 36 L86 30 M66 60 L80 72 M50 70 L50 86 M34 60 L20 72 M30 36 L14 30" stroke="${d}" stroke-width="2"/>`,
    mirror: (c,l,d)=>`<circle cx="50" cy="50" r="42" fill="${c}" ${SW(d,3)}/><circle cx="50" cy="50" r="32" fill="#e8f4ff" ${SW(d,2)}/><path d="M32 40 L44 28 M34 54 L58 30" stroke="#fff" stroke-width="5"/>`,
    cap:    (c,l,d)=>`<path d="M18 62 Q18 22 50 22 Q82 22 82 62 Z" fill="${c}" ${SW(d,3)}/><path d="M50 62 L96 70 Q90 78 50 72 Z" fill="${d}" ${SW(d,2)}/><circle cx="50" cy="22" r="5" fill="${l}" ${SW(d,2)}/><path d="M50 26 L50 60" stroke="${l}" stroke-width="2"/>`,
    band:   (c,l,d)=>`<path d="M12 48 Q50 36 88 48 L88 62 Q50 50 12 62 Z" fill="#fff" ${SW(d,2.5)}/><circle cx="50" cy="51" r="7" fill="${c}"/><path d="M86 52 L98 44 L96 58 Z M86 56 L96 70 L84 68 Z" fill="#fff" ${SW(d,2)}/>`,
    hairband:(c,l,d)=>`<path d="M14 70 Q14 22 50 22 Q86 22 86 70" fill="none" stroke="${c}" stroke-width="10"/><path d="M14 70 Q14 22 50 22 Q86 22 86 70" fill="none" stroke="${d}" stroke-width="2"/><circle cx="72" cy="30" r="8" fill="${l}" ${SW(d,2)}/>`,
    helmet: (c,l,d)=>`<path d="M14 66 Q14 16 50 16 Q86 16 86 66 Z" fill="${c}" ${SW(d,3)}/><rect x="10" y="62" width="80" height="10" rx="4" fill="${d}"/><path d="M50 16 L50 62" stroke="${l}" stroke-width="5"/><path d="M28 34 Q34 24 44 22" stroke="#fff" stroke-width="4" opacity=".7"/>`,
    ears:   (c,l,d)=>`<path d="M12 70 Q12 34 50 34 Q88 34 88 70" fill="none" stroke="${d}" stroke-width="7"/><path d="M18 52 L22 12 L46 38 Z M82 52 L78 12 L54 38 Z" fill="${c}" ${SW(d,3)}/><path d="M24 42 L26 22 L38 36 Z M76 42 L74 22 L62 36 Z" fill="#f8b8c8"/>`,
    chef:   (c,l,d)=>`<rect x="26" y="52" width="48" height="22" fill="#fff" ${SW('#889',2.5)}/><path d="M26 54 Q8 50 14 30 Q20 14 36 22 Q42 6 58 12 Q72 6 80 22 Q96 26 88 46 Q84 56 74 54 Z" fill="#fff" ${SW('#889',2.5)}/><rect x="26" y="62" width="48" height="5" fill="${c}"/>`,
    witch:  (c,l,d)=>`<path d="M8 76 Q50 62 92 76 Q50 90 8 76 Z" fill="${d}" ${SW(d,2)}/><path d="M28 72 L54 6 Q60 4 60 12 L72 72 Z" fill="${c}" ${SW(d,3)}/><rect x="30" y="58" width="42" height="9" fill="#f2c230"/>`,
    bandana:(c,l,d)=>`<path d="M14 64 Q14 24 50 24 Q86 24 86 64 Z" fill="${c}" ${SW(d,3)}/>${[[30,40],[50,34],[70,42],[40,54],[62,56]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3.5" fill="#fff"/>`).join('')}<path d="M84 58 L98 70 L88 78 Z M84 58 L94 84 L82 80 Z" fill="${c}" ${SW(d,2)}/>`,
    mortar: (c,l,d)=>`<path d="M50 14 L96 32 L50 50 L4 32 Z" fill="#2a2a3a" ${SW('#000',2.5)}/><path d="M26 42 L26 66 Q50 80 74 66 L74 42 L50 52 Z" fill="#2a2a3a" ${SW('#000',2.5)}/><path d="M50 32 L84 40 L84 70" fill="none" stroke="${c}" stroke-width="3"/><circle cx="84" cy="74" r="5" fill="${c}"/>`,
    horned: (c,l,d)=>`<path d="M16 68 Q16 22 50 22 Q84 22 84 68 Z" fill="${c}" ${SW(d,3)}/><path d="M22 40 Q4 26 10 6 Q22 22 32 30 Z M78 40 Q96 26 90 6 Q78 22 68 30 Z" fill="#f4ecd8" ${SW('#8a7a5a',2.5)}/><rect x="12" y="64" width="76" height="10" rx="4" fill="${d}"/><circle cx="50" cy="44" r="7" fill="${l}" ${SW(d,2)}/>`,
    goggles:(c,l,d)=>`<path d="M6 52 L94 52" stroke="#333" stroke-width="8"/><circle cx="32" cy="52" r="18" fill="#bfe8ff" ${SW(c,7)}/><circle cx="68" cy="52" r="18" fill="#bfe8ff" ${SW(c,7)}/><path d="M24 46 L32 40 M60 46 L68 40" stroke="#fff" stroke-width="4"/>`,
    knight: (c,l,d)=>`<path d="M18 86 L18 40 Q18 10 50 10 Q82 10 82 40 L82 86 Z" fill="${METAL}" ${SW(MD,3)}/><rect x="26" y="42" width="48" height="8" rx="2" fill="#2a2a3a"/><path d="M50 50 L50 82 M38 60 L38 76 M62 60 L62 76" stroke="${MD}" stroke-width="3"/><path d="M50 10 Q58 -4 76 4 Q66 10 58 14 Z" fill="${c}" ${SW(d,2)}/>`,
    samurai:(c,l,d)=>`<path d="M10 76 Q20 30 50 30 Q80 30 90 76 L76 70 Q50 60 24 70 Z" fill="${c}" ${SW(d,3)}/><path d="M50 32 L26 4 L38 32 Z M50 32 L74 4 L62 32 Z" fill="#f2c230" ${SW('#8a6a10',2)}/><circle cx="50" cy="40" r="6" fill="#f2c230" ${SW('#8a6a10',2)}/><path d="M18 64 Q50 52 82 64" stroke="${l}" stroke-width="3" fill="none"/>`,
    crown:  (c,l,d)=>`<path d="M12 78 L12 30 L32 50 L50 18 L68 50 L88 30 L88 78 Z" fill="#f2c230" ${SW('#8a6a10',3)}/><rect x="12" y="66" width="76" height="12" fill="#e0a820" ${SW('#8a6a10',2)}/><circle cx="50" cy="56" r="7" fill="${c}" ${SW(d,2)}/><circle cx="28" cy="60" r="4" fill="${l}"/><circle cx="72" cy="60" r="4" fill="${l}"/>`,
    tiara:  (c,l,d)=>`<path d="M8 74 Q50 54 92 74" fill="none" stroke="#d8dce4" stroke-width="7"/><path d="M28 64 L36 42 L44 60 L50 26 L56 60 L64 42 L72 64" fill="none" stroke="#d8dce4" stroke-width="5"/><path d="M50 26 L56 38 L50 50 L44 38 Z" fill="${c}" ${SW(d,2)}/><circle cx="36" cy="44" r="4" fill="${l}"/><circle cx="64" cy="44" r="4" fill="${l}"/>`,
    shirt:  (c,l,d)=>`<path d="M34 12 L14 22 L6 44 L22 50 L24 90 L76 90 L78 50 L94 44 L86 22 L66 12 Q50 24 34 12 Z" fill="${c}" ${SW(d,3)}/><path d="M36 50 L64 50" stroke="${l}" stroke-width="6"/>`,
    tunic:  (c,l,d)=>`<path d="M34 12 L16 20 L10 50 L24 52 L22 92 L78 92 L76 52 L90 50 L84 20 L66 12 Q50 22 34 12 Z" fill="${c}" ${SW(d,3)}/><rect x="22" y="58" width="56" height="8" fill="${WOOD}"/><rect x="46" y="57" width="8" height="10" fill="#f2c230"/>`,
    armor:  (c,l,d)=>`<path d="M30 10 L14 22 L10 48 L24 50 L26 90 L74 90 L76 50 L90 48 L86 22 L70 10 L50 22 Z" fill="${c}" ${SW(d,3)}/><path d="M30 30 L50 40 L70 30 L70 66 L50 76 L30 66 Z" fill="${l}" ${SW(d,2)}/><path d="M30 50 L70 50" stroke="${d}" stroke-width="2"/>`,
    happi:  (c,l,d)=>`<path d="M30 10 L10 22 L6 52 L22 54 L22 92 L78 92 L78 54 L94 52 L90 22 L70 10 L56 30 L56 92 M44 92 L44 30 Z" fill="${c}" ${SW(d,3)}/><path d="M44 30 L30 10 M56 30 L70 10" stroke="#fff" stroke-width="5"/><rect x="22" y="80" width="56" height="6" fill="#fff" opacity=".8"/>`,
    jersey: (c,l,d)=>`<path d="M34 10 L12 22 L8 88 L26 88 L28 50 L30 92 L70 92 L72 50 L74 88 L92 88 L88 22 L66 10 L50 14 Z" fill="${c}" ${SW(d,3)}/><path d="M50 14 L50 92" stroke="#fff" stroke-width="3"/><path d="M14 30 L10 86 M86 30 L90 86" stroke="#fff" stroke-width="4"/>`,
    coat:   (c,l,d)=>`<path d="M36 8 L16 18 Q50 2 84 18 L64 8 Z" fill="${c}"/><path d="M34 10 L16 20 L8 56 L22 58 L18 94 L82 94 L78 58 L92 56 L84 20 L66 10 Q50 16 34 10 Z" fill="${c}" ${SW(d,3)}/>${[34,50,66].map(y=>`<circle cx="50" cy="${y}" r="3" fill="${d}"/>`).join('')}`,
    cape:   (c,l,d)=>`<path d="M32 14 Q50 22 68 14 L86 90 Q50 98 14 90 Z" fill="${c}" ${SW(d,3)}/><path d="M32 14 Q50 26 68 14 L66 24 Q50 34 34 24 Z" fill="${d}"/><circle cx="50" cy="22" r="5" fill="#f2c230" ${SW('#8a6a10',2)}/><path d="M40 40 Q36 70 30 88 M60 40 Q64 70 70 88" stroke="${l}" stroke-width="3" fill="none"/>`,
    gi:     (c,l,d)=>`<path d="M34 10 L12 22 L6 50 L22 52 L24 90 L76 90 L78 52 L94 50 L88 22 L66 10 L50 48 Z" fill="#fff" ${SW('#99a',3)}/><path d="M34 10 L50 48 L66 10" fill="none" stroke="#99a" stroke-width="3"/><rect x="22" y="56" width="56" height="9" fill="${c}" ${SW(d,2)}/>`,
    mail:   (c,l,d)=>`<path d="M30 10 L12 22 L8 52 L24 54 L24 90 L76 90 L76 54 L92 52 L88 22 L70 10 L50 20 Z" fill="${METAL}" ${SW(MD,3)}/>${[30,40,50,60,70,80].map(y=>`<path d="M24 ${y} Q30 ${y+5} 36 ${y} Q42 ${y+5} 48 ${y} Q54 ${y+5} 60 ${y} Q66 ${y+5} 72 ${y}" fill="none" stroke="${MD}" stroke-width="1.5"/>`).join('')}<rect x="24" y="56" width="52" height="7" fill="${c}"/>`,
    robe:   (c,l,d)=>`<path d="M34 8 L16 20 L6 60 L22 62 L16 96 L84 96 L78 62 L94 60 L84 20 L66 8 Q50 18 34 8 Z" fill="${c}" ${SW(d,3)}/><path d="M50 18 L50 96" stroke="#f2c230" stroke-width="4"/><path d="M28 80 L30 84 L34 84 L31 87 L32 91 L28 88 L24 91 L25 87 L22 84 L26 84 Z M70 40 L72 44 L76 44 L73 47 L74 51 L70 48 L66 51 L67 47 L64 44 L68 44 Z" fill="#f2c230"/>`,
    ninja:  (c,l,d)=>`<path d="M34 10 L12 22 L6 50 L22 52 L24 90 L76 90 L78 52 L94 50 L88 22 L66 10 L50 30 Z" fill="#2a2a38" ${SW('#000',3)}/><rect x="22" y="56" width="56" height="8" fill="${c}"/><path d="M34 10 L50 30 L66 10" fill="none" stroke="${c}" stroke-width="3"/>`,
    labcoat:(c,l,d)=>`<path d="M34 8 L12 20 L6 56 L22 58 L20 94 L80 94 L78 58 L94 56 L88 20 L66 8 L56 40 L44 40 Z" fill="#fff" ${SW('#99a',3)}/><path d="M44 40 L44 94 M56 40 L56 94" stroke="#99a" stroke-width="2"/><rect x="62" y="50" width="12" height="12" fill="#fff" ${SW('#99a',2)}/><rect x="65" y="44" width="3" height="12" fill="${c}"/>`,
    plate:  (c,l,d)=>`<path d="M28 8 L8 22 L8 50 L24 52 L26 92 L74 92 L76 52 L92 50 L92 22 L72 8 L50 18 Z" fill="${METAL}" ${SW(MD,3)}/><path d="M8 22 L24 30 L24 52 M92 22 L76 30 L76 52" fill="none" stroke="${MD}" stroke-width="2"/><path d="M34 28 L50 36 L66 28 L66 62 L50 70 L34 62 Z" fill="${c}" ${SW(d,2)}/><circle cx="50" cy="48" r="7" fill="#f2c230" ${SW('#8a6a10',2)}/><path d="M28 78 L72 78" stroke="${MD}" stroke-width="2"/>`,
    amulet: (c,l,d)=>`<path d="M30 20 L70 20 L72 88 L28 88 Z" fill="${c}" ${SW(d,3)}/><path d="M50 20 Q50 4 40 4 M50 20 Q50 4 60 4" fill="none" stroke="#f2c230" stroke-width="3"/><rect x="36" y="34" width="28" height="36" fill="#fff" opacity=".8"/><path d="M50 40 L50 64 M42 48 L58 48" stroke="${d}" stroke-width="3"/>`,
    ring:   (c,l,d)=>`<circle cx="50" cy="60" r="28" fill="none" stroke="#d8dce4" stroke-width="9"/><circle cx="50" cy="60" r="28" fill="none" stroke="#8a90a0" stroke-width="2"/><path d="M36 30 L64 30 L58 20 L42 20 Z" fill="${c}" ${SW(d,2)}/><path d="M42 20 L50 30 L58 20" stroke="${l}" stroke-width="2" fill="none"/>`,
    pendant:(c,l,d)=>`<path d="M18 10 Q50 60 82 10" fill="none" stroke="#f2c230" stroke-width="3"/><path d="M50 44 L68 62 L50 92 L32 62 Z" fill="${c}" ${SW(d,3)}/><path d="M50 44 L50 92 M32 62 L68 62" stroke="${l}" stroke-width="2"/>`,
    bracelet:(c,l,d)=>`<ellipse cx="50" cy="54" rx="38" ry="24" fill="none" stroke="${d}" stroke-width="3"/>${[0,40,80,120,160,200,240,280,320].map((a,i)=>{const r=a*Math.PI/180;return `<circle cx="${50+38*Math.cos(r)}" cy="${54+24*Math.sin(r)}" r="7" fill="${i%2?c:l}" ${SW(d,1.5)}/>`;}).join('')}`,
    shoe:   (c,l,d)=>`<path d="M14 40 L40 40 L46 60 L86 64 Q96 66 94 80 L14 80 Z" fill="${c}" ${SW(d,3)}/><rect x="12" y="78" width="84" height="10" rx="4" fill="#fff" ${SW(d,2)}/><path d="M32 46 L44 46 M34 54 L46 54" stroke="#fff" stroke-width="3"/><path d="M60 72 L82 72" stroke="${l}" stroke-width="4"/>`,
    belt:   (c,l,d)=>`<rect x="4" y="40" width="92" height="20" rx="4" fill="${WOOD}" ${SW(WD,2.5)}/><rect x="36" y="34" width="28" height="32" rx="4" fill="#f2c230" ${SW('#8a6a10',3)}/><rect x="44" y="42" width="12" height="16" fill="${c}"/>`,
    ribbon: (c,l,d)=>`<path d="M50 50 L14 26 L18 74 Z M50 50 L86 26 L82 74 Z" fill="${c}" ${SW(d,3)}/><path d="M46 54 L34 92 L44 86 L50 94 L52 56 Z M54 54 L66 92 L56 86" fill="${c}" ${SW(d,2)}/><circle cx="50" cy="50" r="9" fill="${l}" ${SW(d,2.5)}/>`,
    badge:  (c,l,d)=>`<path d="M36 52 L28 94 L42 86 L50 96 L52 54 Z M64 52 L72 94 L58 86" fill="${c}" ${SW(d,2)}/><polygon points="50,6 60,30 86,30 66,46 74,72 50,56 26,72 34,46 14,30 40,30" fill="#f2c230" ${SW('#8a6a10',2.5)}/><circle cx="50" cy="40" r="8" fill="${l}"/>`,
    glove:  (c,l,d)=>`<path d="M26 92 L26 46 Q22 30 32 30 L34 50 L34 18 Q34 10 41 10 Q48 10 48 18 L48 46 L50 14 Q50 6 57 6 Q64 6 64 14 L62 46 L66 22 Q68 14 74 16 Q80 18 78 26 L74 60 Q72 74 70 92 Z" fill="${c}" ${SW(d,3)}/><rect x="24" y="80" width="48" height="12" fill="${l}" ${SW(d,2)}/>`,
    watch:  (c,l,d)=>`<rect x="36" y="4" width="28" height="92" rx="6" fill="${c}" ${SW(d,2.5)}/><circle cx="50" cy="50" r="24" fill="#e0e4ea" ${SW('#8a90a0',3)}/><circle cx="50" cy="50" r="18" fill="#fff"/><path d="M50 50 L50 36 M50 50 L60 54" stroke="#333" stroke-width="3"/>`,
    fang:   (c,l,d)=>`<path d="M20 14 Q50 30 80 14" fill="none" stroke="${WD}" stroke-width="3"/><path d="M36 22 Q50 34 64 22 Q66 60 50 94 Q34 60 36 22 Z" fill="#f8f4e8" ${SW('#8a7a5a',3)}/><path d="M44 36 Q46 60 50 80" stroke="${c}" stroke-width="3" fill="none"/><circle cx="50" cy="28" r="5" fill="${c}"/>`,
    wing:   (c,l,d)=>`<path d="M50 30 Q20 8 6 26 Q20 30 16 42 Q28 42 26 54 Q38 52 40 64 Q50 56 50 30 Z M50 30 Q80 8 94 26 Q80 30 84 42 Q72 42 74 54 Q62 52 60 64 Q50 56 50 30 Z" fill="#fff" ${SW('#99a',2.5)}/><path d="M30 28 Q38 34 42 44 M70 28 Q62 34 58 44" stroke="${l}" stroke-width="3" fill="none"/><circle cx="50" cy="40" r="6" fill="${c}"/>`,
    orb:    (c,l,d)=>`<path d="M26 86 L74 86 L66 72 L34 72 Z" fill="#f2c230" ${SW('#8a6a10',2.5)}/><circle cx="50" cy="44" r="32" fill="${c}" ${SW(d,3)}/><circle cx="50" cy="44" r="22" fill="${l}" opacity=".6"/><circle cx="40" cy="32" r="8" fill="#fff" opacity=".85"/>`,
    medal:  (c,l,d)=>`<path d="M30 4 L42 46 L50 40 L58 46 L70 4 L58 4 L50 30 L42 4 Z" fill="${c}" ${SW(d,2)}/><circle cx="50" cy="66" r="28" fill="#f2c230" ${SW('#8a6a10',3)}/><circle cx="50" cy="66" r="20" fill="#ffe27a"/><polygon points="50,52 54,62 64,62 56,68 59,78 50,72 41,78 44,68 36,62 46,62" fill="#e0a820"/>`,
  };
  function iconG(g){
    const c = EK[g.e].c, l = shade(c,.55), d = shade(c,-.45);
    return (ICON[g.type] || ICON.round)(c, l, d);
  }
  function svg(g, size){
    const sp = g.r==='SSR' ? `<path d="M84 6 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z M12 76 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#fff6b0" stroke="#d9a21b" stroke-width="1"/>`
           : g.r==='SR' ? `<path d="M84 6 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3z" fill="#fff6b0" stroke="#d9a21b" stroke-width="1"/>` : '';
    return `<svg class="gr-ico" width="${size||64}" height="${size||64}" style="width:${size||64}px;height:${size||64}px;flex:none;overflow:hidden" viewBox="0 0 100 100" aria-hidden="true">${iconG(g)}${sp}</svg>`;
  }
  // 主人公（つけているそうびが絵に出る）
  function heroSVG(S, size){
    st(S);
    const eq = k => BY[S.equip[k]];
    const w = eq('w'), s = eq('s'), h = eq('h'), b = eq('b'), a = eq('a');
    const bc = b ? EK[b.e].c : '#5b8fc7', bd = shade(bc,-.45), bl = shade(bc,.5);
    const sb = setBonus(S), aura = sb ? EK[sb.e].c : null;
    const nest = (g, x, y, sz, rot) => g ? `<g transform="translate(${x} ${y}) rotate(${rot||0} ${sz/2} ${sz/2}) scale(${sz/100})">${iconG(g)}</g>` : '';
    const robe = b && (b.type==='robe' || b.type==='labcoat' || b.type==='coat');
    const cape = b && b.type==='cape';
    return `<svg width="${size||160}" height="${Math.round((size||160)*1.15)}" viewBox="0 0 160 184" aria-hidden="true">
      ${aura?`<ellipse cx="80" cy="100" rx="70" ry="80" fill="${aura}" opacity=".18"/><ellipse cx="80" cy="100" rx="56" ry="66" fill="${aura}" opacity=".14"/>`:''}
      <ellipse cx="80" cy="176" rx="44" ry="6" fill="#000" opacity=".15"/>
      ${cape?`<path d="M54 86 L34 170 Q80 180 126 170 L106 86 Z" fill="${bc}" stroke="${bd}" stroke-width="3" stroke-linejoin="round"/>`:''}
      ${nest(w, 96, 54, 70, 0)}
      <path d="M64 140 L62 170 L76 170 L78 142 Z M96 140 L98 170 L84 170 L82 142 Z" fill="#3a4a6a" stroke="#1a2440" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M58 170 L78 170 L78 176 L56 176 Z M102 170 L82 170 L82 176 L104 176 Z" fill="#5a3a1a"/>
      <path d="M56 90 Q80 82 104 90 L${robe?110:104} ${robe?166:144} L${robe?50:56} ${robe?166:144} Z" fill="${cape?'#f4f4f8':bc}" stroke="${cape?'#99a':bd}" stroke-width="3" stroke-linejoin="round"/>
      ${b && (b.type==='armor'||b.type==='plate'||b.type==='mail')?`<path d="M66 98 L80 104 L94 98 L94 126 L80 132 L66 126 Z" fill="${bl}" stroke="${bd}" stroke-width="2"/><path d="M50 88 Q58 80 66 92 L60 104 Q50 100 50 88 Z M110 88 Q102 80 94 92 L100 104 Q110 100 110 88 Z" fill="${b.type==='armor'?bl:'#c8d0d8'}" stroke="${bd}" stroke-width="2"/>`:''}
      <path d="M56 94 L44 128" stroke="${cape?'#f4f4f8':bc}" stroke-width="13" stroke-linecap="round"/><path d="M104 94 L116 122" stroke="${cape?'#f4f4f8':bc}" stroke-width="13" stroke-linecap="round"/>
      <circle cx="44" cy="130" r="7" fill="${SKIN}" stroke="#8a5a3a" stroke-width="2"/><circle cx="116" cy="124" r="7" fill="${SKIN}" stroke="#8a5a3a" stroke-width="2"/>
      <circle cx="80" cy="58" r="30" fill="${SKIN}" stroke="#8a5a3a" stroke-width="2.5"/>
      <path d="M50 54 Q50 26 80 26 Q110 26 110 54 Q100 40 86 42 Q78 34 70 42 Q58 40 50 54 Z" fill="#3a2a1a"/>
      <circle cx="70" cy="62" r="4" fill="#222"/><circle cx="90" cy="62" r="4" fill="#222"/><circle cx="71.5" cy="60.5" r="1.4" fill="#fff"/><circle cx="91.5" cy="60.5" r="1.4" fill="#fff"/>
      <path d="M72 74 Q80 80 88 74" fill="none" stroke="#8a3a2a" stroke-width="2.5" stroke-linecap="round"/>
      <ellipse cx="62" cy="70" rx="5" ry="3" fill="#ff8fa3" opacity=".6"/><ellipse cx="98" cy="70" rx="5" ry="3" fill="#ff8fa3" opacity=".6"/>
      ${h ? nest(h, 44, h.type==='goggles'||h.type==='band'||h.type==='hairband'||h.type==='bandana'?14:4, 72, 0) : ''}
      ${a ? nest(a, 70, 92, 22, 0) : ''}
      ${nest(s, 10, 100, 58, 0)}
    </svg>`;
  }
  function bossSVG(bo, size, hurt){
    const c = bo.c, d = shade(c,-.5), l = shade(c,.4), n = +bo.id.slice(1);
    const horns = n>=4 ? `<path d="M46 40 Q30 14 40 4 Q48 22 60 32 Z M114 40 Q130 14 120 4 Q112 22 100 32 Z" fill="#f4ecd8" stroke="#6a5a3a" stroke-width="2.5" stroke-linejoin="round"/>` : '';
    const wings = n>=6 ? `<path d="M36 80 Q4 50 8 96 Q20 86 26 104 Q32 92 40 108 Z M124 80 Q156 50 152 96 Q140 86 134 104 Q128 92 120 108 Z" fill="${d}" stroke="#000" stroke-width="2" stroke-linejoin="round" opacity=".9"/>` : '';
    const crown = n>=10 ? `<path d="M56 30 L56 12 L68 22 L80 6 L92 22 L104 12 L104 30 Z" fill="#f2c230" stroke="#8a6a10" stroke-width="2.5" stroke-linejoin="round"/>` : '';
    const body = n<=1 ? `<path d="M20 150 Q16 60 80 50 Q144 60 140 150 Z" fill="${c}" stroke="${d}" stroke-width="3"/>`
      : n===3 ? `<path d="M30 150 Q24 50 80 40 Q136 50 130 150 L116 136 L104 150 L92 136 L80 150 L68 136 L56 150 L44 136 Z" fill="${c}" stroke="${d}" stroke-width="3" stroke-linejoin="round" opacity=".92"/>`
      : `<path d="M30 152 Q22 58 80 40 Q138 58 130 152 Z" fill="${c}" stroke="${d}" stroke-width="3"/><path d="M50 150 L50 168 L70 168 L70 150 M90 150 L90 168 L110 168 L110 150" fill="${c}" stroke="${d}" stroke-width="3"/>`;
    const eyes = hurt ? `<path d="M56 84 L70 94 M70 84 L56 94 M90 84 L104 94 M104 84 L90 94" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
      : `<path d="M52 80 L72 88" stroke="${d}" stroke-width="4" stroke-linecap="round"/><path d="M108 80 L88 88" stroke="${d}" stroke-width="4" stroke-linecap="round"/><circle cx="64" cy="94" r="8" fill="#fff"/><circle cx="96" cy="94" r="8" fill="#fff"/><circle cx="66" cy="95" r="4" fill="${n>=7?'#e03030':'#222'}"/><circle cx="94" cy="95" r="4" fill="${n>=7?'#e03030':'#222'}"/>`;
    return `<svg width="${size||160}" height="${Math.round((size||160)*1.1)}" viewBox="0 0 160 176" aria-hidden="true">${wings}${body}${horns}${crown}
      <ellipse cx="80" cy="120" rx="30" ry="20" fill="${l}" opacity=".5"/>${eyes}
      <path d="M62 116 Q80 128 98 116 L94 124 L88 118 L80 126 L72 118 L66 124 Z" fill="#fff" stroke="${d}" stroke-width="2" stroke-linejoin="round"/></svg>`;
  }

  /* ---------- ボス戦 ---------- */
  function sim(h, bo, rnd){
    rnd = rnd || Math.random;
    let hh = h.hp, bh = bo.hp; const log = [];
    for (let t=0; t<30; t++){
      const crit = rnd() < .1;
      let dmg = Math.max(1, Math.round((h.atk - bo.def*0.5) * (0.85 + rnd()*0.3) * (crit?1.6:1)));
      bh = Math.max(0, bh - dmg); log.push({who:'h', dmg, crit, hh, bh});
      if (!bh) return {win:true, log};
      const bc = rnd() < .08;
      const bd = Math.max(1, Math.round((bo.atk - h.def*0.5) * (0.85 + rnd()*0.3) * (bc?1.6:1)));
      hh = Math.max(0, hh - bd); log.push({who:'b', dmg:bd, crit:bc, hh, bh});
      if (!hh) return {win:false, log};
    }
    return {win:false, log, timeout:true};
  }
  function winRate(h, bo){ let w=0; let a=12345; const r=()=>{ a=(a*1103515245+12345)&0x7fffffff; return a/0x7fffffff; }; for (let i=0;i<200;i++) if (sim(h,bo,r).win) w++; return w/200; }
  function unlocked(S, i){ return i===0 || !!S.boss.beat[BOSSES[i-1].id]; }

  function giveTicket(S, r){
    if (!window.Tickets || !Tickets.cfg) return null;
    const c = Tickets.cfg(S); if (!c.on || !c.min[r]) return null;
    const t = {id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), r, min: c.min[r], got: Date.now(), used: 0, src: 'boss'};
    if (!Array.isArray(S.tickets)) S.tickets = [];
    S.tickets.push(t); return t;
  }

  let battle = null;
  function fight(i){
    const S = st(app.get()), bo = BOSSES[i];
    if (!bo || !unlocked(S,i) || S.boss.tries >= BOSS_TRIES || battle) return;
    const h = stats(S), res = sim(h, bo);
    S.boss.tries++;
    let coins = 0, t = null, first = false;
    if (res.win){
      first = !S.boss.beat[bo.id];
      S.boss.beat[bo.id] = (S.boss.beat[bo.id]||0) + 1;
      coins = (i+1)*5 + (first ? (i+1)*30 : 0);
      S.coins = (S.coins||0) + coins;
      if (!S.boss.tk && Math.random()*100 < BOSS_TK_PCT){ t = giveTicket(S, bo.tk); if (t) S.boss.tk = 1; }
    }
    S.boss.last = {id:bo.id, win:res.win, at:Date.now()};
    app.save();
    showBattle(S, h, bo, res, {coins, t, first});
  }
  function showBattle(S, h, bo, res, rw){
    const o = document.createElement('div'); o.id = 'gr-ov'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','ボス戦');
    o.innerHTML = `<div id="gr-bt"><div class="gr-arena"><div class="gr-side"><div class="gr-fig" id="gr-hf">${heroSVG(S,120)}</div><b>あなた Lv${h.lv}</b><div class="gr-hp"><i id="gr-hh" style="width:100%"></i></div><span class="gr-hpn" id="gr-hn">${h.hp}/${h.hp}</span></div>
      <div class="gr-vs">VS</div>
      <div class="gr-side"><div class="gr-fig" id="gr-bf">${bossSVG(bo,120)}</div><b>${esc(bo.name)}</b><div class="gr-hp boss"><i id="gr-bh" style="width:100%"></i></div><span class="gr-hpn" id="gr-bn">${bo.hp}/${bo.hp}</span></div></div>
      <p class="gr-say">「${esc(bo.says)}」</p><div class="gr-log" id="gr-log" aria-live="polite"></div><div class="gr-end" id="gr-end"></div><button class="gr-skip" id="gr-skip">スキップ</button></div>`;
    document.body.appendChild(o);
    battle = {o};
    const $ = s => o.querySelector(s);
    let k = 0, timer = null;
    const fast = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = () => {
      const e = res.log[k++]; if (!e) return end();
      $('#gr-hh').style.width = (e.hh/h.hp*100)+'%'; $('#gr-bh').style.width = (e.bh/bo.hp*100)+'%';
      $('#gr-hn').textContent = `${e.hh}/${h.hp}`; $('#gr-bn').textContent = `${e.bh}/${bo.hp}`;
      const f = e.who==='h' ? $('#gr-bf') : $('#gr-hf'); f.classList.remove('hit'); void f.offsetWidth; f.classList.add('hit');
      const p = document.createElement('div'); p.textContent = (e.who==='h' ? 'あなたのこうげき！ ' : `${bo.name}のこうげき！ `) + (e.crit?'かいしんの一撃！ ':'') + e.dmg + 'ダメージ';
      if (e.who==='b') p.className = 'b';
      const lg = $('#gr-log'); lg.prepend(p); while (lg.children.length > 4) lg.lastChild.remove();
      timer = setTimeout(step, fast ? 60 : (e.crit ? 650 : 420));
    };
    const end = () => {
      clearTimeout(timer); $('#gr-skip').remove();
      const last = res.log[res.log.length-1];
      $('#gr-hh').style.width = (last.hh/h.hp*100)+'%'; $('#gr-bh').style.width = (last.bh/bo.hp*100)+'%';
      $('#gr-hn').textContent = `${last.hh}/${h.hp}`; $('#gr-bn').textContent = `${last.bh}/${bo.hp}`;
      if (res.win) $('#gr-bf').innerHTML = bossSVG(bo,120,true);
      const left = BOSS_TRIES - S.boss.tries;
      $('#gr-end').innerHTML = res.win
        ? `<h3 class="win">${esc(bo.name)}をたおした！</h3><p>コイン +${rw.coins}${rw.first?'（はじめてたおしたボーナスつき）':''}</p>${rw.t?`<p class="tk">スクリーンタイム延長券（${window.Tickets?Tickets.label(rw.t.min):''}）をゲット！</p>`:''}`
        : `<h3 class="lose">${res.timeout?'たおしきれなかった…':'まけてしまった…'}</h3><p>勉強してレベルを上げたり、そうびを強くしたりしてから、また挑戦しよう！</p>`;
      $('#gr-end').innerHTML += `<p class="sm">きょう挑戦できるのは あと${left}回</p><button class="gr-close" id="gr-close">とじる</button>`;
      if (res.win && app.fanfare) app.fanfare();
      const c = $('#gr-close'); c.focus(); c.onclick = close;
    };
    const close = () => { clearTimeout(timer); o.remove(); battle = null; app.render(); };
    $('#gr-skip').onclick = () => { k = res.log.length; end(); };
    o.addEventListener('keydown', e => { if (e.key==='Escape') close(); });
    timer = setTimeout(step, 500);
  }

  /* ---------- 画面 ---------- */
  const css = `
.gr{display:flex;flex-direction:column;gap:14px}
.gr h3{margin:0;font-size:18px}
.gr .gr-muted{color:var(--muted,var(--sub,#667));font-size:13px}
.gr-hero{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center}
@media (max-width:560px){.gr-hero{grid-template-columns:1fr;justify-items:center}}
.gr-stats{display:flex;flex-direction:column;gap:8px;min-width:0;width:100%}
.gr-lv{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.gr-lv b{font-size:26px}
.gr-bar{height:10px;border-radius:6px;background:color-mix(in srgb,var(--line,#ccd) 70%,transparent);overflow:hidden}.gr-bar i{display:block;height:100%;background:linear-gradient(90deg,#3fae64,#e8b820)}
.gr-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.gr-nums div{border:2px solid var(--line,#ccd);border-radius:10px;padding:4px 6px;text-align:center;font-size:12px}.gr-nums b{display:block;font-size:18px}
.gr-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.gr-slot{all:unset;box-sizing:border-box;cursor:pointer;border:2px dashed var(--line,#ccd);border-radius:12px;padding:4px;display:flex;flex-direction:column;align-items:center;font-size:11px;font-weight:700;text-align:center;min-width:0;line-height:1.2}
.gr-slot.on{border-style:solid;border-color:var(--rc)}.gr-slot.sel{outline:3px solid #2668a8;outline-offset:1px}
.gr-slot svg{width:100%;max-width:52px;height:auto}
.gr-slot span{overflow-wrap:anywhere}
.gr-set{font-size:13px;font-weight:900;padding:4px 10px;border-radius:999px;color:#fff;align-self:flex-start}
.gr-tabs{display:flex;gap:6px;flex-wrap:wrap}
.gr-tabs button{font:inherit;font-size:13px;font-weight:700;padding:5px 10px;border-radius:999px;border:2px solid var(--line,#ccd);background:transparent;color:inherit;cursor:pointer}
.gr-tabs button[aria-pressed=true]{background:#2668a8;border-color:#2668a8;color:#fff}
.gr-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
.gr-it{all:unset;box-sizing:border-box;cursor:pointer;border:2px solid var(--rc);border-radius:12px;padding:4px 4px 6px;display:flex;flex-direction:column;align-items:center;gap:1px;font-size:11px;text-align:center;position:relative;min-width:0;line-height:1.25;background:var(--card,var(--paper,#fff))}
.gr-it.no{cursor:default;opacity:.45;border-style:dashed;border-color:var(--line,#ccd)}
.gr-it.eq{box-shadow:0 0 0 3px #2668a8}
.gr-it b{font-size:11px;overflow-wrap:anywhere}
.gr-it .r{font-weight:900;color:var(--rc)}
.gr-it .p{position:absolute;top:2px;right:5px;font-weight:900;color:#e0457b}
.gr-it .e{position:absolute;top:2px;left:5px;font-weight:900;color:#2668a8}
.gr-it svg{width:56px;height:56px}
.gr-boss{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.gr-bo{border:2px solid var(--line,#ccd);border-radius:12px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:12px}
.gr-bo.lock{opacity:.5}.gr-bo.beat{border-color:#3fae64}
.gr-bo svg{width:80px;height:auto}
.gr-bo b{font-size:13px}
.gr-btn{font:inherit;font-weight:900;font-size:14px;border-radius:10px;padding:7px 14px;border:none;background:#d0453a;color:#fff;cursor:pointer}
.gr-btn:disabled{background:#9aa;cursor:not-allowed}
.gr-btn.sub{background:#2668a8}
.gr-chance{font-weight:900}
#gr-ov{position:fixed;inset:0;z-index:80;background:rgba(10,14,30,.82);display:grid;place-items:center;padding:12px;overflow-y:auto}
#gr-bt{width:min(560px,100%);box-sizing:border-box;background:#1a2036;color:#f4f1ff;border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:10px;position:relative}
.gr-arena{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:6px}
.gr-side{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;text-align:center;min-width:0}
.gr-fig svg{max-width:100%;height:auto}
.gr-fig.hit{animation:grhit .35s}
@keyframes grhit{0%,100%{transform:none;filter:none}25%{transform:translateX(-8px);filter:brightness(2) saturate(.3)}60%{transform:translateX(6px)}}
.gr-vs{font-size:26px;font-weight:900;color:#ffd34d;align-self:center}
.gr-hp{width:100%;height:12px;border-radius:6px;background:#3a4060;overflow:hidden}.gr-hp i{display:block;height:100%;background:#47e0a0;transition:width .3s}.gr-hp.boss i{background:#ff5f6d}
.gr-hpn{font-size:12px;font-variant-numeric:tabular-nums}
.gr-say{margin:0;font-size:13px;color:#c8c4e8;text-align:center}
.gr-log{min-height:5.6em;font-size:13px;display:flex;flex-direction:column;gap:2px}.gr-log div{color:#bfe8ff}.gr-log div.b{color:#ffb0b0}.gr-log div:first-child{font-weight:900}
.gr-end{text-align:center}.gr-end:empty{display:none}.gr-end h3{font-size:22px;margin:0}.gr-end .win{color:#ffd34d}.gr-end .lose{color:#ffb0b0}.gr-end p{margin:4px 0}.gr-end .tk{color:#ffd34d;font-weight:900}.gr-end .sm{font-size:12px;color:#c8c4e8}
.gr-skip,.gr-close{font:inherit;font-weight:900;border-radius:10px;padding:8px 16px;border:2px solid #556;background:transparent;color:#f4f1ff;cursor:pointer;align-self:center}
.gr-close{background:#2668a8;border-color:#2668a8}
@media (prefers-reduced-motion:reduce){.gr-fig.hit{animation:none}.gr-hp i{transition:none}}`;

  function itemHTML(S, g){
    const n = S.gear[g.id]||0, eq = S.equip[g.s]===g.id, p = n ? plus(S,g) : 0;
    if (!n) return `<div class="gr-it no" style="--rc:${RCOL[g.r]}"><svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="64" text-anchor="middle" font-size="44" fill="currentColor">？</text></svg><b>？？？</b><span class="r">${g.r}</span></div>`;
    return `<button class="gr-it ${eq?'eq':''}" style="--rc:${RCOL[g.r]}" data-gr-eq="${g.id}" aria-pressed="${eq}" title="${esc(g.desc)}">${eq?'<span class="e">そうび中</span>':''}${p?`<span class="p">+${p}</span>`:''}${svg(g,56)}<b>${esc(g.name)}</b><span class="r">${g.r}・${SK[g.s].stat.split('・')[0]}+${power(S,g)}</span></button>`;
  }
  function section(S){
    st(S);
    const h = stats(S), lv = h.lv, need = okFor(lv+1), have = S.totalOk||0, prev = okFor(lv);
    const pct = lv>=99 ? 100 : Math.round((have-prev)/(need-prev)*100);
    const own = Object.keys(S.gear).filter(id=>BY[id]).length;
    const list = LIST.filter(g=>g.s===ui.slot && (ui.rar==='all'||g.r===ui.rar) && (!ui.own||S.gear[g.id]));
    const slotOwn = LIST.filter(g=>g.s===ui.slot && S.gear[g.id]).length;
    const left = BOSS_TRIES - S.boss.tries;
    return `<div class="gr">
      <section class="gr-hero">
        <div>${heroSVG(S,150)}</div>
        <div class="gr-stats">
          <div class="gr-lv"><h3>主人公</h3><span>Lv</span><b class="num">${lv}</b><span class="gr-muted">正解した問題 ${have}問${lv<99?`（次のレベルまで あと${need-have}問）`:''}</span></div>
          <div class="gr-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
          <div class="gr-nums"><div>つよさ<b class="num">${h.total}</b></div><div>こうげき<b class="num">${h.atk}</b></div><div>まもり<b class="num">${h.def}</b></div><div>HP<b class="num">${h.hp}</b></div></div>
          ${h.sb?`<span class="gr-set" style="background:${EK[h.sb.e].c}">${EK[h.sb.e].name}のそうび ${h.sb.n}つ：ぜんぶ +${h.sb.pct}%</span>`:'<span class="gr-muted">同じ属性（ほのお・こおり・かみなり・かぜ）のそうびを3つ以上つけると、ステータスがアップ！</span>'}
          <div class="gr-slots">${SLOTS.map(s=>{ const g=BY[S.equip[s.k]]; return `<button class="gr-slot ${g?'on':''} ${ui.slot===s.k?'sel':''}" style="--rc:${g?RCOL[g.r]:'#ccd'}" data-gr-slot="${s.k}">${g?svg(g,52):`<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="62" text-anchor="middle" font-size="36" fill="currentColor" opacity=".4">＋</text></svg>`}<span>${s.name}</span></button>`; }).join('')}</div>
        </div>
      </section>
      <section style="display:flex;flex-direction:column;gap:8px">
        <h3>ボスと戦う</h3>
        <p class="gr-muted" style="margin:0">ボスはとても強い！ たくさん勉強してレベルを上げ、そうびを整えてから挑もう。きょう挑戦できるのは <b>あと${left}回</b>（1日${BOSS_TRIES}回）。勝つとコイン、ごくまれに（${BOSS_TK_PCT}%・1日1枚まで）スクリーンタイム延長券が出るよ。</p>
        <div class="gr-boss">${BOSSES.map((bo,i)=>{ const un=unlocked(S,i), bt=S.boss.beat[bo.id]; const wr=un?winRate(h,bo):0;
          const ch = wr>=.9?'楽勝':wr>=.6?'勝てそう':wr>=.3?'五分五分':wr>0?'きびしい':'今はむり';
          return `<div class="gr-bo ${un?'':'lock'} ${bt?'beat':''}">${un?bossSVG(bo,80):`<svg viewBox="0 0 160 176" width="80"><text x="80" y="110" text-anchor="middle" font-size="80" fill="currentColor" opacity=".4">？</text></svg>`}<b>${i+1}. ${un?esc(bo.name):'？？？'}</b>${un?`<span>HP ${bo.hp}・こうげき ${bo.atk}・まもり ${bo.def}</span><span class="gr-chance">勝てる見こみ：${ch}</span>${bt?`<span>たおした回数 ${bt}</span>`:''}<button class="gr-btn" data-gr-fight="${i}" ${left>0?'':'disabled'}>${left>0?'たたかう':'また明日'}</button>`:'<span>前のボスをたおすと出てくる</span>'}</div>`; }).join('')}</div>
      </section>
      <section style="display:flex;flex-direction:column;gap:8px">
        <h3>そうび　<span class="num">${own}</span> / ${LIST.length}</h3>
        <p class="gr-muted" style="margin:0">ガチャで出たそうびを、タップしてつけかえよう。同じそうびがまた出ると「強化」されて強くなる（+1〜+5）。</p>
        <div class="gr-tabs" role="group" aria-label="部位">${SLOTS.map(s=>`<button data-gr-slot="${s.k}" aria-pressed="${ui.slot===s.k}">${s.name}</button>`).join('')}</div>
        <div class="gr-tabs" role="group" aria-label="レア度">${['all',...RARS].map(r=>`<button data-gr-rar="${r}" aria-pressed="${ui.rar===r}">${r==='all'?'すべて':r}</button>`).join('')}<button data-gr-own="1" aria-pressed="${ui.own}">持っているものだけ</button></div>
        <p class="gr-muted" style="margin:0">${SK[ui.slot].name}：${slotOwn} / ${LIST.filter(g=>g.s===ui.slot).length}種（${SK[ui.slot].stat}が上がる）</p>
        <div class="gr-list">${list.length?list.map(g=>itemHTML(S,g)).join(''):'<p class="gr-muted">まだありません。ガチャをまわそう！</p>'}</div>
      </section>
    </div>`;
  }
  function reportLine(S){
    st(S); const h = stats(S), beat = BOSSES.filter(b=>S.boss.beat[b.id]).length;
    return `主人公 Lv${h.lv}（つよさ${h.total}）／そうび ${Object.keys(S.gear).filter(id=>BY[id]).length}/${LIST.length}種／たおしたボス ${beat}/${BOSSES.length}体`;
  }

  function init(opts){
    app = Object.assign(app, opts || {});
    if (init.done) return; init.done = true;
    const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    document.addEventListener('click', e=>{
      const t = e.target.closest('[data-gr-slot],[data-gr-rar],[data-gr-own],[data-gr-eq],[data-gr-fight]'); if (!t) return;
      const S = st(app.get());
      if (t.dataset.grSlot){ ui.slot = t.dataset.grSlot; app.render(); return; }
      if (t.dataset.grRar){ ui.rar = t.dataset.grRar; app.render(); return; }
      if (t.dataset.grOwn){ ui.own = !ui.own; app.render(); return; }
      if (t.dataset.grEq){ const g = BY[t.dataset.grEq]; if (!g || !S.gear[g.id]) return;
        if (S.equip[g.s]===g.id) delete S.equip[g.s]; else { S.equip[g.s] = g.id; app.toast(`${g.name}をそうびした！`); }
        app.save(); app.render(); return; }
      if (t.dataset.grFight!=null){ fight(+t.dataset.grFight); return; }
    });
  }

  window.Gear = {init, migrate, draw, undraw, svg, heroSVG, section, reportLine, stats, LIST, BY, BOSSES, sim, SLOTS};
})();
