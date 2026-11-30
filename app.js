const navButtons = document.querySelectorAll('[data-page]');
const pages = document.querySelectorAll('.page');
const crumb = document.getElementById('crumb');
const splitNav = document.getElementById('splitNav');

function showPage(pageId) {
  pages.forEach(page => page.classList.toggle('active-page', page.id === pageId));
  document.querySelectorAll('.split-link').forEach(button => {
    button.classList.toggle('active', button.dataset.page === pageId);
    button.setAttribute('aria-current', button.dataset.page === pageId ? 'page' : 'false');
  });
  updateSplitNav();
  const names = {overview:'Обзор',fields:'Мои поля',weather:'Погода',analytics:'Аналитика',assistant:'EGOS AI'};
  if (crumb) crumb.textContent = names[pageId] || 'Обзор';
  window.scrollTo({top:0, behavior:'smooth'});
}
navButtons.forEach(button => button.addEventListener('click', () => {
  if (button.dataset.page) showPage(button.dataset.page);
}));

// Split navigation: the active and hovered links gently open space around themselves.
const splitLinks = [...document.querySelectorAll('.split-link')];
let splitHover = -1;
function updateSplitNav() {
  const active = Math.max(0, splitLinks.findIndex(link => link.classList.contains('active')));
  const focus = splitHover >= 0 ? splitHover : active;
  splitLinks.forEach((link, index) => {
    const distance = Math.abs(index - focus);
    const shift = index < focus ? -1 : 1;
    const amount = distance === 0 ? 0 : Math.max(0, 7 - (distance - 1) * 3);
    link.style.transform = `translateX(${shift * amount}px)`;
  });
}
splitLinks.forEach((link, index) => {
  link.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { splitHover = index; updateSplitNav(); } });
  link.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { splitHover = -1; updateSplitNav(); } });
  link.addEventListener('focus', () => { splitHover = index; updateSplitNav(); });
  link.addEventListener('blur', () => { splitHover = -1; updateSplitNav(); });
});
updateSplitNav();

// Expanded account menu: status, theme, profile actions and press-and-hold sign out.
const accountTrigger = document.getElementById('accountTrigger');
const accountPopover = document.getElementById('accountPopover');
const accountClose = document.getElementById('accountClose');
function closeAccountMenu() {
  if (accountPopover) accountPopover.hidden = true;
  accountTrigger?.setAttribute('aria-expanded', 'false');
}
function openAccountMenu() {
  if (!accountPopover) return;
  accountPopover.hidden = false;
  accountTrigger?.setAttribute('aria-expanded', 'true');
}
accountTrigger?.addEventListener('click', () => accountPopover?.hidden ? openAccountMenu() : closeAccountMenu());
accountClose?.addEventListener('click', closeAccountMenu);
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#accountDock')) closeAccountMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAccountMenu();
});
let accountStatus = localStorage.getItem('egos-account-status') || 'online';
function setAccountStatus(status) {
  accountStatus = status;
  localStorage.setItem('egos-account-status', status);
  document.querySelectorAll('.status-choice').forEach(btn => btn.classList.toggle('active', btn.dataset.status === status));
  const presence = document.querySelector('.account-presence');
  if (presence) presence.dataset.status = status;
  const large = document.querySelector('.account-presence-large');
  if (large) large.dataset.status = status;
}
setAccountStatus(accountStatus);
document.querySelectorAll('.status-choice').forEach(btn => btn.addEventListener('click', () => setAccountStatus(btn.dataset.status)));
function showAccountNotice(message) {
  let toast = document.getElementById('egosToast');
  if (!toast) { toast = document.createElement('div'); toast.id = 'egosToast'; toast.className = 'egos-toast'; document.body.appendChild(toast); }
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(showAccountNotice.timer);
  showAccountNotice.timer = window.setTimeout(() => toast.classList.remove('visible'), 2400);
}
const demoAccounts = {
  personal:{name:'Алекс Морган',email:'alex.morgan@egos.demo',initials:'AM'},
  farm:{name:'Fieldwork Studio',email:'team@fieldwork.demo',initials:'FS'},
  lab:{name:'EGOS Research',email:'lab@egos.demo',initials:'ER'}
};
const switchList = document.getElementById('accountSwitchList');
document.getElementById('switchAccountButton')?.addEventListener('click',()=>{if(switchList)switchList.hidden=!switchList.hidden;});
document.getElementById('switchBack')?.addEventListener('click',()=>{if(switchList)switchList.hidden=true;});
function selectDemoAccount(id, announce=true){
  const account=demoAccounts[id]; if(!account)return;
  localStorage.setItem('egos-demo-account',id);
  document.querySelector('.account-identity strong').textContent=account.name;
  document.querySelector('.account-identity small').textContent=account.email;
  document.querySelector('.account-avatar-large').childNodes[0].textContent=account.initials;
  document.querySelector('.account-trigger .avatar').textContent=account.initials;
  document.querySelectorAll('.switch-account-option').forEach(option=>option.classList.toggle('active',option.dataset.switchId===id));
  if(switchList)switchList.hidden=true;
  if(announce) showAccountNotice(`Переключено на ${account.name} · демо`);
}
document.querySelectorAll('.switch-account-option').forEach(option=>option.addEventListener('click',()=>selectDemoAccount(option.dataset.switchId)));
selectDemoAccount(localStorage.getItem('egos-demo-account') || 'personal', false);
document.querySelectorAll('[data-account-action]').forEach(btn => btn.addEventListener('click', () => {
  const messages = {profile:'Профиль EGOS пока работает в демо-режиме.',settings:'Настройки аккаунта появятся на следующем этапе.',plan:'Сейчас используется демонстрационный тариф EGOS.',add:'Подключение нескольких аккаунтов добавим позже.'};
  showAccountNotice(messages[btn.dataset.accountAction] || 'Раздел пока недоступен.');
}));
const signOutButton = document.getElementById('signOutButton');
let signOutTimer = null, signOutStart = 0, signOutFrame = null;
function stopSignOutHold() {
  if (!signOutTimer) return;
  clearTimeout(signOutTimer); signOutTimer = null;
  if (signOutFrame) cancelAnimationFrame(signOutFrame);
  signOutButton?.classList.remove('holding');
  const progress = signOutButton?.querySelector('.signout-progress');
  if (progress) progress.style.width = '0%';
}
signOutButton?.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  e.preventDefault(); signOutStart = performance.now();
  signOutButton.classList.add('holding');
  const progress = signOutButton.querySelector('.signout-progress');
  const tick = now => {
    const pct = Math.min(100, ((now - signOutStart) / 1200) * 100);
    if (progress) progress.style.width = pct + '%';
    if (pct < 100 && signOutTimer) signOutFrame = requestAnimationFrame(tick);
  };
  signOutTimer = setTimeout(() => {
    signOutTimer = null; if (signOutFrame) cancelAnimationFrame(signOutFrame);
    if (progress) progress.style.width = '100%';
    closeAccountMenu(); showAccountNotice('Выход из демо-аккаунта пока не подключён.');
    setTimeout(() => { if (progress) progress.style.width = '0%'; signOutButton.classList.remove('holding'); }, 500);
  }, 1200);
  signOutFrame = requestAnimationFrame(tick);
});
['pointerup','pointercancel','pointerleave'].forEach(type => signOutButton?.addEventListener(type, stopSignOutHold));
signOutButton?.addEventListener('contextmenu', e => e.preventDefault());

// Theme state is local to this browser; no account or database is involved.
const lamp = document.getElementById('lampSwitch');
const cord = document.getElementById('lampCord');
const bead = document.getElementById('lampBead');
let theme = localStorage.getItem('egos-theme') || 'light';
let pulling = false;
let startY = 0;
let pullY = 0;
function applyTheme(next) {
  theme = next;
  const effective = next === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : next;
  document.body.dataset.theme = effective;
  localStorage.setItem('egos-theme', next);
  lamp.setAttribute('aria-label', effective === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему');
  lamp.title = 'Потяните за шнурок, чтобы сменить тему';
  document.querySelectorAll('.theme-choice').forEach(btn => btn.classList.toggle('active', btn.dataset.accountTheme === next));
}
function toggleTheme() { applyTheme((document.body.dataset.theme || 'light') === 'light' ? 'dark' : 'light'); }
applyTheme(theme);
document.querySelectorAll('.theme-choice').forEach(btn => btn.addEventListener('click', () => applyTheme(btn.dataset.accountTheme)));
window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (theme === 'system') applyTheme('system'); });
function setCordPull(distance) {
  const d = Math.max(0, Math.min(24, distance));
  cord.setAttribute('d', `M32 28 Q${32 + d * .16} ${43 + d * .35} ${32 + d * .12} ${60 + d}`);
  bead.setAttribute('cy', String(64 + d));
}
lamp.addEventListener('pointerdown', e => {
  pulling = true; startY = e.clientY; pullY = 0;
  lamp.setPointerCapture(e.pointerId);
});
lamp.addEventListener('pointermove', e => {
  if (!pulling) return;
  pullY = Math.max(0, e.clientY - startY);
  setCordPull(pullY);
});
function releaseLamp() {
  if (!pulling) return;
  pulling = false;
  if (pullY > 9) toggleTheme();
  setCordPull(0);
}
lamp.addEventListener('pointerup', releaseLamp);
lamp.addEventListener('pointercancel', releaseLamp);
lamp.addEventListener('lostpointercapture', releaseLamp);
lamp.addEventListener('click', e => { if (pullY <= 9) toggleTheme(); });

const search = document.querySelector('.search-box input');
if (search) search.addEventListener('input', () => {
  const query = search.value.toLowerCase();
  document.querySelectorAll('.field-card').forEach(card => {
    card.style.display = card.textContent.toLowerCase().includes(query) ? '' : 'none';
  });
});
// Цифры и прогнозы на страницах — демонстрационные данные.

// Swipeable metric tabs: buttons, touch swipes and keyboard arrows share state.
const statTabs = [...document.querySelectorAll('.stats-tab')];
const statPanels = [...document.querySelectorAll('.stat-panel')];
const statDots = [...document.querySelectorAll('.stats-dot')];
const statsStage = document.getElementById('statsStage');
let activeStat = 0;
function selectStat(index) {
  activeStat = Math.max(0, Math.min(statTabs.length - 1, index));
  statTabs.forEach((tab, i) => {
    const active = i === activeStat;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  statPanels.forEach((panel, i) => panel.classList.toggle('active', i === activeStat));
  statDots.forEach((dot, i) => dot.classList.toggle('active', i === activeStat));
  statTabs[activeStat]?.scrollIntoView({block:'nearest', inline:'nearest', behavior:'smooth'});
}
statTabs.forEach((tab, i) => tab.addEventListener('click', () => selectStat(i)));
statTabs.forEach((tab, i) => tab.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const next = (i + (e.key === 'ArrowRight' ? 1 : -1) + statTabs.length) % statTabs.length;
    selectStat(next); statTabs[next].focus();
  }
}));
if (statsStage) {
  let startX = 0, startY = 0;
  statsStage.addEventListener('pointerdown', e => { startX = e.clientX; startY = e.clientY; });
  statsStage.addEventListener('pointerup', e => {
    const dx = e.clientX - startX, dy = e.clientY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.2) selectStat(activeStat + (dx < 0 ? 1 : -1));
  });
}

// Field photo rail: snap scrolling, arrow controls and mouse dragging.
const fieldRail = document.getElementById('fieldRail');
const fieldCount = document.getElementById('fieldRailCount');
const fieldCards = fieldRail ? [...fieldRail.querySelectorAll('.rail-field')] : [];
function railActiveIndex() {
  if (!fieldRail || !fieldCards.length) return 0;
  const center = fieldRail.scrollLeft + fieldRail.clientWidth / 2;
  let best = 0, distance = Infinity;
  fieldCards.forEach((card, i) => {
    const cardCenter = card.offsetLeft + card.offsetWidth / 2;
    if (Math.abs(cardCenter - center) < distance) { distance = Math.abs(cardCenter - center); best = i; }
  });
  return best;
}
function updateRailCount() {
  if (fieldCount) fieldCount.textContent = `${String(railActiveIndex()+1).padStart(2,'0')} / ${String(fieldCards.length).padStart(2,'0')}`;
}
function moveRail(delta) {
  const index = Math.max(0, Math.min(fieldCards.length - 1, railActiveIndex() + delta));
  fieldCards[index]?.scrollIntoView({behavior:'smooth', block:'nearest', inline:'center'});
}
document.getElementById('fieldPrev')?.addEventListener('click', () => moveRail(-1));
document.getElementById('fieldNext')?.addEventListener('click', () => moveRail(1));
fieldRail?.addEventListener('scroll', updateRailCount, {passive:true});
window.addEventListener('resize', updateRailCount);
if (fieldRail) {
  let dragging = false, dragStart = 0, scrollStart = 0, moved = false;
  fieldRail.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button,a,input')) return;
    dragging = true; moved = false; dragStart = e.clientX; scrollStart = fieldRail.scrollLeft;
    fieldRail.setPointerCapture(e.pointerId);
  });
  fieldRail.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - dragStart;
    if (Math.abs(dx) > 4) moved = true;
    if (moved) fieldRail.scrollLeft = scrollStart - dx;
  });
  const stopDrag = () => { dragging = false; };
  fieldRail.addEventListener('pointerup', stopDrag);
  fieldRail.addEventListener('pointercancel', stopDrag);
  fieldRail.addEventListener('lostpointercapture', stopDrag);
  fieldRail.addEventListener('click', e => {
    if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; }
  }, true);
}
updateRailCount();


// Interactive SVG area chart: local demo series, period selector and hover tooltips.
const yieldSvg = document.getElementById('yieldChart');
const yieldTooltip = document.getElementById('yieldTooltip');
const yieldLabels = document.getElementById('yieldLabels');
const chartSets = {
  '30': {labels:['1 ИЮН','6 ИЮН','11 ИЮН','16 ИЮН','21 ИЮН','26 ИЮН'],actual:[3.0,3.5,3.4,4.0,4.3,4.5],forecast:[3.0,3.5,3.4,4.0,4.3,4.8]},
  '90': {labels:['АПР','МАЙ','ИЮН','ИЮЛ','АВГ','СЕН'],actual:[2.4,2.9,3.5,4.0,4.3,4.5],forecast:[2.4,2.9,3.5,4.0,4.3,4.8]},
  season: {labels:['АПР','МАЙ','ИЮН','ИЮЛ','АВГ','СЕН'],actual:[2.1,2.8,3.3,3.8,4.2,4.4],forecast:[2.1,2.8,3.3,4.1,4.6,4.8]}
};
function renderYieldChart(period='season') {
  if (!yieldSvg) return;
  const data = chartSets[period] || chartSets.season;
  const W=760,H=250, top=10,bottom=238, max=6;
  const coords = values => values.map((v,i)=>({x:i*(W/(values.length-1)),y:top+(max-v)/max*(bottom-top),v}));
  const actual=coords(data.actual), forecast=coords(data.forecast);
  const line = pts => pts.map((p,i)=>`${i?'L':'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const area = `${line(actual)} L ${W} ${bottom} L 0 ${bottom} Z`;
  const forecastPath = `${line(actual.slice(0,3))} ${forecast.slice(3).map(p=>`L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}`;
  const markers = actual.map((p,i)=>`<circle class="chart-point actual-point" tabindex="0" role="button" aria-label="${data.labels[i]}: ${p.v.toFixed(1)} тонн на гектар" data-index="${i}" cx="${p.x}" cy="${p.y}" r="5" fill="#6f934f" stroke="#fff" stroke-width="2"/>`).join('');
  yieldSvg.innerHTML = `<defs><linearGradient id="yieldAreaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8eaf70" stop-opacity=".34"/><stop offset="100%" stop-color="#8eaf70" stop-opacity=".015"/></linearGradient></defs><path d="${area}" fill="url(#yieldAreaFill)"/><path d="${line(actual)}" fill="none" stroke="#739653" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="${forecastPath}" fill="none" stroke="#b4c99e" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${markers}<circle cx="${forecast[5].x}" cy="${forecast[5].y}" r="5" fill="#b4c99e" stroke="#fff" stroke-width="2"/>`;
  if (yieldLabels) yieldLabels.innerHTML = data.labels.map(label=>`<span>${label}</span>`).join('');
  yieldSvg.querySelectorAll('.chart-point').forEach(point=>{
    const show=()=>{const i=Number(point.dataset.index);const forecastValue=data.forecast[i];yieldTooltip.innerHTML=`<b>${data.labels[i]}</b><span>Факт: ${data.actual[i].toFixed(1)} т/га<br>Прогноз: ${forecastValue.toFixed(1)} т/га</span>`;yieldTooltip.hidden=false;const x=Number(point.getAttribute('cx'))/W*100;yieldTooltip.style.left=`clamp(0px, ${x}%, calc(100% - 118px))`;};
    point.addEventListener('pointerenter',show);point.addEventListener('focus',show);point.addEventListener('click',show);point.addEventListener('pointerleave',()=>{if(document.activeElement!==point)yieldTooltip.hidden=true;});point.addEventListener('blur',()=>yieldTooltip.hidden=true);
  });
}
renderYieldChart();
document.querySelectorAll('.period-btn').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.period-btn').forEach(item=>item.classList.toggle('active',item===btn));renderYieldChart(btn.dataset.period);}));
document.getElementById('exportAnalytics')?.addEventListener('click',()=>{
  const rows=[['Показатель','Значение'],['Прогноз урожая','1194 т'],['Средняя урожайность','4,8 т/га'],['Здоровье посевов','86/100'],['Площадь','248,6 га'],['Примечание','Демонстрационные данные EGOS']];
  const csv='\ufeff'+rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(';')).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='egos-analytics-demo.csv';a.click();URL.revokeObjectURL(url);showAccountNotice('Отчёт EGOS подготовлен.');
});
