'use strict';

const SESSION_KEY = 'yamliTabStates';
const WORD_CACHE_MAX = 1500;
const wordCache = new Map();

const ON_ICONS = {
  16: 'icons/on-16.png',
  32: 'icons/on-32.png',
  48: 'icons/on-48.png',
  128: 'icons/on-128.png'
};

const OFF_ICONS = {
  16: 'icons/off-16.png',
  32: 'icons/off-32.png',
  48: 'icons/off-48.png',
  128: 'icons/off-128.png'
};

async function readStates() {
  try {
    const data = await chrome.storage.session.get(SESSION_KEY);
    return data && typeof data[SESSION_KEY] === 'object' && data[SESSION_KEY] !== null
      ? data[SESSION_KEY]
      : {};
  } catch (err) {
    return {};
  }
}

async function getTabEnabled(tabId) {
  if (typeof tabId !== 'number' || tabId < 0) return false;
  const states = await readStates();
  return Boolean(states[String(tabId)]);
}

async function setTabEnabled(tabId, enabled) {
  if (typeof tabId !== 'number' || tabId < 0) return false;
  const states = await readStates();
  if (enabled) {
    states[String(tabId)] = true;
  } else {
    delete states[String(tabId)];
  }
  try {
    await chrome.storage.session.set({ [SESSION_KEY]: states });
  } catch (err) {}
  return Boolean(enabled);
}

async function syncTabActionUI(tabId, enabled) {
  if (typeof tabId !== 'number' || tabId < 0) return;
  try {
    await chrome.action.setIcon({
      tabId,
      path: enabled ? ON_ICONS : OFF_ICONS
    });
    await chrome.action.setBadgeText({
      tabId,
      text: enabled ? 'ON' : ''
    });
    if (enabled) {
      await chrome.action.setBadgeBackgroundColor({ tabId, color: '#006d49' });
      if (typeof chrome.action.setBadgeTextColor === 'function') {
        try {
          await chrome.action.setBadgeTextColor({ tabId, color: '#ffffff' });
        } catch (e) {}
      }
    }
    await chrome.action.setTitle({
      tabId,
      title: enabled
        ? 'YamliMobile: ON (this tab) — Click to turn OFF'
        : 'YamliMobile: OFF — Click to turn ON for this tab'
    });
  } catch (err) {
    // Tab may have closed mid-update
  }
}

async function broadcastTabState(tabId, enabled, notify) {
  try {
    await chrome.tabs.sendMessage(tabId, {
      type: 'YAMLI_TAB_STATE',
      enabled: Boolean(enabled),
      notify: Boolean(notify)
    });
  } catch (err) {
    // Restricted pages (chrome://, Web Store) have no content scripts
  }
}

// One-click per-tab ON/OFF toggle button
chrome.action.onClicked.addListener(async (tab) => {
  if (!tab || typeof tab.id !== 'number') return;
  const current = await getTabEnabled(tab.id);
  const next = !current;
  await setTabEnabled(tab.id, next);
  await syncTabActionUI(tab.id, next);
  await broadcastTabState(tab.id, next, true);
});

// Keep badge/icon synced across page navigations within the same tab
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo) => {
  if (changeInfo.status !== 'loading' && changeInfo.status !== 'complete') return;
  const enabled = await getTabEnabled(tabId);
  await syncTabActionUI(tabId, enabled);
  if (changeInfo.status === 'complete' && enabled) {
    await broadcastTabState(tabId, true, false);
  }
});

// Clean up per-tab state when a tab closes
chrome.tabs.onRemoved.addListener(async (tabId) => {
  await setTabEnabled(tabId, false);
});

async function fetchYamliCandidates(word) {
  const clean = String(word || '').trim();
  if (!clean || clean.length > 64 || !/^[A-Za-z0-9']+$/.test(clean) || !/[A-Za-z]/.test(clean)) {
    return { ok: false, candidates: [], source: 'invalid' };
  }

  const cacheKey = clean.toLowerCase();
  if (wordCache.has(cacheKey)) {
    return { ok: true, candidates: wordCache.get(cacheKey), source: 'cache' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 1400);

  try {
    const url =
      'https://api.yamli.com/transliterate.ashx?word=' +
      encodeURIComponent(clean) +
      '&tool=api&account_id=000006&prot=https%3A&hostname=yamlimobile.com&path=%2F&build=5515';

    const res = await fetch(url, {
      method: 'GET',
      signal: controller.signal
    });
    clearTimeout(timer);

    if (!res.ok) {
      return { ok: false, candidates: [], source: 'http-' + res.status };
    }

    const data = await res.json();
    const raw = data && typeof data.r === 'string' ? data.r : '';
    const seen = new Set();
    const candidates = [];

    if (raw) {
      const parts = raw.split('|');
      for (let i = 0; i < parts.length; i++) {
        const segment = parts[i];
        const slashIdx = segment.indexOf('/');
        const text = (slashIdx === -1 ? segment : segment.slice(0, slashIdx)).trim();
        if (text && !seen.has(text)) {
          seen.add(text);
          candidates.push(text);
          if (candidates.length >= 6) break;
        }
      }
    }

    if (candidates.length > 0) {
      if (wordCache.size >= WORD_CACHE_MAX) {
        const firstKey = wordCache.keys().next().value;
        if (firstKey !== undefined) wordCache.delete(firstKey);
      }
      wordCache.set(cacheKey, candidates);
    }

    return { ok: candidates.length > 0, candidates, source: 'yamli' };
  } catch (err) {
    clearTimeout(timer);
    return { ok: false, candidates: [], source: 'offline' };
  }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return false;

  if (msg.type === 'YAMLI_GET_MY_TAB_STATE') {
    const tabId = sender && sender.tab ? sender.tab.id : -1;
    getTabEnabled(tabId).then((enabled) => {
      syncTabActionUI(tabId, enabled);
      sendResponse({ enabled: Boolean(enabled) });
    });
    return true;
  }

  if (msg.type === 'YAMLI_TRANSLITERATE_WORD') {
    fetchYamliCandidates(msg.word).then((result) => {
      sendResponse(result);
    });
    return true;
  }

  return false;
});
