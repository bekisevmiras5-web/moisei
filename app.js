const supabaseConfig = window.EGOS_SUPABASE_CONFIG || {};
const supabaseConfigReady = typeof supabaseConfig.url === 'string'
  && supabaseConfig.url.startsWith('https://')
  && !supabaseConfig.url.includes('YOUR_')
  && typeof supabaseConfig.anonKey === 'string'
  && supabaseConfig.anonKey.length > 10
  && !supabaseConfig.anonKey.includes('YOUR_');
const supabaseClient = supabaseConfigReady && window.supabase?.createClient
  ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;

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
  if (button.hasAttribute('data-add-field')) openFieldDialog();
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
  personal:{name:'Алекс Морган',email:'alex.morgan@egos.demo',city:'Кокшетау',place:'Акмолинская область',country:'Казахстан',countryCode:'KZ',latitude:53.2833,longitude:69.3833,timezone:'Asia/Almaty'},
  farm:{name:'Fieldwork Studio',email:'team@fieldwork.demo',city:'Астана',place:'Астана',country:'Казахстан',countryCode:'KZ',latitude:51.1694,longitude:71.4491,timezone:'Asia/Almaty'},
  lab:{name:'EGOS Research',email:'lab@egos.demo',city:'Алматы',place:'Алматинская область',country:'Казахстан',countryCode:'KZ',latitude:43.2389,longitude:76.8897,timezone:'Asia/Almaty'}
};
const savedDemoProfiles = JSON.parse(localStorage.getItem('egos-demo-profiles') || '{}');
function accountInitials(name) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return parts.length > 1
    ? parts.slice(0, 2).map(part => Array.from(part)[0]).join('').toUpperCase()
    : Array.from(name.trim()).slice(0, 2).join('').toUpperCase();
}
Object.keys(demoAccounts).forEach(id => {
  const saved = savedDemoProfiles[id];
  if (saved) {
    demoAccounts[id].name = saved.name || demoAccounts[id].name;
    demoAccounts[id].email = saved.email || demoAccounts[id].email;
    demoAccounts[id].city = saved.city || demoAccounts[id].city;
    demoAccounts[id].place = saved.place || demoAccounts[id].place;
    demoAccounts[id].country = saved.country || demoAccounts[id].country;
    demoAccounts[id].countryCode = saved.countryCode || demoAccounts[id].countryCode;
    demoAccounts[id].latitude = Number.isFinite(saved.latitude) ? saved.latitude : null;
    demoAccounts[id].longitude = Number.isFinite(saved.longitude) ? saved.longitude : null;
    demoAccounts[id].timezone = saved.timezone || demoAccounts[id].timezone;
  }
  demoAccounts[id].initials = accountInitials(demoAccounts[id].name);
});
let activeDemoAccount = localStorage.getItem('egos-demo-account') || 'personal';
const switchList = document.getElementById('accountSwitchList');
document.getElementById('switchAccountButton')?.addEventListener('click',()=>{if(switchList)switchList.hidden=!switchList.hidden;});
document.getElementById('switchBack')?.addEventListener('click',()=>{if(switchList)switchList.hidden=true;});
function selectDemoAccount(id, announce=true){
  const account=demoAccounts[id]; if(!account)return;
  activeDemoAccount=id;
  localStorage.setItem('egos-demo-account',id);
  document.querySelector('.account-identity strong').textContent=account.name;
  document.querySelector('.account-identity small').textContent=account.email;
  document.getElementById('accountLocation').textContent=[account.city,account.place,account.country].filter(Boolean).join(' · ');
  document.querySelector('.account-avatar-large').childNodes[0].textContent=account.initials;
  document.querySelector('.account-trigger .avatar').textContent=account.initials;
  document.querySelectorAll('.switch-account-option').forEach(option=>{
    const optionAccount=demoAccounts[option.dataset.switchId];
    option.classList.toggle('active',option.dataset.switchId===id);
    if(optionAccount){
      option.querySelector('b').textContent=optionAccount.name;
      option.querySelector('small').textContent=optionAccount.email;
      option.querySelector(':scope > span:first-child').textContent=optionAccount.initials;
    }
  });
  if(switchList)switchList.hidden=true;
  if(announce) showAccountNotice(`Переключено на ${account.name} · демо`);
}
document.querySelectorAll('.switch-account-option').forEach(option=>option.addEventListener('click',()=>{
  selectDemoAccount(option.dataset.switchId);
  loadLocationData(demoAccounts[option.dataset.switchId]);
  loadFieldData();
}));
selectDemoAccount(activeDemoAccount, false);
const profileDialog = document.getElementById('profileDialog');
const profileForm = document.getElementById('profileForm');
const profileError = document.getElementById('profileError');
const profileCity = document.getElementById('profileCity');
const profilePlace = document.getElementById('profilePlace');
const citySuggestions = document.getElementById('citySuggestions');
const citySearchStatus = document.getElementById('citySearchStatus');
const countryDisplayNames = new Intl.DisplayNames(['ru'], {type:'region'});
const kazakhstanRegions = [
  {id:'12510143',name:'Абайская область',aliases:['Абайская область','Abayskaya Oblast’']},
  {id:'1518003',name:'Акмолинская область',aliases:['Акмолинская область','Akmolinskaya Oblast’']},
  {id:'610688',name:'Актюбинская область',aliases:['Актюбинская Область','Актюбинская область','Aqtobinskaya Oblast’']},
  {id:'1537162',name:'Алматинская область',aliases:['Алматинская Область','Алматинская область','Almatinskaya Oblast’']},
  {id:'609862',name:'Атырауская область',aliases:['Атырауская Область','Атырауская область','Atyrauskaya Oblast’']},
  {id:'607847',name:'Западно-Казахстанская область',aliases:['Западно-Казахстанская область','Zapadno-Kazakhstanskaya Oblast’']},
  {id:'1524444',name:'Жамбылская область',aliases:['Жамбылская область','Zhambylskaya Oblast’']},
  {id:'12510144',name:'Жетысуская область',aliases:['Жетысуская область','Zhetysuskaia Oblast’']},
  {id:'1523401',name:'Карагандинская область',aliases:['Карагандинская область','Karagandinskaya Oblast’']},
  {id:'1521671',name:'Костанайская область',aliases:['Костанайская область','Kostanayskaya Oblast’']},
  {id:'1521406',name:'Кызылординская область',aliases:['Кызылординская область','Kyzylordinskaya Oblast’']},
  {id:'608879',name:'Мангистауская область',aliases:['Мангистауская область','Mangistauskaya Oblast’']},
  {id:'1520239',name:'Павлодарская область',aliases:['Павлодарская область','Pavlodarskaya Oblast’']},
  {id:'1519367',name:'Северо-Казахстанская область',aliases:['Северо-Казахстанская область','Severo-Kazakhstanskaya Oblast’']},
  {id:'1524787',name:'Туркестанская область',aliases:['Туркестанская область','Turkestanskaya Oblast’']},
  {id:'12510145',name:'Улытауская область',aliases:['Улытауская область','Улытауская Область','Ulytauskaya Oblast’']},
  {id:'1517381',name:'Восточно-Казахстанская область',aliases:['Восточно-Казахстанская область','Vostochno-Kazakhstanskaya Oblast’']},
  {id:'1538317',name:'Астана',aliases:['Астана']},
  {id:'1526395',name:'Алматы',aliases:['Алматы']},
  {id:'1537272',name:'Шымкент',aliases:['Шымкент']}
];
let selectedLocation = null;
let citySearchTimer = null;
let citySearchController = null;
let weatherController = null;
let analyticsController = null;
let analyticsClimateData = null;
let analyticsClimateLocation = null;

function countryName(code) {
  return countryDisplayNames.of(code) || code;
}

function regionIdForName(name) {
  const normalizedName = name?.trim().toLocaleLowerCase('ru');
  return kazakhstanRegions.find(region => region.aliases.some(alias => alias.toLocaleLowerCase('ru') === normalizedName))?.id || '';
}

profilePlace.replaceChildren(new Option('Сначала выберите регион', ''));
kazakhstanRegions
  .slice()
  .sort((first, second) => first.name.localeCompare(second.name, 'ru'))
  .forEach(region => profilePlace.add(new Option(region.name, region.id)));
profilePlace.addEventListener('change', () => {
  selectedLocation = null;
  profileCity.value = '';
  profileCity.disabled = !profilePlace.value;
  profileCity.placeholder = profilePlace.value ? 'Начните вводить название' : 'Сначала выберите регион';
  citySuggestions.replaceChildren();
  citySuggestions.hidden = true;
  profileCity.setAttribute('aria-expanded', 'false');
  citySearchStatus.textContent = profilePlace.value ? 'Введите название города.' : 'Сначала выберите регион.';
  if (citySearchController) citySearchController.abort();
});
const authDialog = document.getElementById('authDialog');
const authForm = document.getElementById('authForm');
const authMessage = document.getElementById('authMessage');
const authNameField = document.getElementById('authNameField');
const authNameInput = document.getElementById('authName');
const authSubmit = document.getElementById('authSubmit');
let supabaseUser = null;
let supabaseProfile = null;
let authMode = 'signin';
let profileLoadUserId = null;

function getSupabaseProfileErrorMessage(error) {
  const message = error?.message || '';
  if (/schema cache/i.test(message) && /profiles/i.test(message)) {
    return 'Таблица или поля профиля не найдены в Supabase. Выполните весь файл supabase/schema.sql в SQL Editor, затем обновите страницу.';
  }
  return message || 'ошибка Supabase';
}

function syncAuthMenu() {
  const authenticated = Boolean(supabaseUser);
  const authMenuButton = document.getElementById('authMenuButton');
  const accountPlan = document.querySelector('.account-plan');
  if (authMenuButton) authMenuButton.hidden = !supabaseClient || authenticated;
  document.getElementById('switchAccountButton').hidden = Boolean(supabaseClient && authenticated);
  document.getElementById('signOutButton').hidden = Boolean(supabaseClient && !authenticated);
  if (authenticated && switchList) switchList.hidden = true;
  const footerMode = document.querySelector('#accountMenuFooter span');
  if (footerMode) footerMode.textContent = authenticated ? 'SUPABASE' : 'ДЕМО-РЕЖИМ';
  if (accountPlan) accountPlan.textContent = authenticated ? 'SUPABASE · АККАУНТ' : 'DEMO · Управляющий';
}

function renderSupabaseProfile() {
  if (!supabaseUser) return;
  const fullName = supabaseProfile?.full_name || supabaseUser.user_metadata?.full_name || 'Профиль EGOS';
  const initials = accountInitials(fullName);
  document.querySelector('.account-identity strong').textContent = fullName;
  document.querySelector('.account-identity small').textContent = supabaseUser.email || '';
  document.getElementById('accountLocation').textContent = [supabaseProfile?.city, supabaseProfile?.place, supabaseProfile?.country].filter(Boolean).join(' · ') || 'Добавьте город и регион';
  document.querySelector('.account-avatar-large').childNodes[0].textContent = initials;
  document.querySelector('.account-trigger .avatar').textContent = initials;
  syncAuthMenu();
}

async function loadSupabaseProfile(user) {
  if (profileLoadUserId === user.id) return;
  profileLoadUserId = user.id;
  try {
    const {data, error} = await supabaseClient
      .from('profiles')
      .select('full_name, city, place, country, country_code, latitude, longitude, timezone')
      .eq('id', user.id)
      .maybeSingle();
    if (error) throw error;
    if (data) {
      supabaseProfile = data;
    } else {
      const initialProfile = {
        id: user.id,
        full_name: user.user_metadata?.full_name || '',
        city: '',
        place: '',
        country: '',
        country_code: '',
        latitude: null,
        longitude: null,
        timezone: null
      };
      const {data:createdProfile, error:createError} = await supabaseClient
        .from('profiles')
        .upsert(initialProfile, {onConflict:'id'})
        .select('full_name, city, place, country, country_code, latitude, longitude, timezone')
        .single();
      if (createError) throw createError;
      supabaseProfile = createdProfile;
    }
    renderSupabaseProfile();
    loadLocationData(supabaseProfile);
    renderTodayFieldActivities();
  } catch (error) {
    profileLoadUserId = null;
    console.error('Unable to load the Supabase profile.', error);
    showAccountNotice(`Не удалось загрузить профиль: ${getSupabaseProfileErrorMessage(error)}`);
  }
}

function openAuthDialog() {
  if (!supabaseClient) {
    showAccountNotice(supabaseConfigReady
      ? 'Не загрузилась библиотека Supabase. Обновите страницу и проверьте подключение к интернету.'
      : 'Сначала добавьте URL проекта и публичный ключ в supabase-config.js.');
    return;
  }
  closeAccountMenu();
  authMessage.textContent = '';
  authDialog.showModal();
}

function setAuthMode(mode) {
  authMode = mode;
  const signingUp = mode === 'signup';
  authNameField.hidden = !signingUp;
  authNameInput.required = signingUp;
  document.getElementById('authPassword').autocomplete = signingUp ? 'new-password' : 'current-password';
  document.getElementById('authDialogTitle').textContent = signingUp ? 'Создать аккаунт' : 'Вход';
  document.getElementById('authIntro').textContent = signingUp
    ? 'Создайте аккаунт, чтобы сохранять профиль в Supabase.'
    : 'Войдите, чтобы синхронизировать профиль с Supabase.';
  authSubmit.textContent = signingUp ? 'Зарегистрироваться' : 'Войти';
  document.getElementById('authModeToggle').textContent = signingUp ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Создать';
  authMessage.textContent = '';
}

function restoreDemoAccount() {
  supabaseUser = null;
  supabaseProfile = null;
  profileLoadUserId = null;
  selectDemoAccount(activeDemoAccount, false);
  syncAuthMenu();
  loadLocationData(demoAccounts[activeDemoAccount]);
  loadFieldData();
}

if (supabaseClient) {
  syncAuthMenu();
  supabaseClient.auth.onAuthStateChange((event, session) => {
    window.setTimeout(() => {
      if (session?.user) {
        const newUser = supabaseUser?.id !== session.user.id;
        supabaseUser = session.user;
        if (newUser) {
          supabaseProfile = null;
          profileLoadUserId = null;
        }
        renderSupabaseProfile();
        loadFieldData();
        if (newUser || !supabaseProfile) loadSupabaseProfile(session.user);
        if (event === 'SIGNED_IN' && authDialog.open) authDialog.close();
      } else {
        restoreDemoAccount();
      }
    }, 0);
  });
} else {
  syncAuthMenu();
  if (supabaseConfigReady) console.error('Supabase SDK did not load; check the CDN connection.');
}

document.getElementById('authMenuButton')?.addEventListener('click', openAuthDialog);
document.getElementById('authClose')?.addEventListener('click', () => authDialog.close());
document.getElementById('authModeToggle')?.addEventListener('click', () => setAuthMode(authMode === 'signin' ? 'signup' : 'signin'));
authDialog?.addEventListener('click', event => { if (event.target === authDialog) authDialog.close(); });
authForm?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!supabaseClient || !authForm.reportValidity()) return;
  const email = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  authSubmit.disabled = true;
  authMessage.textContent = 'Подключаемся к Supabase…';
  try {
    if (authMode === 'signup') {
      const {data, error} = await supabaseClient.auth.signUp({
        email,
        password,
        options: {data:{full_name:authNameInput.value.trim()}}
      });
      if (error) throw error;
      if (data.session) {
        authDialog.close();
        showAccountNotice('Аккаунт создан. Профиль синхронизируется с Supabase.');
      } else {
        authMessage.textContent = 'Аккаунт создан. Проверьте почту и подтвердите адрес, затем войдите.';
      }
    } else {
      const {error} = await supabaseClient.auth.signInWithPassword({email,password});
      if (error) throw error;
      authDialog.close();
      showAccountNotice('Вы вошли. Загружаем профиль из Supabase.');
    }
  } catch (error) {
    console.error('Supabase authentication failed.', error);
    authMessage.textContent = error.message || 'Не удалось выполнить запрос Supabase. Проверьте настройки проекта.';
  } finally {
    authSubmit.disabled = false;
  }
});

function getStoredLocation(account) {
  const countryCode = account.countryCode || account.country_code || (account.country === 'Казахстан' ? 'KZ' : '');
  const latitude = account.latitude;
  const longitude = account.longitude;
  if (!account.city || !countryCode || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    name:account.city,
    country:account.country || countryName(countryCode),
    countryCode:'KZ',
    admin1:account.place || '',
    admin1Id:regionIdForName(account.place),
    latitude,
    longitude,
    timezone:account.timezone || 'auto'
  };
}

async function searchCities(query) {
  if (!profilePlace.value) {
    citySearchStatus.textContent = 'Сначала выберите регион.';
    return;
  }
  const controller = new AbortController();
  citySearchController = controller;
  citySearchStatus.textContent = 'Ищем города…';
  citySuggestions.replaceChildren();
  citySuggestions.hidden = true;
  profileCity.setAttribute('aria-expanded', 'false');
  const params = new URLSearchParams({
    name:query,
    count:'100',
    language:'ru',
    format:'json',
    countryCode:'KZ'
  });
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {signal:controller.signal});
    if (!response.ok) throw new Error(`Open-Meteo returned HTTP ${response.status}`);
    const data = await response.json();
    if (controller.signal.aborted || query !== profileCity.value.trim()) return;
    const results = (data.results || []).filter(result =>
      result.country_code === 'KZ' && String(result.admin1_id || '') === profilePlace.value
    );
    if (!results.length) {
      citySearchStatus.textContent = `Города не найдены в регионе «${profilePlace.selectedOptions[0].textContent}».`;
      return;
    }
    results.forEach(result => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'city-suggestion';
      option.setAttribute('role', 'option');
      option.textContent = [result.name, result.admin1].filter(Boolean).join(' · ');
      option.addEventListener('click', () => {
        selectedLocation = {
          name:result.name,
          country:result.country || countryName('KZ'),
          countryCode:'KZ',
          admin1:result.admin1 || '',
          admin1Id:String(result.admin1_id || ''),
          latitude:result.latitude,
          longitude:result.longitude,
          timezone:result.timezone || 'auto'
        };
        profileCity.value = result.name;
        citySuggestions.replaceChildren();
        citySuggestions.hidden = true;
        profileCity.setAttribute('aria-expanded', 'false');
        citySearchStatus.textContent = 'Город выбран из списка Open-Meteo.';
      });
      citySuggestions.append(option);
    });
    citySuggestions.hidden = false;
    profileCity.setAttribute('aria-expanded', 'true');
    citySearchStatus.textContent = 'Выберите подходящий город из списка.';
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Open-Meteo city search failed.', error);
    citySearchStatus.textContent = 'Не удалось загрузить список городов. Проверьте подключение и попробуйте ещё раз.';
  }
}

profileCity.addEventListener('input', () => {
  selectedLocation = null;
  if (citySearchTimer) window.clearTimeout(citySearchTimer);
  if (citySearchController) citySearchController.abort();
  const query = profileCity.value.trim();
  citySuggestions.replaceChildren();
  citySuggestions.hidden = true;
  profileCity.setAttribute('aria-expanded', 'false');
  if (!profilePlace.value) {
    citySearchStatus.textContent = 'Сначала выберите регион.';
    return;
  }
  if (query.length < 2) {
    citySearchStatus.textContent = 'Введите не менее двух символов.';
    return;
  }
  citySearchStatus.textContent = 'Подготовка поиска…';
  citySearchTimer = window.setTimeout(() => searchCities(query), 300);
});
profileCity.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    citySuggestions.hidden = true;
    profileCity.setAttribute('aria-expanded', 'false');
  }
});

function openProfileDialog() {
  if (supabaseConfigReady && !supabaseClient) {
    openAuthDialog();
    return;
  }
  if (supabaseClient && !supabaseUser) {
    setAuthMode('signin');
    openAuthDialog();
    return;
  }
  const account = supabaseUser
    ? {name:supabaseProfile?.full_name || supabaseUser.user_metadata?.full_name || '',email:supabaseUser.email || '',city:supabaseProfile?.city || '',place:supabaseProfile?.place || '',country:supabaseProfile?.country || '',countryCode:supabaseProfile?.country_code || '',latitude:supabaseProfile?.latitude,longitude:supabaseProfile?.longitude,timezone:supabaseProfile?.timezone}
    : demoAccounts[activeDemoAccount];
  if(!account || !profileDialog)return;
  document.getElementById('profileName').value=account.name;
  document.getElementById('profileEmail').value=account.email;
  const storedLocation=getStoredLocation(account);
  const regionId=regionIdForName(account.place) || storedLocation?.admin1Id || '';
  profilePlace.value=regionId;
  profileCity.value=account.city;
  profileCity.disabled=!regionId;
  profileCity.placeholder=regionId ? 'Начните вводить название' : 'Сначала выберите регион';
  selectedLocation=storedLocation?.admin1Id === regionId ? storedLocation : null;
  citySuggestions.replaceChildren();
  citySuggestions.hidden=true;
  citySearchStatus.textContent=selectedLocation ? 'Сохранённый город выбран.' : regionId ? 'Введите название города.' : 'Сначала выберите регион.';
  if (!selectedLocation && account.city && regionId) searchCities(account.city);
  profileError.hidden=true;
  closeAccountMenu();
  profileDialog.showModal();
}
document.getElementById('editProfileButton')?.addEventListener('click',openProfileDialog);
document.getElementById('profileClose')?.addEventListener('click',()=>profileDialog.close());
document.getElementById('profileCancel')?.addEventListener('click',()=>profileDialog.close());
profileDialog?.addEventListener('click',event=>{if(event.target===profileDialog)profileDialog.close();});
profileForm?.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!profileForm.reportValidity())return;
  if(!selectedLocation || selectedLocation.name !== profileCity.value.trim() || selectedLocation.countryCode !== 'KZ' || selectedLocation.admin1Id !== profilePlace.value){
    profileError.textContent='Выберите регион и город из списка подсказок, чтобы сохранить координаты.';
    profileError.hidden=false;
    profileCity.focus();
    if (profileCity.value.trim().length >= 2 && profilePlace.value) searchCities(profileCity.value.trim());
    return;
  }
  const updated={
    name:document.getElementById('profileName').value.trim(),
    email:document.getElementById('profileEmail').value.trim(),
    city:selectedLocation.name,
    place:profilePlace.selectedOptions[0].textContent.trim(),
    country:'Казахстан',
    countryCode:'KZ',
    latitude:selectedLocation.latitude,
    longitude:selectedLocation.longitude,
    timezone:selectedLocation.timezone
  };
  if(supabaseClient && supabaseUser){
    profileError.hidden=true;
    let profileSaved=false;
    try{
      const profileUpdate={id:supabaseUser.id,full_name:updated.name,city:updated.city,place:updated.place,country:updated.country,country_code:updated.countryCode,latitude:updated.latitude,longitude:updated.longitude,timezone:updated.timezone,updated_at:new Date().toISOString()};
      const {data,error}=await supabaseClient
        .from('profiles')
        .upsert(profileUpdate,{onConflict:'id'})
        .select('full_name, city, place, country, country_code, latitude, longitude, timezone')
        .single();
      if(error)throw error;
      supabaseProfile=data;
      profileSaved=true;
      let emailNeedsConfirmation=false;
      if(updated.email.toLowerCase()!==(supabaseUser.email || '').toLowerCase()){
        const {data:userData,error:emailError}=await supabaseClient.auth.updateUser({email:updated.email});
        if(emailError)throw emailError;
        if(userData.user)supabaseUser=userData.user;
        emailNeedsConfirmation=true;
      }
      renderSupabaseProfile();
      profileDialog.close();
      loadLocationData(updated);
      renderTodayFieldActivities();
      showAccountNotice(emailNeedsConfirmation
        ? 'Профиль сохранён. Подтвердите новый email по ссылке из письма.'
        : 'Профиль сохранён в Supabase.');
    }catch(error){
      console.error('Unable to save the Supabase profile.',error);
      const errorMessage=getSupabaseProfileErrorMessage(error);
      profileError.textContent=profileSaved
        ? `Профиль сохранён, но email не обновлён: ${errorMessage}`
        : `Не удалось сохранить данные: ${errorMessage}`;
      profileError.hidden=false;
    }
    return;
  }
  const profilesToSave={...savedDemoProfiles,[activeDemoAccount]:updated};
  try{
    localStorage.setItem('egos-demo-profiles',JSON.stringify(profilesToSave));
  }catch(error){
    console.error('Unable to save the EGOS profile.',error);
    profileError.textContent='Не удалось сохранить профиль в этом браузере. Проверьте доступное место и настройки хранилища.';
    profileError.hidden=false;
    return;
  }
  Object.assign(savedDemoProfiles[activeDemoAccount]||(savedDemoProfiles[activeDemoAccount]={}),updated);
  Object.assign(demoAccounts[activeDemoAccount],updated,{initials:accountInitials(updated.name)});
  selectDemoAccount(activeDemoAccount,false);
  profileDialog.close();
  loadLocationData(updated);
  renderTodayFieldActivities();
  showAccountNotice('Профиль сохранён в этом браузере.');
});

function describeWeather(code) {
  const descriptions = {
    0:'Ясно',1:'Преимущественно ясно',2:'Переменная облачность',3:'Пасмурно',
    45:'Туман',48:'Изморозь и туман',51:'Лёгкая морось',53:'Морось',55:'Сильная морось',
    56:'Ледяная морось',57:'Сильная ледяная морось',61:'Небольшой дождь',63:'Дождь',
    65:'Сильный дождь',66:'Ледяной дождь',67:'Сильный ледяной дождь',71:'Небольшой снег',
    73:'Снег',75:'Сильный снег',77:'Снежные зёрна',80:'Небольшие ливни',81:'Ливни',
    82:'Сильные ливни',85:'Снегопад',86:'Сильный снегопад',95:'Гроза',
    96:'Гроза с градом',99:'Сильная гроза с градом'
  };
  return descriptions[code] || 'Переменная погода';
}

function weatherSymbol(code, isDay) {
  if (code === 0) return [isDay ? '☀' : '☾', ''];
  if (code === 1 || code === 2) return [isDay ? '☀' : '☾', '☁'];
  if (code === 3 || code === 45 || code === 48) return ['☁', ''];
  if ([51,53,55,56,57,61,63,65,66,67,80,81,82].includes(code)) return ['🌧', ''];
  if ([71,73,75,77,85,86].includes(code)) return ['❄', ''];
  if ([95,96,99].includes(code)) return ['⛈', ''];
  return ['☁', ''];
}

function setWeatherIcon(iconId, cloudId, code, isDay) {
  const [mainIcon, cloudIcon] = weatherSymbol(code, isDay);
  const icon = document.getElementById(iconId);
  const cloud = document.getElementById(cloudId);
  if (icon?.firstChild) icon.firstChild.textContent = mainIcon;
  if (cloud) cloud.textContent = cloudIcon;
}

function setWeatherLocation(location) {
  const title = [location.city || location.name, location.country].filter(Boolean).join(', ');
  const overviewLocation = document.getElementById('overviewWeatherLocation');
  const pageLocation = document.getElementById('weatherLocationPill');
  if (title) {
    if (overviewLocation) overviewLocation.textContent = title;
    if (pageLocation) pageLocation.textContent = `⌖ ${title}`;
  } else {
    if (overviewLocation) overviewLocation.textContent = 'Город не выбран';
    if (pageLocation) pageLocation.textContent = '⌖ Город не выбран';
  }
}

function setWeatherStatus(message) {
  document.getElementById('weatherStatusOverview').textContent = message;
  document.getElementById('weatherStatusPage').textContent = message;
}

async function resolveWeatherCoordinates(location, signal) {
  const hasCoordinates = location.latitude !== null && location.latitude !== undefined && location.latitude !== ''
    && location.longitude !== null && location.longitude !== undefined && location.longitude !== '';
  const latitude = Number(location.latitude);
  const longitude = Number(location.longitude);
  if (hasCoordinates && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
    && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180) {
    return {latitude, longitude};
  }
  const city = location.city || location.name;
  if (!city) throw new Error('В профиле не указан город.');
  const params = new URLSearchParams({
    name:[city, location.country || location.place].filter(Boolean).join(', '),
    count:'1',
    language:'ru',
    format:'json'
  });
  const countryCode = location.countryCode || location.country_code;
  if (countryCode) params.set('countryCode', countryCode);
  const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {signal});
  if (!response.ok) throw new Error(`Open-Meteo geocoding returned HTTP ${response.status}`);
  const data = await response.json();
  const result = data.results?.[0];
  if (!result) throw new Error('Open-Meteo не нашёл координаты города из профиля.');
  return {latitude:result.latitude, longitude:result.longitude};
}

function renderWeatherForecast(data, location) {
  const current = data.current;
  const daily = data.daily;
  if (!current || !daily?.time?.length) throw new Error('Ответ Open-Meteo не содержит текущую погоду или прогноз.');
  const temperature = Math.round(current.temperature_2m);
  const feelsLike = Math.round(current.apparent_temperature);
  const humidity = Math.round(current.relative_humidity_2m);
  const wind = Math.round(current.wind_speed_10m);
  const code = Number(current.weather_code);
  const isDay = Number(current.is_day) === 1;
  const description = describeWeather(code);
  const rainChance = daily.precipitation_probability_max?.[0];
  document.getElementById('overviewTemperature').textContent = temperature;
  document.getElementById('overviewWeatherDescription').textContent = description;
  document.getElementById('overviewFeelsLike').textContent = feelsLike;
  document.getElementById('overviewWind').textContent = wind;
  document.getElementById('overviewHumidity').textContent = humidity;
  document.getElementById('overviewRainChance').textContent = Number.isFinite(rainChance) ? Math.round(rainChance) : '—';
  document.getElementById('weatherPageTemperature').textContent = temperature;
  document.getElementById('weatherPageDescription').textContent = description;
  document.getElementById('weatherPageSummary').textContent = `Текущая погода в ${location.city || location.name || 'выбранном городе'}.`;
  document.getElementById('weatherPageFeelsLike').textContent = feelsLike;
  document.getElementById('weatherPageWind').textContent = wind;
  document.getElementById('weatherPageHumidity').textContent = humidity;
  const date = new Date(`${daily.time[0]}T12:00:00`);
  document.getElementById('weatherPageDate').textContent = new Intl.DateTimeFormat('ru-RU', {
    weekday:'long', day:'numeric', month:'long'
  }).format(date).toLocaleUpperCase('ru-RU');
  setWeatherIcon('overviewWeatherIcon', 'overviewWeatherIconCloud', code, isDay);
  setWeatherIcon('weatherPageIcon', 'weatherPageIconCloud', code, isDay);
  daily.time.slice(0, 5).forEach((day, index) => {
    const dayDate = new Date(`${day}T12:00:00`);
    const dayCode = Number(daily.weather_code[index]);
    const dayRain = daily.precipitation_probability_max?.[index];
    document.getElementById(`forecastDay${index}`).textContent = index === 0
      ? 'СЕГОДНЯ'
      : new Intl.DateTimeFormat('ru-RU', {weekday:'short'}).format(dayDate).replace('.', '').toLocaleUpperCase('ru-RU');
    document.getElementById(`forecastIcon${index}`).textContent = weatherSymbol(dayCode, 1)[0];
    document.getElementById(`forecastHigh${index}`).textContent = `${Math.round(daily.temperature_2m_max[index])}°`;
    document.getElementById(`forecastLow${index}`).textContent = `${Math.round(daily.temperature_2m_min[index])}°`;
    document.getElementById(`forecastRain${index}`).textContent = Number.isFinite(dayRain) ? `Осадки ${Math.round(dayRain)}%` : 'Осадки —';
  });
}

async function loadWeatherForLocation(location) {
  if (weatherController) weatherController.abort();
  const controller = new AbortController();
  weatherController = controller;
  setWeatherLocation(location || {});
  const city = location?.city || location?.name;
  if (!city) {
    setWeatherStatus('Укажите город в профиле, чтобы загрузить погоду.');
    document.getElementById('overviewWeatherDescription').textContent = 'Город не выбран';
    document.getElementById('weatherPageDescription').textContent = 'Город не выбран';
    return;
  }
  setWeatherStatus('Open-Meteo · загружаем текущую погоду и прогноз…');
  try {
    const coordinates = await resolveWeatherCoordinates(location, controller.signal);
    const params = new URLSearchParams({
      latitude:String(coordinates.latitude),
      longitude:String(coordinates.longitude),
      current:'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
      daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
      timezone:location.timezone || 'auto',
      forecast_days:'5',
      wind_speed_unit:'kmh'
    });
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, {signal:controller.signal});
    if (!response.ok) throw new Error(`Open-Meteo returned HTTP ${response.status}`);
    const data = await response.json();
    if (controller.signal.aborted) return;
    renderWeatherForecast(data, location);
    const updatedAt = new Intl.DateTimeFormat('ru-RU', {hour:'2-digit', minute:'2-digit'}).format(new Date());
    setWeatherStatus(`Open-Meteo · данные обновлены в ${updatedAt}`);
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Unable to load Open-Meteo weather.', error);
    document.getElementById('overviewWeatherDescription').textContent = 'Погода временно недоступна';
    document.getElementById('weatherPageDescription').textContent = 'Погода временно недоступна';
    document.getElementById('weatherPageSummary').textContent = 'Не удалось получить текущие условия и прогноз.';
    setWeatherStatus('Не удалось загрузить данные Open-Meteo. Проверьте подключение и повторите попытку.');
  }
}

function loadLocationData(location) {
  loadWeatherForLocation(location);
  loadClimateAnalytics(location);
}

function isoDateAtLocation(timezone) {
  const options = {year:'numeric', month:'2-digit', day:'2-digit'};
  if (timezone && timezone !== 'auto') options.timeZone = timezone;
  let parts;
  try {
    parts = new Intl.DateTimeFormat('en-CA', options).formatToParts(new Date());
  } catch (error) {
    console.warn('Invalid profile timezone; using the browser timezone for climate dates.', error);
    delete options.timeZone;
    parts = new Intl.DateTimeFormat('en-CA', options).formatToParts(new Date());
  }
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function addIsoDays(date, amount) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

function climateDateLabel(date) {
  return new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'short', timeZone:'UTC'})
    .format(new Date(`${date}T12:00:00Z`))
    .replace('.', '');
}

function createClimateSvgElement(name, attributes) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', name);
  Object.entries(attributes).forEach(([attribute, value]) => element.setAttribute(attribute, String(value)));
  return element;
}

function setClimateChartLocation(location) {
  const title = [location?.city || location?.name, location?.country].filter(Boolean).join(', ');
  document.getElementById('analyticsLocation').textContent = title || 'Город не выбран';
}

function renderClimateTemperatureChart(days) {
  const svg = document.getElementById('climateTemperatureChart');
  svg.replaceChildren();
  const width = 900, height = 250, left = 43, right = 16, top = 18, bottom = 34;
  const chartWidth = width - left - right, chartHeight = height - top - bottom;
  const minimum = Math.floor(Math.min(...days.map(day => day.minimum))) - 1;
  const maximum = Math.ceil(Math.max(...days.map(day => day.maximum))) + 1;
  const temperatureRange = Math.max(1, maximum - minimum);
  const x = index => left + index * chartWidth / Math.max(1, days.length - 1);
  const y = value => top + (maximum - value) * chartHeight / temperatureRange;
  for (let tick = 0; tick <= 4; tick += 1) {
    const value = maximum - temperatureRange * tick / 4;
    const lineY = top + chartHeight * tick / 4;
    svg.append(createClimateSvgElement('line', {x1:left, y1:lineY, x2:width - right, y2:lineY, class:'climate-gridline'}));
    const label = createClimateSvgElement('text', {x:left - 8, y:lineY + 3, 'text-anchor':'end', class:'climate-axis-label'});
    label.textContent = Math.round(value);
    svg.append(label);
  }
  const maximumPoints = days.map((day, index) => `${index ? 'L' : 'M'} ${x(index).toFixed(1)} ${y(day.maximum).toFixed(1)}`).join(' ');
  const minimumPoints = days.map((day, index) => `${index ? 'L' : 'M'} ${x(index).toFixed(1)} ${y(day.minimum).toFixed(1)}`).join(' ');
  const areaPath = `${maximumPoints} ${days.slice().reverse().map((day, reverseIndex) => {
    const index = days.length - 1 - reverseIndex;
    return `L ${x(index).toFixed(1)} ${y(day.minimum).toFixed(1)}`;
  }).join(' ')} Z`;
  svg.append(createClimateSvgElement('path', {d:areaPath, class:'climate-temperature-area'}));
  svg.append(createClimateSvgElement('path', {d:maximumPoints, class:'climate-temperature-max'}));
  svg.append(createClimateSvgElement('path', {d:minimumPoints, class:'climate-temperature-min'}));
  days.forEach((day, index) => {
    const maximumPoint = createClimateSvgElement('circle', {cx:x(index), cy:y(day.maximum), r:2.5, class:'climate-temperature-max-point'});
    const maximumTitle = createClimateSvgElement('title', {});
    maximumTitle.textContent = `${climateDateLabel(day.date)} · максимум ${day.maximum.toFixed(1)} °C`;
    maximumPoint.append(maximumTitle);
    svg.append(maximumPoint);
    const minimumPoint = createClimateSvgElement('circle', {cx:x(index), cy:y(day.minimum), r:2.5, class:'climate-temperature-min-point'});
    const minimumTitle = createClimateSvgElement('title', {});
    minimumTitle.textContent = `${climateDateLabel(day.date)} · минимум ${day.minimum.toFixed(1)} °C`;
    minimumPoint.append(minimumTitle);
    svg.append(minimumPoint);
  });
  const labelIndexes = [...new Set([0, Math.round((days.length - 1) / 5), Math.round((days.length - 1) * 2 / 5), Math.round((days.length - 1) * 3 / 5), Math.round((days.length - 1) * 4 / 5), days.length - 1])];
  labelIndexes.forEach(index => {
    const label = createClimateSvgElement('text', {x:x(index), y:height - 7, 'text-anchor':'middle', class:'climate-axis-label'});
    label.textContent = climateDateLabel(days[index].date);
    svg.append(label);
  });
}

function renderClimatePrecipitationChart(days) {
  const svg = document.getElementById('climatePrecipitationChart');
  svg.replaceChildren();
  const width = 900, height = 250, left = 43, right = 16, top = 18, bottom = 34;
  const chartWidth = width - left - right, chartHeight = height - top - bottom;
  const maximum = Math.max(1, Math.ceil(Math.max(...days.map(day => day.precipitation))));
  const x = index => left + index * chartWidth / days.length;
  for (let tick = 0; tick <= 4; tick += 1) {
    const value = maximum * (1 - tick / 4);
    const lineY = top + chartHeight * tick / 4;
    svg.append(createClimateSvgElement('line', {x1:left, y1:lineY, x2:width - right, y2:lineY, class:'climate-gridline'}));
    const label = createClimateSvgElement('text', {x:left - 8, y:lineY + 3, 'text-anchor':'end', class:'climate-axis-label'});
    label.textContent = value.toFixed(value < 1 ? 1 : 0);
    svg.append(label);
  }
  const slot = chartWidth / days.length;
  const barWidth = Math.max(2, slot * .64);
  days.forEach((day, index) => {
    const barHeight = day.precipitation > 0 ? Math.max(2, day.precipitation / maximum * chartHeight) : 0;
    const bar = createClimateSvgElement('rect', {
      x:x(index) + (slot - barWidth) / 2,
      y:top + chartHeight - barHeight,
      width:barWidth,
      height:barHeight,
      rx:Math.min(3, barWidth / 2),
      class:'climate-precipitation-bar'
    });
    const title = createClimateSvgElement('title', {});
    title.textContent = `${climateDateLabel(day.date)} · ${day.precipitation.toFixed(1)} мм`;
    bar.append(title);
    svg.append(bar);
  });
  const labelIndexes = [...new Set([0, Math.round((days.length - 1) / 5), Math.round((days.length - 1) * 2 / 5), Math.round((days.length - 1) * 3 / 5), Math.round((days.length - 1) * 4 / 5), days.length - 1])];
  labelIndexes.forEach(index => {
    const label = createClimateSvgElement('text', {x:x(index) + slot / 2, y:height - 7, 'text-anchor':'middle', class:'climate-axis-label'});
    label.textContent = climateDateLabel(days[index].date);
    svg.append(label);
  });
}

function renderClimateAnalytics(data) {
  const days = data.days;
  const meanTemperature = days.reduce((total, day) => total + day.mean, 0) / days.length;
  const totalPrecipitation = days.reduce((total, day) => total + day.precipitation, 0);
  const wetDays = days.filter(day => day.precipitation > 0).length;
  document.getElementById('climateAverageTemp').textContent = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:1}).format(meanTemperature);
  document.getElementById('climatePrecipTotal').textContent = new Intl.NumberFormat('ru-RU', {maximumFractionDigits:1}).format(totalPrecipitation);
  document.getElementById('climateWetDays').textContent = wetDays;
  document.getElementById('climateDataRange').textContent = `Исторические данные: ${climateDateLabel(data.startDate)} — ${climateDateLabel(data.endDate)} · ${days.length} дней. Open-Meteo обновляет архив с задержкой.`;
  renderClimateTemperatureChart(days);
  renderClimatePrecipitationChart(days);
  document.getElementById('analyticsClimateStatus').textContent = `Данные для ${data.location.city}, ${data.location.country} загружены из Open-Meteo.`;
  document.getElementById('analyticsDataUpdated').textContent = `Open-Meteo · ${days.length} дней`;
}

async function loadClimateAnalytics(location) {
  if (analyticsController) analyticsController.abort();
  const controller = new AbortController();
  analyticsController = controller;
  analyticsClimateData = null;
  analyticsClimateLocation = location ? {
    city:location.city || location.name || '',
    country:location.country || '',
    countryCode:location.countryCode || location.country_code || ''
  } : null;
  setClimateChartLocation(location);
  document.getElementById('climateAverageTemp').textContent = '—';
  document.getElementById('climatePrecipTotal').textContent = '—';
  document.getElementById('climateWetDays').textContent = '—';
  document.getElementById('climateDataRange').textContent = 'Архив Open-Meteo обновляется с задержкой; даты будут указаны после загрузки.';
  document.getElementById('climateTemperatureChart').replaceChildren();
  document.getElementById('climatePrecipitationChart').replaceChildren();
  const city = location?.city || location?.name;
  if (!city) {
    const message = 'Укажите город и страну в профиле, чтобы загрузить климатическую аналитику.';
    document.getElementById('analyticsClimateStatus').textContent = message;
    document.getElementById('analyticsDataUpdated').textContent = 'Open-Meteo · нет локации';
    return;
  }
  document.getElementById('analyticsClimateStatus').textContent = 'Загружаем 30 последних доступных дней…';
  document.getElementById('analyticsDataUpdated').textContent = 'Open-Meteo · загружаем данные';
  try {
    const coordinates = await resolveWeatherCoordinates(location, controller.signal);
    if (controller.signal.aborted) return;
    const endDate = addIsoDays(isoDateAtLocation(location.timezone), -6);
    const startDate = addIsoDays(endDate, -29);
    const params = new URLSearchParams({
      latitude:String(coordinates.latitude),
      longitude:String(coordinates.longitude),
      start_date:startDate,
      end_date:endDate,
      daily:'temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum',
      timezone:location.timezone || 'auto'
    });
    const response = await fetch(`https://archive-api.open-meteo.com/v1/archive?${params}`, {signal:controller.signal});
    if (!response.ok) throw new Error(`Open-Meteo archive returned HTTP ${response.status}`);
    const result = await response.json();
    if (controller.signal.aborted) return;
    const daily = result.daily;
    if (!daily?.time?.length || !daily.temperature_2m_max || !daily.temperature_2m_min
      || !daily.temperature_2m_mean || !daily.precipitation_sum) {
      throw new Error('Open-Meteo archive response is missing daily climate variables.');
    }
    const days = daily.time.map((date, index) => ({
      date,
      maximum:daily.temperature_2m_max[index],
      minimum:daily.temperature_2m_min[index],
      mean:daily.temperature_2m_mean[index],
      precipitation:daily.precipitation_sum[index]
    })).filter(day => [day.maximum, day.minimum, day.mean, day.precipitation].every(Number.isFinite));
    if (days.length < 2) throw new Error('Open-Meteo archive returned too few daily records.');
    analyticsClimateData = {location:analyticsClimateLocation, startDate:daily.time[0], endDate:daily.time[daily.time.length - 1], days};
    renderClimateAnalytics(analyticsClimateData);
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Unable to load Open-Meteo climate analytics.', error);
    document.getElementById('analyticsClimateStatus').textContent = 'Не удалось загрузить климатические данные Open-Meteo. Проверьте подключение и повторите попытку.';
    document.getElementById('analyticsDataUpdated').textContent = 'Open-Meteo · ошибка загрузки';
    document.getElementById('climateDataRange').textContent = error.message || 'Ошибка при получении климатических данных.';
  }
}

if (!supabaseClient) loadLocationData(demoAccounts[activeDemoAccount]);

document.querySelectorAll('[data-account-action]').forEach(btn => btn.addEventListener('click', () => {
  const messages = {settings:'Настройки аккаунта появятся на следующем этапе.',plan:'Сейчас используется демонстрационный тариф EGOS.',add:'Подключение нескольких аккаунтов добавим позже.'};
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
  signOutTimer = setTimeout(async () => {
    signOutTimer = null; if (signOutFrame) cancelAnimationFrame(signOutFrame);
    if (progress) progress.style.width = '100%';
    let notice = 'Выход из демо-аккаунта пока не подключён.';
    if (supabaseClient && supabaseUser) {
      try {
        const {error} = await supabaseClient.auth.signOut();
        if (error) throw error;
        notice = 'Вы вышли из аккаунта.';
      } catch (error) {
        console.error('Supabase sign-out failed.', error);
        notice = `Не удалось выйти: ${error.message || 'ошибка Supabase'}`;
      }
    }
    closeAccountMenu(); showAccountNotice(notice);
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

const cropPriceReferences = [
  {name:'Яровая пшеница', price:95000},
  {name:'Ячмень', price:75000},
  {name:'Рапс', price:175000},
  {name:'Подсолнечник', price:180000},
  {name:'Кукуруза', price:85000},
  {name:'Овёс', price:70000},
  {name:'Лён', price:200000},
  {name:'Горох', price:130000},
  {name:'Соя', price:170000}
];
const cropPriceByName = new Map(cropPriceReferences.map(crop => [crop.name, crop.price]));
const initialDemoFields = [
  {id:'demo-field-north', name:'Северное поле', areaHa:48.2, crop:'Яровая пшеница', equipmentCount:null, fuelPerHa:null, yieldTPerHa:null, pricePerTonKzt:cropPriceByName.get('Яровая пшеница'), createdAt:'2025-04-15T08:00:00+05:00'},
  {id:'demo-field-east', name:'Восточное поле', areaHa:36.8, crop:'Ячмень', equipmentCount:null, fuelPerHa:null, yieldTPerHa:null, pricePerTonKzt:cropPriceByName.get('Ячмень'), createdAt:'2025-04-20T08:00:00+05:00'},
  {id:'demo-field-south', name:'Южное поле', areaHa:52.4, crop:'Рапс', equipmentCount:null, fuelPerHa:null, yieldTPerHa:null, pricePerTonKzt:cropPriceByName.get('Рапс'), createdAt:'2025-04-25T08:00:00+05:00'},
  {id:'demo-field-west', name:'Западное поле', areaHa:41.6, crop:'Яровая пшеница', equipmentCount:null, fuelPerHa:null, yieldTPerHa:null, pricePerTonKzt:cropPriceByName.get('Яровая пшеница'), createdAt:'2025-05-01T08:00:00+05:00'}
];
let fieldRecords = [];
let fieldCards = [];
let fieldFilter = 'all';
let fieldLoadToken = 0;
let fieldDataState = 'loading';
const fieldSearch = document.getElementById('fieldSearch');
const fieldDataStatus = document.getElementById('fieldDataStatus');
const fieldForm = document.getElementById('fieldForm');
const fieldDialog = document.getElementById('fieldDialog');
const fieldFormError = document.getElementById('fieldFormError');
const fieldNameInput = document.getElementById('fieldName');
const fieldAreaInput = document.getElementById('fieldArea');
const fieldCropInput = document.getElementById('fieldCrop');
const fieldSowingDateInput = document.getElementById('fieldSowingDate');
const fieldHarvestStartInput = document.getElementById('fieldHarvestStart');
const fieldHarvestEndInput = document.getElementById('fieldHarvestEnd');
const fieldLocationInput = document.getElementById('fieldLocation');
const fieldWeatherLocationInput = document.getElementById('fieldWeatherLocation');
const fieldWeatherSuggestions = document.getElementById('fieldWeatherSuggestions');
const fieldWeatherLocationStatus = document.getElementById('fieldWeatherLocationStatus');
const fieldEquipmentInput = document.getElementById('fieldEquipment');
const fieldFuelInput = document.getElementById('fieldFuel');
const fieldYieldInput = document.getElementById('fieldYield');
const fieldPriceInput = document.getElementById('fieldPrice');
const fieldSuppliesCostInput = document.getElementById('fieldSuppliesCost');
const fieldPriceNote = document.getElementById('fieldPriceNote');
const fieldSeasonPreview = document.getElementById('fieldSeasonPreview');
let selectedFieldWeatherLocation = null;
let fieldWeatherSearchTimer = 0;
let fieldWeatherSearchController = null;
const cropSeasonCalendar = {
  'Яровая пшеница':{sowing:[4,5],harvest:[8,9]},
  'Ячмень':{sowing:[4,5],harvest:[7,8]},
  'Рапс':{sowing:[4,5],harvest:[8,9]},
  'Подсолнечник':{sowing:[5,5],harvest:[9,10]},
  'Кукуруза':{sowing:[5,5],harvest:[9,10]},
  'Овёс':{sowing:[4,5],harvest:[8,9]},
  'Лён':{sowing:[4,5],harvest:[8,9]},
  'Горох':{sowing:[4,5],harvest:[7,8]},
  'Соя':{sowing:[5,5],harvest:[9,10]}
};
const russianMonths = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];

function currentFieldSeasonYear(date = new Date()) {
  return new Intl.DateTimeFormat('en', {year:'numeric', timeZone:'Asia/Almaty'}).format(date);
}

function fieldSeasonYear(createdAt) {
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) throw new Error('У поля указана некорректная дата создания.');
  return currentFieldSeasonYear(date);
}

function formatFieldNumber(value, digits = 2) {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('ru-RU', {maximumFractionDigits:digits});
}

function formatKzt(value) {
  return `${Number(value).toLocaleString('ru-RU', {maximumFractionDigits:0})} ₸`;
}

function formatMonthWindow(window) {
  const months = window.map(month => ['','январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'][month]);
  return months[0] === months[1] ? months[0] : `${months[0]}–${months[1]}`;
}

function formatMonthValue(value) {
  if (!value) return '';
  const [year, month] = value.split('-').map(Number);
  return `${['','январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'][month]} ${year}`;
}

function formatSowingDate(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  return `${day} ${russianMonths[month - 1]} ${year}`;
}

function fieldCalendarSummary(field) {
  const reference = cropSeasonCalendar[field.crop] || {sowing:[4,5],harvest:[8,9]};
  const sowing = field.sowingDate
    ? formatSowingDate(field.sowingDate)
    : `${formatMonthWindow(reference.sowing)} · ориентировочно`;
  const harvest = field.harvestStart && field.harvestEnd
    ? `${formatMonthValue(field.harvestStart)} — ${formatMonthValue(field.harvestEnd)}`
    : `${formatMonthWindow(reference.harvest)} · ориентировочно`;
  return {sowing, harvest};
}

function fieldCountLabel(count) {
  const remainder = count % 10;
  const lastTwo = count % 100;
  const noun = lastTwo >= 11 && lastTwo <= 14 ? 'полей' : remainder === 1 ? 'поле' : remainder >= 2 && remainder <= 4 ? 'поля' : 'полей';
  return `${count} ${noun}`;
}

function setFieldDataStatus(message, isError = false) {
  fieldDataStatus.textContent = message;
  fieldDataStatus.classList.toggle('is-error', isError);
}

function nullableFieldNumber(value) {
  return value === '' || value === null || value === undefined ? null : Number(value);
}

function validDateValue(value) {
  if (!value) return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function validMonthValue(value) {
  if (!value) return true;
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

function normalizeLocalField(field) {
  if (!field || typeof field.id !== 'string' || typeof field.name !== 'string' || !field.name.trim()) {
    throw new Error('В сохранённых данных найдено поле без ID или названия.');
  }
  const normalized = {
    id:field.id,
    name:field.name,
    areaHa:Number(field.areaHa),
    crop:String(field.crop || ''),
    sowingDate:String(field.sowingDate || ''),
    harvestStart:String(field.harvestStart || ''),
    harvestEnd:String(field.harvestEnd || ''),
    location:String(field.location || ''),
    weatherLocation:String(field.weatherLocation || ''),
    latitude:nullableFieldNumber(field.latitude),
    longitude:nullableFieldNumber(field.longitude),
    timezone:field.timezone || '',
    equipmentCount:nullableFieldNumber(field.equipmentCount),
    fuelPerHa:nullableFieldNumber(field.fuelPerHa),
    yieldTPerHa:nullableFieldNumber(field.yieldTPerHa),
    suppliesCostPerHa:nullableFieldNumber(field.suppliesCostPerHa),
    pricePerTonKzt:Number(field.pricePerTonKzt),
    createdAt:field.createdAt
  };
  const optionalValues = [normalized.equipmentCount, normalized.fuelPerHa, normalized.yieldTPerHa, normalized.suppliesCostPerHa];
  if (!Number.isFinite(normalized.areaHa) || normalized.areaHa <= 0 || !normalized.crop
    || !Number.isFinite(normalized.pricePerTonKzt) || normalized.pricePerTonKzt < 0
    || optionalValues.some(value => value !== null && (!Number.isFinite(value) || value < 0))
    || (normalized.latitude === null) !== (normalized.longitude === null)
    || (normalized.latitude !== null && (!Number.isFinite(normalized.latitude) || normalized.latitude < -90 || normalized.latitude > 90))
    || (normalized.longitude !== null && (!Number.isFinite(normalized.longitude) || normalized.longitude < -180 || normalized.longitude > 180))) {
    throw new Error(`У поля «${field.name}» некорректно указана площадь, культура или цена.`);
  }
  if (!validDateValue(normalized.sowingDate) || !validMonthValue(normalized.harvestStart)
    || !validMonthValue(normalized.harvestEnd)
    || (normalized.harvestStart && normalized.harvestEnd && normalized.harvestStart > normalized.harvestEnd)) {
    throw new Error(`У поля «${field.name}» некорректно указаны даты посева или уборки.`);
  }
  fieldSeasonYear(normalized.createdAt);
  return normalized;
}

function mapSupabaseField(row) {
  return normalizeLocalField({
    id:String(row.id),
    name:row.name,
    areaHa:Number(row.area_ha),
    crop:row.crop,
    sowingDate:row.sowing_date || '',
    harvestStart:row.harvest_start ? String(row.harvest_start).slice(0, 7) : '',
    harvestEnd:row.harvest_end ? String(row.harvest_end).slice(0, 7) : '',
    location:row.location_label || '',
    weatherLocation:row.weather_location || '',
    latitude:row.latitude,
    longitude:row.longitude,
    timezone:row.timezone || '',
    equipmentCount:row.equipment_count,
    fuelPerHa:row.fuel_l_per_ha,
    yieldTPerHa:row.avg_yield_t_per_ha,
    suppliesCostPerHa:row.supplies_cost_per_ha,
    pricePerTonKzt:Number(row.price_per_t_kzt),
    createdAt:row.created_at
  });
}

function isMissingFieldSchemaColumn(error) {
  const message = String(error?.message || '');
  return error?.code === '42703'
    && ['location_label', 'weather_location', 'latitude', 'longitude', 'timezone', 'sowing_date', 'harvest_start', 'harvest_end', 'supplies_cost_per_ha'].some(column => message.includes(column));
}

function saveDemoFields(fields) {
  localStorage.setItem(`egos-fields-${activeDemoAccount}`, JSON.stringify(fields));
}

async function loadFieldData() {
  const requestToken = ++fieldLoadToken;
  fieldDataState = 'loading';
  fieldRecords = [];
  renderFieldCards();
  renderTodayFieldActivities();
  if (supabaseClient && !supabaseUser) {
    fieldRecords = [];
    setFieldDataStatus('Проверяем аккаунт…');
    renderFieldCards();
    return;
  }
  if (supabaseClient && supabaseUser) {
    setFieldDataStatus('Загружаем поля из Supabase…');
    try {
      const queryFields = columns => supabaseClient
        .from('farm_fields')
        .select(columns)
        .eq('owner_id', supabaseUser.id)
        .order('created_at', {ascending:false});
      const fieldSelections = [
        {columns:'id, name, area_ha, crop, location_label, weather_location, latitude, longitude, timezone, sowing_date, harvest_start, harvest_end, equipment_count, fuel_l_per_ha, avg_yield_t_per_ha, supplies_cost_per_ha, price_per_t_kzt, created_at', hasLocationColumns:true, hasSuppliesCostColumn:true},
        {columns:'id, name, area_ha, crop, location_label, weather_location, latitude, longitude, timezone, sowing_date, harvest_start, harvest_end, equipment_count, fuel_l_per_ha, avg_yield_t_per_ha, price_per_t_kzt, created_at', hasLocationColumns:true, hasSuppliesCostColumn:false},
        {columns:'id, name, area_ha, crop, equipment_count, fuel_l_per_ha, avg_yield_t_per_ha, supplies_cost_per_ha, price_per_t_kzt, created_at', hasLocationColumns:false, hasSuppliesCostColumn:true},
        {columns:'id, name, area_ha, crop, equipment_count, fuel_l_per_ha, avg_yield_t_per_ha, price_per_t_kzt, created_at', hasLocationColumns:false, hasSuppliesCostColumn:false}
      ];
      let data;
      let error;
      let fieldSchema = fieldSelections[0];
      for (const selection of fieldSelections) {
        const result = await queryFields(selection.columns);
        data = result.data;
        error = result.error;
        if (!error) {
          fieldSchema = selection;
          break;
        }
        if (!isMissingFieldSchemaColumn(error)) throw error;
      }
      if (error) throw error;
      if (requestToken !== fieldLoadToken) return;
      fieldRecords = (data || []).map(mapSupabaseField);
      fieldDataState = 'loaded';
      setFieldDataStatus(!fieldSchema.hasSuppliesCostColumn
        ? 'Поля загружены. Чтобы сохранять расходы на расходники, выполните обновлённый supabase/schema.sql.'
        : !fieldSchema.hasLocationColumns
          ? 'Поля загружены. Чтобы сохранять местоположение и календарь, выполните обновлённый supabase/schema.sql.'
          : 'Поля аккаунта сохраняются в Supabase.');
      if (fieldSchema.hasLocationColumns && fieldSchema.hasSuppliesCostColumn) {
        renderFieldCards();
        renderTodayFieldActivities();
        return;
      }
      if (!fieldSchema.hasLocationColumns) {
        setFieldDataStatus('Поля загружены. Чтобы сохранять местоположение и календарь, выполните обновлённый supabase/schema.sql.');
      }
      renderFieldCards();
      renderTodayFieldActivities();
    } catch (error) {
      if (requestToken !== fieldLoadToken) return;
      console.error('Unable to load farm fields from Supabase.', error);
      fieldRecords = [];
      fieldDataState = 'error';
      setFieldDataStatus('Не удалось загрузить поля. Выполните актуальный supabase/schema.sql и проверьте доступ к farm_fields.', true);
      renderFieldCards();
      renderTodayFieldActivities();
    }
    return;
  }
  const storageKey = `egos-fields-${activeDemoAccount}`;
  try {
    const saved = localStorage.getItem(storageKey);
    if (requestToken !== fieldLoadToken) return;
    if (saved === null) {
      fieldRecords = initialDemoFields.map(field => ({...field}));
      saveDemoFields(fieldRecords);
    } else {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) throw new Error('Локальные данные полей должны быть списком.');
      fieldRecords = parsed.map(normalizeLocalField);
    }
    fieldDataState = 'loaded';
    setFieldDataStatus('Демо-режим · поля сохраняются в этом браузере.');
    renderFieldCards();
    renderTodayFieldActivities();
  } catch (error) {
    if (requestToken !== fieldLoadToken) return;
    console.error('Unable to load demo fields from local storage.', error);
    fieldRecords = [];
    fieldDataState = 'error';
    setFieldDataStatus('Не удалось загрузить демо-поля из хранилища браузера.', true);
    renderFieldCards();
    renderTodayFieldActivities();
  }
}

function updateFieldPriceFromCrop() {
  const cropPrice = cropPriceByName.get(fieldCropInput.value);
  if (cropPrice === undefined) {
    fieldPriceNote.textContent = 'Для этой культуры нет цены в демо-справочнике.';
    return;
  }
  fieldPriceInput.value = String(cropPrice);
  fieldPriceNote.textContent = `Ориентир для ${fieldCropInput.value} · демо-цена, не рыночная котировка.`;
  updateFieldRevenuePreview();
}

function updateFieldRevenuePreview() {
  const area = Number(fieldAreaInput.value);
  const yieldPerHa = Number(fieldYieldInput.value);
  const price = Number(fieldPriceInput.value);
  const suppliesCostPerHa = nullableFieldNumber(fieldSuppliesCostInput.value);
  const preview = document.getElementById('fieldRevenuePreview');
  if (!preview) return;
  if (!fieldAreaInput.value || !fieldYieldInput.value || !fieldPriceInput.value || !Number.isFinite(area * yieldPerHa * price)) {
    preview.textContent = 'Заполните площадь и урожайность, чтобы увидеть ориентировочную выручку.';
    return;
  }
  const revenue = area * yieldPerHa * price;
  preview.textContent = suppliesCostPerHa === null
    ? `Ориентировочная выручка: ${formatKzt(revenue)}. Укажите расходники, чтобы рассчитать чистую прибыль.`
    : `Выручка: ${formatKzt(revenue)} · расходники: ${formatKzt(area * suppliesCostPerHa)} · чистая прибыль: ${formatKzt(revenue - area * suppliesCostPerHa)}.`;
}

function updateFieldCalendarPreview(field = null) {
  const calendar = fieldCalendarSummary(field || {
    crop:fieldCropInput.value,
    sowingDate:fieldSowingDateInput.value,
    harvestStart:fieldHarvestStartInput.value,
    harvestEnd:fieldHarvestEndInput.value
  });
  const created = field
    ? `Добавлено ${new Date(field.createdAt).toLocaleDateString('ru-RU', {timeZone:'Asia/Almaty'})} · сезон ${fieldSeasonYear(field.createdAt)}. `
    : `Сезон будет определён по дате добавления: ${currentFieldSeasonYear()}. `;
  fieldSeasonPreview.textContent = `${created}Посев: ${calendar.sowing}. План уборки: ${calendar.harvest}. Календарь приблизительный; уточните сроки для своего региона.`;
}

function openFieldDialog(fieldId = '') {
  if (supabaseClient && !supabaseUser) {
    setAuthMode('signin');
    openAuthDialog();
    return;
  }
  const field = fieldRecords.find(item => item.id === fieldId);
  fieldForm.reset();
  document.getElementById('fieldId').value = field?.id || '';
  document.getElementById('fieldDialogTitle').textContent = field ? 'Редактировать поле' : 'Новое поле';
  document.getElementById('fieldSaveButton').textContent = field ? 'Сохранить изменения' : 'Сохранить поле';
  fieldNameInput.value = field?.name || '';
  fieldAreaInput.value = field ? String(field.areaHa) : '';
  fieldCropInput.value = field?.crop || cropPriceReferences[0].name;
  fieldSowingDateInput.value = field?.sowingDate || '';
  fieldHarvestStartInput.value = field?.harvestStart || '';
  fieldHarvestEndInput.value = field?.harvestEnd || '';
  fieldLocationInput.value = field?.location || '';
  fieldWeatherLocationInput.value = field?.weatherLocation || '';
  selectedFieldWeatherLocation = field?.latitude !== null && field?.latitude !== undefined
    && field?.longitude !== null && field?.longitude !== undefined
    ? {name:field.weatherLocation, latitude:field.latitude, longitude:field.longitude, timezone:field.timezone || 'auto'}
    : null;
  fieldWeatherSuggestions.replaceChildren();
  fieldWeatherSuggestions.hidden = true;
  fieldWeatherLocationInput.setAttribute('aria-expanded', 'false');
  fieldWeatherLocationStatus.textContent = selectedFieldWeatherLocation
    ? 'Сохранённые координаты поля выбраны.'
    : 'Выберите подсказку, чтобы сохранить координаты для прогноза.';
  fieldEquipmentInput.value = field?.equipmentCount ?? '';
  fieldFuelInput.value = field?.fuelPerHa ?? '';
  fieldYieldInput.value = field?.yieldTPerHa ?? '';
  fieldPriceInput.value = String(field?.pricePerTonKzt ?? cropPriceByName.get(fieldCropInput.value));
  fieldSuppliesCostInput.value = field?.suppliesCostPerHa ?? '';
  fieldPriceNote.textContent = `Ориентир для ${fieldCropInput.value} · демо-цена, не рыночная котировка.`;
  updateFieldCalendarPreview(field);
  fieldFormError.hidden = true;
  updateFieldRevenuePreview();
  closeAccountMenu();
  fieldDialog.showModal();
}

fieldCropInput.replaceChildren(...cropPriceReferences.map(crop => new Option(crop.name, crop.name)));
fieldCropInput.addEventListener('change', () => {
  updateFieldPriceFromCrop();
  updateFieldCalendarPreview();
});
[fieldSowingDateInput, fieldHarvestStartInput, fieldHarvestEndInput].forEach(input => input.addEventListener('input', () => updateFieldCalendarPreview()));
async function searchFieldWeatherLocations(query) {
  const params = new URLSearchParams({name:query, count:'20', language:'ru', format:'json', countryCode:'KZ'});
  const controller = new AbortController();
  fieldWeatherSearchController = controller;
  fieldWeatherLocationStatus.textContent = 'Ищем населённые пункты…';
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params}`, {signal:controller.signal});
    if (!response.ok) throw new Error(`Open-Meteo returned HTTP ${response.status}`);
    const data = await response.json();
    if (controller.signal.aborted || query !== fieldWeatherLocationInput.value.trim()) return;
    const results = (data.results || []).filter(result => result.country_code === 'KZ');
    if (!results.length) {
      fieldWeatherLocationStatus.textContent = 'Населённые пункты Казахстана не найдены.';
      return;
    }
    fieldWeatherSuggestions.replaceChildren();
    results.forEach(result => {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'city-suggestion';
      option.setAttribute('role', 'option');
      option.textContent = [result.name, result.admin1].filter(Boolean).join(' · ');
      option.addEventListener('click', () => {
        selectedFieldWeatherLocation = {
          name:result.name,
          latitude:result.latitude,
          longitude:result.longitude,
          timezone:result.timezone || 'auto'
        };
        fieldWeatherLocationInput.value = result.name;
        fieldWeatherSuggestions.replaceChildren();
        fieldWeatherSuggestions.hidden = true;
        fieldWeatherLocationInput.setAttribute('aria-expanded', 'false');
        fieldWeatherLocationStatus.textContent = `Координаты выбраны: ${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)}.`;
      });
      fieldWeatherSuggestions.append(option);
    });
    fieldWeatherSuggestions.hidden = false;
    fieldWeatherLocationInput.setAttribute('aria-expanded', 'true');
    fieldWeatherLocationStatus.textContent = 'Выберите ближайший населённый пункт. Точный ориентир сохранится отдельно.';
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Open-Meteo field location search failed.', error);
    fieldWeatherLocationStatus.textContent = 'Не удалось найти населённый пункт. Проверьте подключение и попробуйте ещё раз.';
  }
}
fieldWeatherLocationInput?.addEventListener('input', () => {
  selectedFieldWeatherLocation = null;
  if (fieldWeatherSearchTimer) window.clearTimeout(fieldWeatherSearchTimer);
  if (fieldWeatherSearchController) fieldWeatherSearchController.abort();
  fieldWeatherSuggestions.replaceChildren();
  fieldWeatherSuggestions.hidden = true;
  fieldWeatherLocationInput.setAttribute('aria-expanded', 'false');
  const query = fieldWeatherLocationInput.value.trim();
  if (query.length < 2) {
    fieldWeatherLocationStatus.textContent = 'Введите не менее двух символов.';
    return;
  }
  fieldWeatherLocationStatus.textContent = 'Подготовка поиска…';
  fieldWeatherSearchTimer = window.setTimeout(() => searchFieldWeatherLocations(query), 300);
});
fieldWeatherLocationInput?.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    fieldWeatherSuggestions.hidden = true;
    fieldWeatherLocationInput.setAttribute('aria-expanded', 'false');
  }
});
[fieldAreaInput, fieldYieldInput, fieldPriceInput, fieldSuppliesCostInput].forEach(input => input.addEventListener('input', updateFieldRevenuePreview));
fieldForm?.addEventListener('input', () => { fieldFormError.hidden = true; });
document.getElementById('fieldAddButton')?.addEventListener('click', () => openFieldDialog());
document.getElementById('fieldClose')?.addEventListener('click', () => fieldDialog.close());
document.getElementById('fieldCancel')?.addEventListener('click', () => fieldDialog.close());
fieldDialog?.addEventListener('click', event => { if (event.target === fieldDialog) fieldDialog.close(); });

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

// Field records are stored per demo account, or in Supabase for signed-in users.
const fieldRail = document.getElementById('fieldRail');
const fieldCount = document.getElementById('fieldRailCount');
const fieldRailControls = document.getElementById('fieldRailControls');
const fieldResultsCount = document.getElementById('fieldResultsCount');
const fieldEmpty = document.getElementById('fieldEmpty');
const fieldCurrentSeason = document.getElementById('fieldCurrentSeason');
const overviewFieldActivity = document.getElementById('overviewFieldActivity');
let activityRenderToken = 0;

function createFieldDetail(label, value) {
  const detail = document.createElement('div');
  const caption = document.createElement('span');
  const strong = document.createElement('strong');
  caption.textContent = label;
  strong.textContent = value;
  detail.append(caption, strong);
  return detail;
}

function renderTodayFieldActivities() {
  const token = ++activityRenderToken;
  if (!overviewFieldActivity) return;
  overviewFieldActivity.replaceChildren();
  if (fieldDataState !== 'loaded') {
    const item = document.createElement('div');
    item.className = 'activity-item';
    const text = document.createElement('strong');
    text.textContent = fieldDataState === 'error' ? 'Не удалось загрузить список полей' : 'Загружаем план на сегодня…';
    item.append(text);
    overviewFieldActivity.append(item);
    return;
  }
  if (!fieldRecords.length) {
    const item = document.createElement('div');
    item.className = 'activity-item';
    item.textContent = 'Добавьте поле, чтобы получить план работ.';
    overviewFieldActivity.append(item);
    return;
  }
  const loading = document.createElement('div');
  loading.className = 'activity-item';
  loading.textContent = 'Составляем погодные рекомендации по полям…';
  overviewFieldActivity.append(loading);
  Promise.all(fieldRecords.map(async field => {
    try {
      const {data} = await fetchFieldForecast(field);
      const daily = data.daily;
      const day = daily.time[0];
      const hourlyIndices = data.hourly.time.map((time, index) => time.startsWith(day) ? index : -1).filter(index => index >= 0);
      const humidityValues = hourlyIndices
        .map(index => Number(data.hourly.relative_humidity_2m?.[index]))
        .filter(Number.isFinite);
      const humidity = humidityValues.length ? humidityValues.reduce((sum, value) => sum + value, 0) / humidityValues.length : null;
      const guidance = fieldWeatherTasks({
        wind:Number(daily.wind_speed_10m_max?.[0]),
        precipitationChance:Number(daily.precipitation_probability_max?.[0]),
        rainMm:Number(daily.precipitation_sum?.[0]),
        maxTemp:Number(daily.temperature_2m_max?.[0]),
        humidity
      }).join('. ');
      return {
        field,
        day,
        guidance,
        workHour:fieldWorkHour(data, hourlyIndices),
      };
    } catch (error) {
      console.error(`Unable to load today's activity for "${field.name}".`, error);
      return {field, error:error.message || 'Неизвестная ошибка'};
    }
  })).then(activities => {
    if (token !== activityRenderToken) return;
    overviewFieldActivity.replaceChildren();
    activities.forEach(activity => {
      const item = document.createElement('div');
      item.className = 'activity-item today-field-activity';
      const icon = document.createElement('span');
      icon.className = 'activity-icon icon-leaf';
      icon.textContent = activity.error ? '!' : '✳';
      const content = document.createElement('div');
      const title = document.createElement('strong');
      const description = document.createElement('small');
      const time = document.createElement('time');
      title.textContent = `${activity.field.name} · сегодня`;
      if (activity.error) {
        description.textContent = `Не удалось получить погодный план: ${activity.error}`;
        time.textContent = 'Проверьте';
      } else {
        description.textContent = `${activity.guidance}${activity.workHour ? ` Окно для работ около ${activity.workHour}.` : ''}`;
        time.textContent = new Intl.DateTimeFormat('ru-RU', {weekday:'short', day:'numeric', month:'short'})
          .format(new Date(`${activity.day}T12:00:00`));
      }
      content.append(title, description);
      item.append(icon, content, time);
      overviewFieldActivity.append(item);
    });
  });
}

function createFieldCard(field, index) {
  const card = document.createElement('article');
  card.className = 'field-card rail-field';
  const visual = document.createElement('div');
  visual.className = `field-visual field-${['one','two','three','four'][index % 4]}`;
  const season = fieldSeasonYear(field.createdAt);
  const status = document.createElement('span');
  status.className = 'field-status';
  status.textContent = `● Сезон ${season}`;
  const number = document.createElement('span');
  number.className = 'field-number';
  number.textContent = String(index + 1).padStart(2, '0');
  visual.append(status, number);

  const info = document.createElement('div');
  info.className = 'field-info';
  const titleGroup = document.createElement('div');
  const title = document.createElement('h3');
  const summary = document.createElement('p');
  title.textContent = field.name;
  summary.textContent = `${field.crop} · сезон ${season}`;
  titleGroup.append(title, summary);
  const area = document.createElement('strong');
  area.append(document.createTextNode(formatFieldNumber(field.areaHa)), Object.assign(document.createElement('small'), {textContent:' га'}));
  info.append(titleGroup, area);

  const price = Number.isFinite(Number(field.pricePerTonKzt)) ? Number(field.pricePerTonKzt) : cropPriceByName.get(field.crop);
  const details = document.createElement('div');
  details.className = 'field-detail-grid';
  details.append(
    createFieldDetail('Техника', field.equipmentCount === null ? '—' : `${formatFieldNumber(field.equipmentCount, 0)} шт.`),
    createFieldDetail('Топливо', field.fuelPerHa === null ? '—' : `${formatFieldNumber(field.fuelPerHa, 1)} л/га`),
    createFieldDetail('Урожайность', field.yieldTPerHa === null ? '—' : `${formatFieldNumber(field.yieldTPerHa)} т/га`),
    createFieldDetail('Расходники', field.suppliesCostPerHa === null ? '—' : `${formatKzt(field.suppliesCostPerHa)}/га`),
    createFieldDetail('Цена · ₸/т', price === undefined ? '—' : formatKzt(price)),
    createFieldDetail('Местоположение', field.location || 'Не указано')
  );
  const revenue = document.createElement('div');
  revenue.className = 'field-revenue';
  const revenueLabel = document.createElement('span');
  const revenueValue = document.createElement('strong');
  revenueLabel.textContent = 'Прогноз выручки';
  revenueValue.textContent = field.yieldTPerHa === null
    ? 'Укажите урожайность'
    : Number.isFinite(price) ? formatKzt(field.areaHa * field.yieldTPerHa * price) : 'Нет цены';
  revenue.append(revenueLabel, revenueValue);

  const edit = document.createElement('button');
  edit.type = 'button';
  edit.className = 'field-edit-button';
  edit.textContent = 'Редактировать';
  edit.addEventListener('click', () => openFieldDialog(field.id));
  const planButton = document.createElement('button');
  planButton.type = 'button';
  planButton.className = 'field-plan-button';
  planButton.textContent = 'Подробности о поле';
  const planPanel = document.createElement('div');
  planPanel.className = 'field-weather-plan';
  planPanel.hidden = true;
  planButton.addEventListener('click', async () => {
    planPanel.hidden = !planPanel.hidden;
    if (!planPanel.hidden) await loadFieldWeatherPlan(field, planPanel);
  });
  card.append(visual, info, details, revenue, planButton, planPanel, edit);
  return card;
}

function getFieldSummary() {
  const fieldsWithYield = fieldRecords.filter(field => field.yieldTPerHa !== null && Number.isFinite(field.yieldTPerHa));
  const areaWithYield = fieldsWithYield.reduce((total, field) => total + field.areaHa, 0);
  const expectedHarvest = fieldsWithYield.reduce((total, field) => total + field.areaHa * field.yieldTPerHa, 0);
  return {
    totalArea:fieldRecords.reduce((total, field) => total + field.areaHa, 0),
    fieldCount:fieldRecords.length,
    fieldsWithYield:fieldsWithYield.length,
    areaWithYield,
    expectedHarvest,
    averageYield:areaWithYield > 0 ? expectedHarvest / areaWithYield : null
  };
}

function getFinancialSummary() {
  const fieldsWithSuppliesCost = fieldRecords.filter(field => field.suppliesCostPerHa !== null);
  const fieldsWithProfit = fieldRecords.filter(field => field.yieldTPerHa !== null && field.suppliesCostPerHa !== null);
  const supplyExpenses = fieldsWithSuppliesCost.reduce((total, field) => total + field.areaHa * field.suppliesCostPerHa, 0);
  const netProfit = fieldsWithProfit.reduce((total, field) => {
    const revenue = field.areaHa * field.yieldTPerHa * field.pricePerTonKzt;
    return total + revenue - field.areaHa * field.suppliesCostPerHa;
  }, 0);
  return {fieldsWithSuppliesCost, fieldsWithProfit, supplyExpenses, netProfit};
}

function renderFinancialAnalytics() {
  const expenseTotal = document.getElementById('analyticsSupplyExpenses');
  const profitTotal = document.getElementById('analyticsNetProfit');
  const chart = document.getElementById('financeChart');
  const note = document.getElementById('financeNote');
  if (!expenseTotal || !profitTotal || !chart || !note) return;
  chart.replaceChildren();
  if (fieldDataState !== 'loaded') {
    expenseTotal.textContent = '—';
    profitTotal.textContent = '—';
    note.textContent = fieldDataState === 'error' ? 'Финансовые данные полей недоступны.' : 'Загружаем данные полей…';
    return;
  }

  const summary = getFinancialSummary();
  expenseTotal.textContent = summary.fieldsWithSuppliesCost.length ? formatKzt(summary.supplyExpenses) : '—';
  profitTotal.textContent = summary.fieldsWithProfit.length ? formatKzt(summary.netProfit) : '—';
  const chartFields = fieldRecords.map(field => ({
    field,
    expense:field.suppliesCostPerHa === null ? null : field.areaHa * field.suppliesCostPerHa,
    profit:field.yieldTPerHa === null || field.suppliesCostPerHa === null
      ? null
      : field.areaHa * field.yieldTPerHa * field.pricePerTonKzt - field.areaHa * field.suppliesCostPerHa
  }));
  const maxValue = Math.max(0, ...chartFields.flatMap(item => [item.expense ?? 0, Math.abs(item.profit ?? 0)]));
  chartFields.forEach(({field, expense, profit}) => {
    const row = document.createElement('div');
    row.className = 'finance-row';
    row.setAttribute('role', 'listitem');
    const title = document.createElement('strong');
    title.className = 'finance-field-name';
    title.textContent = field.name;
    const metrics = document.createElement('div');
    metrics.className = 'finance-metrics';
    [
      {label:'Расходы', value:expense, className:'expense'},
      {label:'Чистая прибыль', value:profit, className:profit !== null && profit < 0 ? 'loss' : 'profit'}
    ].forEach(metric => {
      const line = document.createElement('div');
      line.className = 'finance-metric';
      const label = document.createElement('span');
      label.className = 'finance-metric-label';
      label.textContent = metric.label;
      const track = document.createElement('span');
      track.className = 'finance-bar-track';
      const bar = document.createElement('i');
      bar.className = `finance-bar ${metric.className}`;
      bar.style.width = metric.value === null || maxValue === 0 ? '0%' : `${Math.max(2, Math.abs(metric.value) / maxValue * 100)}%`;
      track.append(bar);
      const value = document.createElement('strong');
      value.className = 'finance-metric-value';
      value.textContent = metric.value === null ? '—' : formatKzt(metric.value);
      line.append(label, track, value);
      metrics.append(line);
    });
    row.append(title, metrics);
    chart.append(row);
  });

  const incompleteCosts = fieldRecords.length - summary.fieldsWithSuppliesCost.length;
  note.textContent = fieldRecords.length
    ? `* Прибыль = выручка − расходники; рассчитана для ${summary.fieldsWithProfit.length} из ${fieldRecords.length} полей. ${incompleteCosts ? `Не указаны расходы для ${incompleteCosts} полей. ` : ''}Топливо, труд и прочие затраты не учтены.`
    : 'Добавьте поле, чтобы рассчитать расходы и чистую прибыль.';
}

function renderFarmOverviewStats() {
  const setText = (id, value) => {
    const element = document.getElementById(id);
    if (element) element.textContent = value;
  };
  if (fieldDataState !== 'loaded') {
    const message = fieldDataState === 'error' ? 'Не удалось загрузить данные полей.' : 'Загружаем данные полей…';
    ['overviewTotalArea', 'overviewFieldCount', 'overviewAverageYield', 'overviewExpectedHarvest',
      'analyticsExpectedHarvest', 'analyticsAverageYield', 'analyticsYieldFieldCount', 'analyticsArea', 'analyticsChartAverageYield']
      .forEach(id => setText(id, '—'));
    ['overviewAreaNote', 'overviewFieldNote', 'overviewYieldNote', 'overviewHarvestNote',
      'analyticsHarvestNote', 'analyticsYieldNote', 'analyticsYieldFieldNote']
      .forEach(id => setText(id, message));
    setText('analyticsFieldCount', message);
    setText('analyticsCropCount', message);
    renderFinancialAnalytics();
    renderFieldCropMix();
    return;
  }
  const summary = getFieldSummary();
  const cropCount = new Set(fieldRecords.map(field => field.crop)).size;
  setText('overviewTotalArea', formatFieldNumber(summary.totalArea));
  setText('overviewAreaNote', summary.fieldCount ? `По ${fieldCountLabel(summary.fieldCount)} из списка «Мои поля».` : 'Добавьте поле, чтобы увидеть площадь.');
  setText('overviewFieldCount', fieldCountLabel(summary.fieldCount));
  setText('overviewFieldNote', summary.fieldCount ? 'Данные загружены из сохранённых записей.' : 'Пока нет сохранённых полей.');
  setText('overviewAverageYield', summary.averageYield === null ? '—' : formatFieldNumber(summary.averageYield));
  setText('overviewYieldNote', summary.fieldCount
    ? `Урожайность указана для ${summary.fieldsWithYield} из ${summary.fieldCount} полей.`
    : 'Добавьте поле и укажите урожайность.');
  setText('overviewExpectedHarvest', summary.fieldsWithYield ? formatFieldNumber(summary.expectedHarvest) : '—');
  setText('overviewHarvestNote', summary.fieldsWithYield
    ? `Расчёт доступен для ${summary.fieldsWithYield} из ${summary.fieldCount} полей.`
    : 'Укажите урожайность, чтобы оценить объём урожая.');
  setText('analyticsExpectedHarvest', summary.fieldsWithYield ? formatFieldNumber(summary.expectedHarvest) : '—');
  setText('analyticsHarvestNote', summary.fieldsWithYield
    ? `По ${summary.fieldsWithYield} из ${summary.fieldCount} полей`
    : 'Нет данных об урожайности');
  setText('analyticsAverageYield', summary.averageYield === null ? '—' : formatFieldNumber(summary.averageYield));
  setText('analyticsChartAverageYield', summary.averageYield === null ? '—' : formatFieldNumber(summary.averageYield));
  setText('analyticsYieldNote', summary.averageYield === null ? 'Нет данных об урожайности' : 'Средневзвешенная по площади');
  setText('analyticsYieldFieldCount', String(summary.fieldsWithYield));
  setText('analyticsYieldFieldNote', `из ${summary.fieldCount} сохранённых`);
  setText('analyticsArea', formatFieldNumber(summary.totalArea));
  setText('analyticsFieldCount', fieldCountLabel(summary.fieldCount));
  setText('analyticsCropCount', `${cropCount} ${cropCount === 1 ? 'культура' : cropCount >= 2 && cropCount <= 4 ? 'культуры' : 'культур'}`);
  renderFinancialAnalytics();
  renderFieldCropMix();
}

function renderFieldCropMix() {
  const donut = document.getElementById('cropMixDonut');
  const legend = document.getElementById('cropMixLegend');
  const totalLabel = document.getElementById('cropMixTotal');
  if (!donut || !legend || !totalLabel) return;
  if (fieldDataState !== 'loaded') {
    donut.style.background = 'conic-gradient(var(--line) 0 100%)';
    totalLabel.textContent = '—';
    legend.replaceChildren();
    const status = document.createElement('span');
    status.textContent = fieldDataState === 'error' ? 'Данные недоступны' : 'Загрузка…';
    legend.append(status);
    return;
  }
  const totalsByCrop = new Map();
  fieldRecords.forEach(field => totalsByCrop.set(field.crop, (totalsByCrop.get(field.crop) || 0) + field.areaHa));
  const sorted = [...totalsByCrop.entries()].sort((a, b) => b[1] - a[1]);
  const grouped = sorted.length > 4
    ? [...sorted.slice(0, 3), ['Другие культуры', sorted.slice(3).reduce((sum, item) => sum + item[1], 0)]]
    : sorted;
  const totalArea = sorted.reduce((sum, item) => sum + item[1], 0);
  const colors = ['#63864a', '#a4bc88', '#d4bf82', '#dce5d4'];
  let offset = 0;
  const segments = grouped.map(([crop, area], index) => {
    const end = offset + (totalArea ? area / totalArea * 100 : 0);
    const segment = `${colors[index % colors.length]} ${offset}% ${end}%`;
    offset = end;
    return segment;
  });
  donut.style.background = segments.length ? `conic-gradient(${segments.join(',')})` : 'conic-gradient(var(--line) 0 100%)';
  totalLabel.textContent = formatFieldNumber(totalArea);
  legend.replaceChildren();
  if (!grouped.length) {
    const empty = document.createElement('span');
    empty.textContent = 'Пока нет полей';
    legend.append(empty);
    return;
  }
  grouped.forEach(([crop, area], index) => {
    const item = document.createElement('div');
    const swatch = document.createElement('i');
    const name = document.createElement('span');
    const share = document.createElement('b');
    swatch.style.backgroundColor = colors[index % colors.length];
    name.textContent = crop;
    share.textContent = `${formatFieldNumber(area / totalArea * 100, 1)}%`;
    item.append(swatch, name, share);
    legend.append(item);
  });
}

function fieldWeatherLocation(field) {
  if (Number.isFinite(field.latitude) && Number.isFinite(field.longitude)) {
    return {
      latitude:field.latitude,
      longitude:field.longitude,
      timezone:field.timezone || 'Asia/Almaty',
      name:field.weatherLocation || field.location || field.name
    };
  }
  const profileLocation = getStoredLocation(supabaseUser ? supabaseProfile || {} : demoAccounts[activeDemoAccount]);
  return profileLocation
    ? {...profileLocation, name:profileLocation.name || profileLocation.city, isFarmFallback:true}
    : null;
}

function makePlanMessage(parent, text, tag = 'p') {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

function appendFieldCalendarSummary(parent, field) {
  const calendar = fieldCalendarSummary(field);
  const strip = document.createElement('div');
  strip.className = 'field-calendar-strip';
  [['Посев', calendar.sowing], ['План уборки', calendar.harvest]].forEach(([label, value]) => {
    const item = document.createElement('div');
    const title = document.createElement('span');
    const date = document.createElement('strong');
    title.textContent = label;
    date.textContent = value;
    item.append(title, date);
    strip.append(item);
  });
  parent.append(strip);
  makePlanMessage(parent, 'Примерные сроки рассчитаны по культуре и могут отличаться по региону, сорту и погоде.', 'small');
}

function fieldWeatherTasks(forecast) {
  const tasks = [];
  if (forecast.wind >= 20) tasks.push('отложить опрыскивание при ветре; перепроверить допустимые условия по инструкции препарата');
  if (forecast.precipitationChance >= 60 || forecast.rainMm >= 5) tasks.push('после осадков осмотреть посевы и не выводить тяжёлую технику на переувлажнённую почву');
  if (forecast.maxTemp >= 30 && forecast.precipitationChance < 30) tasks.push('проверить влажность почвы; поливать только при необходимости и если это предусмотрено хозяйством');
  if (forecast.humidity >= 85) tasks.push('чаще осматривать растения на признаки болезней; влажность сама по себе не является основанием для обработки');
  if (!tasks.length) tasks.push('провести плановый осмотр посевов, отметить влажность почвы и состояние культуры');
  return tasks;
}

function fieldWorkHour(data, hourlyIndices) {
  return hourlyIndices
    .map(hourIndex => ({
      time:data.hourly.time[hourIndex],
      precipitationChance:Number(data.hourly.precipitation_probability?.[hourIndex]),
      precipitation:Number(data.hourly.precipitation?.[hourIndex]),
      temperature:Number(data.hourly.temperature_2m?.[hourIndex]),
      wind:Number(data.hourly.wind_speed_10m?.[hourIndex])
    }))
    .filter(hour => {
      const hourOfDay = Number(hour.time.slice(11, 13));
      return hourOfDay >= 7 && hourOfDay <= 18
        && hour.precipitationChance <= 25
        && hour.precipitation <= 0.1
        && hour.temperature >= 5 && hour.temperature <= 28
        && hour.wind <= 15;
    })
    .sort((a, b) => Math.abs(Number(a.time.slice(11, 13)) - 10) - Math.abs(Number(b.time.slice(11, 13)) - 10))[0]?.time.slice(11, 16) || '';
}

const fieldForecastCache = new Map();
async function fetchFieldForecast(field) {
  const location = fieldWeatherLocation(field);
  if (!location) throw new Error('Для поля не настроено местоположение и в профиле не выбран город.');
  const cacheKey = `${location.latitude.toFixed(3)},${location.longitude.toFixed(3)},${location.timezone || 'Asia/Almaty'}`;
  const cached = fieldForecastCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.promise;
  const params = new URLSearchParams({
    latitude:String(location.latitude),
    longitude:String(location.longitude),
    daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max',
    hourly:'relative_humidity_2m,precipitation_probability,precipitation,temperature_2m,wind_speed_10m',
    timezone:location.timezone || 'Asia/Almaty',
    forecast_days:'7',
    wind_speed_unit:'kmh'
  });
  const promise = (async () => {
    const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
    if (!response.ok) throw new Error(`Open-Meteo returned HTTP ${response.status}`);
    const data = await response.json();
    if (!data.daily?.time?.length || !data.hourly?.time?.length) {
      throw new Error('В ответе Open-Meteo нет почасового или дневного прогноза.');
    }
    return {data, location};
  })();
  fieldForecastCache.set(cacheKey, {expiresAt:Date.now() + 5 * 60 * 1000, promise});
  try {
    return await promise;
  } catch (error) {
    fieldForecastCache.delete(cacheKey);
    throw error;
  }
}

async function loadFieldWeatherPlan(field, panel) {
  panel.replaceChildren();
  appendFieldCalendarSummary(panel, field);
  makePlanMessage(panel, 'Загружаем погодную инструкцию на сегодня…', 'p');
  try {
    const {data, location} = await fetchFieldForecast(field);
    const daily = data.daily;

    panel.replaceChildren();
    appendFieldCalendarSummary(panel, field);
    const source = location.isFarmFallback
      ? `${location.name} (город из профиля; координаты поля не выбраны)`
      : location.name;
    makePlanMessage(panel, `${field.crop} · ${source}`, 'strong');
    makePlanMessage(panel, 'План — общие погодные подсказки, а не схема внесения препаратов или удобрений. Проверяйте состояние культуры и инструкции для неё.', 'p');
    const dayList = document.createElement('ul');
    dayList.className = 'field-plan-days';

    const forecastDays = daily.time.map((day, index) => {
      const hourlyIndices = data.hourly.time
        .map((time, hourIndex) => time.startsWith(day) ? hourIndex : -1)
        .filter(hourIndex => hourIndex >= 0);
      const humidityValues = hourlyIndices
        .map(hourIndex => Number(data.hourly.relative_humidity_2m?.[hourIndex]))
        .filter(Number.isFinite);
      const humidity = humidityValues.length
        ? humidityValues.reduce((sum, value) => sum + value, 0) / humidityValues.length
        : null;
      return {
        day,
        precipitationChance:Number(daily.precipitation_probability_max?.[index]),
        rainMm:Number(daily.precipitation_sum?.[index]),
        wind:Number(daily.wind_speed_10m_max?.[index]),
        maxTemp:Number(daily.temperature_2m_max?.[index]),
        humidity,
        workHour:fieldWorkHour(data, hourlyIndices)
      };
    });

    forecastDays.forEach(forecast => {
      const tasks = fieldWeatherTasks(forecast);
      const date = new Intl.DateTimeFormat('ru-RU', {weekday:'short', day:'numeric', month:'short'})
        .format(new Date(`${forecast.day}T12:00:00`));
      const conditions = [
        Number.isFinite(forecast.precipitationChance) ? `осадки ${Math.round(forecast.precipitationChance)}%` : '',
        Number.isFinite(forecast.rainMm) ? `${formatFieldNumber(forecast.rainMm, 1)} мм` : '',
        Number.isFinite(forecast.wind) ? `ветер до ${Math.round(forecast.wind)} км/ч` : '',
        Number.isFinite(forecast.humidity) ? `средняя влажность воздуха ${Math.round(forecast.humidity)}%` : ''
      ].filter(Boolean).join(' · ');
      const item = document.createElement('li');
      const workTime = forecast.workHour
        ? ` Окно для работ по прогнозу: около ${forecast.workHour}.`
        : ' Подходящего погодного окна для наружных работ по часам не найдено.';
      item.textContent = `${date}: ${tasks.join('; ')}.${workTime}${conditions ? ` Условия: ${conditions}.` : ''}`;
      dayList.append(item);
    });
    const todayForecast = forecastDays[0];
    const todayPanel = document.createElement('section');
    todayPanel.className = 'field-today-instruction';
    makePlanMessage(todayPanel, 'Что сделать сегодня', 'span');
    makePlanMessage(todayPanel, fieldWeatherTasks(todayForecast).join('. '), 'strong');
    makePlanMessage(todayPanel, todayForecast.workHour
      ? `Лучшее погодное окно для работы — около ${todayForecast.workHour}.`
      : 'Подходящего погодного окна для наружных работ по часам сегодня не найдено.', 'small');
    panel.append(todayPanel, dayList);

    const harvestCandidates = forecastDays
      .filter(day => day.precipitationChance <= 30 && day.rainMm <= 1 && day.wind <= 25 && (day.humidity === null || day.humidity <= 75))
      .sort((a, b) => {
        const score = day => day.precipitationChance * 0.45 + day.rainMm * 8 + day.wind * 0.2 + (day.humidity || 0) * 0.05;
        return score(a) - score(b);
      });
    if (harvestCandidates.length) {
      const best = harvestCandidates[0];
      const date = new Intl.DateTimeFormat('ru-RU', {weekday:'long', day:'numeric', month:'long'})
        .format(new Date(`${best.day}T12:00:00`));
      makePlanMessage(panel, `Лучшее погодное окно для уборки (если культура уже созрела): ${date}.`, 'strong');
      makePlanMessage(panel, 'Это не сигнал начинать уборку. Система пока не знает зрелость культуры, влажность зерна, цены и затраты, поэтому не может оценить прибыль или урожайность. Проверьте готовность поля перед решением.', 'p');
    } else {
      makePlanMessage(panel, 'В ближайшем 7-дневном прогнозе нет дня, который проходит базовые погодные условия для уборки (мало осадков, вероятность дождя до 30%, ветер до 25 км/ч).', 'strong');
    }
    makePlanMessage(panel, `Источник: Open-Meteo · прогноз обновлён ${new Intl.DateTimeFormat('ru-RU', {hour:'2-digit', minute:'2-digit'}).format(new Date())}.`, 'small');
  } catch (error) {
    console.error(`Unable to load field weather plan for "${field.name}".`, error);
    panel.replaceChildren();
    appendFieldCalendarSummary(panel, field);
    makePlanMessage(panel, `Не удалось загрузить погодный план: ${error.message || 'неизвестная ошибка'}. Проверьте подключение и повторите попытку.`, 'p');
  }
}

function renderFieldCards() {
  const query = fieldSearch.value.trim().toLocaleLowerCase('ru');
  const currentYear = currentFieldSeasonYear();
  fieldCurrentSeason.textContent = currentYear;
  const visibleFields = fieldRecords.filter(field => {
    const season = fieldSeasonYear(field.createdAt);
    const matchesSeason = fieldFilter !== 'season' || season === currentYear;
    const searchable = `${field.name} ${field.crop} ${field.location} ${field.weatherLocation} ${season}`.toLocaleLowerCase('ru');
    return matchesSeason && searchable.includes(query);
  });
  fieldCards = visibleFields.map(createFieldCard);
  fieldRail.replaceChildren(...fieldCards);
  fieldRail.hidden = visibleFields.length === 0;
  fieldEmpty.hidden = visibleFields.length !== 0;
  fieldRailControls.hidden = visibleFields.length < 2;
  if (visibleFields.length === 0) {
    fieldEmpty.replaceChildren();
    const message = document.createElement('span');
    message.textContent = fieldDataState === 'error'
      ? 'Не удалось загрузить поля. Проверьте подключение к хранилищу и повторите попытку.'
      : fieldDataState === 'loading'
        ? 'Загружаем список полей…'
        : fieldRecords.length
      ? 'По выбранному фильтру поля не найдены.'
      : 'Пока нет полей. Добавьте первое, чтобы начать.';
    fieldEmpty.append(message);
    if (!fieldRecords.length && fieldDataState === 'loaded') {
      const add = document.createElement('button');
      add.type = 'button';
      add.textContent = 'Добавить поле';
      add.addEventListener('click', () => openFieldDialog());
      fieldEmpty.append(add);
    }
  }
  const totalArea = visibleFields.reduce((total, field) => total + field.areaHa, 0);
  fieldResultsCount.textContent = `${fieldCountLabel(visibleFields.length)} · ${formatFieldNumber(totalArea)} га`;
  renderFarmOverviewStats();
  updateRailCount();
}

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
  if (fieldCount) fieldCount.textContent = fieldCards.length
    ? `${String(railActiveIndex()+1).padStart(2,'0')} / ${String(fieldCards.length).padStart(2,'0')}`
    : '00 / 00';
}

function moveRail(delta) {
  const index = Math.max(0, Math.min(fieldCards.length - 1, railActiveIndex() + delta));
  fieldCards[index]?.scrollIntoView({behavior:'smooth', block:'nearest', inline:'center'});
}

fieldSearch.addEventListener('input', renderFieldCards);
document.querySelectorAll('.field-filter').forEach(button => button.addEventListener('click', () => {
  fieldFilter = button.dataset.fieldFilter;
  document.querySelectorAll('.field-filter').forEach(filter => filter.classList.toggle('active', filter === button));
  renderFieldCards();
}));
document.getElementById('fieldPrev')?.addEventListener('click', () => moveRail(-1));
document.getElementById('fieldNext')?.addEventListener('click', () => moveRail(1));
fieldRail?.addEventListener('scroll', updateRailCount, {passive:true});
window.addEventListener('resize', updateRailCount);

fieldForm?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!fieldForm.reportValidity()) return;
  const existing = fieldRecords.find(field => field.id === document.getElementById('fieldId').value);
  const createdAt = existing?.createdAt || new Date().toISOString();
  const values = {
    name:fieldNameInput.value.trim(),
    areaHa:Number(fieldAreaInput.value),
    crop:fieldCropInput.value,
    sowingDate:fieldSowingDateInput.value,
    harvestStart:fieldHarvestStartInput.value,
    harvestEnd:fieldHarvestEndInput.value,
    location:fieldLocationInput.value.trim(),
    weatherLocation:selectedFieldWeatherLocation?.name || '',
    latitude:selectedFieldWeatherLocation?.latitude ?? null,
    longitude:selectedFieldWeatherLocation?.longitude ?? null,
    timezone:selectedFieldWeatherLocation?.timezone || '',
    equipmentCount:nullableFieldNumber(fieldEquipmentInput.value),
    fuelPerHa:nullableFieldNumber(fieldFuelInput.value),
    yieldTPerHa:nullableFieldNumber(fieldYieldInput.value),
    suppliesCostPerHa:nullableFieldNumber(fieldSuppliesCostInput.value),
    pricePerTonKzt:Number(fieldPriceInput.value),
    createdAt
  };
  if (!values.name || !values.location) {
    const invalidInput = values.name ? fieldLocationInput : fieldNameInput;
    invalidInput.setCustomValidity(values.name ? 'Укажите местоположение или ориентир поля.' : 'Введите название поля.');
    invalidInput.reportValidity();
    invalidInput.setCustomValidity('');
    return;
  }
  if (fieldWeatherLocationInput.value.trim() && (!selectedFieldWeatherLocation
    || selectedFieldWeatherLocation.name !== fieldWeatherLocationInput.value.trim())) {
    fieldWeatherLocationStatus.textContent = 'Выберите населённый пункт из списка, чтобы сохранить его координаты.';
    fieldWeatherLocationInput.focus();
    return;
  }
  if (!validDateValue(values.sowingDate) || !validMonthValue(values.harvestStart)
    || !validMonthValue(values.harvestEnd)
    || Boolean(values.harvestStart) !== Boolean(values.harvestEnd)
    || (values.harvestStart && values.harvestEnd && values.harvestStart > values.harvestEnd)) {
    fieldFormError.textContent = 'Укажите корректную дату посева и оба месяца уборки в правильном порядке.';
    fieldFormError.hidden = false;
    return;
  }
  const saveButton = document.getElementById('fieldSaveButton');
  saveButton.disabled = true;
  fieldFormError.hidden = true;
  try {
    let savedField;
    if (supabaseClient && supabaseUser) {
      const row = {
        owner_id:supabaseUser.id,
        name:values.name,
        area_ha:values.areaHa,
        crop:values.crop,
        sowing_date:values.sowingDate || null,
        harvest_start:values.harvestStart ? `${values.harvestStart}-01` : null,
        harvest_end:values.harvestEnd ? `${values.harvestEnd}-01` : null,
        location_label:values.location,
        weather_location:values.weatherLocation,
        latitude:values.latitude,
        longitude:values.longitude,
        timezone:values.timezone || null,
        equipment_count:values.equipmentCount,
        fuel_l_per_ha:values.fuelPerHa,
        avg_yield_t_per_ha:values.yieldTPerHa,
        supplies_cost_per_ha:values.suppliesCostPerHa,
        price_per_t_kzt:values.pricePerTonKzt,
        updated_at:new Date().toISOString()
      };
      const request = existing
        ? supabaseClient.from('farm_fields').update(row).eq('id', existing.id).eq('owner_id', supabaseUser.id)
        : supabaseClient.from('farm_fields').insert(row);
      const {data, error} = await request
        .select('id, name, area_ha, crop, sowing_date, harvest_start, harvest_end, location_label, weather_location, latitude, longitude, timezone, equipment_count, fuel_l_per_ha, avg_yield_t_per_ha, supplies_cost_per_ha, price_per_t_kzt, created_at')
        .single();
      if (error) throw error;
      savedField = mapSupabaseField(data);
      fieldRecords = existing
        ? fieldRecords.map(field => field.id === existing.id ? savedField : field)
        : [savedField, ...fieldRecords];
    } else {
      savedField = {...values, id:existing?.id || window.crypto?.randomUUID?.() || `field-${Date.now()}-${Math.random().toString(36).slice(2)}`};
      const updatedFields = existing
        ? fieldRecords.map(field => field.id === existing.id ? savedField : field)
        : [savedField, ...fieldRecords];
      saveDemoFields(updatedFields);
      fieldRecords = updatedFields;
    }
    fieldDataState = 'loaded';
    fieldDialog.close();
    renderFieldCards();
    renderTodayFieldActivities();
    showAccountNotice(existing ? 'Поле обновлено' : 'Поле добавлено');
  } catch (error) {
    console.error('Unable to save farm field.', error);
    fieldFormError.textContent = `Не удалось сохранить поле: ${error.message || 'неизвестная ошибка'}. Для Supabase проверьте, что выполнен актуальный supabase/schema.sql.`;
    fieldFormError.hidden = false;
  } finally {
    saveButton.disabled = false;
  }
});

document.getElementById('fieldCurrentSeason').textContent = currentFieldSeasonYear();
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
loadFieldData();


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
  yieldSvg.innerHTML = `<defs><linearGradient id="yieldAreaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#8eaf70" stop-opacity=".34"/><stop offset="100%" stop-color="#8eaf70" stop-opacity=".015"/></linearGradient></defs><path class="yield-area" d="${area}" fill="url(#yieldAreaFill)"/><path class="yield-line" d="${line(actual)}" fill="none" stroke="#739653" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path class="yield-forecast" d="${forecastPath}" fill="none" stroke="#b4c99e" stroke-width="2.5" stroke-dasharray="5 6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${markers}<circle class="yield-forecast-point" cx="${forecast[5].x}" cy="${forecast[5].y}" r="5" fill="#b4c99e" stroke="#fff" stroke-width="2"/>`;
  if (yieldLabels) yieldLabels.innerHTML = data.labels.map(label=>`<span>${label}</span>`).join('');
  yieldSvg.querySelectorAll('.chart-point').forEach(point=>{
    const show=()=>{const i=Number(point.dataset.index);const forecastValue=data.forecast[i];yieldTooltip.innerHTML=`<b>${data.labels[i]}</b><span>Факт: ${data.actual[i].toFixed(1)} т/га<br>Прогноз: ${forecastValue.toFixed(1)} т/га</span>`;yieldTooltip.hidden=false;const x=Number(point.getAttribute('cx'))/W*100;yieldTooltip.style.left=`clamp(0px, ${x}%, calc(100% - 118px))`;};
    point.addEventListener('pointerenter',show);point.addEventListener('focus',show);point.addEventListener('click',show);point.addEventListener('pointerleave',()=>{if(document.activeElement!==point)yieldTooltip.hidden=true;});point.addEventListener('blur',()=>yieldTooltip.hidden=true);
  });
}
renderYieldChart();
document.querySelectorAll('.period-btn').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.period-btn').forEach(item=>item.classList.toggle('active',item===btn));renderYieldChart(btn.dataset.period);}));
document.getElementById('exportAnalytics')?.addEventListener('click',()=>{
  const fieldSummary=getFieldSummary();
  const financialSummary=getFinancialSummary();
  const rows=[
    ['Раздел','Показатель','Значение'],
    ['Локация','Город',analyticsClimateLocation?.city || 'Не указан'],
    ['Локация','Страна',analyticsClimateLocation?.country || 'Не указана'],
    ['Данные хозяйства','Статус','Расчёт по сохранённым полям'],
    ['Данные хозяйства','Количество полей',fieldSummary.fieldCount],
    ['Данные хозяйства','Площадь',`${formatFieldNumber(fieldSummary.totalArea)} га`],
    ['Данные хозяйства','Средняя урожайность',fieldSummary.averageYield === null ? 'Нет данных' : `${formatFieldNumber(fieldSummary.averageYield)} т/га`],
    ['Данные хозяйства','Ожидаемый объём урожая',fieldSummary.fieldsWithYield ? `${formatFieldNumber(fieldSummary.expectedHarvest)} т` : 'Нет данных'],
    ['Финансы','Расходы на расходники',formatKzt(financialSummary.supplyExpenses)],
    ['Финансы','Чистая прибыль',financialSummary.fieldsWithProfit.length ? formatKzt(financialSummary.netProfit) : 'Нет данных об урожайности или расходниках'],
    ...fieldRecords.map(field=>[
      'Поле',
      field.name,
      field.crop,
      `${formatFieldNumber(field.areaHa)} га`,
      field.yieldTPerHa === null ? 'Урожайность не указана' : `${formatFieldNumber(field.yieldTPerHa)} т/га`,
      `Выручка: ${field.yieldTPerHa === null ? 'нет данных' : formatKzt(field.areaHa * field.yieldTPerHa * field.pricePerTonKzt)}`,
      `Расходники: ${field.suppliesCostPerHa === null ? 'не указаны' : formatKzt(field.areaHa * field.suppliesCostPerHa)}`,
      `Чистая прибыль: ${field.yieldTPerHa === null || field.suppliesCostPerHa === null
        ? 'нет данных'
        : formatKzt(field.areaHa * field.yieldTPerHa * field.pricePerTonKzt - field.areaHa * field.suppliesCostPerHa)}`
    ])
  ];
  if (analyticsClimateData) {
    rows.push(
      ['Open-Meteo','Период',`${analyticsClimateData.startDate} — ${analyticsClimateData.endDate}`],
      ['Open-Meteo','Средняя температура',`${document.getElementById('climateAverageTemp').textContent} °C`],
      ['Open-Meteo','Осадки за период',`${document.getElementById('climatePrecipTotal').textContent} мм`],
      ['Open-Meteo','Дней с осадками',document.getElementById('climateWetDays').textContent],
      ['История Open-Meteo','Дата','Средняя температура, °C','Минимум, °C','Максимум, °C','Осадки, мм'],
      ...analyticsClimateData.days.map(day=>['История Open-Meteo',day.date,day.mean,day.minimum,day.maximum,day.precipitation])
    );
  } else {
    rows.push(['Open-Meteo','Статус','Климатические данные не загружены']);
  }
  const csv='\ufeff'+rows.map(row=>row.map(value=>'"'+String(value).replaceAll('"','""')+'"').join(';')).join('\n');
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`egos-analytics-${analyticsClimateLocation?.countryCode || 'report'}.csv`;a.click();URL.revokeObjectURL(url);
  showAccountNotice(analyticsClimateData?'Отчёт EGOS с климатическими данными Open-Meteo подготовлен.':'Отчёт подготовлен; данные Open-Meteo пока недоступны.');
});

const assistantForm = document.getElementById('assistantForm');
const assistantInput = document.getElementById('assistantInput');
const assistantMessages = document.getElementById('assistantMessages');
const assistantSendButton = document.getElementById('assistantSend');
const assistantStatus = document.getElementById('assistantStatus');
const assistantConnection = document.getElementById('assistantConnection');
const assistantHistory = [];
let assistantRequestPending = false;

function appendAssistantMessage(role, text) {
  const message = document.createElement('div');
  message.className = `message ${role === 'user' ? 'user-message' : role === 'error' ? 'assistant-error' : 'bot-message'}`;
  message.textContent = text;
  assistantMessages.append(message);
  assistantMessages.scrollTop = assistantMessages.scrollHeight;
}

async function assistantErrorText(error) {
  const response = error?.context;
  if (response && typeof response.clone === 'function') {
    try {
      const body = await response.clone().json();
      if (typeof body?.error === 'string') return body.error;
    } catch (parseError) {
      console.warn('Unable to parse the assistant error response.', parseError);
    }
  }
  return error?.message || 'Не удалось получить ответ от помощника.';
}

async function sendAssistantQuestion(question) {
  const message = question.trim();
  if (!message || assistantRequestPending) return;
  if (!supabaseClient) {
    appendAssistantMessage('error', 'Сначала настройте подключение Supabase и перезагрузите страницу.');
    return;
  }
  if (!supabaseUser) {
    appendAssistantMessage('error', 'Войдите в аккаунт Supabase, чтобы безопасно передать помощнику данные своих полей.');
    openAuthDialog();
    return;
  }
  if (fieldDataState === 'loading') {
    appendAssistantMessage('error', 'Подождите, пока загрузятся поля хозяйства.');
    return;
  }
  if (fieldDataState === 'error') {
    appendAssistantMessage('error', 'Не удалось загрузить поля. Проверьте подключение, затем повторите вопрос.');
    return;
  }

  assistantRequestPending = true;
  assistantInput.value = '';
  assistantSendButton.disabled = true;
  assistantInput.disabled = true;
  appendAssistantMessage('user', message);
  assistantStatus.textContent = 'Gemini · отправляем запрос';
  assistantConnection.textContent = 'Анализирую ваши поля…';
  try {
    const fields = fieldRecords.map(field => ({
      id:field.id,
      name:field.name,
      crop:field.crop,
      areaHa:field.areaHa,
      location:field.location,
      weatherLocation:field.weatherLocation,
      latitude:field.latitude,
      longitude:field.longitude,
      timezone:field.timezone,
      sowingDate:field.sowingDate,
      harvestStart:field.harvestStart,
      harvestEnd:field.harvestEnd,
      equipmentCount:field.equipmentCount,
      fuelPerHa:field.fuelPerHa,
      yieldTPerHa:field.yieldTPerHa,
      pricePerTonKzt:field.pricePerTonKzt,
      suppliesCostPerHa:field.suppliesCostPerHa,
      createdAt:field.createdAt
    }));
    const {data, error} = await supabaseClient.functions.invoke('egos-ai-assistant', {
      body:{
        message,
        fields,
        history:assistantHistory.slice(-8)
      }
    });
    if (error) throw error;
    if (typeof data?.answer !== 'string' || !data.answer.trim()) {
      throw new Error('Сервер помощника вернул пустой ответ.');
    }
    assistantHistory.push({role:'user', content:message}, {role:'assistant', content:data.answer});
    appendAssistantMessage('assistant', data.answer);
    assistantStatus.textContent = 'Gemini · подключён';
    assistantConnection.textContent = `${fieldRecords.length} полей в контексте`;
  } catch (error) {
    console.error('EGOS AI request failed.', error);
    appendAssistantMessage('error', `Не удалось получить ответ: ${await assistantErrorText(error)}`);
    assistantStatus.textContent = 'Gemini · проверьте настройки';
    assistantConnection.textContent = 'Не удалось подключиться';
  } finally {
    assistantRequestPending = false;
    assistantSendButton.disabled = false;
    assistantInput.disabled = false;
    assistantInput.focus();
  }
}

assistantForm?.addEventListener('submit', event => {
  event.preventDefault();
  sendAssistantQuestion(assistantInput.value);
});
document.querySelectorAll('.suggestion[data-prompt]').forEach(button => {
  button.addEventListener('click', () => sendAssistantQuestion(button.dataset.prompt || ''));
});

// A shared flowing-line backdrop and click ripples across every section.
const ambientCanvas = document.getElementById('ambientLines');
const ambientContext = ambientCanvas?.getContext('2d');
const heroPhoto = document.querySelector('.hero-photo');
heroPhoto?.addEventListener('error', () => { heroPhoto.hidden = true; }, {once:true});
if (ambientCanvas && ambientContext) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pointer = { x: 0, y: 0, active: false };
  let width = 0;
  let height = 0;
  let time = 0;
  let animationFrame = 0;
  const lineCount = 30;

  function drawAmbientLines() {
    ambientContext.clearRect(0, 0, width, height);
    ambientContext.lineWidth = 1;
    for (let i = 0; i < lineCount; i++) {
      const position = i / (lineCount - 1) - 0.5;
      ambientContext.globalAlpha = 0.035 + (1 - Math.abs(position) * 2) * 0.075;
      ambientContext.beginPath();
      for (let step = 0; step <= 64; step++) {
        const progress = step / 64;
        const x = progress * width;
        const wave = Math.sin(progress * Math.PI * 2 + time * 0.38 + position * 2.4);
        const twist = Math.cos((progress - 0.28 - Math.sin(time * 0.18) * 0.08) * Math.PI + position * 2.2);
        let y = height * 0.5 + position * Math.min(height * 0.88, width * 0.52) * twist + wave * height * 0.035;
        if (pointer.active) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const falloff = Math.exp(-(dx * dx + dy * dy) / 22000);
          y += (dy / (Math.abs(dy) + 24)) * falloff * 34;
        }
        if (step === 0) ambientContext.moveTo(x, y);
        else ambientContext.lineTo(x, y);
      }
      ambientContext.strokeStyle = '#77936b';
      ambientContext.stroke();
    }
    ambientContext.globalAlpha = 1;
  }

  function resizeAmbientCanvas() {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    ambientCanvas.width = Math.round(width * pixelRatio);
    ambientCanvas.height = Math.round(height * pixelRatio);
    ambientContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    drawAmbientLines();
  }

  function animateAmbient(now) {
    animationFrame = 0;
    time = now / 1000;
    drawAmbientLines();
    if (!document.hidden && !reduceMotion) animationFrame = requestAnimationFrame(animateAmbient);
  }

  function startAmbientAnimation() {
    if (!document.hidden && !reduceMotion && !animationFrame) animationFrame = requestAnimationFrame(animateAmbient);
  }

  window.addEventListener('resize', resizeAmbientCanvas);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) startAmbientAnimation();
    else if (animationFrame) {
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
    }
  });
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduceMotion) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
    if (!animationFrame) drawAmbientLines();
  });
  document.addEventListener('pointerleave', () => {
    pointer.active = false;
    if (!animationFrame) drawAmbientLines();
  });
  document.addEventListener('click', event => {
    if (reduceMotion) return;
    const ripple = document.createElement('span');
    ripple.className = 'ambient-ripple';
    ripple.style.left = `${event.clientX}px`;
    ripple.style.top = `${event.clientY}px`;
    document.body.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), {once:true});
  });
  resizeAmbientCanvas();
  startAmbientAnimation();
}
