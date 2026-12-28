/* よく読んでから答えるための共通部品（小4・中1共通、2026-12-29）
   - 問題を読む時間: 選択肢は、文の長さに合わせて 1.8〜5秒 たつまで押せない（「わからない」はすぐ押せる）
   - 解説を読む時間: まちがえたときの「次へ」は、解説の長さに合わせて 2.5〜7秒 たつまで押せない
   - いそぎすぎ: 押せるようになってすぐ答えて×、が2問つづいたら、次の3問は読む時間を2倍にする */
window.Think=(()=>{
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const REDO_MAX=8;       // とき直しは1セットで8問まで
  function readMs(text,choices,slow){
    const len=(String(text)+(choices||[]).join('')).replace(/\s/g,'').length;
    return clamp(1000+35*len,1800,5000)*(slow?2:1);}
  function expMs(exp){return clamp(1500+45*String(exp||'').replace(/\s/g,'').length,2500,7000);}
  // ボタンを ms のあいだ押せなくして、上に細い時間バーを出す。still() が false なら（もう答えた・画面が変わった）何もしない
  function lock(btns,ms,barAt,note,still,done){
    btns=Array.from(btns);if(!btns.length)return;
    btns.forEach(b=>{b.disabled=true;b.classList.add('think-wait');});
    const bar=document.createElement('div');bar.className='think-bar';
    const s=document.createElement('span');s.textContent=note;const t=document.createElement('i'),f=document.createElement('b');t.appendChild(f);bar.append(s,t);
    f.style.animationDuration=ms+'ms';if(barAt)barAt.before(bar);
    setTimeout(()=>{bar.remove();btns.forEach(b=>b.classList.remove('think-wait'));
      if(!btns[0].isConnected||(still&&!still()))return;
      btns.forEach(b=>{b.disabled=false;});if(done)done();},ms);}
  function clearBar(){document.querySelectorAll('.think-bar').forEach(b=>b.remove());}
  // 答えの直後によぶ。st は1セット分の入れ物。いそぎすぎなら true
  function judge(st,o){ // o:{ok,giveup,kind,ms,lockMs}
    const quick=o.kind==='choice'?o.ms<o.lockMs+800:o.ms<2000;
    const fast=!o.ok&&!o.giveup&&quick;
    if(st.slow>0)st.slow--;
    st.rush=fast?(st.rush||0)+1:0;
    const warn=st.rush>=2;if(warn){st.rush=0;st.slow=3;}
    return {fast,warn};}
  // 1日の記録（days[日付].th = [いそぎすぎ, わからない, とき直し正解, とき直し数]）
  function count(day,k){const t=day.th||(day.th=[0,0,0,0]);t[k]++;}
  function reportLine(day){const t=day&&day.th;if(!t||!t.some(Boolean))return '';
    return `答え方：よく読まずに答えて×が${t[0]}問、「わからない」が${t[1]}問、とき直しの正解 ${t[2]}/${t[3]}問`;}
  const st=document.createElement('style');
  st.textContent=`.think-wait{opacity:.6;cursor:default}
.think-bar{display:flex;align-items:center;gap:10px;font-size:.85rem;opacity:.85}
.think-bar i{flex:1;height:5px;border-radius:3px;background:rgba(128,128,128,.25);overflow:hidden}
.think-bar b{display:block;height:100%;width:0;background:var(--accent);animation:thinkbar linear forwards}
@keyframes thinkbar{to{width:100%}}`;
  document.head.appendChild(st);
  return {REDO_MAX,readMs,expMs,lock,clearBar,judge,count,reportLine};
})();
