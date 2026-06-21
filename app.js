/* =========================================
   CONFIG
========================================= */

const VALIDATION_CONCURRENCY = 12;
const MANIFEST_TIMEOUT = 5000;
const HIDE_FAILED_CHANNELS = true;
const DEFAULT_PLACEHOLDER_LOGO =
  'https://placehold.co/80x80/ffffff/111111?text=TV';

const FIXED_CATEGORIES = [
  'All',
  'FIFA',
  'Bangla',
  'Recents',
  'Kids',
  'Global',
  'News',
  'Indian',
  'Entertainment',
];

/* =========================================
   STATE
========================================= */

const state = {
  allChannels: [],
  filteredChannels: [],
  activeCategory: 'All',
  activeChannel: null,
  hls: null,
  showFavoritesOnly: false,

  validationCache: loadValidationCache(),
  validationInProgress: false,
  totalToValidate: 0,
  validatedCount: 0,
  validCount: 0,
  invalidCount: 0,
};

/* =========================================
   ELEMENTS
========================================= */

const els = {
  searchInput: document.getElementById('searchInput'),
  dynamicTabs: document.getElementById('dynamicTabs'),
  channelGrid: document.getElementById('channelGrid'),
  videoPlayer: document.getElementById('videoPlayer'),
  playerOverlay: document.getElementById('playerOverlay'),
  overlayTitle: document.getElementById('overlayTitle'),
  channelTitle: document.getElementById('channelTitle'),
  channelGroup: document.getElementById('channelGroup'),
  channelSource: document.getElementById('channelSource'),
  channelLogoLarge: document.getElementById('channelLogoLarge'),
  nowPlayingText: document.getElementById('nowPlayingText'),
  playPauseBtn: document.getElementById('playPauseBtn'),
  muteBtn: document.getElementById('muteBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn'),
  favoriteBtn: document.getElementById('favoriteBtn'),
  favFilterBtn: document.getElementById('favFilterBtn'),
  reloadBtn: document.getElementById('reloadBtn'),
  validationInfo: document.getElementById('validationInfo'),

  extraPlaylistsInput: document.getElementById('extraPlaylistsInput'),
  manualChannelsInput: document.getElementById('manualChannelsInput'),
  applyCustomBtn: document.getElementById('applyCustomBtn'),
};

/* =========================================
   LOCAL STORAGE KEYS
========================================= */

const LS_KEYS = {
  favorites: 'telezo_favorites',
  recents: 'telezo_recents',
  validationCache: 'telezo_validation_cache',
  customPlaylists: 'telezo_custom_playlists',
  customChannels: 'telezo_custom_channels',
};

/* =========================================
   LOCAL STORAGE HELPERS
========================================= */

function getFavorites() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEYS.favorites)) || [];
  } catch {
    return [];
  }
}

function setFavorites(list) {
  localStorage.setItem(LS_KEYS.favorites, JSON.stringify(list));
}

function getRecents() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEYS.recents)) || [];
  } catch {
    return [];
  }
}

function setRecents(list) {
  localStorage.setItem(LS_KEYS.recents, JSON.stringify(list));
}

function loadValidationCache() {
  try {
    const cache =
      JSON.parse(localStorage.getItem(LS_KEYS.validationCache)) || {};
    return typeof cache === 'object' && cache ? cache : {};
  } catch {
    return {};
  }
}

function saveValidationCache() {
  try {
    localStorage.setItem(
      LS_KEYS.validationCache,
      JSON.stringify(state.validationCache)
    );
  } catch {}
}

function getCustomPlaylists() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEYS.customPlaylists)) || [];
  } catch {
    return [];
  }
}

function setCustomPlaylists(list) {
  localStorage.setItem(LS_KEYS.customPlaylists, JSON.stringify(list));
}

function getCustomChannels() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEYS.customChannels)) || [];
  } catch {
    return [];
  }
}

function setCustomChannels(list) {
  localStorage.setItem(LS_KEYS.customChannels, JSON.stringify(list));
}

/* =========================================
   UTILS
========================================= */

function normalizeText(text = '') {
  return String(text).toLowerCase().trim();
}

function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function normalizePlaylistUrl(url = '') {
  const clean = String(url).trim();
  if (!clean) return '';

  const githubBlobRegex =
    /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i;

  const match = clean.match(githubBlobRegex);

  if (match) {
    const [, owner, repo, branch, path] = match;
    return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${path}`;
  }

  return clean;
}

function isLikelyM3U8(url = '') {
  const u = String(url).toLowerCase();
  return (
    u.includes('.m3u8') ||
    u.includes('playlist') ||
    u.includes('/hls') ||
    u.includes('live') ||
    u.includes('stream')
  );
}

function sourceLabelFromType(type) {
  if (type === 'manual') return 'Manual Channel';
  if (type === 'custom-playlist') return 'Custom Playlist';
  if (type === 'playlist') return 'Playlist';
  return 'Unknown';
}

function normalizeCategory(cat = '') {
  const c = String(cat).trim();
  if (!c) return 'Global';

  const lower = c.toLowerCase();

  if (lower === 'bangla') return 'Bangla';
  if (lower === 'fifa') return 'FIFA';
  if (lower === 'kids') return 'Kids';
  if (lower === 'global') return 'Global';
  if (lower === 'news') return 'News';
  if (lower === 'indian') return 'Indian';
  if (lower === 'entertainment') return 'Entertainment';

  return 'Global';
}

function guessCategoryFromName(name = '') {
  const rules =
    typeof CATEGORY_RULES === 'object' && CATEGORY_RULES ? CATEGORY_RULES : {};
  const exact = rules[name];
  if (exact) return normalizeCategory(exact);

  const lowerName = name.toLowerCase();

  // fallback keyword based guess
  if (
    lowerName.includes('news') ||
    lowerName.includes('somoy') ||
    lowerName.includes('jamuna') ||
    lowerName.includes('independent') ||
    lowerName.includes('dbc') ||
    lowerName.includes('channel 24')
  ) {
    return 'News';
  }

  if (
    lowerName.includes('sports') ||
    lowerName.includes('t sports') ||
    lowerName.includes('ten ') ||
    lowerName.includes('star sports') ||
    lowerName.includes('espn')
  ) {
    return 'FIFA';
  }

  if (
    lowerName.includes('cartoon') ||
    lowerName.includes('pogo') ||
    lowerName.includes('nick') ||
    lowerName.includes('disney')
  ) {
    return 'Kids';
  }

  if (
    lowerName.includes('jalsha') ||
    lowerName.includes('zee bangla') ||
    lowerName.includes('sony aath') ||
    lowerName.includes('colors bangla')
  ) {
    return 'Indian';
  }

  if (
    lowerName.includes('hbo') ||
    lowerName.includes('cinema') ||
    lowerName.includes('movies') ||
    lowerName.includes('entertainment') ||
    lowerName.includes('max')
  ) {
    return 'Entertainment';
  }

  return 'Global';
}

/* =========================================
   M3U PARSER
========================================= */

function parseAttributes(extinfLine) {
  const attrs = {};
  const attrRegex = /([\w-]+)="([^"]*)"/g;
  let match;

  while ((match = attrRegex.exec(extinfLine)) !== null) {
    attrs[match[1]] = match[2];
  }

  return attrs;
}

function parseM3U(content, sourceMeta = {}) {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const channels = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.startsWith('#EXTINF')) continue;

    const attrs = parseAttributes(line);
    const commaIndex = line.lastIndexOf(',');
    const name =
      commaIndex !== -1 ? line.slice(commaIndex + 1).trim() : 'Unknown Channel';

    let streamUrl = '';
    let j = i + 1;

    while (j < lines.length) {
      const nextLine = lines[j];
      if (!nextLine.startsWith('#')) {
        streamUrl = nextLine.trim();
        break;
      }
      j++;
    }

    if (!streamUrl) continue;

    channels.push({
      id: `${name}__${streamUrl}`,
      name,
      url: streamUrl,
      logo: attrs['tvg-logo'] || '',
      group: attrs['group-title'] || 'Others',
      tvgId: attrs['tvg-id'] || '',
      category: guessCategoryFromName(name),
      status: 'unknown',
      sourceType: sourceMeta.sourceType || 'playlist',
      sourceName: sourceMeta.sourceName || 'Playlist',
      sourceUrl: sourceMeta.sourceUrl || '',
      raw: line,
    });

    i = j;
  }

  return channels;
}

/* =========================================
   MANUAL CHANNELS NORMALIZER
========================================= */

function normalizeManualChannels(channels = []) {
  return channels
    .filter((ch) => ch && ch.name && ch.url)
    .map((ch) => ({
      id: `${ch.name}__${ch.url}`,
      name: String(ch.name).trim(),
      url: String(ch.url).trim(),
      logo: ch.logo ? String(ch.logo).trim() : '',
      group: ch.group ? String(ch.group).trim() : 'Others',
      tvgId: ch.tvgId ? String(ch.tvgId).trim() : '',
      category: ch.category
        ? normalizeCategory(ch.category)
        : guessCategoryFromName(ch.name),
      status: 'unknown',
      sourceType: 'manual',
      sourceName: ch.sourceName || 'Manual Channel',
      sourceUrl: '',
      raw: 'manual',
    }));
}

/* =========================================
   DEDUPE
========================================= */

function dedupeChannels(channels) {
  const map = new Map();

  for (const ch of channels) {
    const urlKey = normalizeText(ch.url);
    const nameGroupKey = `${normalizeText(ch.name)}|${normalizeText(ch.group)}`;
    const primaryKey = urlKey || nameGroupKey;

    if (!map.has(primaryKey)) {
      map.set(primaryKey, ch);
    } else {
      const existing = map.get(primaryKey);

      if (!existing.logo && ch.logo) existing.logo = ch.logo;
      if ((!existing.group || existing.group === 'Others') && ch.group)
        existing.group = ch.group;
      if (!existing.tvgId && ch.tvgId) existing.tvgId = ch.tvgId;
      if (
        (!existing.category || existing.category === 'Global') &&
        ch.category
      ) {
        existing.category = ch.category;
      }
    }
  }

  return [...map.values()];
}

/* =========================================
   FETCH HELPERS
========================================= */

async function fetchWithTimeout(url, options = {}, timeout = MANIFEST_TIMEOUT) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    return await fetch(url, {
      ...options,
      cache: 'no-store',
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPlaylistChannels(item, sourceType = 'playlist') {
  const normalizedUrl = normalizePlaylistUrl(item.url);
  const res = await fetch(normalizedUrl, { cache: 'no-store' });

  if (!res.ok) {
    throw new Error(`Playlist fetch failed: ${res.status}`);
  }

  const text = await res.text();

  return parseM3U(text, {
    sourceType,
    sourceName: item.name || 'Playlist',
    sourceUrl: normalizedUrl,
  });
}

/* =========================================
   FAST VALIDATION
========================================= */

async function validateManifestFast(url) {
  if (state.validationCache[url] === true) return true;
  if (state.validationCache[url] === false) return false;

  if (!isLikelyM3U8(url)) {
    state.validationCache[url] = false;
    return false;
  }

  try {
    const headRes = await fetchWithTimeout(url, { method: 'HEAD' }, 3500);
    if (headRes.ok) {
      state.validationCache[url] = true;
      return true;
    }
  } catch (_) {}

  try {
    const res = await fetchWithTimeout(url, {}, MANIFEST_TIMEOUT);
    if (!res.ok) {
      state.validationCache[url] = false;
      return false;
    }

    const text = await res.text();

    if (text.includes('#EXTM3U')) {
      state.validationCache[url] = true;
      return true;
    }

    state.validationCache[url] = false;
    return false;
  } catch (_) {
    state.validationCache[url] = false;
    return false;
  }
}

async function validateChannelsInBackground(channels) {
  if (!channels.length) return;

  state.validationInProgress = true;
  state.totalToValidate = channels.length;
  state.validatedCount = 0;
  state.validCount = 0;
  state.invalidCount = 0;

  for (const ch of channels) {
    if (state.validationCache[ch.url] === true) {
      ch.status = 'valid';
      state.validatedCount++;
      state.validCount++;
    } else if (state.validationCache[ch.url] === false) {
      ch.status = 'invalid';
      state.validatedCount++;
      state.invalidCount++;
    } else {
      ch.status = 'unknown';
    }
  }

  renderValidationProgress();
  buildTabs();
  filterChannels();
  renderChannels();

  const pending = channels.filter((ch) => ch.status === 'unknown');
  let index = 0;

  async function worker() {
    while (index < pending.length) {
      const currentIndex = index++;
      const ch = pending[currentIndex];

      const ok = await validateManifestFast(ch.url);
      ch.status = ok ? 'valid' : 'invalid';

      state.validatedCount++;
      if (ok) state.validCount++;
      else state.invalidCount++;

      renderValidationProgress();

      if (state.validatedCount % 4 === 0 || HIDE_FAILED_CHANNELS) {
        buildTabs();
        filterChannels();
        renderChannels();
      }
    }
  }

  const workerCount = Math.min(VALIDATION_CONCURRENCY, pending.length);
  const workers = Array.from({ length: workerCount }, () => worker());

  await Promise.all(workers);

  saveValidationCache();

  state.validationInProgress = false;
  renderValidationProgress();
  buildTabs();
  filterChannels();
  renderChannels();
}

function renderValidationProgress() {
  const total = state.totalToValidate || 0;
  const done = state.validatedCount || 0;
  const valid = state.validCount || 0;
  const invalid = state.invalidCount || 0;

  if (!total) {
    els.validationInfo.textContent = '';
    return;
  }

  els.validationInfo.textContent = state.validationInProgress
    ? `Checking channels... ${done}/${total} • Working: ${valid} • Hidden: ${invalid}`
    : `Checked ${done}/${total} • Working: ${valid} • Hidden: ${invalid}`;
}

/* =========================================
   SOURCE LOADING
========================================= */

function getBaseSourceConfig() {
  const basePlaylists = Array.isArray(IPTV_SOURCES?.playlists)
    ? IPTV_SOURCES.playlists
    : [];

  const baseChannels = Array.isArray(IPTV_SOURCES?.channels)
    ? IPTV_SOURCES.channels
    : [];

  return {
    playlists: [...basePlaylists],
    channels: [...baseChannels],
  };
}

function getMergedSourceConfig() {
  const base = getBaseSourceConfig();

  const customPlaylists = getCustomPlaylists();
  const customChannels = getCustomChannels();

  return {
    playlists: [
      ...base.playlists,
      ...customPlaylists.map((url, idx) => ({
        name: `Custom Playlist ${idx + 1}`,
        url,
      })),
    ],
    channels: [...base.channels, ...customChannels],
  };
}

async function loadAllSources() {
  const config = getMergedSourceConfig();
  const allChannels = [];

  for (const item of config.playlists) {
    try {
      const channels = await fetchPlaylistChannels(
        item,
        item.name?.startsWith('Custom Playlist')
          ? 'custom-playlist'
          : 'playlist'
      );
      allChannels.push(...channels);
    } catch (err) {
      console.warn('Playlist failed:', item.url, err);
    }
  }

  const manualChannels = normalizeManualChannels(config.channels);
  allChannels.push(...manualChannels);

  return dedupeChannels(allChannels);
}

/* =========================================
   TABS / FILTER / RENDER
========================================= */

function getVisibleChannelsBase() {
  let list = [...state.allChannels];

  if (HIDE_FAILED_CHANNELS) {
    list = list.filter((ch) => ch.status !== 'invalid');
  }

  return list;
}

function buildTabs() {
  const visibleBase = getVisibleChannelsBase();
  const favorites = getFavorites();
  const recents = getRecents();

  const tabs = FIXED_CATEGORIES.map((cat) => {
    let count = 0;

    if (cat === 'All') {
      count = visibleBase.length;
    } else if (cat === 'Recents') {
      count = recents
        .map((id) => visibleBase.find((ch) => ch.id === id))
        .filter(Boolean).length;
    } else {
      count = visibleBase.filter((ch) => ch.category === cat).length;
    }

    return { key: cat, label: `${cat} (${count})` };
  });

  els.dynamicTabs.innerHTML = tabs
    .map(
      (tab) => `
      <button class="tab ${
        state.activeCategory === tab.key ? 'active' : ''
      }" data-category="${escapeHtml(tab.key)}">
        ${escapeHtml(tab.label)}
      </button>
    `
    )
    .join('');

  [...els.dynamicTabs.querySelectorAll('.tab')].forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.category;
      buildTabs();
      filterChannels();
      renderChannels();
    });
  });
}

function filterChannels() {
  const q = normalizeText(els.searchInput.value);
  const favorites = getFavorites();
  const recents = getRecents();

  let list = getVisibleChannelsBase();

  if (state.activeCategory === 'Recents') {
    list = recents.map((id) => list.find((ch) => ch.id === id)).filter(Boolean);
  } else if (state.activeCategory !== 'All') {
    list = list.filter((ch) => ch.category === state.activeCategory);
  }

  if (state.showFavoritesOnly) {
    list = list.filter((ch) => favorites.includes(ch.id));
  }

  if (q) {
    list = list.filter(
      (ch) =>
        normalizeText(ch.name).includes(q) ||
        normalizeText(ch.group).includes(q) ||
        normalizeText(ch.tvgId).includes(q) ||
        normalizeText(ch.sourceName).includes(q) ||
        normalizeText(ch.category).includes(q)
    );
  }

  list.sort((a, b) => {
    const rank = { valid: 0, unknown: 1, invalid: 2 };
    const r = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
    if (r !== 0) return r;
    return a.name.localeCompare(b.name);
  });

  state.filteredChannels = list;
}

function renderChannels() {
  const favorites = getFavorites();

  if (!state.filteredChannels.length) {
    els.channelGrid.innerHTML = `
      <div class="empty-state">
        <h3>No channels found</h3>
        <p>Try another category or search keyword.</p>
      </div>
    `;
    return;
  }

  els.channelGrid.innerHTML = state.filteredChannels
    .map((ch) => {
      const active = state.activeChannel?.id === ch.id ? 'active' : '';
      const isFav = favorites.includes(ch.id);
      const logo = ch.logo || DEFAULT_PLACEHOLDER_LOGO;

      const statusBadge =
        ch.status === 'valid'
          ? `<span class="card-badge" title="Working">🟢</span>`
          : ch.status === 'unknown'
          ? `<span class="card-badge" title="Checking">🟡</span>`
          : `<span class="card-badge" title="Failed">🔴</span>`;

      return `
        <div class="channel-card ${active}" data-id="${escapeHtml(ch.id)}">
          ${statusBadge}
          ${
            isFav
              ? `<span class="card-badge-left" title="Favorite">★</span>`
              : ''
          }
          <img
            src="${escapeHtml(logo)}"
            alt="${escapeHtml(ch.name)}"
            loading="lazy"
            onerror="this.src='${DEFAULT_PLACEHOLDER_LOGO}'"
          >
          <h4>${escapeHtml(ch.name)}</h4>
          <p>${escapeHtml(ch.category)}</p>
        </div>
      `;
    })
    .join('');

  [...els.channelGrid.querySelectorAll('.channel-card')].forEach((card) => {
    card.addEventListener('click', () => {
      const channel = state.filteredChannels.find(
        (ch) => ch.id === card.dataset.id
      );
      if (channel) playChannel(channel);
    });
  });
}

/* =========================================
   PLAYER
========================================= */

function destroyHls() {
  if (state.hls) {
    state.hls.destroy();
    state.hls = null;
  }
}

function addRecent(channelId) {
  let recents = getRecents().filter((id) => id !== channelId);
  recents.unshift(channelId);
  recents = recents.slice(0, 20);
  setRecents(recents);
}

function updateFavoriteButton() {
  if (!state.activeChannel) {
    els.favoriteBtn.textContent = '☆ Favorite';
    return;
  }

  const isFav = getFavorites().includes(state.activeChannel.id);
  els.favoriteBtn.textContent = isFav ? '★ Favorited' : '☆ Favorite';
}

function toggleFavoriteCurrent() {
  if (!state.activeChannel) return;

  const id = state.activeChannel.id;
  let favorites = getFavorites();

  if (favorites.includes(id)) {
    favorites = favorites.filter((item) => item !== id);
  } else {
    favorites.push(id);
  }

  setFavorites(favorites);
  updateFavoriteButton();
  buildTabs();
  filterChannels();
  renderChannels();
}

function playChannel(channel) {
  state.activeChannel = channel;
  destroyHls();

  const video = els.videoPlayer;
  const src = channel.url;

  if (window.Hls && Hls.isSupported() && src.includes('.m3u8')) {
    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: true,
    });

    hls.loadSource(src);
    hls.attachMedia(video);

    hls.on(Hls.Events.ERROR, (_, data) => {
      if (data?.fatal) {
        console.warn('Playback fatal error:', data);
      }
    });

    state.hls = hls;
  } else {
    video.src = src;
  }

  video.play().catch(() => {});

  els.playerOverlay.classList.add('hidden');
  els.channelTitle.textContent = channel.name;
  els.channelGroup.textContent = `Category: ${channel.category || 'Global'}`;
  els.channelSource.textContent = `Source: ${
    channel.sourceName || sourceLabelFromType(channel.sourceType)
  }`;
  els.nowPlayingText.textContent = channel.name;
  els.overlayTitle.textContent = channel.name;

  if (channel.logo) {
    els.channelLogoLarge.src = channel.logo;
    els.channelLogoLarge.style.display = 'block';
  } else {
    els.channelLogoLarge.style.display = 'none';
  }

  addRecent(channel.id);
  updateFavoriteButton();
  buildTabs();
  filterChannels();
  renderChannels();
}

/* =========================================
   CUSTOM SOURCE UI
========================================= */

function fillCustomSourceInputs() {
  const customPlaylists = getCustomPlaylists();
  const customChannels = getCustomChannels();

  els.extraPlaylistsInput.value = customPlaylists.join('\n');
  els.manualChannelsInput.value = customChannels.length
    ? JSON.stringify(customChannels, null, 2)
    : '';
}

function parseCustomPlaylistsInput() {
  return els.extraPlaylistsInput.value
    .split(/\r?\n/)
    .map((line) => normalizePlaylistUrl(line.trim()))
    .filter(Boolean);
}

function parseCustomChannelsInput() {
  const raw = els.manualChannelsInput.value.trim();
  if (!raw) return [];

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('Manual channels JSON invalid.');
  }

  if (!Array.isArray(parsed)) {
    throw new Error('Manual channels অবশ্যই JSON array হতে হবে.');
  }

  const cleaned = parsed
    .filter((item) => item && item.name && item.url)
    .map((item) => ({
      name: String(item.name).trim(),
      url: String(item.url).trim(),
      group: item.group ? String(item.group).trim() : 'Others',
      logo: item.logo ? String(item.logo).trim() : '',
      tvgId: item.tvgId ? String(item.tvgId).trim() : '',
      category: item.category
        ? normalizeCategory(item.category)
        : guessCategoryFromName(item.name),
      sourceName: item.sourceName
        ? String(item.sourceName).trim()
        : 'Manual Channel',
    }));

  return cleaned;
}

async function applyCustomSources() {
  try {
    const playlists = parseCustomPlaylistsInput();
    const channels = parseCustomChannelsInput();

    setCustomPlaylists(playlists);
    setCustomChannels(channels);

    await loadEverything();
  } catch (err) {
    alert(err.message || 'Failed to apply custom sources.');
  }
}

/* =========================================
   MAIN LOAD
========================================= */

async function loadEverything() {
  try {
    els.channelGrid.innerHTML = `
      <div class="empty-state">
        <h3>Loading sources...</h3>
        <p>Fetching playlists and custom channels.</p>
      </div>
    `;

    state.activeChannel = null;
    els.playerOverlay.classList.remove('hidden');
    els.channelTitle.textContent = 'No channel selected';
    els.channelGroup.textContent = 'Category: —';
    els.channelSource.textContent = 'Source: —';
    els.nowPlayingText.textContent = 'No channel selected';
    els.channelLogoLarge.style.display = 'none';

    const channels = await loadAllSources();

    if (!channels.length) {
      throw new Error('No channels found from any source.');
    }

    for (const ch of channels) {
      if (!ch.category) ch.category = guessCategoryFromName(ch.name);

      if (state.validationCache[ch.url] === true) ch.status = 'valid';
      else if (state.validationCache[ch.url] === false) ch.status = 'invalid';
      else ch.status = 'unknown';
    }

    state.allChannels = channels;
    state.activeCategory = 'All';

    buildTabs();
    filterChannels();
    renderChannels();

    validateChannelsInBackground(channels);
  } catch (err) {
    console.error(err);
    els.channelGrid.innerHTML = `
      <div class="empty-state">
        <h3>Failed to load sources</h3>
        <p>${escapeHtml(err.message || 'Unknown error')}</p>
      </div>
    `;
    renderValidationProgress();
  }
}

/* =========================================
   EVENTS
========================================= */

els.searchInput.addEventListener('input', () => {
  filterChannels();
  renderChannels();
});

els.playPauseBtn.addEventListener('click', () => {
  if (els.videoPlayer.paused) {
    els.videoPlayer.play().catch(() => {});
  } else {
    els.videoPlayer.pause();
  }
});

els.muteBtn.addEventListener('click', () => {
  els.videoPlayer.muted = !els.videoPlayer.muted;
});

els.fullscreenBtn.addEventListener('click', async () => {
  const videoWrap = document.getElementById('videoWrap');
  if (!document.fullscreenElement) {
    await videoWrap.requestFullscreen?.();
  } else {
    await document.exitFullscreen?.();
  }
});

els.favoriteBtn.addEventListener('click', toggleFavoriteCurrent);

els.favFilterBtn.addEventListener('click', () => {
  state.showFavoritesOnly = !state.showFavoritesOnly;
  els.favFilterBtn.style.borderColor = state.showFavoritesOnly
    ? 'rgba(124,77,255,.8)'
    : '';
  buildTabs();
  filterChannels();
  renderChannels();
});

els.reloadBtn.addEventListener('click', async () => {
  await loadEverything();
});

els.applyCustomBtn.addEventListener('click', async () => {
  await applyCustomSources();
});

/* =========================================
   INIT
========================================= */

(function init() {
  fillCustomSourceInputs();
  loadEverything();
})();
