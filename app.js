/* 도쿄 IRL — 12/27–29 맛집·행사 지도 */
(() => {
  'use strict';

  /* ============================================================
     에디션 — 🇯🇵 도쿄(기존) / 🇰🇷 서울(히든아카이브+56선)
     같은 앱이 두 도시를 오가므로 데이터·분류·권역·지도를 에디션마다 갈아 끼운다.
     ============================================================ */
  const TOKYO_PLACES = window.PLACES || [];
  const KR_PLACES = window.KR_PLACES || [];
  const KR_META = window.KR_META || { cats: [], regions: [] };
  // 주소에 ?edition=kr이 없으면 늘 도쿄로 연다. 도시를 바꾸면 주소만 고쳐 두어 새로고침은 그 도시를 유지한다.
  function editionFromLocation() {
    try {
      const q = new URLSearchParams(location.search);
      const e = (q.get('edition') || q.get('region') || '').toLowerCase();
      if (e === 'kr' || e === 'seoul') return 'kr';
      if (e === 'jp' || e === 'tokyo') return 'jp';
    } catch (e) { }
    return 'jp';
  }
  let edition = editionFromLocation();

  let P = [];
  let byId = {};

  /* 1차 칩(전체·음식·장소·지역) 안에서 2차 칩이 갈린다 */
  const TOKYO_CATS = [
    { key: 'ramen', label: '라멘', emoji: '🍜', tier: 'food' },
    { key: 'sushi', label: '스시', emoji: '🍣', tier: 'food' },
    { key: 'yakiniku', label: '야키니쿠', emoji: '🥩', tier: 'food' },
    { key: 'tonkatsu', label: '돈카츠', emoji: '🐷', tier: 'food' },
    { key: 'udon', label: '우동·소바', emoji: '🍲', tier: 'food' },
    { key: 'teppan', label: '철판구이', emoji: '🥩', tier: 'food' },
    { key: 'sukiyaki', label: '스키야키·샤부', emoji: '🍲', tier: 'food' },
    { key: 'yakitori', label: '야키토리', emoji: '🍢', tier: 'food' },
    { key: 'unagi', label: '장어·텐동', emoji: '🍱', tier: 'food' },
    { key: 'don', label: '덮밥', emoji: '🍚', tier: 'food' },
    { key: 'gyoza', label: '교자·중화', emoji: '🥟', tier: 'food' },
    { key: 'izakaya', label: '이자카야·모츠', emoji: '🍻', tier: 'food' },
    { key: 'cafe', label: '카페·디저트', emoji: '☕', tier: 'food' },
    { key: 'event', label: '행사', emoji: '🎡', tier: 'place' },
    { key: 'spot', label: '볼거리·명소', emoji: '📸', tier: 'place' },
    { key: 'sauna', label: '사우나', emoji: '♨️', tier: 'place' },
    { key: 'stay', label: '숙소·공항', emoji: '🏨', tier: 'place' },
  ];
  const TOKYO_TIERS = [
    { key: 'all', label: '전체' },
    { key: 'food', label: '음식', emoji: '🍽' },
    { key: 'place', label: '장소', emoji: '📍' },
    { key: 'region', label: '지역', emoji: '🗺' },
  ];

  /* 지역 10권역 — data.js의 area 값을 권역으로 묶는다 */
  const TOKYO_REGIONS = [
    { key: 'asakusa', label: '아사쿠사', areas: ['아사쿠사', '구라마에', '긴시초'] },
    { key: 'shibuya', label: '시부야·하라주쿠', areas: ['시부야', '하라주쿠', '요요기공원', '오모테산도', '에비스', '센다가야', '사사즈카'] },
    { key: 'shinjuku', label: '신주쿠', areas: ['신주쿠', '가부키초', '니시신주쿠', '다카다노바바', '요츠야', '가구라자카'] },
    { key: 'ueno', label: '우에노·아키바', areas: ['우에노', '아키하바라', '오카치마치', '유시마', '혼고', '카메이도'] },
    { key: 'ginza', label: '긴자·도쿄역', areas: ['긴자', '히가시긴자', '유라쿠초', '마루노우치', '도쿄역', '니혼바시', '교바시', '츠키지', '가야바초', '몬젠나카초', '도요스', '간다', '간다·진보초', '이다바시', '신토미초'] },
    { key: 'akasaka', label: '아카사카·타카나와', areas: ['아카사카', '롯폰기', '미나토', '미타', '아자부주반', '신바시', '시나가와', '타카나와', '가마타', '오이마치'] },
    { key: 'ikebukuro', label: '이케부쿠로·네리마', areas: ['이케부쿠로', '도시마엔'] },
    { key: 'odaiba', label: '오다이바', areas: ['오다이바'] },
    { key: 'enoshima', label: '에노시마·가마쿠라', areas: ['에노시마', '가마쿠라'] },
    { key: 'yokohama', label: '요코하마', areas: ['요코하마'] },
  ];
  const TOKYO_COLORS = {
    ramen: '#E4593C', sushi: '#3B6FE0', yakiniku: '#A8472F', tonkatsu: '#D9861F',
    udon: '#5B8C57', teppan: '#8C3B2E', sukiyaki: '#B0453C', yakitori: '#C2662B',
    unagi: '#96702F', don: '#6B7F3A', gyoza: '#A65A2E',
    izakaya: '#B0503F', cafe: '#6F5A4E',
    event: '#8A5CF0', spot: '#2F8F6B', sauna: '#2C9A8A', stay: '#5B6ABF',
  };
  const KR_LABELS = {};
  (KR_META.cats || []).forEach(c => { KR_LABELS['kr_' + c.key] = c; });
  const KR_COLORS = {
    space: '#8A5CF0', cafe: '#B08050', shop: '#D9861F', music: '#2F8F6B',
    bar: '#B0503F', food: '#E4593C', play: '#3B6FE0', heal: '#2C9A8A',
  };
  const KR_CATS = (KR_META.cats || []).map(c => ({ key: c.key, label: c.label, emoji: c.emoji, tier: 'kr' }));
  const KR_TIERS = [
    { key: 'all', label: '전체' },
    ...KR_CATS.map(c => ({ key: 'cat:' + c.key, label: c.label, emoji: c.emoji })),
    { key: 'region', label: '지역', emoji: '🗺' },
  ];

  let CATS = TOKYO_CATS;
  let CAT_BY_KEY = {};
  let FOOD_CATS = [];
  let PLACE_CATS = [];
  let FOOD_KEYS = [];
  let PLACE_KEYS = [];
  let TIERS = TOKYO_TIERS;
  let REGIONS = TOKYO_REGIONS;
  let REGION_BY_KEY = {};
  let AREA_REGION = {};
  let CAT_COLOR = TOKYO_COLORS;
  let STAY_EMOJI = { 's50': '🏨', 's52': '✈️' };

  const regionOf = p => edition === 'kr' ? (p.region || null) : (AREA_REGION[p.area] || null);
  const inRegion = (p, key) => !!key && (edition === 'kr'
    ? p.region === key
    : (REGION_BY_KEY[key] ? REGION_BY_KEY[key].areas.includes(p.area) : false));

  /* 날짜는 data.js의 TRIP_DAYS가 정한다 — 한 줄 더 넣으면 캘린더와 일정 화면이 함께 늘어난다 */
  const TRIP_DAYS = (window.TRIP_DAYS || [{ d: 27, dow: '일' }]).slice().sort((a, b) => a.d - b.d);
  const TRIP_PLAN = window.TRIP_PLAN || {};
  /* 실제 역 좌표·노선 색·블록 간 이동 세그먼트 (data.js) */
  const TRIP_STATIONS = window.TRIP_STATIONS || {};
  const TRIP_LINES = window.TRIP_LINES || {};
  const TRIP_TRANSIT = window.TRIP_TRANSIT || {};
  const DAY_CFG = Object.fromEntries(TRIP_DAYS.map(d => [d.d, d]));
  const DAYS = TRIP_DAYS.map(d => d.d);
  const DOW = Object.fromEntries(TRIP_DAYS.map(d => [d.d, d.dow]));

  const state = {
    tier: 'all',    // 'all' | 'food' | 'place' | 'region'
    cat: null,      // food/place 안의 세부 카테고리 (null = 그 tier 전체)
    region: null,   // region 안의 권역 (null = 지역 전체)
    day: null,
    planTab: 'plan', // 날짜를 고르면 'plan'(일정) / 'explore'(그 날 열리는 행사·장소)
    view: 'list',
    liked: new Set(loadLiked()),
  };

  /* ---------- 저장 ---------- */
  function loadLiked() {
    try { return JSON.parse(localStorage.getItem('tokyo-irl.liked.v1') || '[]'); } catch (e) { return []; }
  }
  function saveLiked() {
    try { localStorage.setItem('tokyo-irl.liked.v1', JSON.stringify([...state.liked])); } catch (e) { }
  }

  /* ---------- 에디션 갈아 끼우기 ---------- */
  let HOME = { center: { lat: 35.667, lng: 139.740 }, zoom: 13 };

  function applyEdition(key) {
    edition = key === 'kr' ? 'kr' : 'jp';
    try {
      const u = new URL(location.href);
      u.searchParams.delete('region');
      if (edition === 'kr') u.searchParams.set('edition', 'kr'); else u.searchParams.delete('edition');
      if (u.href !== location.href) history.replaceState(history.state, '', u);
    } catch (e) { }
    if (edition === 'kr') {
      P = KR_PLACES;
      CATS = KR_CATS;
      TIERS = KR_TIERS;
      REGIONS = (KR_META.regions || []).map(r => ({ key: r.key, label: r.label }));
      REGION_BY_KEY = Object.fromEntries(REGIONS.map(r => [r.key, r]));
      AREA_REGION = {};
      CAT_COLOR = KR_COLORS;
      STAY_EMOJI = {};
      HOME = {
        center: { lat: 37.5445, lng: 126.9955 },
        zoom: window.innerWidth < 900 ? 12 : 13,
      };
    } else {
      P = TOKYO_PLACES;
      CATS = TOKYO_CATS;
      TIERS = TOKYO_TIERS;
      REGIONS = TOKYO_REGIONS;
      REGION_BY_KEY = Object.fromEntries(REGIONS.map(r => [r.key, r]));
      AREA_REGION = {};
      REGIONS.forEach(r => (r.areas || []).forEach(a => { AREA_REGION[a] = r.key; }));
      CAT_COLOR = TOKYO_COLORS;
      STAY_EMOJI = { 's50': '🏨', 's52': '✈️' };
      HOME = { center: { lat: 35.667, lng: 139.740 }, zoom: window.innerWidth < 900 ? 13 : 14 };
    }
    CAT_BY_KEY = Object.fromEntries(CATS.map(c => [c.key, c]));
    FOOD_CATS = CATS.filter(c => c.tier === 'food');
    PLACE_CATS = CATS.filter(c => c.tier === 'place');
    FOOD_KEYS = FOOD_CATS.map(c => c.key);
    PLACE_KEYS = PLACE_CATS.map(c => c.key);
    byId = Object.fromEntries(P.map(p => [p.id, p]));
    state.tier = 'all';
    state.cat = null;
    state.region = null;
    state.day = null;
    state.planTab = 'plan';
    state.view = 'list';
    document.body.dataset.edition = edition;
    document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.view === 'list'));
    document.body.classList.remove('liked-view');
  }

  // 한글 글꼴(Pretendard)은 글자 묶음별 파일 92개로 나뉘어, 처음 보는 글자가 화면에 나올 때마다
  // 그 파일을 받고 문서 전체를 다시 배치한다(사파리에서 스크롤 중 70~180ms 멈춤). 데이터에 쓰인 글자를
  // 처음에 한꺼번에 받아 두면, 다시 배치는 카드가 적은 첫 화면에서 한 번으로 끝난다.
  const glyphsDone = {};
  function preloadGlyphs() {
    if (glyphsDone[edition] || !document.fonts || !document.fonts.load) return;
    glyphsDone[edition] = true;
    const text = [...new Set(JSON.stringify(P).replace(/[\x00-\x7f]/g, ''))].join('');
    document.fonts.load('16px "Pretendard Variable"', text).catch(() => { });
  }

  function switchEdition(k) {
    stopPlayback(true);
    closeSheet();
    applyEdition(k);
    preloadGlyphs();
    renderDates();
    renderFilters();
    renderAll();
    const el = $('#list');
    if (el) el.scrollTop = 0;
    fitPending = true;
    if (map) {
      map.panTo(HOME.center);
      map.setZoom(HOME.zoom);
      drawMarkers();
      fitAll();
    } else if (state.view === 'map') {
      initMap().then(() => { drawMarkers(); fitAll(); }).catch(() => { });
    }
    toast(edition === 'kr' ? `서울 ${P.length}곳 — 히든아카이브 + 56선 + 핫플 12` : `도쿄 ${P.length}곳 — 12/26–31`);
  }

  /* ---------- 유틸 ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const emojiOf = p => STAY_EMOJI[p.id] || p.emoji;
  // 구글맵: 좌표가 아니라 상호(현지 이름 + 주소)로 찾아 가게 페이지가 열리게.
  // 이름+주소로 한 곳에 안 잡히는 가게·행사는 data.js의 gq(가게 이름 또는 행사장)로 찾는다.
  const placeQuery = p => encodeURIComponent(p.gq || [p.nameJa || p.name, p.address].filter(Boolean).join(' '));
  const gmapPlace = p => `https://www.google.com/maps/search/?api=1&query=${placeQuery(p)}`;
  // 구글 지도 앱 아이콘 모양의 4색 핀
  const GMAP_ICON = `<svg class="gm-ic" viewBox="0 0 92.3 132.3" aria-hidden="true"><path fill="#1a73e8" d="M60.2 2.2C55.8.8 51 0 46.1 0 32 0 19.3 6.4 10.8 16.5l21.8 18.3L60.2 2.2z"/><path fill="#ea4335" d="M10.8 16.5C4.1 24.5 0 34.9 0 46.1c0 8.7 1.7 15.7 4.6 22l28-33.3-21.8-18.3z"/><path fill="#4285f4" d="M46.2 28.5c9.8 0 17.7 7.9 17.7 17.7 0 4.3-1.6 8.3-4.2 11.4 0 0 13.9-16.6 27.5-32.7-5.6-10.8-15.3-19-27-22.7L32.6 34.8c3.3-3.8 8.1-6.3 13.6-6.3"/><path fill="#fbbc04" d="M46.2 63.8c-9.8 0-17.7-7.9-17.7-17.7 0-4.3 1.5-8.3 4.1-11.3l-28 33.3c4.8 10.6 12.8 19.2 21 29.9l34.1-40.5c-3.3 3.9-8.1 6.3-13.5 6.3"/><path fill="#34a853" d="M59.1 109.2c15.4-24.1 33.3-35 33.3-63 0-7.7-1.9-14.9-5.2-21.3L25.6 98c2.6 3.4 5.3 7.3 7.9 11.3 9.4 14.5 6.8 23.1 12.8 23.1s3.4-8.7 12.8-23.2"/></svg>`;
  const gmapRoute = p => `https://www.google.com/maps/dir/?api=1&destination=${placeQuery(p)}`;

  // 카드·지도 핀·일정 줄의 사진은 76~96px 정사각형이다. 원본(720~900px, 장당 ~100KB) 대신
  // tools/thumbs.mjs가 만든 240px WebP(장당 ~10KB)를 쓴다. 아직 썸네일이 없는 새 사진은 원본으로 대신한다.
  const thumbOf = p => (p.photo || '').replace(/^assets\/photos\/(.+)\.\w+$/, 'assets/thumbs/$1.webp');
  window.__thumbErr = img => {
    const full = img.dataset.full;
    if (full && img.getAttribute('src') !== full) { img.removeAttribute('data-full'); img.src = full; return; }
    img.style.opacity = 0;
    if (img.parentNode && img.parentNode.classList.contains('card-media'))
      img.after(Object.assign(document.createElement('div'), { className: 'imgfallback' }));
  };
  const thumbImg = (p, attrs) => `<img src="${esc(thumbOf(p))}" data-full="${esc(p.photo)}" onerror="__thumbErr(this)" decoding="async" ${attrs || 'alt=""'}>`;

  function hoursOf(p) {
    if (p.hours) return p.hours;   // data.js가 직접 준 영업시간 (볼거리·명소)
    if (p.cat === 'event') return (p.schedule || '').split('·')[0].trim();
    const t = p.tip || '';
    const parts = t.split(/,\s*/);
    for (const x of parts) if (/\d{1,2}:\d{2}/.test(x)) return x.replace(/^[,·\s]+/, '').slice(0, 26);
    return '';
  }

  function matches(p) {
    if (edition === 'kr') {
      if (state.tier === 'cat') return p.cat === state.cat;
      if (state.tier === 'region') return !state.region || p.region === state.region;
      return true;
    }
    if (p.cat === 'event' && state.day && !(p.days || []).includes(state.day)) return false;
    if (state.tier === 'food') return FOOD_KEYS.includes(p.cat) && (!state.cat || p.cat === state.cat);
    if (state.tier === 'place') return PLACE_KEYS.includes(p.cat) && (!state.cat || p.cat === state.cat);
    if (state.tier === 'region') return !state.region || inRegion(p, state.region);
    return true;
  }

  // 권역 안에서는 행사·볼거리·사우나가 앞, 음식이 뒤. 날짜를 고른 날은 그 날 열리는 행사가 맨 앞.
  const typeRank = p => p.cat === 'event' ? 0 : p.cat === 'spot' ? 1 : (p.cat === 'sauna' || p.cat === 'stay') ? 2 : 3;

  function results() {
    let list = P.filter(matches);
    if (edition === 'kr') {
      // 서울은 구역을 골라도 골목 순서가 뒤죽박죽이지 않게 카테고리 → 이름 순으로 고정
      list = list.slice().sort((a, b) => a.n - b.n);
      return list;
    }
    // 장소·지역 모드에서는 행사 → 볼거리·명소 → 사우나·숙소 → 음식 순으로 줄을 세운다
    if (state.tier === 'region' || state.tier === 'place') {
      const dayRank = p => (state.day && p.cat === 'event' && (p.days || []).includes(state.day)) ? 0 : 1;
      list = list.slice().sort((a, b) => dayRank(a) - dayRank(b) || typeRank(a) - typeRank(b) || a.n - b.n);
    } else if (state.day) {
      const rank = p => (p.cat === 'event' && (p.days || []).includes(state.day)) ? 0 : 1;
      list = list.slice().sort((a, b) => rank(a) - rank(b) || a.n - b.n);
    }
    return list;
  }


  /* ---------- 날짜 스트립 ---------- */
  // 점은 그 날 실제 일정(지역 블록이나 장소)이 하나라도 있을 때만. 26·30·31은 메모만 있어 비어 있다.
  function dayHasPlan(d) { return planBlocks(d).length > 0; }

  // 도시 토글은 날짜 스트립 바깥(#edSw)에 고정하고, 스트립은 오른쪽 남은 너비만 가로로 스크롤한다
  function editionButtonsHTML() {
    return `<button class="edbtn ${edition === 'jp' ? 'on' : ''}" data-ed="jp" role="tab" aria-selected="${edition === 'jp'}">
        <em>🇯🇵</em><span>도쿄</span>
      </button>
      <button class="edbtn ${edition === 'kr' ? 'on' : ''}" data-ed="kr" role="tab" aria-selected="${edition === 'kr'}">
        <em>🇰🇷</em><span>서울</span>
      </button>`;
  }

  function bindEditionSwitch() {
    document.querySelectorAll('#edSw .edbtn').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.ed;
        if (k === edition) {
          // 이미 고른 도시를 다시 누르면 전체 보기로
          if (state.day !== null) { state.day = null; state.planTab = 'plan'; stopPlayback(true); fitPending = true; renderDates(); renderAll(); }
          else if (state.tier !== 'all' || state.cat || state.region) { state.tier = 'all'; state.cat = null; state.region = null; afterFilterChange(true); }
          return;
        }
        switchEdition(k);
      };
    });
  }

  function renderDates() {
    const sw = $('#edSw');
    const wrap = $('#dateStrip');
    document.body.dataset.edition = edition;
    sw.innerHTML = editionButtonsHTML();
    bindEditionSwitch();
    if (edition === 'kr') {
      wrap.innerHTML = `<span class="ednote">네이버 히든아카이브 · 핫플 · ${P.length}곳</span>`;
      return;
    }
    wrap.innerHTML = DAYS.map(d => {
        const cfg = DAY_CFG[d] || {};
        const has = dayHasPlan(d);
        return `
        <button class="day ${has ? 'has-plan' : ''} ${state.day === d ? 'on' : ''}" data-day="${d}" title="${esc([`12/${d}`, cfg.note].filter(Boolean).join(' · '))}">
          <span class="day-w">${esc(DOW[d] || '')}</span>
          <span class="day-n">${d}</span>
        </button>`;
      }).join('');
    wrap.querySelectorAll('.day').forEach(b => b.onclick = () => {
      const v = b.dataset.day;
      const d = v === 'all' ? null : +v;
      stopPlayback(true);
      // 이미 고른 날짜를 다시 누르면 전체 보기로
      state.day = (d !== null && d === state.day) ? null : d;
      state.planTab = 'plan';
      fitPending = true;             // 날짜를 고를 때만 루트에 맞춘다
      if (state.view !== 'list') {   // 가고싶음 탭에 있었어도 날짜를 고르면 그 날 일정으로
        state.view = 'list';
        document.body.classList.remove('liked-view');
        document.querySelectorAll('#tabbar button').forEach(x => x.classList.toggle('on', x.dataset.view === 'list'));
      }
      renderDates(); renderAll();
      syncMapCats();
    });
  }

  /* ---------- 2단 칩 필터 ---------- */
  const countBy = pred => P.filter(pred).length;
  function tierCount(key) {
    if (edition === 'kr') {
      if (key === 'all') return P.length;
      if (key === 'region') return REGIONS.length;
      return countBy(p => p.cat === key.replace('cat:', ''));
    }
    if (key === 'all') return P.length;
    if (key === 'food') return countBy(p => FOOD_KEYS.includes(p.cat));
    if (key === 'place') return countBy(p => PLACE_KEYS.includes(p.cat));
    return REGIONS.length;
  }
  function subItems() {
    if (edition === 'kr') {
      if (state.tier !== 'region') return [];
      return [
        { key: '', label: '서울 전체', n: P.length },
        ...REGIONS.map(r => ({ key: r.key, label: r.label, n: countBy(p => p.region === r.key) })),
      ];
    }
    if (state.tier === 'food') return [
      { key: '', label: '음식 전체', n: countBy(p => FOOD_KEYS.includes(p.cat)) },
      ...FOOD_CATS.map(c => ({ key: c.key, label: c.label, n: countBy(p => p.cat === c.key) })),
    ];
    if (state.tier === 'place') return [
      { key: '', label: '장소 전체', n: countBy(p => PLACE_KEYS.includes(p.cat)) },
      ...PLACE_CATS.map(c => ({ key: c.key, label: c.label, n: countBy(p => p.cat === c.key) })),
    ];
    if (state.tier === 'region') return [
      { key: '', label: '지역 전체', n: P.length },
      ...REGIONS.map(r => ({ key: r.key, label: r.label, n: countBy(p => r.areas.includes(p.area)) })),
    ];
    return [];
  }
  function subSelected(key) {
    return state.tier === 'region' ? (state.region || '') === key : (state.cat || '') === key;
  }
  function filterTitle() {
    if (edition === 'kr') {
      if (state.tier === 'region') return state.region ? (REGION_BY_KEY[state.region] || {}).label || '지역' : '서울 전체';
      if (state.tier === 'cat') return (CAT_BY_KEY[state.cat] || {}).label || '서울';
      return '서울 전체';
    }
    if (state.tier === 'region') return state.region ? REGION_BY_KEY[state.region].label : '지역 전체';
    if (state.tier === 'food') return state.cat ? CAT_BY_KEY[state.cat].label : '음식 전체';
    if (state.tier === 'place') return state.cat ? CAT_BY_KEY[state.cat].label : '장소 전체';
    return '전체';
  }

  // 필터를 바꾸면 목록과 지도가 같은 조건을 따른다
  function afterFilterChange(fit) {
    stopPlayback(true);
    renderFilters();
    renderList();
    syncMapCats();
    if (map && !planMode()) {
      drawMarkers();
      if (fit) fitAll();
    }
  }
  function setTier(k) {
    if (edition === 'kr') {
      if (k === 'all') { state.tier = 'all'; state.cat = null; state.region = null; }
      else if (k === 'region') { state.tier = 'region'; state.cat = null; state.region = null; }
      else { state.tier = 'cat'; state.cat = k.replace('cat:', ''); state.region = null; }
      afterFilterChange(true);
      return;
    }
    state.tier = k;
    state.cat = null;
    state.region = null;
    afterFilterChange(true);
  }
  function setSub(k) {
    if (state.tier === 'region') state.region = k || null;
    else state.cat = k || null;
    afterFilterChange(true);
  }

  function renderFilters() {
    const row = $('#catRow');
    const isOn = t => edition === 'kr'
      ? ((t.key === 'all' && state.tier === 'all') || (t.key === 'region' && state.tier === 'region')
        || (state.tier === 'cat' && t.key === 'cat:' + state.cat))
      : state.tier === t.key;
    row.innerHTML = TIERS.map(t => `
      <button class="chip ${isOn(t) ? 'on' : ''}" data-tier="${t.key}" aria-pressed="${isOn(t)}">
        ${t.emoji ? `<em>${t.emoji}</em>` : ''}<span>${t.label}</span><b>${tierCount(t.key)}</b>
      </button>`).join('');
    row.querySelectorAll('[data-tier]').forEach(b => b.onclick = () => setTier(b.dataset.tier));

    const items = subItems();
    const sub = $('#subRow');
    sub.hidden = !items.length;
    sub.innerHTML = items.map(it => `
      <button class="chip ${subSelected(it.key) ? 'on' : ''}" data-sub="${esc(it.key)}" aria-pressed="${subSelected(it.key)}">
        <span>${esc(it.label)}</span>${it.key ? `<b>${it.n}</b>` : ''}
      </button>`).join('');
    sub.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => {
      setSub(b.dataset.sub);
      const on = $('#subRow .chip.on');
      if (on) on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });

    renderMapFilters(items);
  }

  // 지도 위에도 같은 2단 칩을 둔다 (모바일 지도 화면에서는 리스트 칩이 숨는다)
  function renderMapFilters(items) {
    const row = $('#mapCats');
    const isOn = t => edition === 'kr'
      ? ((t.key === 'all' && state.tier === 'all') || (t.key === 'region' && state.tier === 'region')
        || (state.tier === 'cat' && t.key === 'cat:' + state.cat))
      : state.tier === t.key;
    const shortLabel = t => edition === 'kr' && String(t.key).startsWith('cat:') ? t.label.replace(/·.*/, '') : t.label;
    row.innerHTML = TIERS.map(t => `<button class="mcat ${isOn(t) ? 'on' : ''}"
      data-tier="${t.key}" aria-pressed="${isOn(t)}">${t.emoji ? `<i>${t.emoji}</i>` : ''}${shortLabel(t)}</button>`).join('');
    row.querySelectorAll('[data-tier]').forEach(b => b.onclick = () => setTier(b.dataset.tier));
    const sub = $('#mapSub');
    sub.hidden = !items.length;
    sub.innerHTML = items.map(it => `<button class="mcat subchip ${subSelected(it.key) ? 'on' : ''}"
      data-sub="${esc(it.key)}">${esc(it.label)}</button>`).join('');
    sub.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => setSub(b.dataset.sub));
  }

  /* ---------- 카드 ---------- */
  const isHigh = p => (p.badges || []).some(b => /하이엔드/.test(b));
  const isBrand = p => p.brand === true;
  const bdCls = b => /하이엔드/.test(b) ? 'high'
    : /브랜드/.test(b) ? 'brand'
    : /^타베로그/.test(b) ? 'tabelog'
    : /미슐랭/.test(b) ? 'michelin'
    : /백명점|TOP5000|Bronze|어워드/.test(b) ? 'hyakumei'
    : /^구글/.test(b) ? 'google' : '';

  function badgeHTML(p) {
    const out = [];
    // 하이엔드·브랜드 딱지는 언제나 맨 앞에, 잘리지 않게
    if (isHigh(p)) out.push(`<span class="bd high">💎 하이엔드</span>`);
    if (isBrand(p)) out.push(`<span class="bd brand">🏷️ 브랜드</span>`);
    if (p.priceLabel) out.push(`<span class="bd price">${esc(p.priceLabel)}</span>`);
    (p.badges || []).forEach(b => {
      if (b === '저장' || /하이엔드/.test(b)) return;
      out.push(`<span class="bd ${bdCls(b)}">${esc(b)}</span>`);
    });
    if (p.saved) out.push(`<span class="bd google">저장</span>`);
    return out.slice(0, 4).join('');
  }

  // 도쿄 다른 지점: 브랜드 매장 상세에 도쿄 안 다른 지점 목록 (지점마다 구글맵 검색 링크)
  const branchGmap = b => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([b.nameJa || b.name, b.address].filter(Boolean).join(' '))}`;
  function branchesHTML(p) {
    if (!isBrand(p) || !(p.otherBranches || []).length) return '';
    const rows = p.otherBranches.map(b => `
      <a class="sh-br" href="${esc(branchGmap(b))}" target="_blank" rel="noopener" aria-label="${esc((b.name || b.nameJa) + ' 구글맵에서 보기')}">
        <span class="sh-br-dot" aria-hidden="true"></span>
        <span class="sh-br-main">
          <span class="sh-br-name">${esc(b.name || b.nameJa)}</span>
          ${b.nameJa ? `<span class="sh-br-ja">${esc(b.nameJa)}</span>` : ''}
          ${(b.area || b.hours) ? `<span class="sh-br-sub">${esc([b.area, b.hours].filter(Boolean).join(' · '))}</span>` : ''}
        </span>
        <svg class="ic sh-br-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>
      </a>`).join('');
    const more = (p.branchMore && p.branchMore.url)
      ? `<a class="sh-br-more" href="${esc(p.branchMore.url)}" target="_blank" rel="noopener">${esc(p.branchMore.label || '외 도쿄 다수 지점 (공식 지점 보기)')}<span aria-hidden="true">↗</span></a>` : '';
    const count = `${p.branchMore ? '주요 ' : ''}${p.otherBranches.length}곳`;
    return `
      <div class="sh-branches">
        <div class="sh-br-h"><span>📍 도쿄 다른 지점</span><span class="sh-br-count">${esc(count)}</span></div>
        <div class="sh-br-list">${rows}</div>
        ${more}
      </div>`;
  }

  function tagsHTML(p) {
    const t = (p.tags || []).map(x => {
      const cls = x === '무료' ? 'free' : (x === '현금만' || x === '예약') ? 'warn' : '';
      return `<span class="tg ${cls}">${esc(x)}</span>`;
    });
    if (state.day && p.cat === 'event' && (p.days || []).includes(state.day))
      t.unshift(`<span class="tg free">12/${state.day} 열림</span>`);
    return t.join('');
  }

  function cardHTML(p) {
    const liked = state.liked.has(p.id);
    return `
      <div class="card-media">
        ${thumbImg(p, `alt="${esc(p.name)}" loading="lazy"`)}
        <span class="cat-dot">${emojiOf(p)}</span>
        ${isHigh(p) ? '<span class="he-mark">💎 하이엔드</span>' : ''}
      </div>
      <div class="card-body">
        <div class="card-top">
          <h3 class="card-title">${esc(p.name)}</h3>
          <button class="like ${liked ? 'on' : ''}" data-like="${p.id}" aria-label="가고싶음" aria-pressed="${liked}">
            <svg class="ic" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.7C19 15.6 12 20 12 20z"/></svg>
          </button>
        </div>
        <div class="card-ja">${esc(p.nameJa)}</div>
        <div class="badges">${badgeHTML(p)}</div>
        <div class="meta">
          <span><svg class="ic" viewBox="0 0 24 24"><path d="M12 21s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10z"/><circle cx="12" cy="11" r="2"/></svg>${esc(p.area)}</span>
          ${hoursOf(p) ? `<span><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>${esc(hoursOf(p))}</span>` : ''}
        </div>
        <div class="sig">${esc(p.cat === 'event' ? (p.summary || p.schedule) : (p.signature || p.tip))}</div>
        <div class="tags">${tagsHTML(p)}</div>
      </div>`;
  }

  // 카드는 처음 한두 화면만 그리고, 목록 끝에 가까워지면 이어 붙인다.
  // 서울 268곳을 한꺼번에 그리면 노드가 6,500개라, 칩을 누를 때·글꼴이 도착할 때·지도가 크기를 재때마다
  // 문서 전체 레이아웃이 다시 돌아 화면이 멈췄다.
  const FIRST_CARDS = 12, MORE_CARDS = 12;
  let moreCards = [], moreObs = null;
  const cardsHTML = items => items.map(p => `<article class="card" data-id="${p.id}">${cardHTML(p)}</article>`).join('');
  function cardsStart(items, keep) {
    const n = Math.max(FIRST_CARDS, keep || 0);
    moreCards = items.slice(n);
    return cardsHTML(items.slice(0, n)) + (moreCards.length ? '<div class="more" aria-hidden="true"></div>' : '');
  }
  function watchMore(el) {
    if (moreObs) moreObs.disconnect();
    const s = el.querySelector(':scope > .more');
    if (!s) return;
    moreObs = new IntersectionObserver(ents => {
      if (!ents.some(e => e.isIntersecting)) return;
      s.insertAdjacentHTML('beforebegin', cardsHTML(moreCards.splice(0, MORE_CARDS)));
      moreObs.unobserve(s);
      if (moreCards.length) moreObs.observe(s); // 아직 끝 근처면 바로 다시 불린다
      else s.remove();
    }, { root: el, rootMargin: '0px 0px 1200px 0px' });
    moreObs.observe(s);
  }

  function renderList(keepScroll) {
    const el = $('#list');
    const shown = keepScroll ? el.querySelectorAll(':scope > .card').length : 0;
    const isLiked = state.view === 'liked';
    document.body.classList.toggle('plan-view', planMode() && !isLiked);
    // 가고싶음 탭은 날짜를 골라 둔 상태에서도 담은 목록을 보여 줘야 한다
    if (planMode() && !isLiked) { renderPlan(keepScroll); return; }
    if (!keepScroll) el.scrollTop = 0;   // 새 카드를 넣기 전에 — 넣은 뒤에 읽으면 그 자리에서 배치를 강제한다
    $('#planActions').hidden = true;
    const list = results();

    if (isLiked) {
      const items = P.filter(p => state.liked.has(p.id));
      $('#listTitle').textContent = `가고싶음 ${items.length}곳`;
      $('#listHint').textContent = items.length ? '복사해서 일행에게 보내기' : '';
    const likedbar = isLiked ? `<div class="likedbar">
          <b>${items.length}곳${edition === 'kr' ? ' · 서울' : ' · 1인 식비 대략 ' + won(items)}</b>
          <button id="copyLiked">목록 복사</button>
        </div>` : '';
      el.innerHTML = (items.length ? likedbar : '') + (items.length ? cardsStart(items, shown)
        : `<div class="empty"><b>아직 담은 곳이 없어요</b><p>카드 오른쪽 하트를 누르면<br>여기에 모입니다.</p></div>`);
      $('#copyLiked') && ($('#copyLiked').onclick = copyLiked);
    } else {
      const title = filterTitle();
      $('#listTitle').textContent = `${title} ${list.length}곳`;
      $('#listHint').textContent = edition === 'kr'
        ? (state.tier === 'region' && state.region ? '이 구역만' : (state.tier === 'cat' ? '테마로 골라 봤어요' : '지도에서 함께 보기'))
        : state.day
          ? `12/${state.day}(${DOW[state.day]}) 열리는 행사가 위로`
          : (state.tier === 'region' && state.region ? '볼거리·행사 먼저, 음식 뒤로' : '');

      el.innerHTML = (state.day !== null ? `<div class="plan-back">
        <button id="backPlan">← 12/${state.day} 일정으로 돌아가기</button>
        <span>12/${state.day}(${DOW[state.day]}) 열리는 행사가 위로</span>
      </div>` : '') + (list.length ? cardsStart(list, shown)
        : `<div class="empty"><b>조건에 맞는 곳이 없어요</b><p>필터를 하나 풀거나<br>검색어를 지워 보세요.</p></div>`);
    }

    el.insertAdjacentHTML('beforeend', edition === 'kr' ? `<div class="foot">
      <p>서울 · 네이버 히든아카이브 ${(KR_META.haCount || 0)}곳 + 직접 고른 56선 + 인스타·스레드·X 핫플 ${(KR_META.snsCount || 0)}곳 · ${P.length}곳</p>
      <p class="credits">사진 = 네이버 플레이스 매장 사진 · Wikimedia Commons(CC). 카드를 열면 출처가 나옵니다.<br>지도 © Google</p>
      <p class="credits">영업시간·영업 여부는 바뀔 수 있습니다. 방문 전 네이버 지도에서 한 번 더 확인하세요.</p>
    </div>` : `<div class="foot">
      <p>도쿄 12월 말 5인 여행 · 2026.12.27–31 · ${P.length}곳</p>
      <p class="credits">사진 = Wikimedia Commons (CC BY-SA · CC0 · 퍼블릭도메인). 카드를 열면 작가·라이선스가 나옵니다.<br>지도 © Google</p>
      <p class="credits">가격·영업시간은 2026-12-13~20에 확인한 값입니다. 방문 전 매장에 한 번 더 확인하세요.</p>
    </div>`);


    const back = $('#backPlan');
    if (back) back.onclick = () => { state.planTab = 'plan'; fitPending = true; renderAll(); };

    watchMore(el);
    syncLikedBadge();
  }

  function won(items) {
    let lo = 0, hi = 0, n = 0;
    items.forEach(p => {
      if (p.tier === 'free' || p.priceMin == null || p.cat === 'stay') return;
      lo += p.priceMin; hi += (p.priceMax || p.priceMin); n++;
    });
    if (!n) return '—';
    return `¥${lo.toLocaleString()}–${hi.toLocaleString()}`;
  }

  function syncLikedBadge() {
    const b = $('#likedBadge');
    b.textContent = state.liked.size;
    b.hidden = state.liked.size === 0;
  }

  function toggleLike(id) {
    if (state.liked.has(id)) state.liked.delete(id); else state.liked.add(id);
    saveLiked();
    document.querySelectorAll(`[data-like="${id}"]`).forEach(b => {
      const on = state.liked.has(id);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    const p = byId[id];
    if (p && !$('#sheet').hidden && $('#sheet').dataset.id === id) refreshSheetLike();
    if (state.view === 'liked' || $('.sheet[data-id]')) renderList(true);
    else syncLikedBadge();
  }

  function copyLiked() {
    const items = P.filter(p => state.liked.has(p.id));
    if (!items.length) return;
    const lines = items.map(p => `${emojiOf(p)} ${p.name}${p.priceLabel ? ' — ' + p.priceLabel : ''}${p.area ? ' (' + p.area + ')' : ''}`);
    const head = edition === 'kr' ? `서울 · 가고싶음 ${items.length}곳` : '도쿄 12/27–29 · 가고싶음 ' + items.length + '곳';
    const text = head + '\n' + lines.join('\n') + (edition === 'kr' ? '' : `\n\n1인 합계 대략 ${won(items)}`);
    if (navigator.share) {
      navigator.share({ title: head, text })
        .catch(() => { });
      return;
    }
    navigator.clipboard?.writeText(text)
      .then(() => toast('목록을 복사했어요'))
      .catch(() => toast('복사에 실패했어요'));
  }

  /* ---------- 지도 (구글 지도) ---------- */
  // 키는 GCP 프로젝트 tokyo-irl 소유: 이 사이트·localhost:5180 리퍼러와 Maps JavaScript API만 허용, 하루 300회 로드 한도.
  const GMAPS_KEY = 'AIzaSyC5_2GxMfPdADiXlpVLd_F7nu8AYafXcuw';
  // markers = 일정(루트) 화면의 번호·장소 마커. pins = 전체 핀 화면의 사진 핀·묶음(키별로 재사용).
  let map, markers = [], pins = new Map(), pinRect = null, activeId = null, lastZoom = null, mapLoading = null, HtmlMarker;

  const PIN_HTML = (p, on) => `<div class="pin ${p.saved ? 'saved' : ''} ${on ? 'on' : ''}" style="--c:${CAT_COLOR[p.cat]}">${emojiOf(p)}</div>`;
  // 주변 가게 아이콘은 숨겨 우리 핀이 묻히지 않게 한다
  const MAP_STYLE = [
    { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
    { featureType: 'poi', elementType: 'labels.icon', stylers: [{ saturation: -60 }, { lightness: 15 }] },
  ];

  function mapFailed() {
    $('#map').innerHTML = '<div class="map-error">지도를 불러오지 못했어요. 잠시 후 새로고침해 보세요.</div>';
  }
  window.gm_authFailure = mapFailed;

  function loadGoogle() {
    if (mapLoading) return mapLoading;
    mapLoading = new Promise((resolve, reject) => {
      window.__gmReady = resolve;
      const s = document.createElement('script');
      s.src = `https://maps.googleapis.com/maps/api/js?key=${GMAPS_KEY}&language=ko&region=${edition === 'kr' ? 'KR' : 'JP'}&loading=async&callback=__gmReady`;
      s.async = true;
      s.onerror = reject;
      document.head.appendChild(s);
    }).then(() => google.maps.importLibrary('maps')).catch(err => { mapLoading = null; mapFailed(); throw err; });
    return mapLoading;
  }

  // 사진·이모지 핀을 HTML 그대로 지도 위에 올리는 오버레이
  function defineHtmlMarker() {
    HtmlMarker = class extends google.maps.OverlayView {
      constructor(pos, html, onClick, title, z, dx, dy) { super(); this.pos = pos; this.html = html; this.onClick = onClick; this.title = title; this.z = z; this.dx = dx || 0; this.dy = dy || 0; }
      onAdd() {
        const el = this.el = document.createElement('div');
        el.className = 'gm-marker';
        if (this.z) el.style.zIndex = this.z;
        el.innerHTML = this.html;
        if (this.title) el.title = this.title;
        el.addEventListener('click', e => { e.stopPropagation(); this.onClick(); });
        this.getPanes().overlayMouseTarget.appendChild(el);
      }
      draw() {
        if (!this.el || !this.pos) return;
        const pt = this.getProjection().fromLatLngToDivPixel(this.pos);
        if (pt) { this.el.style.left = (pt.x + this.dx) + 'px'; this.el.style.top = (pt.y + this.dy) + 'px'; }
      }
      setPos(pos) { this.pos = pos; this.draw(); }
      onRemove() { this.el?.remove(); this.el = null; }
    };
  }

  // 핀은 늘 사진. 줌 15 미만은 38px, 이상은 46px. 중심 거리가 이보다 가까우면 서로 가려 누르기 어렵다.
  const BIG_PHOTO_ZOOM = 15;
  const overlapPx = z => z >= BIG_PHOTO_ZOOM ? 28 : 24;

  // 줌 z에서의 웹 메르카토르 픽셀 좌표 (가까운 핀 묶기용)
  function px(p, z) {
    const s = 256 * Math.pow(2, z);
    const sin = Math.sin(p.lat * Math.PI / 180);
    return { x: (p.lng + 180) / 360 * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s };
  }

  // 기본 화면: 도심 핀이 대부분 따로 보이는 시내 중심
  function resetView() { map.setZoom(HOME.zoom); map.panTo(HOME.center); }

  function initMap() {
    if (map) return Promise.resolve();
    return loadGoogle().then(() => {
      if (map) return;
      defineHtmlMarker();
      map = new google.maps.Map($('#map'), {
        ...HOME,
        minZoom: 10, maxZoom: 19,
        styles: MAP_STYLE,
        disableDefaultUI: true,
        zoomControl: true,
        zoomControlOptions: { position: google.maps.ControlPosition.RIGHT_CENTER },
        gestureHandling: 'greedy',
        clickableIcons: false, // 구글 장소 아이콘이 탭을 가로채지 않게
      });
      window.__map = map;
      // 축소 상태(줌 14 미만)에서는 역 배지의 이름을 점만 남겨 지도가 지저분해지지 않게
      const syncFar = () => { const el = $('#map'); if (el) el.classList.toggle('zoom-far', map.getZoom() < 14); };
      map.addListener('zoom_changed', syncFar); syncFar();
      // 핀은 화면 둘레만 그리므로, 확대·축소했거나 그려 둔 범위 밖으로 옮겨 갔을 때 다시 맞춘다
      map.addListener('idle', () => { if (!planMode() && (map.getZoom() !== lastZoom || !viewInside(pinRect))) drawMarkers(); });
    });
  }

  function addMarker(lat, lng, html, onClick, title, z, dx, dy) {
    const m = new HtmlMarker(new google.maps.LatLng(lat, lng), html, onClick, title, z, dx, dy);
    m.setMap(map);
    markers.push(m);
  }

  function clearPins() {
    pins.forEach(m => m.setMap(null));
    pins.clear();
    pinRect = null;
  }

  // 지금 보이는 지도 영역(줌 z의 메르카토르 픽셀 좌표). m = 가로·세로 몇 배만큼 둘레를 더 잡을지
  function viewRect(z, m) {
    const c = map.getCenter();
    if (!c) return null;
    const el = map.getDiv();
    const w = el.clientWidth, h = el.clientHeight;
    const o = px({ lat: c.lat(), lng: c.lng() }, z);
    return { z, x0: o.x - w * (0.5 + m), x1: o.x + w * (0.5 + m), y0: o.y - h * (0.5 + m), y1: o.y + h * (0.5 + m) };
  }
  function viewInside(r) {
    if (!r || !map) return false;
    const v = viewRect(map.getZoom(), 0);
    return !!v && v.z === r.z && v.x0 >= r.x0 && v.x1 <= r.x1 && v.y0 >= r.y0 && v.y1 <= r.y1;
  }

  function drawMarkers() {
    if (!map) return;
    if (PLAY.on) return;              // 재생 중에는 카메라를 따라가는 중이라 다시 그리지 않는다
    // 일정(루트)이 있는 날만 루트 화면. 빈 날(26·30·31)은 전체 핀을 그대로 보여 준다
    if (planMode() && routePoints(planBlocks(state.day)).length) {
      const fit = fitPending;
      fitPending = false;
      return drawPlanRoute(fit);
    }
    const shouldFit = fitPending;
    fitPending = false;
    clearRoute();
    markers.forEach(m => m.setMap(null));
    markers = [];
    const vis = mapResults();
    const zoom = map.getZoom();
    lastZoom = zoom;
    // 묶음은 전체 핀으로 계산하되, DOM 핀은 화면과 그 둘레(가로·세로 반 화면씩)에 있는 것만 만든다.
    // 서울 268곳을 줌 16에서 전부 올리면 화면 밖 핀 200여 개까지 매 프레임 칠하고 합성해 지도가 끊겼다.
    const rect = viewRect(zoom, 0.5);
    pinRect = rect;
    const want = new Map();
    const R = overlapPx(zoom);
    const pts = vis.map(p => ({ p, pt: px(p, zoom) }));
    const used = new Array(pts.length).fill(false);
    const groups = [];
    pts.forEach((a, i) => {
      if (used[i]) return;
      used[i] = true;
      const g = [a];
      pts.forEach((b, j) => {
        if (j === i || used[j]) return;
        if (Math.hypot(a.pt.x - b.pt.x, a.pt.y - b.pt.y) < R) { g.push(b); used[j] = true; }
      });
      groups.push(g);
    });
    // 묶음 동그라미(36px)끼리 겹치면 하나로 합친다
    for (let merged = true; merged;) {
      merged = false;
      outer: for (let i = 0; i < groups.length; i++) for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i], b = groups[j];
        if (a.length > 1 && b.length > 1 && Math.hypot(a[0].pt.x - b[0].pt.x, a[0].pt.y - b[0].pt.y) < 38) {
          groups[i] = a.concat(b); groups.splice(j, 1); merged = true; break outer;
        }
      }
    }

    groups.forEach(g => {
      const a = g[0].pt;
      if (rect && (a.x < rect.x0 || a.x > rect.x1 || a.y < rect.y0 || a.y > rect.y1)) return;
      if (g.length === 1) {
        const p = g[0].p;
        const on = activeId === p.id;
        const html = p.photo
          ? `<div class="pphoto ${zoom < BIG_PHOTO_ZOOM ? 'sm' : ''} ${on ? 'on' : ''}" style="--c:${CAT_COLOR[p.cat]}">${thumbImg(p)}<i>${emojiOf(p)}</i></div>`
          : PIN_HTML(p, on);
        want.set('p:' + p.id + (zoom < BIG_PHOTO_ZOOM ? ':sm' : '') + (on ? ':on' : ''), {
          lat: p.lat, lng: p.lng, html: `<div class="pin-wrap ${on ? 'on' : ''}">${html}</div>`,
          onClick: () => { activeId = p.id; openSheet(p); drawMarkers(); }, title: p.name, z: on ? 3 : 1,
        });
      } else {
        // 묶음은 실제 핀 자리(첫 핀)에 둔다. 평균 위치에 두면 옆 핀과 겹칠 수 있다.
        const list = g.map(x => x.p);
        want.set('c:' + list.map(p => p.id).join(','), {
          lat: list[0].lat, lng: list[0].lng,
          html: `<div class="cluster-wrap"><div class="cluster ${g.length > 6 ? 'big' : ''}">${g.length}</div></div>`,
          onClick: () => openCluster(list), title: list.map(p => p.name).join(' · '), z: 2,
        });
      }
    });
    // 그대로인 핀은 그 자리에 두고(사진을 다시 풀지 않게) 바뀐 것만 빼고 더한다
    pins.forEach((m, k) => { if (!want.has(k)) { m.setMap(null); pins.delete(k); } });
    want.forEach((w, k) => {
      if (pins.has(k)) return;
      const m = new HtmlMarker(new google.maps.LatLng(w.lat, w.lng), w.html, w.onClick, w.title, w.z);
      m.setMap(map);
      pins.set(k, m);
    });
    if (shouldFit) fitAll();
  }

  // 묶음을 누르면 그 핀들이 따로 누를 수 있을 만큼 당긴다. 단, 묶음 전체가 화면에 들어오는 데까지만.
  function openCluster(list) {
    const lats = list.map(p => p.lat), lngs = list.map(p => p.lng);
    const lat = (Math.min(...lats) + Math.max(...lats)) / 2;
    const lng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
    const others = mapResults().filter(p => !list.includes(p));
    let z = map.getZoom() + 1;
    while (z < 19 && fits(list, z + 1) && !separated(list, others, z)) z++;
    if (z < 19 && fits(list, z + 1) && separated(list, others, z + 1)) z++; // 한 단계 더 당겨 손가락으로 누를 여유를 준다
    map.setZoom(z);
    map.panTo({ lat, lng });
  }

  // 묶음 안 핀이 서로도, 바깥 핀과도 겹치지 않는가
  function separated(list, others, z) {
    const R = overlapPx(z);
    const all = list.concat(others).map(p => px(p, z));
    return list.every((p, i) => all.every((b, j) => j === i || Math.hypot(all[i].x - b.x, all[i].y - b.y) >= R));
  }

  // 줌 z에서 묶음 전체가 지도 화면(위 칩·아래 탭 제외) 안에 들어오는가
  function fits(list, z) {
    const pts = list.map(p => px(p, z));
    const w = Math.max(...pts.map(p => p.x)) - Math.min(...pts.map(p => p.x));
    const h = Math.max(...pts.map(p => p.y)) - Math.min(...pts.map(p => p.y));
    const el = $('#map');
    return w <= el.clientWidth - 80 && h <= el.clientHeight - 260;
  }

  // 위 칩 줄·아래 탭 막대 자리는 비우고, 좌우는 핀 반쯤만 남겨 한 단계라도 더 당긴다
  const PAD_LIST = { top: 120, bottom: 110, left: 24, right: 24 };
  const PAD_ROUTE = { top: 96, bottom: 150, left: 36, right: 36 };

  function boundsOf(list) {
    let minLat = Infinity, maxLat = -Infinity, minLng = Infinity, maxLng = -Infinity;
    list.forEach(p => {
      minLat = Math.min(minLat, p.lat); maxLat = Math.max(maxLat, p.lat);
      minLng = Math.min(minLng, p.lng); maxLng = Math.max(maxLng, p.lng);
    });
    return { minLat, maxLat, minLng, maxLng };
  }

  // 지도 크기·패딩에 맞는 줌을 직접 계산해 setZoom으로 한 번에 맞춘다.
  // fitBounds + idle 리스너로 줌을 깎으면, 앞선 렌더의 idle이 그 리스너를 먼저 먹어
  // 최대 줌(19)까지 튀는 일이 있었다(블록 대표점과 장소가 10m 차이일 때 실제로 발생).
  function zoomToFit(list, pad, maxZoom) {
    if (!map || !list || !list.length) return;
    const el = map.getDiv();
    const w = Math.max(140, el.clientWidth - pad.left - pad.right);
    const h = Math.max(140, el.clientHeight - pad.top - pad.bottom);
    const b = boundsOf(list);
    const c = { lat: (b.minLat + b.maxLat) / 2, lng: (b.minLng + b.maxLng) / 2 };
    let z = maxZoom;
    for (; z > 10; z--) {
      const p1 = px({ lat: b.minLat, lng: b.minLng }, z);
      const p2 = px({ lat: b.maxLat, lng: b.maxLng }, z);
      if (Math.abs(p2.x - p1.x) <= w && Math.abs(p2.y - p1.y) <= h) break;
    }
    map.setZoom(Math.min(maxZoom, Math.max(10, z)));
    map.setCenter(c);
  }

  function fitAll() {
    if (!map) return;
    const rt = planMode() ? routePoints(planBlocks(state.day)) : [];
    if (rt.length) { fitRoute(rt); return; }
    zoomToFit(mapResults(), PAD_LIST, 15);
  }

  function syncMap() { drawMarkers(); }

  // 지도에 보일 곳: 리스트와 같은 필터를 따른다 (권역을 누르면 리스트·지도가 함께 바뀐다)
  function mapResults() {
    return results();
  }


  // 일정(루트) 화면에서는 카테고리 칩 대신 재생 바를 쓴다
  function syncMapCats() {
    const on = planMode();
    const rt = on ? routePoints(planBlocks(state.day)) : [];
    const pts = on ? planBlocks(state.day).filter(b => blockPoint(b)).length : 0;
    // 이을 스톱이 2곳 이상일 때만 재생 바를, 1곳이라도 있으면 '루트 전체'를 보여 준다
    const playable = pts >= 2;
    $('#mapCats').hidden = on;
    $('#mapSub').hidden = on || !subItems().length;
    $('#routeHud').hidden = !playable;
    $('#mapFit').hidden = false;      // 빈 날에도 전체 핀으로 돌아올 길을 남긴다
    $('#mapFit').innerHTML = rt.length
      ? `<svg class="ic" viewBox="0 0 24 24"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>루트 전체`
      : `<svg class="ic" viewBox="0 0 24 24"><path d="M4 9V5h4M20 9V5h-4M4 15v4h4M20 15v4h-4"/></svg>전체 보기`;
    syncPlayButtons();
  }

  function focusOn(p) {
    setView('map');
    initMap().then(() => {
      activeId = p.id;
      map.panTo({ lat: p.lat, lng: p.lng });
      map.setZoom(Math.max(map.getZoom(), 15));
      drawMarkers();
    });
  }

  /* ---------- 상세 시트 ---------- */
  function openSheet(p, opts = {}) {
    if (!p) return;
    const sh = $('#sheet');
    const liked = state.liked.has(p.id);
    const cr = p.photoCredit || {};
    const evDays = p.cat === 'event' && p.days ? p.days.map(d => `12/${d}`).join(' · ') : '';
    sh.dataset.id = p.id;
    sh.innerHTML = `
      <div class="sheet-handle"></div>
      <div class="sh-hero">
        <img src="${esc(p.photo)}" alt="${esc(p.name)}">
        <button class="sh-close" aria-label="닫기">
          <svg class="ic" viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg>
        </button>
      </div>
      <div class="sh-body">
        <div class="sh-cat">${emojiOf(p)} ${esc(p.catLabel)} · ${esc(edition === 'kr' ? [p.area, p.gu].filter(Boolean).join(' ') : p.area)}${p.saved ? ' · 내가 저장한 곳' : ''}</div>
        <h1 class="sh-title">${esc(p.name)}</h1>
        ${edition === 'kr' ? '' : `<div class="sh-ja">${esc(p.nameJa)}</div>`}
        <div class="sh-meta">
          ${hoursOf(p) ? `<span><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>${esc(hoursOf(p))}</span>` : ''}
          ${p.priceLabel ? `<span><svg class="ic" viewBox="0 0 24 24"><path d="M7 5l5 7 5-7M7 13h10M7 17h10"/></svg>${esc(p.priceText || p.priceLabel)}</span>` : ''}
          ${evDays ? `<span><svg class="ic" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16"/></svg>${evDays}</span>` : ''}
        </div>
        ${(isHigh(p) || isBrand(p) || (p.badges && p.badges.length)) ? `<div class="badges" style="margin-top:10px">${isHigh(p) ? '<span class="bd high">💎 하이엔드</span>' : ''}${isBrand(p) ? '<span class="bd brand">🏷️ 브랜드</span>' : ''}${(p.badges || []).filter(b => !/하이엔드/.test(b)).map(b =>
          `<span class="bd ${bdCls(b)}">${esc(b)}</span>`).join('')}</div>` : ''}

        <div class="sh-cards">
          ${p.cat === 'event'
            ? `<div class="sh-card">
                 <svg class="ic" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>
                 <div><div class="sh-card-t">일정</div><div class="sh-card-v">${esc(p.schedule || '')}</div></div>
               </div>`
            : `<div class="sh-card">
                 <svg class="ic" viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>
                 <div><div class="sh-card-t">대표</div><div class="sh-card-v">${esc(p.signature || '—')}</div></div>
               </div>`}
          ${p.tip ? `<div class="sh-card">
                 <svg class="ic" viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 1 3.5 10.9c-.6.5-.9 1.2-.9 1.9v.7h-5.2v-.7c0-.7-.3-1.4-.9-1.9A6 6 0 0 1 12 3z"/><path d="M9.5 20h5"/></svg>
                 <div><div class="sh-card-t">${p.cat === 'event' ? '장소 · 참고' : edition === 'kr' ? '참고' : '5인 방문 팁'}</div><div class="sh-card-v">${esc(p.tip)}</div></div>
               </div>` : ''}
          ${edition === 'kr' && (p.tags || []).length ? `<div class="sh-card">
                 <svg class="ic" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg>
                 <div><div class="sh-card-t">${esc(p.tagLabel || '히든아카이브 큐레이션')}</div><div class="sh-card-v">${esc((p.tags || []).join(' · '))}</div></div>
               </div>` : ''}
          <div class="sh-card">
            <svg class="ic" viewBox="0 0 24 24"><path d="M12 21s6-5.3 6-10a6 6 0 1 0-12 0c0 4.7 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/></svg>
            <div style="flex:1;min-width:0">
              <div class="sh-card-t">주소</div>
              <div class="sh-card-v">${esc(p.address || '—')}</div>
            </div>
            <a class="btn-ghost" style="height:34px;padding:0 11px;font-size:12px" href="${esc(gmapRoute(p))}" target="_blank" rel="noopener">
              <svg class="ic" viewBox="0 0 24 24"><path d="M21 3L3 10.5l7 2.5 2.5 7z"/></svg>길찾기
            </a>
          </div>
        </div>

        ${branchesHTML(p)}

        <div class="sh-actions">
          <a class="btn-gmap" href="${esc(gmapPlace(p))}" target="_blank" rel="noopener">
            ${GMAP_ICON}
            <span>구글맵에서 보기</span>
          </a>
          ${edition === 'kr' && p.naver ? `<a class="btn-naver" href="${esc(p.naver)}" target="_blank" rel="noopener">
            <svg class="ic" viewBox="0 0 24 24"><path d="M5 20V4h3.3l7.4 10.4V4H19v16h-3.3L8.3 9.6V20z" fill="currentColor" stroke="none"/></svg>
            <span>네이버 지도</span>
          </a>` : ''}
          <button class="btn-like ${liked ? 'on' : ''}" data-like="${p.id}" aria-pressed="${liked}">
            <svg class="ic" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.7C19 15.6 12 20 12 20z"/></svg>
            <span>${liked ? '담김' : '가고싶음'}</span>
          </button>
        </div>

        ${cr.license ? `<div class="sh-credit">사진 · ${esc(cr.artist || 'Wikimedia Commons')} · ${esc(cr.license)} ·
          <a href="${esc(cr.source)}" target="_blank" rel="noopener">출처</a></div>` : ''}
      </div>`;

    sh.hidden = false;
    $('#scrim').hidden = false;
    document.body.style.overflow = 'hidden';
    sh.scrollTop = 0;
    sh.querySelector('.sh-close').onclick = closeSheet;
    sh.querySelector('[data-like]').onclick = e => { e.stopPropagation(); toggleLike(p.id); };
    if (opts.focusMap) focusOn(p);
  }

  function refreshSheetLike() {
    const id = $('#sheet').dataset.id;
    const b = $('#sheet .btn-like');
    if (!b) return;
    const on = state.liked.has(id);
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on);
    b.querySelector('span').textContent = on ? '담김' : '가고싶음';
  }

  function closeSheet() {
    const id = $('#sheet').dataset.id;
    $('#sheet').hidden = true;
    $('#scrim').hidden = true;
    document.body.style.overflow = '';
    $('#sheet').removeAttribute('data-id');
    // 닫은 뒤엔 핀 강조를 풀어 둔다 (줌·중심은 그대로)
    if (id && activeId === id && planMode() && map) { activeId = null; drawPlanRoute(false); }
  }

  /* ============================================================
     날짜별 일정 플래너
     ============================================================ */
  const PLAN_KEY = 'tokyo-irl.plan.v7';
  let planStore = (() => { try { return JSON.parse(localStorage.getItem(PLAN_KEY) || '{}') || {}; } catch (e) { return {}; } })();
  function savePlanStore() { try { localStorage.setItem(PLAN_KEY, JSON.stringify(planStore)); } catch (e) { } }

  // 저장된 일정이 있으면 그것, 없으면 data.js의 초기 일정
  function planBlocks(day) {
    if (Array.isArray(planStore[day])) return planStore[day];
    return (TRIP_PLAN[day] || []).map(b => ({
      name: b.name, ja: b.ja || '', time: b.time || '', note: b.note || '',
      lat: b.lat, lng: b.lng, places: (b.places || []).slice(),
    }));
  }
  function writePlan(day, blocks) { planStore[day] = blocks; savePlanStore(); }
  function planMode() { return edition === 'jp' && state.day !== null && state.planTab === 'plan'; }

  function blockPoint(b) {
    if (!b) return null;
    if (typeof b.lat === 'number' && typeof b.lng === 'number') return { lat: b.lat, lng: b.lng };
    for (const id of (b.places || [])) { const p = byId[id]; if (p) return { lat: p.lat, lng: p.lng }; }
    return null;
  }

  function distM(a, b) {
    if (!a || !b) return null;
    const R = 6371000, t = Math.PI / 180;
    const dLat = (b.lat - a.lat) * t, dLng = (b.lng - a.lng) * t;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  // 도보 80m/분(4.8km/h). 전철은 역 출입·대기·환승을 넣어 시내 350m/분 + 7분 (직선거리 기준 대략값)
  function legOf(a, b) {
    const m = distM(a, b);
    if (m == null) return null;
    const walk = Math.max(1, Math.round(m / 80));
    const train = Math.max(3, Math.round(m / 350 + 7));
    return { m, walk, train, mode: m <= 1200 ? 'walk' : 'train' };
  }
  const durText = min => min >= 60 ? `${Math.floor(min / 60)}시간${min % 60 ? ' ' + (min % 60) + '분' : ''}` : `${min}분`;
  const kmText = m => m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${Math.max(10, Math.round(m / 10) * 10)}m`;

  function legHTML(leg, mini) {
    if (!leg) return `<span class="leg-main">이동 정보 없음</span>`;
    const w = leg.mode === 'walk';
    // 긴 구간은 걸어갈 수 있는 거리가 아니라 도보 시간을 접어 둔다
    const alt = w ? `🚇 전철 약 ${leg.train}분` : (leg.walk <= 90 ? `🚶 도보 약 ${leg.walk}분` : `🚶 도보 ${durText(leg.walk)}`);
    const hideAlt = !w && leg.walk > 90;
    return `<span class="leg-main">${w ? '🚶' : '🚇'} ${w ? '도보' : '전철'} 약 ${w ? leg.walk : leg.train}분</span>` +
      (hideAlt ? `<span class="leg-alt">${kmText(leg.m)}</span>` : `<span class="leg-alt">${alt}</span>`) +
      (mini || hideAlt ? '' : `<span class="leg-m">${kmText(leg.m)}</span>`);
  }

  // 지도 루트: 지역 대표점 → 그 지역에 담은 장소들 → 다음 지역 …
  function routePoints(blocks) {
    const out = [];
    (blocks || []).forEach((b, i) => {
      const pt = blockPoint(b);
      if (pt) out.push({ lat: pt.lat, lng: pt.lng, stop: i });
      (b.places || []).forEach(id => { const p = byId[id]; if (p) out.push({ lat: p.lat, lng: p.lng, pid: id }); });
    });
    return out;
  }

  /* ---------- 일정 화면 ---------- */
  function renderPlan(keepScroll) {
    const day = state.day;
    const cfg = DAY_CFG[day] || {};
    const blocks = planBlocks(day);
    const el = $('#list');
    const scroll = keepScroll ? el.scrollTop : 0;

    $('#planActions').hidden = blocks.length < 2;
    $('#listTitle').textContent = `12/${day} (${DOW[day] || ''})${cfg.tag ? ' · ' + cfg.tag : ''}`;
    $('#listHint').textContent = blocks.length ? `지역 ${blocks.length}곳` : '일정 없음';

    const legs = blocks.map((b, i) => i ? legOf(blockPoint(blocks[i - 1]), blockPoint(b)) : null);
    const trainSum = legs.reduce((s, l) => s + (l ? l.train : 0), 0);

    el.innerHTML = `
      <div class="plan-intro">
        <b>${esc(cfg.note || '')}</b>
        ${blocks.length
          ? `<span>지역 ${blocks.length}곳 · 구간 ${Math.max(0, blocks.length - 1)} · 전철 이동 약 ${durText(trainSum)}</span>`
          : `<span>${esc(cfg.memo || '아직 일정이 비어 있어요.')}</span>`}
        <div class="plan-links">
          <button class="pa ghost" id="planExplore">이 날 열리는 행사·장소 보기</button>
        </div>
      </div>
      <div class="planlist" id="planList">
        ${blocks.map((b, i) => `<div class="bw">${i ? `<div class="leg" data-leg="${i}">${legHTML(legs[i])}</div>` : ''}${blockHTML(b, i)}</div>`).join('')}
      </div>
      ${blocks.length ? '' : `<div class="plan-none"><b>아직 비어 있는 날</b><p>아래에서 지역을 추가하고,<br>지역 안에 <b>+ 장소 추가</b>로 가게를 담아 보세요.</p></div>`}
      <button class="plan-add-area" id="planAddArea">지역 추가</button>
    `;

    bindPlan();
    syncLikedBadge();
    el.scrollTop = scroll;
  }

  function blockHTML(b, i) {
    const places = b.places || [];
    const rows = places.map((id, j) => {
      const p = byId[id];
      if (!p) return '';
      const leg = j ? legOf(byId[places[j - 1]], p) : null;
      return `<div class="pw">${leg ? `<div class="pleg">${legHTML(leg, true)}</div>` : ''}
        <div class="pp" data-pid="${esc(id)}">
          <button class="pp-grip" aria-label="드래그해서 순서 바꾸기">
            <svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/></svg>
          </button>
          ${thumbImg(p, 'alt="" loading="lazy"')}
          <div class="pp-t"><b>${esc(p.name)}</b><span>${emojiOf(p)} ${esc(p.area)} · ${esc(p.catLabel)}</span></div>
          <div class="pp-tools">
            <button data-pmv="up" aria-label="위로">↑</button>
            <button data-pmv="down" aria-label="아래로">↓</button>
            <button class="pp-x" aria-label="이 장소 빼기">✕</button>
          </div>
        </div></div>`;
    }).join('');

    return `<article class="pblock" data-bidx="${i}">
      <div class="pb-head">
        <button class="pb-grip" aria-label="드래그해서 순서 바꾸기">
          <svg class="ic" viewBox="0 0 24 24"><circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/></svg>
        </button>
        <span class="pb-num">${i + 1}</span>
        <div class="pb-tl"><b>${esc(b.name)}</b>${b.ja ? `<i>${esc(b.ja)}</i>` : ''}</div>
        <div class="pb-tools">
          <button data-mv="up" aria-label="위로">↑</button>
          <button data-mv="down" aria-label="아래로">↓</button>
          <button data-del aria-label="이 지역 빼기">✕</button>
        </div>
      </div>
      ${b.note ? `<p class="pb-note">${esc(b.note)}</p>` : ''}
      ${rows ? `<div class="pb-places">${rows}</div>` : ''}
      <button class="pb-add" data-add>
        <svg class="ic" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>장소 추가
      </button>
    </article>`;
  }

  function bindPlan() {
    const el = $('#list');
    const day = state.day;

    $('#planExplore').onclick = () => {
      stopPlayback(true);
      state.planTab = 'explore';
      renderAll();
    };
    $('#planAddArea').onclick = openAreaPicker;

    el.querySelectorAll('.pblock').forEach(card => {
      const i = +card.dataset.bidx;
      card.querySelector('[data-mv="up"]').onclick = () => moveBlock(i, -1);
      card.querySelector('[data-mv="down"]').onclick = () => moveBlock(i, 1);
      card.querySelector('[data-del]').onclick = () => removeBlock(i);
      card.querySelector('[data-add]').onclick = () => openPicker(i);
    });

    el.querySelectorAll('.pp').forEach(row => {
      row.addEventListener('click', e => {
        if (e.target.closest('.pp-x') || e.target.closest('.pp-grip') || e.target.closest('.pp-tools')) return;
        openSheet(byId[row.dataset.pid]);
      });
      row.querySelector('.pp-x').onclick = e => {
        e.stopPropagation();
        removePlace(+row.closest('.pblock').dataset.bidx, row.dataset.pid);
      };
      row.querySelectorAll('[data-pmv]').forEach(b => b.onclick = e => {
        e.stopPropagation();
        movePlace(+row.closest('.pblock').dataset.bidx, row.dataset.pid, b.dataset.pmv === 'up' ? -1 : 1);
      });
    });

    // 위아래 드래그: 지역 블록끼리, 그리고 한 지역 안 장소끼리
    sortable($('#planList'), '.bw', '.pb-grip', () => {
      const b = planBlocks(day);
      const order = [...$('#planList').querySelectorAll('.bw .pblock')].map(n => +n.dataset.bidx);
      writePlan(day, order.map(i => b[i]));
      stopPlayback(true);
      renderPlan(true); syncMap(); syncMapCats();
      toast('순서를 저장했어요');
    }, refreshLegsLive);
    el.querySelectorAll('.pb-places').forEach(box => {
      sortable(box, '.pw', '.pp-grip', () => {
        const bi = +box.closest('.pblock').dataset.bidx;
        const b = planBlocks(day);
        b[bi].places = [...box.querySelectorAll('.pp')].map(n => n.dataset.pid);
        writePlan(day, b);
        stopPlayback(true);
        renderPlan(true); syncMap();
      }, () => refreshPlaceLegs(box));
    });
  }

  // 드래그 중에도 이웃이 바뀌면 이동시간을 바로 다시 계산해 보여 준다
  function refreshLegsLive() {
    const box = $('#planList');
    if (!box) return;
    const blocks = planBlocks(state.day);
    const kids = [...box.children].filter(n => n.classList.contains('bw'));
    const order = kids.map(n => +n.querySelector('.pblock').dataset.bidx);
    kids.forEach((bw, idx) => {
      const leg = bw.querySelector(':scope > .leg');
      if (!leg) return;
      const bi = +bw.querySelector('.pblock').dataset.bidx;
      const pi = idx ? order[idx - 1] : null;
      leg.style.display = pi == null ? 'none' : '';
      if (pi != null) leg.innerHTML = legHTML(legOf(blockPoint(blocks[pi]), blockPoint(blocks[bi])));
    });
  }

  function refreshPlaceLegs(box) {
    const blocks = planBlocks(state.day);
    const bi = +box.closest('.pblock').dataset.bidx;
    const kids = [...box.children].filter(n => n.classList.contains('pw'));
    const order = kids.map(n => n.querySelector('.pp').dataset.pid);
    kids.forEach((pw, idx) => {
      const leg = pw.querySelector(':scope > .pleg');
      if (!leg) return;
      const pi = idx ? order[idx - 1] : null;
      const id = pw.querySelector('.pp').dataset.pid;
      leg.style.display = pi == null ? 'none' : '';
      if (pi != null) leg.innerHTML = legHTML(legOf(byId[pi], byId[id]), true);
    });
  }

  function movePlace(bi, pid, d) {
    const blocks = planBlocks(state.day);
    const places = blocks[bi].places || [];
    const i = places.indexOf(pid);
    const j = i + d;
    if (i < 0 || j < 0 || j >= places.length) return;
    [places[i], places[j]] = [places[j], places[i]];
    writePlan(state.day, blocks);
    stopPlayback(true);
    renderPlan(true); syncMap();
  }

  function moveBlock(i, d) {
    const blocks = planBlocks(state.day);
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    [blocks[i], blocks[j]] = [blocks[j], blocks[i]];
    writePlan(state.day, blocks);
    stopPlayback(true);
    renderPlan(true); syncMap();
    document.querySelector(`.pblock[data-bidx="${j}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function removeBlock(i) {
    const blocks = planBlocks(state.day);
    const [gone] = blocks.splice(i, 1);
    writePlan(state.day, blocks);
    stopPlayback(true);
    renderPlan(); renderDates(); syncMap(); syncMapCats();
    toast(`${gone.name} 블록을 뺐어요`);
  }
  function removePlace(bi, pid) {
    const blocks = planBlocks(state.day);
    blocks[bi].places = (blocks[bi].places || []).filter(x => x !== pid);
    writePlan(state.day, blocks);
    stopPlayback(true);
    renderPlan(true); renderDates(); syncMap();
  }

  /* ---------- 드래그 정렬 (마우스·터치 공통, Pointer 이벤트) ----------
     끌리는 카드는 화면에 고정하고, 그 자리에는 같은 높이의 빈 자리(placeholder)를 둔다.
     그래야 위아래로 지나갈 때 다른 카드가 밀려 판정이 흔들리지 않는다. */
  function sortable(box, itemSel, gripSel, onDrop, onLive) {
    if (!box) return;
    let st = null;
    const scroller = $('.list');

    const onMove = e => {
      if (!st) return;
      if (!st.active) {
        if (Math.abs(e.clientY - st.y0) < 6) return;
        const r = st.item.getBoundingClientRect();
        st.active = true;
        st.ph = document.createElement('div');
        st.ph.className = 'ph';
        st.ph.style.height = r.height + 'px';
        box.insertBefore(st.ph, st.item);
        st.offY = st.y0 - r.top;
        st.item.classList.add('dragging');
        Object.assign(st.item.style, {
          position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px',
          margin: '0', pointerEvents: 'none', zIndex: '999',
        });
        document.body.classList.add('sorting');
      }
      if (e.cancelable) e.preventDefault();
      const y = e.clientY;
      st.item.style.top = (y - st.offY) + 'px';

      const sibs = [...box.children].filter(n => n !== st.item && n !== st.ph);
      let before = null;
      for (const n of sibs) {
        const r = n.getBoundingClientRect();
        if (y < r.top + r.height / 2) { before = n; break; }
      }
      if (before) { if (st.ph.nextElementSibling !== before) box.insertBefore(st.ph, before); }
      else if (box.lastElementChild !== st.ph) box.appendChild(st.ph);
      // 고정된 카드를 자리표시 바로 뒤에 붙여 두면 DOM 순서 = 놓일 순서가 된다
      if (st.item.previousElementSibling !== st.ph) box.insertBefore(st.item, st.ph.nextElementSibling);
      const nowNext = st.item.nextElementSibling;
      if (nowNext !== st.lastNext) { st.lastNext = nowNext; if (onLive) onLive(); }

      // 화면 끝에 닿으면 목록을 따라 스크롤
      if (scroller) {
        const r = scroller.getBoundingClientRect();
        if (y < r.top + 70) scroller.scrollTop -= 18;
        else if (y > r.bottom - 110) scroller.scrollTop += 18;
      }
    };

    const onUp = () => {
      if (!st) return;
      const { item, ph, active } = st;
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onUp);
      st = null;
      document.body.classList.remove('sorting');
      if (!active) return;
      item.style.cssText = '';
      item.classList.remove('dragging');
      if (ph) ph.remove();
      onDrop();
    };

    box.querySelectorAll(itemSel).forEach(item => {
      const grip = gripSel ? item.querySelector(gripSel) : item;
      if (!grip) return;
      grip.addEventListener('pointerdown', e => {
        if (e.button > 0 || st) return;
        st = { item, y0: e.clientY, active: false, ph: null, offY: 0, lastNext: item.nextElementSibling };
        e.preventDefault();
        document.addEventListener('pointermove', onMove, { passive: false });
        document.addEventListener('pointerup', onUp);
        document.addEventListener('pointercancel', onUp);
      });
    });
  }

  /* ---------- 장소·지역 고르기 ---------- */
  let pick = { mode: 'place', bidx: 0, area: 'block', q: '' };

  function areaPresets() {
    const m = new Map();
    Object.values(TRIP_PLAN).forEach(list => (list || []).forEach(b => {
      if (!m.has(b.name)) m.set(b.name, { name: b.name, ja: b.ja || '', lat: b.lat, lng: b.lng });
    }));
    const agg = new Map();
    P.forEach(p => {
      if (!agg.has(p.area)) agg.set(p.area, { name: p.area, ja: '', lat: 0, lng: 0, n: 0 });
      const a = agg.get(p.area); a.lat += p.lat; a.lng += p.lng; a.n++;
    });
    agg.forEach(a => { if (!m.has(a.name)) m.set(a.name, { name: a.name, ja: '', lat: a.lat / a.n, lng: a.lng / a.n }); });
    return [...m.values()];
  }

  function openPicker(bidx) {
    const b = planBlocks(state.day)[bidx];
    pick = { mode: 'place', bidx, area: 'block', q: '' };
    $('#pickTitle').textContent = `${b.name}에 장소 추가`;
    $('#pickQ').value = '';
    $('#pick').hidden = false;
    document.body.style.overflow = 'hidden';
    renderPicker();
    // 마우스로 쓸 때만 검색창에 바로 커서를 둔다. 휴대폰에서는 키보드가 목록을 가리고, 사파리가 화면을 확대한다.
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) setTimeout(() => $('#pickQ').focus(), 60);
  }
  function openAreaPicker() {
    pick = { mode: 'area', bidx: -1, area: 'all', q: '' };
    $('#pickTitle').textContent = '지역 추가';
    $('#pickQ').value = '';
    $('#pick').hidden = false;
    document.body.style.overflow = 'hidden';
    renderPicker();
  }
  function closePicker() {
    $('#pick').hidden = true;
    document.body.style.overflow = '';
    renderDates();
  }

  function renderPicker() {
    const blocks = planBlocks(state.day);
    const q = pick.q.trim().toLowerCase();
    const list = $('#pickList');
    $('#pickChips').innerHTML = '';   // 지역 고르기에서는 장소 칩이 남지 않게

    if (pick.mode === 'area') {
      const items = areaPresets().filter(a => !q || (a.name + a.ja).toLowerCase().includes(q));
      $('#pickSub').textContent = '지역을 고르면 빈 블록이 추가돼요';
      list.innerHTML = items.map(a => `<button class="prow" data-area="${esc(a.name)}">
        <div class="prow-badge">＋</div>
        <div class="prow-t"><b>${esc(a.name)}</b><span>${esc(a.ja || '')}</span></div>
      </button>`).join('') || `<div class="pick-none">맞는 지역이 없어요</div>`;
      list.querySelectorAll('[data-area]').forEach(b => b.onclick = () => {
        const a = items.find(x => x.name === b.dataset.area);
        const bs = planBlocks(state.day);
        bs.push({ name: a.name, ja: a.ja, time: '', note: '', lat: a.lat, lng: a.lng, places: [] });
        writePlan(state.day, bs);
        closePicker(); renderPlan(true); syncMap(); syncMapCats();
        toast(`${a.name} 블록을 추가했어요`);
      });
      return;
    }

    const block = blocks[pick.bidx] || { name: '', places: [] };
    const has = new Set(block.places || []);
    const bp = blockPoint(block);
    // 같은 동네 → 가까운 순으로 줄을 세운다 (아사쿠사 블록을 열면 아사쿠사가 먼저)
    const inBlock = p => p.area === block.name || (block.name || '').includes(p.area || '\u0000');
    const q2 = q.toLowerCase();
    const pool = P.filter(p => !q2 || `${p.name} ${p.nameJa} ${p.area} ${p.catLabel}`.toLowerCase().includes(q2));
    const scored = pool.map(p => ({ p, near: inBlock(p), d: bp ? distM(bp, p) : null }));
    scored.sort((a, b) => (b.near - a.near) || ((a.d == null ? 1e9 : a.d) - (b.d == null ? 1e9 : b.d)) || (a.p.n - b.p.n));

    const near = pick.area === 'all' ? [] : scored.filter(x => x.near || (x.d != null && x.d <= 2000));
    const rest = near.length ? scored.filter(x => !near.includes(x)) : scored;

    $('#pickSub').textContent = `${block.name} · ${has.size}개 담김`;
    $('#pickChips').innerHTML = `
      <button class="pchip ${pick.area !== 'all' ? 'on' : ''}" data-pa="block">이 지역 추천</button>
      <button class="pchip ${pick.area === 'all' ? 'on' : ''}" data-pa="all">전체 ${P.length}곳</button>`;
    $('#pickChips').querySelectorAll('[data-pa]').forEach(b => b.onclick = () => { pick.area = b.dataset.pa; renderPicker(); });

    const row = x => {
      const p = x.p;
      return `<button class="prow ${has.has(p.id) ? 'on' : ''}" data-pid="${esc(p.id)}">
        ${thumbImg(p, 'alt="" loading="lazy"')}
        <div class="prow-t"><b>${esc(p.name)}</b><span>${emojiOf(p)} ${esc(p.area)} · ${esc(p.catLabel)}${p.priceLabel ? ' · ' + esc(p.priceLabel) : ''}${x.d != null && x.d < 2000 ? ' · ' + kmText(x.d) : ''}</span></div>
        <span class="prow-ck">${has.has(p.id) ? '✓' : '＋'}</span>
      </button>`;
    };

    let html = '';
    if (near.length) html += `<div class="pick-sec">이 지역 추천<em>${near.length}</em></div>` + near.slice(0, 80).map(row).join('');
    if (rest.length) html += `<div class="pick-sec">${pick.area === 'all' ? `전체 ${P.length}곳` : '가까운 곳부터'}<em>${rest.length}</em></div>` + rest.slice(0, 140).map(row).join('');
    if (!html) html = `<div class="pick-none">맞는 곳이 없어요 — 다른 말로 찾아보세요</div>`;
    list.innerHTML = html;

    list.querySelectorAll('[data-pid]').forEach(b => b.onclick = () => {
      const bs = planBlocks(state.day);
      const places = bs[pick.bidx].places || (bs[pick.bidx].places = []);
      const id = b.dataset.pid;
      if (places.includes(id)) bs[pick.bidx].places = places.filter(x => x !== id);
      else places.push(id);
      writePlan(state.day, bs);
      renderPicker();
      renderPlan(true); syncMap(); syncMapCats();
    });
  }

  /* ---------- 지도: 번호 마커 + 루트 선 ---------- */
  const WALK_COLOR = '#0F766E';     // 도보: 청록 점선
  const CAR_COLOR = '#1E293B';      // 차량: 다크 네이비 실선
  const WITHIN_COLOR = '#F4633A';   // 블록 안 장소 이동(기존 오렌지)
  let routeLines = [];
  let fitPending = false;   // 날짜를 바꿨을 때만 루트에 딱 맞춘다 (핀 클릭·드래그로는 줌을 건드리지 않는다)
  function clearRoute() {
    routeLines.forEach(l => l.setMap(null));
    routeLines = [];
    const lg = $('#routeLegend');
    if (lg) { lg.hidden = true; lg.innerHTML = ''; }
  }

  function stationPt(name) {
    const s = TRIP_STATIONS[name];
    return s ? { lat: s[0], lng: s[1] } : null;
  }

  function findTransitLeg(day, blocks, i) {
    const list = TRIP_TRANSIT[day] || [];
    const a = blocks[i], b = blocks[i + 1];
    if (!a || !b) return null;
    return list.find(x => x.from === a.name && x.to === b.name) || null;
  }

  // 블록 A → 블록 B 구간의 세그먼트를 실제 좌표 경로로 풀어 놓는다.
  function resolveLeg(def, startPt, endPt) {
    const out = [];
    let cur = startPt, curName = def.from;
    (def.segments || []).forEach(seg => {
      if (seg.kind === 'transit') {
        const line = TRIP_LINES[seg.line];
        if (!line) return;
        const names = line.stations || [];
        const ia = names.indexOf(seg.from), ib = names.indexOf(seg.to);
        if (ia < 0 || ib < 0) return;
        const seq = ia <= ib ? names.slice(ia, ib + 1) : names.slice(ib, ia + 1).reverse();
        const path = seq.map(n => { const p = stationPt(n); return p ? Object.assign({ name: n }, p) : null; }).filter(Boolean);
        if (path.length < 2) return;
        const short = line.short || line.name;
        out.push({
          kind: 'transit', line: seg.line, color: line.color, dash: false, path,
          fromName: seg.from, toName: seg.to, icon: '🚇', min: seg.min || 0,
          bannerText: `🚇 ${short}${seg.min ? ' · ' + seg.min + '분' : ''}`,
          tag: `${short}${seg.min ? ' · ' + seg.min + '분' : ''}`,
        });
        cur = path[path.length - 1]; curName = seg.to;
      } else if (seg.kind === 'walk') {
        let end = null;
        if (typeof seg.to === 'string') end = stationPt(seg.to);
        else if (Array.isArray(seg.to)) end = { lat: seg.to[0], lng: seg.to[1] };
        else end = endPt;
        if (!end) return;
        const d = distM(cur, end) || 0;
        if (d < 3) { cur = end; curName = typeof seg.to === 'string' ? seg.to : (seg.toName || def.to); return; }
        const toName = seg.toName || (typeof seg.to === 'string' ? seg.to : def.to);
        const min = seg.min || Math.max(1, Math.round(d / 80));
        out.push({
          kind: 'walk', color: WALK_COLOR, dash: true, path: [cur, end],
          fromName: curName || def.from, toName, icon: '🚶', min,
          bannerText: `🚶 ${seg.label || '도보'}${seg.min ? ' · ' + seg.min + '분' : ''}`,
          tag: `${seg.label || '도보'} · ${min}분`,
        });
        cur = end; curName = toName;
      } else if (seg.kind === 'car') {
        const path = (seg.pts || []).map(p => ({ lat: p[0], lng: p[1] }));
        if (path.length < 2) return;
        const lab = seg.label || '차량';
        out.push({
          kind: 'car', color: CAR_COLOR, dash: false, path,
          fromName: def.from, toName: def.to, icon: '🚐', min: seg.min || 0,
          bannerText: `🚐 ${lab}${seg.min ? ' · ' + seg.min + '분' : ''}`,
          tag: `${lab}${seg.min ? ' · ' + seg.min + '분' : ''}`,
        });
        cur = path[path.length - 1]; curName = def.to;
      }
    });
    // 마지막 세그먼트가 도착 블록에 닿지 않았으면 도보로 이어 준다
    const lastPath = out.length ? out[out.length - 1].path : [startPt];
    const last = lastPath[lastPath.length - 1];
    if (endPt && (distM(last, endPt) || 0) > 5) {
      const d = distM(last, endPt);
      const min = Math.max(1, Math.round(d / 80));
      out.push({
        kind: 'walk', color: WALK_COLOR, dash: true, path: [last, endPt],
        fromName: curName || def.to, toName: def.to, icon: '🚶', min,
        bannerText: `🚶 도보 · ${min}분`, tag: `도보 · ${min}분`,
      });
    }
    return out;
  }

  // 그 날의 루트 전체: 블록 i 안 장소 이동 → 블록 i → i+1 이동을 날짜 순서 그대로 이어 붙인다.
  // (예전에는 모든 블록의 '안 도보'를 먼저 쌓고 이동 구간을 뒤에 붙여, 재생이 동네를 건너뛰며 걸은 뒤에야 지하철을 탔다)
  function buildRouteModel(day) {
    const blocks = planBlocks(day);
    const items = [];
    const stations = new Map();
    const usedLines = [], seenLine = new Set();
    const blockPts = blocks.map(blockPoint);
    const addTransitStation = s => {
      if (s.kind !== 'transit') return;
      const line = TRIP_LINES[s.line];
      if (line && !seenLine.has(s.line)) { seenLine.add(s.line); usedLines.push(line); }
      [s.fromName, s.toName].forEach(nm => {
        const sp = stationPt(nm); if (!sp) return;
        let st = stations.get(nm);
        if (!st) { st = { name: nm, lat: sp.lat, lng: sp.lng, lines: new Set(), color: s.color }; stations.set(nm, st); }
        if (line) st.lines.add(line.short || line.name);
        if (s.color) st.color = s.color;
      });
    };
    for (let i = 0; i < blocks.length; i++) {
      const blk = blocks[i];
      const bp = blockPts[i];
      let lastPt = null;
      if (bp) {
        // 1) 블록 i 안 장소 이동
        let cur = { lat: bp.lat, lng: bp.lng }, curName = blk.name;
        (blk.places || []).forEach(id => {
          const p = byId[id]; if (!p) return;
          const pt = { lat: p.lat, lng: p.lng };
          const d = distM(cur, pt) || 0;
          if (d > 1) {
            const min = Math.max(1, Math.round(d / 80));
            items.push({
              kind: 'within', blockIdx: i, color: WITHIN_COLOR, dash: false,
              path: [cur, pt], fromName: curName, toName: p.name, icon: '🚶', min,
              bannerText: `🚶 ${blk.name} 안 도보 · ${min}분`, tag: `도보 · ${min}분`,
            });
          }
          cur = pt; curName = p.name;
        });
        lastPt = cur;
      }
      // 2) 블록 i → i+1 이동 구간은 블록 i 안 도보 바로 뒤에 잇는다
      if (i >= blocks.length - 1) continue;
      const nextPt = blockPts[i + 1];
      if (!bp || !nextPt) continue;
      const start = lastPt || bp;
      const def = findTransitLeg(day, blocks, i);
      const segs = def ? resolveLeg(def, start, nextPt) : null;
      if (!segs || !segs.length) {
        const leg = legOf(bp, nextPt);
        const min = leg ? leg.train : 10;
        items.push({
          kind: 'fallback', color: WITHIN_COLOR, dash: false, path: [start, nextPt],
          fromName: blk.name, toName: blocks[i + 1].name, icon: '🚇', min, stopIdx: i + 1,
          bannerText: `🚇 ${leg && leg.mode === 'walk' ? '도보' : '이동'} 약 ${min}분`,
          tag: `이동 · ${min}분`,
        });
        continue;
      }
      segs.forEach((s, si) => {
        s.stopIdx = si === segs.length - 1 ? i + 1 : i;
        items.push(s);
        addTransitStation(s);
      });
    }
    items.forEach(it => {
      if (it.stopIdx == null) it.stopIdx = it.blockIdx != null ? it.blockIdx : 0;
    });
    return { blocks, items, stations, usedLines, blockPts };
  }

  function addRouteSegment(path, opt) {
    const isWithin = opt.kind === 'within';
    const casingW = isWithin ? 5 : (opt.dash ? 6 : 9);
    const casingOp = isWithin ? .45 : .92;
    const casing = new google.maps.Polyline({
      path, map, strokeColor: '#ffffff', strokeWeight: casingW,
      strokeOpacity: casingOp, zIndex: 2, clickable: false,
    });
    casing.__base = { dash: false, opacity: casingOp };
    routeLines.push(casing);
    const mo = { path, map, zIndex: 3, clickable: false };
    if (opt.dash) {
      mo.strokeOpacity = 0;
      mo.strokeWeight = 4;
      mo.icons = [{
        icon: { path: 'M 0,-1 0,1', strokeColor: opt.color, strokeOpacity: 1, scale: 3 },
        offset: '0', repeat: '10px',
      }];
      const main = new google.maps.Polyline(mo);
      main.__base = { dash: true, opacity: 1 };
      routeLines.push(main);
    } else {
      mo.strokeColor = opt.color;
      mo.strokeOpacity = opt.opacity == null ? .95 : opt.opacity;
      mo.strokeWeight = opt.weight || (isWithin ? 3.5 : 5);
      if (opt.kind === 'fallback') {
        mo.icons = [{
          icon: { path: google.maps.SymbolPath.FORWARD_CLOSED_ARROW, scale: 2.2, fillColor: '#ffffff', fillOpacity: 1, strokeColor: opt.color, strokeWeight: 1.2 },
          offset: '50%', repeat: '110px',
        }];
      }
      const main = new google.maps.Polyline(mo);
      main.__base = { dash: false, opacity: mo.strokeOpacity };
      routeLines.push(main);
    }
  }

  function dimRoute(on) {
    const k = on ? 0.26 : 1;
    routeLines.forEach(p => {
      const b = p.__base; if (!b) return;
      if (b.dash) {
        const ic = (p.get('icons') || []).map(i => ({ ...i, icon: { ...i.icon, strokeOpacity: Math.max(0.2, k) } }));
        p.setOptions({ icons: ic });
      } else {
        p.setOptions({ strokeOpacity: b.opacity * k });
      }
    });
  }

  function renderRouteLegend(model) {
    const el = $('#routeLegend');
    if (!el) return;
    const chips = [];
    model.usedLines.forEach(l => {
      chips.push(`<span class="rl-chip"><i class="rl-line" style="--c:${l.color}"></i>${esc(l.short || l.name)}</span>`);
    });
    const hasWalk = model.items.some(it => it.kind === 'walk');
    const hasCar = model.items.some(it => it.kind === 'car');
    if (hasWalk) chips.push(`<span class="rl-chip"><i class="rl-line dash" style="--c:${WALK_COLOR}"></i>도보</span>`);
    if (hasCar) chips.push(`<span class="rl-chip"><i class="rl-line" style="--c:${CAR_COLOR}"></i>차량</span>`);
    el.innerHTML = chips.join('');
    el.hidden = !chips.length;
  }

  function drawPlanRoute(fit) {
    clearRoute();
    clearPins();
    markers.forEach(m => m.setMap(null));
    markers = [];
    syncMapCats();
    if (!HtmlMarker || !map) return;
    const model = buildRouteModel(state.day);
    const blocks = model.blocks;
    const pts = routePoints(blocks);
    if (!pts.length) return;

    // 블록 안 장소 이동(기존처럼 부드럽게) + 블록 간 실제 노선 실선 / 도보 점선 / 차량 실선
    model.items.forEach(it => {
      if (!it.path || it.path.length < 2) return;
      addRouteSegment(it.path, it);
    });

    // 역 배지: 노선 승하차·환승역만 작게 (번호 마커와 겹치지 않게 작고 깔끔하게)
    model.stations.forEach(st => {
      const title = `${st.name} · ${[...st.lines].join(' / ')}`;
      addMarker(st.lat, st.lng,
        `<div class="stn-badge" style="--c:${st.color || '#111'}"><i></i><b>${esc(st.name)}</b></div>`,
        () => toast(`${st.name}${st.lines.size ? ' · ' + [...st.lines].join(' / ') : ''}`),
        title, 5, 0, -13);
    });

    // 같은 자리에 두 번 서는 날(예: 아사쿠사 → … → 아사쿠사 복귀)은 번호를 살짝 비켜 그린다
    const dup = new Map();
    blocks.forEach((b, i) => {
      const pt = blockPoint(b);
      if (!pt) return;
      const key = pt.lat.toFixed(5) + ',' + pt.lng.toFixed(5);
      const n = dup.get(key) || 0;
      dup.set(key, n + 1);
      const near = (b.places || []).some(id => {
        const p = byId[id]; const d = p ? distM(pt, p) : null;
        return d != null && d < 45;
      });
      addMarker(pt.lat, pt.lng,
        `<div class="rmark ${!near && n ? 'dup' + ((n - 1) % 3 + 1) : ''}" data-stop="${i}">${i + 1}</div>`,
        () => focusBlock(i), `${i + 1}. ${b.name}`, 12, near ? 27 : 0, near ? -23 : 0);
    });
    blocks.forEach(b => (b.places || []).forEach(id => {
      const p = byId[id];
      if (!p) return;
      const on = activeId === p.id;
      addMarker(p.lat, p.lng,
        `<div class="pin-wrap ${on ? 'on' : ''}"><div class="pin mini ${on ? 'on' : ''}" style="--c:${CAT_COLOR[p.cat]}">${emojiOf(p)}</div></div>`,
        () => { activeId = p.id; openSheet(p); drawPlanRoute(false); }, p.name, 4);
    }));

    renderRouteLegend(model);
    if (fit) {
      const all = pts.concat([...model.stations.values()].map(s => ({ lat: s.lat, lng: s.lng })));
      fitRoute(all);
    }
  }

  function fitRoute(pts) {
    if (!map || !pts || !pts.length) return;
    if (pts.length === 1) { map.setZoom(15); map.setCenter({ lat: pts[0].lat, lng: pts[0].lng }); return; }
    zoomToFit(pts, PAD_ROUTE, 14);
  }

  function focusBlock(i) {
    if (window.innerWidth < 900) setView('list');
    const card = document.querySelector(`.pblock[data-bidx="${i}"]`);
    if (!card) return;
    card.scrollIntoView({ block: 'center', behavior: 'smooth' });
    card.classList.add('on');
    setTimeout(() => card.classList.remove('on'), 1800);
  }

  /* ---------- 루트 재생 ---------- */
  const PLAY = { on: false, busy: false, done: false, seg: 0, p: 0, raf: 0, last: 0, holdUntil: 0, marker: null, doneLines: [], steps: [], blocks: [], zoom: 14 };

  function pointAlong(path, t) {
    if (!path || !path.length) return { lat: 0, lng: 0 };
    if (path.length === 1) return path[0];
    const seg = [];
    let total = 0;
    for (let i = 1; i < path.length; i++) { const d = distM(path[i - 1], path[i]) || 0; seg.push(d); total += d; }
    if (!total) return path[path.length - 1];
    let target = total * t;
    for (let i = 1; i < path.length; i++) {
      if (target <= seg[i - 1] || i === path.length - 1) {
        const r = seg[i - 1] ? Math.min(1, target / seg[i - 1]) : 0;
        return {
          lat: path[i - 1].lat + (path[i].lat - path[i - 1].lat) * r,
          lng: path[i - 1].lng + (path[i].lng - path[i - 1].lng) * r,
        };
      }
      target -= seg[i - 1];
    }
    return path[path.length - 1];
  }

  // 경로 위 t(0~1, 거리 비율) 지점까지의 앞부분 폴리라인 좌표
  function partialPath(path, t) {
    if (!path || path.length < 2) return path || [];
    if (t >= 1) return path;
    const segs = [];
    let total = 0;
    for (let i = 1; i < path.length; i++) { const d = distM(path[i - 1], path[i]) || 0; segs.push(d); total += d; }
    if (!total) return [path[0]];
    let target = total * t;
    const out = [path[0]];
    for (let i = 1; i < path.length; i++) {
      const d = segs[i - 1];
      if (target >= d) { out.push(path[i]); target -= d; }
      else {
        const r = d ? target / d : 0;
        out.push({
          lat: path[i - 1].lat + (path[i].lat - path[i - 1].lat) * r,
          lng: path[i - 1].lng + (path[i].lng - path[i - 1].lng) * r,
        });
        break;
      }
    }
    return out;
  }

  function pathLength(path) {
    let m = 0;
    for (let i = 1; i < (path || []).length; i++) m += distM(path[i - 1], path[i]) || 0;
    return m;
  }

  function buildPlaySteps() {
    const model = buildRouteModel(state.day);
    const steps = [];
    model.items.forEach(it => {
      if (!it.path || it.path.length < 2) return;
      const m = pathLength(it.path);
      steps.push({ ...it, dur: Math.min(1500, Math.max(650, 350 + m / 18)), _line: null });
    });
    return { blocks: model.blocks, steps };
  }

  function playLineOpts(st) {
    const o = { map, zIndex: 6, clickable: false };
    if (st.kind === 'walk') {
      o.strokeOpacity = 0;
      o.strokeWeight = 5;
      o.icons = [{
        icon: { path: 'M 0,-1 0,1', strokeColor: st.color || WALK_COLOR, strokeOpacity: 1, scale: 3.4 },
        offset: '0', repeat: '10px',
      }];
    } else {
      o.strokeColor = st.color || WITHIN_COLOR;
      o.strokeOpacity = 1;
      o.strokeWeight = st.kind === 'within' ? 4 : 6;
    }
    return o;
  }

  function ensurePlayLayer() {
    if (!PLAY.marker) {
      PLAY.marker = new HtmlMarker(new google.maps.LatLng(0, 0),
        `<div class="rmark play"><span class="play-emoji">🚶</span><small class="play-tag"></small></div>`,
        () => { }, '이동 중', 30);
      PLAY.marker.setMap(map);
    }
    PLAY.marker.setMap(map);
  }

  function setPlayMarker(st) {
    if (!PLAY.marker) return;
    const el = PLAY.marker.el;
    if (!el) return;
    const em = el.querySelector('.play-emoji'); if (em) em.textContent = st.icon || '🚶';
    const tg = el.querySelector('.play-tag'); if (tg) tg.textContent = st.tag || '';
    el.title = `${st.fromName || ''} → ${st.toName || ''} · ${st.bannerText || ''}`;
  }

  function clearPlayLines() {
    PLAY.doneLines.forEach(l => l.setMap(null));
    PLAY.doneLines = [];
  }

  function playStart() {
    if (PLAY.busy) return;               // 두 번 눌러도 한 번만 시작
    PLAY.busy = true;
    initMap().then(() => {
      if (window.innerWidth < 900 && state.view !== 'map') setView('map');
      const { blocks, steps } = buildPlaySteps();
      if (blocks.length < 2 || !steps.length) {
        toast('이 날은 아직 이을 일정이 없어요 — 지역을 2곳 이상 담아 주세요');
        return;
      }
      clearPlayLines();
      PLAY.blocks = blocks; PLAY.steps = steps;
      PLAY.seg = 0; PLAY.p = 0; PLAY.done = false; PLAY.holdUntil = 0;
      drawPlanRoute(false);            // 여기서 fitRoute가 돌면 시작 카메라가 덮어쓴다
      dimRoute(true);                  // 전체 루트는 흐리게, 지나온 구간이 노선 색·도보 점선으로 차오른다
      ensurePlayLayer();
      const first = steps[0].path[0];
      const sp = blocks.map(blockPoint).find(Boolean) || first;
      // 줌은 재생 내내 고정 — 스톱마다 바뀌면 화면이 튄다
      PLAY.zoom = pickPlayZoom(steps);
      map.setZoom(PLAY.zoom);
      map.setCenter(sp);
      PLAY.marker.setPos(new google.maps.LatLng(first.lat, first.lng));
      PLAY.on = true; PLAY.last = 0;
      $('#routeHud').hidden = false;
      updateBanner(0);
      markStop(steps[0].stopIdx || 0);
      syncPlayButtons();
      cancelAnimationFrame(PLAY.raf);
      PLAY.raf = requestAnimationFrame(tick);
    }).catch(() => toast('지도를 불러오지 못했어요')).finally(() => { PLAY.busy = false; });
  }

  // 구간 거리에 맞춘 고정 줌 (재생 중에는 바뀌지 않는다)
  function pickPlayZoom(steps) {
    const maxM = steps.reduce((m, s) => Math.max(m, distM(s.path[0], s.path[s.path.length - 1]) || 0), 0);
    if (maxM > 12000) return 12;
    if (maxM > 6000) return 13;
    return 14;
  }

  function tick(ts) {
    if (!PLAY.on) return;
    if (!PLAY.last) PLAY.last = ts;
    const dt = Math.min(100, ts - PLAY.last);
    PLAY.last = ts;

    // 스톱에 닿은 뒤 잠깐 쉬어 카메라가 가라앉을 시간을 준다
    if (PLAY.holdUntil && ts < PLAY.holdUntil) { PLAY.raf = requestAnimationFrame(tick); return; }

    const st = PLAY.steps[PLAY.seg];
    if (!st) return finishPlay();
    if (!st._line) {
      st._line = new google.maps.Polyline({ ...playLineOpts(st), path: [st.path[0]] });
      PLAY.doneLines.push(st._line);
      setPlayMarker(st);
      updateBanner(PLAY.seg);
      markStop(st.stopIdx || 0);
    }

    PLAY.p = Math.min(1, PLAY.p + dt / st.dur);
    const cur = pointAlong(st.path, PLAY.p);
    st._line.setPath(partialPath(st.path, PLAY.p));
    PLAY.marker.setPos(new google.maps.LatLng(cur.lat, cur.lng));
    followCamera(cur, dt);

    if (PLAY.p >= 1) {
      st._line.setPath(st.path);
      const end = st.path[st.path.length - 1];
      PLAY.marker.setPos(new google.maps.LatLng(end.lat, end.lng));
      PLAY.seg++;
      PLAY.p = 0;
      if (PLAY.seg >= PLAY.steps.length) return finishPlay();
      PLAY.holdUntil = ts + 120;
      PLAY.raf = requestAnimationFrame(tick);
      return;
    }
    PLAY.raf = requestAnimationFrame(tick);
  }

  // 마커가 화면 가운데 영역을 벗어난 만큼만 프레임마다 조금씩 밀어 따라간다.
  // panTo 애니메이션을 겹쳐 부르지 않으므로 카메라가 왕복하거나 튀지 않는다.
  function followCamera(pos, dt) {
    if (!map) return;
    const proj = map.getProjection();
    const c = map.getCenter();
    if (!proj || !c) return;
    const scale = Math.pow(2, map.getZoom());
    const a = proj.fromLatLngToPoint(c);
    const b = proj.fromLatLngToPoint(new google.maps.LatLng(pos.lat, pos.lng));
    const dx = (b.x - a.x) * scale, dy = (b.y - a.y) * scale;
    const el = map.getDiv();
    const deadX = el.clientWidth * 0.16, deadY = el.clientHeight * 0.14;
    let px = 0, py = 0;
    if (dx > deadX) px = dx - deadX; else if (dx < -deadX) px = dx + deadX;
    if (dy > deadY) py = dy - deadY; else if (dy < -deadY) py = dy + deadY;
    if (!px && !py) return;
    const k = 1 - Math.pow(0.87, Math.max(1, dt / 16.7));
    map.panBy(px * k, py * k);
  }

  function updateBanner(k) {
    const st = PLAY.steps[k];
    if (!st) return;
    const banner = $('#routeBanner');
    banner.innerHTML = `<b>${esc(st.fromName || '')}</b><i>→</i><b>${esc(st.toName || '')}</b>` +
      `<span>${esc(st.bannerText || '')}</span>`;
    banner.classList.add('on');
  }

  function markStop(bi) {
    document.querySelectorAll('.pblock.on, .pblock.was').forEach(n => n.classList.remove('on', 'was'));
    const c = document.querySelector(`.pblock[data-bidx="${bi}"]`);
    if (c) {
      c.classList.add('on');
      document.querySelectorAll('.pblock').forEach(n => { if (n !== c && +n.dataset.bidx < bi) n.classList.add('was'); });
      // 목록이 보일 때만, 화면 밖으로 나갔을 때만 조용히 따라간다
      const box = c.getBoundingClientRect();
      if (box.top < 80 || box.bottom > window.innerHeight - 150) c.scrollIntoView({ block: 'center', behavior: 'auto' });
    }
  }

  function finishPlay() {
    PLAY.on = false; PLAY.done = true;
    cancelAnimationFrame(PLAY.raf);
    const banner = $('#routeBanner');
    banner.innerHTML = `<b>도착</b><span>지역 ${PLAY.blocks.length}곳 · 루트 재생 끝</span>`;
    banner.classList.add('on');
    syncPlayButtons();
  }

  function pausePlay() {
    PLAY.on = false;
    cancelAnimationFrame(PLAY.raf);
    syncPlayButtons();
  }

  function stopPlayback(clear) {
    PLAY.on = false; PLAY.done = false; PLAY.seg = 0; PLAY.p = 0; PLAY.steps = []; PLAY.blocks = []; PLAY.holdUntil = 0;
    cancelAnimationFrame(PLAY.raf);
    if (clear !== false) {
      clearPlayLines();
      if (PLAY.marker) { PLAY.marker.setMap(null); PLAY.marker = null; }
      dimRoute(false);
      const b = $('#routeBanner');
      if (b) { b.classList.remove('on'); b.innerHTML = ''; }
    }
    document.querySelectorAll('.pblock.on, .pblock.was').forEach(n => n.classList.remove('on', 'was'));
    syncPlayButtons();
  }

  function playToggle() {
    if (PLAY.on) return pausePlay();
    if (PLAY.busy) return;
    if (PLAY.done) { stopPlayback(true); return playStart(); }
    if (PLAY.steps.length > 0 && PLAY.seg < PLAY.steps.length) {
      PLAY.on = true; PLAY.last = 0;
      $('#routeHud').hidden = false;
      syncPlayButtons();
      PLAY.raf = requestAnimationFrame(tick);
      return;
    }
    playStart();
  }

  function syncPlayButtons() {
    const mid = !PLAY.on && !PLAY.done && PLAY.steps.length > 0 && (PLAY.seg > 0 || PLAY.p > 0);
    const label = PLAY.on ? '⏸ 일시정지' : PLAY.done ? '▶ 다시 재생' : mid ? '▶ 이어서' : '▶ 루트 재생';
    ['planPlay', 'mapPlay'].forEach(id => { const b = document.getElementById(id); if (b) b.textContent = label; });
    // 재생이 한 번이라도 시작했으면 처음부터 다시 돌릴 수 있게 둔다
    const showReplay = PLAY.on || PLAY.done || PLAY.seg > 0;
    ['planReplay', 'mapReplay'].forEach(id => { const b = document.getElementById(id); if (b) b.hidden = !showReplay; });
  }

  function replayRoute() { stopPlayback(true); playStart(); }

  /* ---------- 뷰 전환 ---------- */
  function setView(v) {
    state.view = v;
    document.body.dataset.view = v === 'liked' ? 'list' : v;
    document.body.classList.toggle('liked-view', v === 'liked');
    document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    renderList();
    syncMapCats();
    if (v === 'map') { fitPending = true; initMap().then(syncMap).catch(() => { }); }
  }

  /* ---------- 전체 렌더 ---------- */
  function renderAll() {
    renderList();
    syncMapCats();
    syncMap();
  }

  /* 토스트 */
  let toastT;
  function toast(msg) {
    let t = document.querySelector('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(() => t.classList.remove('on'), 1900);
  }

  /* ---------- 시작 ---------- */
  function boot() {
    applyEdition(edition);
    $('#planPlay').onclick = playToggle;
    $('#planReplay').onclick = replayRoute;
    $('#mapPlay').onclick = playToggle;
    $('#mapReplay').onclick = replayRoute;
    $('#pickClose').onclick = closePicker;
    $('#pick').addEventListener('click', e => { if (e.target.id === 'pick') closePicker(); });
    $('#pickQ').addEventListener('input', e => { pick.q = e.target.value; renderPicker(); });

    renderDates(); renderFilters(); renderAll();

    document.querySelectorAll('#tabbar button').forEach(b => b.onclick = () => setView(b.dataset.view));
    $('#mapFit').onclick = () => fitAll();
    $('#scrim').onclick = closeSheet;
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeSheet(); if (!$('#pick').hidden) closePicker(); return; }
      // 일정 화면에서 스페이스 = 재생/일시정지 (입력 중이 아닐 때만)
      if (e.code === 'Space' && planMode() && $('#pick').hidden && $('#sheet').hidden
        && !/^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName || '')) {
        e.preventDefault(); playToggle();
      }
    });

    // 데스크톱에서는 지도가 늘 보임
    if (window.matchMedia('(min-width:900px)').matches) {
      document.body.dataset.view = 'list';
      initMap().then(drawMarkers).catch(() => { });
      $('#mapFit').hidden = false;
    }
    // 스크롤하는 동안에는 카드 hover(사진 확대)를 쉬게 한다. 마우스·트랙패드로 목록을 굴리면
    // 커서 밑 카드가 계속 바뀌며 확대 애니메이션이 줄줄이 돌아, 스크롤 작업이 두 배로 늘었다.
    let scrollT = 0;
    $('#list').addEventListener('scroll', () => {
      const l = $('#list');
      if (!scrollT) l.classList.add('scrolling');
      clearTimeout(scrollT);
      scrollT = setTimeout(() => { scrollT = 0; l.classList.remove('scrolling'); }, 140);
    }, { passive: true });
    // 카드 클릭은 목록 하나에서 받는다 (나중에 이어 붙인 카드도 그대로 동작)
    $('#list').addEventListener('click', e => {
      const card = e.target.closest('.card');
      if (!card) return;
      const like = e.target.closest('.like');
      if (like) { e.stopPropagation(); toggleLike(like.dataset.like); return; }
      openSheet(byId[card.dataset.id]);
    });
    // 첫 화면 사진·글꼴을 먼저 받고 나서
    if (document.readyState === 'complete') preloadGlyphs();
    else window.addEventListener('load', preloadGlyphs, { once: true });
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
