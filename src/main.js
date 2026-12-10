import './style.css';
import * as pdfjsLib from 'pdfjs-dist';
import { isCardDue, getDueCards, scheduleCardReview } from './scheduler.js';
import { createSuralCloudClient } from './cloud.js';
import { encryptStudySnapshot, decryptStudySnapshot } from './backup-crypto.js';
import { registerDailyReminderOpenHandler } from './reminders.js';
pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url).toString();

const KEY = 'sural.v1';
const root = document.querySelector('#app');
const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const apiUrl = path => `${API_BASE}${path}`;
const cloud = createSuralCloudClient();
let cloudSession = null;
let cloudAuthMode = 'signin';
const now = new Date();
const dateLabel = new Intl.DateTimeFormat('mn-MN', { weekday: 'long', month: 'long', day: 'numeric' }).format(now);

const iconPaths = {
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22.5z"/><path d="M4 5.5v17M8 7h8M8 11h8"/>',
  home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  cards: '<rect x="3" y="5" width="14" height="16" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12M7 10h6M7 14h6"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6M12 2v3M19 6l1.5-1.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h2M14 14h2M8 17h2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  chevron: '<path d="m9 18 6-6-6-6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  flame: '<path d="M12 22c4.5 0 7-3 7-7 0-3-1.5-5-4-7-.2 2-1 3-2 4-1-4-3-7-5-9 0 4-3 7-3 12 0 4.2 2.8 7 7 7Z"/>',
  spark: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 16 .9 2.1L22 19l-2.1.9L19 22l-.9-2.1L16 19l2.1-.9L19 16Z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  trend: '<path d="m3 17 6-6 4 4 8-9M15 6h6v6"/>',
  brain: '<path d="M12 18V5a3 3 0 0 0-5.8-1A3.5 3.5 0 0 0 4 10a3.5 3.5 0 0 0 2 6 3 3 0 0 0 6 2ZM12 18V5a3 3 0 0 1 5.8-1A3.5 3.5 0 0 1 20 10a3.5 3.5 0 0 1-2 6 3 3 0 0 1-6 2Z"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  pause: '<path d="M8 5h3v14H8zM15 5h3v14h-3z"/>',
  reset: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  chart: '<path d="M4 19V5M4 19h17M8 16v-5M13 16V7M18 16V3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.6-1.4-2.4L5.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.6a8 8 0 0 1 1.7-1L9 7.3h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.6 1.4 2.4-1.4 1.1a8 8 0 0 1 0 2Z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v5M14 11v5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  lightbulb: '<path d="M9 18h6M10 22h4M8.5 14.5A6 6 0 1 1 15.5 14.5c-.8.7-1.2 1.4-1.3 2.5h-4.4c-.1-1.1-.5-1.8-1.3-2.5Z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/>',
  graduation: '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c4 3 8 3 12 0v-5M22 9v6"/>',
  coffee: '<path d="M4 8h13v8a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM17 10h2a2 2 0 1 1 0 4h-2M8 3v2M13 3v2"/>',
  leaf: '<path d="M20 4c-8 0-14 3-14 10a6 6 0 0 0 6 6c7 0 10-8 8-16Z"/><path d="M4 21c2-5 6-8 12-11"/>',
};
function I(name, cls = '') { return `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name] || iconPaths.spark}</svg>`; }
function esc(v = '') { return String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function id() { return (crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`); }

const starterMaterials = [
  { id:'m1', title:'Үндэсний аюулгүй байдал', subject:'Нийгмийн ухаан', color:'purple', text:'Үндэсний аюулгүй байдал гэдэг нь улсын тусгаар тогтнол, бүрэн эрхт байдал, нутаг дэвсгэрийн бүрэн бүтэн байдал, үндэсний язгуур ашиг сонирхлыг гадаад, дотоод аюул заналаас хамгаалах нөхцөл юм.\n\nАюулгүй байдлын үндсэн бүрэлдэхүүнд улс төрийн, эдийн засгийн, нийгмийн, мэдээллийн, экологийн болон цэргийн аюулгүй байдал багтана.\n\nМэдээллийн аюулгүй байдал нь мэдээллийн нууцлал, бүрэн бүтэн байдал, хүртээмжтэй байдлыг хангах үйл ажиллагаа юм. Кибер аюулгүй байдал нь мэдээллийн систем, сүлжээ, өгөгдлийг кибер халдлагаас хамгаалахад чиглэнэ.', cards:[], quiz:[], createdAt:Date.now()-86400000*2 },
  { id:'m2', title:'Reported Speech — Grammar', subject:'Англи хэл', color:'yellow', text:'Reported speech is used to tell someone what another person said. When the reporting verb is in the past, we often move the tense one step back. Present simple changes to past simple. Present continuous changes to past continuous. Will changes to would. Can changes to could.\n\nTime expressions also change: today becomes that day, tomorrow becomes the next day, and yesterday becomes the day before. Pronouns and possessive adjectives change depending on who is speaking.', cards:[], quiz:[], createdAt:Date.now()-86400000*4 },
  { id:'m3', title:'Кибер аюулгүй байдлын үндэс', subject:'Мэдээллийн технологи', color:'green', text:'Кибер аюулгүй байдал нь компьютер, сервер, хөдөлгөөнт төхөөрөмж, сүлжээ, өгөгдлийг хорлонтой халдлагаас хамгаалах үйл ажиллагаа юм.\n\nCIA triad буюу нууцлал, бүрэн бүтэн байдал, хүртээмжтэй байдал нь мэдээллийн аюулгүй байдлын үндсэн зарчим юм. Нууцлал нь зөвшөөрөлгүй этгээд мэдээлэлд хандахаас сэргийлнэ. Бүрэн бүтэн байдал нь мэдээллийг зөвшөөрөлгүй өөрчлөхөөс хамгаална. Хүртээмжтэй байдал нь эрх бүхий хэрэглэгч мэдээлэл, үйлчилгээнд шаардлагатай үедээ хандах боломжийг хангана.', cards:[], quiz:[], createdAt:Date.now()-86400000*6 },
];
const starterCards = [
  {id:'c1', materialId:'m1', question:'Үндэсний аюулгүй байдал гэж юу вэ?', answer:'Улсын тусгаар тогтнол, бүрэн эрхт байдал, нутаг дэвсгэрийн бүрэн бүтэн байдал болон үндэсний язгуур ашиг сонирхлыг аюул заналаас хамгаалах нөхцөл.', known:false},
  {id:'c2', materialId:'m1', question:'Мэдээллийн аюулгүй байдлын үндсэн 3 зарчим юу вэ?', answer:'Нууцлал, бүрэн бүтэн байдал, хүртээмжтэй байдал.', known:false},
  {id:'c3', materialId:'m2', question:'Present Simple reported speech-д хэрхэн өөрчлөгдөх вэ?', answer:'Ихэнх тохиолдолд Past Simple болж шилжинэ. Жишээ: “I like it” → She said that she liked it.', known:false},
  {id:'c4', materialId:'m3', question:'CIA triad-ийн гурван бүрэлдэхүүн юу вэ?', answer:'Confidentiality (нууцлал), Integrity (бүрэн бүтэн байдал), Availability (хүртээмжтэй байдал).', known:false},
];
const seed = {
  materials: starterMaterials,
  cards: starterCards,
  tasks: [
    {id:'t1', title:'Үндэсний аюулгүй байдлын 10 карт давтах', when:'Өнөөдөр · 20 мин', done:false, tag:'Давтлага'},
    {id:'t2', title:'Reported Speech дасгал ажиллах', when:'Өнөөдөр · 25 мин', done:false, tag:'Англи хэл'},
    {id:'t3', title:'Кибер аюулгүй байдлын тэмдэглэлээ цэгцлэх', when:'Маргааш · 30 мин', done:false, tag:'Материал'},
  ],
  studyMinutes: 0,
  studySessions: 0,
  focusSessions: 0,
  streak: 0,
  goalMinutes: 60,
  quizAttempts: [],
  activityDates: [],
  settings: { notifications:false, reminderTime:'19:00' }
};
let state = loadState();
let page = 'home';
let selectedMaterialId = null;
let activeCardIds = [];
let selectedDeckId = 'all';
let cardIndex = 0;
let flipped = false;
let quiz = null;
let quizIndex = 0;
let quizAnswers = [];
let focusMode = 'focus';
let focusSeconds = 25 * 60;
let focusInterval = null;
let focusRunning = false;
let focusDeadline = null;
let modal = null;
let libraryFilter = 'Бүгд';
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved?.materials && saved?.cards) {
      const merged = {...structuredClone(seed), ...saved};
      merged.tasks = Array.isArray(merged.tasks) ? merged.tasks : [];
      merged.quizAttempts = Array.isArray(merged.quizAttempts) ? merged.quizAttempts : [];
      merged.focusSessions = Number.isFinite(Number(merged.focusSessions)) ? Number(merged.focusSessions) : (Number(merged.studySessions) || 0);
      merged.activityDates = Array.isArray(merged.activityDates) ? merged.activityDates : [];
      merged.settings = {...seed.settings, ...(merged.settings || {})};
      merged.cards = merged.cards.map(c => ({intervalDays:0,repetitions:0,lapses:0,dueAt:null,reviewCount:0,...c}));
      return merged;
    }
  } catch {}
  return structuredClone(seed);
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
  catch (error) { console.error('Sural local save failed:', error); toast('Төхөөрөмжийн хадгалах зай дүүрсэн байж магадгүй. Нөөц хуулбар татаж аваарай.'); return false; }
}
function localDateKey(date = new Date()) { const y=date.getFullYear(),m=String(date.getMonth()+1).padStart(2,'0'),d=String(date.getDate()).padStart(2,'0'); return `${y}-${m}-${d}`; }
function recordActivity() {
  const today = localDateKey();
  const dates = new Set(state.activityDates || []);
  if (dates.has(today)) return;
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate()-1);
  state.streak = dates.has(localDateKey(yesterday)) ? (state.streak || 0) + 1 : 1;
  dates.add(today);
  state.activityDates = [...dates].sort().slice(-90);
}
function cardIsDue(card, timestamp = Date.now()) { return isCardDue(card, timestamp); }
function dueCards(cards = state.cards) { return getDueCards(cards); }
function dueLabel(timestamp) {
  if (!timestamp) return 'Давтахад бэлэн';
  const diff = Math.max(0, timestamp - Date.now());
  if (diff < 60*60*1000) return `${Math.max(1,Math.ceil(diff/60000))} минутын дараа`;
  if (diff < 24*60*60*1000) return `${Math.ceil(diff/3600000)} цагийн дараа`;
  return new Intl.DateTimeFormat('mn-MN',{month:'short',day:'numeric'}).format(new Date(timestamp));
}
function formatMins(m) { const h = Math.floor(m / 60), r = m % 60; return h ? `${h}ц ${r}м` : `${r}м`; }
function subjectColor(subject='') { return /англи|english/i.test(subject) ? 'yellow' : /мэдээл|кибер|технологи/i.test(subject) ? 'green' : /эрх|хууль/i.test(subject) ? 'blue' : 'purple'; }
function subjectIcon(subject='') { return /англи|english/i.test(subject) ? 'graduation' : /мэдээл|кибер|технологи/i.test(subject) ? 'brain' : /эрх|хууль/i.test(subject) ? 'file' : 'book'; }
function countCards(material) { return state.cards.filter(c => c.materialId === material.id).length; }
function getMaterial(idValue) { return state.materials.find(m => m.id === idValue); }
function toast(message) { clearTimeout(toastTimer); document.querySelector('.toast')?.remove(); const el=document.createElement('div'); el.className='toast'; el.textContent=message; document.body.append(el); toastTimer=setTimeout(()=>el.remove(),2600); }
function setPage(next) { page=next; modal=null; render(); window.scrollTo({top:0,behavior:'smooth'}); }
function navItem(key,label,icon){return `<button class="nav-item ${page===key?'active':''}" data-page="${key}">${I(icon)}<span>${label}</span></button>`;}
function mobileNavItem(key,label,icon){return `<button class="${page===key?'active':''}" data-page="${key}">${I(icon)}<span>${label}</span></button>`;}
function headerTitle(){ return ({home:'Тойм',library:'Материал',cards:'Карт давтах',focus:'Төвлөрөл',plan:'Төлөвлөгөө',quiz:'Өөрийгөө сорих',settings:'Тохиргоо'})[page] || 'Тойм'; }

function renderShell(content) {
  return `<div class="app-shell">
    <aside class="sidebar">
      <div class="brand"><div class="brand-mark"><svg viewBox="0 0 30 30" fill="none"><path d="M4 7.5A3.5 3.5 0 0 1 7.5 4H26v22H7.5A3.5 3.5 0 0 0 4 29.5z" fill="#d9f66f" transform="translate(0 -2)"/><path d="M15 8v14M7.5 11h5M7.5 15h5M18 11h5M18 15h5" stroke="#202326" stroke-width="1.8" stroke-linecap="round"/></svg></div><div><div class="brand-name">sural<span style="color:#9ebc4c">.</span></div><div class="brand-sub">study with purpose</div></div></div>
      <div class="nav-label">WORKSPACE</div><nav class="nav-list">${navItem('home','Тойм','home')}${navItem('library','Материал','book')}${navItem('cards','Карт давтах','cards')}${navItem('focus','Төвлөрөл','timer')}${navItem('plan','Төлөвлөгөө','calendar')}</nav>
      <div class="sidebar-bottom"><div class="sidebar-tip"><div class="tip-icon">${I('spark')}</div><b>Бага багаар. Тогтмол.</b><p>Өдөр бүр 20 минут давтах нь нэг өдөр 3 цаг шахахаас үр дүнтэй.</p></div><div class="profile-mini"><div class="avatar">SU</div><div><strong>Миний орон зай</strong><small>Local study profile</small></div><button class="icon-btn" style="margin-left:auto;width:31px;height:31px" data-page="settings">${I('settings')}</button></div></div>
    </aside>
    <main class="main-area"><header class="topbar"><div class="crumb"><span>Workspace</span> / <strong>${headerTitle()}</strong></div><div class="mobile-brand"><div class="brand-mark"><svg viewBox="0 0 30 30" fill="none"><path d="M4 5.5A3.5 3.5 0 0 1 7.5 2H26v22H7.5A3.5 3.5 0 0 0 4 27.5z" fill="#d9f66f"/><path d="M15 6v14M7.5 9h5M7.5 13h5M18 9h5M18 13h5" stroke="#202326" stroke-width="1.8" stroke-linecap="round"/></svg></div><b>sural.</b></div><div class="top-actions"><button class="icon-btn" data-page="settings" aria-label="Тохиргоо">${I('settings')}</button><button class="avatar" data-page="settings" style="border:0">SU</button></div></header><section class="page">${content}<div class="footer-note">SURAl · Өөрийн хурдаар, өөрийн аргаар суралц.<br/>Таны материал энэ төхөөрөмжид хадгалагдана.</div></section></main>
    <nav class="mobile-nav">${mobileNavItem('home','Нүүр','home')}${mobileNavItem('library','Материал','book')}${mobileNavItem('cards','Карт','cards')}${mobileNavItem('focus','Focus','timer')}${mobileNavItem('plan','Төлөв','calendar')}</nav>
  </div>${modal ? renderModal() : ''}`;
}

function materialRow(m) {
  const cc=countCards(m); return `<div class="material-row"><div class="subject-icon ${m.color||subjectColor(m.subject)}">${I(subjectIcon(m.subject))}</div><div class="material-info"><strong>${esc(m.title)}</strong><small>${esc(m.subject)} · ${m.text?.trim().split(/\s+/).filter(Boolean).length||0} үг</small></div><span class="material-count">${cc} карт</span><button class="card-open" data-action="open-material" data-id="${m.id}">Нээх ${I('chevron')}</button></div>`;
}
function statCard(title,value,sub,icon){return `<div class="stat-card"><div class="stat-top"><span>${title}</span><span class="stat-icon">${I(icon)}</span></div><div class="stat-value">${value} <small>${sub}</small></div></div>`;}
function homePage() {
  const done=state.tasks.filter(t=>t.done).length, total=state.tasks.length, progress=total?Math.round(done/total*100):0;
  const recent=[...state.materials].sort((a,b)=>b.createdAt-a.createdAt).slice(0,4);
  const dueCount=dueCards().length;
  return `<div class="page-heading"><div><div class="eyebrow">${dateLabel}</div><h1>Өнөөдөр юуг <span style="color:#8ca83f">сурах</span> вэ?</h1><p>Тогтмол ахиц — жижиг алхмаас эхэлдэг.</p></div><button class="btn btn-lime" data-action="add-material">${I('plus')} Материал нэмэх</button></div>
    <section class="hero"><div class="hero-content"><div class="hero-tag">${I('spark')} Өнөөдрийн зорилго</div><h2>Өөрийн ирээдүйд<br/>өнөөдөр хөрөнгө оруул.</h2><p>Материалаа оруул. Sural гол ойлголтуудыг карт, сорил болгож, давтах төлөвлөгөөг чинь цэгцэлнэ.</p><button class="btn btn-lime" data-action="generate-all">${I('spark')} AI-аар давтлага үүсгэх</button><div class="hero-meta"><span>${I('clock')} 25 минутын төвлөрөл</span><span>${I('target')} Өдөр тутмын ахиц</span></div></div><div class="hero-art"><div class="hero-book">${I('book')}</div></div></section>
    <div class="stats-grid">${statCard('Нийт суралцсан',formatMins(state.studyMinutes),'нийт','clock')}${statCard('Дараалсан өдөр',state.streak,'өдөр','flame')}${statCard('Давтах карт',dueCount,'бэлэн','cards')}${statCard('Сорилын оролдлого',state.quizAttempts.length,'удаа','chart')}</div>
    <div class="content-grid"><section class="section-card"><div class="section-head"><h3>Сүүлд нэмсэн материал</h3><button class="text-link" data-page="library">Бүгдийг харах ${I('arrow')}</button></div><div class="material-list">${recent.length?recent.map(materialRow).join(''):`<div class="empty-state"><strong>Одоогоор материал алга</strong>Эхний лекц эсвэл тэмдэглэлээ нэмээрэй.</div>`}</div></section>
    <section class="section-card"><div class="section-head"><h3>Өнөөдрийн төлөвлөгөө</h3><button class="text-link" data-page="plan">Дэлгэрэнгүй</button></div><div class="goal-card"><div class="goal-line"><span>Өдрийн зорилт</span><small>${done}/${total} ажил</small></div><div class="progress-track"><div class="progress-fill" style="width:${progress}%"></div></div><div class="goal-caption"><span>${progress}% биелсэн</span><span>${Math.max(0,total-done)} үлдсэн</span></div></div>
    <div class="quick-actions"><button class="quick-action" data-action="add-material"><span class="qa-icon">${I('upload')}</span><span><b>Материал нэмэх</b><small>PDF, текст</small></span></button><button class="quick-action" data-page="cards"><span class="qa-icon">${I('cards')}</span><span><b>Карт давтах</b><small>Санах ой</small></span></button><button class="quick-action" data-page="quiz"><span class="qa-icon">${I('target')}</span><span><b>Сорил өгөх</b><small>Өөрийгөө шалгах</small></span></button><button class="quick-action" data-page="focus"><span class="qa-icon">${I('timer')}</span><span><b>Focus эхлүүлэх</b><small>25 минут</small></span></button></div>
    <div class="recommend"><div class="recommend-mark">${I('lightbulb')}</div><div class="recommend-text"><b>Суралцах жижиг зөвлөгөө</b><small>Картаа харахаасаа өмнө хариуг өөрөө санахыг хичээ.</small></div></div></section></div>`;
}
function libraryPage() {
  const subjects=['Бүгд',...new Set(state.materials.map(m=>m.subject||'Ерөнхий'))];
  const list=state.materials.filter(m=>libraryFilter==='Бүгд'||m.subject===libraryFilter);
  return `<div class="page-heading"><div><div class="eyebrow">Таны мэдлэгийн сан</div><h1>Материалын сан</h1><p>Лекц, тэмдэглэл, PDF файлаа нэг дор цэгцэл.</p></div><button class="btn btn-lime" data-action="add-material">${I('plus')} Нэмэх</button></div>
    <div class="feature-banner"><div><b>${I('spark')} Материалаа ухаалаг давтлага болго</b><p>Нэг материал → хураангуй + flashcard + богино сорил.</p></div><span class="banner-icon">${I('brain')}</span></div>
    <div class="filter-row">${subjects.map(s=>`<button class="chip ${libraryFilter===s?'active':''}" data-filter="${esc(s)}">${esc(s)}</button>`).join('')}</div>
    ${list.length?`<div class="library-grid">${list.map(m=>`<article class="library-card"><div class="library-card-top"><span class="subject-icon ${m.color||subjectColor(m.subject)}">${I(subjectIcon(m.subject))}</span><button class="icon-btn" style="width:29px;height:29px" data-action="delete-material" data-id="${m.id}" aria-label="Устгах">${I('more')}</button></div><h3>${esc(m.title)}</h3><p>${esc((m.text||'').replace(/\s+/g,' ').slice(0,105))}${(m.text||'').length>105?'…':''}</p><div class="library-card-foot"><span>${countCards(m)} карт · ${m.quiz?.length||0} асуулт</span><button class="card-open" data-action="open-material" data-id="${m.id}">Нээх ${I('chevron')}</button></div></article>`).join('')}</div>`:`<div class="section-card empty-state"><div class="empty-illustration">${I('file')}</div><strong>Энэ ангилалд материал алга</strong>Өөрийн лекц, хичээлийн тэмдэглэлээ нэмээрэй.</div>`}`;
}
function cardsPage() {
  const deckSource=selectedDeckId==='all'?state.cards:state.cards.filter(c=>c.materialId===selectedDeckId);
  const source=activeCardIds.length?activeCardIds.map(cid=>state.cards.find(c=>c.id===cid)).filter(Boolean):deckSource;
  const cards=source.filter(c=>cardIsDue(c));
  const c=cards[cardIndex%Math.max(cards.length,1)];
  const nextDue=state.cards.filter(c=>!c.known&&c.dueAt>Date.now()).sort((a,b)=>a.dueAt-b.dueAt)[0];
  return `<div class="page-heading"><div><div class="eyebrow">Active recall · Spaced repetition</div><h1>Санах ойгоо дасгалжуул</h1><p>Хариуг санах оролдлого хийж, дараагийн давтах хугацааг өөрөө үнэл.</p></div><button class="btn btn-outline" data-action="reset-cards">${I('reset')} Эхнээс</button></div>
    <div class="feature-banner"><div><b>${I('cards')} ${cards.length} карт давтахад бэлэн</b><p>“Дахин”, “Хэцүү”, “Мэдсэн”, “Амархан” үнэлгээгээр давтах зайг тохируулна.</p></div><span class="banner-icon">${I('brain')}</span></div>
    ${cards.length?`<div class="deck-layout"><div><div class="study-card"><div class="card-label">${flipped?'ХАРИУЛТ':'АСУУЛТ'} · ${cardIndex+1} / ${cards.length}</div>${flipped?`<div class="card-answer">${esc(c.answer).replace(/\n/g,'<br/>')}</div>`:`<div class="card-question">${esc(c.question)}</div>`}<div class="card-instruction">${flipped?'Өөрийн санасан түвшинд тохирох үнэлгээг сонго.':'Хариугаа бодоод “Хариуг харах” дээр дар.'}</div></div><div class="card-controls"><button class="btn btn-outline" data-action="prev-card">Өмнөх</button><button class="btn btn-lime" data-action="flip-card">${flipped?'Асуулт харах':'Хариуг харах'} ${I('arrow')}</button><button class="btn" data-action="next-card">Дараах ${I('arrow')}</button></div>${flipped?`<div class="review-ratings"><button class="review-rating again" data-action="rate-card" data-rating="again"><b>Дахин</b><small>10 минут</small></button><button class="review-rating hard" data-action="rate-card" data-rating="hard"><b>Хэцүү</b><small>1 өдөр орчим</small></button><button class="review-rating good" data-action="rate-card" data-rating="good"><b>Мэдсэн</b><small>Өсөх зай</small></button><button class="review-rating easy" data-action="rate-card" data-rating="easy"><b>Амархан</b><small>Урт зай</small></button></div>`:''}<div class="card-controls"><button class="btn btn-outline btn-small" data-action="shuffle-cards">${I('spark')} Холих</button></div></div><aside class="deck-side"><div class="deck-mini"><h4>Давтлагын явц</h4><div class="progress-track"><div class="progress-fill" style="width:${Math.round((cardIndex+1)/cards.length*100)}%"></div></div><p>${cardIndex+1} / ${cards.length} картыг үзэж байна.</p></div><div class="deck-mini"><h4>Материалын багц</h4><p>${activeCardIds.length?'Сонгосон материалаас':'Бүх материалын'} картыг шүүнэ:</p><div class="field"><select id="deck-select"><option value="all">Бүх карт</option>${state.materials.map(m=>`<option value="${m.id}" ${selectedDeckId===m.id?'selected':''}>${esc(m.title)}</option>`).join('')}</select></div></div><div class="deck-mini"><h4>Давтах алгоритм</h4><p>Картын үнэлгээнээс хамаарч дараагийн давталтын хугацаа автоматаар өөрчлөгдөнө. Материал тань төхөөрөмж дээр хадгалагдана.</p></div></aside></div>`:`<div class="section-card empty-state"><div class="empty-illustration">${I('check')}</div><strong>Өнөөдрийн давтлага дууслаа!</strong>${nextDue?`Дараагийн карт: ${dueLabel(nextDue.dueAt)}.`:'Шинэ материал нэмж, шинэ карт үүсгэж болно.'}<br/><button class="btn btn-lime" style="margin-top:13px" data-action="add-material">${I('plus')} Материал нэмэх</button><button class="btn btn-outline" style="margin:13px 0 0 7px" data-action="show-all-cards">Бүх картыг үзэх</button></div>`}`;
}
function quizPage() {
  if (!quiz) return `<div class="page-heading"><div><div class="eyebrow">Knowledge check</div><h1>Өөрийгөө сорь</h1><p>Материалынхаа ойлголтыг богино сорилоор шалга.</p></div></div><div class="section-card"><div class="empty-illustration">${I('target')}</div><div style="text-align:center;max-width:450px;margin:auto"><h3 style="font-size:16px;margin:0 0 7px">Ямар материалаар сорил өгөх вэ?</h3><p class="muted" style="font-size:11px;line-height:1.55;margin:0 0 18px">Материалаа сонго. Sural тухайн материалын асуултуудыг ашиглан сорил эхлүүлнэ.</p>${state.materials.map(m=>`<button class="quick-action" style="width:100%;margin:7px 0" data-action="start-quiz" data-id="${m.id}"><span class="qa-icon">${I(subjectIcon(m.subject))}</span><span style="flex:1;text-align:left"><b>${esc(m.title)}</b><small>${m.quiz?.length||makeLocalQuiz(m).length} асуулт</small></span>${I('chevron')}</button>`).join('')}${!state.materials.length?'<button class="btn btn-lime" data-action="add-material">Материал нэмэх</button>':''}</div></div>`;
  if (quizIndex >= quiz.length) {
    const score=quiz.reduce((n,q,i)=>n+(quizAnswers[i]===q.correctIndex?1:0),0), percent=Math.round(score/quiz.length*100);
    return `<div class="page-heading"><div><div class="eyebrow">Үр дүн</div><h1>Сорил дууслаа!</h1><p>Алдаагаа шалгаж, дахин давтах хэсгээ тодорхойлоорой.</p></div></div><div class="result-card"><div class="eyebrow" style="color:#c3d88a">ТАНЫ ҮР ДҮН</div><div class="result-score">${percent}%</div><p>${score} / ${quiz.length} зөв хариулсан</p><button class="btn btn-lime" data-action="quiz-restart">Дахин оролдох</button> <button class="btn btn-outline" data-action="quiz-close">Дуусгах</button></div><div class="section-card" style="margin-top:14px"><h3 style="font-size:13px;margin:0 0 14px">Хариултын тойм</h3>${quiz.map((q,i)=>`<div class="material-row"><span class="subject-icon ${quizAnswers[i]===q.correctIndex?'green':'yellow'}">${I(quizAnswers[i]===q.correctIndex?'check':'target')}</span><div class="material-info"><strong>${esc(q.question)}</strong><small>${quizAnswers[i]===q.correctIndex?'Зөв хариулсан':'Зөв хариулт: '+esc(q.options[q.correctIndex])}</small></div></div>`).join('')}</div>`;
  }
  const q=quiz[quizIndex], chosen=quizAnswers[quizIndex], answered=chosen!==undefined;
  return `<div class="page-heading"><div><div class="eyebrow">${esc(getMaterial(quiz.materialId)?.title||'Сорил')}</div><h1>Өөрийгөө сорь</h1><p>Асуулт ${quizIndex+1} / ${quiz.length}</p></div><button class="btn btn-outline" data-action="quiz-close">Гарах</button></div><div class="quiz-question"><div class="eyebrow">АСУУЛТ ${quizIndex+1}</div><div class="quiz-progress"><span style="width:${(quizIndex+1)/quiz.length*100}%"></span></div><h3>${esc(q.question)}</h3><div class="quiz-options">${q.options.map((o,i)=>`<button class="quiz-option ${answered&&i===q.correctIndex?'correct':''} ${answered&&i===chosen&&chosen!==q.correctIndex?'wrong':''}" data-action="answer-quiz" data-index="${i}" ${answered?'disabled':''}><span class="option-letter">${'ABCD'[i]}</span>${esc(o)}</button>`).join('')}</div>${answered?`<div class="quiz-explanation"><b>${chosen===q.correctIndex?'Зөв хариуллаа!':'Дахин нэг хараарай.'}</b> ${esc(q.explanation||'')}</div><div style="display:flex;justify-content:flex-end;margin-top:15px"><button class="btn btn-lime" data-action="next-question">${quizIndex===quiz.length-1?'Үр дүн харах':'Дараагийн асуулт'} ${I('arrow')}</button></div>`:''}</div>`;
}
function focusPage() {
  const mm=String(Math.floor(focusSeconds/60)).padStart(2,'0'), ss=String(focusSeconds%60).padStart(2,'0');
  return `<div class="page-heading"><div><div class="eyebrow">Deep work · Mindful study</div><h1>Анхаарлаа нэг зүйлд төвлөрүүл.</h1><p>Нэг удаад нэг л зүйл. Дараа нь амар.</p></div></div><div class="focus-layout"><section class="focus-panel"><div class="focus-label">${focusMode==='focus'?'FOCUS SESSION':'SHORT BREAK'}</div><div class="timer" id="timer-display">${mm}:${ss}</div><p id="timer-status">${focusRunning?'Төвлөрч байна…':'Бэлэн болсон үед эхлүүлээрэй.'}</p><div class="mode-pills"><button data-mode="focus" class="${focusMode==='focus'?'active':''}">25 мин төвлөрөл</button><button data-mode="break" class="${focusMode==='break'?'active':''}">5 мин амралт</button></div><div class="focus-controls"><button class="btn btn-lime" data-action="toggle-timer">${I(focusRunning?'pause':'play')} ${focusRunning?'Түр зогсоох':'Эхлүүлэх'}</button><button class="btn btn-outline" data-action="reset-timer">${I('reset')} Дахин</button></div></section><aside class="focus-aside"><div class="section-card"><div class="section-head"><h3>Өнөөдрийн төвлөрөл</h3><span class="stat-icon">${I('clock')}</span></div><div class="stat-value" style="font-size:29px">${formatMins(state.studyMinutes)}</div><p class="muted" style="font-size:10px;margin:5px 0 12px">${state.focusSessions||0} төвлөрлийн сесс бүртгэгдсэн.</p><div class="goal-line"><span>Өдрийн зорилго</span><small>${state.goalMinutes} мин</small></div><div class="progress-track"><div class="progress-fill" style="width:${Math.min(100,state.studyMinutes/state.goalMinutes*100)}%"></div></div></div><div class="section-card"><div class="section-head"><h3>Одоо хийх зүйл</h3><button class="text-link" data-page="plan">Төлөвлөгөө</button></div>${state.tasks.filter(t=>!t.done).slice(0,3).map(t=>`<div class="material-row"><span class="subject-icon green">${I('target')}</span><div class="material-info"><strong>${esc(t.title)}</strong><small>${esc(t.when)}</small></div></div>`).join('')||'<div class="empty-state">Бүх ажлаа хийж дуусгалаа!</div>'}</div></aside></div>`;
}
function planPage() {
  const done=state.tasks.filter(t=>t.done).length;
  return `<div class="page-heading"><div><div class="eyebrow">Plan intentionally</div><h1>Төлөвлөгөө</h1><p>Юу хийхээ тодорхой болго. Ахиц өөрөө харагдана.</p></div><button class="btn btn-lime" data-action="add-task">${I('plus')} Даалгавар нэмэх</button></div><div class="content-grid"><section class="section-card"><div class="section-head"><h3>Миний даалгаврууд</h3><span class="chip active">${done}/${state.tasks.length} дууссан</span></div><div class="planner-list">${state.tasks.map(t=>`<div class="planner-item ${t.done?'done':''}"><input type="checkbox" data-action="toggle-task" data-id="${t.id}" ${t.done?'checked':''}/><div><b>${esc(t.title)}</b><small>${esc(t.when)}</small></div><span class="task-tag">${esc(t.tag||'Суралцах')}</span><button class="icon-btn" style="width:28px;height:28px" data-action="delete-task" data-id="${t.id}">${I('trash')}</button></div>`).join('')||'<div class="empty-state">Одоогоор даалгавар алга.</div>'}</div></section><section class="section-card"><div class="section-head"><h3>Төлөвлөлтийн зарчим</h3><span class="stat-icon">${I('lightbulb')}</span></div><div class="goal-card"><b style="font-size:12px">1. Чухлыг түрүүлж хий</b><p class="muted" style="font-size:10px;line-height:1.5;margin:5px 0 0">Хугацаатай, нөлөө өндөр ажлаа эхэнд тавь.</p></div><div class="goal-card"><b style="font-size:12px">2. Жижиг хэсэгт хуваа</b><p class="muted" style="font-size:10px;line-height:1.5;margin:5px 0 0">“Бүх хичээлээ давтах” биш, “10 карт давтах” гэх мэт.</p></div><div class="goal-card"><b style="font-size:12px">3. Төлөвлөсөн амралтаа ав</b><p class="muted" style="font-size:10px;line-height:1.5;margin:5px 0 0">25 минут төвлөрөөд 5 минут амар.</p></div></section></div>`;
}
function cloudSettingsPanel() {
  if (!cloud) return `<div class="settings-card"><h3>Бүртгэл ба үүлэн нөөц</h3><p>Олон төхөөрөмжийн шифрлэсэн нөөц ашиглахын тулд өөрийн Supabase төслийн URL болон publishable/anon key-г серверийн бус .env файлд тохируулна. Тохиргоогүй үед Sural зөвхөн төхөөрөмж дээр ажиллана.</p><div class="settings-row"><span>Cloud холболт</span><b>Тохируулаагүй</b></div></div>`;
  if (!cloudSession?.user) return `<div class="settings-card"><h3>Бүртгэл ба үүлэн нөөц</h3><p>И-мэйлээр бүртгүүлж, өөр төхөөрөмжөөс шифрлэсэн нөөцөө сэргээнэ. Бүртгэлийн нууц үгийг Supabase Auth шалгана; Sural таны cloud backup-ийг тусдаа нууц үгээр төхөөрөмж дээр шифрлэнэ.</p><form id="cloud-auth-form"><div class="field"><label for="cloud-email">И-мэйл</label><input id="cloud-email" name="email" type="email" required autocomplete="email" placeholder="you@example.com"/></div><div class="field"><label for="cloud-password">Бүртгэлийн нууц үг</label><input id="cloud-password" name="password" type="password" required minlength="8" autocomplete="${cloudAuthMode==='signin'?'current-password':'new-password'}" placeholder="Дор хаяж 8 тэмдэгт"/></div><div class="modal-actions" style="justify-content:space-between"><button type="button" class="btn btn-outline btn-small" data-action="toggle-auth-mode">${cloudAuthMode==='signin'?'Бүртгэл үүсгэх':'Нэвтрэх'}</button><button type="submit" class="btn btn-lime">${cloudAuthMode==='signin'?'Нэвтрэх':'Бүртгүүлэх'}</button></div></form></div>`;
  return `<div class="settings-card"><h3>Бүртгэл ба үүлэн нөөц</h3><p>Нэвтэрсэн: <b>${esc(cloudSession.user.email||'Sural хэрэглэгч')}</b>. Cloud-д зөвхөн шифрлэсэн нөөц файл хадгалагдана. Автоматаар синк хийхгүй.</p><div class="field"><label for="sync-passphrase">Нөөцийн шифрлэлтийн нууц үг</label><input id="sync-passphrase" type="password" minlength="12" autocomplete="off" placeholder="Дор хаяж 12 тэмдэгт"/><small>Энэ нууц үг Supabase-д хадгалагдахгүй. Алдвал нөөцийг сэргээх боломжгүй.</small></div><div class="settings-row" style="flex-wrap:wrap"><button class="btn btn-outline btn-small" data-action="cloud-upload">Шифрлээд Cloud-д хадгалах</button><button class="btn btn-lime btn-small" data-action="cloud-restore">Cloud нөөц сэргээх</button><button class="btn btn-outline btn-small" data-action="cloud-signout">Гарах</button><button class="btn btn-outline btn-small" data-action="delete-account">Бүртгэл устгах</button></div></div>`;
}
function settingsPage() {
  return `<div class="page-heading"><div><div class="eyebrow">Personal workspace</div><h1>Тохиргоо</h1><p>Таны суралцах орон зай, өгөгдлийн сонголтууд.</p></div></div><div class="settings-card"><h3>Хувийн мэдээлэл</h3><p>Sural-ийн энэ хувилбар бүртгэлгүй үед төхөөрөмж дээрээ ажиллана. Cloud синк нь зөвхөн таны сонголтоор идэвхжинэ.</p><div class="settings-row"><span>Хэл</span><b>Монгол</b></div><div class="settings-row"><span>Өгөгдлийн үндсэн байршил</span><b>Энэ төхөөрөмж</b></div></div>${cloudSettingsPanel()}<div class="settings-card"><h3>Суралцах зорилго</h3><div class="settings-row"><span>Өдрийн зорилт</span><div style="display:flex;align-items:center;gap:8px"><input id="goal-input" type="number" min="15" max="360" value="${state.goalMinutes}" style="width:65px;padding:7px;border:1px solid var(--line);border-radius:8px"/> <span class="muted">минут</span> <button class="btn btn-small" data-action="save-goal">Хадгалах</button></div></div></div><div class="settings-card"><h3>Өдөр тутмын сануулга</h3><p>iPhone эсвэл Android дээр таны сонгосон цагт төхөөрөмжийн локал мэдэгдэл ирнэ. Зөвшөөрлийг зөвхөн идэвхжүүлэх үед асууна.</p><div class="settings-row" style="flex-wrap:wrap"><div class="field" style="margin:0;min-width:150px"><label for="daily-reminder-time">Сануулах цаг</label><input id="daily-reminder-time" type="time" value="${esc(state.settings.reminderTime||'19:00')}"/></div><div style="display:flex;gap:7px;flex-wrap:wrap">${state.settings.notifications?`<button class="btn btn-outline btn-small" data-action="save-reminder">Цаг шинэчлэх</button><button class="btn btn-outline btn-small" data-action="disable-reminder">Унтраах</button>`:`<button class="btn btn-lime btn-small" data-action="enable-reminder">Өдөр бүр сануулах</button>`}</div></div><small class="muted">Төлөв: ${state.settings.notifications?'Идэвхтэй':'Унтраалттай'} · Вэб preview дээр биш, native апп дээр ажиллана.</small></div><div class="settings-card"><h3>AI болон нууцлал</h3><p>AI үүсгэгчийг сервертэй холбосон үед таны оруулсан материалын текст серверээр дамжин AI үйлчилгээнд илгээгдэнэ. API түлхүүр сервер дээр хадгалагдана. Cloud нөөцөд харин төхөөрөмж дээр шифрлэсэн өгөгдөл л илгээгдэнэ.</p><div class="settings-row"><span>AI холболтын төлөв</span><b id="ai-status">${location.hostname==='localhost'?'Серверийг шалгаж байна':'Local горим'}</b></div><div class="settings-row"><span>Өгөгдөл цэвэрлэх</span><button class="btn btn-outline btn-small" data-action="clear-data">Бүх өгөгдөл устгах</button></div></div><div class="settings-card"><h3>Нөөц хуулбар</h3><p>Материал, карт, төлөвлөгөө, ахицын мэдээллээ JSON файл болгон татаж аваад өөр төхөөрөмжид сэргээх боломжтой. Нөөц файлд таны оруулсан хичээлийн текст багтана — аюулгүй хадгалаарай.</p><div class="settings-row"><button class="btn btn-outline btn-small" data-action="export-backup">Нөөц татах</button><button class="btn btn-outline btn-small" data-action="import-backup">Нөөц сэргээх</button><input id="backup-file" class="hidden" type="file" accept="application/json,.json"/></div></div><div class="settings-card"><h3>Тусламж ба мэдээлэл</h3><p>Sural v1.2 · Local-first study companion<br/>AI-аас үүссэн хариуг эх материалтай тулган шалгана уу.</p><div class="settings-row"><a href="/privacy.html" target="_blank" style="color:#61763c;font-weight:700;text-decoration:none">Нууцлалын мэдэгдэл</a><span class="muted">Хувилбар 1.2</span></div></div>`;
}
function contentForPage(){switch(page){case'home':return homePage();case'library':return libraryPage();case'cards':return cardsPage();case'focus':return focusPage();case'plan':return planPage();case'quiz':return quizPage();case'settings':return settingsPage();default:return homePage();}}
function render(){root.innerHTML=renderShell(contentForPage()); if(page==='settings') checkAIStatus();}

function renderModal(){
  if(modal==='add-material') return `<div class="modal-backdrop" data-action="backdrop-close"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><div><h2 id="modal-title">Материал нэмэх</h2><p>Лекцийн текстээ хуулж оруулах эсвэл PDF / TXT файл сонго.</p></div><button class="close-btn" data-action="close-modal">×</button></div><form id="material-form"><div class="field"><label for="material-title">Материалын нэр</label><input id="material-title" name="title" required maxlength="90" placeholder="Жишээ: Үндэсний аюулгүй байдал"/></div><div class="field-row"><div class="field"><label for="material-subject">Хичээл / ангилал</label><input id="material-subject" name="subject" maxlength="45" placeholder="Жишээ: Нийгмийн ухаан"/></div><div class="field"><label for="material-color">Өнгө</label><select id="material-color" name="color"><option value="purple">Нил ягаан</option><option value="green">Ногоон</option><option value="yellow">Шар</option><option value="blue">Цэнхэр</option></select></div></div><div class="field"><label>Файл оруулах</label><div class="upload-zone"><input id="material-file" type="file" accept=".pdf,.txt,.md,text/plain,application/pdf"/><small>PDF, TXT, MD · Текстийг материалын талбарт уншуулж оруулна.</small></div></div><div class="field"><label for="material-text">Тэмдэглэл / лекцийн текст</label><textarea id="material-text" name="text" required minlength="50" placeholder="Хичээлийн агуулгаа энд хуулж оруулна уу…"></textarea><small>Дор хаяж 50 тэмдэгт оруулна. AI үүсгэхэд илүү тодорхой материал илүү сайн үр дүн өгнө.</small></div><label style="display:flex;align-items:flex-start;gap:9px;font-size:10px;line-height:1.5;color:#687060;background:#f5f7ef;border-radius:11px;padding:11px"><input type="checkbox" name="generateAI" style="accent-color:#9fbe50;margin-top:2px"/><span><b>AI-аар карт, сорил үүсгэх</b><br/>Сонговол энэ материалын текст Sural серверээр дамжин AI үйлчилгээнд боловсруулагдахаар илгээгдэнэ. Сонгоогүй бол зөвхөн энэ төхөөрөмжид хадгална.</span></label><div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Болих</button><button type="submit" class="btn btn-lime">Хадгалах ${I('arrow')}</button></div></form></div></div>`;
  if(modal==='add-task') return `<div class="modal-backdrop" data-action="backdrop-close"><div class="modal"><div class="modal-head"><div><h2>Даалгавар нэмэх</h2><p>Нэг тодорхой алхам төлөвлө.</p></div><button class="close-btn" data-action="close-modal">×</button></div><form id="task-form"><div class="field"><label>Даалгаврын нэр</label><input name="title" required maxlength="100" placeholder="Жишээ: 15 flashcard давтах"/></div><div class="field-row"><div class="field"><label>Хэзээ</label><select name="when"><option>Өнөөдөр · 20 мин</option><option>Өнөөдөр · 30 мин</option><option>Маргааш · 20 мин</option><option>Энэ долоо хоногт</option></select></div><div class="field"><label>Ангилал</label><select name="tag"><option>Давтлага</option><option>Хичээл</option><option>Шалгалт</option><option>Материал</option></select></div></div><div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Болих</button><button class="btn btn-lime" type="submit">Нэмэх ${I('plus')}</button></div></form></div></div>`;
  if(modal==='material-detail' && selectedMaterialId){ const m=getMaterial(selectedMaterialId); if(!m)return ''; return `<div class="modal-backdrop" data-action="backdrop-close"><div class="modal"><div class="modal-head"><div><div class="eyebrow">${esc(m.subject)}</div><h2>${esc(m.title)}</h2><p>${(m.text||'').split(/\s+/).filter(Boolean).length} үг · ${countCards(m)} карт</p></div><button class="close-btn" data-action="close-modal">×</button></div>${m.summary?`<div class="settings-card" style="background:#f3f6e9"><h3>Хураангуй</h3><p>${esc(m.summary)}</p></div>`:''}<div class="settings-card" style="background:#f8faf4"><h3>Эх материал</h3><p style="white-space:pre-wrap;max-height:230px;overflow:auto">${esc(m.text)}</p></div><div class="modal-actions" style="justify-content:space-between;flex-wrap:wrap"><button class="btn btn-outline" data-action="delete-material" data-id="${m.id}">${I('trash')} Устгах</button><button class="btn btn-outline" data-action="edit-material" data-id="${m.id}">Засварлах</button><button class="btn btn-outline" data-action="start-quiz" data-id="${m.id}">${I('target')} Сорил</button><button class="btn btn-lime" data-action="generate-material" data-id="${m.id}">${I('spark')} AI үүсгэх</button></div></div></div>`; }
  if(modal==='edit-material' && selectedMaterialId){ const m=getMaterial(selectedMaterialId); if(!m)return ''; return `<div class="modal-backdrop" data-action="backdrop-close"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="edit-material-title"><div class="modal-head"><div><h2 id="edit-material-title">Материал засварлах</h2><p>Эх текст өөрчлөгдвөл хуучин карт, сорилыг дахин үүсгэх шаардлагатай.</p></div><button class="close-btn" data-action="close-modal">×</button></div><form id="edit-material-form"><div class="field"><label for="edit-title">Материалын нэр</label><input id="edit-title" name="title" required maxlength="90" value="${esc(m.title)}"/></div><div class="field"><label for="edit-subject">Хичээл / ангилал</label><input id="edit-subject" name="subject" maxlength="45" value="${esc(m.subject||'Ерөнхий')}"/></div><div class="field"><label for="edit-text">Эх материал</label><textarea id="edit-text" name="text" required minlength="50">${esc(m.text)}</textarea></div><div class="modal-actions"><button type="button" class="btn btn-outline" data-action="close-modal">Болих</button><button type="submit" class="btn btn-lime">Өөрчлөлт хадгалах ${I('check')}</button></div></form></div></div>`; }
  return '';
}

function sentences(text){return String(text||'').replace(/\r/g,'').split(/(?<=[.!?。])\s+|\n+/).map(s=>s.trim()).filter(s=>s.length>28);}
function keywords(text){const words=(String(text).toLowerCase().match(/[а-яёөүҗңһa-z]{4,}/gi)||[]);const stop=new Set(['байна','бөгөөд','гэсэн','хэрэглэнэ','болон','тухайн','зэрэг','мөн','байдаг','ёстой','хийх','өөрийн','бүхий','тухай','the','that','with','from','this','when','what','which','into','their','there','have','will','would','been','being','used','often','than','then','also','because','about','they','them','your','this','these','those']); const map={}; for(const w of words){if(stop.has(w))continue;map[w]=(map[w]||0)+1;} return Object.entries(map).sort((a,b)=>b[1]-a[1]).slice(0,18).map(x=>x[0]);}
function makeLocalCards(material){
  const ss=sentences(material.text); const terms=keywords(material.text); const generated=[];
  for(const s of ss.slice(0,10)){
    let q='',a=s;
    const match=s.match(/^(.{2,65}?)\s+(гэдэг нь|нь|is|are|means|refers to)\s+(.{15,})$/i);
    if(match){q=`“${match[1].trim()}” гэж юуг хэлэх вэ?`;a=match[3].replace(/[.]+$/,'');}
    else{const key=terms.find(t=>s.toLowerCase().includes(t)); q=key?`“${key}” ойлголтыг энэ материалд хэрхэн тайлбарласан бэ?`:`Энэ хэсгийн гол санааг тайлбарла.`;}
    generated.push({id:id(),materialId:material.id,question:q,answer:a,known:false,intervalDays:0,repetitions:0,lapses:0,dueAt:null,reviewCount:0});
  }
  if(generated.length<3){for(const term of terms.slice(0,6)){generated.push({id:id(),materialId:material.id,question:`“${term}” гэсэн ойлголтын талаар материалд юу дурдсан бэ?`,answer:ss.find(s=>s.toLowerCase().includes(term))||`“${term}” нь материалд дурдсан гол ойлголтуудын нэг.`,known:false,intervalDays:0,repetitions:0,lapses:0,dueAt:null,reviewCount:0});}}
  return generated.slice(0,12);
}
function makeLocalQuiz(material){
  const ss=sentences(material.text); const terms=keywords(material.text); const qs=[];
  ss.slice(0,6).forEach((s,i)=>{
    const key=terms.find(t=>s.toLowerCase().includes(t));
    const wrong=terms.filter(t=>t!==key).slice(i%3,i%3+3);
    const pairs=[{text:s.slice(0,105),correct:true},...wrong.map(w=>({text:`“${w}” ойлголтын өөр тайлбар`,correct:false}))].slice(0,4);
    for(let j=pairs.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[pairs[j],pairs[k]]=[pairs[k],pairs[j]];}
    const correctIndex=pairs.findIndex(x=>x.correct);
    const q=key?`Дараах өгүүлбэрт дурдсан гол санаа аль вэ? (${key})`:'Материалын энэ хэсгийн гол санаа аль вэ?';
    qs.push({question:q,options:pairs.map(x=>x.text),correctIndex,explanation:`Эх материалын өгүүлбэр: ${s}`});
  });
  if(qs.length<3){
    qs.push({question:'Материалын гол зорилго юу вэ?',options:['Гол ойлголтуудыг тайлбарлах','Хамааралгүй мэдээлэл жагсаах','Зөвхөн жишээ өгөх','Сэдвийг орхих'],correctIndex:0,explanation:'Тэмдэглэлийн гол санааг дахин уншиж баталгаажуул.'});
  }
  return qs.slice(0,6);
}
async function generateMaterial(materialId){
  const m=getMaterial(materialId); if(!m)return;
  const btn=document.querySelector(`[data-action="generate-material"][data-id="${materialId}"]`)||document.querySelector('[data-action="generate-all"]');
  btn?.classList.add('loading');
  toast('Материалыг боловсруулж байна…');
  try{
    const headers={'Content-Type':'application/json'};if(cloudSession?.access_token)headers.Authorization=`Bearer ${cloudSession.access_token}`;
    const res=await fetch(apiUrl('/api/study/generate'),{method:'POST',headers,body:JSON.stringify({title:m.title,subject:m.subject,text:m.text})});
    if(!res.ok)throw new Error('AI backend unavailable');
    const data=await res.json();
    const cards=(data.flashcards||[]).map(c=>({id:id(),materialId:m.id,question:c.question,answer:c.answer,known:false,intervalDays:0,repetitions:0,lapses:0,dueAt:null,reviewCount:0}));
    const qs=(data.questions||[]).map(q=>({question:q.question,options:q.options,correctIndex:Number(q.correctIndex)||0,explanation:q.explanation||''}));
    if(cards.length<3||qs.length<2)throw new Error('AI response incomplete');
    state.cards=state.cards.filter(c=>c.materialId!==m.id).concat(cards);
    m.quiz=qs; m.summary=data.summary||''; m.aiGenerated=true; persist();
    toast(`AI ${cards.length} карт, ${qs.length} сорилын асуулт үүсгэлээ.`);
  }catch(e){
    const cards=makeLocalCards(m);
    state.cards=state.cards.filter(c=>c.materialId!==m.id).concat(cards);
    m.quiz=makeLocalQuiz(m); m.summary='Автомат түлхүүр өгүүлбэрийн боловсруулалт. AI сервер холбогдсон үед дэлгэрэнгүй хураангуй болон сорил үүсгэнэ.'; m.aiGenerated=false; persist();
    toast('Local горимоор карт, сорил үүсгэлээ. Жинхэнэ AI-д серверийн тохиргоо шаардлагатай.');
  }finally{btn?.classList.remove('loading');render();}
}

async function readSelectedFile(file){
  if(!file)return;
  const area=document.querySelector('#material-text');
  const title=document.querySelector('#material-title');
  if(title&&!title.value)title.value=file.name.replace(/\.[^.]+$/,'');
  try{
    if(file.type==='application/pdf'||file.name.toLowerCase().endsWith('.pdf')){
      toast('PDF текстийг уншиж байна…');
      const buffer=await file.arrayBuffer(); const pdf=await pdfjsLib.getDocument({data:buffer}).promise; let out='';
      for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n);const c=await p.getTextContent();out+=c.items.map(x=>x.str).join(' ')+'\n\n';}
      area.value=out.trim().slice(0,60000); toast(`${pdf.numPages} хуудасны текст уншигдлаа.`);
    }else{
      area.value=(await file.text()).slice(0,60000); toast('Текст файл уншигдлаа.');
    }
  }catch(e){toast('Файлыг уншиж чадсангүй. Текстийг гараар хуулж оруулна уу.');}
}

function startQuiz(materialId){
  const m=getMaterial(materialId); if(!m)return;
  const questions=m.quiz?.length?m.quiz:makeLocalQuiz(m);
  m.quiz=questions; persist(); quiz=questions.map(q=>({...q,options:[...q.options]})); quiz.materialId=m.id; quizIndex=0; quizAnswers=[]; modal=null; page='quiz'; render();
}
function toggleFocus(){
  if(focusRunning){
    focusSeconds=Math.max(0,Math.ceil((focusDeadline-Date.now())/1000));
    clearInterval(focusInterval);focusInterval=null;focusDeadline=null;focusRunning=false;
  }else{
    focusDeadline=Date.now()+focusSeconds*1000;focusRunning=true;
    focusInterval=setInterval(()=>{
      focusSeconds=Math.max(0,Math.ceil((focusDeadline-Date.now())/1000));
      const el=document.querySelector('#timer-display'); if(el)el.textContent=`${String(Math.floor(focusSeconds/60)).padStart(2,'0')}:${String(focusSeconds%60).padStart(2,'0')}`;
      if(focusSeconds<=0){clearInterval(focusInterval);focusInterval=null;focusDeadline=null;focusRunning=false;if(focusMode==='focus'){state.studyMinutes+=25;state.focusSessions=(state.focusSessions||0)+1;recordActivity();persist();}toast(focusMode==='focus'?'Төвлөрлийн 25 минут дууслаа. Сайхан амар!':'Амралт дууслаа. Дараагийн алхамдаа бэлэн үү?');render();}
    },1000);
  }
  render();
}
function switchFocusMode(mode){if(focusRunning){clearInterval(focusInterval);focusInterval=null;focusRunning=false;}focusDeadline=null;focusMode=mode;focusSeconds=mode==='focus'?25*60:5*60;render();}
async function checkAIStatus(){const el=document.querySelector('#ai-status');if(!el)return;try{const r=await fetch(apiUrl('/api/health'));const d=await r.json();el.textContent=d.aiConfigured?'AI сервер холбогдсон':'Сервер байна · AI түлхүүр тохируулаагүй';}catch{el.textContent='Local горим · сервер холбогдоогүй';}}
function exportBackup(){
  const backup={app:'Sural',schemaVersion:2,exportedAt:new Date().toISOString(),state};
  const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`sural-backup-${localDateKey()}.json`;document.body.append(a);a.click();a.remove();URL.revokeObjectURL(url);toast('Нөөц хуулбар татагдлаа.');
}
function validateBackup(value){
  const candidate=value?.state||value;
  if(!candidate||!Array.isArray(candidate.materials)||!Array.isArray(candidate.cards)||!Array.isArray(candidate.tasks))throw new Error('Нөөц файлын бүтэц буруу байна.');
  if(candidate.materials.length>1000||candidate.cards.length>10000||candidate.tasks.length>5000)throw new Error('Нөөц файл хэт их өгөгдөлтэй байна.');
  const seen=new Set();const idMap=new Map();
  const rawMaterials=candidate.materials.filter(m=>m&&typeof m.id==='string'&&typeof m.title==='string'&&typeof m.text==='string'&&m.text.length>=0);
  const materials=rawMaterials.filter(m=>{if(seen.has(m.id))return false;seen.add(m.id);return true;}).map(m=>{const nextId=id();idMap.set(m.id,nextId);const subject=String(m.subject||'Ерөнхий').slice(0,45);const color=['purple','green','yellow','blue'].includes(m.color)?m.color:subjectColor(subject);const quiz=Array.isArray(m.quiz)?m.quiz.filter(q=>q&&typeof q.question==='string'&&Array.isArray(q.options)&&q.options.length===4&&q.options.every(o=>typeof o==='string')&&Number.isInteger(q.correctIndex)&&q.correctIndex>=0&&q.correctIndex<4).slice(0,30).map(q=>({question:q.question.slice(0,2000),options:q.options.map(o=>o.slice(0,1000)),correctIndex:q.correctIndex,explanation:String(q.explanation||'').slice(0,3000)})):[];return {...m,id:nextId,title:m.title.slice(0,90),subject,color,text:m.text.slice(0,60000),summary:String(m.summary||'').slice(0,4000),quiz};});
  const cards=candidate.cards.filter(c=>c&&typeof c.id==='string'&&idMap.has(c.materialId)&&typeof c.question==='string'&&typeof c.answer==='string').map(c=>({...c,id:id(),materialId:idMap.get(c.materialId),question:c.question.slice(0,2000),answer:c.answer.slice(0,6000),known:Boolean(c.known),intervalDays:Math.max(0,Math.min(3650,Number(c.intervalDays)||0)),repetitions:Math.max(0,Math.min(10000,Number(c.repetitions)||0)),lapses:Math.max(0,Math.min(10000,Number(c.lapses)||0)),reviewCount:Math.max(0,Math.min(100000,Number(c.reviewCount)||0)),dueAt:Number.isFinite(Number(c.dueAt))?Number(c.dueAt):null}));
  const tasks=candidate.tasks.filter(t=>t&&typeof t.id==='string'&&typeof t.title==='string').map(t=>({...t,id:id(),title:t.title.slice(0,100),when:String(t.when||'').slice(0,80),tag:String(t.tag||'Суралцах').slice(0,40),done:Boolean(t.done)}));
  return {...structuredClone(seed),...candidate,materials,cards,tasks,quizAttempts:Array.isArray(candidate.quizAttempts)?candidate.quizAttempts.filter(a=>a&&idMap.has(a.materialId)).slice(0,5000).map(a=>({...a,id:id(),materialId:idMap.get(a.materialId),score:Math.max(0,Number(a.score)||0),total:Math.max(1,Number(a.total)||1),percent:Math.max(0,Math.min(100,Number(a.percent)||0)),completedAt:Number(a.completedAt)||Date.now()})):[],activityDates:Array.isArray(candidate.activityDates)?candidate.activityDates.filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x)).slice(-90):[],studyMinutes:Math.max(0,Number(candidate.studyMinutes)||0),focusSessions:Math.max(0,Number(candidate.focusSessions)||0),goalMinutes:Math.max(15,Math.min(360,Number(candidate.goalMinutes)||60)),settings:{...seed.settings,reminderTime:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(candidate.settings?.reminderTime||'')?candidate.settings.reminderTime:'19:00',notifications:false}};
}
async function importBackup(file){
  if(!file)return;
  if(file.size>20*1024*1024){toast('Нөөц файл 20 MB-аас бага байх ёстой.');return;}
  try{const parsed=JSON.parse(await file.text());const restored=validateBackup(parsed);if(!confirm(`${restored.materials.length} материал, ${restored.cards.length} карт, ${restored.tasks.length} даалгавар сэргээх үү? Одоогийн өгөгдөл солигдоно.`))return;try{await configureDailyStudyReminder({enabled:false});}catch{}state=restored;persist();activeCardIds=[];selectedDeckId='all';cardIndex=0;flipped=false;setPage('home');toast('Нөөц амжилттай сэргээгдлээ.');}catch(error){console.error(error);toast(error.message||'Нөөц файлыг уншиж чадсангүй.');}
}
async function cloudSync(mode){
  if(!cloud||!cloudSession?.user){toast('Cloud бүртгэлд нэвтэрнэ үү.');return;}
  const passphrase=document.querySelector('#sync-passphrase')?.value||'';
  if(passphrase.length<12){toast('Шифрлэлтийн нууц үг дор хаяж 12 тэмдэгт байх ёстой.');return;}
  try{
    if(mode==='upload'){
      const encrypted_backup=await encryptStudySnapshot({app:'Sural',schemaVersion:2,state},passphrase);
      const {error}=await cloud.from('user_backups').upsert({user_id:cloudSession.user.id,encrypted_backup,updated_at:new Date().toISOString()},{onConflict:'user_id'});
      if(error)throw error;
      toast('Шифрлэсэн нөөц Cloud-д хадгалагдлаа.');
    }else{
      const {data,error}=await cloud.from('user_backups').select('encrypted_backup,updated_at').eq('user_id',cloudSession.user.id).maybeSingle();
      if(error)throw error;
      if(!data?.encrypted_backup){toast('Энэ бүртгэлд cloud нөөц одоогоор алга.');return;}
      const decrypted=await decryptStudySnapshot(data.encrypted_backup,passphrase);
      const restored=validateBackup(decrypted);
      if(!confirm(`${restored.materials.length} материал, ${restored.cards.length} карт сэргээх үү? Одоогийн төхөөрөмжийн өгөгдөл солигдоно.`))return;
      try{await configureDailyStudyReminder({enabled:false});}catch{}
      state=restored;persist();activeCardIds=[];selectedDeckId='all';cardIndex=0;flipped=false;setPage('home');toast('Шифрлэсэн cloud нөөц сэргээгдлээ.');
    }
  }catch(error){console.error('Sural cloud sync error:',error);toast(error.message||'Cloud синк амжилтгүй боллоо.');}
  finally{const field=document.querySelector('#sync-passphrase');if(field)field.value='';}
}

root.addEventListener('click', async (e)=>{
  const pageBtn=e.target.closest('[data-page]'); if(pageBtn){setPage(pageBtn.dataset.page);return;}
  const filter=e.target.closest('[data-filter]');if(filter){libraryFilter=filter.dataset.filter;render();return;}
  const mode=e.target.closest('[data-mode]');if(mode){switchFocusMode(mode.dataset.mode);return;}
  const btn=e.target.closest('[data-action]');if(!btn)return;
  const action=btn.dataset.action, targetId=btn.dataset.id;
  switch(action){
    case'add-material':modal='add-material';render();break;
    case'add-task':modal='add-task';render();break;
    case'close-modal':modal=null;render();break;
    case'backdrop-close':if(e.target===btn){modal=null;render();}break;
    case'open-material':selectedMaterialId=targetId;modal='material-detail';render();break;
    case'edit-material':selectedMaterialId=targetId;modal='edit-material';render();break;
    case'export-backup':exportBackup();break;
    case'import-backup':document.querySelector('#backup-file')?.click();break;
    case'toggle-auth-mode':cloudAuthMode=cloudAuthMode==='signin'?'signup':'signin';render();break;
    case'cloud-upload':await cloudSync('upload');break;
    case'cloud-restore':await cloudSync('restore');break;
    case'cloud-signout':if(cloud){await cloud.auth.signOut();cloudSession=null;render();toast('Бүртгэлээс гарлаа.');}break;
    case'delete-account':{if(!cloud||!cloudSession?.user)break;if(!confirm('Sural бүртгэл, үүлэн нөөц болон энэ төхөөрөмжийн Sural мэдээллийг бүрмөсөн устгах уу? Энэ үйлдлийг буцаах боломжгүй. Урьдчилан нөөц татаж аваарай.'))break;try{try{await configureDailyStudyReminder({enabled:false});}catch{}const {error}=await cloud.functions.invoke('delete-account');if(error)throw error;await cloud.auth.signOut({scope:'local'});cloudSession=null;localStorage.removeItem(KEY);state={materials:[],cards:[],tasks:[],studyMinutes:0,studySessions:0,focusSessions:0,streak:0,goalMinutes:60,quizAttempts:[],activityDates:[],settings:{notifications:false,reminderTime:'19:00'}};persist();setPage('home');toast('Sural бүртгэл болон нөөц өгөгдөл устгагдлаа.');}catch(error){toast(error.message||'Бүртгэл устгах хүсэлт амжилтгүй боллоо.');}break;}
    case'delete-material':if(confirm('Энэ материалыг болон холбогдох картуудыг устгах уу?')){state.materials=state.materials.filter(m=>m.id!==targetId);state.cards=state.cards.filter(c=>c.materialId!==targetId);persist();modal=null;render();toast('Материал устгагдлаа.');}break;
    case'generate-material':await generateMaterial(targetId);break;
    case'generate-all':if(!state.materials.length){modal='add-material';render();}else{const unmade=state.materials.filter(m=>!countCards(m));for(const m of (unmade.length?unmade:state.materials.slice(0,1))){await generateMaterial(m.id);} }break;
    case'flip-card':flipped=!flipped;render();break;
    case'next-card':{const deckSource=selectedDeckId==='all'?state.cards:state.cards.filter(c=>c.materialId===selectedDeckId);const source=activeCardIds.length?activeCardIds.map(cid=>state.cards.find(c=>c.id===cid)).filter(Boolean):deckSource;const pool=source.filter(c=>cardIsDue(c));cardIndex=(cardIndex+1)%Math.max(pool.length,1);flipped=false;render();break;}
    case'prev-card':{const deckSource=selectedDeckId==='all'?state.cards:state.cards.filter(c=>c.materialId===selectedDeckId);const source=activeCardIds.length?activeCardIds.map(cid=>state.cards.find(c=>c.id===cid)).filter(Boolean):deckSource;const pool=source.filter(c=>cardIsDue(c));cardIndex=Math.max(0,Math.min(cardIndex-1,pool.length-1));flipped=false;render();break;}
    case'rate-card':{const deckSource=selectedDeckId==='all'?state.cards:state.cards.filter(c=>c.materialId===selectedDeckId);const source=activeCardIds.length?activeCardIds.map(cid=>state.cards.find(c=>c.id===cid)).filter(Boolean):deckSource;const queue=source.filter(c=>cardIsDue(c));const card=queue[cardIndex];if(!card)break;const rating=btn.dataset.rating;Object.assign(card,scheduleCardReview(card,rating));recordActivity();if(!activeCardIds.length)activeCardIds=queue.map(c=>c.id);activeCardIds=activeCardIds.filter(x=>x!==card.id);cardIndex=0;flipped=false;persist();render();toast(rating==='again'?'10 минутын дараа дахин давтах хуваарьт орлоо.':`Дараагийн давталт: ${dueLabel(card.dueAt)}.`);break;}
    case'reset-cards':cardIndex=0;flipped=false;activeCardIds=[];render();break;
    case'show-all-cards':{const deckSource=selectedDeckId==='all'?state.cards:state.cards.filter(c=>c.materialId===selectedDeckId);activeCardIds=dueCards(deckSource).map(c=>c.id);if(!activeCardIds.length){toast('Одоогоор давтах карт алга.');break;}cardIndex=0;flipped=false;render();break;}
    case'shuffle-cards':{const deckSource=selectedDeckId==='all'?state.cards:state.cards.filter(c=>c.materialId===selectedDeckId);const source=activeCardIds.length?activeCardIds.map(cid=>state.cards.find(c=>c.id===cid)).filter(Boolean):deckSource;let pool=source.filter(c=>cardIsDue(c)).map(c=>c.id);for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}activeCardIds=pool;cardIndex=0;flipped=false;render();break;}
    case'start-quiz':startQuiz(targetId);break;
    case'answer-quiz':if(quizAnswers[quizIndex]===undefined){quizAnswers[quizIndex]=Number(btn.dataset.index);render();}break;
    case'next-question':{if(quizIndex===quiz.length-1){const score=quiz.reduce((n,q,i)=>n+(quizAnswers[i]===q.correctIndex?1:0),0);state.quizAttempts.unshift({id:id(),materialId:quiz.materialId,score,total:quiz.length,percent:Math.round(score/quiz.length*100),completedAt:Date.now()});state.studySessions=(state.studySessions||0)+1;recordActivity();persist();}quizIndex++;render();break;}
    case'quiz-restart':quizIndex=0;quizAnswers=[];render();break;
    case'quiz-close':quiz=null;quizIndex=0;quizAnswers=[];setPage('home');break;
    case'toggle-timer':toggleFocus();break;
    case'reset-timer':if(focusRunning){clearInterval(focusInterval);focusRunning=false;focusInterval=null;}focusDeadline=null;focusSeconds=focusMode==='focus'?25*60:5*60;render();break;
    case'toggle-task':break;
    case'delete-task':state.tasks=state.tasks.filter(t=>t.id!==targetId);persist();render();break;
    case'save-goal':{const val=Number(document.querySelector('#goal-input')?.value||60);state.goalMinutes=Math.min(360,Math.max(15,val));persist();render();toast('Өдрийн зорилго хадгалагдлаа.');break;}
    case'enable-reminder':case'save-reminder':{const time=document.querySelector('#daily-reminder-time')?.value||state.settings.reminderTime||'19:00';try{await configureDailyStudyReminder({enabled:true,time});state.settings.notifications=true;state.settings.reminderTime=time;persist();render();toast(`Өдөр бүр ${time}-т сануулна.`);}catch(error){toast(error.message||'Сануулагч тохируулахад алдаа гарлаа.');}break;}
    case'disable-reminder':try{await configureDailyStudyReminder({enabled:false,time:state.settings.reminderTime});state.settings.notifications=false;persist();render();toast('Өдөр тутмын сануулга унтарлаа.');}catch(error){toast(error.message||'Сануулагч унтраахад алдаа гарлаа.');}break;
    case'clear-data':if(confirm('Бүх материал, карт, төлөвлөгөөний мэдээллийг төхөөрөмжөөс устгах уу?')){try{await configureDailyStudyReminder({enabled:false});}catch{}localStorage.removeItem(KEY);state=structuredClone(seed);persist();modal=null;setPage('home');toast('Өгөгдөл цэвэрлэгдлээ.');}break;
  }
});
root.addEventListener('change', async e=>{
  if(e.target.id==='material-file')await readSelectedFile(e.target.files?.[0]);
  if(e.target.id==='backup-file')await importBackup(e.target.files?.[0]);
  if(e.target.id==='deck-select'){const value=e.target.value;selectedDeckId=value;activeCardIds=value==='all'?[]:state.cards.filter(c=>c.materialId===value&&cardIsDue(c)).map(c=>c.id);cardIndex=0;flipped=false;render();}
  if(e.target.matches('[data-action="toggle-task"]')){const t=state.tasks.find(x=>x.id===e.target.dataset.id);if(t)t.done=e.target.checked;persist();render();}
});
root.addEventListener('submit',async e=>{
  if(e.target.id==='cloud-auth-form'){
    e.preventDefault();if(!cloud){toast('Cloud тохиргоо хийгдээгүй байна.');return;}const fd=new FormData(e.target);const email=String(fd.get('email')).trim();const password=String(fd.get('password'));
    try{const result=cloudAuthMode==='signup'?await cloud.auth.signUp({email,password}):await cloud.auth.signInWithPassword({email,password});
      if(result.error){toast(result.error.message||'Бүртгэлд алдаа гарлаа.');return;}
      cloudSession=result.data.session||null;render();toast(cloudSession?'Амжилттай нэвтэрлээ.':'И-мэйлээ баталгаажуулаад дахин нэвтэрнэ үү.');
    }catch(error){toast('Сүлжээний алдаа. Интернэт холболтоо шалгана уу.');}return;
  }
  if(e.target.id==='material-form'){
    e.preventDefault();const fd=new FormData(e.target);const material={id:id(),title:String(fd.get('title')).trim(),subject:String(fd.get('subject')||'Ерөнхий').trim(),color:fd.get('color'),text:String(fd.get('text')).trim().slice(0,60000),cards:[],quiz:[],createdAt:Date.now()};
    if(material.text.length<50){toast('Текст дор хаяж 50 тэмдэгт байх ёстой.');return;}
    const shouldGenerateAI=fd.get('generateAI')==='on';state.materials.unshift(material);persist();modal=null;render();toast('Материал амжилттай хадгалагдлаа.');
    if(shouldGenerateAI) await generateMaterial(material.id);
  }
  if(e.target.id==='edit-material-form'){
    e.preventDefault();const material=getMaterial(selectedMaterialId);if(!material)return;const fd=new FormData(e.target);const nextText=String(fd.get('text')).trim().slice(0,60000);if(nextText.length<50){toast('Текст дор хаяж 50 тэмдэгт байх ёстой.');return;}const textChanged=nextText!==material.text;material.title=String(fd.get('title')).trim();material.subject=String(fd.get('subject')||'Ерөнхий').trim();material.text=nextText;material.updatedAt=Date.now();if(textChanged){state.cards=state.cards.filter(c=>c.materialId!==material.id);material.quiz=[];material.summary='';material.aiGenerated=false;}persist();modal='material-detail';render();toast(textChanged?'Материал шинэчлэгдлээ. Хуучин картуудыг дахин үүсгээрэй.':'Материалын мэдээлэл хадгалагдлаа.');
  }
  if(e.target.id==='task-form'){
    e.preventDefault();const fd=new FormData(e.target);state.tasks.unshift({id:id(),title:String(fd.get('title')).trim(),when:fd.get('when'),tag:fd.get('tag'),done:false});persist();modal=null;render();toast('Даалгавар нэмэгдлээ.');
  }
});

registerDailyReminderOpenHandler(() => setPage('cards')).catch(() => {});

if (cloud) {
  cloud.auth.getSession().then(({data}) => { cloudSession=data.session||null; if(page==='settings') render(); }).catch(() => {});
  cloud.auth.onAuthStateChange((_event,session) => { cloudSession=session; if(page==='settings') render(); });
}
if('serviceWorker' in navigator && location.protocol.startsWith('http')) window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
render();
