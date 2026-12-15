/* 도쿄 IRL — 12/27–29 맛집·행사 지도 */
(() => {
  'use strict';

  const P = window.PLACES || [];
  const byId = Object.fromEntries(P.map(p => [p.id, p]));

  const CATS = [
    { key: 'all', label: '전체', emoji: '', color: '#111' },
    { key: 'ramen', label: '라멘', emoji: '🍜', color: 'var(--cat-ramen)' },
    { key: 'sushi', label: '스시', emoji: '🍣', color: 'var(--cat-sushi)' },
    { key: 'yakiniku', label: '야키니쿠', emoji: '🥩', color: 'var(--cat-yakiniku)' },
    { key: 'tonkatsu', label: '돈카츠', emoji: '🐷', color: 'var(--cat-tonkatsu)' },
    { key: 'udon', label: '우동·소바', emoji: '🍲', color: 'var(--cat-udon)' },
    { key: 'teppan', label: '철판구이', emoji: '🥩', color: 'var(--cat-teppan)' },
    { key: 'sukiyaki', label: '스키야키·샤부', emoji: '🍲', color: 'var(--cat-sukiyaki)' },
    { key: 'yakitori', label: '야키토리', emoji: '🍢', color: 'var(--cat-yakitori)' },
    { key: 'unagi', label: '장어·텐동', emoji: '🍱', color: 'var(--cat-unagi)' },
    { key: 'don', label: '덮밥', emoji: '🍚', color: 'var(--cat-don)' },
    { key: 'curry', label: '카레', emoji: '🍛', color: 'var(--cat-curry)' },
    { key: 'gyoza', label: '교자·중화', emoji: '🥟', color: 'var(--cat-gyoza)' },
    { key: 'western', label: '양식·버거', emoji: '🍔', color: 'var(--cat-western)' },
    { key: 'izakaya', label: '이자카야·모츠', emoji: '🍻', color: 'var(--cat-izakaya)' },
    { key: 'cafe', label: '카페·디저트', emoji: '☕', color: 'var(--cat-cafe)' },
    { key: 'event', label: '행사', emoji: '🎡', color: 'var(--cat-event)' },
    { key: 'stay', label: '숙소·사우나·공항', emoji: '🏨', color: 'var(--cat-stay)' },
  ];
  const CAT_COLOR = {
    ramen: '#E4593C', sushi: '#3B6FE0', yakiniku: '#A8472F', tonkatsu: '#D9861F',
    udon: '#5B8C57', teppan: '#8C3B2E', sukiyaki: '#B0453C', yakitori: '#C2662B',
    unagi: '#96702F', don: '#6B7F3A', curry: '#B07A1E', gyoza: '#A65A2E',
    western: '#7A5C3E', izakaya: '#B0503F', cafe: '#6F5A4E',
    event: '#8A5CF0', stay: '#2C9A8A',
  };
  const STAY_EMOJI = { 's50': '🏨', 's51': '♨️', 's52': '✈️' };
  const DAYS = [26, 27, 28, 29, 30, 31];
  const DOW = { 26: '토', 27: '일', 28: '월', 29: '화', 30: '수', 31: '목' };

  const state = {
    cat: 'all',
    day: null,
    mapCat: 'all', // 지도는 리스트 필터와 따로, 기본 전체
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

  function hoursOf(p) {
    if (p.cat === 'event') return (p.schedule || '').split('·')[0].trim();
    const t = p.tip || '';
    const parts = t.split(/,\s*/);
    for (const x of parts) if (/\d{1,2}:\d{2}/.test(x)) return x.replace(/^[,·\s]+/, '').slice(0, 26);
    return '';
  }

  function matches(p) {
    if (state.cat !== 'all' && p.cat !== state.cat) return false;
    if (p.cat === 'event' && state.day && !(p.days || []).includes(state.day)) return false;
    return true;
  }

  function results() {
    let list = P.filter(matches);
    if (state.day) {
      const rank = p => (p.cat === 'event' && (p.days || []).includes(state.day)) ? 0 : 1;
      list = list.slice().sort((a, b) => rank(a) - rank(b) || a.n - b.n);
    }
    return list;
  }


  /* ---------- 날짜 스트립 ---------- */
  function renderDates() {
    const wrap = $('#dateStrip');
    const evDays = new Set();
    P.filter(p => p.cat === 'event').forEach(p => (p.days || []).forEach(d => evDays.add(d)));
    wrap.innerHTML =
      `<button class="day all ${state.day === null ? 'on' : ''}" data-day="all">
         <span class="day-n">전체</span>
       </button>` +
      DAYS.map(d => `
        <button class="day ${evDays.has(d) ? 'has-ev' : ''} ${state.day === d ? 'on' : ''}" data-day="${d}">
          <span class="day-w">${DOW[d]}</span>
          <span class="day-n">${d}</span>
        </button>`).join('');
    wrap.querySelectorAll('.day').forEach(b => b.onclick = () => {
      const v = b.dataset.day;
      state.day = v === 'all' ? null : +v;
      renderDates(); renderAll();
    });
  }

  /* ---------- 카테고리 칩 ---------- */
  function renderCats() {
    const row = $('#catRow');
    row.innerHTML = CATS.map(c => {
      const n = c.key === 'all' ? P.length : P.filter(p => p.cat === c.key).length;
      return `<button class="chip ${state.cat === c.key ? 'on' : ''}" data-cat="${c.key}">
        ${c.emoji ? `<em>${c.emoji}</em>` : ''}<span>${c.label}</span><b>${n}</b>
      </button>`;
    }).join('');
    row.querySelectorAll('.chip').forEach(b => b.onclick = () => {
      state.cat = b.dataset.cat;
      renderCats(); renderAll();
      row.querySelector('.chip.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    });
  }

  /* ---------- 카드 ---------- */
  const isHigh = p => (p.badges || []).some(b => /하이엔드/.test(b));
  const bdCls = b => /하이엔드/.test(b) ? 'high'
    : /^타베로그/.test(b) ? 'tabelog'
    : /미슐랭/.test(b) ? 'michelin'
    : /백명점|TOP5000|Bronze|어워드/.test(b) ? 'hyakumei'
    : /^구글/.test(b) ? 'google' : '';

  function badgeHTML(p) {
    const out = [];
    // 하이엔드 딱지는 언제나 맨 앞에, 잘리지 않게
    if (isHigh(p)) out.push(`<span class="bd high">💎 하이엔드</span>`);
    if (p.priceLabel) out.push(`<span class="bd price">${esc(p.priceLabel)}</span>`);
    (p.badges || []).forEach(b => {
      if (b === '저장' || /하이엔드/.test(b)) return;
      out.push(`<span class="bd ${bdCls(b)}">${esc(b)}</span>`);
    });
    if (p.saved) out.push(`<span class="bd google">저장</span>`);
    return out.slice(0, 4).join('');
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
        <img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" onerror="this.style.opacity=0">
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

  function renderList(keepScroll) {
    const list = results();
    const el = $('#list');
    const isLiked = state.view === 'liked';

    if (isLiked) {
      const items = P.filter(p => state.liked.has(p.id));
      $('#listTitle').textContent = `가고싶음 ${items.length}곳`;
      $('#listHint').textContent = items.length ? '복사해서 일행에게 보내기' : '';
      el.innerHTML = (items.length ? `
        <div class="likedbar">
          <b>${items.length}곳 · 1인 식비 대략 ${won(items)}</b>
          <button id="copyLiked">목록 복사</button>
        </div>` : '') + (items.length ? items.map(p =>
          `<article class="card" data-id="${p.id}">${cardHTML(p)}</article>`).join('')
        : `<div class="empty"><b>아직 담은 곳이 없어요</b><p>카드 오른쪽 하트를 누르면<br>여기에 모입니다.</p></div>`);
      $('#copyLiked') && ($('#copyLiked').onclick = copyLiked);
    } else {
      const title = state.cat === 'all' ? '전체' : CATS.find(c => c.key === state.cat).label;
      $('#listTitle').textContent = `${title} ${list.length}곳`;
      $('#listHint').textContent = state.day
        ? `12/${state.day}(${DOW[state.day]}) 열리는 행사가 위로`
        : (list.length ? '' : '');

      el.innerHTML = list.length ? list.map(p =>
        `<article class="card" data-id="${p.id}">${cardHTML(p)}</article>`).join('')
        : `<div class="empty"><b>조건에 맞는 곳이 없어요</b><p>필터를 하나 풀거나<br>검색어를 지워 보세요.</p></div>`;
    }

    el.insertAdjacentHTML('beforeend', `<div class="foot">
      <p>도쿄 12월 말 5인 여행 · 2026.12.27–31 · ${P.length}곳</p>
      <p class="credits">사진 = Wikimedia Commons (CC BY-SA · CC0 · 퍼블릭도메인). 카드를 열면 작가·라이선스가 나옵니다.<br>지도 © Google</p>
      <p class="credits">가격·영업시간은 2026-12-13~15에 확인한 값입니다. 방문 전 매장에 한 번 더 확인하세요.</p>
    </div>`);

    if (!keepScroll) el.scrollTop = 0;

    el.querySelectorAll('.card').forEach(c => {
      c.addEventListener('click', e => {
        if (e.target.closest('.like')) return;
        openSheet(byId[c.dataset.id]);
      });
    });
    el.querySelectorAll('.like').forEach(b => {
      b.addEventListener('click', e => { e.stopPropagation(); toggleLike(b.dataset.like); });
    });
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
    const text = `도쿄 12/27–29 · 가고싶음 ${items.length}곳\n` + lines.join('\n') + `\n\n1인 합계 대략 ${won(items)}`;
    if (navigator.share) {
      navigator.share({ title: '도쿄 12/27–29 · 가고싶음 ' + items.length + '곳', text })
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
  let map, markers = [], activeId = null, lastZoom = null, mapLoading = null, HtmlMarker;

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
      s.src = `https://maps.googleapis.com/maps/api/js?key=${GMAPS_KEY}&language=ko&region=JP&loading=async&callback=__gmReady`;
      s.async = true;
      s.onerror = reject;
      document.head.appendChild(s);
    }).then(() => google.maps.importLibrary('maps')).catch(err => { mapLoading = null; mapFailed(); throw err; });
    return mapLoading;
  }

  // 사진·이모지 핀을 HTML 그대로 지도 위에 올리는 오버레이
  function defineHtmlMarker() {
    HtmlMarker = class extends google.maps.OverlayView {
      constructor(pos, html, onClick, title, z) { super(); this.pos = pos; this.html = html; this.onClick = onClick; this.title = title; this.z = z; }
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
        const pt = this.getProjection().fromLatLngToDivPixel(this.pos);
        if (pt) { this.el.style.left = pt.x + 'px'; this.el.style.top = pt.y + 'px'; }
      }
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
  const HOME = { center: { lat: 35.667, lng: 139.740 }, zoom: window.innerWidth < 900 ? 13 : 14 };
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
      map.addListener('idle', () => { if (map.getZoom() !== lastZoom) drawMarkers(); });
    });
  }

  function addMarker(lat, lng, html, onClick, title, z) {
    const m = new HtmlMarker(new google.maps.LatLng(lat, lng), html, onClick, title, z);
    m.setMap(map);
    markers.push(m);
  }

  function drawMarkers() {
    if (!map) return;
    markers.forEach(m => m.setMap(null));
    markers = [];
    const vis = mapResults();
    const zoom = map.getZoom();
    lastZoom = zoom;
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
      if (g.length === 1) {
        const p = g[0].p;
        const on = activeId === p.id;
        const html = p.photo
          ? `<div class="pphoto ${zoom < BIG_PHOTO_ZOOM ? 'sm' : ''} ${on ? 'on' : ''}" style="--c:${CAT_COLOR[p.cat]}"><img src="${esc(p.photo)}" alt=""><i>${emojiOf(p)}</i></div>`
          : PIN_HTML(p, on);
        addMarker(p.lat, p.lng, `<div class="pin-wrap ${on ? 'on' : ''}">${html}</div>`,
          () => { activeId = p.id; openSheet(p); drawMarkers(); }, p.name, on ? 3 : 1);
      } else {
        // 묶음은 실제 핀 자리(첫 핀)에 둔다. 평균 위치에 두면 옆 핀과 겹칠 수 있다.
        const list = g.map(x => x.p);
        addMarker(list[0].lat, list[0].lng, `<div class="cluster-wrap"><div class="cluster ${g.length > 6 ? 'big' : ''}">${g.length}</div></div>`,
          () => openCluster(list), list.map(p => p.name).join(' · '), 2);
      }
    });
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

  function fitTo(list, pad, maxZoom) {
    if (!map || !list.length) return;
    const b = new google.maps.LatLngBounds();
    list.forEach(p => b.extend({ lat: p.lat, lng: p.lng }));
    google.maps.event.addListenerOnce(map, 'idle', () => { if (map.getZoom() > maxZoom) map.setZoom(maxZoom); });
    map.fitBounds(b, pad);
  }

  // 위 칩 줄·아래 탭 막대 자리는 비우고, 좌우는 핀 반쯤만 남겨 한 단계라도 더 당긴다
  function fitAll() { fitTo(mapResults(), { top: 120, bottom: 110, left: 24, right: 24 }, 15); }

  function syncMap() { drawMarkers(); }

  // 지도에 보일 곳: 지도 위 카테고리 칩만 따른다 (리스트의 날짜·카테고리 필터와 무관)
  function mapResults() {
    return state.mapCat === 'all' ? P : P.filter(p => p.cat === state.mapCat);
  }

  const MAP_CAT_SHORT = {
    udon: '우동', stay: '숙소', sukiyaki: '스키야키', yakitori: '꼬치', izakaya: '술집',
    unagi: '장어', western: '양식', gyoza: '교자',
  };
  function renderMapCats() {
    const row = $('#mapCats');
    row.innerHTML = CATS.map(c => `<button class="mcat ${state.mapCat === c.key ? 'on' : ''}" data-mcat="${c.key}"
      style="--c:${CAT_COLOR[c.key] || '#111'}" aria-pressed="${state.mapCat === c.key}">${c.emoji ? `<i>${c.emoji}</i>` : ''}${MAP_CAT_SHORT[c.key] || c.label}</button>`).join('');
    row.querySelectorAll('[data-mcat]').forEach(b => b.onclick = () => {
      const k = b.dataset.mcat;
      state.mapCat = (k === state.mapCat && k !== 'all') ? 'all' : k;
      renderMapCats();
      if (!map) return;
      drawMarkers();
      if (state.mapCat === 'all') resetView(); else fitAll();
    });
  }

  function focusOn(p) {
    setView('map');
    initMap().then(() => {
      if (state.mapCat !== 'all' && state.mapCat !== p.cat) { state.mapCat = 'all'; renderMapCats(); }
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
        <div class="sh-cat">${emojiOf(p)} ${esc(p.catLabel)} · ${esc(p.area)}${p.saved ? ' · 내가 저장한 곳' : ''}</div>
        <h1 class="sh-title">${esc(p.name)}</h1>
        <div class="sh-ja">${esc(p.nameJa)}</div>
        <div class="sh-meta">
          ${hoursOf(p) ? `<span><svg class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>${esc(hoursOf(p))}</span>` : ''}
          ${p.priceLabel ? `<span><svg class="ic" viewBox="0 0 24 24"><path d="M7 5l5 7 5-7M7 13h10M7 17h10"/></svg>${esc(p.priceText || p.priceLabel)}</span>` : ''}
          ${evDays ? `<span><svg class="ic" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16"/></svg>${evDays}</span>` : ''}
        </div>
        ${(p.badges && p.badges.length) ? `<div class="badges" style="margin-top:10px">${p.badges.map(b =>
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
                 <div><div class="sh-card-t">${p.cat === 'event' ? '장소 · 참고' : '5인 방문 팁'}</div><div class="sh-card-v">${esc(p.tip)}</div></div>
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

        <div class="sh-actions">
          <a class="btn-gmap" href="${esc(gmapPlace(p))}" target="_blank" rel="noopener">
            ${GMAP_ICON}
            <span>구글맵에서 보기</span>
          </a>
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
    $('#sheet').hidden = true;
    $('#scrim').hidden = true;
    document.body.style.overflow = '';
    $('#sheet').removeAttribute('data-id');
  }

  /* ---------- 뷰 전환 ---------- */
  function setView(v) {
    state.view = v;
    document.body.dataset.view = v === 'liked' ? 'list' : v;
    document.body.classList.toggle('liked-view', v === 'liked');
    document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    renderList();
    if (v === 'map') initMap().then(syncMap).catch(() => { });
  }

  /* ---------- 전체 렌더 ---------- */
  function renderAll() {
    renderList();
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
    renderDates(); renderCats(); renderMapCats(); renderAll();

    document.querySelectorAll('#tabbar button').forEach(b => b.onclick = () => setView(b.dataset.view));
    $('#mapFit').onclick = () => fitAll();
    $('#scrim').onclick = closeSheet;
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

    // 데스크톱에서는 지도가 늘 보임
    if (window.matchMedia('(min-width:900px)').matches) {
      document.body.dataset.view = 'list';
      initMap().then(drawMarkers).catch(() => { });
      $('#mapFit').hidden = false;
    }
    document.querySelectorAll('.card img').forEach(i => i.addEventListener('error', () => i.after(Object.assign(document.createElement('div'), { className: 'imgfallback' }))));
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
