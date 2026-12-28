/* =========================================================
   中1「いま学校で習っている単元」を日付から自動で決める（c1.html と、コーチの lib.mjs が同じこのファイルを使う）
   PACE: 単元を習い始めるおおよその日（月-日）。川崎市立中の年間指導計画と、出版社の計画例・配当時数からの目安（推測をふくむ）
   - 設定をさわらなければ、日付どおりに進む
   - おうちの人が「設定」で単元を選ぶと、S.curSet[教科]={u:単元, d:選んだ日} が入り、
     学校の進み方とのずれ（早い・おそい）を保ったまま、その単元から先も自動で進む
   - 長い休みの間は進まない。学年が終わったら最後の単元のまま
   ========================================================= */
(function(){
const YEAR = 2026;   // 中1の年度（2026年4月〜2027年3月）。次の年度に使うときはここを変える
const PACE = {
  m_prime:'04-08', m_abs:'04-18', m_add:'04-24', m_mul:'05-10', m_pow:'05-22', m_mix:'05-28',
  m_moji:'06-08', m_sub:'06-18', m_simp:'06-24', m_dist:'07-01', m_kankei:'07-10',
  m_eq1:'09-01', m_eq2:'09-08', m_eq3:'09-15', m_hireishiki:'09-22', m_word:'09-28',
  m_hirei:'10-10', m_hanpi:'10-24', m_riyou:'11-05', m_zukei:'11-14', m_ougi:'12-05', m_ichi:'12-14', m_kukan:'01-14', m_data:'02-10',
  e_be:'04-08', e_doq:'05-08', e_can:'05-22', e_plural:'06-20', e_want:'07-05', e_this:'09-01', e_pron:'09-20', e_imp:'10-10', e_wh:'10-20',
  e_s3:'11-05', e_s3q:'11-20', e_past:'01-08', e_pastq:'01-25', e_ing:'02-12', e_pasting:'03-01',
  j_bushu:'04-08', j_shiji:'06-05', j_hyogen:'06-15', j_bunsetsu:'06-25', j_kanyo:'07-05', j_taigi:'09-01', j_onkun:'10-05',
  j_kumitate:'11-01', j_kana:'11-10', j_taketori:'11-15', j_koji:'11-25', j_hinshi:'12-10', j_naritachi:'02-10',
  c_s_plant:'04-08', c_s_animal:'06-01', c_s_light:'07-01', c_s_sound:'09-05', c_s_force:'09-25', c_s_matter:'10-25', c_s_gas:'11-12', c_s_sol:'11-28', c_s_state:'12-12',
  c_s_quake:'01-12', c_s_volcano:'02-01', c_s_strata:'02-20',
  c_g_world:'04-08', c_g_japan:'05-20', c_g_time:'06-01', c_h_ancient:'06-15', c_h_asuka:'07-05', c_h_heian:'07-14', c_g_life:'09-01',
  c_h_kamakura:'10-01', c_h_muromachi:'10-20', c_g_asia:'11-12', c_g_europe:'12-01', c_g_africa:'12-18', c_g_namerica:'01-12', c_g_samerica:'01-28', c_h_kinsei:'02-15'
};
const HOLI = [['07-21','08-31'],['12-26','01-07'],['03-26','03-31']];   // 夏休み・冬休み・春休み
const DAY = 86400000;
const ms = k => Date.UTC(+k.slice(0,4), +k.slice(5,7)-1, +k.slice(8,10));
const full = md => (md < '04-01' ? YEAR+1 : YEAR) + '-' + md;
const T0 = ms(YEAR+'-04-01'), T1 = ms((YEAR+1)+'-04-01');
const OFF = HOLI.map(([a,b]) => [ms(full(a)), ms(full(b)) + DAY]);
// 4月1日から数えた日数（長い休みは数えない）
function sd(day){
  const t = Math.min(Math.max(ms(day), T0), T1);
  return Math.round((t - T0 - OFF.reduce((s,[a,b]) => s + Math.max(0, Math.min(t,b) - a), 0)) / DAY)
    - (OFF.some(([a,b]) => t >= a && t < b) ? .5 : 0);   // 休みの間は、休み明けの単元にまだ進まない
}
const startOf = id => PACE[id] ? sd(full(PACE[id])) : Infinity;
// lists: {教科:[単元ID（教科書の順）]} → {教科:今の単元}
function cur(state, day, lists){
  const out = {}, set = (state && state.curSet) || {};
  for (const s of Object.keys(lists)) {
    const L = lists[s], x = set[s], ok = x && L.includes(x.u) && /^\d{4}-\d\d-\d\d$/.test(x.d||'') && PACE[x.u];
    let now = sd(day);
    if (ok) now += startOf(x.u) - sd(x.d);
    if (ms(day) >= T1) now = Infinity;
    let c = L[0]; for (const id of L) if (startOf(id) <= now) c = id;
    if (ok && L.indexOf(c) < L.indexOf(x.u)) c = x.u;
    out[s] = c;
  }
  return out;
}
// curSet ができる前の記録: 前の初期値とちがう単元は、おうちの人が選んだものとして引きつぐ
function migrate(state, day, def){
  if (state.curSet) return false;
  state.curSet = {};
  if (state.curV >= 3) for (const s of Object.keys(def)) if (state.cur && state.cur[s] && state.cur[s] !== def[s]) state.curSet[s] = {u:state.cur[s], d:day};
  return true;
}
window.C1_PACE = {PACE, cur, migrate};
})();
