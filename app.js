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
    { key: 'udon', label: '우동·기타', emoji: '🍲', color: 'var(--cat-udon)' },
    { key: 'event', label: '행사', emoji: '🎡', color: 'var(--cat-event)' },
    { key: 'stay', label: '숙소·사우나·공항', emoji: '🏨', color: 'var(--cat-stay)' },
  ];
  const CAT_COLOR = {
    ramen: '#E4593C', sushi: '#3B6FE0', yakiniku: '#A8472F', tonkatsu: '#D9861F',
    udon: '#5B8C57', event: '#8A5CF0', stay: '#2C9A8A',
  };
  const STAY_EMOJI = { 's50': '🏨', 's51': '♨️', 's52': '✈️' };
  const DAYS = [26, 27, 28, 29, 30, 31];
  const DOW = { 26: '토', 27: '일', 28: '월', 29: '화', 30: '수', 31: '목' };

  const state = {
    cat: 'all',
    day: null,
    q: '',
    tiers: new Set(),
    tags: new Set(),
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
    if (state.tiers.size && !state.tiers.has(p.tier)) return false;
    for (const t of state.tags) {
      if (t === '저장') { if (!p.saved) return false; continue; }
      if (!(p.tags || []).includes(t)) return false;
    }
    if (state.q) {
      const q = state.q.toLowerCase().replace(/\s/g, '');
      const hay = [p.name, p.nameJa, p.signature, p.tip, p.summary, p.area, p.schedule, p.catLabel, p.desc]
        .filter(Boolean).join(' ').toLowerCase().replace(/\s/g, '');
      if (!hay.includes(q)) return false;
    }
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

  /* ---------- 필터 패널 ---------- */
  function syncFilterUI() {
    document.querySelectorAll('#tierOpts .opt').forEach(b => b.classList.toggle('on', state.tiers.has(b.dataset.tier)));
    document.querySelectorAll('#tagOpts .opt').forEach(b => b.classList.toggle('on', state.tags.has(b.dataset.tag)));
    const n = state.tiers.size + state.tags.size;
    const fc = $('#filterCount');
    fc.textContent = n; fc.classList.toggle('on', n > 0);
  }
  function bindFilters() {
    document.querySelectorAll('#tierOpts .opt').forEach(b => b.onclick = () => {
      const v = b.dataset.tier;
      state.tiers.has(v) ? state.tiers.delete(v) : state.tiers.add(v);
      syncFilterUI(); renderAll();
    });
    document.querySelectorAll('#tagOpts .opt').forEach(b => b.onclick = () => {
      const v = b.dataset.tag;
      state.tags.has(v) ? state.tags.delete(v) : state.tags.add(v);
      syncFilterUI(); renderAll();
    });
    $('#btnReset').onclick = () => {
      state.tiers.clear(); state.tags.clear();
      syncFilterUI(); renderAll();
    };
    $('#btnFilters').onclick = () => {
      const p = $('#filterPanel');
      const open = p.hidden;
      p.hidden = !open;
      $('#btnFilters').setAttribute('aria-expanded', String(open));
    };
  }

  /* ---------- 카드 ---------- */
  function badgeHTML(p) {
    const out = [];
    if (p.priceLabel) out.push(`<span class="bd price">${esc(p.priceLabel)}</span>`);
    (p.badges || []).forEach(b => {
      if (b === '저장') return;
      let cls = '';
      if (/^타베로그/.test(b)) cls = 'tabelog';
      else if (/미슐랭/.test(b)) cls = 'michelin';
      else if (/백명점|TOP5000/.test(b)) cls = 'hyakumei';
      else if (/^구글/.test(b)) cls = 'google';
      out.push(`<span class="bd ${cls}">${esc(b)}</span>`);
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
      <p>도쿄 12월 말 5인 여행 · 2026.12.27–31 · 52곳</p>
      <p class="credits">사진 = Wikimedia Commons (CC BY-SA · CC0 · 퍼블릭도메인). 카드를 열면 작가·라이선스가 나옵니다.<br>지도 타일 © Esri, HERE, Garmin, © OpenStreetMap contributors</p>
      <p class="credits">가격·영업시간은 2026-12-13~14에 확인한 값입니다. 방문 전 매장에 한 번 더 확인하세요.</p>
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

  /* ---------- 지도 ---------- */
  let map, clusterLayer, activeId = null;

  const PIN_HTML = (p, on) => `<div class="pin ${p.saved ? 'saved' : ''} ${on ? 'on' : ''}" style="--c:${CAT_COLOR[p.cat]}">${emojiOf(p)}</div>`;

  function initMap() {
    if (map || typeof L === 'undefined') return;
    map = L.map('map', {
      zoomControl: false, attributionControl: true,
      scrollWheelZoom: true, zoomSnap: .5, zoomDelta: .5,
      worldCopyJump: true,
    }).setView([35.667, 139.740], window.innerWidth < 900 ? 13 : 13.5);

    // Esri Light Gray Canvas — 키 없이 쓸 수 있는 가장 조용한 베이스맵 (IRL 느낌으로 CSS에서 따뜻하게)
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, minZoom: 10,
      attribution: 'Base map &copy; Esri, HERE, Garmin, &copy; OpenStreetMap contributors',
    }).addTo(map);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19, minZoom: 10,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    window.__map = map;
    clusterLayer = L.layerGroup().addTo(map);
    map.on('zoomend', drawMarkers);
    map.on('moveend', () => { if (map.getZoom() !== lastZoom) { lastZoom = map.getZoom(); drawMarkers(); } });
    drawMarkers();
  }
  let lastZoom = 13;

  function drawMarkers() {
    if (!map || !clusterLayer) return;
    clusterLayer.clearLayers();
    const vis = results();
    const zoom = map.getZoom();
    lastZoom = zoom;
    const wide = map.getSize().x > 700;
    const R = zoom >= 15 ? 0 : zoom >= 14 ? (wide ? 0 : 26) : zoom >= 13 ? (wide ? 30 : 40) : 46;
    const pts = vis.map(p => ({ p, pt: map.project([p.lat, p.lng], zoom) }));
    const used = new Array(pts.length).fill(false);
    const groups = [];
    pts.forEach((a, i) => {
      if (used[i]) return;
      used[i] = true;
      const g = [a];
      if (R) {
        pts.forEach((b, j) => {
          if (j === i || used[j]) return;
          if (a.pt.distanceTo(b.pt) < R) { g.push(b); used[j] = true; }
        });
      }
      groups.push(g);
    });

    groups.forEach(g => {
      if (g.length === 1) {
        const p = g[0].p;
        const photo = p.photo && zoom >= (map.getSize().x > 700 ? 13.5 : 14);
        const icon = L.divIcon({
          className: 'pin-wrap',
          html: photo
            ? `<div class="pphoto ${activeId === p.id ? 'on' : ''}" style="--c:${CAT_COLOR[p.cat]}">
                 <img src="${esc(p.photo)}" alt=""><i>${emojiOf(p)}</i></div>`
            : PIN_HTML(p, activeId === p.id),
          iconSize: photo ? [46, 46] : [32, 32],
          iconAnchor: photo ? [23, 23] : [16, 16],
        });
        const m = L.marker([p.lat, p.lng], { icon, title: p.name, riseOnHover: true });
        m.on('click', () => { activeId = p.id; highlightPin(); openSheet(p); });
        m.addTo(clusterLayer);
      } else {
        const center = g.reduce((acc, x) => [acc[0] + x.p.lat / g.length, acc[1] + x.p.lng / g.length], [0, 0]);
        const icon = L.divIcon({
          className: 'cluster-wrap',
          html: `<div class="cluster ${g.length > 6 ? 'big' : ''}">${g.length}</div>`,
          iconSize: [36, 36], iconAnchor: [18, 18],
        });
        const m = L.marker(center, { icon });
        m.on('click', () => {
          const b = L.latLngBounds(g.map(x => [x.p.lat, x.p.lng]));
          map.flyToBounds(b, { padding: [70, 70], maxZoom: 16, duration: .55 });
        });
        m.addTo(clusterLayer);
      }
    });
  }

  function highlightPin() {
    document.querySelectorAll('.pin-wrap').forEach(e => e.classList.remove('on'));
  }

  function fitAll() {
    if (!map) return;
    const vis = results();
    if (!vis.length) return;
    map.fitBounds(L.latLngBounds(vis.map(p => [p.lat, p.lng])), { padding: [46, 46], maxZoom: 14 });
  }

  function syncMap() {
    drawMarkers();
  }

  function focusOn(p) {
    setView('map');
    setTimeout(() => {
      map.flyTo([p.lat, p.lng], Math.max(map.getZoom(), 15), { duration: .7 });
      activeId = p.id;
      setTimeout(drawMarkers, 800);
    }, 280);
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
          ${p.priceLabel ? `<span><svg class="ic" viewBox="0 0 24 24"><path d="M7 5l5 7 5-7M7 13h10M7 17h10"/></svg>${esc(p.priceLabel)}</span>` : ''}
          ${evDays ? `<span><svg class="ic" viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16"/></svg>${evDays}</span>` : ''}
        </div>
        ${(p.badges && p.badges.length) ? `<div class="badges" style="margin-top:10px">${p.badges.map(b =>
          `<span class="bd ${/타베로그/.test(b) ? 'tabelog' : /미슐랭/.test(b) ? 'michelin' : /백명점|TOP5000/.test(b) ? 'hyakumei' : 'google'}">${esc(b)}</span>`).join('')}</div>` : ''}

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
            <a class="btn-ghost" style="height:34px;padding:0 11px;font-size:12px" href="${esc(p.gmap)}" target="_blank" rel="noopener">
              <svg class="ic" viewBox="0 0 24 24"><path d="M21 3L3 10.5l7 2.5 2.5 7z"/></svg>길찾기
            </a>
          </div>
        </div>

        <div class="sh-actions">
          <button class="btn-primary ${liked ? 'on' : ''}" data-like="${p.id}">
            <svg class="ic" viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-9.3A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.7C19 15.6 12 20 12 20z"/></svg>
            <span>${liked ? '가고싶음에 담김' : '가고싶음'}</span>
          </button>
          <a class="btn-ghost" href="${esc(p.gmap)}" target="_blank" rel="noopener">
            <svg class="ic" viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-8.5 8.5"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/></svg>
            구글맵
          </a>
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
    const b = $('#sheet .btn-primary');
    if (!b) return;
    const on = state.liked.has(id);
    b.classList.toggle('on', on);
    b.querySelector('span').textContent = on ? '가고싶음에 담김' : '가고싶음';
  }

  function closeSheet() {
    $('#sheet').hidden = true;
    $('#scrim').hidden = true;
    document.body.style.overflow = '';
    $('#sheet').removeAttribute('data-id');
    if (map) map.closePopup();
  }

  /* ---------- 뷰 전환 ---------- */
  function setView(v) {
    state.view = v;
    document.body.dataset.view = v === 'liked' ? 'list' : v;
    document.body.classList.toggle('liked-view', v === 'liked');
    document.querySelectorAll('#tabbar button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
    if (v === 'map') {
      initMap();
      setTimeout(() => { map && map.invalidateSize(); syncMap(); }, 60);
    }
    renderList();
    if (v === 'map') setTimeout(() => map && map.invalidateSize(), 220);
  }

  /* ---------- 전체 렌더 ---------- */
  function renderAll() {
    renderList();
    syncMap();
    syncFilterUI();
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
    $('#totalCount').textContent = P.length;
    renderDates(); renderCats(); bindFilters(); renderAll();

    $('#q').addEventListener('input', e => {
      state.q = e.target.value.trim();
      $('#qClear').hidden = !state.q;
      renderAll();
    });
    $('#qClear').onclick = () => {
      state.q = ''; $('#q').value = ''; $('#qClear').hidden = true; renderAll(); $('#q').focus();
    };
    $('#btnLiked').onclick = () => setView('liked');
    document.querySelectorAll('#tabbar button').forEach(b => b.onclick = () => setView(b.dataset.view));
    $('#mapFit').onclick = () => fitAll();
    $('#scrim').onclick = closeSheet;
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

    // 데스크톱에서는 지도가 늘 보임
    if (window.matchMedia('(min-width:900px)').matches) {
      document.body.dataset.view = 'list';
      initMap();
      setTimeout(() => { if (map) { map.invalidateSize(); drawMarkers(); } }, 160);
      $('#mapFit').hidden = false;
    }
    document.querySelectorAll('.card img').forEach(i => i.addEventListener('error', () => i.after(Object.assign(document.createElement('div'), { className: 'imgfallback' }))));
  }

  document.addEventListener('DOMContentLoaded', boot);
})();
