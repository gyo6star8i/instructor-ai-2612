/* ===== 강사 화면 제어 =====
   강사: 주소 끝에 ?t 를 붙여 열고 PIN을 입력합니다. (예: d1am.html?t)
   학습자: 평소처럼 엽니다. 강사가 켠 '따라오기'와 '화면 잠그기'가 자동으로 적용됩니다.
   신호는 Supabase 실시간 채널로만 오가며, 입력한 내용이나 개인정보는 보내지 않습니다. */
(() => {
const CFG = {
  url: 'https://yicxyzjbstovawdorsaw.supabase.co',
  key: 'sb_publishable_HUWxRT8tnObK0Xg8SNfGwg_JpkQqIKV',   // 공개용 키 (브라우저에 두는 키)
  room: 'kyungwoon-261229',
  join: 'joo.is/kw-ai',   // 학습자 접속 주소 (접속 화면에 크게 표시)
  pinHash: 'ffebfc43f13c60ab7608e08580cfd8dfcb48b476c6666081cdc9745ae4c6dfb2'   // PIN 1229
};
const PAGE = window.PAGE || {id: 'index'};
const App = window.App || null;
const $ = s => document.querySelector(s);
if(!window.supabase) return;

const ls = {get(k){try{return localStorage.getItem('ky-live-' + k)}catch(e){return null}}, set(k, v){try{localStorage.setItem('ky-live-' + k, v)}catch(e){}}};
const wantTeacher = new URLSearchParams(location.search).has('t');
let teacher = wantTeacher && ls.get('teacher') === '1';

// ---------- 화면 요소 ----------
const ui = document.createElement('div');
ui.innerHTML = `
<div class="live-chip"><i></i><span></span></div>
<div class="lock" aria-live="assertive"><div class="eye"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></div>
  <h2>강사 화면을 봐 주세요</h2><p>잠시 설명을 듣는 시간입니다. 곧 다시 열립니다.</p><div class="tm"></div></div>
<button class="tfab">강사 제어</button>
<div class="tpanel"><div class="hd"><b>강사 제어</b><span class="conn">연결 중…</span></div>
  <div class="cnt"><b>0</b>명 접속</div>
  <button class="folb">따라오기 <span>꺼짐</span></button>
  <button class="lockb">화면 잠그기 <span>꺼짐</span></button>
  <button class="sumb">지금 이 장으로 모두 이동</button>
  <button class="joinb">접속 화면 띄우기</button>
  <button class="resetb">전체 초기화 <span>모두 풀기</span></button>
  <div class="st">따라오기를 켜면 학습자 화면이 강사가 넘기는 대로 넘어갑니다.</div>
  <button class="mini hide">패널 접기</button><button class="mini quit">강사 모드 끄기</button></div>
<div class="joinscr"><div class="jt">휴대전화로 접속하세요</div><img src="join-qr.png" alt="학습자 접속 QR"><div class="ju"></div><div class="jn"><b>0</b>명 접속 중</div><button class="btn line jx">닫기</button></div>
<div class="pinbox"><form><b>강사 모드</b><span style="color:var(--sub);font-size:14px">PIN을 입력하세요</span><input type="password" inputmode="numeric" autocomplete="off" maxlength="12"><div class="err"></div><div class="row"><button type="button" class="btn line cancel">취소</button><button class="btn">확인</button></div></form></div>`;
document.body.appendChild(ui);
const chip = $('.live-chip'), lock = $('.lock'), lockTm = $('.lock .tm'), panel = $('.tpanel'), fab = $('.tfab');

// ---------- 연결 ----------
const sb = window.supabase.createClient(CFG.url, CFG.key, {auth: {persistSession: false}, realtime: {params: {eventsPerSecond: 10}}});
let ch = null, online = false;
function connect(){
  if(ch) sb.removeChannel(ch);
  ch = sb.channel(CFG.room, {config: {broadcast: {self: false}, presence: {key: (teacher ? 't-' : 's-') + Math.random().toString(36).slice(2, 9)}}});
  ch.on('broadcast', {event: 'state'}, ({payload}) => {if(!teacher) applyState(payload)});
  ch.on('broadcast', {event: 'goto'}, ({payload}) => {if(!teacher) gotoCmd(payload)});
  ch.on('broadcast', {event: 'hello'}, () => {if(teacher) sendState()});
  ch.on('broadcast', {event: 'reset'}, () => {
    if(teacher){T.follow = false; T.lock = false; ls.set('follow', '0'); ls.set('lock', '0'); paintPanel(); return}
    S = {...(S || {}), follow: false, lock: false}; lastSeen = Date.now();
    lock.classList.remove('on'); document.body.classList.remove('follow'); setChip('')});
  ch.on('presence', {event: 'sync'}, () => {
    if(!teacher) return;
    const st = ch.presenceState(); let n = 0;
    Object.values(st).forEach(a => a.forEach(m => {if(m.role === 's') n++}));
    $('.tpanel .cnt b').textContent = n; $('.joinscr .jn b').textContent = n});
  ch.subscribe(async status => {
    online = status === 'SUBSCRIBED';
    if(teacher) $('.tpanel .conn').textContent = online ? '● 연결됨' : '연결 중…';
    if(online){await ch.track({role: teacher ? 't' : 's', page: PAGE.id}); if(teacher) sendState(); else ch.send({type: 'broadcast', event: 'hello', payload: {}})}
  });
}

// ---------- 강사 ----------
let T = {follow: ls.get('follow') === '1', lock: ls.get('lock') === '1'};
function curTimer(){
  if(!App || !App.timers) return null;
  const t = App.timers.find(x => x.running) || App.timers.find(x => x.scr === App.cur && x.left !== x.total);
  return t ? {page: PAGE.id, ti: t.ti, left: t.left, running: t.running} : null;
}
function stateNow(){return {page: PAGE.id, idx: App ? App.cur : 0, follow: T.follow, lock: T.lock, timer: curTimer(), at: Date.now()}}
// 강사 탭이 여러 개 열려 있어도 지금 보고 있는 탭만 신호를 보냅니다.
function sendState(force){if(!teacher || !ch || !online) return; if(document.hidden && !force) return; ch.send({type: 'broadcast', event: 'state', payload: stateNow()})}
function paintPanel(){
  $('.folb').classList.toggle('on', T.follow); $('.folb span').textContent = T.follow ? '켜짐' : '꺼짐';
  $('.lockb').classList.toggle('on', T.lock); $('.lockb span').textContent = T.lock ? '잠김' : '꺼짐';
  $('.sumb').style.display = T.follow ? 'none' : 'flex';
}
function startTeacher(){
  teacher = true; ls.set('teacher', '1');
  panel.classList.add('on'); paintPanel();
  $('.folb').onclick = () => {T.follow = !T.follow; ls.set('follow', T.follow ? '1' : '0'); paintPanel(); sendState()};
  $('.lockb').onclick = () => {T.lock = !T.lock; ls.set('lock', T.lock ? '1' : '0'); paintPanel(); sendState()};
  $('.sumb').onclick = () => {if(ch && online){ch.send({type: 'broadcast', event: 'goto', payload: {page: PAGE.id, idx: App ? App.cur : 0}}); toast && toast('학습자 화면을 이 장으로 보냈습니다')}};
  $('.resetb').onclick = () => {T.follow = false; T.lock = false; ls.set('follow', '0'); ls.set('lock', '0'); paintPanel();
    if(ch && online){ch.send({type: 'broadcast', event: 'reset', payload: {}}); sendState(true)}
    window.toast && toast('모든 화면의 따라오기와 잠금을 풀었습니다')};
  $('.hide').onclick = () => {panel.classList.remove('on'); fab.classList.add('on')};
  fab.onclick = () => {fab.classList.remove('on'); panel.classList.add('on')};
  $('.quit').onclick = () => {T.follow = false; T.lock = false; sendState(true); ls.set('teacher', '0'); ls.set('follow', '0'); ls.set('lock', '0'); setTimeout(() => {location.href = location.pathname + location.hash}, 300)};
  // 강사 모드에서는 다른 페이지로 옮겨도 강사 모드가 유지되게 내부 링크에 ?t 를 붙입니다.
  document.querySelectorAll('a[href]').forEach(a => {const h = a.getAttribute('href'); if(/^[\w-]+\.html/.test(h) && !/[?&]t\b/.test(h)) a.setAttribute('href', h.replace(/^([\w-]+\.html)/, '$1?t'))});
  const js = $('.joinscr'); $('.joinscr .ju').textContent = CFG.join;
  $('.joinb').onclick = () => js.classList.add('on'); $('.joinscr .jx').onclick = () => js.classList.remove('on');
  if(App){App.hooks.push(() => sendState()); App.onTimerUser = () => sendState()}
  setInterval(() => sendState(), 6000);
  // 다른 강사 탭에서 바꾼 따라오기·잠금을 이 탭에도 반영합니다.
  window.addEventListener('storage', e => {if(e.key === 'ky-live-follow' || e.key === 'ky-live-lock'){T.follow = ls.get('follow') === '1'; T.lock = ls.get('lock') === '1'; paintPanel()}});
  document.addEventListener('visibilitychange', () => {if(!document.hidden){T.follow = ls.get('follow') === '1'; T.lock = ls.get('lock') === '1'; paintPanel(); sendState()}});
  connect();
}
async function sha(s){const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')}
function askPin(){
  const box = $('.pinbox'), inp = $('.pinbox input'), err = $('.pinbox .err');
  box.classList.add('on'); setTimeout(() => inp.focus(), 50);
  $('.pinbox .cancel').onclick = () => {box.classList.remove('on'); connect()};
  $('.pinbox form').onsubmit = async e => {e.preventDefault();
    if(await sha('ky' + inp.value.trim()) === CFG.pinHash){box.classList.remove('on'); startTeacher()} else {err.textContent = 'PIN이 맞지 않습니다'; inp.value = ''; inp.focus()}};
}

// ---------- 학습자 ----------
let lastSeen = 0, S = null;
function setChip(t){chip.classList.toggle('on', !!t); if(t) $('.live-chip span').textContent = t}
function applyState(s){
  lastSeen = Date.now(); S = s;
  const locked = !!s.lock, follow = !!s.follow && !locked;
  lock.classList.toggle('on', locked);
  document.body.classList.toggle('follow', !!s.follow);
  setChip(locked ? '' : (s.follow ? '강사 화면을 따라가는 중' : ''));
  if(s.follow && s.page !== PAGE.id && !locked){location.href = s.page + '.html#' + (s.idx + 1); return}
  if(follow && App && App.cur !== s.idx) App.go(s.idx);
  // 타이머
  lockTm.classList.remove('on');
  if(s.timer && s.timer.page === PAGE.id && App && App.timers[s.timer.ti]){
    const t = App.timers[s.timer.ti];
    if(s.timer.running){const e = Date.now() + s.timer.left * 1000; if(!t.running || Math.abs(t.end - e) > 2000) t.start(e)}
    else if(t.running || t.left !== s.timer.left) t.pause(s.timer.left);
    if(locked && s.timer.running){lockTm.classList.add('on'); lockTm.textContent = fmtT(s.timer.left)}
  }
}
const fmtT = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
function gotoCmd(p){
  if(S && S.lock) return;
  if(p.page !== PAGE.id){location.href = p.page + '.html#' + (p.idx + 1); return}
  if(App) App.go(p.idx);
}
// 강사 신호가 25초 넘게 없으면 잠금과 따라오기를 풀어 학습자가 갇히지 않게 합니다.
setInterval(() => {if(!teacher && S && Date.now() - lastSeen > 25000 && (S.lock || S.follow)){S = {...S, lock: false, follow: false}; lock.classList.remove('on'); document.body.classList.remove('follow'); setChip('')}}, 5000);
// 잠금 화면의 타이머 숫자 갱신
setInterval(() => {if(!teacher && S && S.lock && S.timer && S.timer.running && App){const t = App.timers[S.timer.ti]; if(t){lockTm.textContent = fmtT(t.left)}}}, 500);
document.addEventListener('visibilitychange', () => {if(document.visibilityState === 'visible' && ch && online && !teacher) ch.send({type: 'broadcast', event: 'hello', payload: {}})});

// ---------- 시작 ----------
if(teacher) startTeacher();
else if(wantTeacher) askPin();
else connect();
})();
