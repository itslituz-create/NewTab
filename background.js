const API_ROOT = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_PLAYLISTS_CACHE_KEY = 'spotifyPlaylistsCacheV1';
const SPOTIFY_HISTORY_CACHE_KEY = 'spotifyPlaylistHistoryCacheV1';
const SPOTIFY_MEMBERSHIP_CACHE_KEY = 'spotifyMembershipCacheV1';
const SPOTIFY_CONTENTS_CACHE_KEY = 'spotifyPlaylistContentsCacheV1';
const SPOTIFY_PLAYLIST_CACHE_TTL = 3 * 60 * 1000;
const SPOTIFY_HISTORY_CACHE_TTL = 5 * 60 * 1000;
const SPOTIFY_MEMBERSHIP_CACHE_TTL = 5 * 60 * 1000;
// Share one playback snapshot across the sidebar and pinned home widgets.
const SPOTIFY_PLAYBACK_CACHE_TTL = 5_000;
const spotifyReadRequests = new Map();
const spotifyMembershipRequests = new Map();
const externalApiRequests = new Map();
const EXTERNAL_API_CACHE_PREFIX = 'externalApiCacheV1:';
const WORKSPACE_PROJECTS_KEY = 'workspaceProjectsV1';
const ACTIVE_FOCUS_KEY = 'activeWorkspaceFocusV1';
const WORKSPACE_EXIT_REQUEST_KEY = 'workspaceExitPromptRequestV1';
const WORKSPACE_FOCUS_RULE_ID = 491204;
// Purge the saved frame-header rules left by the removed embedded-site feature.
const LEGACY_FRAME_RULE_IDS = [451206, 451207, 451208];
const SCOPE = [
  'user-read-currently-playing',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-recently-played',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private'
].join(' ');

async function removeLegacyFrameRules() {
  if (!chrome.declarativeNetRequest) return;
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds: LEGACY_FRAME_RULE_IDS });
}

async function hashCacheIdentity(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(value)));
  return [...new Uint8Array(digest)].slice(0, 16).map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

function canServeStaleApiValue(error) {
  return /429|rate.?limit|too many requests|quota|l[ií]mite|paus[oó] temporalmente|failed to fetch|network|temporar|\b5\d\d\b/i.test(error?.message || '');
}

function isApiThrottleError(error) {
  return /429|rate.?limit|too many requests|quota|l[ií]mit(?:e|o|ó)|paus[oó] temporalmente/i.test(error?.message || '');
}

function apiCooldownLabel(namespace) {
  return ({
    canvas: 'Canvas',
    'open-meteo': 'El clima',
    'weather-current': 'El clima',
    'citation-metadata': 'La búsqueda de citas',
    'lrclib-lyrics': 'La búsqueda de letras',
    'google-calendar-events': 'Google Calendar'
  })[namespace] || 'Este servicio';
}

function apiCooldownMessage(namespace, seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const wait = hours ? `${hours} h ${minutes} min` : `${Math.max(1, minutes)} min`;
  return `${apiCooldownLabel(namespace)} pausó temporalmente las solicitudes. Se volverá a intentar en ${wait}.`;
}

async function cachedApiValue(namespace, identity, ttl, loader, force = false) {
  const key = EXTERNAL_API_CACHE_PREFIX + await hashCacheIdentity(`${namespace}\n${identity}`);
  const cooldownKey = `externalApiCooldownV1:${namespace}`;
  const [stored, cooldownStored] = await Promise.all([
    chrome.storage.local.get([key]),
    chrome.storage.local.get([cooldownKey])
  ]);
  const cached = stored[key];
  if (!force && cached?.value && Date.now() - cached.savedAt < ttl) return cached.value;
  const cooldownUntil = cooldownStored[cooldownKey]?.until || 0;
  if (cooldownUntil > Date.now()) {
    const seconds = Math.ceil((cooldownUntil - Date.now()) / 1000);
    if (cached?.value) return { ...cached.value, stale: true, warning: apiCooldownMessage(namespace, seconds) };
    throw new Error(apiCooldownMessage(namespace, seconds));
  }
  if (externalApiRequests.has(key)) return externalApiRequests.get(key);

  const request = (async () => {
    try {
      const value = await loader();
      if (value && !value.reauthorize && !value.unauthorized) {
        try { await chrome.storage.local.set({ [key]: { savedAt: Date.now(), value } }); } catch (_error) {}
      }
      return value;
    } catch (error) {
      if (isApiThrottleError(error)) {
        const minimum = /quota|l[ií]mite diario/i.test(error.message) ? 15 * 60 : 60;
        const retrySeconds = Math.max(Number(error.retryAfterSeconds) || 0, minimum);
        try { await chrome.storage.local.set({ [cooldownKey]: { until: Date.now() + retrySeconds * 1000 } }); } catch (_error) {}
      }
      if (cached?.value && canServeStaleApiValue(error)) {
        return { ...cached.value, stale: true, warning: error.message };
      }
      throw error;
    }
  })();
  externalApiRequests.set(key, request);
  try {
    return await request;
  } finally {
    externalApiRequests.delete(key);
  }
}

async function invalidateApiCache(namespace, identity) {
  const key = EXTERNAL_API_CACHE_PREFIX + await hashCacheIdentity(`${namespace}\n${identity}`);
  try { await chrome.storage.local.remove([key]); } catch (_error) {}
}

function randomUrlSafe(byteCount) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteCount));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
async function challengeFor(verifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}
function launchAuth(url) {
  return new Promise((resolve, reject) => {
    chrome.identity.launchWebAuthFlow({ url, interactive: true }, (redirectUrl) => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else if (!redirectUrl) reject(new Error('Spotify no devolvió la autorización.'));
      else resolve(redirectUrl);
    });
  });
}
async function connectSpotify() {
  const { spotifyClientId } = await chrome.storage.local.get(['spotifyClientId']);
  if (!spotifyClientId) throw new Error('Guarda primero el Client ID de Spotify.');
  const redirectUri = chrome.identity.getRedirectURL('spotify');
  const verifier = randomUrlSafe(64);
  const state = randomUrlSafe(24);
  const authUrl = new URL('https://accounts.spotify.com/authorize');
  authUrl.search = new URLSearchParams({
    client_id: spotifyClientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: SCOPE,
    state,
    code_challenge_method: 'S256',
    code_challenge: await challengeFor(verifier)
  }).toString();
  await chrome.storage.local.set({ spotifyOAuthState: state, spotifyCodeVerifier: verifier });

  let callback;
  try {
    callback = new URL(await launchAuth(authUrl.href));
  } catch (error) {
    await chrome.storage.local.remove(['spotifyOAuthState', 'spotifyCodeVerifier']);
    throw error;
  }
  const returnedState = callback.searchParams.get('state');
  const code = callback.searchParams.get('code');
  const oauthError = callback.searchParams.get('error');
  const saved = await chrome.storage.local.get(['spotifyOAuthState', 'spotifyCodeVerifier']);
  await chrome.storage.local.remove(['spotifyOAuthState', 'spotifyCodeVerifier']);
  if (oauthError) throw new Error('Spotify rechazó el acceso: ' + oauthError);
  if (!code || !returnedState || returnedState !== saved.spotifyOAuthState) {
    throw new Error('La respuesta de Spotify no pasó la comprobación de seguridad. Intenta de nuevo.');
  }

  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: spotifyClientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: saved.spotifyCodeVerifier
    })
  });
  const tokenText = await response.text();
  let tokens = {};
  try { tokens = tokenText ? JSON.parse(tokenText) : {}; }
  catch (_error) { throw new Error('Spotify devolvió una respuesta de autorización inválida. Intenta conectar de nuevo.'); }
  if (!response.ok) throw new Error(tokens.error_description || tokens.error || 'No se pudo obtener el token de Spotify.');
  await chrome.storage.local.set({
    spotifyAccessToken: tokens.access_token,
    spotifyRefreshToken: tokens.refresh_token,
    spotifyExpiresAt: Date.now() + tokens.expires_in * 1000
  });
  await chrome.storage.local.remove([
    SPOTIFY_PLAYLISTS_CACHE_KEY,
    SPOTIFY_HISTORY_CACHE_KEY,
    SPOTIFY_MEMBERSHIP_CACHE_KEY,
    SPOTIFY_CONTENTS_CACHE_KEY
  ]);
  await invalidateApiCache('spotify-playback', 'current');
  await invalidateApiCache('spotify-devices', 'current');
  return { ok: true };
}
let tokenRefreshPromise = null;

function refreshToken() {
  if (!tokenRefreshPromise) {
    tokenRefreshPromise = refreshTokenNow().finally(() => {
      tokenRefreshPromise = null;
    });
  }
  return tokenRefreshPromise;
}

async function refreshTokenNow() {
  const { spotifyClientId, spotifyRefreshToken } = await chrome.storage.local.get(['spotifyClientId', 'spotifyRefreshToken']);
  if (!spotifyClientId || !spotifyRefreshToken) return false;
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: spotifyClientId,
      grant_type: 'refresh_token',
      refresh_token: spotifyRefreshToken
    })
  });
  const tokenText = await response.text();
  let tokens = {};
  try { tokens = tokenText ? JSON.parse(tokenText) : {}; }
  catch (_error) { return false; }
  if (!response.ok || !tokens.access_token) return false;
  await chrome.storage.local.set({
    spotifyAccessToken: tokens.access_token,
    spotifyRefreshToken: tokens.refresh_token || spotifyRefreshToken,
    spotifyExpiresAt: Date.now() + tokens.expires_in * 1000
  });
  return true;
}
async function accessToken() {
  let stored = await chrome.storage.local.get(['spotifyAccessToken', 'spotifyExpiresAt']);
  if (!stored.spotifyAccessToken) return null;
  if (stored.spotifyExpiresAt && stored.spotifyExpiresAt < Date.now() + 60000) {
    if (!await refreshToken()) return null;
    stored = await chrome.storage.local.get(['spotifyAccessToken']);
  }
  return stored.spotifyAccessToken;
}
async function authorizedFetch(url, token, method, body) {
  const options = { method, headers: { Authorization: 'Bearer ' + token } };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  let response = await fetch(url, options);
  if (response.status === 401 && await refreshToken()) {
    token = (await chrome.storage.local.get(['spotifyAccessToken'])).spotifyAccessToken;
    options.headers.Authorization = 'Bearer ' + token;
    response = await fetch(url, options);
  }
  return response;
}
function spotifyWaitLabel(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours ? `${hours} h ${minutes} min` : `${Math.max(1, minutes)} min`;
}
async function spotifyRequest(path, method, body) {
  const { spotifyRateLimitUntil = 0 } = await chrome.storage.local.get(['spotifyRateLimitUntil']);
  if (spotifyRateLimitUntil > Date.now()) {
    const seconds = Math.ceil((spotifyRateLimitUntil - Date.now()) / 1000);
    throw new Error(`Spotify pausó temporalmente las solicitudes. Intenta de nuevo en ${spotifyWaitLabel(seconds)} (${seconds} s).`);
  }
  const token = await accessToken();
  if (!token) return { reauthorize: true };
  const response = await authorizedFetch(API_ROOT + path, token, method || 'GET', body);
  if (response.status === 401) return { reauthorize: true };
  if (response.ok && (method || 'GET').toUpperCase() !== 'GET') {
    await Promise.all([
      invalidateApiCache('spotify-playback', 'current'),
      invalidateApiCache('spotify-devices', 'current')
    ]);
  }
  if (response.status === 204) return { empty: true };
  if (!response.ok) {
    const text = await response.text();
    let payload = {};
    try { payload = JSON.parse(text); } catch (_error) {}
    const detail = payload.error?.message || payload.message || '';
    if (response.status === 429) {
      const reason = payload.error?.reason || payload.reason || '';
      const retryAfter = Number(response.headers.get('Retry-After'));
      const cooldownSeconds = reason === 'QUOTA_EXCEEDED'
        ? Math.max(retryAfter || 0, 300)
        : Math.max(retryAfter || 0, 30);
      await chrome.storage.local.set({ spotifyRateLimitUntil: Date.now() + cooldownSeconds * 1000 });
      if (reason === 'QUOTA_EXCEEDED') {
        throw new Error('Spotify agotó la cuota de solicitudes de la aplicación. La extensión pausó las llamadas para evitar prolongar el límite; intenta más tarde.');
      }
      throw new Error(`Spotify pausó temporalmente las solicitudes. Intenta de nuevo en ${spotifyWaitLabel(cooldownSeconds)} (${cooldownSeconds} s).`);
    }
    if (response.status === 403) {
      throw new Error(detail || 'Spotify rechazó esta acción. Revisa los permisos y Premium.');
    }
    if (response.status === 404) throw new Error('No hay un dispositivo Spotify activo.');
    throw new Error(detail || 'Spotify respondió ' + response.status + '.');
  }
  // Playback-control endpoints return no JSON payload; ignore any stray body
  // from successful non-GET requests instead of trying to parse it as JSON.
  if ((method || 'GET').toUpperCase() !== 'GET') {
    await response.text();
    return { empty: true };
  }
  const text = await response.text();
  if (!text.trim()) return { empty: true };
  try { return { data: JSON.parse(text) }; }
  catch (_error) { throw new Error('Spotify devolvió una respuesta inesperada. Intenta de nuevo.'); }
}
async function getPlayback() {
  const cached = await cachedApiValue('spotify-playback', 'current', SPOTIFY_PLAYBACK_CACHE_TTL, async () => {
    const result = await spotifyRequest('/me/player', 'GET');
    if (result.reauthorize) return result;
    if (result.empty) return { track: null, shuffleState: null, fetchedAt: Date.now() };
    const data = result.data;
    const item = data.item;
    if (!item || item.type !== 'track') return { track: null, shuffleState: Boolean(data.shuffle_state), fetchedAt: Date.now() };
    return {
      shuffleState: Boolean(data.shuffle_state),
      fetchedAt: Date.now(),
      track: {
        isPlaying: Boolean(data.is_playing),
        uri: item.uri,
        playlistId: data.context?.type === 'playlist' ? (data.context.uri || '').split(':').pop() : null,
        title: item.name,
        artist: (item.artists || []).map((artist) => artist.name).join(', '),
        album: item.album?.name || '',
        artwork: item.album?.images?.[0]?.url || '',
        duration: item.duration_ms,
        progress: data.progress_ms || 0,
        fetchedAt: Date.now()
      }
    };
  });
  if (cached.reauthorize || !cached.track) return cached;
  const elapsed = cached.track.isPlaying ? Math.max(0, Date.now() - cached.track.fetchedAt) : 0;
  return { ...cached, track: { ...cached.track, progress: Math.min(cached.track.duration, cached.track.progress + elapsed), fetchedAt: Date.now() } };
}
async function getSpotifyLyrics(track) {
  const trackName = String(track?.title || '').trim();
  const artistName = String(track?.artist || '').trim();
  const albumName = String(track?.album || '').trim();
  const duration = Math.round(Number(track?.duration || 0) / 1000);
  if (!trackName || !artistName || duration < 1 || duration > 3600) {
    return { found: false, syncedLyrics: '', plainLyrics: '' };
  }

  const identity = JSON.stringify([trackName.toLowerCase(), artistName.toLowerCase(), albumName.toLowerCase(), duration]);
  return cachedApiValue('lrclib-lyrics', identity, 24 * 60 * 60 * 1000, async () => {
    const params = new URLSearchParams({
      track_name: trackName,
      artist_name: artistName,
      duration: String(duration)
    });
    if (albumName) params.set('album_name', albumName);
    const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`, {
      headers: { 'X-User-Agent': 'NewTab Chrome Extension/1.0' }
    });
    if (response.status === 404) return { found: false, syncedLyrics: '', plainLyrics: '' };
    if (response.status === 429) {
      const error = new Error('LRCLIB limitó temporalmente la búsqueda de letras.');
      error.retryAfterSeconds = Number(response.headers.get('Retry-After')) || 0;
      throw error;
    }
    if (!response.ok) throw new Error(`LRCLIB respondió con error ${response.status}.`);

    const lyrics = await response.json();
    const syncedLyrics = typeof lyrics.syncedLyrics === 'string' ? lyrics.syncedLyrics : '';
    const plainLyrics = typeof lyrics.plainLyrics === 'string' ? lyrics.plainLyrics : '';
    return {
      found: Boolean(syncedLyrics || plainLyrics || lyrics.instrumental),
      instrumental: Boolean(lyrics.instrumental),
      syncedLyrics,
      plainLyrics
    };
  });
}
async function listSpotifyDevices() {
  return cachedApiValue('spotify-devices', 'current', 20_000, async () => {
    const result = await spotifyRequest('/me/player/devices', 'GET');
    if (result.reauthorize) return result;
    return {
      devices: (result.data.devices || []).map((device) => ({
        id: device.id || null,
        name: device.name || 'Dispositivo Spotify',
        type: device.type || 'unknown',
        active: Boolean(device.is_active),
        restricted: Boolean(device.is_restricted)
      }))
    };
  });
}
async function transferSpotifyPlayback(deviceId) {
  if (!deviceId) throw new Error('Selecciona un dispositivo Spotify disponible.');
  const result = await spotifyRequest('/me/player', 'PUT', {
    device_ids: [deviceId],
    play: true
  });
  return result.reauthorize ? result : { ok: true };
}
async function controlPlayback(command, options) {
  const routes = {
    previous: ['/me/player/previous', 'POST'],
    next: ['/me/player/next', 'POST'],
    pause: ['/me/player/pause', 'PUT'],
    play: ['/me/player/play', 'PUT']
  };
  if (command === 'shuffle') {
    const state = options?.state === true;
    const result = await spotifyRequest('/me/player/shuffle?state=' + state, 'PUT');
    return result.reauthorize ? result : { ok: true, shuffleState: state };
  }
  const route = routes[command];
  if (!route) throw new Error('Control de reproducción no reconocido.');
  const result = await spotifyRequest(route[0], route[1]);
  return result.reauthorize ? result : { ok: true };
}
async function searchTracks(query) {
  const params = new URLSearchParams({ q: query, type: 'track', limit: '10' });
  return cachedApiValue('spotify-search', query.trim().toLocaleLowerCase(), 60_000, async () => {
    const result = await spotifyRequest('/search?' + params.toString(), 'GET');
    if (result.reauthorize) return result;
    return { tracks: result.data.tracks?.items || [] };
  });
}
async function cachedSpotifyRead(storageKey, ttl, loader) {
  const stored = await chrome.storage.local.get([storageKey]);
  const cached = stored[storageKey];
  const now = Date.now();
  if (cached?.value && now - cached.savedAt < ttl) return cached.value;
  if (spotifyReadRequests.has(storageKey)) return spotifyReadRequests.get(storageKey);

  const request = (async () => {
    try {
      const value = await loader();
      if (value && !value.reauthorize) {
        await chrome.storage.local.set({ [storageKey]: { savedAt: Date.now(), value } });
      }
      return value;
    } catch (error) {
      if (cached?.value) return { ...cached.value, stale: true, warning: error.message };
      throw error;
    }
  })();
  spotifyReadRequests.set(storageKey, request);
  try {
    return await request;
  } finally {
    spotifyReadRequests.delete(storageKey);
  }
}

async function listPlaylists() {
  return cachedSpotifyRead(SPOTIFY_PLAYLISTS_CACHE_KEY, SPOTIFY_PLAYLIST_CACHE_TTL, async () => {
  const playlists = [];
  for (let offset = 0; offset < 200; offset += 50) {
    const result = await spotifyRequest('/me/playlists?limit=50&offset=' + offset, 'GET');
    if (result.reauthorize) return result;
    const page = result.data.items || [];
    playlists.push(...page.map((playlist) => ({
      id: playlist.id,
      name: playlist.name,
      uri: playlist.uri,
      image: playlist.images?.[0]?.url || '',
      total: playlist.items?.total ?? playlist.tracks?.total ?? 0
    })));
    if (!result.data.next || page.length === 0) break;
  }
  return { playlists };
  });
}
async function playlistHistory() {
  return cachedSpotifyRead(SPOTIFY_HISTORY_CACHE_KEY, SPOTIFY_HISTORY_CACHE_TTL, async () => {
    const result = await spotifyRequest('/me/player/recently-played?limit=50', 'GET');
    if (result.reauthorize) return result;
    const stats = {};
    for (const entry of result.data.items || []) {
      if (entry.context?.type !== 'playlist') continue;
      const playlistId = (entry.context.uri || '').split(':').pop();
      if (!playlistId) continue;
      if (!stats[playlistId]) stats[playlistId] = { plays: 0, lastPlayedAt: 0 };
      stats[playlistId].plays += 1;
      stats[playlistId].lastPlayedAt = Math.max(
        stats[playlistId].lastPlayedAt,
        Date.parse(entry.played_at) || 0
      );
    }
    return { stats };
  });
}
async function playPlaylist(playlistUri) {
  if (!playlistUri) throw new Error('Selecciona una playlist.');
  const result = await spotifyRequest('/me/player/play', 'PUT', { context_uri: playlistUri });
  return result.reauthorize ? result : { ok: true };
}
async function playTrack(uri) {
  if (!uri) throw new Error('No se encontró el URI de esta canción.');
  const result = await spotifyRequest('/me/player/play', 'PUT', { uris: [uri] });
  return result.reauthorize ? result : { ok: true };
}
async function addTrackToPlaylist(playlistId, uri) {
  if (!playlistId) throw new Error('Selecciona primero una playlist.');
  if (!uri) throw new Error('No se encontró el URI de esta canción.');
  const result = await spotifyRequest('/playlists/' + encodeURIComponent(playlistId) + '/items', 'POST', { uris: [uri] });
  if (!result.reauthorize) {
    const stored = await chrome.storage.local.get([SPOTIFY_MEMBERSHIP_CACHE_KEY]);
    const cache = stored[SPOTIFY_MEMBERSHIP_CACHE_KEY] || {};
    cache[`${playlistId}::${uri}`] = { contains: true, complete: false, savedAt: Date.now() };
    const contentsStored = await chrome.storage.local.get([SPOTIFY_CONTENTS_CACHE_KEY]);
    const contents = contentsStored[SPOTIFY_CONTENTS_CACHE_KEY] || {};
    const playlistContents = contents[playlistId];
    if (Array.isArray(playlistContents?.uris) && !playlistContents.uris.includes(uri)) {
      playlistContents.uris.push(uri);
      playlistContents.savedAt = Date.now();
      contents[playlistId] = playlistContents;
    }
    await chrome.storage.local.set({ [SPOTIFY_MEMBERSHIP_CACHE_KEY]: cache, [SPOTIFY_CONTENTS_CACHE_KEY]: contents });
    await chrome.storage.local.remove([SPOTIFY_PLAYLISTS_CACHE_KEY]);
  }
  return result.reauthorize ? result : { ok: true };
}
async function listPlaylistTrackMembership(playlistId, targetUri) {
  if (!playlistId) throw new Error('Selecciona primero una playlist.');
  if (!targetUri) throw new Error('No se encontró la canción que quieres comprobar.');
  const cacheKey = `${playlistId}::${targetUri}`;
  const [membershipStored, contentsStored] = await Promise.all([
    chrome.storage.local.get([SPOTIFY_MEMBERSHIP_CACHE_KEY]),
    chrome.storage.local.get([SPOTIFY_CONTENTS_CACHE_KEY])
  ]);
  const membershipCache = membershipStored[SPOTIFY_MEMBERSHIP_CACHE_KEY] || {};
  const cachedMembership = membershipCache[cacheKey];
  if (cachedMembership && Date.now() - cachedMembership.savedAt < SPOTIFY_MEMBERSHIP_CACHE_TTL) return cachedMembership;

  const contents = contentsStored[SPOTIFY_CONTENTS_CACHE_KEY] || {};
  const cachedContents = contents[playlistId];
  if (cachedContents?.complete && Date.now() - cachedContents.savedAt < SPOTIFY_MEMBERSHIP_CACHE_TTL) {
    return {
      contains: cachedContents.uris.includes(targetUri),
      complete: true,
      savedAt: cachedContents.savedAt
    };
  }
  if (spotifyMembershipRequests.has(playlistId)) {
    const loaded = await spotifyMembershipRequests.get(playlistId);
    if (loaded.reauthorize) return loaded;
    return { contains: loaded.uris.includes(targetUri), complete: loaded.complete, savedAt: loaded.savedAt };
  }

  const request = (async () => {
    const uris = new Set();
    let offset = 0;
    let complete = false;
    for (let page = 0; page < 200; page++) {
      const params = new URLSearchParams({
        limit: '50',
        offset: String(offset),
        fields: 'items(item(uri),track(uri)),next,total'
      });
      const result = await spotifyRequest('/playlists/' + encodeURIComponent(playlistId) + '/items?' + params, 'GET');
      if (result.reauthorize) return result;
      const items = result.data.items || [];
      for (const entry of items) {
        const uri = entry.item?.uri || entry.track?.uri;
        if (uri) uris.add(uri);
      }
      if (!result.data.next || items.length === 0) {
        complete = true;
        break;
      }
      offset += items.length;
    }
    const loaded = { uris: [...uris], complete, savedAt: Date.now() };
    if (complete && loaded.uris.length <= 5000) {
      contents[playlistId] = loaded;
      const retained = Object.entries(contents)
        .filter(([, value]) => value?.complete && Array.isArray(value.uris))
        .sort((a, b) => (b[1].savedAt || 0) - (a[1].savedAt || 0))
        .slice(0, 12);
      await chrome.storage.local.set({ [SPOTIFY_CONTENTS_CACHE_KEY]: Object.fromEntries(retained) });
    }
    return loaded;
  })();
  spotifyMembershipRequests.set(playlistId, request);
  try {
    const loaded = await request;
    if (loaded.reauthorize) return loaded;
    const membership = { contains: loaded.uris.includes(targetUri), complete: loaded.complete, savedAt: loaded.savedAt };
    membershipCache[cacheKey] = membership;
    const entries = Object.entries(membershipCache)
      .sort((a, b) => (b[1]?.savedAt || 0) - (a[1]?.savedAt || 0))
      .slice(0, 300);
    await chrome.storage.local.set({ [SPOTIFY_MEMBERSHIP_CACHE_KEY]: Object.fromEntries(entries) });
    return membership;
  } finally {
    spotifyMembershipRequests.delete(playlistId);
  }
}
async function addTrackToQueue(uri) {
  if (!uri) throw new Error('No se encontró el URI de esta canción.');
  const result = await spotifyRequest('/me/player/queue?uri=' + encodeURIComponent(uri), 'POST');
  return result.reauthorize ? result : { ok: true };
}

async function googleCalendarEvents(accessToken, force = false) {
  if (!accessToken) throw new Error('Conecta tu cuenta de Google Calendar primero.');
  const tokenIdentity = await hashCacheIdentity(accessToken);
  const dayIdentity = new Date().toISOString().slice(0, 10);
  return cachedApiValue('google-calendar-events', `${tokenIdentity}:${dayIdentity}`, 3 * 60 * 1000,
    () => fetchGoogleCalendarEvents(accessToken), force);
}

async function fetchGoogleCalendarEvents(accessToken) {
  const now = new Date();
  const weekEnd = new Date(now);
  weekEnd.setHours(0, 0, 0, 0);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: weekEnd.toISOString(),
    maxResults: '100',
    singleEvents: 'true',
    orderBy: 'startTime'
  });
  const response = await fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?' + params, {
    headers: { Authorization: 'Bearer ' + accessToken }
  });
  const payload = await response.json().catch(() => ({}));
  if (response.status === 401) return { reauthorize: true };
  if (!response.ok) {
    const error = new Error(`${payload.error?.message || 'No se pudieron cargar los eventos de Google Calendar.'} (HTTP ${response.status})`);
    error.retryAfterSeconds = Number(response.headers.get('Retry-After')) || 0;
    throw error;
  }
  return {
    events: (payload.items || []).map((event) => ({
      id: event.id,
      title: event.summary || 'Evento sin título',
      start: event.start?.dateTime || event.start?.date || '',
      end: event.end?.dateTime || event.end?.date || '',
      location: event.location || '',
      url: event.htmlLink || ''
    }))
  };
}

const CANVAS_API_ROOT = 'https://canvas.example.com/api/v1';

async function canvasUpcomingTasks(token, force = false) {
  const accessToken = String(token || '').trim();
  if (!accessToken) throw new Error('Pega tu token personal de Canvas para conectarlo.');
  const tokenIdentity = await hashCacheIdentity(accessToken);
  return cachedApiValue('canvas-upcoming-tasks', tokenIdentity, 10 * 60 * 1000,
    () => fetchCanvasUpcomingTasks(accessToken), force);
}

async function fetchCanvasUpcomingTasks(accessToken) {
  const canvasOrigin = new URL(CANVAS_API_ROOT).origin;
  const headers = { Authorization: 'Bearer ' + accessToken, Accept: 'application/json' };
  const readCanvasPage = async (url) => {
    const parsedUrl = new URL(url);
    if (parsedUrl.origin !== canvasOrigin || !parsedUrl.pathname.startsWith('/api/v1/')) {
      throw new Error('Canvas devolvió una dirección de paginación no válida.');
    }
    const response = await fetch(parsedUrl.href, { headers });
    const responseText = await response.text();
    let payload = {};
    try { payload = responseText ? JSON.parse(responseText) : {}; }
    catch (_error) { throw new Error('Canvas devolvió una respuesta que no se pudo leer.'); }
    if (response.status === 401) return { unauthorized: true };
    if (!response.ok) {
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After'));
        const waitText = retryAfter > 0 ? ` Espera ${Math.ceil(retryAfter / 60)} min antes de volver a sincronizar.` : '';
        const error = new Error(`Canvas limitó las solicitudes (429).${waitText}`);
        error.retryAfterSeconds = retryAfter;
        throw error;
      }
      const detail = payload.errors?.map((item) => item.message).filter(Boolean).join(' ')
        || payload.message || `Error ${response.status}`;
      throw new Error(`Canvas: ${detail}`);
    }
    const nextLink = response.headers.get('Link') || '';
    const nextMatch = nextLink.match(/<([^>]+)>;\s*rel="next"/i);
    return { payload, next: nextMatch?.[1] || '' };
  };

  const courseNames = new Map();
  const activeCourses = [];
  const coursesUrl = new URL(`${CANVAS_API_ROOT}/courses`);
  coursesUrl.searchParams.set('enrollment_state', 'active');
  coursesUrl.searchParams.set('per_page', '100');
  let nextUrl = coursesUrl.href;
  for (let page = 0; nextUrl && page < 10; page += 1) {
    const result = await readCanvasPage(nextUrl);
    if (result.unauthorized) return { unauthorized: true };
    if (Array.isArray(result.payload)) {
      result.payload.forEach((course) => {
        if (course?.id) {
          activeCourses.push(course);
          courseNames.set(String(course.id), course.name || `Curso ${course.id}`);
        }
      });
    }
    nextUrl = result.next;
  }

  const now = Date.now();
  const tasksById = new Map();
  for (const course of activeCourses) {
    const assignmentsUrl = new URL(`${CANVAS_API_ROOT}/courses/${encodeURIComponent(course.id)}/assignments`);
    assignmentsUrl.searchParams.set('bucket', 'upcoming');
    assignmentsUrl.searchParams.set('include[]', 'submission');
    assignmentsUrl.searchParams.set('published', 'true');
    assignmentsUrl.searchParams.set('per_page', '100');
    nextUrl = assignmentsUrl.href;
    try {
      for (let page = 0; nextUrl && page < 10; page += 1) {
        const result = await readCanvasPage(nextUrl);
        if (result.unauthorized) return { unauthorized: true };
        if (Array.isArray(result.payload)) {
          result.payload.forEach((assignment) => {
            const dueAt = assignment?.due_at || '';
            const dueTime = Date.parse(dueAt);
            if (!assignment?.id || !Number.isFinite(dueTime) || dueTime < now || assignment.submission?.submitted_at) return;
            const id = `${course.id}-${assignment.id}`;
            tasksById.set(id, {
              id,
              title: assignment.name || 'Actividad sin título',
              dueAt,
              courseId: String(course.id),
              courseName: courseNames.get(String(course.id)) || 'Canvas',
              url: assignment.html_url || ''
            });
          });
        }
        nextUrl = result.next;
      }
    } catch (error) {
      // Keep tasks from other courses if one course is temporarily unavailable.
      console.warn(`Canvas assignments could not be loaded for course ${course.id}:`, error.message);
      if (isApiThrottleError(error)) throw error;
    }
  }

  // Include ungraded quizzes from Canvas's to-do list; the course assignment
  // endpoint does not expose all practice quizzes as assignments.
  const todoUrl = new URL(`${CANVAS_API_ROOT}/users/self/todo`);
  todoUrl.searchParams.set('include[]', 'ungraded_quizzes');
  todoUrl.searchParams.set('per_page', '100');
  const todoItems = [];
  nextUrl = todoUrl.href;
  for (let page = 0; nextUrl && page < 10; page += 1) {
    const result = await readCanvasPage(nextUrl);
    if (result.unauthorized) return { unauthorized: true };
    if (Array.isArray(result.payload)) todoItems.push(...result.payload);
    nextUrl = result.next;
  }

  todoItems
    .filter((item) => item && (item.type === 'submitting' || item.quiz))
    .map((item) => {
      const activity = item.assignment || item.quiz || {};
      const dueAt = activity.due_at || item.due_at || '';
      const courseId = activity.course_id || item.course_id || '';
      return {
        id: String(activity.id || item.id || `${courseId}-${dueAt}-${activity.name || item.title || ''}`),
        title: activity.name || activity.title || item.title || 'Actividad sin título',
        dueAt,
        courseId: String(courseId || ''),
        courseName: courseNames.get(String(courseId)) || (courseId ? `Curso ${courseId}` : 'Canvas'),
        url: activity.html_url || item.html_url || ''
      };
    })
    .filter((task) => {
      const dueTime = Date.parse(task.dueAt);
      return Number.isFinite(dueTime) && dueTime >= now;
    })
    .forEach((task) => {
      const key = `${task.courseId}-${task.id}`;
      if (!tasksById.has(key)) tasksById.set(key, task);
    });

  const tasks = [...tasksById.values()].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));

  return { tasks, updatedAt: now };
}

async function lookupWeather(city, force = false) {
  const query = String(city || '').trim();
  if (!query) throw new Error('Escribe una ciudad.');
  const normalizedCity = query.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
  return cachedApiValue('weather-current', normalizedCity, 15 * 60 * 1000,
    () => fetchWeatherForCity(query), force);
}

async function fetchWeatherForCity(query) {
  const geocodeParams = new URLSearchParams({ name: query, count: '1', language: 'es', format: 'json' });
  const geocodeResponse = await fetch('https://geocoding-api.open-meteo.com/v1/search?' + geocodeParams);
  const geocode = await geocodeResponse.json().catch(() => ({}));
  if (geocodeResponse.status === 429) {
    const error = new Error('El servicio de clima limitó las solicitudes (429).');
    error.retryAfterSeconds = Number(geocodeResponse.headers.get('Retry-After')) || 0;
    throw error;
  }
  if (!geocodeResponse.ok) throw new Error(`El servicio de geolocalización respondió HTTP ${geocodeResponse.status}.`);
  const place = geocode.results?.[0];
  if (!place) throw new Error('No encontré esa ciudad. Prueba con ciudad y país.');

  const forecastParams = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code',
    daily: 'temperature_2m_max,temperature_2m_min',
    forecast_days: '1',
    timezone: 'auto'
  });
  const forecastResponse = await fetch('https://api.open-meteo.com/v1/forecast?' + forecastParams);
  const forecast = await forecastResponse.json().catch(() => ({}));
  if (forecastResponse.status === 429) {
    const error = new Error('El servicio de clima limitó las solicitudes (429).');
    error.retryAfterSeconds = Number(forecastResponse.headers.get('Retry-After')) || 0;
    throw error;
  }
  if (!forecastResponse.ok) throw new Error(`El servicio de clima respondió HTTP ${forecastResponse.status}.`);
  if (!forecast.current) throw new Error('No se pudo cargar el clima ahora. Inténtalo de nuevo.');
  return {
    place: [place.name, place.admin1, place.country].filter((item, index, all) => item && all.indexOf(item) === index).join(', '),
    latitude: place.latitude,
    longitude: place.longitude,
    temperature: forecast.current.temperature_2m,
    feelsLike: forecast.current.apparent_temperature,
    humidity: forecast.current.relative_humidity_2m,
    isDay: Boolean(forecast.current.is_day),
    code: forecast.current.weather_code,
    high: forecast.daily?.temperature_2m_max?.[0],
    low: forecast.daily?.temperature_2m_min?.[0],
    updatedAt: Date.now()
  };
}

async function fetchCitationMetadata(rawUrl, force = false) {
  const sourceUrl = new URL(String(rawUrl || '').trim());
  if (!['http:', 'https:'].includes(sourceUrl.protocol)) throw new Error('Pega un enlace que empiece con http:// o https://.');
  const normalizedUrl = sourceUrl.href;
  return cachedApiValue('citation-metadata', normalizedUrl, 30 * 24 * 60 * 60 * 1000,
    () => fetchCitationMetadataFromApi(normalizedUrl), force);
}

async function fetchCitationMetadataFromApi(normalizedUrl) {
  const sourceUrl = new URL(normalizedUrl);
  let doi = '';
  try {
    const doiPath = decodeURIComponent(sourceUrl.pathname).replace(/^\/+|\/+$/g, '');
    if (/^10\.\d{4,9}\//i.test(doiPath)) doi = doiPath;
  } catch (_error) {}

  if (doi) {
    try {
      const crossrefResponse = await fetch(`https://api.crossref.org/works/${encodeURIComponent(doi)}`, {
        headers: { Accept: 'application/json' }
      });
      if (crossrefResponse.status === 429) {
        const error = new Error('Crossref limitó las solicitudes (429).');
        error.retryAfterSeconds = Number(crossrefResponse.headers.get('Retry-After')) || 0;
        throw error;
      }
      if (crossrefResponse.ok) {
        const crossrefPayload = await crossrefResponse.json();
        const work = crossrefPayload.message || {};
        const dateParts = work['published-print']?.['date-parts']?.[0]
          || work['published-online']?.['date-parts']?.[0]
          || work.issued?.['date-parts']?.[0]
          || work.created?.['date-parts']?.[0]
          || [];
        const date = dateParts.length ? dateParts.map((part) => String(part).padStart(2, '0')).join('-') : '';
        const crossrefType = String(work.type || '').toLowerCase();
        const sourceType = ['book', 'monograph'].includes(crossrefType) ? 'book'
          : ['journal-article', 'proceedings-article', 'posted-content'].includes(crossrefType) ? 'journal' : 'website';
        if (work.title?.[0]) {
          return {
            sourceType,
            title: work.title[0],
            authors: (work.author || []).map((author) => ({
              family: author.family || '',
              given: author.given || '',
              organization: author.name || ''
            })),
            date,
            publisher: work.publisher || '',
            journal: work['container-title']?.[0] || '',
            volume: work.volume || '',
            issue: work.issue || '',
            pages: work.page || '',
            doi: work.DOI || doi,
            url: work.URL || normalizedUrl
          };
        }
      }
    } catch (_error) {
      // If Crossref has no record, try the page's public metadata below.
      if (isApiThrottleError(_error)) throw _error;
    }
  }

  const metadataUrl = new URL('https://api.microlink.io/');
  metadataUrl.searchParams.set('url', normalizedUrl);
  metadataUrl.searchParams.set('meta', 'true');
  const response = await fetch(metadataUrl.href, { headers: { Accept: 'application/json' } });
  if (response.status === 429) {
    const error = new Error('Microlink limitó las consultas (429). Límite diario o temporal alcanzado.');
    error.retryAfterSeconds = Number(response.headers.get('Retry-After')) || 0;
    throw error;
  }
  const responseText = await response.text();
  let payload = {};
  try { payload = responseText ? JSON.parse(responseText) : {}; }
  catch (_error) { throw new Error('No pude leer los metadatos de ese enlace.'); }
  if (!response.ok || payload.status === 'error' || !payload.data) {
    const detail = payload.message || payload.code || (response.status === 429 ? 'Límite diario de consultas alcanzado.' : 'No se pudieron obtener los metadatos.');
    throw new Error(`Microlink: ${detail} (HTTP ${response.status})`);
  }
  const metadata = payload.data;
  return {
    sourceType: 'website',
    title: metadata.title || '',
    authors: metadata.author || metadata.authors || [],
    date: metadata.date || '',
    publisher: metadata.publisher || metadata.siteName || '',
    journal: '',
    volume: '',
    issue: '',
    pages: '',
    doi: '',
    url: metadata.url || normalizedUrl
  };
}

const POMODORO_ALARM_NAME = 'pomodoro-finished';
const NOTE_TRASH_PURGE_ALARM_NAME = 'notebook-trash-purge';
const NOTE_TRASH_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
const POMODORO_DEFAULT = { mode: 'focus', durationSeconds: 25 * 60, remainingSeconds: 25 * 60, running: false, deadline: 0 };
let pomodoroOffscreenCreating = null;
let pomodoroCompletionInProgress = false;

async function getPomodoroState() {
  const { pomodoroState } = await chrome.storage.local.get(['pomodoroState']);
  return pomodoroState || { ...POMODORO_DEFAULT };
}

async function savePomodoroState(state) {
  await chrome.storage.local.set({ pomodoroState: state });
}

function schedulePomodoroAlarm(state) {
  if (!state.running || !state.deadline) {
    chrome.alarms.clear(POMODORO_ALARM_NAME);
    return;
  }
  chrome.alarms.create(POMODORO_ALARM_NAME, { when: Math.max(Date.now() + 1000, state.deadline) });
}

async function pomodoroAction(action) {
  const state = await getPomodoroState();
  const now = Date.now();
  const focusSeconds = state.mode === 'focus' ? 25 * 60 : 5 * 60;
  state.durationSeconds = focusSeconds;
  if (action === 'start') {
    if (!state.running) {
      if (state.remainingSeconds <= 0) state.remainingSeconds = state.durationSeconds;
      state.running = true;
      state.deadline = now + state.remainingSeconds * 1000;
    }
  } else if (action === 'pause') {
    if (state.running) state.remainingSeconds = Math.max(0, Math.ceil((state.deadline - now) / 1000));
    state.running = false;
    state.deadline = 0;
  } else if (action === 'reset') {
    state.running = false;
    state.deadline = 0;
    state.remainingSeconds = state.durationSeconds;
  } else if (action === 'switch') {
    state.mode = state.mode === 'focus' ? 'break' : 'focus';
    state.durationSeconds = state.mode === 'focus' ? 25 * 60 : 5 * 60;
    state.remainingSeconds = state.durationSeconds;
    state.running = false;
    state.deadline = 0;
  } else {
    throw new Error('Acción del temporizador no reconocida.');
  }
  await savePomodoroState(state);
  schedulePomodoroAlarm(state);
  return state;
}

async function ensurePomodoroOffscreen() {
  const offscreenUrl = chrome.runtime.getURL('offscreen.html');
  const contexts = chrome.runtime.getContexts
    ? await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'], documentUrls: [offscreenUrl] })
    : await clients.matchAll().then((all) => all.filter((client) => client.url === offscreenUrl));
  if (contexts.length) return;
  if (!pomodoroOffscreenCreating) {
    pomodoroOffscreenCreating = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['AUDIO_PLAYBACK'],
      justification: 'Reproducir el sonido del Pomodoro aunque no haya abierta una pestaña nueva de la extensión.'
    }).finally(() => { pomodoroOffscreenCreating = null; });
  }
  await pomodoroOffscreenCreating;
}

async function playPomodoroAlarm() {
  try {
    await ensurePomodoroOffscreen();
    await chrome.runtime.sendMessage({ target: 'pomodoro-offscreen', type: 'POMODORO_PLAY_SOUND' });
  } catch (error) {
    console.warn('No se pudo reproducir el sonido del Pomodoro:', error);
  }
}

async function completePomodoro() {
  if (pomodoroCompletionInProgress) return;
  pomodoroCompletionInProgress = true;
  try {
    const state = await getPomodoroState();
    if (!state.running) return;
    if (state.deadline > Date.now() + 500) {
      schedulePomodoroAlarm(state);
      return;
    }
    state.mode = state.mode === 'focus' ? 'break' : 'focus';
    state.durationSeconds = state.mode === 'focus' ? 25 * 60 : 5 * 60;
    state.remainingSeconds = state.durationSeconds;
    state.running = false;
    state.deadline = 0;
    await savePomodoroState(state);
    chrome.alarms.clear(POMODORO_ALARM_NAME);
    await playPomodoroAlarm();
  } finally {
    pomodoroCompletionInProgress = false;
  }
}

async function restorePomodoroAlarm() {
  const state = await getPomodoroState();
  if (!state.running || !state.deadline) return;
  if (state.deadline <= Date.now()) await completePomodoro();
  else schedulePomodoroAlarm(state);
}

async function purgeExpiredNotebookNotes() {
  const { notebookWorkspace, taskNoteLinksV1 } = await chrome.storage.local.get(['notebookWorkspace', 'taskNoteLinksV1']);
  if (!notebookWorkspace || !Array.isArray(notebookWorkspace.notes)) return;
  const now = Date.now();
  const retained = notebookWorkspace.notes.filter((note) => {
    if (!note?.deletedAt) return true;
    const deletedAt = Number(note.deletedAt);
    return !Number.isFinite(deletedAt) || now - deletedAt < NOTE_TRASH_RETENTION_MS;
  });
  if (retained.length === notebookWorkspace.notes.length) return;
  const retainedIds = new Set(retained.map((note) => note.id));
  const nextLinks = Object.fromEntries(Object.entries(taskNoteLinksV1 || {}).filter(([, noteId]) => retainedIds.has(noteId)));
  await chrome.storage.local.set({
    notebookWorkspace: { ...notebookWorkspace, notes: retained },
    taskNoteLinksV1: nextLinks
  });
}

function scheduleNotebookTrashPurge() {
  chrome.alarms.get(NOTE_TRASH_PURGE_ALARM_NAME, (alarm) => {
    if (!alarm) chrome.alarms.create(NOTE_TRASH_PURGE_ALARM_NAME, { periodInMinutes: 60 });
  });
  purgeExpiredNotebookNotes().catch((error) => console.warn('No se pudo limpiar la papelera de notas:', error));
}

function workspacePageUrl() { return chrome.runtime.getURL('workspace.html'); }
function isFocusBlockedUrl(rawUrl) {
  try { return /(^|\.)(x\.com|twitter\.com|netflix\.com|instagram\.com|youtube\.com|youtu\.be)$/i.test(new URL(rawUrl).hostname); }
  catch (_error) { return false; }
}
function isGoogleSearchPage(rawUrl) {
  try {
    const url = new URL(rawUrl);
    const searchHost = /^(www\.|encrypted\.)?google\.[a-z.]+$/i.test(url.hostname);
    return searchHost && (/^\/(search|url)(\/|$)/i.test(url.pathname) || url.searchParams.has('q') || url.searchParams.has('oq'));
  } catch (_error) { return false; }
}
function capturableWorkspaceTab(tab, focusTabId) {
  const rawUrl = tab?.url || tab?.pendingUrl || '';
  if (!rawUrl || tab.id === focusTabId || isFocusBlockedUrl(rawUrl)) return false;
  try {
    const url = new URL(rawUrl);
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    if (url.origin === new URL(chrome.runtime.getURL('/')).origin && url.pathname.endsWith('/hello.html')) return false;
    if (url.href.startsWith(workspacePageUrl())) return false;
    return true;
  } catch (_error) { return false; }
}

function workspaceTabRecord(tab) {
  return { tabId: tab.id, title: tab.title || tab.url || 'Página abierta', url: tab.url || tab.pendingUrl, pinned: Boolean(tab.pinned), updatedAt: Date.now() };
}

function rememberWorkspaceVisit(project, tab, countRepeat = true) {
  const rawUrl = tab?.url || tab?.pendingUrl || '';
  if (!rawUrl || isGoogleSearchPage(rawUrl)) return;
  let visitUrl;
  try {
    visitUrl = new URL(rawUrl);
    if (!['http:', 'https:'].includes(visitUrl.protocol)) return;
    visitUrl.search = '';
    visitUrl.hash = '';
  } catch (_error) { return; }
  const normalizedUrl = visitUrl.href.replace(/\/$/, '');
  project.visitedSiteDismissals = Array.isArray(project.visitedSiteDismissals) ? project.visitedSiteDismissals : [];
  const wasDismissed = project.visitedSiteDismissals.includes(normalizedUrl);
  if (wasDismissed && !countRepeat) return;
  if (wasDismissed) project.visitedSiteDismissals = project.visitedSiteDismissals.filter((key) => key !== normalizedUrl);
  project.visitedSites = Array.isArray(project.visitedSites) ? project.visitedSites : [];
  const now = Date.now();
  const existing = project.visitedSites.find((item) => item.key === normalizedUrl);
  if (existing) {
    existing.title = tab.title || existing.title || visitUrl.hostname;
    existing.url = visitUrl.href;
    existing.host = visitUrl.hostname;
    existing.visitedAt = now;
    if (countRepeat && now - (existing.lastCountedAt || 0) > 4000) existing.count = (existing.count || 1) + 1;
    if (countRepeat) existing.lastCountedAt = now;
  } else {
    project.visitedSites.unshift({ key: normalizedUrl, title: tab.title || visitUrl.hostname, url: visitUrl.href, host: visitUrl.hostname, visitedAt: now, lastCountedAt: now, count: 1 });
  }
}

let workspaceProjectWriteQueue = Promise.resolve();
function changeWorkspaceProject(projectId, change) {
  const operation = workspaceProjectWriteQueue.then(async () => {
    const saved = await chrome.storage.local.get(WORKSPACE_PROJECTS_KEY);
    const projects = Array.isArray(saved[WORKSPACE_PROJECTS_KEY]) ? saved[WORKSPACE_PROJECTS_KEY] : [];
    const index = projects.findIndex((project) => project.id === projectId);
    if (index < 0) return null;
    change(projects[index]);
    await chrome.storage.local.set({ [WORKSPACE_PROJECTS_KEY]: projects });
    return projects[index];
  });
  workspaceProjectWriteQueue = operation.catch(() => {});
  return operation;
}

async function startWorkspaceFocus(projectId, tabId) {
  const project = (await chrome.storage.local.get(WORKSPACE_PROJECTS_KEY))[WORKSPACE_PROJECTS_KEY]?.find((item) => item.id === projectId);
  if (!project) throw new Error('No se encontró el trabajo que quieres abrir.');
  const tabs = await chrome.tabs.query({});
  let focusTab = Number.isInteger(tabId) ? tabs.find((tab) => tab.id === tabId) : null;
  if (!focusTab || !String(focusTab.url || '').startsWith(workspacePageUrl())) {
    focusTab = tabs.find((tab) => String(tab.url || '').startsWith(workspacePageUrl()) && new URL(tab.url).searchParams.get('id') === projectId);
  }
  if (!focusTab) throw new Error('No se encontró la pestaña del trabajo para activar el modo de concentración.');
  tabId = focusTab.id;
  const blockedTabs = tabs.filter((tab) => tab.id !== tabId && isFocusBlockedUrl(tab.url || tab.pendingUrl || ''));
  const openTabs = tabs.filter((tab) => capturableWorkspaceTab(tab, tabId)).map(workspaceTabRecord);
  await changeWorkspaceProject(projectId, (item) => {
    item.openTabs = openTabs;
    item.visitedSites = Array.isArray(item.visitedSites) ? item.visitedSites : [];
    openTabs.forEach((tab) => rememberWorkspaceVisit(item, tab, false));
  });
  await chrome.storage.local.set({ [ACTIVE_FOCUS_KEY]: { projectId, tabId, startedAt: Date.now() } });
  try { await setWorkspaceFocusRules(true); }
  catch (error) { await chrome.storage.local.remove(ACTIVE_FOCUS_KEY); throw error; }
  const blockedPage = chrome.runtime.getURL('focus-blocked.html');
  await Promise.all(blockedTabs.map((tab) => chrome.tabs.update(tab.id, { url: blockedPage }).catch(() => null)));
  return { ok: true };
}

async function setWorkspaceFocusRules(enabled) {
  if (!chrome.declarativeNetRequest) return;
  const existing = await chrome.declarativeNetRequest.getDynamicRules();
  const removeRuleIds = existing.filter((rule) => rule.id === WORKSPACE_FOCUS_RULE_ID).map((rule) => rule.id);
  const addRules = enabled ? [{
    id: WORKSPACE_FOCUS_RULE_ID,
    priority: 1,
    action: { type: 'redirect', redirect: { extensionPath: '/focus-blocked.html' } },
    condition: {
      requestDomains: ['x.com', 'twitter.com', 'netflix.com', 'instagram.com', 'youtube.com', 'youtu.be'],
      resourceTypes: ['main_frame']
    }
  }] : [];
  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules });
}

async function endWorkspaceFocus(projectId) {
  const saved = await chrome.storage.local.get(ACTIVE_FOCUS_KEY);
  if (!projectId || saved[ACTIVE_FOCUS_KEY]?.projectId === projectId) {
    await chrome.storage.local.remove(ACTIVE_FOCUS_KEY);
    await setWorkspaceFocusRules(false);
  }
  return { ok: true };
}

async function requestWorkspaceExitPrompt() {
  const saved = await chrome.storage.local.get(ACTIVE_FOCUS_KEY);
  const focus = saved[ACTIVE_FOCUS_KEY];
  if (!focus?.projectId) return { error: 'No hay un workspace activo.' };
  await chrome.storage.local.set({ [WORKSPACE_EXIT_REQUEST_KEY]: { projectId: focus.projectId, requestedAt: Date.now() } });
  return { ok: true };
}

async function trackWorkspaceTab(tabId, changedUrl = '', recordVisit = true) {
  const saved = await chrome.storage.local.get(ACTIVE_FOCUS_KEY);
  const focus = saved[ACTIVE_FOCUS_KEY];
  if (!focus) return;
  let tab;
  try { tab = await chrome.tabs.get(tabId); } catch (_error) { return; }
  const url = changedUrl || tab.url || tab.pendingUrl || '';
  if (isFocusBlockedUrl(url)) {
    await changeWorkspaceProject(focus.projectId, (project) => { project.openTabs = (project.openTabs || []).filter((item) => item.tabId !== tabId); });
    if (!url.startsWith(chrome.runtime.getURL('focus-blocked.html'))) {
      try { await chrome.tabs.update(tabId, { url: chrome.runtime.getURL('focus-blocked.html') }); } catch (_error) {}
    }
    return;
  }
  if (!capturableWorkspaceTab({ ...tab, url }, focus.tabId)) {
    await changeWorkspaceProject(focus.projectId, (project) => { project.openTabs = (project.openTabs || []).filter((item) => item.tabId !== tabId); });
    return;
  }
  const record = workspaceTabRecord({ ...tab, url });
  await changeWorkspaceProject(focus.projectId, (project) => {
    project.openTabs = Array.isArray(project.openTabs) ? project.openTabs : [];
    const prior = project.openTabs.findIndex((item) => item.tabId === tabId);
    if (prior < 0) project.openTabs.push(record); else project.openTabs[prior] = record;
    // Keep the durable history in step with URL, completion, title, and tab-focus events.
    rememberWorkspaceVisit(project, record, recordVisit);
  });
}

async function removeWorkspaceTab(tabId) {
  const saved = await chrome.storage.local.get(ACTIVE_FOCUS_KEY);
  const focus = saved[ACTIVE_FOCUS_KEY];
  if (!focus) return;
  if (focus.tabId === tabId) { await endWorkspaceFocus(focus.projectId); return; }
  await changeWorkspaceProject(focus.projectId, (project) => {
    const openTabs = Array.isArray(project.openTabs) ? project.openTabs : [];
    const closed = openTabs.find((tab) => tab.tabId === tabId);
    if (closed?.url) rememberWorkspaceVisit(project, closed, false);
    project.openTabs = openTabs.filter((tab) => tab.tabId !== tabId);
  });
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.url) {
    chrome.storage.local.get(ACTIVE_FOCUS_KEY).then((saved) => {
      const focus = saved[ACTIVE_FOCUS_KEY];
      const focusPage = changeInfo.url.startsWith(workspacePageUrl()) || changeInfo.url.startsWith(chrome.runtime.getURL('focus-blocked.html'));
      if (focus?.tabId === tabId && !focusPage && !isFocusBlockedUrl(changeInfo.url)) endWorkspaceFocus(focus.projectId).catch(() => {});
    }).catch(() => {});
  }
  if (changeInfo.url || changeInfo.status === 'complete' || changeInfo.title) trackWorkspaceTab(tabId, changeInfo.url || '', Boolean(changeInfo.url || changeInfo.status === 'complete')).catch(() => {});
});
chrome.tabs.onCreated.addListener((tab) => {
  if (tab?.id != null && (tab.url || tab.pendingUrl)) trackWorkspaceTab(tab.id, tab.url || tab.pendingUrl, false).catch(() => {});
});
chrome.tabs.onActivated.addListener(({ tabId }) => trackWorkspaceTab(tabId, '', true).catch(() => {}));
chrome.tabs.onRemoved.addListener((tabId) => removeWorkspaceTab(tabId).catch(() => {}));

async function restoreWorkspaceFocus() {
  const saved = await chrome.storage.local.get(ACTIVE_FOCUS_KEY);
  const focus = saved[ACTIVE_FOCUS_KEY];
  if (!focus) { await setWorkspaceFocusRules(false); return; }
  try { await chrome.tabs.get(focus.tabId); await setWorkspaceFocusRules(true); }
  catch (_error) { await endWorkspaceFocus(focus.projectId); }
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === POMODORO_ALARM_NAME) completePomodoro();
  if (alarm.name === NOTE_TRASH_PURGE_ALARM_NAME) purgeExpiredNotebookNotes();
});
chrome.runtime.onStartup.addListener(restorePomodoroAlarm);
chrome.runtime.onStartup.addListener(() => restoreWorkspaceFocus().catch(() => {}));
chrome.runtime.onInstalled.addListener(() => restoreWorkspaceFocus().catch(() => {}));
chrome.runtime.onInstalled.addListener(restorePomodoroAlarm);
chrome.runtime.onStartup.addListener(scheduleNotebookTrashPurge);
chrome.runtime.onInstalled.addListener(scheduleNotebookTrashPurge);
chrome.runtime.onStartup.addListener(() => {
  removeLegacyFrameRules().catch((error) => console.warn('No se pudieron limpiar reglas antiguas del panel:', error));
});
chrome.runtime.onInstalled.addListener(() => {
  removeLegacyFrameRules().catch((error) => console.warn('No se pudieron limpiar reglas antiguas del panel:', error));
});
restorePomodoroAlarm();
scheduleNotebookTrashPurge();

function toggleWidgetsOverlayInPage() {
  const hostId = 'newtab-widgets-overlay-host';
  const existing = document.getElementById(hostId);
  if (existing) {
    const closing = existing.dataset.overlayState === 'closing';
    existing.dataset.overlayState = closing ? 'open' : 'closing';
    if (!closing) {
      setTimeout(() => {
        if (existing.isConnected && existing.dataset.overlayState === 'closing') {
          window.removeEventListener('message', existing.__newtabOverlayMessageHandler);
          existing.remove();
        }
      }, 440);
    }
    return;
  }

  const host = document.createElement('div');
  host.id = hostId;
  host.dataset.overlayState = 'opening';
  host.setAttribute('role', 'complementary');
  host.setAttribute('aria-label', 'Widgets');
  host.style.cssText = 'all:initial!important;display:block!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:100vw!important;z-index:2147483647!important;overflow:visible!important;pointer-events:none!important;background:transparent!important;';

  const shadow = host.attachShadow({ mode: 'closed' });
  const styles = document.createElement('style');
  styles.textContent = `
    iframe { position: fixed; top: 0; right: 0; display: block; width: min(500px, 100vw); height: 100vh; border: 0; background: transparent; transform: translateX(100%); transition: transform .4s cubic-bezier(.25,.8,.25,1); pointer-events: auto; }
    :host([data-overlay-state="open"]) iframe { transform: translateX(0); }
    :host([data-overlay-state="closing"]) iframe { transform: translateX(100%); }
    @media (prefers-reduced-motion: reduce) { iframe { transition-duration: .01ms; } }
  `;
  const frame = document.createElement('iframe');
  frame.title = 'Widgets';
  frame.setAttribute('allow', 'microphone; clipboard-read; clipboard-write');
  frame.src = chrome.runtime.getURL('hello.html?extensionOverlay=1');
  shadow.append(styles, frame);

  const closeOverlay = () => {
    if (!host.isConnected || host.dataset.overlayState === 'closing') return;
    host.dataset.overlayState = 'closing';
    setTimeout(() => {
      if (host.isConnected && host.dataset.overlayState === 'closing') {
        window.removeEventListener('message', onFrameMessage);
        host.remove();
      }
    }, 440);
  };
  const onFrameMessage = (event) => {
    if (event.source === frame.contentWindow && event.data?.type === 'NEWTAB_WIDGETS_CLOSE_OVERLAY') closeOverlay();
  };
  host.__newtabOverlayMessageHandler = onFrameMessage;
  window.addEventListener('message', onFrameMessage);
  document.documentElement.appendChild(host);
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      if (host.isConnected && host.dataset.overlayState === 'opening') host.dataset.overlayState = 'open';
    });
  });
}

chrome.action.onClicked.addListener(async (tab) => {
  if (typeof tab.id !== 'number') return;
  const homeUrl = chrome.runtime.getURL('hello.html');
  // Notify the New Tab page first. Chrome can report an overridden New Tab
  // as chrome://newtab/ even though hello.html is the visible page.
  try { await chrome.runtime.sendMessage({ type: 'NEWTAB_WIDGETS_TOGGLE_MENU', tabId: tab.id }); }
  catch (error) { console.warn('No se pudo abrir el menú de widgets:', error); }
  if (tab.url?.startsWith(homeUrl) || tab.url?.startsWith('chrome://newtab')) {
    return;
  }
  if (tab.url?.startsWith('chrome://') || tab.url?.startsWith('chrome-extension://') || tab.url?.startsWith('devtools://')) return;
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: toggleWidgetsOverlayInPage });
  } catch (error) {
    console.warn('No se pudo mostrar el panel de widgets en esta página:', error);
  }
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const jobs = {
    SPOTIFY_CONNECT: () => connectSpotify(),
    SPOTIFY_GET_PLAYBACK: () => getPlayback(),
    SPOTIFY_GET_LYRICS: () => getSpotifyLyrics(message.track),
    SPOTIFY_LIST_DEVICES: () => listSpotifyDevices(),
    SPOTIFY_TRANSFER_PLAYBACK: () => transferSpotifyPlayback(message.deviceId),
    SPOTIFY_CONTROL: () => controlPlayback(message.command, message.options),
    SPOTIFY_SEARCH: () => searchTracks(message.query),
    SPOTIFY_LIST_PLAYLISTS: () => listPlaylists(),
    SPOTIFY_PLAYLIST_HISTORY: () => playlistHistory(),
    SPOTIFY_PLAY_PLAYLIST: () => playPlaylist(message.playlistUri),
    SPOTIFY_PLAY_TRACK: () => playTrack(message.trackUri),
    SPOTIFY_ADD_TO_PLAYLIST: () => addTrackToPlaylist(message.playlistId, message.trackUri),
    SPOTIFY_LIST_PLAYLIST_TRACK_URIS: () => listPlaylistTrackMembership(message.playlistId, message.trackUri),
    SPOTIFY_ADD_TO_QUEUE: () => addTrackToQueue(message.trackUri),
    GOOGLE_CALENDAR_EVENTS: () => googleCalendarEvents(message.accessToken, message.force === true),
    CANVAS_UPCOMING_TASKS: () => canvasUpcomingTasks(message.token, message.force === true),
    CITATION_FETCH_METADATA: () => fetchCitationMetadata(message.url, message.force === true),
    WEATHER_LOOKUP: () => lookupWeather(message.city, message.force === true),
    POMODORO_ACTION: () => pomodoroAction(message.action),
    PROJECT_FOCUS_START: () => startWorkspaceFocus(message.projectId, message.tabId),
    PROJECT_FOCUS_END: () => endWorkspaceFocus(message.projectId),
    PROJECT_FOCUS_EXIT_PROMPT: requestWorkspaceExitPrompt
  };
  const job = jobs[message?.type];
  if (!job) return false;
  job().then(sendResponse).catch((error) => sendResponse({ error: error.message }));
  return true;
});

