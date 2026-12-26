/* =========================================================
   そうび・主人公・ボス戦（小4・中1 共通）
   - ガチャの景品は「そうび」（武器／防具＝たて・あたま・からだ／アクセサリー）。小4・中1で同じリスト
   - 主人公のレベルは「正解した問題の数」(S.totalOk) で上がる。勉強するほど強くなる
   - そうびをつけると、こうげき・まもり・HP が上がる。同じそうびが重なると「強化」(+1〜+5)
   - ボスは10体。1日3回まで挑戦。コマンド（こうげき・ためる・ぼうぎょ・かいふく）をえらぶターン制。勝つとコインに加えて、1時間以上のスクリーンタイム延長券とSR以上の武器が必ずもらえる（そのボスをはじめてたおしたときだけ）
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
   ※ URはガチャでは0.1%（天井なし）。延長券1枚と交換でも「つけているそうびの1つ上のレア度」がもらえる（Gear.exchange）
   ※ LR（レジェンド）＝URの上の最高ランク。ガチャ0.01%（天井なし）だけで手に入る。延長券との交換やボスのごほうびでは出ない（2026-12-06 hisato「URの更に上のティア」、2026-12-11「交換なし」）
   ※ そうびの id は「部位の頭文字＋番号＋属性」。リストの並びを変えると id が変わるので、追加は各部位の末尾へ
   ========================================================= */
(function(){
  'use strict';
  const RARS = ['N','R','SR','SSR','UR','LR'];   // UR はガチャ0.1%、LR はガチャ0.01%（どちらも天井なし）か、延長券との交換で手に入る
  const RCOL = {N:'#5b8fc7', R:'#3fa86a', SR:'#d9a21b', SSR:'#c04fd6', UR:'#ff3d5a', LR:'#f2e2a8'};
  const BACK = {N:2, R:4, SR:8, SSR:20, UR:40, LR:100};
  // だぶりのコイン返し（ガチャのルールと同じ）
  const SLOTS = [
    {k:'w', name:'武器',   stat:'こうげき'},
    {k:'s', name:'たて',   stat:'まもり'},
    {k:'h', name:'あたま', stat:'まもり'},
    {k:'b', name:'からだ', stat:'まもり・HP'},
    {k:'a', name:'アクセサリー', stat:'こうげき・まもり'},
  ];
  const SK = Object.fromEntries(SLOTS.map(s=>[s.k,s]));
  const ELEM = [
    {k:'f', pre:'フレイム・', name:'ほのお',   c:'#ff5a36', l:'#ffc06a', d:'#7a1408'},
    {k:'i', pre:'フロスト・', name:'こおり',   c:'#4cb8ff', l:'#d4f2ff', d:'#0c3a78'},
    {k:'t', pre:'サンダー・', name:'かみなり', c:'#ffd23a', l:'#fff6c0', d:'#7a5a00'},
    {k:'g', pre:'ゲイル・',   name:'かぜ',     c:'#3fe08a', l:'#c8ffe0', d:'#0a5a32'},
  ];
  const EK = Object.fromEntries(ELEM.map(e=>[e.k,e]));
  // [部位, レア度, 名前, 絵の形, つよさ, せつめい]  ※各部位 N9・R6・SR3・SSR2・UR1・LR1 × 属性4 ＝ 88種、5部位で440種（URはガチャ0.1%、LRは0.01%か延長券との交換）。LRは各部位の末尾（22番目）
  const BASE = `w|N|ブロンズソード|sword|5|青銅をきたえた片手剣。旅立ちの一本。
w|N|アイアンダガー|dagger|6|すばやく連続で切りつけられる短剣。
w|N|ハンドアックス|axe|6|片手でふるえる小型のおの。
w|N|オークスタッフ|staff|7|かしの木から作られた、魔力を通しやすい杖。
w|N|ショートボウ|bow|7|小回りのきく短弓。遠くの敵をねらいうつ。
w|N|アイアンスピア|spear|8|鉄の穂先をもつやり。間合いの外から突く。
w|N|フレイル|hammer|8|鎖のついた鉄球で、かたい守りをくだく。
w|N|ククリナイフ|dagger|7|内側にカーブした刃をもつ山刀。
w|N|バスタードソード|sword|9|片手でも両手でも使える長剣。
w|R|ミスリルソード|sword|16|伝説の銀「ミスリル」で鍛えた、軽く鋭い剣。
w|R|ハルバード|spear|18|やりとおのを合わせた、騎士団の長柄武器。
w|R|ルーンスタッフ|staff|17|古代文字が刻まれ、詠唱を速める杖。
w|R|グレートアックス|axe|20|一撃で岩をも断つ両手おの。
w|R|ウォーハンマー|hammer|21|重いよろいごとたたきつぶす戦鎚。
w|R|ヘビークロスボウ|xbow|19|ばねの力で、鉄の矢を一直線に放つ。
w|SR|ドラゴンスレイヤー|great|34|竜のうろこさえ断ち切る大剣。
w|SR|ツキカゲ|katana|38|月の光を宿す刀。抜くと刃が青白く光る。
w|SR|アークメイジロッド|staff|36|大魔導士だけが使いこなせる杖。
w|SSR|アストラルブレード|great|58|星の力を刃に宿した、伝説の大剣。
w|SSR|セイクリッドセイバー|sword|62|学びを重ねた者にだけ応える、聖なる剣。
w|UR|オリジンブレード|great|96|世界がはじまったときの光から生まれたという剣。
w|LR|ゼニスブレード|great|144|すべての試練をこえた者の手にだけ現れる、頂点の剣。
s|N|ウッドシールド|round|4|木の板を鉄でふちどった盾。
s|N|レザーシールド|round|5|なめし革をはった軽い盾。
s|N|バックラー|round|6|小さく動かしやすい、受け流し用の盾。
s|N|ブロンズシールド|kite|6|青銅でできた、しずく形の盾。
s|N|アイアンシールド|kite|7|鉄で打ち出した、たよれる盾。
s|N|スケイルシールド|kite|7|魔物のうろこを重ねて作った盾。
s|N|ラウンドシールド|round|7|中央のこぶで攻撃をはじく円盾。
s|N|ヒーターシールド|kite|8|騎士が好んで使う、上が平らな盾。
s|N|スパイクシールド|round|8|とげのついた、攻めにも使える盾。
s|R|ミスリルシールド|kite|16|ミスリル製。軽いのに、とても固い。
s|R|ナイトシールド|kite|17|騎士団の紋章がえがかれた盾。
s|R|ミラーシールド|mirror|19|みがきぬかれた表面で、魔法をはね返す。
s|R|タワーシールド|tower|20|全身をかくせる大盾。
s|R|ルーンシールド|round|17|ルーン文字の結界がはられた盾。
s|R|クリスタルシールド|mirror|18|すきとおった結晶でできた盾。
s|SR|ドラゴンシールド|kite|34|竜のうろこで作られ、炎も氷も通さない。
s|SR|ガーディアンシールド|tower|36|守護者の名をもつ、城門のような大盾。
s|SR|オーロラシールド|mirror|35|オーロラのように光がゆらめく盾。
s|SSR|セイクリッドシールド|tower|56|聖なる光で、あらゆる攻撃をはばむ。
s|SSR|フェニックスシールド|kite|60|不死鳥の羽をかたどった、伝説の盾。
s|UR|オリジンウォール|tower|92|どんな大技もはね返す、はじまりの光の大盾。
s|LR|ゼニスイージス|tower|138|星々の守りを一枚にきたえた、頂点の大盾。
h|N|レザーフード|hood|4|旅人が使う、革のフード。
h|N|バンダナ|bandana|4|額にきつくしめて、気合いを入れる。
h|N|ハチガネ|band|5|額を守る鉄板つきのはちまき。
h|N|ブロンズヘルム|helmet|5|青銅のかぶと。
h|N|アイアンヘルム|helmet|6|鉄のかぶと。頭をしっかり守る。
h|N|サークレット|tiara|5|額にはめる細い金属の輪。集中力が上がる。
h|N|ウィザードハット|witch|6|魔法使いのとんがり帽子。
h|N|スカウトゴーグル|goggles|5|砂あらしの中でも遠くが見える。
h|N|ホーンキャップ|horned|6|小さな角のついた革のかぶと。
h|R|ミスリルヘルム|knight|15|ミスリル製の、軽いフルフェイスかぶと。
h|R|ナイトヘルム|knight|17|羽かざりのついた騎士のかぶと。
h|R|ホーンドヘルム|horned|17|大きな角が勇ましい戦士のかぶと。
h|R|サムライカブト|samurai|18|大きな前立てがついた、武者のかぶと。
h|R|ルーンサークレット|tiara|16|ルーンの宝石がはめこまれた額飾り。
h|R|マギハット|witch|16|魔力をたくわえる、魔導士の帽子。
h|SR|ドラゴンヘルム|horned|33|竜の頭をかたどった、迫力のかぶと。
h|SR|セージクラウン|crown|35|賢者にさずけられる冠。知恵がみなぎる。
h|SR|ヴァルキリーヘルム|knight|34|翼のかざりがついた、戦乙女のかぶと。
h|SSR|キングスクラウン|crown|55|王者だけがかぶることを許された冠。
h|SSR|セイクリッドヘルム|knight|58|聖なる光をまとう、伝説のかぶと。
h|UR|オリジンクラウン|crown|90|すべての知恵を見通すといわれる、はじまりの冠。
h|LR|ゼニスクラウン|crown|135|学びの頂にたどり着いた者だけがかぶれる冠。
b|N|トラベラーベスト|tunic|4|動きやすい旅人の服。
b|N|レザーアーマー|armor|5|革を重ねた軽いよろい。
b|N|クロスアーマー|tunic|4|布を何層にもぬい合わせた服。
b|N|ハードレザー|armor|7|ろうで固めた、じょうぶな革よろい。
b|N|チェインメイル|mail|6|鉄の輪をつないだくさりかたびら。
b|N|ブロンズアーマー|armor|6|青銅の胸当て。
b|N|トラベルコート|coat|6|風雨をしのぐ、長いコート。
b|N|ダークマント|cape|6|闇にとけこむ黒いマント。
b|N|ラーニングローブ|robe|7|見習い魔導士のローブ。
b|R|ミスリルメイル|mail|16|ミスリルのくさりで編んだ、羽のように軽いよろい。
b|R|プレートアーマー|plate|19|鉄板で全身を守る、重いよろい。
b|R|マジシャンローブ|robe|16|魔力を高める刺しゅうが入ったローブ。
b|R|シノビショウゾク|ninja|17|闇にまぎれる、忍びの装束。
b|R|バトルコート|coat|17|鉄板を仕こんだ、戦うためのコート。
b|R|ナイトアーマー|plate|20|騎士団に伝わる、白銀のよろい。
b|SR|ドラゴンメイル|plate|35|竜のうろこを打ちこんだ、最強クラスのよろい。
b|SR|アークメイジローブ|robe|33|大魔導士のローブ。星の刺しゅうが光る。
b|SR|シャドウコート|coat|36|影の力を宿す、漆黒のコート。
b|SSR|セイクリッドアーマー|plate|57|聖なる光に守られた、伝説のよろい。
b|SSR|スターダストクローク|cape|55|星くずを織りこんだマント。夜空のようにまたたく。
b|UR|オリジンアーマー|plate|94|はじまりの光をよろいにした、究極の守り。
b|LR|ゼニスアーマー|plate|141|夜明けの光をまとう、頂点のよろい。
a|N|アミュレット|amulet|4|身を守る力が宿るお守り。
a|N|アイアンリング|ring|4|鉄のシンプルな指輪。
a|N|ストーンペンダント|pendant|4|魔力をおびた石のペンダント。
a|N|レザーブレス|bracelet|4|革のうでわ。手首を守る。
a|N|レザーブーツ|shoe|5|長旅でもつかれにくいブーツ。
a|N|ソードベルト|belt|4|剣をさげる、じょうぶなベルト。
a|N|アイアンガントレット|glove|5|鉄のこて。こぶしを守る。
a|N|ギルドエンブレム|badge|5|冒険者ギルドの紋章。
a|N|バトルスカーフ|scarf|4|首にまいた布が風になびく。
a|R|ウインドブーツ|shoe|15|風のように速く動けるブーツ。
a|R|パワーリング|ring|16|はめると力がわいてくる指輪。
a|R|ガードペンダント|pendant|15|危険がせまると光って身を守る。
a|R|ルーンブローチ|badge|15|ルーン文字が刻まれたブローチ。
a|R|クロノウォッチ|watch|16|時をきざむ懐中時計。集中力が続く。
a|R|マジックガントレット|glove|17|魔力を宿すこて。
a|SR|ドラゴンファング|fang|33|竜のきばのお守り。勇気がわいてくる。
a|SR|ギャラクシーペンダント|pendant|34|中に小さな銀河がうずまいている。
a|SR|エンジェルウィング|wing|35|せなかにつけると、体が羽のように軽くなる。
a|SSR|セージオーブ|orb|56|学んだすべてが光となって集まった宝珠。
a|SSR|ヒーローズエンブレム|medal|58|真の英雄にだけおくられる紋章。
a|UR|オリジンハート|orb|92|努力を重ねた者の心が、光の結晶になったもの。
a|LR|ゼニスオーブ|orb|138|かさねた努力のすべてが、ひとつの星になった宝珠。`.split('\n').map(l=>{ const [s,r,name,type,pw,desc]=l.split('|'); return {s,r,name,type,pw:+pw,desc}; });

  const LIST = [], BY = {};
  { const idx = {}; BASE.forEach(b=>{ idx[b.s]=(idx[b.s]||0)+1; const n=String(idx[b.s]).padStart(2,'0');
      ELEM.forEach((e,j)=>{ const g = {id:b.s+n+e.k, s:b.s, r:b.r, name:e.pre+b.name, type:b.type, pw:b.pw+[0,1,1,0][j]*(b.r==='N'?0:1), e:e.k, desc:b.desc};
        LIST.push(g); BY[g.id]=g; }); }); }

  /* ---------- ボス ---------- */
  // hp・atk・def は「小4のペース（1日20問正解）で、1体目は1〜2週間・5体目は3〜4か月・10体目は1年半くらい、勉強とそうびを整えてやっと勝てる」くらいに調整（かなりむずかしめ）。中1は pace:2（1日40問で小4の1日20問と同じペース）。tk はたおしたときに出る延長券のレア度。コマンド選択式にしたとき（2026-12-02）HP1.45倍・こうげき1.3倍にした：うまく駆け引きすれば前と同じくらい、こうげき連打だとレベルが3割ほど多く必要
  const BOSSES = [
    {id:'b1', name:'ダークウーズ',       kind:'ooze',    hp:390, atk:101, def:54,   c:'#2f8a7a', eye:'#ffe03a', wk:'f', rs:'i', tk:'N',  says:'グジュル…おまえの集中力、とかしてやる…'},
    {id:'b2', name:'ゴブリンウォーリア', kind:'goblin',  hp:520, atk:130, def:72,  c:'#5a7a3a', eye:'#ffb020', wk:'g', rs:'f', tk:'N',  says:'見直し？ そんなもの、いらねえよ！'},
    {id:'b3', name:'ファントム',         kind:'ghost',   hp:860, atk:203, def:116, c:'#5a5ab8', eye:'#7ae0ff', wk:'f', rs:'g', tk:'N',  says:'忘れろ…覚えたことを、すべて…'},
    {id:'b4', name:'ガーゴイル',         kind:'gargoyle',hp:1320, atk:312, def:180, c:'#5c5e6e', eye:'#ff4a3a', wk:'t', rs:'g', tk:'R',  says:'遊んでいれば、時間などすぐに過ぎる。'},
    {id:'b5', name:'アイアンゴーレム',   kind:'golem',   hp:1520, atk:359, def:210, c:'#6a6258', eye:'#3ad8ff', wk:'t', rs:'f', tk:'R',  says:'アシタデイイ…アシタデ…'},
    {id:'b6', name:'ワイバーン',         kind:'dragon',  hp:1780, atk:419, def:248, c:'#2f6a4a', eye:'#ffd23a', wk:'i', rs:'f', tk:'R',  says:'宿題の山に、うもれるがいい！'},
    {id:'b7', name:'キマイラ',           kind:'chimera', hp:2220, atk:504, def:304, c:'#8a5a2a', eye:'#ff5a2a', wk:'g', rs:'t', tk:'SR', says:'ひっかけ問題、見ぬけるかな？'},
    {id:'b8', name:'デスナイト',         kind:'knight',  hp:2620, atk:595, def:360, c:'#3a3a6a', eye:'#b06aff', wk:'f', rs:'i', tk:'SR', says:'おまえのやる気、この剣で断ち切る。'},
    {id:'b9', name:'ヘルドラゴン',       kind:'hell',    hp:2960, atk:671, def:406, c:'#7a1a24', eye:'#ff7a1a', wk:'i', rs:'f', tk:'SR', says:'制限時間は、あと1分だ…！'},
    {id:'b10',name:'魔王ゼノヴァ',       kind:'lord',    hp:3510, atk:790, def:480, c:'#3a1a5a', eye:'#ff2a6a', wk:'t', rs:'i', tk:'SSR',says:'すべての学びを、闇にしずめてやろう。'},
  ];
  const BOSS_TRIES = 3;        // 1日に挑戦できる回数
  // 属性：武器の属性がボスの弱点（wk）なら与えるダメージ1.5倍、耐性（rs）なら0.5倍（WEAK・RESIST はボス戦のところ）
  // 勝ったときのごほうび（2026-12-06 hisato「ボスを倒したら必ず延長券1時間以上とSR以上の武器」）
  // 延長券はボスのレア度（tk）の券。ただし時間は最低1時間（BOSS_TK_MIN）。武器は SR / SSR / UR をガチャと同じ比率で
  // ごほうび（延長券＋武器）は、そのボスをはじめてたおしたときだけ（2026-12-11 hisato「初めて倒した時だけ」）
  const BOSS_TK_MIN = 60;      // ボスの延長券の最低時間（分）
  const BOSS_WPN = [['SR',10],['SSR',2],['UR',0.1]];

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
  // pace：1レベル上げるのに必要な正解数の倍率。中1は1日の問題数が小4の約2倍なので 2（同じ日数で同じレベルになる）
  const pace = () => Math.max(1, Number(app.pace)||1);
  const heroLv = S => Math.min(99, Math.floor(Math.sqrt((S.totalOk||0)/(4*pace()))) + 1);
  const okFor = l => 4*pace()*(l-1)*(l-1);     // そのレベルになるのに必要な正解数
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
    return {lv, atk, def, hp, sb, ae: eq('w') ? eq('w').e : null, total: Math.round(atk + def + hp/5)};
  }

  /* ---------- 絵（ファンタジーRPG風：金属の質感・光る宝石・属性の色） ---------- */
  let UID = 0;
  const O = '#0b0f18';
  const ln = (w) => `stroke="${O}" stroke-width="${w||1.6}" stroke-linejoin="round" stroke-linecap="round"`;
  function defs(u, e){
    return `<defs>
      <linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#cfd8e3"/><stop offset=".65" stop-color="#7c8898"/><stop offset="1" stop-color="#2e3542"/></linearGradient>
      <linearGradient id="${u}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff6c8"/><stop offset=".35" stop-color="#f2c44a"/><stop offset=".75" stop-color="#b37a12"/><stop offset="1" stop-color="#4a2e04"/></linearGradient>
      <linearGradient id="${u}e" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${e.l}"/><stop offset=".45" stop-color="${e.c}"/><stop offset="1" stop-color="${e.d}"/></linearGradient>
      <linearGradient id="${u}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6448"/><stop offset="1" stop-color="#2e1c10"/></linearGradient>
      <linearGradient id="${u}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5e687c"/><stop offset=".5" stop-color="#2a3040"/><stop offset="1" stop-color="#10141e"/></linearGradient>
      <radialGradient id="${u}x"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".25" stop-color="${e.l}" stop-opacity=".95"/><stop offset=".6" stop-color="${e.c}" stop-opacity=".55"/><stop offset="1" stop-color="${e.c}" stop-opacity="0"/></radialGradient>
    </defs>`;
  }
  const gem = (u, x, y, r) => `<circle cx="${x}" cy="${y}" r="${r*2.2}" fill="url(#${u}x)"/><path d="M${x} ${y-r} L${x+r} ${y} L${x} ${y+r} L${x-r} ${y} Z" fill="url(#${u}e)" ${ln(1.2)}/><path d="M${x} ${y-r} L${x+r*.4} ${y} L${x} ${y+r*.3} Z" fill="#fff" opacity=".7"/>`;
  // 刃物は 45° 傾けて描く（柄が左下、切っ先が右上）
  const tilt = s => `<g transform="rotate(45 50 50)">${s}</g>`;
  const ICON = {
    sword:  u=>tilt(`<path d="M46 70 L46 12 L50 2 L54 12 L54 70 Z" fill="url(#${u}m)" ${ln()}/><path d="M50 6 L50 66" stroke="#fff" stroke-width="1.2" opacity=".8"/><path d="M30 68 Q40 74 50 70 Q60 74 70 68 L70 74 Q60 79 50 76 Q40 79 30 74 Z" fill="url(#${u}g)" ${ln()}/><rect x="47" y="76" width="6" height="14" fill="url(#${u}k)" ${ln(1.2)}/>${gem(u,50,94,4)}${gem(u,50,72,3)}`),
    great:  u=>tilt(`<path d="M42 68 L42 14 L50 -2 L58 14 L58 68 Z" fill="url(#${u}m)" ${ln()}/><path d="M50 4 L50 64" stroke="url(#${u}e)" stroke-width="3"/><path d="M50 4 L50 64" stroke="#fff" stroke-width="1" opacity=".9"/><path d="M24 62 L38 66 L50 62 L62 66 L76 62 L72 72 L50 78 L28 72 Z" fill="url(#${u}g)" ${ln()}/><path d="M20 58 L28 66 L22 70 Z M80 58 L72 66 L78 70 Z" fill="url(#${u}g)" ${ln(1.2)}/><rect x="46" y="78" width="8" height="14" fill="url(#${u}d)" ${ln(1.2)}/>${gem(u,50,70,5)}${gem(u,50,95,4)}`),
    dagger: u=>tilt(`<path d="M46 60 L46 26 Q46 16 52 10 Q56 20 54 30 L54 60 Z" fill="url(#${u}m)" ${ln()}/><path d="M36 60 L64 60 L60 66 L40 66 Z" fill="url(#${u}g)" ${ln()}/><rect x="46.5" y="66" width="7" height="18" rx="2" fill="url(#${u}k)" ${ln(1.2)}/>${gem(u,50,88,4)}`),
    katana: u=>tilt(`<path d="M47 66 L47 16 Q48 4 56 -2 Q53 10 53 18 L53 66 Z" fill="url(#${u}m)" ${ln()}/><path d="M48.5 62 L48.5 18 Q50 8 54 2" stroke="url(#${u}e)" stroke-width="1.6" fill="none"/><ellipse cx="50" cy="68" rx="11" ry="3.5" fill="url(#${u}g)" ${ln()}/><rect x="46.5" y="71" width="7" height="24" rx="2" fill="#1a1a28" ${ln(1.2)}/>${[74,79,84,89].map(y=>`<path d="M46.5 ${y} L53.5 ${y+3} M53.5 ${y} L46.5 ${y+3}" stroke="${'#c8c0e8'}" stroke-width="1"/>`).join('')}`),
    spear:  u=>tilt(`<rect x="48" y="26" width="4" height="72" fill="url(#${u}d)" ${ln(1.2)}/><path d="M50 0 L58 18 L50 30 L42 18 Z" fill="url(#${u}m)" ${ln()}/><path d="M50 4 L50 26" stroke="#fff" stroke-width="1"/><path d="M40 28 Q50 34 60 28 L58 34 L42 34 Z" fill="url(#${u}g)" ${ln(1.2)}/><path d="M44 36 Q38 50 42 58 M56 36 Q62 50 58 58" stroke="url(#${u}e)" stroke-width="3" fill="none"/>`),
    staff:  u=>tilt(`<rect x="47.5" y="30" width="5" height="68" rx="2" fill="url(#${u}k)" ${ln(1.2)}/><path d="M50 34 Q30 30 34 12 Q40 22 46 20 M50 34 Q70 30 66 12 Q60 22 54 20" fill="none" stroke="url(#${u}g)" stroke-width="4"/><path d="M50 34 Q30 30 34 12 M50 34 Q70 30 66 12" fill="none" ${ln(1)}/><circle cx="50" cy="16" r="18" fill="url(#${u}x)"/><circle cx="50" cy="16" r="7" fill="url(#${u}e)" ${ln(1.2)}/><circle cx="47.5" cy="13.5" r="2.2" fill="#fff"/><rect x="45" y="56" width="10" height="5" fill="url(#${u}g)" ${ln(1)}/>`),
    axe:    u=>tilt(`<rect x="47.5" y="8" width="5" height="88" rx="2" fill="url(#${u}k)" ${ln(1.2)}/><path d="M53 14 Q78 4 86 30 Q78 52 53 44 Z" fill="url(#${u}m)" ${ln()}/><path d="M47 14 Q22 4 14 30 Q22 52 47 44 Z" fill="url(#${u}m)" ${ln()}/><path d="M84 30 Q78 48 60 44 M16 30 Q22 48 40 44" stroke="#fff" stroke-width="1.2" fill="none" opacity=".8"/><rect x="44" y="18" width="12" height="22" rx="2" fill="url(#${u}g)" ${ln()}/>${gem(u,50,29,4)}`),
    hammer: u=>tilt(`<rect x="47.5" y="28" width="5" height="68" rx="2" fill="url(#${u}d)" ${ln(1.2)}/><path d="M20 10 L80 10 L84 18 L84 30 L80 38 L20 38 L16 30 L16 18 Z" fill="url(#${u}m)" ${ln()}/><rect x="38" y="8" width="24" height="32" fill="url(#${u}d)" ${ln()}/><path d="M38 14 L62 14 M38 34 L62 34" stroke="url(#${u}g)" stroke-width="3"/>${gem(u,50,24,5)}`),
    bow:    u=>`<path d="M30 6 Q48 10 54 24 Q66 50 54 76 Q48 90 30 94" fill="none" stroke="url(#${u}d)" stroke-width="6"/><path d="M30 6 Q48 10 54 24 Q66 50 54 76 Q48 90 30 94" fill="none" ${ln(1)}/><path d="M30 6 L24 2 M30 94 L24 98" stroke="url(#${u}g)" stroke-width="4"/><path d="M30 6 L30 94" stroke="#e8ecf4" stroke-width="1.2"/><rect x="54" y="42" width="8" height="16" rx="2" fill="url(#${u}k)" ${ln(1.2)}/><path d="M12 50 L90 50" stroke="#c8ccd4" stroke-width="2"/><path d="M90 50 L80 45 L82 50 L80 55 Z" fill="url(#${u}m)" ${ln(1)}/><path d="M14 50 L8 45 M14 50 L8 55" stroke="url(#${u}e)" stroke-width="3"/>${gem(u,60,34,3)}${gem(u,60,66,3)}`,
    xbow:   u=>`<path d="M46 24 L54 24 L56 92 L44 92 Z" fill="url(#${u}k)" ${ln()}/><path d="M8 40 Q50 16 92 40 L88 46 Q50 26 12 46 Z" fill="url(#${u}d)" ${ln()}/><path d="M10 44 L50 54 L90 44" stroke="#e0e4ec" stroke-width="1.2" fill="none"/><path d="M50 6 L55 18 L50 16 L45 18 Z" fill="url(#${u}m)" ${ln(1.2)}/><rect x="48.5" y="16" width="3" height="40" fill="#c8ccd4"/>${gem(u,50,36,4)}<rect x="44" y="62" width="12" height="5" fill="url(#${u}g)" ${ln(1)}/>`,
    round:  u=>`<circle cx="50" cy="50" r="44" fill="url(#${u}m)" ${ln(2)}/><circle cx="50" cy="50" r="36" fill="url(#${u}e)" ${ln(1.4)}/><path d="M50 14 Q60 32 86 50 Q60 68 50 86 Q40 68 14 50 Q40 32 50 14 Z" fill="url(#${u}g)" opacity=".85" ${ln(1)}/><circle cx="50" cy="50" r="11" fill="url(#${u}m)" ${ln(1.4)}/>${gem(u,50,50,5)}${[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return `<circle cx="${(50+40*Math.cos(r)).toFixed(1)}" cy="${(50+40*Math.sin(r)).toFixed(1)}" r="2" fill="#fff" ${ln(.8)}/>`;}).join('')}`,
    kite:   u=>`<path d="M10 10 L90 10 L90 44 Q90 78 50 96 Q10 78 10 44 Z" fill="url(#${u}m)" ${ln(2)}/><path d="M18 17 L82 17 L82 44 Q82 72 50 87 Q18 72 18 44 Z" fill="url(#${u}e)" ${ln(1.2)}/><path d="M50 22 L56 40 L74 40 L60 52 L66 72 L50 60 L34 72 L40 52 L26 40 L44 40 Z" fill="url(#${u}g)" ${ln(1.2)}/>${gem(u,50,48,5)}<path d="M18 17 L82 17" stroke="#fff" stroke-width="1.2" opacity=".6"/>`,
    tower:  u=>`<path d="M14 6 L86 6 L86 80 L50 96 L14 80 Z" fill="url(#${u}m)" ${ln(2)}/><path d="M22 13 L78 13 L78 76 L50 88 L22 76 Z" fill="url(#${u}e)" ${ln(1.2)}/><path d="M50 18 L50 82 M30 40 L70 40" stroke="url(#${u}g)" stroke-width="7"/><path d="M50 18 L50 82 M30 40 L70 40" ${ln(1)} fill="none"/>${gem(u,50,40,6)}${[[22,13],[78,13],[22,76],[78,76]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="2.5" fill="url(#${u}g)" ${ln(.8)}/>`).join('')}`,
    mirror: u=>`<circle cx="50" cy="50" r="44" fill="url(#${u}g)" ${ln(2)}/><circle cx="50" cy="50" r="36" fill="url(#${u}e)" ${ln(1.2)}/><circle cx="50" cy="50" r="36" fill="url(#${u}x)" opacity=".7"/><path d="M28 36 L44 20 M30 52 L60 22 M56 78 L76 58" stroke="#fff" stroke-width="3" opacity=".75"/>${[0,90,180,270].map(a=>{const r=a*Math.PI/180;return gem(u,+(50+44*Math.cos(r)).toFixed(1),+(50+44*Math.sin(r)).toFixed(1),3.5);}).join('')}`,
    hood:   u=>`<path d="M14 88 Q8 40 30 20 Q50 4 70 20 Q92 40 86 88 L70 88 Q70 52 50 46 Q30 52 30 88 Z" fill="url(#${u}k)" ${ln(2)}/><path d="M30 88 Q30 52 50 46 Q70 52 70 88" fill="#0b0f18" opacity=".85"/><path d="M14 88 L86 88" stroke="url(#${u}e)" stroke-width="4"/><circle cx="42" cy="66" r="2" fill="url(#${u}e)"/><circle cx="58" cy="66" r="2" fill="url(#${u}e)"/>`,
    bandana:u=>`<path d="M12 62 Q12 24 50 22 Q88 24 88 62 Q50 50 12 62 Z" fill="url(#${u}e)" ${ln(2)}/><path d="M14 58 Q50 46 86 58" stroke="url(#${u}g)" stroke-width="2" fill="none"/><path d="M84 56 L98 74 L88 76 Z M84 56 L92 88 L80 82 Z" fill="url(#${u}e)" ${ln(1.4)}/>`,
    band:   u=>`<path d="M6 50 Q50 38 94 50 L94 62 Q50 50 6 62 Z" fill="#e8e4f0" ${ln(1.6)}/><path d="M28 42 Q50 36 72 42 L72 58 Q50 52 28 58 Z" fill="url(#${u}m)" ${ln(1.6)}/>${gem(u,50,49,5)}<path d="M92 54 L100 44 M92 58 L100 70" stroke="#e8e4f0" stroke-width="4"/>`,
    helmet: u=>`<path d="M14 66 Q12 18 50 14 Q88 18 86 66 L78 80 L22 80 Z" fill="url(#${u}m)" ${ln(2)}/><path d="M24 50 L76 50 L74 58 L26 58 Z" fill="#0b0f18"/><path d="M50 14 L50 50" stroke="url(#${u}g)" stroke-width="4"/><path d="M14 66 L86 66" stroke="url(#${u}e)" stroke-width="3"/><path d="M26 30 Q34 20 46 18" stroke="#fff" stroke-width="2.5" opacity=".7" fill="none"/>`,
    knight: u=>`<path d="M50 14 Q62 -4 86 2 Q74 10 64 18 Q80 14 94 22 Q78 26 62 24" fill="url(#${u}e)" ${ln(1.4)}/><path d="M18 90 L16 44 Q16 10 50 10 Q84 10 84 44 L82 90 Z" fill="url(#${u}m)" ${ln(2)}/><path d="M24 44 L76 44 L76 52 L24 52 Z" fill="#0b0f18"/><path d="M50 52 L50 86" stroke="#0b0f18" stroke-width="2"/>${[58,66,74].map(y=>`<path d="M36 ${y} L44 ${y} M56 ${y} L64 ${y}" stroke="#0b0f18" stroke-width="2"/>`).join('')}<path d="M16 40 L84 40" stroke="url(#${u}g)" stroke-width="4"/>${gem(u,50,26,5)}`,
    horned: u=>`<path d="M24 42 Q2 30 6 4 Q16 24 32 30 Z M76 42 Q98 30 94 4 Q84 24 68 30 Z" fill="#efe6d0" ${ln(1.6)}/><path d="M6 4 Q16 24 32 30 M94 4 Q84 24 68 30" stroke="#8a7a5a" stroke-width="1" fill="none"/><path d="M16 74 Q14 26 50 22 Q86 26 84 74 L72 84 L28 84 Z" fill="url(#${u}d)" ${ln(2)}/><path d="M28 54 L44 58 L44 64 L28 62 Z M72 54 L56 58 L56 64 L72 62 Z" fill="url(#${u}x)"/><path d="M28 54 L44 58 L44 64 L28 62 Z M72 54 L56 58 L56 64 L72 62 Z" fill="url(#${u}e)" opacity=".8"/><path d="M50 26 L50 50" stroke="url(#${u}g)" stroke-width="4"/>${gem(u,50,40,5)}`,
    samurai:u=>`<path d="M50 34 L20 2 L36 32 Z M50 34 L80 2 L64 32 Z" fill="url(#${u}g)" ${ln(1.4)}/><path d="M6 78 Q14 30 50 28 Q86 30 94 78 L80 72 Q50 62 20 72 Z" fill="url(#${u}d)" ${ln(2)}/>${[46,56,66].map(y=>`<path d="M${14+ (y-46)*.2} ${y+8} Q50 ${y-4} ${86-(y-46)*.2} ${y+8}" stroke="url(#${u}e)" stroke-width="2" fill="none"/>`).join('')}${gem(u,50,36,6)}`,
    tiara:  u=>`<path d="M6 70 Q50 48 94 70 L94 76 Q50 56 6 76 Z" fill="url(#${u}m)" ${ln(1.4)}/><path d="M26 62 L34 40 L42 58 L50 24 L58 58 L66 40 L74 62" fill="none" stroke="url(#${u}m)" stroke-width="4"/><path d="M26 62 L34 40 L42 58 L50 24 L58 58 L66 40 L74 62" fill="none" ${ln(1)}/>${gem(u,50,40,7)}${gem(u,34,48,3)}${gem(u,66,48,3)}`,
    witch:  u=>`<path d="M4 76 Q50 60 96 76 Q50 92 4 76 Z" fill="url(#${u}d)" ${ln(1.6)}/><path d="M26 72 Q40 40 46 18 Q52 2 74 8 Q60 12 62 26 L72 70 Q50 64 26 72 Z" fill="url(#${u}d)" ${ln(2)}/><path d="M28 64 Q50 56 70 62 L71 70 Q50 64 28 71 Z" fill="url(#${u}e)" ${ln(1)}/><path d="M44 54 l2 4 l4 1 l-4 1 l-2 4 l-2 -4 l-4 -1 l4 -1 Z" fill="url(#${u}g)"/>${gem(u,58,66,4)}`,
    goggles:u=>`<path d="M4 50 Q50 38 96 50" stroke="url(#${u}k)" stroke-width="9" fill="none"/><circle cx="32" cy="50" r="17" fill="url(#${u}m)" ${ln(1.6)}/><circle cx="68" cy="50" r="17" fill="url(#${u}m)" ${ln(1.6)}/><circle cx="32" cy="50" r="12" fill="url(#${u}e)" ${ln(1.2)}/><circle cx="68" cy="50" r="12" fill="url(#${u}e)" ${ln(1.2)}/><path d="M24 46 L32 40 M60 46 L68 40" stroke="#fff" stroke-width="3"/>`,
    crown:  u=>`<path d="M10 80 L8 30 L28 50 L38 22 L50 42 L62 22 L72 50 L92 30 L90 80 Z" fill="url(#${u}g)" ${ln(2)}/><rect x="10" y="68" width="80" height="12" fill="url(#${u}g)" ${ln(1.4)}/><path d="M12 70 L88 70" stroke="#fff" stroke-width="1" opacity=".6"/>${gem(u,50,58,7)}${gem(u,26,62,3.5)}${gem(u,74,62,3.5)}<circle cx="8" cy="28" r="3" fill="#fff6c8" ${ln(1)}/><circle cx="92" cy="28" r="3" fill="#fff6c8" ${ln(1)}/><circle cx="38" cy="20" r="3" fill="#fff6c8" ${ln(1)}/><circle cx="62" cy="20" r="3" fill="#fff6c8" ${ln(1)}/>`,
    tunic:  u=>`<path d="M32 8 L12 18 L8 48 L22 50 L22 92 L78 92 L78 50 L92 48 L88 18 L68 8 L50 26 Z" fill="url(#${u}k)" ${ln(2)}/><path d="M32 8 L50 26 L68 8" fill="none" stroke="url(#${u}e)" stroke-width="3"/><path d="M50 26 L50 92" stroke="#0b0f18" stroke-width="1.2"/><rect x="22" y="60" width="56" height="7" fill="url(#${u}d)" ${ln(1)}/><rect x="45" y="58" width="10" height="11" fill="url(#${u}g)" ${ln(1)}/>`,
    armor:  u=>`<path d="M28 8 L10 20 L8 48 L22 52 L24 92 L76 92 L78 52 L92 48 L90 20 L72 8 L50 18 Z" fill="url(#${u}k)" ${ln(2)}/><path d="M30 28 L50 36 L70 28 L70 64 L50 74 L30 64 Z" fill="url(#${u}m)" ${ln(1.4)}/><path d="M30 46 L70 46 M50 36 L50 74" stroke="#0b0f18" stroke-width="1"/><path d="M8 24 Q18 14 28 22 L26 40 Q14 40 8 34 Z M92 24 Q82 14 72 22 L74 40 Q86 40 92 34 Z" fill="url(#${u}m)" ${ln(1.4)}/>${gem(u,50,46,4)}<rect x="24" y="78" width="52" height="5" fill="url(#${u}e)"/>`,
    mail:   u=>`<path d="M28 8 L10 20 L8 50 L24 54 L24 92 L76 92 L76 54 L92 50 L90 20 L72 8 L50 20 Z" fill="url(#${u}m)" ${ln(2)}/>${[28,36,44,52,60,68,76,84].map(y=>`<path d="M24 ${y} ${Array.from({length:9},(_,i)=>`Q${27+i*6} ${y+4} ${30+i*6} ${y}`).join(' ')}" fill="none" stroke="#55606e" stroke-width="1.1"/>`).join('')}<rect x="24" y="56" width="52" height="7" fill="url(#${u}e)" ${ln(1)}/><path d="M28 8 L50 20 L72 8" stroke="url(#${u}g)" stroke-width="3" fill="none"/>`,
    plate:  u=>`<path d="M26 6 L6 20 L6 50 L22 54 L24 92 L76 92 L78 54 L94 50 L94 20 L74 6 L50 16 Z" fill="url(#${u}m)" ${ln(2)}/><path d="M6 20 Q16 8 30 14 L26 40 Q12 42 6 34 Z M94 20 Q84 8 70 14 L74 40 Q88 42 94 34 Z" fill="url(#${u}d)" ${ln(1.4)}/><path d="M32 24 L50 32 L68 24 L68 62 L50 72 L32 62 Z" fill="url(#${u}e)" ${ln(1.4)}/><path d="M50 32 L50 72" stroke="url(#${u}g)" stroke-width="3"/>${gem(u,50,46,6)}<path d="M24 78 L76 78 M24 86 L76 86" stroke="#55606e" stroke-width="1.4"/><path d="M26 6 L50 16 L74 6" stroke="url(#${u}g)" stroke-width="3" fill="none"/>`,
    coat:   u=>`<path d="M36 4 L22 10 L16 30 L28 30 Z M64 4 L78 10 L84 30 L72 30 Z" fill="url(#${u}d)" ${ln(1.4)}/><path d="M32 8 L12 18 L6 54 L20 56 L14 98 L86 98 L80 56 L94 54 L88 18 L68 8 L56 40 L44 40 Z" fill="url(#${u}d)" ${ln(2)}/><path d="M44 40 L40 98 M56 40 L60 98" stroke="url(#${u}e)" stroke-width="2.5"/><rect x="20" y="58" width="60" height="6" fill="url(#${u}k)" ${ln(1)}/><rect x="45" y="56" width="10" height="10" fill="url(#${u}g)" ${ln(1)}/>`,
    cape:   u=>`<path d="M30 12 Q50 22 70 12 L90 94 Q70 88 50 96 Q30 88 10 94 Z" fill="url(#${u}d)" ${ln(2)}/><path d="M30 12 Q50 22 70 12 L72 20 Q50 30 28 20 Z" fill="url(#${u}e)" ${ln(1.2)}/><path d="M38 36 Q34 66 22 90 M50 34 L50 92 M62 36 Q66 66 78 90" stroke="url(#${u}e)" stroke-width="1.4" fill="none" opacity=".7"/>${gem(u,50,20,5)}`,
    robe:   u=>`<path d="M32 6 L14 18 L4 62 L20 64 L12 98 L88 98 L80 64 L96 62 L86 18 L68 6 L50 20 Z" fill="url(#${u}d)" ${ln(2)}/><path d="M32 6 L50 20 L68 6" stroke="url(#${u}g)" stroke-width="3" fill="none"/><path d="M50 20 L50 98" stroke="url(#${u}g)" stroke-width="4"/><path d="M12 98 L88 98" stroke="url(#${u}g)" stroke-width="3"/><path d="M30 46 l2 5 l5 1 l-5 1 l-2 5 l-2 -5 l-5 -1 l5 -1 Z M70 70 l2 5 l5 1 l-5 1 l-2 5 l-2 -5 l-5 -1 l5 -1 Z M34 80 l1.5 3 l3 1 l-3 1 l-1.5 3 l-1.5 -3 l-3 -1 l3 -1 Z" fill="url(#${u}e)"/>${gem(u,50,40,5)}`,
    ninja:  u=>`<path d="M32 8 L12 18 L8 48 L22 50 L24 92 L76 92 L78 50 L92 48 L88 18 L68 8 L50 30 Z" fill="#1a1c2a" ${ln(2)}/><path d="M26 10 Q50 26 74 10 Q74 22 62 26 L92 30 L84 36 L60 32 Q50 36 40 32 Z" fill="url(#${u}e)" ${ln(1.2)}/><rect x="24" y="56" width="52" height="7" fill="url(#${u}e)" ${ln(1)}/><path d="M32 70 L44 70 M56 70 L68 70" stroke="#2e3244" stroke-width="2"/>`,
    amulet: u=>`<path d="M30 6 Q50 30 70 6" fill="none" stroke="url(#${u}g)" stroke-width="2.5"/><path d="M50 30 L72 46 L66 80 L50 94 L34 80 L28 46 Z" fill="url(#${u}g)" ${ln(1.6)}/>${gem(u,50,60,12)}`,
    ring:   u=>`<ellipse cx="50" cy="62" rx="30" ry="26" fill="none" stroke="url(#${u}g)" stroke-width="8"/><ellipse cx="50" cy="62" rx="30" ry="26" fill="none" ${ln(1)}/><ellipse cx="50" cy="62" rx="22" ry="18" fill="none" ${ln(1)}/><path d="M36 38 L42 26 L58 26 L64 38 Z" fill="url(#${u}g)" ${ln(1.4)}/>${gem(u,50,26,10)}`,
    pendant:u=>`<path d="M14 6 Q50 54 86 6" fill="none" stroke="url(#${u}m)" stroke-width="2.5"/><circle cx="50" cy="66" r="24" fill="url(#${u}m)" ${ln(1.6)}/><circle cx="50" cy="66" r="17" fill="url(#${u}d)" ${ln(1)}/><circle cx="50" cy="66" r="22" fill="url(#${u}x)" opacity=".8"/>${gem(u,50,66,9)}`,
    bracelet:u=>`<path d="M12 40 Q12 26 50 26 Q88 26 88 40 L88 66 Q88 80 50 80 Q12 80 12 66 Z" fill="url(#${u}m)" ${ln(1.8)}/><path d="M12 40 Q12 54 50 54 Q88 54 88 40" fill="none" ${ln(1.2)}/><path d="M18 62 Q50 74 82 62" stroke="url(#${u}g)" stroke-width="3" fill="none"/>${gem(u,50,64,7)}`,
    shoe:   u=>`<path d="M30 6 L56 6 L58 58 L86 66 Q96 70 94 86 L22 86 L24 50 Z" fill="url(#${u}k)" ${ln(2)}/><path d="M30 6 L56 6 L56 30 L28 30 Z" fill="url(#${u}m)" ${ln(1.4)}/><path d="M58 58 L86 66 Q96 70 94 86 L60 86 Z" fill="url(#${u}m)" ${ln(1.4)}/><rect x="20" y="84" width="76" height="8" rx="2" fill="url(#${u}d)" ${ln(1.2)}/>${gem(u,42,18,4)}<path d="M28 40 L56 40" stroke="url(#${u}e)" stroke-width="3"/>`,
    belt:   u=>`<rect x="2" y="38" width="96" height="22" rx="3" fill="url(#${u}k)" ${ln(1.6)}/><path d="M2 44 L98 44 M2 54 L98 54" stroke="#c8a060" stroke-width="1" stroke-dasharray="3 3"/><rect x="34" y="30" width="32" height="38" rx="4" fill="url(#${u}g)" ${ln(1.8)}/><rect x="41" y="37" width="18" height="24" rx="2" fill="url(#${u}d)" ${ln(1)}/>${gem(u,50,49,6)}`,
    glove:  u=>`<path d="M24 94 L22 50 Q20 34 30 32 L32 22 Q34 12 42 14 L44 24 L46 10 Q50 4 56 8 L58 24 L62 14 Q68 10 72 16 L72 40 Q80 34 84 42 L76 66 L74 94 Z" fill="url(#${u}m)" ${ln(1.8)}/>${[24,30,36].map(y=>`<path d="M30 ${y+8} L70 ${y+8}" stroke="#55606e" stroke-width="1"/>`).join('')}<rect x="20" y="70" width="58" height="24" rx="3" fill="url(#${u}d)" ${ln(1.4)}/>${gem(u,49,82,6)}`,
    badge:  u=>`<path d="M50 4 L84 16 L84 48 Q84 78 50 96 Q16 78 16 48 L16 16 Z" fill="url(#${u}g)" ${ln(1.8)}/><path d="M50 12 L76 22 L76 48 Q76 72 50 86 Q24 72 24 48 L24 22 Z" fill="url(#${u}d)" ${ln(1)}/><path d="M50 22 L60 44 L50 76 L40 44 Z" fill="url(#${u}m)" ${ln(1)}/><path d="M32 40 L68 40" stroke="url(#${u}g)" stroke-width="3"/>${gem(u,50,40,5)}`,
    scarf:  u=>`<path d="M14 30 Q50 52 86 30 L88 44 Q50 66 12 44 Z" fill="url(#${u}e)" ${ln(1.8)}/><path d="M60 50 L86 94 L72 90 L66 98 L48 56 Z" fill="url(#${u}e)" ${ln(1.6)}/><path d="M66 60 L80 88" stroke="#fff" stroke-width="1.4" opacity=".5"/>`,
    watch:  u=>`<path d="M50 4 L50 14" stroke="url(#${u}g)" stroke-width="5"/><circle cx="50" cy="8" r="5" fill="none" stroke="url(#${u}g)" stroke-width="3"/><circle cx="50" cy="56" r="38" fill="url(#${u}g)" ${ln(1.8)}/><circle cx="50" cy="56" r="30" fill="#f4f0e4" ${ln(1)}/>${Array.from({length:12},(_,i)=>{const r=i*Math.PI/6;return `<path d="M${(50+25*Math.sin(r)).toFixed(1)} ${(56-25*Math.cos(r)).toFixed(1)} L${(50+28*Math.sin(r)).toFixed(1)} ${(56-28*Math.cos(r)).toFixed(1)}" stroke="#2a2a3a" stroke-width="${i%3?1:2}"/>`;}).join('')}<path d="M50 56 L50 34 M50 56 L64 62" stroke="#1a1a2a" stroke-width="2.4"/>${gem(u,50,56,3)}`,
    fang:   u=>`<path d="M14 10 Q50 30 86 10" fill="none" stroke="url(#${u}k)" stroke-width="3"/><path d="M34 22 Q50 30 66 22 Q70 62 50 96 Q30 62 34 22 Z" fill="#f2ead6" ${ln(1.8)}/><path d="M40 30 Q42 62 50 86" stroke="#c8b890" stroke-width="2" fill="none"/><rect x="36" y="16" width="28" height="12" rx="3" fill="url(#${u}g)" ${ln(1.4)}/>${gem(u,50,22,4)}`,
    wing:   u=>`<path d="M50 34 Q30 6 4 14 Q16 22 10 30 Q24 30 18 42 Q32 40 28 54 Q42 50 44 64 Q52 52 50 34 Z M50 34 Q70 6 96 14 Q84 22 90 30 Q76 30 82 42 Q68 40 72 54 Q58 50 56 64 Q48 52 50 34 Z" fill="#f4f6fc" ${ln(1.6)}/><path d="M50 34 Q30 6 4 14 M50 34 Q70 6 96 14" stroke="url(#${u}e)" stroke-width="2" fill="none"/>${gem(u,50,44,7)}`,
    orb:    u=>`<path d="M22 94 L78 94 L70 76 Q50 68 30 76 Z" fill="url(#${u}g)" ${ln(1.6)}/><path d="M30 78 Q20 60 28 46 M70 78 Q80 60 72 46" stroke="url(#${u}g)" stroke-width="4" fill="none"/><circle cx="50" cy="44" r="42" fill="url(#${u}x)"/><circle cx="50" cy="44" r="26" fill="url(#${u}e)" ${ln(1.6)}/><circle cx="50" cy="44" r="26" fill="url(#${u}x)" opacity=".6"/><circle cx="41" cy="34" r="6" fill="#fff" opacity=".85"/>`,
    medal:  u=>`<path d="M28 2 L42 42 L50 36 L58 42 L72 2 L58 2 L50 26 L42 2 Z" fill="url(#${u}e)" ${ln(1.4)}/><circle cx="50" cy="66" r="30" fill="url(#${u}g)" ${ln(1.8)}/><circle cx="50" cy="66" r="22" fill="url(#${u}g)" ${ln(1)}/><path d="M50 48 L55 61 L69 61 L58 69 L62 83 L50 75 L38 83 L42 69 L31 61 L45 61 Z" fill="url(#${u}m)" ${ln(1)}/>${gem(u,50,66,4)}`,
  };
  function iconG(g, u){ return (ICON[g.type] || ICON.round)(u); }
  /* ---------- 3D（game3d.js と 3d/ の中身。作り方は tools3d/README.md） ----------
     そうび・ボスの絵は Blender で作った画像。読めないときは、下の SVG の絵にもどる */
  const HOME = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  function svg(g, size){
    const z = size||64, star = g.r==='N' || g.r==='R' ? '' : `<svg class="g3-spk" viewBox="0 0 100 100" aria-hidden="true"><path d="M86 4 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 l7 -2.5z${g.r==='SR'?'':' M10 74 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z'}" fill="#fff" opacity=".95"/></svg>`;
    return `<span class="gr-ico g3-ico ${g.r}" style="width:${z}px;height:${z}px"><img src="${HOME}3d/icon/${g.id}.webp" width="${z}" height="${z}" alt="" loading="lazy" decoding="async" onerror="Gear.noImg(this,'${g.id}',${z})">${star}</span>`;
  }
  function bossSVG(bo, size, hurt){
    return `<img class="g3-boss${hurt?' hurt':''}" src="${HOME}3d/icon/${bo.id.replace('b','k')}.webp" width="${size}" height="${size}" alt="" loading="lazy" decoding="async" onerror="Gear.noImg(this,'${bo.id}',${size})">`;
  }
  function noImg(el, id, size){ const bo = BOSSES.find(b=>b.id===id), p = bo ? el : el.parentNode; if (p) p.outerHTML = bo ? bossSVG2(bo, size) : svg2(BY[id], size); }
  function svg2(g, size){
    const u = 'gi' + (++UID), e = EK[g.e];
    const lr = g.r==='LR' ? `<g class="gr-lr" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="url(#${u}lr)"/><g class="gr-lrr" style="transform-origin:50px 50px">${Array.from({length:12},(_,k)=>`<path d="M50 50 L${50+48*Math.cos((k*30-4)*Math.PI/180)} ${50+48*Math.sin((k*30-4)*Math.PI/180)} L${50+48*Math.cos((k*30+4)*Math.PI/180)} ${50+48*Math.sin((k*30+4)*Math.PI/180)}Z" fill="#fff3c8" opacity="${k%2?.18:.32}"/>`).join('')}<circle cx="50" cy="50" r="44" fill="none" stroke="#f2e2a8" stroke-width="1.2" stroke-dasharray="2 4" opacity=".8"/></g></g>` : '';
    const sp = g.r==='LR' ? `<path d="M86 4 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 l7 -2.5z M10 74 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z M14 6 l1.6 4.4 l4.4 1.6 l-4.4 1.6 l-1.6 4.4 l-1.6 -4.4 l-4.4 -1.6 l4.4 -1.6z M88 80 l1.6 4.4 l4.4 1.6 l-4.4 1.6 l-1.6 4.4 l-1.6 -4.4 l-4.4 -1.6 l4.4 -1.6z" fill="#fffbe6" opacity=".95"/>`
           : g.r==='SSR' || g.r==='UR' ? `<path d="M86 4 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 l7 -2.5z M10 74 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2z" fill="#fff" opacity=".95"/>`
           : g.r==='SR' ? `<path d="M86 4 l2.5 7 l7 2.5 l-7 2.5 l-2.5 7 l-2.5 -7 l-7 -2.5 l7 -2.5z" fill="#fff" opacity=".9"/>` : '';
    return `<svg class="gr-ico" width="${size||64}" height="${size||64}" style="width:${size||64}px;height:${size||64}px;flex:none;overflow:visible" viewBox="0 0 100 100" aria-hidden="true">${defs(u,e)}${g.r==='LR'?`<defs><radialGradient id="${u}lr"><stop offset="0" stop-color="#fffbe6" stop-opacity=".9"/><stop offset=".45" stop-color="#f2e2a8" stop-opacity=".45"/><stop offset="1" stop-color="#f2e2a8" stop-opacity="0"/></radialGradient></defs>`:''}${lr}${iconG(g,u)}${sp}</svg>`;
  }

  // 主人公：等身の高いファンタジーRPGの剣士。つけているそうびが見た目に出る
  function heroSVG(S, size){
    st(S);
    const u = 'gh' + (++UID);
    const eq = k => BY[S.equip[k]];
    const w = eq('w'), s = eq('s'), h = eq('h'), b = eq('b'), a = eq('a');
    const be = b ? EK[b.e] : {c:'#3a4a6a', l:'#8aa0c8', d:'#141c2e'};
    const sb = setBonus(S), aura = sb ? EK[sb.e] : null;
    const nest = (g, x, y, sz, rot) => { if (!g) return ''; const v = 'gn' + (++UID); return `<g transform="translate(${x} ${y}) rotate(${rot||0} ${sz/2} ${sz/2}) scale(${sz/100})">${defs(v,EK[g.e])}${iconG(g,v)}</g>`; };
    const bt = b ? b.type : 'tunic';
    const heavy = bt==='plate' || bt==='armor' || bt==='mail';
    const longc = bt==='coat' || bt==='robe';
    const cloak = bt==='cape' || bt==='coat' || (sb && sb.n>=5);
    const ht = h ? h.type : '';
    const fullHelm = ht==='knight';
    const tor = `url(#${u}b)`;
    const SK1 = '#f2d6bf', SK2 = '#c99a7c', HAIR = '#2a2e3e', HAIR2 = '#4a5470';
    // あたまのそうび
    let head = '';
    if (h){
      const v = 'gn' + (++UID), d = defs(v, EK[h.e]);
      const M = `url(#${v}m)`, G = `url(#${v}g)`, E = `url(#${v}e)`, D = `url(#${v}d)`;
      if (ht==='helmet') head = `${d}<path d="M58 40 Q58 14 80 12 Q102 14 102 40 L100 46 L60 46 Z" fill="${M}" ${ln(1.6)}/><path d="M80 12 L80 40" stroke="${G}" stroke-width="3"/><path d="M58 40 L102 40" stroke="${E}" stroke-width="3"/>`;
      else if (ht==='knight') head = `${d}<path d="M80 14 Q90 -2 110 2 Q98 10 90 16" fill="${E}" ${ln(1.2)}/><path d="M60 64 L58 34 Q58 12 80 12 Q102 12 102 34 L100 64 Z" fill="${M}" ${ln(1.8)}/><path d="M64 38 L96 38 L96 44 L64 44 Z" fill="#05070c"/><path d="M80 44 L80 62" stroke="#05070c" stroke-width="1.6"/><path d="M58 32 L102 32" stroke="${G}" stroke-width="3"/>`;
      else if (ht==='horned') head = `${d}<path d="M62 34 Q44 24 46 4 Q54 20 66 24 Z M98 34 Q116 24 114 4 Q106 20 94 24 Z" fill="#efe6d0" ${ln(1.4)}/><path d="M58 40 Q58 14 80 12 Q102 14 102 40 L98 46 L62 46 Z" fill="${D}" ${ln(1.6)}/><path d="M80 14 L80 34" stroke="${G}" stroke-width="3"/>`;
      else if (ht==='samurai') head = `${d}<path d="M80 22 L62 0 L72 22 Z M80 22 L98 0 L88 22 Z" fill="${G}" ${ln(1.2)}/><path d="M52 50 Q56 18 80 16 Q104 18 108 50 L98 46 Q80 40 62 46 Z" fill="${D}" ${ln(1.6)}/><circle cx="80" cy="22" r="4" fill="${E}" ${ln(1)}/>`;
      else if (ht==='crown') head = `${d}<path d="M62 28 L60 8 L70 18 L75 4 L80 16 L85 4 L90 18 L100 8 L98 28 Z" fill="${G}" ${ln(1.4)}/><circle cx="80" cy="22" r="3" fill="${E}" ${ln(.8)}/>`;
      else if (ht==='tiara') head = `${d}<path d="M60 30 Q80 22 100 30" stroke="${M}" stroke-width="3" fill="none"/><path d="M80 18 L84 26 L80 32 L76 26 Z" fill="${E}" ${ln(1)}/>`;
      else if (ht==='witch') head = `${d}<path d="M50 30 Q80 22 110 30 Q80 40 50 30 Z" fill="${D}" ${ln(1.4)}/><path d="M64 28 Q74 10 82 -6 Q92 -10 100 -2 Q90 -2 90 6 L96 28 Z" fill="${D}" ${ln(1.6)}/><path d="M64 27 L96 27" stroke="${E}" stroke-width="3"/>`;
      else if (ht==='hood') head = `${d}<path d="M54 60 Q50 18 80 10 Q110 18 106 60 L100 64 Q102 28 80 24 Q58 28 60 64 Z" fill="url(#${v}k)" ${ln(1.6)}/>`;
      else if (ht==='goggles') head = `${d}<path d="M58 28 Q80 22 102 28" stroke="url(#${v}k)" stroke-width="5" fill="none"/><circle cx="72" cy="25" r="6" fill="${E}" ${ln(1)}/><circle cx="88" cy="25" r="6" fill="${E}" ${ln(1)}/>`;
      else head = `${d}<path d="M58 30 Q80 22 102 30 L102 35 Q80 28 58 35 Z" fill="${ht==='band'?'#e8e4f0':E}" ${ln(1.2)}/><path d="M102 32 L114 26 M102 34 L112 44" stroke="${ht==='band'?'#e8e4f0':E}" stroke-width="3"/>${ht==='band'?`<rect x="72" y="25" width="16" height="7" fill="${M}" ${ln(1)}/>`:''}`;
    }
    return `<svg width="${size||160}" height="${Math.round((size||160)*1.375)}" viewBox="0 0 160 220" aria-hidden="true">
      <defs>
        <linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${be.c}"/><stop offset=".5" stop-color="${shade(be.c,-.4)}"/><stop offset="1" stop-color="${be.d}"/></linearGradient>
        <linearGradient id="${u}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${be.d}"/><stop offset="1" stop-color="#05070c"/></linearGradient>
        <linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#c8d2de"/><stop offset="1" stop-color="#3a4250"/></linearGradient>
        <linearGradient id="${u}p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1a1e2c"/><stop offset=".5" stop-color="#363c52"/><stop offset="1" stop-color="#12151e"/></linearGradient>
        <linearGradient id="${u}h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${HAIR2}"/><stop offset="1" stop-color="${HAIR}"/></linearGradient>
        <radialGradient id="${u}a"><stop offset="0" stop-color="${aura?aura.c:'#fff'}" stop-opacity=".55"/><stop offset="1" stop-color="${aura?aura.c:'#fff'}" stop-opacity="0"/></radialGradient>
      </defs>
      ${aura?`<ellipse cx="80" cy="120" rx="78" ry="104" fill="url(#${u}a)"/>`:''}
      <ellipse cx="80" cy="212" rx="44" ry="6" fill="#000" opacity=".35"/>
      ${cloak?`<path d="M56 74 Q40 140 30 206 Q80 214 130 206 Q120 140 104 74 Z" fill="url(#${u}c)" ${ln(1.6)}/><path d="M56 74 Q40 140 30 206" stroke="${be.c}" stroke-width="1.5" fill="none" opacity=".6"/>`:''}
      ${nest(w, 92, 40, 100, 0)}
      <path d="M66 140 L62 196 L76 196 L80 148 L84 196 L98 196 L94 140 Z" fill="url(#${u}p)" ${ln(1.6)}/>
      <path d="M60 186 L78 186 L78 206 L56 206 Q56 196 60 186 Z M100 186 L82 186 L82 206 L104 206 Q104 196 100 186 Z" fill="${heavy?`url(#${u}m)`:'#3a2618'}" ${ln(1.6)}/>
      <path d="M58 76 Q80 68 102 76 L${longc?110:104} ${longc?196:146} L${longc?50:56} ${longc?196:146} Z" fill="${tor}" ${ln(1.8)}/>
      <path d="M58 76 Q80 68 102 76 L96 92 Q80 86 64 92 Z" fill="#05070c" opacity=".35"/>
      ${heavy?`<path d="M66 90 L80 96 L94 90 L94 124 L80 132 L66 124 Z" fill="url(#${u}m)" ${ln(1.4)}/><path d="M80 96 L80 132" stroke="${be.c}" stroke-width="2.5"/><path d="M46 78 Q58 66 70 80 L64 98 Q48 96 46 78 Z M114 78 Q102 66 90 80 L96 98 Q112 96 114 78 Z" fill="url(#${u}m)" ${ln(1.4)}/>`:`<path d="M80 78 L80 ${longc?196:146}" stroke="#05070c" stroke-width="1.2" opacity=".6"/><path d="M70 74 L80 90 L90 74" fill="none" stroke="${be.l}" stroke-width="2"/>`}
      <rect x="${longc?54:58}" y="134" width="${longc?52:44}" height="7" fill="#2a1a10" ${ln(1.2)}/><rect x="76" y="132" width="8" height="11" fill="#d8b04a" ${ln(1)}/>
      <path d="M60 82 Q50 106 46 128" stroke="${tor}" stroke-width="13" stroke-linecap="round" fill="none"/><path d="M100 82 Q112 100 116 118" stroke="${tor}" stroke-width="13" stroke-linecap="round" fill="none"/>
      <path d="M60 82 Q50 106 46 128 M100 82 Q112 100 116 118" stroke="${O}" stroke-width="1.2" fill="none" opacity=".5"/>
      <circle cx="45" cy="132" r="6.5" fill="${heavy?`url(#${u}m)`:SK1}" ${ln(1.2)}/><circle cx="117" cy="122" r="6.5" fill="${heavy?`url(#${u}m)`:SK1}" ${ln(1.2)}/>
      <path d="M74 60 L74 72 L86 72 L86 60 Z" fill="${SK2}"/>
      <path d="M64 38 Q64 20 80 20 Q96 20 96 38 L96 48 Q94 62 80 66 Q66 62 64 48 Z" fill="${SK1}" ${ln(1.6)}/>
      ${fullHelm?'':`<path d="M70 44 L77 45 L76 49 L70 48 Z M90 44 L83 45 L84 49 L90 48 Z" fill="#1c2236"/><path d="M71 45.5 L74 45.8" stroke="${be.l}" stroke-width="1.6"/><path d="M89 45.5 L86 45.8" stroke="${be.l}" stroke-width="1.6"/><path d="M68 41 L77 42.5 M92 41 L83 42.5" stroke="#1c2236" stroke-width="1.8"/><path d="M80 48 L79 54 L81 54" stroke="${SK2}" stroke-width="1" fill="none"/><path d="M76 58 L84 58" stroke="#8a4a3a" stroke-width="1.4"/>
      <path d="M60 46 Q56 22 70 14 Q66 4 80 8 Q92 0 98 10 Q110 12 104 26 Q108 38 100 50 Q100 34 94 28 L90 36 L86 26 L80 34 L76 26 L70 36 L68 28 Q62 34 60 46 Z" fill="url(#${u}h)" ${ln(1.6)}/><path d="M66 22 Q74 14 86 14" stroke="#8a96b8" stroke-width="1.5" fill="none" opacity=".7"/>`}
      ${head}
      ${a ? nest(a, 71, 98, 18, 0) : ''}
      ${nest(s, 8, 98, 62, 0)}
    </svg>`;
  }

  // ボス：ダークファンタジー風。形は種類ごとに描き分け
  function bossSVG2(bo, size, hurt){
    const u = 'gb' + (++UID), c = bo.c, l = shade(c,.45), d = shade(c,-.55), k = bo.kind;
    const eye = bo.eye || '#ff3a3a';
    const df = `<defs><linearGradient id="${u}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>
      <linearGradient id="${u}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9aa4b4"/><stop offset=".5" stop-color="#4a5262"/><stop offset="1" stop-color="#14181f"/></linearGradient>
      <radialGradient id="${u}e"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${eye}"/><stop offset="1" stop-color="${eye}" stop-opacity="0"/></radialGradient>
      <radialGradient id="${u}a"><stop offset="0" stop-color="${eye}" stop-opacity=".35"/><stop offset="1" stop-color="${eye}" stop-opacity="0"/></radialGradient></defs>`;
    const S = `fill="url(#${u}s)" ${ln(2)}`, Mt = `fill="url(#${u}m)" ${ln(1.6)}`;
    const eyes = (x1,y1,x2,y2,r) => `<circle cx="${x1}" cy="${y1}" r="${r*2.4}" fill="url(#${u}e)"/><circle cx="${x2}" cy="${y2}" r="${r*2.4}" fill="url(#${u}e)"/><ellipse cx="${x1}" cy="${y1}" rx="${r}" ry="${r*.55}" fill="#fff"/><ellipse cx="${x2}" cy="${y2}" rx="${r}" ry="${r*.55}" fill="#fff"/>`;
    const horns = (x,y,s) => `<path d="M${x-14*s} ${y} Q${x-40*s} ${y-20*s} ${x-34*s} ${y-50*s} Q${x-26*s} ${y-26*s} ${x-6*s} ${y-10*s} Z M${x+14*s} ${y} Q${x+40*s} ${y-20*s} ${x+34*s} ${y-50*s} Q${x+26*s} ${y-26*s} ${x+6*s} ${y-10*s} Z" fill="#e8dcc0" ${ln(1.6)}/>`;
    const wings = (o) => `<path d="M70 90 Q30 40 4 50 Q18 64 10 76 Q26 76 20 92 Q36 90 32 108 Q50 100 66 118 Z M130 90 Q170 40 196 50 Q182 64 190 76 Q174 76 180 92 Q164 90 168 108 Q150 100 134 118 Z" fill="${shade(c,-.35)}" opacity="${o||1}" ${ln(1.6)}/><path d="M70 90 Q40 60 10 56 M70 96 Q40 80 20 90 M130 90 Q160 60 190 56 M130 96 Q160 80 180 90" stroke="${d}" stroke-width="1.5" fill="none"/>`;
    let g = '';
    if (k==='ooze') g = `<path d="M30 176 Q20 130 50 100 Q66 60 100 56 Q134 60 150 100 Q180 130 170 176 Q150 168 140 178 Q120 168 100 178 Q80 168 60 178 Q44 168 30 176 Z" ${S}/><path d="M60 88 Q80 70 100 70" stroke="#fff" stroke-width="4" opacity=".35" fill="none"/>${eyes(82,118,118,118,8)}<path d="M76 146 Q100 160 124 146 L118 152 L112 146 L106 154 L100 146 L94 154 L88 146 L82 152 Z" fill="#05070c"/><circle cx="56" cy="160" r="5" fill="${l}" opacity=".6"/><circle cx="148" cy="150" r="4" fill="${l}" opacity=".6"/>`;
    else if (k==='goblin') g = `<path d="M60 196 L70 150 L130 150 L140 196 Z" fill="#3a2a1a" ${ln(1.6)}/><path d="M56 150 Q50 108 100 100 Q150 108 144 150 Z" ${S}/><path d="M64 112 L136 112 L130 150 L70 150 Z" ${Mt}/><path d="M40 70 L66 82 L58 92 Z M160 70 L134 82 L142 92 Z" ${S}/><path d="M62 70 Q64 34 100 32 Q136 34 138 70 Q136 100 100 104 Q64 100 62 70 Z" ${S}/><path d="M60 58 Q70 28 100 26 Q130 28 140 58 L132 54 Q100 40 68 54 Z" ${Mt}/>${eyes(84,70,116,70,6)}<path d="M80 88 L120 88 L116 94 L110 90 L104 96 L98 90 L92 96 L86 90 Z" fill="#05070c"/><path d="M150 40 L170 160" stroke="#4a3220" stroke-width="7"/><path d="M146 24 L170 30 L176 56 L156 52 Z" ${Mt}/>`;
    else if (k==='ghost') g = `<circle cx="100" cy="90" r="90" fill="url(#${u}a)"/><path d="M40 190 Q46 130 50 90 Q56 30 100 26 Q144 30 150 90 Q154 130 160 190 Q144 172 132 192 Q120 170 108 192 Q96 170 86 192 Q74 172 64 192 Q52 172 40 190 Z" ${S} opacity=".92"/><path d="M60 80 Q66 40 100 36 Q134 40 140 80 Q120 60 100 62 Q80 60 60 80 Z" fill="#05070c" opacity=".55"/>${eyes(84,86,116,86,7)}<path d="M84 116 Q100 134 116 116 Q100 124 84 116 Z" fill="#05070c"/><path d="M30 120 Q14 140 22 160 M170 120 Q186 140 178 160" stroke="${l}" stroke-width="3" fill="none" opacity=".6"/>`;
    else if (k==='gargoyle') g = `${wings()}<path d="M64 196 L70 150 L84 150 L84 196 Z M136 196 L130 150 L116 150 L116 196 Z" ${S}/><path d="M62 160 Q56 100 100 94 Q144 100 138 160 Z" ${S}/><path d="M80 112 Q100 104 120 112 M78 128 Q100 120 122 128 M80 144 Q100 136 120 144" stroke="${d}" stroke-width="2" fill="none"/>${horns(100,56,0.9)}<path d="M70 70 Q70 38 100 36 Q130 38 130 70 Q128 96 100 100 Q72 96 70 70 Z" ${S}/>${eyes(87,68,113,68,5.5)}<path d="M86 86 L114 86 L110 92 L106 88 L100 94 L94 88 L90 92 Z" fill="#05070c"/><path d="M84 92 L80 102 M116 92 L120 102" stroke="#e8dcc0" stroke-width="3"/>`;
    else if (k==='golem') g = `<path d="M44 196 L50 150 L84 150 L80 196 Z M156 196 L150 150 L116 150 L120 196 Z" ${S}/><path d="M40 156 L30 88 L66 60 L134 60 L170 88 L160 156 Z" ${S}/><path d="M66 60 L80 96 L120 96 L134 60 M30 88 L80 96 M170 88 L120 96 M80 96 L76 156 M120 96 L124 156" stroke="${d}" stroke-width="2.5" fill="none"/><path d="M20 90 L4 150 L26 168 L40 110 Z M180 90 L196 150 L174 168 L160 110 Z" ${S}/><path d="M76 62 L76 30 L124 30 L124 62 Z" ${S}/><path d="M84 44 L116 44" stroke="#05070c" stroke-width="7"/>${eyes(92,44,108,44,4.5)}<circle cx="100" cy="124" r="22" fill="url(#${u}e)"/><path d="M100 110 L112 124 L100 138 L88 124 Z" fill="${eye}" ${ln(1.2)}/>`;
    else if (k==='dragon' || k==='hell') g = `${wings()}<path d="M150 170 Q190 160 194 124 Q200 150 170 186 Z" ${S}/><path d="M56 196 L62 150 L82 150 L80 196 Z M144 196 L138 150 L118 150 L120 196 Z" ${S}/><path d="M56 170 Q46 110 92 92 L110 92 Q154 110 144 170 Z" ${S}/><path d="M86 110 Q100 104 114 110 L118 168 L82 168 Z" fill="${l}" opacity=".45"/>${[118,130,142,154].map(y=>`<path d="M84 ${y} L116 ${y}" stroke="${d}" stroke-width="1.5"/>`).join('')}<path d="M84 96 Q76 60 90 40 L110 40 Q124 60 116 96 Z" ${S}/>${horns(100,36,0.7)}<path d="M70 44 Q72 18 100 14 Q128 18 130 44 L134 66 Q100 80 66 66 Z" ${S}/><path d="M74 58 L126 58 L122 70 Q100 78 78 70 Z" fill="#05070c" opacity=".7"/><path d="M80 64 L84 72 L88 64 L92 72 L96 64 L100 72 L104 64 L108 72 L112 64 L116 72 L120 64" stroke="#f2ead6" stroke-width="2" fill="none"/>${eyes(86,40,114,40,5)}${k==='hell'?`<path d="M100 82 Q92 110 100 130 Q108 110 100 82" fill="#ff7a2a" opacity=".85"/><circle cx="100" cy="150" r="60" fill="url(#${u}a)"/>`:''}`;
    else if (k==='chimera') g = `<path d="M150 120 Q188 100 184 60 Q176 80 160 82 Q174 60 162 44 Q160 70 146 86 Z" fill="#3a6a3a" ${ln(1.6)}/><circle cx="168" cy="50" r="10" fill="#3a6a3a" ${ln(1.4)}/><circle cx="171" cy="48" r="2.4" fill="${eye}"/>${wings(.85)}<path d="M40 190 L48 140 L68 140 L66 190 Z M160 190 L152 140 L132 140 L134 190 Z M90 190 L92 150 L110 150 L110 190 Z" ${S}/><path d="M36 150 Q34 100 100 96 Q166 100 164 150 Z" ${S}/><path d="M50 110 Q30 70 62 44 Q100 20 138 44 Q170 70 150 110 Q130 90 100 92 Q70 90 50 110 Z" fill="${shade(c,-.3)}" ${ln(1.8)}/><path d="M66 76 Q66 46 100 44 Q134 46 134 76 Q132 100 100 104 Q68 100 66 76 Z" ${S}/>${horns(100,52,0.6)}${eyes(86,74,114,74,5)}<path d="M84 92 L116 92 L110 100 L100 96 L90 100 Z" fill="#05070c"/><path d="M88 92 L90 102 M112 92 L110 102" stroke="#f2ead6" stroke-width="2.5"/>`;
    else if (k==='knight') g = `<path d="M50 200 Q56 120 100 100 Q144 120 150 200 Z" fill="#14101e" ${ln(1.6)}/><path d="M62 196 L68 150 L88 150 L86 196 Z M138 196 L132 150 L112 150 L114 196 Z" ${Mt}/><path d="M58 156 Q52 104 100 96 Q148 104 142 156 Z" ${Mt}/><path d="M78 108 L100 116 L122 108 L122 146 L100 156 L78 146 Z" fill="url(#${u}s)" ${ln(1.4)}/><circle cx="100" cy="128" r="10" fill="url(#${u}e)"/><path d="M40 96 Q54 76 76 94 L70 118 Q44 118 40 96 Z M160 96 Q146 76 124 94 L130 118 Q156 118 160 96 Z" ${Mt}/><path d="M38 96 L28 80 M162 96 L172 80" stroke="#9aa4b4" stroke-width="4"/>${horns(100,50,0.7)}<path d="M74 96 L72 50 Q74 24 100 22 Q126 24 128 50 L126 96 Z" ${Mt}/><path d="M80 56 L120 56 L118 64 L82 64 Z" fill="#05070c"/>${eyes(90,60,110,60,4.5)}<path d="M100 64 L100 92" stroke="#05070c" stroke-width="2"/><path d="M168 40 L150 190" stroke="url(#${u}m)" stroke-width="9"/><path d="M168 40 L150 190" stroke="${eye}" stroke-width="1.5" opacity=".7"/><path d="M140 150 L164 154" stroke="#9aa4b4" stroke-width="5"/>`;
    else g = `<circle cx="100" cy="100" r="98" fill="url(#${u}a)"/>${wings()}<path d="M40 200 Q46 120 100 96 Q154 120 160 200 Z" fill="#12081c" ${ln(1.8)}/><path d="M40 200 Q46 120 100 96 Q154 120 160 200" stroke="${eye}" stroke-width="2" fill="none" opacity=".7"/><path d="M70 120 L100 130 L130 120 L126 170 L100 184 L74 170 Z" fill="url(#${u}s)" ${ln(1.6)}/><circle cx="100" cy="150" r="14" fill="url(#${u}e)"/><path d="M100 140 L108 150 L100 160 L92 150 Z" fill="${eye}" ${ln(1)}/><path d="M48 112 Q64 90 84 108 L78 128 Q52 132 48 112 Z M152 112 Q136 90 116 108 L122 128 Q148 132 152 112 Z" fill="url(#${u}s)" ${ln(1.6)}/>${horns(100,52,1.1)}<path d="M74 60 Q74 30 100 28 Q126 30 126 60 Q124 92 100 98 Q76 92 74 60 Z" fill="#cfc4dc" ${ln(1.8)}/><path d="M72 46 Q74 26 100 24 Q126 26 128 46 Q118 36 100 40 Q82 36 72 46 Z" fill="#1a0c28"/>${eyes(89,62,111,62,5)}<path d="M84 52 L96 58 M116 52 L104 58" stroke="#1a0c28" stroke-width="3"/><path d="M90 82 Q100 88 110 82" stroke="#3a1a2a" stroke-width="2" fill="none"/><path d="M76 22 L80 8 L88 18 L94 2 L100 16 L106 2 L112 18 L120 8 L124 22 Q100 14 76 22 Z" fill="url(#${u}s)" ${ln(1.4)}/><path d="M24 40 L10 196" stroke="url(#${u}m)" stroke-width="6"/><circle cx="24" cy="34" r="12" fill="url(#${u}e)"/>`;
    return `<svg width="${size||160}" height="${size||160}" viewBox="0 0 200 200" aria-hidden="true" ${hurt?'style="filter:grayscale(1) brightness(.55);opacity:.8"':''}>${df}${g}</svg>`;
  }

  /* ---------- ボス戦（コマンドをえらぶターン制） ----------
     毎ターン、ボスが「次に何をするか」を見せる（6体目からはときどき ？？？ でかくす）。それを読んで4つのコマンドから選ぶ。
       こうげき：ふつうにダメージ。ためた力があれば2.5倍
       ためる　：このターンはこうげきしないが、次のこうげきが2.5倍
       ぼうぎょ：このターン受けるダメージが1/4
       かいふく：HPを35%回復（1回の戦いで2回まで）
     ボスの行動：こうげき／力をためる（次のターンに大技＝2.4倍）／身を守る（受けるダメージ0.3倍）
     → 大技にはぼうぎょ、ボスが守るときやためているときに自分もためる、のが「駆け引き」。こうげき連打だと勝ちにくい */
  const WEAK = 1.5, RESIST = 0.5;
  const CHARGE = 2.5, SMASH = 2.4, GUARD_CUT = 0.25, BOSS_GUARD = 0.3, HEALS = 2, HEAL_PCT = 0.35, MAX_TURNS = 40;
  const HIDE_FROM = 5, HIDE_PCT = 0.25;     // 6体目から、25%のターンで次の行動がかくれる
  const elemMul = (h, bo) => h.ae && h.ae===bo.wk ? WEAK : h.ae && h.ae===bo.rs ? RESIST : 1;
  const bIdx = bo => BOSSES.indexOf(bo);
  function nextIntent(B, bo, rnd){
    if (B.intent === 'charge'){ B.intent = 'smash'; B.hide = false; return; }
    const r = rnd(); B.intent = r < .5 ? 'atk' : r < .75 ? 'charge' : 'guard';
    B.hide = bIdx(bo) >= HIDE_FROM && rnd() < HIDE_PCT;
  }
  function newBattle(h, bo, rnd){ const B = {hh:h.hp, bh:bo.hp, t:0, ch:false, heals:HEALS, intent:null, hide:false, over:false, win:false}; nextIntent(B, bo, rnd); return B; }
  function turn(B, h, bo, cmd, rnd){
    const ev = [];
    if (cmd==='heal' && (B.heals<=0 || B.hh>=h.hp)) cmd = 'atk';
    if (cmd==='atk'){
      const crit = rnd() < .1, g = B.intent==='guard', big = B.ch;
      const d = Math.max(1, Math.round((h.atk - bo.def*0.5) * (0.85 + rnd()*0.3) * (crit?1.6:1) * elemMul(h,bo) * (big?CHARGE:1) * (g?BOSS_GUARD:1)));
      B.ch = false; B.bh = Math.max(0, B.bh - d); ev.push({who:'h', k:'atk', dmg:d, crit, em:elemMul(h,bo), big, blocked:g});
    } else if (cmd==='charge'){ ev.push({who:'h', k:'charge', already:B.ch}); B.ch = true; }
    else if (cmd==='guard'){ ev.push({who:'h', k:'guard'}); }
    else { const v = Math.min(h.hp - B.hh, Math.round(h.hp*HEAL_PCT)); B.hh += v; B.heals--; ev.push({who:'h', k:'heal', v}); }
    ev[ev.length-1].hh = B.hh; ev[ev.length-1].bh = B.bh;
    if (!B.bh){ B.over = B.win = true; return ev; }
    const k = B.intent;
    if (k==='atk' || k==='smash'){
      const bc = rnd() < .08, gd = cmd==='guard';
      const d = Math.max(1, Math.round((bo.atk - h.def*0.5) * (0.85 + rnd()*0.3) * (bc?1.6:1) * (k==='smash'?SMASH:1) * (gd?GUARD_CUT:1)));
      B.hh = Math.max(0, B.hh - d); ev.push({who:'b', k, dmg:d, crit:bc, guarded:gd});
    } else ev.push({who:'b', k});
    ev[ev.length-1].hh = B.hh; ev[ev.length-1].bh = B.bh;
    B.t++;
    if (!B.hh){ B.over = true; return ev; }
    if (B.t >= MAX_TURNS){ B.over = true; B.timeout = true; return ev; }
    nextIntent(B, bo, rnd); return ev;
  }
  // 「うまく戦ったら」の作戦（勝てる見こみの計算用）
  function smart(B, h, bo){
    const hit = Math.max(1, bo.atk - h.def*0.5);
    if (B.hide) return (B.heals && B.hh <= hit*1.3) ? 'heal' : 'atk';
    if (B.intent==='smash') return 'guard';
    if (B.intent==='charge' || B.intent==='guard'){
      if (!B.ch) return 'charge';
      if (B.intent==='charge') return 'atk';
      return (B.heals && B.hh < h.hp*.6) ? 'heal' : 'atk';
    }
    return (B.heals && B.hh <= hit*1.3) ? 'heal' : 'atk';
  }
  const mash = () => 'atk';      // こうげきだけ連打
  function sim(h, bo, rnd, pol){
    rnd = rnd || Math.random; pol = pol || smart;
    const B = newBattle(h, bo, rnd);
    while (!B.over) turn(B, h, bo, pol(B, h, bo), rnd);
    return {win:B.win, turns:B.t, timeout:!!B.timeout};
  }
  function winRate(h, bo, pol){ let w=0; let a=12345; const r=()=>{ a=(a*1103515245+12345)&0x7fffffff; return a/0x7fffffff; }; for (let i=0;i<200;i++) if (sim(h,bo,r,pol).win) w++; return w/200; }
  function unlocked(S, i){ return i===0 || !!S.boss.beat[BOSSES[i-1].id]; }

  // ボスの延長券は「ガチャで延長券を出す」の設定に関係なく必ず出す。時間は親設定のそのレア度の時間、ただし最低1時間（無制限はそのまま）
  function giveTicket(S, r){
    const c = window.Tickets && Tickets.cfg ? Tickets.cfg(S) : {min:{}};
    let m = c.min[r] || 0; if (m >= 0 && m < BOSS_TK_MIN) m = BOSS_TK_MIN;
    const t = {id: Date.now().toString(36) + Math.random().toString(36).slice(2,7), r, min: m, got: Date.now(), used: 0, src: 'boss'};
    if (!Array.isArray(S.tickets)) S.tickets = [];
    S.tickets.push(t); return t;
  }

  const INTENT = {
    atk:   ['こうげきしてくる', 'ふつうのダメージ'],
    charge:['力をためている！', '次のターンに大技が来る。自分もためるチャンス'],
    guard: ['身を守っている', 'こうげきが効きにくい。ためるチャンス'],
    smash: ['大技をはなつ！', 'ぼうぎょで受けるダメージを1/4に'],
    hide:  ['？？？', '何をしてくるかわからない…'],
  };
  const CMDS = [
    ['atk','こうげき','ためていれば2.5倍'],
    ['charge','ためる','次のこうげきが2.5倍'],
    ['guard','ぼうぎょ','受けるダメージ1/4'],
    ['heal','かいふく','HPを35%回復'],
  ];
  let battle = null;
  function fight(i){
    const S = st(app.get()), bo = BOSSES[i];
    if (!bo || !unlocked(S,i) || S.boss.tries >= BOSS_TRIES || battle) return;
    S.boss.tries++; app.save();          // 始めた時点で1回分。にげても回数はもどらない
    const h = stats(S), B = newBattle(h, bo, Math.random);
    showBattle(S, i, h, bo, B);
  }
  function giveWeapon(S){
    let x = Math.random() * BOSS_WPN.reduce((a,w)=>a+w[1],0), r = 'SR';
    for (const [k,w] of BOSS_WPN){ if ((x -= w) < 0){ r = k; break; } }
    const g = pick(LIST.filter(y=>y.s==='w' && y.r===r));
    const isNew = !S.gear[g.id];
    S.gear[g.id] = (S.gear[g.id]||0) + 1;
    let back = 0; if (!isNew){ back = BACK[r]; S.coins = (S.coins||0) + back; }
    if (!S.equip.w) S.equip.w = g.id;
    return {g, isNew, back};
  }
  function finish(S, i, bo, B){
    let coins = 0, t = null, first = false, wp = null;
    if (B.win){
      first = !S.boss.beat[bo.id];
      S.boss.beat[bo.id] = (S.boss.beat[bo.id]||0) + 1;
      coins = (i+1)*5 + (first ? (i+1)*30 : 0);
      S.coins = (S.coins||0) + coins;
      if (first){
        t = giveTicket(S, bo.tk === 'N' ? 'R' : bo.tk);   // 1時間に満たないNの券は、R（ふつうは1時間）の券にする
        wp = giveWeapon(S);
      }
    }
    S.boss.last = {id:bo.id, win:B.win, at:Date.now()};
    app.save();
    return {coins, t, first, wp};
  }
  function evText(e, bo){
    if (e.who==='h'){
      if (e.k==='atk') return (e.big?'ためた力でこうげき！ ':'あなたのこうげき！ ') + (e.crit?'かいしんの一撃！ ':'') + (e.em>1?'こうかはばつぐんだ！ ':e.em<1?'こうかはいまひとつ… ':'') + (e.blocked?'守りにはばまれた… ':'') + e.dmg + 'ダメージ';
      if (e.k==='charge') return e.already ? '力をためている…（もうたまっている）' : 'あなたは力をためた！ 次のこうげきは2.5倍';
      if (e.k==='guard') return 'あなたは身を守っている';
      return `あなたはかいふくした！ HP +${e.v}`;
    }
    if (e.k==='atk') return `${bo.name}のこうげき！ ` + (e.crit?'つうこんの一撃！ ':'') + (e.guarded?'ぼうぎょした！ ':'') + e.dmg + 'ダメージ';
    if (e.k==='smash') return `${bo.name}の大技！！ ` + (e.guarded?'ぼうぎょでたえた！ ':'') + e.dmg + 'ダメージ';
    if (e.k==='charge') return `${bo.name}は力をためている…！`;
    return `${bo.name}は身を固めた`;
  }
  function endHTML(S, bo, B, rw){
    const left = BOSS_TRIES - S.boss.tries;
    return (B.win
        ? `<h3 class="win">${esc(bo.name)}をたおした！</h3><p>${B.t+1}ターンで勝利！ コイン +${rw.coins}${rw.first?'（はじめてたおしたボーナスつき）':''}</p>${rw.t?`<p class="gr-tk">🎟 スクリーンタイム延長券（${window.Tickets?Tickets.label(rw.t.min):''}）をゲット！</p>`:''}${rw.wp?`<div class="gr-wp" style="--rc:${RCOL[rw.wp.g.r]}">${svg(rw.wp.g,72)}<div><b style="color:${RCOL[rw.wp.g.r]}">${rw.wp.g.r}${rw.wp.isNew?'　NEW!':''}</b><br>${esc(rw.wp.g.name)}をゲット！${rw.wp.isNew?'':`<br><span class="sm">もう持っていたので強化！ コイン +${rw.wp.back}</span>`}</div></div>`:(B.win?`<p class="sm">ごほうび（延長券・武器）は、はじめてたおしたときだけ。次のボスをめざそう！</p>`:'')}`
        : `<h3 class="lose">${B.ran?'にげだした…':B.timeout?'たおしきれなかった…':'まけてしまった…'}</h3><p>大技はぼうぎょ、ボスが守ったりためたりするときは「ためる」がコツ。勉強してレベルを上げ、そうびを強くしてまた挑戦しよう！</p>`)
        + `<p class="sm">きょう挑戦できるのは あと${left}回</p><button class="gr-close" id="gr-close">とじる</button>`;
  }
  function showBattle(S, i, h, bo, B){
    if (can3()) showBattle3(S, i, h, bo, B); else showBattle2(S, i, h, bo, B);
  }
  function showBattle2(S, i, h, bo, B){
    const o = document.createElement('div'); o.id = 'gr-ov'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','ボス戦');
    const em = elemMul(h, bo);
    o.innerHTML = `<div id="gr-bt"><div class="gr-arena"><div class="gr-side"><div class="gr-fig" id="gr-hf">${heroSVG(S,120)}</div><b>あなた Lv${h.lv}</b><div class="gr-hp"><i id="gr-hh" style="width:100%"></i></div><span class="gr-hpn" id="gr-hn">${h.hp}/${h.hp}</span><span class="gr-ch" id="gr-ch" hidden>ためた力 ×2.5</span></div>
      <div class="gr-vs">VS</div>
      <div class="gr-side"><div class="gr-fig" id="gr-bf">${bossSVG(bo,120)}</div><b>${esc(bo.name)}</b><div class="gr-hp boss"><i id="gr-bh" style="width:100%"></i></div><span class="gr-hpn" id="gr-bn">${bo.hp}/${bo.hp}</span></div></div>
      <div class="gr-intent" id="gr-int" aria-live="polite"></div>
      <div class="gr-msg"><p class="gr-say">${esc(bo.name)}「${esc(bo.says)}」${em>1?'　<b class="gr-wk">弱点をついている！</b>':em<1?'　<b class="gr-rs">この武器は効きにくい…</b>':''}</p><div class="gr-log" id="gr-log" aria-live="polite"></div></div>
      <div class="gr-cmds" id="gr-cmds">${CMDS.map(([k,n,d])=>`<button class="gr-cmd" data-cmd="${k}"><b>${n}</b><span id="gr-cd-${k}">${d}</span></button>`).join('')}</div>
      <div class="gr-foot" id="gr-foot"><span class="gr-turn" id="gr-turn"></span><button class="gr-run" id="gr-run">にげる</button></div>
      <div class="gr-end" id="gr-end"></div></div>`;
    document.body.appendChild(o);
    battle = {o};
    const $ = s => o.querySelector(s);
    const fast = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    let busy = false, timer = null;
    const bars = (hh, bh) => { $('#gr-hh').style.width = (hh/h.hp*100)+'%'; $('#gr-bh').style.width = (bh/bo.hp*100)+'%'; $('#gr-hn').textContent = `${hh}/${h.hp}`; $('#gr-bn').textContent = `${bh}/${bo.hp}`; };
    const log = (txt, b) => { const p = document.createElement('div'); p.textContent = txt; if (b) p.className = 'b'; const lg = $('#gr-log'); lg.prepend(p); while (lg.children.length > 4) lg.lastChild.remove(); };
    const ready = () => {
      const it = INTENT[B.hide ? 'hide' : B.intent];
      $('#gr-int').className = 'gr-intent ' + (B.hide ? 'hide' : B.intent);
      $('#gr-int').innerHTML = `<span>${esc(bo.name)}のようす</span><b>${it[0]}</b><small>${it[1]}</small>`;
      $('#gr-ch').hidden = !B.ch;
      $('#gr-turn').textContent = `ターン ${B.t+1} / ${MAX_TURNS}`;
      $('#gr-cd-heal').textContent = `HPを35%回復（のこり${B.heals}回）`;
      o.querySelectorAll('.gr-cmd').forEach(b => { b.disabled = b.dataset.cmd==='heal' && (B.heals<=0 || B.hh>=h.hp); });
      busy = false;
    };
    const play = cmd => {
      if (busy || B.over) return; busy = true;
      o.querySelectorAll('.gr-cmd').forEach(b => b.disabled = true);
      const ev = turn(B, h, bo, cmd, Math.random); let k = 0;
      const step = () => {
        const e = ev[k++]; if (!e){ return B.over ? end() : ready(); }
        bars(e.hh, e.bh); log(evText(e, bo), e.who==='b');
        if (e.dmg){ const f = e.who==='h' ? $('#gr-bf') : $('#gr-hf'); f.classList.remove('hit'); void f.offsetWidth; f.classList.add('hit'); }
        $('#gr-ch').hidden = !B.ch;
        timer = setTimeout(step, fast ? 60 : (e.crit || e.big || e.k==='smash' ? 750 : 480));
      };
      step();
    };
    const end = () => {
      clearTimeout(timer);
      const rw = finish(S, i, bo, B);
      ['#gr-cmds','#gr-foot','#gr-int'].forEach(s => $(s).remove());
      bars(B.hh, B.bh);
      if (B.win) $('#gr-bf').innerHTML = bossSVG(bo,120,true);
      $('#gr-end').innerHTML = endHTML(S, bo, B, rw);
      if (B.win && app.fanfare) app.fanfare();
      const c = $('#gr-close'); c.focus(); c.onclick = close;
    };
    const close = () => { clearTimeout(timer); o.remove(); battle = null; app.render(); };
    $('#gr-cmds').addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (b && !b.disabled) play(b.dataset.cmd); });
    $('#gr-run').onclick = () => { if (busy || B.over) return; B.over = true; B.ran = true; end(); };
    o.addEventListener('keydown', e => { if (e.key==='Escape' && B.over) close(); });
    ready();
    const f = o.querySelector('.gr-cmd'); if (f) f.focus();
  }

  /* ---------- 3Dの本体（game3d.js）。使うときに読みこむ ---------- */
  let G3 = null, g3p = null, g3bad = false;
  const calm = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function can3(){
    if (g3bad) return false;
    if (can3.ok === undefined){ try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); can3.ok = !!g; const x = g && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) { can3.ok = false; } }
    return can3.ok;
  }
  function load3(){
    if (!g3p) g3p = import(HOME + 'game3d.js').then(m => { G3 = m; m.core.setBase(HOME + '3d/'); m.setSound(() => !!app.get().sound); return m; }).catch(e => { g3p = null; throw e; });
    return g3p;
  }
  const inTime = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('時間切れ')), ms))]);
  const eq3 = S => { const o = {}; for (const s of SLOTS){ const g = BY[S.equip[s.k]]; if (g) o[s.k] = {id:g.id, type:g.type, e:g.e}; } return o; };

  /* ---------- 主人公の3D表示（ガチャ・そうびの画面。指やマウスでまわせる） ---------- */
  let hv = null, hvBusy = false, hvSee = null;
  function mountHero(){
    const el = document.querySelector('.gr-view'); if (!el || !can3() || battle || document.querySelector('#g3-ov')) return;
    if (hvSee) hvSee.disconnect();
    hvSee = new IntersectionObserver(es => { const on = es[es.length-1].isIntersecting; if (!el.isConnected){ hvSee.disconnect(); return; } if (on) showHero(el); else if (hv && !battle) hv.pause(); }, {rootMargin:'80px'});
    hvSee.observe(el);
  }
  async function showHero(el){
    try {
      const m = await load3(); if (!hv){ if (hvBusy) return; hvBusy = true; const v = new m.HeroView(); v.calm = calm(); await v.init(); await v.wear(eq3(app.get())); hv = v; hvBusy = false; }
      const now = document.querySelector('.gr-view'); if (!now || battle || document.querySelector('#g3-ov')) return;
      hv.onlost = () => { g3bad = true; hv = null; app.render(); };
      const p = hv.wear(eq3(app.get())); now.classList.add('on'); hv.attach(now); await p;
      if (!now.dataset.drag){ now.dataset.drag = 1; let x = null; now.addEventListener('pointerdown', e => { x = e.clientX; now.setPointerCapture(e.pointerId); }); now.addEventListener('pointermove', e => { if (x === null) return; hv.drag(e.clientX-x); x = e.clientX; }); for (const k of ['pointerup','pointercancel']) now.addEventListener(k, () => { x = null; }); }
      const idle = window.requestIdleCallback || (f => setTimeout(f, 600)); idle(() => { m.core.load('gacha').catch(()=>{}); m.core.load('capsule').catch(()=>{}); });
    } catch (e) { hvBusy = false; }   // 読めないときは、平面の絵のまま
  }

  /* ---------- 3Dのボス戦。ルールは showBattle2 と同じ（turn・finish を使う） ---------- */
  async function showBattle3(S, i, h, bo, B){
    const o = document.createElement('div'); o.id = 'gr-ov'; o.className = 'g3'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','ボス戦');
    const em = elemMul(h, bo);
    o.innerHTML = `<div class="g3-stage" id="g3-st"><div class="g3-load" id="g3-ld"><b>${esc(bo.name)}</b><span>戦いの場所へ向かっている…</span><i></i></div></div>
      <div class="g3-top"><div class="g3-who"><b>あなた <small>Lv${h.lv}</small></b><div class="gr-hp"><i id="gr-hh" style="width:100%"></i></div><span class="gr-hpn" id="gr-hn">${h.hp}/${h.hp}</span><span class="gr-ch" id="gr-ch" hidden>ためた力 ×2.5</span></div>
      <div class="g3-who r"><b>${esc(bo.name)}</b><div class="gr-hp boss"><i id="gr-bh" style="width:100%"></i></div><span class="gr-hpn" id="gr-bn">${bo.hp}/${bo.hp}</span></div></div>
      <div class="g3-title" id="g3-tt" aria-hidden="true"></div>
      <div class="g3-low"><div class="g3-in">
        <div class="gr-log" id="gr-log" aria-live="polite"><div>${esc(bo.name)}「${esc(bo.says)}」${em>1?'<b class="gr-wk">　弱点をついている！</b>':em<1?'<b class="gr-rs">　この武器は効きにくい…</b>':''}</div></div>
        <div class="gr-intent" id="gr-int" aria-live="polite" hidden><span>ようす</span><b>…</b><small>　</small></div>
        <div class="gr-cmds" id="gr-cmds">${CMDS.map(([k,n,d])=>`<button class="gr-cmd" data-cmd="${k}" disabled><b>${n}</b><span id="gr-cd-${k}">${d}</span></button>`).join('')}</div>
        <div class="gr-foot" id="gr-foot"><span class="gr-turn" id="gr-turn"></span><span><button class="gr-run" id="g3-fast" aria-pressed="${!!S.boss.fast}">はやおくり</button> <button class="gr-run" id="gr-run">にげる</button></span></div>
        <div class="gr-end" id="gr-end"></div></div></div>`;
    document.body.appendChild(o); battle = {o}; document.documentElement.classList.add('g3-lock');
    const $ = s => o.querySelector(s);
    const drop = () => { o.remove(); document.documentElement.classList.remove('g3-lock'); };
    let V = null, busy = true, dead = false;
    const to2 = () => { if (dead) return; dead = true; g3bad = true; if (V) V.dispose(); drop(); battle = null; if (B.over) app.render(); else showBattle2(S, i, h, bo, B); };   // 3Dが動かなくなったら、平面の戦闘で続ける
    try {
      const m = await inTime(load3(), 20000); m.wake(); V = new m.Battle(); await inTime(V.init(eq3(S), bo.id.replace('b','k')), 20000); if (dead) return;
      V.onlost = to2; V.fast = !!S.boss.fast; V.attach($('#g3-st')); V.warm(); $('#g3-ld').remove();
    } catch (e) { return to2(); }
    const bars = (hh, bh) => { $('#gr-hh').style.width = (hh/h.hp*100)+'%'; $('#gr-bh').style.width = (bh/bo.hp*100)+'%'; $('#gr-hn').textContent = `${hh}/${h.hp}`; $('#gr-bn').textContent = `${bh}/${bo.hp}`; };
    const log = (txt, b) => { const p = document.createElement('div'); p.textContent = txt; if (b) p.className = 'b'; const lg = $('#gr-log'); lg.prepend(p); while (lg.children.length > 2) lg.lastChild.remove(); };
    V.onNumber = (x, y, e) => { const n = document.createElement('div'); n.className = 'g3-num ' + (e.k==='heal' ? 'heal' : e.who==='b' ? 'bad' : '') + (e.crit||e.big||e.k==='smash' ? ' big' : ''); n.style.left = Math.min(88, Math.max(12, x*100))+'%'; n.style.top = Math.min(80, Math.max(16, y*100))+'%';
      n.innerHTML = `${e.crit?`<small>${e.who==='h'?'かいしんの一撃！':'つうこんの一撃！'}</small>`:e.em>1?'<small>こうかばつぐん！</small>':e.blocked||e.guarded?'<small>ガード</small>':''}${e.k==='heal'?'+'+e.v:e.dmg}`; $('#g3-st').appendChild(n); setTimeout(() => n.remove(), 1300); };
    V.title = (t, c) => { const d = $('#g3-tt'); d.textContent = t; d.style.setProperty('--tc', c); d.classList.remove('go'); void d.offsetWidth; d.classList.add('go'); };
    const ready = () => {
      const k = B.hide ? 'hide' : B.intent, it = INTENT[k];
      $('#gr-int').hidden = false; $('#gr-int').className = 'gr-intent ' + k;
      $('#gr-int').innerHTML = `<span>${esc(bo.name)}のようす</span><b>${it[0]}</b><small>${it[1]}</small>`;
      V.intent(B.hide ? 'atk' : B.intent, B.hide);
      $('#gr-ch').hidden = !B.ch; $('#gr-turn').textContent = `ターン ${B.t+1} / ${MAX_TURNS}`; $('#gr-cd-heal').textContent = `HPを35%回復（のこり${B.heals}回）`;
      o.querySelectorAll('.gr-cmd').forEach(b => { b.disabled = b.dataset.cmd==='heal' && (B.heals<=0 || B.hh>=h.hp); });
      busy = false;
    };
    const play = async cmd => {
      if (busy || B.over) return; busy = true; o.querySelectorAll('.gr-cmd').forEach(b => b.disabled = true); $('#gr-int').hidden = true;
      const ev = turn(B, h, bo, cmd, Math.random);
      try { for (const e of ev){ let hit = false; const on = () => { if (hit) return; hit = true; bars(e.hh, e.bh); $('#gr-ch').hidden = !B.ch; }; log(evText(e, bo), e.who==='b'); await V.play(e, on); if (dead) return; on(); } }
      catch (e) { bars(B.hh, B.bh); }
      if (B.over){ if (B.timeout) await V.leave('timeout'); if (!dead) end(); } else ready();
    };
    const end = () => {
      const rw = finish(S, i, bo, B); ['#gr-cmds','#gr-foot','#gr-int'].forEach(s => $(s).remove()); $('#gr-log').remove(); bars(B.hh, B.bh); $('#gr-ch').hidden = true;
      $('#gr-end').innerHTML = endHTML(S, bo, B, rw); const c = $('#gr-close'); c.focus(); c.onclick = close;
    };
    const close = () => { dead = true; V.dispose(); drop(); battle = null; app.render(); };
    $('#gr-cmds').addEventListener('click', e => { const b = e.target.closest('[data-cmd]'); if (b && !b.disabled){ G3.wake(); play(b.dataset.cmd); } });
    $('#gr-run').onclick = () => { if (busy || B.over) return; B.over = true; B.ran = true; end(); };
    $('#g3-fast').onclick = e => { S.boss.fast = V.fast = !V.fast; e.currentTarget.setAttribute('aria-pressed', V.fast); app.save(); };
    o.addEventListener('keydown', e => { if (e.key==='Escape' && B.over) close(); });
    try { await V.intro(); } catch (e) { /* 登場の演出がなくても戦える */ } if (dead) return;
    ready(); const f = $('.gr-cmd'); if (f) f.focus();
  }

  /* ---------- 3Dのガチャ演出。結果はもう決まっていて、ここは見せるだけ ----------
     list=[{r:レア度, g:そうび または t:延長券, isNew}]。見終わったら true、3Dが使えなければ false（呼び出し側が今までの演出を出す） */
  function ticketPic(t){
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0,0,1024,512); [['0','#fff6d0'],['.35','#f2c44a'],['.6','#fff0b0'],['1','#c8871a']].forEach(([k,v]) => g.addColorStop(+k, v)); x.fillStyle = g; x.fillRect(0,0,1024,512);
    x.strokeStyle = '#5a3606'; x.lineWidth = 10; x.strokeRect(26,26,972,460); x.lineWidth = 3; x.strokeRect(44,44,936,424); x.setLineDash([16,14]); x.lineWidth = 6; x.beginPath(); x.moveTo(780,44); x.lineTo(780,468); x.stroke();
    x.fillStyle = '#3a2204'; x.textAlign = 'center'; const f = z => { x.font = `900 ${z}px "Zen Maru Gothic","Hiragino Maru Gothic ProN","Yu Gothic",sans-serif`; }; f(54); x.fillText('スクリーンタイム延長券', 412, 140, 680); f(170); x.fillText(tkLabel(t), 412, 350, 680); f(120); x.fillText(t.r||'', 880, 300, 180); return c;
  }
  async function pull3(list){
    if (!can3() || calm() || battle || document.querySelector('#g3-ov')) return false;
    const best = list.reduce((a,x,i) => RARS.indexOf(x.r) > RARS.indexOf(list[a].r) ? i : a, 0), b = list[best];
    const o = document.createElement('div'); o.id = 'g3-ov'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','ガチャ');
    o.innerHTML = `<div class="g3-stage" id="g3-gs"><div class="g3-load"><span>ガチャの準備中…</span><i></i></div></div><div class="g3-say" aria-hidden="true"></div><div class="g3-card" aria-live="polite"></div><button class="g3-next">スキップ</button>`;
    document.body.appendChild(o); document.documentElement.classList.add('g3-lock'); const $ = s => o.querySelector(s), btn = $('.g3-next'); btn.focus();
    if (G3) G3.wake(); let V = null, shown = 0, ok = true, quit = null; const done = new Promise(r => { quit = r; });
    const tap = () => { if (!V) return; if (shown){ if (Date.now()-shown > 550) quit(); } else V.skip(); };
    o.addEventListener('click', tap); o.addEventListener('keydown', e => { if (e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); tap(); } });
    try {
      const m = await inTime(load3(), 9000); m.wake(); const v = new m.Gacha();
      await inTime(v.init(list.map(x => { const p = x.t ? ticketPic(x.t) : null; return {r:x.r, id:x.g && x.g.id, ticket:p, icon:p || `${HOME}3d/icon/${x.g.id}.webp`}; }), best), 9000);
      v.onlost = () => { g3bad = true; quit(); };
      v.onsay = (t, c) => { const s = $('.g3-say'); s.textContent = t; s.style.setProperty('--tc', c || '#dfe8ff'); s.classList.remove('go'); void s.offsetWidth; if (t) s.classList.add('go'); };
      v.onshow = () => { shown = Date.now(); $('.g3-say').textContent = ''; btn.textContent = list.length > 1 ? 'ぜんぶ見る' : 'つぎへ'; const n = RARS.indexOf(b.r)+1;
        $('.g3-card').innerHTML = `<div class="g3-rr ${b.r}" style="--rc:${RCOL[b.r]}">${'★'.repeat(n)}<b>${b.r}</b></div><h3>${b.t ? '延長券 '+esc(tkLabel(b.t)) : esc(b.g.name)}</h3>${b.t || b.isNew ? '<span class="g3-new">'+(b.t?'ゲット！':'NEW!')+'</span>' : '<span class="g3-new up">強化！</span>'}`; $('.g3-card').classList.add('on'); };
      V = v; v.attach($('#g3-gs')); $('.g3-load').remove(); v.play(); await done;
    } catch (e) { ok = false; }
    if (V) V.dispose(); o.remove(); document.documentElement.classList.remove('g3-lock'); return ok;
  }

  /* ---------- 延長券 → そうび交換 ----------
     未使用の延長券1枚と引きかえに、えらんだ部位で「いまつけているそうびより1つ上のレア度」のそうびがもらえる（何もつけていなければR）。
     属性は自分でえらべる。交換で上がるのはURまで（LRはガチャだけ）。LRをつけている部位は交換できない。使った券は「使用済み」になり、t.ex に交換したそうびの id が入る */
  function nextRar(S, slot){ const g = BY[S.equip[slot]]; if (!g) return 'R'; return RARS[Math.min(RARS.indexOf('UR'), RARS.indexOf(g.r)+1)]; }
  const freeTickets = S => (Array.isArray(S.tickets) ? S.tickets : []).filter(t=>!t.used).sort((a,b)=>(a.min<0?1e9:a.min)-(b.min<0?1e9:b.min));
  const tkLabel = t => window.Tickets && Tickets.label ? Tickets.label(t.min) : (t.min<0 ? '無制限' : t.min+'分');
  const isLR = (S, slot) => { const g = BY[S.equip[slot]]; return !!g && g.r==='LR'; };
  function exchange(S, tid, slot, e){
    st(S);
    const t = freeTickets(S).find(x=>x.id===tid); if (!t || !SK[slot] || !EK[e] || isLR(S, slot)) return null;
    const r = nextRar(S, slot), g = pick(LIST.filter(x=>x.s===slot && x.r===r && x.e===e));
    const isNew = !S.gear[g.id];
    S.gear[g.id] = (S.gear[g.id]||0) + 1;
    S.equip[slot] = g.id;
    t.used = Date.now(); t.ex = g.id;
    app.save();
    return {g, isNew, t};
  }
  let xs = null;
  function exHTML(S){
    const tk = freeTickets(S); if (!tk.find(t=>t.id===xs.tid)) xs.tid = tk[0] ? tk[0].id : null;
    const cur = BY[S.equip[xs.slot]], r = nextRar(S, xs.slot), lr = isLR(S, xs.slot), ok = xs.tid && !lr;
    return `<div class="gr-xbox"><h3>延長券でそうび交換</h3>
      <p class="gr-muted">延長券1枚と引きかえに、いまつけているそうびより<b>1つ上のレア度</b>のそうびがもらえるよ。交換で上がるのはURまで（最高ランクの<b style="color:${RCOL.LR}">LR</b>はガチャだけ）。使った券は「使用済み」になって、もうスクリーンタイムには使えないよ。</p>
      <div class="gr-xl">1. 部位をえらぶ</div>
      <div class="gr-tabs">${SLOTS.map(s=>{ const g=BY[S.equip[s.k]]; return `<button data-x-slot="${s.k}" aria-pressed="${xs.slot===s.k}">${s.name}（${g?g.r:'なし'}→${g&&g.r==='LR'?'交換不可':nextRar(S,s.k)}）</button>`; }).join('')}</div>
      <div class="gr-xl">2. 属性をえらぶ</div>
      <div class="gr-tabs">${ELEM.map(e=>`<button data-x-e="${e.k}" aria-pressed="${xs.e===e.k}" style="--ec:${e.c}">${e.name}</button>`).join('')}</div>
      <div class="gr-xl">3. 使う券をえらぶ</div>
      <div class="gr-tabs">${tk.length ? tk.map(t=>`<button data-x-tk="${t.id}" aria-pressed="${xs.tid===t.id}">${t.r}・${esc(tkLabel(t))}</button>`).join('') : '<span class="gr-muted">未使用の延長券がないよ</span>'}</div>
      <p class="gr-xsum">${lr?`${SK[xs.slot].name}は最高ランクのLRをつけているので、交換できないよ`:`${SK[xs.slot].name}：${cur?esc(cur.name)+'（'+cur.r+'）':'なし'} → <b style="color:${RCOL[r]}">${r}</b> の${EK[xs.e].name}のそうび${r==='UR'&&cur&&cur.r==='UR'?'（URどうしなら強化に使える）':''}`}</p>
      <div class="gr-xbtns"><button class="gr-close" data-x-go ${ok?'':'disabled'}>券を1枚使って交換する</button><button class="gr-skip" data-x-close>やめる</button></div></div>`;
  }
  function openExchange(){
    const S = st(app.get()); if (battle) return;
    const w = BY[S.equip.w];
    xs = {slot: ui.slot, e: w ? w.e : 'f', tid: null};
    const o = document.createElement('div'); o.id = 'gr-ov'; o.setAttribute('role','dialog'); o.setAttribute('aria-label','延長券でそうび交換');
    o.innerHTML = `<div id="gr-bt" class="gr">${exHTML(S)}</div>`;
    document.body.appendChild(o); battle = {o};
    const close = () => { o.remove(); battle = null; xs = null; app.render(); };
    const redraw = () => { o.firstChild.innerHTML = exHTML(st(app.get())); };
    o.addEventListener('keydown', e => { if (e.key==='Escape') close(); });
    o.addEventListener('click', e => {
      const t = e.target.closest('[data-x-slot],[data-x-e],[data-x-tk],[data-x-go],[data-x-close]'); if (!t || t.disabled) return;
      e.stopPropagation();
      if (t.dataset.xSlot){ xs.slot = t.dataset.xSlot; ui.slot = xs.slot; return redraw(); }
      if (t.dataset.xE){ xs.e = t.dataset.xE; return redraw(); }
      if (t.dataset.xTk){ xs.tid = t.dataset.xTk; return redraw(); }
      if (t.hasAttribute('data-x-close')) return close();
      if (t.hasAttribute('data-x-go')){
        const r = exchange(st(app.get()), xs.tid, xs.slot, xs.e); if (!r) return;
        o.firstChild.innerHTML = `<div class="gr-xbox gr-xres"><div class="gr-xr" style="color:${RCOL[r.g.r]}">${r.g.r}${r.isNew?'　NEW!':''}</div>${svg(r.g,150)}<h3>${esc(r.g.name)}</h3><p class="gr-muted">${esc(r.g.desc)}</p><p>${esc(SK[r.g.s].stat)} +${power(st(app.get()),r.g)}　そうびしたよ！</p><p class="gr-muted">${esc(tkLabel(r.t))}の延長券を使ったよ</p><button class="gr-close" data-x-close>とじる</button></div>`;
        if (app.fanfare) app.fanfare();
        o.querySelector('[data-x-close]').focus();
      }
    });
    const f = o.querySelector('[data-x-go]') || o.querySelector('[data-x-close]'); if (f) f.focus();
  }

  /* ---------- 画面 ---------- */
  const css = `
.gr{--gw1:#1b2238;--gw2:#0c1020;--gline:#c8d0e8;--gsub:#a8b0cc;display:flex;flex-direction:column;gap:16px;background:radial-gradient(120% 80% at 50% 0%,#24305a 0%,#121830 45%,#080b16 100%);color:#eef1fb;border-radius:16px;padding:16px;margin:-4px;box-shadow:inset 0 0 0 1px rgba(200,210,240,.18)}
.gr h3{margin:0;font-size:17px;letter-spacing:.08em;color:#f3e3b0;text-shadow:0 1px 0 #000;display:flex;align-items:center;gap:8px}
.gr h3::before{content:"";width:10px;height:10px;transform:rotate(45deg);background:linear-gradient(135deg,#fff3c0,#c89a2a);box-shadow:0 0 6px #f2c44a}
.gr .gr-muted{color:var(--gsub);font-size:13px}
.gr .gr-win{background:linear-gradient(180deg,rgba(40,52,96,.92),rgba(14,18,38,.95));border:2px solid var(--gline);border-radius:10px;box-shadow:0 0 0 2px #0a0d18,inset 0 0 18px rgba(120,150,255,.12);padding:12px}
.gr-hero{display:grid;grid-template-columns:auto 1fr;gap:16px;align-items:center}
@media (max-width:560px){.gr-hero{grid-template-columns:1fr;justify-items:center}}
.gr-stats{display:flex;flex-direction:column;gap:8px;min-width:0;width:100%}
.gr-lv{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.gr-lv b{font-size:28px;color:#fff;text-shadow:0 0 8px rgba(120,170,255,.6)}
.gr-bar{height:8px;border-radius:2px;background:#05070c;border:1px solid #4a5474;overflow:hidden}.gr-bar i{display:block;height:100%;background:linear-gradient(90deg,#3a8aff,#7ae0ff)}
.gr-nums{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
.gr-nums div{background:rgba(5,7,12,.55);border:1px solid #4a5474;border-radius:6px;padding:4px 6px;text-align:center;font-size:11px;color:var(--gsub);letter-spacing:.05em}.gr-nums b{display:block;font-size:19px;color:#fff;font-variant-numeric:tabular-nums}
.gr-slots{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}
.gr-slot{all:unset;box-sizing:border-box;cursor:pointer;border:1px solid #4a5474;border-radius:8px;padding:5px 3px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;font-weight:700;text-align:center;min-width:0;line-height:1.2;background:radial-gradient(circle at 50% 35%,color-mix(in srgb,var(--rc) 35%,transparent),rgba(5,7,12,.7) 70%);color:#dfe4f4}
.gr-slot.on{border-color:var(--rc);box-shadow:0 0 8px color-mix(in srgb,var(--rc) 60%,transparent)}.gr-slot.sel{outline:2px solid #f3e3b0;outline-offset:1px}
.gr-slot span{overflow-wrap:anywhere}
.gr-set{font-size:12px;font-weight:900;padding:4px 10px;border-radius:4px;color:#05070c;align-self:flex-start;letter-spacing:.04em;box-shadow:0 0 10px currentColor}
.gr-tabs{display:flex;gap:6px;flex-wrap:wrap}
.gr-tabs button{font:inherit;font-size:12px;font-weight:700;padding:5px 11px;border-radius:4px;border:1px solid #4a5474;background:rgba(5,7,12,.5);color:#dfe4f4;cursor:pointer;letter-spacing:.04em}
.gr-tabs button[aria-pressed=true]{background:linear-gradient(180deg,#f3e3b0,#c89a2a);border-color:#f3e3b0;color:#1a1408}
.gr-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px}
.gr-it{all:unset;box-sizing:border-box;cursor:pointer;border:1px solid color-mix(in srgb,var(--rc) 80%,#000);border-radius:8px;padding:6px 4px 6px;display:flex;flex-direction:column;align-items:center;gap:2px;font-size:11px;text-align:center;position:relative;min-width:0;line-height:1.25;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--rc) 40%,transparent),#0a0e1c 72%);color:#eef1fb}
.gr-it.SSR{border-color:transparent;background:radial-gradient(circle at 50% 30%,rgba(255,230,150,.35),#0a0e1c 72%) padding-box,linear-gradient(135deg,#ff5f6d,#ffc371,#47e0a0,#4facfe,#b86bff) border-box;border-width:2px}
.gr-it.no{cursor:default;opacity:.5;border-style:dashed;border-color:#3a4260;background:#0a0e1c}
.gr-it.eq{box-shadow:0 0 0 2px #f3e3b0,0 0 14px rgba(243,227,176,.5)}
.gr-it b{font-size:11px;overflow-wrap:anywhere;font-weight:700}
.gr-it .r{font-weight:900;color:color-mix(in srgb,var(--rc) 60%,#fff);font-size:10px;letter-spacing:.04em}
.gr-it .p{position:absolute;top:3px;right:5px;font-weight:900;color:#7ae0ff;font-size:11px}
.gr-it .e{position:absolute;top:3px;left:5px;font-weight:900;color:#f3e3b0;font-size:10px}
.gr-boss{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.gr-bo{border:1px solid #4a5474;border-radius:8px;padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;font-size:11px;color:var(--gsub);background:radial-gradient(circle at 50% 30%,rgba(120,40,60,.35),#0a0e1c 70%)}
.gr-bo.lock{opacity:.45;background:#0a0e1c}.gr-bo.beat{border-color:#c89a2a}
.gr-bo b{font-size:13px;color:#fff;letter-spacing:.04em}
.gr-btn{font:inherit;font-weight:900;font-size:13px;letter-spacing:.1em;border-radius:4px;padding:7px 16px;border:1px solid #ffb0a0;background:linear-gradient(180deg,#d83a3a,#7a1010);color:#fff;cursor:pointer;box-shadow:0 0 10px rgba(255,80,60,.4)}
.gr-btn:disabled{background:#3a3f50;border-color:#5a6070;box-shadow:none;color:#9aa;cursor:not-allowed}
.gr-chance{font-weight:900;color:#f3e3b0}
.gr-el{font-size:11px}.gr-el i{font-style:normal;font-weight:900;color:#05070c;background:var(--ec);border-radius:3px;padding:0 5px}
#gr-ov{position:fixed;inset:0;z-index:80;background:radial-gradient(circle at 50% 40%,rgba(40,10,30,.9),rgba(2,3,8,.96));display:grid;place-items:center;padding:12px;overflow-y:auto}
#gr-bt{width:min(600px,100%);box-sizing:border-box;color:#f4f1ff;display:flex;flex-direction:column;gap:10px;position:relative}
.gr-arena{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:6px;padding:12px;border-radius:10px;background:linear-gradient(180deg,#1a1430 0%,#2a1e3a 55%,#120c1a 56%,#0a0810 100%);border:2px solid var(--gline,#c8d0e8);box-shadow:0 0 0 2px #05070c}
.gr-side{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;text-align:center;min-width:0}
.gr-side b{letter-spacing:.06em}
.gr-fig svg{max-width:100%;height:auto}
.gr-fig.hit{animation:grhit .35s}
@keyframes grhit{0%,100%{transform:none;filter:none}25%{transform:translateX(-8px);filter:brightness(2.4) saturate(0)}60%{transform:translateX(6px)}}
.gr-vs{font-size:28px;font-weight:900;font-style:italic;color:#f3e3b0;text-shadow:0 0 12px #c89a2a;align-self:center}
.gr-hp{width:100%;height:9px;border-radius:2px;background:#05070c;border:1px solid #4a5474;overflow:hidden}.gr-hp i{display:block;height:100%;background:linear-gradient(90deg,#3ae08a,#b0ff6a);transition:width .3s}.gr-hp.boss i{background:linear-gradient(90deg,#ff3a4a,#ff9a3a)}
.gr-hpn{font-size:12px;font-variant-numeric:tabular-nums;color:#c8d0e8}
.gr-msg{background:linear-gradient(180deg,#26346a,#0e1430);border:2px solid #e8ecf8;border-radius:8px;box-shadow:0 0 0 2px #05070c;padding:10px 14px;display:flex;flex-direction:column;gap:6px}
.gr-say{margin:0;font-size:13px;color:#ffd0d8;font-style:italic}
.gr-log{min-height:5.2em;font-size:13px;display:flex;flex-direction:column;gap:2px}.gr-log div{color:#e8ecf8}.gr-log div.b{color:#ffb0b0}.gr-log div:first-child{font-weight:900}
.gr-end{text-align:center}.gr-end:empty{display:none}.gr-end h3{font-size:22px;margin:0;letter-spacing:.08em}.gr-end .win{color:#f3e3b0;text-shadow:0 0 12px #c89a2a}.gr-end .lose{color:#ffb0b0}.gr-end p{margin:4px 0}.gr-end .gr-tk{display:block;width:fit-content;max-width:100%;box-sizing:border-box;margin:6px auto;padding:6px 14px;border-radius:10px;border:1px dashed #f3e3b0;background:rgba(200,154,42,.18);color:#f3e3b0;font-weight:900}.gr-end .sm{font-size:12px;color:#a8b0cc}.gr-wp{display:flex;align-items:center;justify-content:center;gap:10px;margin:6px auto;padding:6px 12px;border-radius:10px;border:1px solid var(--rc);background:radial-gradient(circle at 20% 50%,color-mix(in srgb,var(--rc) 30%,transparent),rgba(5,7,12,.6) 70%);text-align:left;width:fit-content;max-width:100%}
.gr-skip,.gr-close{font:inherit;font-weight:900;letter-spacing:.1em;border-radius:4px;padding:8px 18px;border:1px solid #c8d0e8;background:rgba(5,7,12,.6);color:#f4f1ff;cursor:pointer;align-self:center}
.gr-close{background:linear-gradient(180deg,#f3e3b0,#c89a2a);border-color:#f3e3b0;color:#1a1408}

.gr-it.UR{border-color:transparent;border-width:2px;background:radial-gradient(circle at 50% 30%,rgba(255,80,110,.45),#0a0e1c 72%) padding-box,conic-gradient(from 0deg,#fff3c0,#ff3d5a,#ffd23a,#fff,#ff3d5a,#fff3c0) border-box;box-shadow:0 0 14px rgba(255,61,90,.55)}
.gr-it.UR .r{color:#ffd0d8}
.gr-it.LR{border-color:transparent;border-width:2px;background:radial-gradient(circle at 50% 30%,rgba(255,240,190,.5),#0a0e1c 72%) padding-box,conic-gradient(from 0deg,#fffbe6,#f2e2a8,#8a7a4a,#fffbe6,#c8d0e8,#f2e2a8,#fffbe6) border-box;box-shadow:0 0 14px rgba(242,226,168,.75)}
.gr-it.LR .r{color:#fffbe6;text-shadow:0 0 6px #f2e2a8}
.gr-lrr{animation:grlr 12s linear infinite}@keyframes grlr{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.gr-lrr{animation:none}}
.gr-intent{display:grid;grid-template-columns:auto 1fr;column-gap:10px;align-items:baseline;padding:8px 12px;border-radius:8px;border:2px solid #4a5474;background:rgba(5,7,12,.75)}
.gr-intent span{font-size:11px;color:#a8b0cc;grid-row:span 2}.gr-intent b{font-size:17px;letter-spacing:.06em}.gr-intent small{font-size:12px;color:#c8d0e8}
.gr-intent.charge,.gr-intent.smash{border-color:#ff5a36;box-shadow:0 0 12px rgba(255,90,54,.5)}.gr-intent.charge b,.gr-intent.smash b{color:#ffb08a}
.gr-intent.guard{border-color:#4cb8ff}.gr-intent.guard b{color:#a8dcff}.gr-intent.hide b{color:#b06aff}
.gr-cmds{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
@media (max-width:520px){.gr-cmds{grid-template-columns:repeat(2,minmax(0,1fr))}}
.gr-cmd{font:inherit;cursor:pointer;border-radius:6px;padding:9px 4px;border:2px solid #e8ecf8;background:linear-gradient(180deg,#26346a,#0e1430);color:#fff;display:flex;flex-direction:column;align-items:center;gap:2px;box-shadow:0 0 0 2px #05070c}
.gr-cmd b{font-size:16px;letter-spacing:.1em}.gr-cmd span{font-size:11px;color:#c8d0e8;text-align:center}
.gr-cmd:hover:not(:disabled),.gr-cmd:focus-visible{border-color:#f3e3b0;box-shadow:0 0 0 2px #05070c,0 0 12px rgba(243,227,176,.6)}
.gr-cmd:disabled{opacity:.4;cursor:default}
.gr-foot{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#a8b0cc}
.gr-run{font:inherit;font-size:12px;background:none;border:1px solid #5a6070;color:#c8d0e8;border-radius:4px;padding:4px 10px;cursor:pointer}
.gr-ch{font-size:11px;font-weight:900;color:#1a1408;background:linear-gradient(180deg,#fff3c0,#f2a33a);border-radius:3px;padding:1px 6px;box-shadow:0 0 8px #f2a33a}
.gr-wk{color:#ffe08a;font-style:normal}.gr-rs{color:#a8b0cc;font-style:normal}
.gr-btn.gold{border-color:#fff3c0;background:linear-gradient(180deg,#f3c44a,#9a6a10);box-shadow:0 0 10px rgba(243,196,74,.45)}
.gr-xbox{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:10px;border:2px solid #e8ecf8;background:linear-gradient(180deg,#26346a,#0e1430);box-shadow:0 0 0 2px #05070c}
.gr-xbox p{margin:0}.gr-xl{font-size:12px;font-weight:900;color:#f3e3b0;letter-spacing:.06em;margin-top:4px}
.gr-xbox .gr-tabs button[style*="--ec"][aria-pressed=true]{background:var(--ec);border-color:#fff;color:#05070c}
.gr-xsum{font-size:14px;padding:8px;border-radius:6px;background:rgba(5,7,12,.6)}
.gr-xbtns{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.gr-xbtns button:disabled{opacity:.4;cursor:default}
.gr-xres{align-items:center;text-align:center}.gr-xr{font-size:26px;font-weight:900;letter-spacing:.1em;text-shadow:0 0 14px currentColor}
.g3-ico{position:relative;display:inline-block;flex:none;max-width:100%}.g3-ico img{display:block;width:100%;height:100%;object-fit:contain}.g3-spk{position:absolute!important;inset:0;width:100%!important;height:100%!important;pointer-events:none}
.g3-ico.LR::before{content:"";position:absolute;inset:-8%;border-radius:50%;background:repeating-conic-gradient(rgba(255,243,200,.5) 0 8deg,transparent 8deg 30deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:grlr 12s linear infinite}.g3-ico.LR img{position:relative}
.g3-boss{display:block;max-width:100%;height:auto;object-fit:contain}.g3-boss.hurt{filter:grayscale(1) brightness(.6)}
.gr-view{position:relative;width:230px;height:300px;display:grid;place-items:center;border-radius:12px;background:radial-gradient(circle at 50% 45%,rgba(90,130,255,.28),transparent 65%);touch-action:pan-y;cursor:grab}.gr-view.on>svg{display:none}.gr-view:active{cursor:grabbing}
.gr-view .g3-hint{position:absolute;bottom:2px;left:0;right:0;text-align:center;font-size:11px;color:#a8b0cc;pointer-events:none;opacity:0}.gr-view.on .g3-hint{opacity:1}
.g3-canvas{position:absolute;inset:0;width:100%!important;height:100%!important;display:block;animation:g3in .35s}@keyframes g3in{from{opacity:0}}
.g3-lock,.g3-lock body{overflow:hidden!important}
#gr-ov.g3,#g3-ov{position:fixed;inset:0;z-index:90;padding:0;background:#04050d;display:flex;align-items:stretch;flex-direction:column;overflow:hidden;color:#f4f1ff;font-family:inherit;user-select:none;-webkit-user-select:none}
.g3-stage{position:relative;flex:1 1 0;min-height:0;overflow:hidden}
.g3-load{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#c8d0e8;font-size:14px}.g3-load b{font-size:24px;letter-spacing:.1em;color:#f3e3b0;text-shadow:0 0 14px #c89a2a}.g3-load i{width:160px;height:4px;border-radius:2px;background:linear-gradient(90deg,transparent,#7ab0ff,transparent) 0/50% 100% no-repeat #1a2140;animation:g3ld 1s linear infinite}@keyframes g3ld{from{background-position:-100% 0}to{background-position:200% 0}}
.g3-top{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;gap:14px;padding:calc(10px + env(safe-area-inset-top,0px)) 14px 22px;background:linear-gradient(180deg,rgba(2,3,10,.8),transparent);pointer-events:none}
.g3-who{flex:1 1 0;max-width:380px;min-width:0;display:flex;flex-direction:column;gap:3px;align-items:flex-start;text-shadow:0 1px 3px #000}.g3-who.r{align-items:flex-end;text-align:right}.g3-who b{font-size:15px;letter-spacing:.06em}.g3-who .gr-hp{height:11px;transform:skewX(-14deg);border-color:#c8d0e8}.g3-who.r .gr-hp i{margin-left:auto}.g3-who .gr-hp i{transition:width .45s cubic-bezier(.2,.8,.3,1)}
.g3-low{position:relative;flex:none;max-height:62%;overflow-y:auto;background:linear-gradient(180deg,#1a2450,#090d20);border-top:2px solid #e8ecf8;box-shadow:0 -8px 24px rgba(0,0,0,.5);padding:10px 12px calc(10px + env(safe-area-inset-bottom,0px))}
.g3-in{width:min(760px,100%);margin:0 auto;display:flex;flex-direction:column;gap:8px;user-select:text}.g3-low .gr-log{min-height:2.9em;font-size:14px}.g3-low .gr-log div:nth-child(2){opacity:.6;font-size:12px}.g3-low .gr-intent[hidden]{display:grid;visibility:hidden}.g3-low .gr-intent{padding:6px 12px}.g3-low .gr-cmd{padding:10px 4px}
#g3-fast[aria-pressed=true]{background:#f3e3b0;color:#1a1408;border-color:#f3e3b0}
.g3-num{position:absolute;transform:translate(-50%,-50%);font-weight:900;font-size:clamp(34px,7vmin,58px);font-style:italic;color:#fff;-webkit-text-stroke:2px #141020;paint-order:stroke fill;text-shadow:0 3px 0 #141020,0 0 16px rgba(255,190,90,.9);animation:g3num 1.25s cubic-bezier(.2,.9,.3,1) both;pointer-events:none;text-align:center;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap;z-index:2}.g3-num small{display:block;font-size:.36em;margin-bottom:3px;color:#ffe08a;-webkit-text-stroke:1px #141020}
.g3-num.big{font-size:clamp(50px,11vmin,92px);color:#ffe9a0;text-shadow:0 4px 0 #7a1a08,0 0 26px #ff7a2a}.g3-num.bad{color:#ff9a8a;text-shadow:0 3px 0 #30060a,0 0 14px #ff2a3a}.g3-num.heal{color:#9affc4;text-shadow:0 3px 0 #06301a,0 0 14px #2ae08a}
@keyframes g3num{0%{opacity:0;transform:translate(-50%,-20%) scale(2.1)}14%{opacity:1;transform:translate(-50%,-50%) scale(.94)}22%{transform:translate(-50%,-50%) scale(1.06)}70%{opacity:1;transform:translate(-50%,-75%)}100%{opacity:0;transform:translate(-50%,-120%)}}
.g3-title{position:absolute;top:22%;left:0;right:0;text-align:center;font-size:clamp(24px,6.4vmin,52px);font-weight:900;font-style:italic;letter-spacing:.12em;color:#fff;text-shadow:0 0 18px var(--tc),0 0 4px var(--tc),0 3px 0 #0a0814;padding:.35em 0;background:linear-gradient(90deg,transparent,rgba(4,4,14,.72) 25%,rgba(4,4,14,.72) 75%,transparent);opacity:0;pointer-events:none;z-index:2}.g3-title.go{animation:g3tt 1.5s both}@keyframes g3tt{0%{opacity:0;transform:translateX(-40%) skewX(-20deg)}16%{opacity:1;transform:none}80%{opacity:1;transform:translateX(1.5%)}100%{opacity:0;transform:translateX(30%)}}
#g3-ov{cursor:pointer}.g3-say{position:absolute;left:0;right:0;bottom:17%;text-align:center;font-size:clamp(20px,5vmin,38px);font-weight:900;letter-spacing:.08em;text-shadow:0 0 16px var(--tc),0 2px 6px #000;pointer-events:none}.g3-say.go{animation:g3say .5s cubic-bezier(.2,1.6,.4,1) both}@keyframes g3say{from{opacity:0;transform:scale(1.7)}}
.g3-card{position:absolute;left:0;right:0;bottom:calc(70px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;align-items:center;gap:4px;padding:26px 12px 8px;opacity:0;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(3,4,12,.72) 45%,transparent)}.g3-card.on{animation:g3card .7s .35s cubic-bezier(.2,1.3,.4,1) both}@keyframes g3card{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
.g3-card h3{margin:0;font-size:clamp(22px,5.4vmin,40px);letter-spacing:.06em;text-align:center;color:#fff;text-shadow:0 2px 8px #000}.g3-rr{font-size:20px;color:#ffd34d;text-shadow:0 0 10px #c88a1a;letter-spacing:.06em}.g3-rr b{margin-left:8px;font-size:32px;font-style:italic;color:#fff;text-shadow:0 0 14px var(--rc),0 0 4px var(--rc),0 0 24px var(--rc)}.g3-new{font-weight:900;font-size:14px;padding:2px 12px;border-radius:99px;background:#ff3d5a;color:#fff}.g3-new.up{background:#2a7ae0}
.g3-next{position:absolute;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));font:inherit;font-weight:900;font-size:14px;letter-spacing:.08em;padding:9px 20px;border-radius:99px;border:1px solid rgba(232,236,248,.7);background:rgba(8,10,26,.6);color:#fff;cursor:pointer}
@media (max-width:520px){.g3-low .gr-cmd{padding:7px 4px}.g3-low .gr-cmd b{font-size:15px}.g3-who b{font-size:13px}}
@media (max-height:520px){.g3-low .gr-cmds{grid-template-columns:repeat(4,minmax(0,1fr))}.g3-low .gr-cmd span,.g3-low .gr-intent small{display:none}.g3-low .gr-log{min-height:1.4em}.g3-low .gr-log div:nth-child(2){display:none}.g3-low{padding-top:6px}.g3-in{gap:4px}}
@media (prefers-reduced-motion:reduce){.g3-ico.LR::before,.g3-title.go,.g3-num{animation-duration:.01s}.g3-num{animation:none}.g3-title.go{animation:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.gr-fig.hit{animation:none}.gr-hp i{transition:none}}`;

  function itemHTML(S, g){
    const n = S.gear[g.id]||0, eq = S.equip[g.s]===g.id, p = n ? plus(S,g) : 0;
    if (!n) return `<div class="gr-it no" style="--rc:${RCOL[g.r]}"><svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="64" text-anchor="middle" font-size="44" fill="currentColor">？</text></svg><b>？？？</b><span class="r">${g.r}</span></div>`;
    return `<button class="gr-it ${g.r} ${eq?'eq':''}" style="--rc:${RCOL[g.r]}" data-gr-eq="${g.id}" aria-pressed="${eq}" title="${esc(g.desc)}">${eq?'<span class="e">そうび中</span>':''}${p?`<span class="p">+${p}</span>`:''}${svg(g,56)}<b>${esc(g.name)}</b><span class="r">${g.r}・${SK[g.s].stat.split('・')[0]}+${power(S,g)}</span></button>`;
  }
  function section(S){
    st(S);
    const h = stats(S), lv = h.lv, need = okFor(lv+1), have = S.totalOk||0, prev = okFor(lv);
    const pct = lv>=99 ? 100 : Math.round((have-prev)/(need-prev)*100);
    const own = Object.keys(S.gear).filter(id=>BY[id]).length;
    const list = LIST.filter(g=>g.s===ui.slot && (ui.rar==='all'||g.r===ui.rar) && (!ui.own||S.gear[g.id]));
    const slotOwn = LIST.filter(g=>g.s===ui.slot && S.gear[g.id]).length;
    const left = BOSS_TRIES - S.boss.tries;
    setTimeout(mountHero, 0);   // 画面に入ったあとで、主人公を3Dにさしかえる
    return `<div class="gr">
      <section class="gr-hero gr-win">
        <div class="gr-view" aria-hidden="true">${hv?'':heroSVG(S,150)}<span class="g3-hint">◀ 指でまわせるよ ▶</span></div>
        <div class="gr-stats">
          <div class="gr-lv"><h3>主人公</h3><span>Lv</span><b class="num">${lv}</b><span class="gr-muted">正解した問題 ${have}問${lv<99?`（次のレベルまで あと${need-have}問）`:''}</span></div>
          <div class="gr-bar" aria-hidden="true"><i style="width:${pct}%"></i></div>
          <div class="gr-nums"><div>つよさ<b class="num">${h.total}</b></div><div>こうげき<b class="num">${h.atk}</b></div><div>まもり<b class="num">${h.def}</b></div><div>HP<b class="num">${h.hp}</b></div></div>
          ${h.sb?`<span class="gr-set" style="background:${EK[h.sb.e].c}">${EK[h.sb.e].name}のそうび ${h.sb.n}つ：ぜんぶ +${h.sb.pct}%</span>`:'<span class="gr-muted">同じ属性（ほのお・こおり・かみなり・かぜ）のそうびを3つ以上つけると、ステータスがアップ！</span>'}
          <div class="gr-slots">${SLOTS.map(s=>{ const g=BY[S.equip[s.k]]; return `<button class="gr-slot ${g?'on':''} ${ui.slot===s.k?'sel':''}" style="--rc:${g?RCOL[g.r]:'#ccd'}" data-gr-slot="${s.k}">${g?svg(g,52):`<svg viewBox="0 0 100 100" aria-hidden="true"><text x="50" y="62" text-anchor="middle" font-size="36" fill="currentColor" opacity=".4">＋</text></svg>`}<span>${s.name}</span></button>`; }).join('')}</div>
        </div>
      </section>
      <section class="gr-win" style="display:flex;flex-direction:column;gap:8px">
        <h3>ボスと戦う</h3>
        <p class="gr-muted" style="margin:0">ボスはとても強い！ たくさん勉強してレベルを上げ、そうびを整えてから挑もう。戦いは毎ターン「こうげき・ためる・ぼうぎょ・かいふく」からえらぶ。ボスのようすを見て、大技にはぼうぎょ、ボスが守ったりためたりしているときは自分もためるのがコツ（6体目からは、ようすがかくれることもある）。きょう挑戦できるのは <b>あと${left}回</b>（1日${BOSS_TRIES}回）。ボスには弱点の属性がある！ 武器の属性が弱点ならダメージ1.5倍、耐性なら半分。相手に合わせて武器をつけかえよう。勝つとコインに加えて、<b>1時間以上のスクリーンタイム延長券</b>と<b>SR以上の武器</b>が必ずもらえる！（そのボスをはじめてたおしたときだけ）</p>
        <div class="gr-boss">${BOSSES.map((bo,i)=>{ const un=unlocked(S,i), bt=S.boss.beat[bo.id]; const wr=un?winRate(h,bo):0;
          const ch = wr>=.9?'楽勝':wr>=.6?'勝てそう':wr>=.3?'五分五分':wr>0?'きびしい':'今はむり';  // うまく駆け引きしたときの見こみ
          return `<div class="gr-bo ${un?'':'lock'} ${bt?'beat':''}">${un?bossSVG(bo,80):`<svg viewBox="0 0 200 200" width="80" height="80"><text x="100" y="135" text-anchor="middle" font-size="110" fill="currentColor" opacity=".35">？</text></svg>`}<b>${i+1}. ${un?esc(bo.name):'？？？'}</b>${un?`<span>HP ${bo.hp}・こうげき ${bo.atk}・まもり ${bo.def}</span><span class="gr-el">弱点 <i style="--ec:${EK[bo.wk].c}">${EK[bo.wk].name}</i>　耐性 <i style="--ec:${EK[bo.rs].c}">${EK[bo.rs].name}</i></span>${h.ae?`<span class="gr-el">いまの武器：<i style="--ec:${EK[h.ae].c}">${EK[h.ae].name}</i> ${h.ae===bo.wk?'→ ダメージ1.5倍！':h.ae===bo.rs?'→ ダメージ半分…':''}</span>`:''}<span class="gr-chance">勝てる見こみ：${ch}</span><span>（うまく戦ったとき）</span>${bt?`<span>たおした回数 ${bt}</span>`:''}<button class="gr-btn" data-gr-fight="${i}" ${left>0?'':'disabled'}>${left>0?'たたかう':'また明日'}</button>`:'<span>前のボスをたおすと出てくる</span>'}</div>`; }).join('')}</div>
      </section>
      <section class="gr-win" style="display:flex;flex-direction:column;gap:8px">
        <h3>延長券でそうび交換</h3>
        <p class="gr-muted" style="margin:0">スクリーンタイム延長券1枚と引きかえに、いまつけているそうびより<b>1つ上のレア度</b>のそうびがもらえる（属性もえらべる）。SSRの上の<b style="color:${RCOL.UR}">UR</b>はガチャでは0.1%しか出ないけど、ここなら確実に手に入る！</p>
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span>未使用の延長券 <b class="num">${freeTickets(S).length}</b>枚</span><button class="gr-btn gold" data-gr-ex="1" ${freeTickets(S).length?'':'disabled'}>延長券で交換する</button></div>
      </section>
      <section class="gr-win" style="display:flex;flex-direction:column;gap:8px">
        <h3>そうび　<span class="num">${own}</span> / ${LIST.length}</h3>
        <p class="gr-muted" style="margin:0">ガチャで出たそうびを、タップしてつけかえよう（URはガチャで0.1%か延長券との交換、最高ランクのLRはガチャで0.01%だけ）。同じそうびがまた出ると「強化」されて強くなる（+1〜+5）。</p>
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
      const t = e.target.closest('[data-gr-slot],[data-gr-rar],[data-gr-own],[data-gr-eq],[data-gr-fight],[data-gr-ex]'); if (!t || t.closest('#gr-ov')) return;
      const S = st(app.get());
      if (t.dataset.grSlot){ ui.slot = t.dataset.grSlot; app.render(); return; }
      if (t.dataset.grRar){ ui.rar = t.dataset.grRar; app.render(); return; }
      if (t.dataset.grOwn){ ui.own = !ui.own; app.render(); return; }
      if (t.dataset.grEq){ const g = BY[t.dataset.grEq]; if (!g || !S.gear[g.id]) return;
        if (S.equip[g.s]===g.id) delete S.equip[g.s]; else { S.equip[g.s] = g.id; app.toast(`${g.name}をそうびした！`); }
        app.save(); app.render(); return; }
      if (t.dataset.grFight!=null){ fight(+t.dataset.grFight); return; }
      if (t.dataset.grEx){ openExchange(); return; }
    });
  }

  window.Gear = {init, migrate, draw, undraw, svg, noImg, pull3, heroSVG, bossSVG, section, reportLine, stats, LIST, BY, BOSSES, sim, smart, mash, exchange, SLOTS};
})();
