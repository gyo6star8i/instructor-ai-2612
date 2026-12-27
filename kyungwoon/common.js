/* ===== 강사 설정: 주소가 바뀌면 따옴표 안만 고치세요. 비워 두면 버튼이 꺼진 상태로 보입니다. ===== */
const LINKS = {
  padlet: 'https://joo.is/ai-261229',   // 메인 패들렛 (활동별 패들렛은 이 안에서 클릭)
  quiz:   ''                            // 2일차 6차시 퀴즈 접속 주소
};

const PAGE = window.PAGE || {id: 'page'};
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {get(k){try{return localStorage.getItem(PAGE.id + '-' + k)}catch(e){return null}}, set(k, v){try{localStorage.setItem(PAGE.id + '-' + k, v)}catch(e){}}};
function toast(m){const t = $('.toast'); if(!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 1600)}
async function copy(text, btn){
  try{await navigator.clipboard.writeText(text)}catch(e){const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); try{document.execCommand('copy')}catch(_){} ta.remove()}
  toast('복사했습니다. AI 채팅창에 붙여 넣으세요');
  if(btn && btn.classList.contains('copy')){btn.classList.add('ok'); btn.textContent = '복사됨 ✓'; setTimeout(() => {btn.classList.remove('ok'); btn.textContent = '복사'}, 1500)}
}
// 링크 채우기
$$('[data-link]').forEach(a => {const u = LINKS[a.dataset.link]; if(u){a.href = u; a.target = '_blank'; a.rel = 'noopener'} else {a.classList.add('off'); a.removeAttribute('href'); if(a.classList.contains('btn')) a.textContent = '주소는 강사 화면을 확인하세요'}});
// 요청문: 입력 칸 내용으로 채우고 【 】 강조
const shared = {get(k){try{return localStorage.getItem('ky-f-' + k) || ''}catch(e){return ''}}, set(k, v){try{localStorage.setItem('ky-f-' + k, v)}catch(e){}}};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const build = t => t.replace(/\{(\w+)\|([^}]*)\}/g, (m, k, ph) => {const v = shared.get(k).trim(); return v || '【' + ph + '】'});
function renderPrompts(){$$('.prompt').forEach(p => {const pre = $('pre', p); if(p.dataset.tpl === undefined && p.dataset.raw === undefined) p.dataset.raw = pre.textContent;
  const raw = p.dataset.tpl !== undefined ? build(p.dataset.tpl) : p.dataset.raw; p._text = raw; pre.innerHTML = esc(raw).replace(/【[^】]*】/g, m => '<mark>' + m + '</mark>')})}
$$('.prompt .copy').forEach(b => b.onclick = () => copy(b.closest('.prompt')._text, b));
function loadFields(){$$('[data-f]').forEach(el => {el.value = shared.get(el.dataset.f)}); $$('[data-multi]').forEach(c => {c.checked = shared.get(c.dataset.multi).split(', ').includes(c.value)})}
$$('[data-f]').forEach(el => el.addEventListener('input', () => {shared.set(el.dataset.f, el.value); $$('[data-f="' + el.dataset.f + '"]').forEach(o => {if(o !== el) o.value = el.value}); renderPrompts()}));
$$('[data-multi]').forEach(c => c.addEventListener('change', () => {const k = c.dataset.multi; shared.set(k, $$('[data-multi="' + k + '"]').filter(x => x.checked).map(x => x.value).join(', ')); renderPrompts()}));
$$('.tabs button').forEach(b => b.onclick = () => {const d = JSON.parse(b.dataset.fill); Object.entries(d).forEach(([k, v]) => shared.set(k, v)); loadFields(); renderPrompts(); toast('예시를 칸에 채웠습니다. 내 것으로 고쳐 쓰세요')});
loadFields(); renderPrompts();
$$('.chips button').forEach(b => b.onclick = () => copy(b.textContent.trim()));
// 체크 저장
$$('.checks input').forEach((c, i) => {const k = 'c' + i; c.checked = store.get(k) === '1'; c.onchange = () => store.set(k, c.checked ? '1' : '0')});

// ===== 화면 이동 =====
const screens = $$('.screen'), nav = $('nav'); let cur = 0, g = '';
screens.forEach((s, i) => {if(s.dataset.group !== g){g = s.dataset.group; const d = document.createElement('div'); d.className = 'grp'; d.textContent = g; nav.appendChild(d)}
  const b = document.createElement('button'); b.innerHTML = '<span class="n">' + (i + 1) + '</span><span>' + s.dataset.title + '</span>'; b.onclick = () => App.request(i); nav.appendChild(b)});
const btns = $$('nav button');
const App = {
  get cur(){return cur}, count: screens.length, hooks: [],
  // 학습자가 직접 누를 때: 따라오기 중이면 막습니다.
  request(i){if(document.body.classList.contains('follow')){toast('지금은 강사 화면을 따라가는 중입니다'); return} go(i)},
  go(i){go(i)}
};
function go(i, push = true){cur = Math.max(0, Math.min(screens.length - 1, i)); screens.forEach((s, k) => s.classList.toggle('on', k === cur)); btns.forEach((b, k) => {b.classList.toggle('on', k === cur); b.classList.toggle('done', k < cur)});
  $('.prev').disabled = cur === 0; $('.next').disabled = cur === screens.length - 1; $('.pos').textContent = (cur + 1) + ' / ' + screens.length + ' · ' + screens[cur].dataset.group;
  $('.prev').textContent = '← ' + (cur ? screens[cur - 1].dataset.title : '처음'); $('.next').textContent = (cur < screens.length - 1 ? screens[cur + 1].dataset.title : '끝') + ' →';
  $('.bar i').style.width = ((cur + 1) / screens.length * 100) + '%'; nav.classList.remove('open'); if(push) history.replaceState(null, '', location.search + '#' + (cur + 1)); store.set('pos', cur); window.scrollTo(0, 0);
  App.hooks.forEach(f => f(cur))}
$('.prev').onclick = () => App.request(cur - 1); $('.next').onclick = () => App.request(cur + 1);
$('.menu').onclick = () => nav.classList.toggle('open');
document.addEventListener('keydown', e => {if(/INPUT|TEXTAREA/.test(e.target.tagName)) return; if(e.key === 'ArrowRight' || e.key === 'PageDown') App.request(cur + 1); if(e.key === 'ArrowLeft' || e.key === 'PageUp') App.request(cur - 1)});
const h = parseInt(location.hash.slice(1)); go(h ? h - 1 : parseInt(store.get('pos') || '0') || 0, false);
window.addEventListener('hashchange', () => {const n = parseInt(location.hash.slice(1)); if(n && n - 1 !== cur) App.request(n - 1)});

// ===== 타이머 (강사가 시작하면 학습자 화면도 같이 움직입니다) =====
const fmt = s => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
App.timers = $$('.timer').map((t, ti) => {
  const total = +t.dataset.min * 60, c = $('.clock', t), sb = $('.st', t); let left = total, end = 0, id = null;
  const scr = screens.indexOf(t.closest('.screen'));
  const show = () => {c.textContent = fmt(left); c.classList.toggle('end', left === 0)};
  const tick = () => {left = Math.max(0, Math.round((end - Date.now()) / 1000)); show(); App.onTimerTick && App.onTimerTick(T); if(left <= 0){clearInterval(id); id = null; sb.textContent = '다시'; toast('실습 시간이 끝났습니다')}};
  const T = {ti, scr, total,
    get left(){return left}, get running(){return !!id}, get end(){return end},
    start(e){clearInterval(id); end = e || Date.now() + (left > 0 ? left : total) * 1000; sb.textContent = '멈춤'; id = setInterval(tick, 500); tick()},
    pause(l){clearInterval(id); id = null; if(l !== undefined) left = l; sb.textContent = '이어서'; show()},
    reset(){clearInterval(id); id = null; left = total; sb.textContent = '시작'; show()}};
  sb.onclick = () => {if(id) T.pause(); else T.start(); App.onTimerUser && App.onTimerUser(T)};
  $('.rs', t).onclick = () => {T.reset(); App.onTimerUser && App.onTimerUser(T)};
  show(); return T});

// ===== 주소 만들기 =====
const ub = $('.urlbox'); if(ub){const a = $('#gid'), b = $('#grepo'), o = $('.out', ub), op = $('.open', ub); a.value = store.get('gid') || ''; b.value = store.get('grepo') || '';
  const clean = v => v.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
  const up = () => {const i = clean(a.value), r = clean(b.value); store.set('gid', a.value); store.set('grepo', b.value); const ok = i && r; o.textContent = ok ? 'https://' + i + '.github.io/' + r + '/' : '아이디와 저장소 이름을 입력하면 주소가 만들어집니다'; op.classList.toggle('off', !ok); if(ok) op.href = o.textContent; $('.cp', ub).disabled = !ok};
  a.oninput = b.oninput = up; $('.cp', ub).onclick = () => copy(o.textContent); up()}
window.App = App;
