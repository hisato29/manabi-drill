/* =========================================================
   中1 検定コース（英検5級・4級／漢検5級・4級）
   問題データは c1-kentei-eiken.js / c1-kentei-kanken.js。c1.html が Kentei.init(...) で使う。
   記録は S（中1の記録）に入る: S.log・S.wrong はほかの教科と同じ形（単元IDは k_ で始まる）
     S.kc = 開いているコース、S.kmock = {コースid:{best,last,n,d}}（ミニ模試の結果、best/last は%）
   学校の5教科（きょうのメニュー・コーチの問題づくり）には混ぜない。
   ========================================================= */
window.Kentei=(function(){
const E=window.KENTEI_EIKEN||{},K=window.KENTEI_KANKEN||{};
let X=null; // c1.html からもらう道具 {get,save,C,I,R,pick,shuffle,esc,rich,unitAcc,today,extraLine}
const rows=t=>String(t||'').trim().split('\n').map(l=>l.replace(/\\n/g,'\n').split('|'));
const CIR=['①','②','③','④','⑤'];

/* ---------- 問題の作り方（データ → 1問）。どれも {n:問題の数, at:i番目の問題を作る関数} を返す ---------- */
// 問題文 | 正解 | まちがい3つ | 解説
const bank=(t,note)=>{const D=rows(t);return {n:D.length,at:i=>{const b=D[i];return X.C((note||'(　　) に入るものは？')+'\n'+b[0].replace(/\( \)/g,'(　　)'),b[1],b.slice(1,5),b[5]);}};};
// 並べかえ。5級は4語で1・3番目、4級は5語で2・4番目
const order=(t,p)=>{const D=rows(t);return {n:D.length,at:i=>{const [ja,pre,ws,post,ex]=D[i],w=ws.split('/'),k=w.length;
  let ord;do{ord=X.shuffle(w.map((_,j)=>j));}while(ord.every((x,j)=>x===j));            // ord[番号]=正しい位置
  const no=pos=>CIR[ord.indexOf(pos)],ans=no(p[0])+' － '+no(p[1]),set=new Set([ans,no(p[1])+' － '+no(p[0])]);
  while(set.size<4){const a=X.R(0,k-1),b=X.R(0,k-1);if(a!==b)set.add(CIR[a]+' － '+CIR[b]);}
  let full=(pre+' '+w.join(' ')+' '+post).trim().replace(/ ([.?!])/g,'$1');full=full[0].toUpperCase()+full.slice(1);
  return X.C(`${ja}\n\n${ord.map((x,j)=>CIR[j]+' '+w[x]).join('　')}\n\n${(pre+' '+w.map((_,j)=>p.includes(j)?`[${j+1}番目]`:'[　]').join(' ')+' '+post).trim()}\n\n${p[0]+1}番目と${p[1]+1}番目にくる組み合わせは？`,ans,[...set],`${full}\n${ex}`);}};};
// リスニング。lines=[[話す人,文],…] を音声合成で読む
const parse=s=>s.split(' / ').map(x=>{const m=x.match(/^([AB]): (.*)$/);return m?[m[1],m[2]]:['A',x];});
const resp=(t,rate)=>{const D=rows(t);return {n:D.length,at:i=>{const b=D[i],L=parse(b[0]);
  return X.C(`会話を聞いて、最後の文への返事を選ぼう（No.${i+1}）`,b[1],b.slice(1,4),b[4],{say:L,rate});}};};
const talk=(t,rate,what)=>{const D=rows(t);return {n:D.length,at:i=>{const b=D[i],L=parse(b[0]);
  return X.C(`${what}と質問を聞いて、答えを選ぼう（No.${i+1}）`,b[2],b.slice(2,6),b[6],{say:L.concat([['Q','Question. '+b[1]]]),rate});}};};
const NUM=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const TEN=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
const nw=n=>n<20?NUM[n]:TEN[Math.floor(n/10)]+(n%10?'-'+NUM[n%10]:'');
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const ORD=['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth','thirteenth','fourteenth','fifteenth','sixteenth','seventeenth','eighteenth','nineteenth','twentieth','twenty-first','twenty-second','twenty-third','twenty-fourth','twenty-fifth','twenty-sixth','twenty-seventh','twenty-eighth'];
const numbers=rate=>({n:0,any:()=>{const ty=X.R(0,3),mk=(q,ans,ds,s,ex,key)=>{const o=X.C(q,ans,[ans].concat(ds),ex,{say:[['A',s]],rate});o.bid=key;return o;};
  const swap=n=>n>=13&&n<=19?(n-10)*10:n%10===0&&n>=30?n/10+10:n+10;                      // thirteen と thirty の取りちがえ
  if(ty===0){const h=X.R(1,12),m=X.pick([10,15,20,30,40,45,50]),f=(a,b)=>a+':'+String(b).padStart(2,'0'),m2=m===15?50:m===50?15:m===40?14:m===30?13:m+5;
    return mk('時こくを聞き取ろう。何時何分？',f(h,m),[f(h,m2),f(h%12+1,m),f(h%12+1,m2)],`It's ${nw(h)} ${nw(m)}.`,`${f(h,m)}。fifteen（15）と fifty（50）のように、-teen は後ろ、-ty は前を強く読む。`,'t'+f(h,m));}
  if(ty===1){const n=X.pick([13,14,15,16,17,18,19,30,40,50,60,70,80,90]);
    return mk('ねだんを聞き取ろう。いくら？','$'+n,['$'+swap(n),'$'+(n+1),'$'+(swap(n)+1)],`This cap is ${nw(n)} dollars.`,`${nw(n)} dollars ＝ ${n}ドル。${nw(n)} と ${nw(swap(n))} の聞き分けがポイント。`,'p'+n);}
  if(ty===2){const m=X.R(0,11),d=X.R(1,28),m2=(m+X.R(1,10))%12,d2=d>14?d-X.R(1,9):d+X.R(1,9),f=(a,b)=>(a+1)+'月'+b+'日';
    return mk('誕生日を聞き取ろう。何月何日？',f(m,d),[f(m2,d),f(m,d2),f(m2,d2)],`My birthday is ${MON[m]} ${ORD[d]}.`,`${MON[m]} ${ORD[d]} ＝ ${f(m,d)}。日にちは first, second, third … と順番を表す言い方で読む。`,'d'+m+'-'+d);}
  const c=X.pick([['There are SS students in the class.','クラスの生徒は何人？','人'],['Bob has SS comic books.','ボブはまんがを何さつ持っている？','さつ'],['My uncle is SS years old.','おじさんは何才？','才']]),n=X.R(21,59),
    n2=(n%10&&Math.floor(n/10)!==n%10)?(n%10)*10+Math.floor(n/10):n+20;
  return mk('数を聞き取ろう。'+c[1],n+c[2],[n2+c[2],(n+10)+c[2],(n-1)+c[2]],c[0].replace('SS',nw(n)),`${nw(n)} ＝ ${n}`,'n'+c[2]+n);}});
// 長文。同じ文章の質問は続けて出す（grp）
const reading=P=>{const D=[];P.forEach((p,k)=>p.qs.forEach(q=>D.push([k,p,q])));return {n:D.length,grp:i=>D[i][0],at:i=>{const [,p,q]=D[i];
  return X.C(`［${p.t}］\n${q[0]}`,q[1],[q[1]].concat(q[2]),q[3],{pass:p.p});}};};
/* 漢検 */
const yomi=t=>{const D=rows(t);return {n:D.length,at:i=>X.I(D[i][0]+'\n下線の読みをひらがなで書こう',D[i][1],[D[i][1]],`${D[i][0].match(/【(.*?)】/)[1]}（${D[i][1]}）`,{check:'kana',hint:'ひらがなで入力'})};};
const okuri=t=>{const D=rows(t);return {n:D.length,at:i=>X.C(D[i][0]+'\n漢字と送りがなで正しいものは？',D[i][1],D[i].slice(1,5),`正しくは「${D[i][1]}」。`)};};
const bushu=t=>{const D=rows(t);return {n:D.length,at:i=>{const [k,r]=D[i],o=X.shuffle([...new Set(D.map(x=>x[1]))].filter(x=>x!==r));
  const near=o.filter(x=>x[0]===r[0]),ds=near.concat(o.filter(x=>x[0]!==r[0])).slice(0,3);return X.C(`「${k}」の部首と部首名は？`,r,[r].concat(ds),`「${k}」の部首は ${r}`);}};};
const kaku=(t,kd)=>{const D=String(t||'').trim().split(/\s+/);return {n:D.length,at:i=>{const k=D[i],n=kd[k];return X.C(`「${k}」の総画数は？`,n+'画',X.shuffle([n-2,n-1,n+1,n+2].filter(x=>x>0)).slice(0,3).concat([n]).map(x=>x+'画'),`「${k}」は${n}画。指で書きながら数えてみよう。`,{note:'実際に書いて数えよう'});}};};
const ONKUN=['','音と音','音と訓','訓と訓','訓と音'];
const onkun=t=>{const D=rows(t);return {n:D.length,at:i=>{const [w,y,k]=D[i];return X.C(`「${w}（${y}）」の読みの組み合わせは？`,ONKUN[k],ONKUN.slice(1),`${w}（${y}）は「${ONKUN[k]}」。聞いただけで意味がわかりやすい読みが訓読み。`,{choices:ONKUN.slice(1)});}};};
const yoji=t=>{const D=rows(t);return {n:D.length,at:i=>{const [w,p,y,ds,m]=D[i],c=w[p-1];return X.C(`四字熟語「${w.slice(0,p-1)}□${w.slice(p)}」\n□に入る漢字は？（読み：${y}）`,c,[c].concat([...ds]),`${w}：${m}`);}};};
const taigi=t=>{const D=rows(t);return {n:D.length,at:i=>{const [w,a,k,ds]=D[i],n=k==='対'?'対義語（反対の意味の言葉）':'類義語（似た意味の言葉）';return X.C(`「${w}」の${n}は？`,a,[a].concat(ds.split(',')),`${w} ${k==='対'?'⇔':'＝'} ${a}`);}};};
const KOU={ア:'反対の意味の字を重ねたもの',イ:'同じような意味の字を重ねたもの',ウ:'上の字が下の字を説明しているもの',エ:'下の字から上の字へ読むと意味がわかるもの',オ:'上の字が下の字の意味を打ち消しているもの'};
const kousei=t=>{const D=rows(t),ks=[...new Set(D.map(x=>x[1]))].sort().map(k=>KOU[k]);return {n:D.length,at:i=>{const [w,k,m]=D[i];return X.C(`熟語「${w}」の組み立ては？`,KOU[k],ks,`${w}：${m}`,{choices:ks});}};};
const kbank=(t,ask,note)=>{const D=rows(t);return {n:D.length,at:i=>{const b=D[i];return X.C(b[0]+'\n'+ask,b[1],b.slice(1,5),`${b[0].replace(/【.*?】/,'【'+b[1]+'】')}`,note?{note}:null);}};};
const shiki=t=>{const D=rows(t);return {n:D.length,at:i=>{const b=D[i];return X.C(`${b[0]}\n3つの□に共通して入る漢字は？`,b[1],b.slice(1,5),b[0].replace(/□/g,b[1]));}};};
const goji=t=>{const D=rows(t);return {n:D.length,at:i=>{const [s,x,o,ds]=D[i],a=x+'→'+o;return X.C(`${s}\nまちがって使われている漢字を正しく直したものは？`,a,[a].concat(ds.split(',')),`正しくは「${s.replace(x,'【'+o+'】')}」`);}};};
const KAKU5={我:7,済:11,仁:4,己:3,卵:7,孝:7,延:8,幼:5,乱:7,染:9,革:9,熟:15,衆:12,善:12,尊:12,誕:15,蒸:13,域:11,郵:11,俳:10,片:4,処:5,班:10,装:12,糖:16,裏:13,垂:8,遺:15,臨:18,骨:10,脳:11,胸:10,承:8,蚕:10,冊:5,詞:12,源:13,暖:13,沿:8,貴:12};

/* ---------- コース。units: [id, 名前, 本番の大問, 問題, ミニ模試の問題数, 本番の配点（漢検）または問題数（英検）] ---------- */
const PAPER='先に紙に書いてから選ぼう（本番は手書き）';
const WAKU='下線にあてはまる漢字は？';
const COURSES=[
 {id:'e5',s:'eiken',name:'英検5級',lv:'中学初級程度',pass:60,next:'e4',about:'本番は筆記25分（25問）＋リスニング約20分（25問）。',units:[
  ['k_e5_vocab','単語','筆記1',bank(E.e5_vocab),6,7],['k_e5_idiom','熟語・決まった言い方','筆記1',bank(E.e5_idiom),2,3],['k_e5_gram','文法','筆記1',bank(E.e5_gram),3,5],
  ['k_e5_conv','会話文','筆記2',bank(E.e5_conv,'(　　) に入る返事は？'),4,5],['k_e5_order','並べかえ','筆記3',order(E.e5_order,[0,2]),3,5],
  ['k_e5_l1','返事を選ぶ','リスニング1',resp(E.e5_l1,.85),5,10],['k_e5_l2','会話と質問','リスニング2',talk(E.e5_l2,.85,'会話'),3,5],['k_e5_l3','時こく・数の聞き取り','リスニング3の対策',numbers(.85),4,10]]},
 {id:'e4',s:'eiken',name:'英検4級',lv:'中学中級程度',pass:60,about:'本番は筆記35分（35問）＋リスニング約30分（30問）。中2で習う内容もふくみます。',units:[
  ['k_e4_vocab','単語','筆記1',bank(E.e4_vocab),4,7],['k_e4_idiom','熟語・決まった言い方','筆記1',bank(E.e4_idiom),2,4],['k_e4_gram','文法','筆記1',bank(E.e4_gram),3,4],
  ['k_e4_conv','会話文','筆記2',bank(E.e4_conv,'(　　) に入る文は？'),3,5],['k_e4_order','並べかえ','筆記3',order(E.e4_order,[1,3]),3,5],['k_e4_read','長文','筆記4',reading(E.e4_read||[]),4,10],
  ['k_e4_l1','返事を選ぶ','リスニング1',resp(E.e4_l1,.9),4,10],['k_e4_l2','会話と質問','リスニング2',talk(E.e4_l2,.9,'会話'),4,10],['k_e4_l3','文章と質問','リスニング3',talk(E.e4_l3,.9,'文章'),3,10]]},
 {id:'k5',s:'kanken',name:'漢検5級',lv:'小学校6年生修了程度',pass:70,next:'k4',about:'本番は60分・200点満点、合格は70%（140点）くらい。小学校で習う漢字1026字が範囲です。',units:[
  ['k_k5_yomi','読み','読み',yomi(K.k5_yomi),5,20],['k_k5_okuri','漢字と送りがな','送りがな',okuri(K.k5_okuri),2,10],['k_k5_bushu','部首と部首名','部首',bushu(K.k5_bushu),3,10],
  ['k_k5_kaku','画数','画数',kaku(K.k5_kaku,KAKU5),2,10],['k_k5_onkun','音と訓','音と訓',onkun(K.k5_onkun),3,20],['k_k5_yoji','四字熟語','四字の熟語',yoji(K.k5_yoji),3,20],
  ['k_k5_taigi','対義語・類義語','対義語・類義語',taigi(K.k5_taigi),3,20],['k_k5_kousei','熟語の構成','熟語の構成',kousei(K.k5_kousei),3,20],['k_k5_douon','同じ読みの漢字','同じ読みの漢字',kbank(K.k5_douon,WAKU),3,20],
  ['k_k5_kaki','書き取り','書き取り',kbank(K.k5_kaki,WAKU,PAPER),5,40]]},
 {id:'k4',s:'kanken',name:'漢検4級',lv:'中学校在学程度',pass:70,about:'本番は60分・200点満点、合格は70%（140点）くらい。中学で習う漢字をふくむ1339字が範囲です。',units:[
  ['k_k4_yomi','読み','読み',yomi(K.k4_yomi),5,30],['k_k4_douon','同音・同訓異字','同音・同訓異字',kbank(K.k4_douon,WAKU),4,30],['k_k4_shiki','漢字識別','漢字識別',shiki(K.k4_shiki),2,10],
  ['k_k4_kousei','熟語の構成','熟語の構成',kousei(K.k4_kousei),3,20],['k_k4_bushu','部首','部首',bushu(K.k4_bushu),2,10],['k_k4_taigi','対義語・類義語','対義語・類義語',taigi(K.k4_taigi),3,20],
  ['k_k4_okuri','漢字と送りがな','送りがな',okuri(K.k4_okuri),2,10],['k_k4_yoji','四字熟語','四字熟語',yoji(K.k4_yoji),3,20],['k_k4_goji','誤字訂正','誤字訂正',goji(K.k4_goji),2,10],
  ['k_k4_kaki','書き取り','書き取り',kbank(K.k4_kaki,WAKU,PAPER),5,40]]}];
COURSES.forEach(c=>{c.units=c.units.map(([id,name,big,b,n,pt])=>({id,s:c.s,ch:c.name,name:c.name+' '+name,short:name,big,b,n,pt,c:c.id,listen:/リスニング/.test(big),
  g:()=>{if(b.any)return b.any();const i=X.R(0,b.n-1),o=b.at(i);o.bid=i;return o;}}));});
const UNITS=COURSES.flatMap(c=>c.units),UU=Object.fromEntries(UNITS.map(u=>[u.id,u])),CC=Object.fromEntries(COURSES.map(c=>[c.id,c]));

/* ---------- 音声（ブラウザの読み上げ） ---------- */
const syn=window.speechSynthesis||null;
if(syn){try{syn.getVoices();}catch(e){}}
function enVoices(){try{return syn.getVoices().filter(v=>/^en([-_]|$)/i.test(v.lang));}catch(e){return [];}}
// 英語の声が無いとはっきりわかる端末だけ「使えない」にする（一覧が空の端末は、鳴ることがあるので使える扱い）
function canListen(){if(!syn||typeof SpeechSynthesisUtterance==='undefined')return false;let all=[];try{all=syn.getVoices();}catch(e){}return !all.length||enVoices().length>0;}
let keep=[];
function stop(){keep=[];if(syn)try{syn.cancel();}catch(e){}}
function speak(q){if(!q||!q.say||!canListen())return;stop();const vs=enVoices(),us=vs.filter(v=>/US/i.test(v.lang)),p=us.length?us:vs;
  keep=q.say.map(([who,t])=>{const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=q.rate||.9;const v=who==='B'&&p[1]?p[1]:p[0];if(v){u.voice=v;u.lang=v.lang;}u.pitch=who==='B'?1.25:1;return u;}); // keep: 途中で消えて音が止まるのを防ぐ
  keep.forEach(u=>syn.speak(u));}

/* ---------- 出題 ---------- */
const usable=c=>c.units.filter(u=>!u.listen||canListen());
function mk(u,i){const o=u.b.at(i);o.bid=i;o.unit=u.id;o.subj=u.s;o.id=u.id+'#'+i;return o;}
function take(u,n,seen){ // 同じ問題をさけて n 問。長文は同じ文章の質問を続けて出す
  const out=[];seen=seen||new Set();
  if(u.b.any){for(let k=0;k<80&&out.length<n;k++){const o=u.b.any();o.unit=u.id;o.subj=u.s;o.id=u.id+'#'+o.bid;if(!seen.has(o.id)){seen.add(o.id);out.push(o);}}return out;}
  let idx=[...Array(u.b.n).keys()];
  if(u.b.grp){const g=X.shuffle([...new Set(idx.map(u.b.grp))]);idx=g.flatMap(k=>idx.filter(i=>u.b.grp(i)===k));}else idx=X.shuffle(idx);
  for(const i of idx){if(out.length>=n)break;if(seen.has(u.id+'#'+i))continue;seen.add(u.id+'#'+i);out.push(mk(u,i));}
  return out;}
const wrongOf=f=>Object.values(X.get().wrong).filter(w=>UU[w.q.unit]&&f(UU[w.q.unit])).sort((a,b)=>a.last-b.last);
function withReview(us,n,max){const seen=new Set(),rv=wrongOf(u=>us.includes(u)).slice(0,max).map(w=>{seen.add(w.q.id);return Object.assign({},w.q,{review:true});});return {rv,seen,left:n-rv.length};}
function unitQs(uid){const u=UU[uid],r=withReview([u],10,u.b.grp?0:3);return r.rv.concat(take(u,r.left,r.seen));}
// きょうの10問：前にまちがえた問題（2問まで）＋苦手・まだの大問を多めに
function todayQs(cid){const us=usable(CC[cid]),r=withReview(us,10,2),out=[];
  const rank=X.shuffle(us).map(u=>{const a=X.unitAcc(u.id);return {u,r:a.n?a.r:.4};}).sort((a,b)=>a.r-b.r).map(x=>x.u);
  const seq=rank.slice(0,2).concat(rank);for(let k=0;out.length<r.left&&k<60;k++)out.push(...take(seq[k%seq.length],1,r.seen));
  return X.shuffle(r.rv.concat(out));}
function mockQs(cid){return usable(CC[cid]).flatMap(u=>take(u,u.n));}
// 模試の採点：大問ごとの正答率に本番の配点（問題数）をかける
function grade(cid,qs,wrongs){const c=CC[cid];let got=0,all=0;const per=[];
  for(const u of c.units){const n=qs.filter(q=>q.unit===u.id).length;if(!n)continue;const ok=n-wrongs.filter(q=>q.unit===u.id).length;got+=ok/n*u.pt;all+=u.pt;per.push([u,ok,n]);}
  return {pct:all?Math.round(got/all*100):0,per};}
function finishMock(cid,qs,wrongs){const S=X.get(),c=CC[cid],g=grade(cid,qs,wrongs);S.kmock=S.kmock||{};const o=S.kmock[cid]||{best:0,n:0};
  S.kmock[cid]={best:Math.max(o.best,g.pct),last:g.pct,n:o.n+1,d:X.today()};X.save();return Object.assign(g,{c,ok:g.pct>=c.pass});}
const passed=cid=>{const m=(X.get().kmock||{})[cid];return !!m&&m.best>=CC[cid].pass;};
const scoreText=(c,p)=>c.s==='kanken'?`200点満点で約${p*2}点`:`正答率 約${p}%`;

/* ---------- 画面 ---------- */
const col=r=>r>=.8?'var(--ok)':r>=.6?'var(--gold)':'var(--ng)';
function cur(){const S=X.get();return CC[S.kc]||COURSES[0];}
function view(){const S=X.get(),c=cur(),m=(S.kmock||{})[c.id],can=canListen(),us=usable(c),nm=us.reduce((a,u)=>a+u.n,0);
  return `<section class="panel"><h2>英検・漢検コース</h2>
   <p class="small muted">5級で合格ラインをこえたら、4級に進もう。きょうのメニューとは別の、追加練習です。</p>
   <div class="subjtabs">${COURSES.map(x=>`<button class="${x.s}" aria-pressed="${x===c}" data-act="k-course" data-v="${x.id}">${x.name}${passed(x.id)?' ★':''}</button>`).join('')}</div>
   ${X.extraLine()?`<p class="small" style="font-weight:700">${X.extraLine()}</p>`:''}
   <div class="note"><b>${c.name}</b>（${c.lv}）　${c.about}</div>
   <div class="row"><button class="btn" data-act="k-today">きょうの10問</button><button class="btn ghost" data-act="k-mock">ミニ模試（${nm}問）</button></div>
   <p class="small">${m?`ミニ模試：前回 <b class="num">${m.last}%</b>・最高 <b class="num">${m.best}%</b>（${m.n}回）　${m.best>=c.pass?`合格ライン突破！${c.next?`次は${CC[c.next].name}だ。`:''}`:`合格ラインのめやす ${c.pass}% まであと ${c.pass-m.best}%`}`:`ミニ模試は本番と同じ種類の問題を少しずつ出します。めやすは ${c.pass}% 以上。`}</p>
   <div class="chap"><h3>大問ごとに練習（10問）</h3>${c.units.map(u=>{const a=X.unitAcc(u.id),r=a.r==null?0:a.r,off=u.listen&&!can;
     return `<button class="unit" data-act="k-unit" data-v="${u.id}" ${off?'disabled style="opacity:.5"':''}><span class="nm">${X.esc(u.short)} ${c.s==='eiken'?`<span class="chip gray">${u.big}</span>`:''}</span><span class="meter" title="正答率"><i style="width:${Math.round(r*100)}%;background:${col(r)}"></i></span><span class="num small muted" style="width:3.2em;text-align:right">${a.n?Math.round(r*100)+'%':'—'}</span></button>`;}).join('')}</div>
   ${c.s==='eiken'?(can?'<p class="small muted">リスニングは、この端末の読み上げ音声を使います。音が出る状態にしてね。本番は選択肢も音声だけの問題があります。</p>':'<p class="small" style="color:var(--ng)">この端末には英語の読み上げ音声がないので、リスニングは使えません。Edge や Chrome、スマホで開いてみてね。</p>')
     :'<p class="small muted">漢検の本番は手書きです。書き取りは、紙に書いてから答えを選ぶと力がつきます。</p>'}
  </section>`;}
function homePanel(){return `<section class="panel"><div class="row" style="justify-content:space-between"><h3>英検・漢検コース</h3><span class="small muted">★＝ミニ模試で合格ライン突破</span></div>
   <div class="row">${COURSES.map(c=>`<button class="btn sm ghost" data-act="k-open" data-v="${c.id}">${c.name}${passed(c.id)?' ★':''}</button>`).join('')}</div></section>`;}
// クイズ画面に足す部分（長文・音声ボタン・ひとこと）
function quizExtra(q){let h='';
  if(q.pass)h+=`<div class="kpass">${X.esc(q.pass)}</div>`;
  if(q.say)h+=canListen()?`<div class="row"><button class="btn sm" type="button" data-act="k-say">🔊 もう一度聞く</button><button class="btn sm ghost" type="button" data-act="k-script">音が出ないときは文で読む</button></div><div id="kscript"></div>`:scriptHTML(q);
  if(q.note)h+=`<p class="hint">✏️ ${X.esc(q.note)}</p>`;
  return h;}
const scriptHTML=q=>`<div class="kpass">${X.esc(q.say.map(x=>x[0]==='Q'?x[1]:(q.say.filter(y=>y[0]!=='Q').length>1?x[0]+': ':'')+x[1]).join('\n'))}</div>`;
function mockHTML(r){const c=r.c;return `<div class="note" style="display:flex;flex-direction:column;gap:8px"><b>${c.name} ミニ模試の結果：${scoreText(c,r.pct)}</b>
   <span>${r.ok?`合格ラインのめやす（${c.pass}%）を突破！${c.next?`次は${CC[c.next].name}に挑戦しよう。`:''}`:`合格ラインのめやすは ${c.pass}%。あと ${c.pass-r.pct}%！`}</span>
   <span class="small">${r.per.map(([u,o,n])=>`${X.esc(u.short)} ${o}/${n}`).join('　')}</span>
   <span class="small muted">問題数の少ない練習用の模試なので、結果はめやすです。${c.s==='eiken'?'本番の合否は CSE スコアで決まります。':''}</span></div>`;}
function reportLine(){const S=X.get(),lg=S.log[X.today()]||{},t=X.today();
  return COURSES.map(c=>{let o=0,n=0;c.units.forEach(u=>{const l=lg[u.id];if(l){o+=l[0];n+=l[1];}});const m=(S.kmock||{})[c.id];
    return n?`${c.name} ${n}問中${o}問正解${m&&m.d===t?`（ミニ模試 ${m.last}%・めやす${c.pass}%）`:''}`:'';}).filter(Boolean).join('、');}
return {init:x=>{X=x;},COURSES,UNITS,CC,view,homePanel,quizExtra,scriptHTML,unitQs,todayQs,mockQs,finishMock,grade,mockHTML,reportLine,passed,cur,speak,stop,canListen};
})();
