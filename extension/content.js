(function() {
  'use strict';

  if (window.__yamliMobileContentLoaded) return;
  window.__yamliMobileContentLoaded = true;

  var isEnabled = false;
  var listenersAttached = false;
  var activeTarget = null;
  var activeTokenState = null;
  var candidates = [];
  var selectedIndex = 0;
  var userNavigated = false;
  var suppressedKey = null;
  var lookupTimer = null;
  var requestSeq = 0;

  var hostEl = null;
  var shadowRoot = null;
  var menuEl = null;
  var toastEl = null;
  var toastTimer = null;

  var NON_TEXT_INPUT_TYPES = {
    button: true,
    checkbox: true,
    color: true,
    date: true,
    'datetime-local': true,
    email: true,
    file: true,
    hidden: true,
    image: true,
    month: true,
    number: true,
    password: true,
    radio: true,
    range: true,
    reset: true,
    submit: true,
    tel: true,
    time: true,
    url: true,
    week: true
  };

  function getEditableTarget(node) {
    if (!node) return null;
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return null;
    if (hostEl && (el === hostEl || hostEl.contains(el))) return null;

    if (el.tagName === 'TEXTAREA') {
      return el.disabled || el.readOnly ? null : el;
    }

    if (el.tagName === 'INPUT') {
      if (el.disabled || el.readOnly) return null;
      var t = (el.type || 'text').toLowerCase();
      if (NON_TEXT_INPUT_TYPES[t]) return null;
      return el;
    }

    if (el.isContentEditable) {
      var cur = el;
      while (cur.parentElement && cur.parentElement.isContentEditable) {
        cur = cur.parentElement;
      }
      return cur;
    }

    return null;
  }

  function ensureShadowUI() {
    if (hostEl && shadowRoot) return;
    hostEl = document.createElement('div');
    hostEl.id = 'yamlimobile-ext-host';
    hostEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;';
    shadowRoot = hostEl.attachShadow({ mode: 'open' });

    var style = document.createElement('style');
    style.textContent = [
      ':host { all: initial; }',
      '.ym-menu {',
      '  position: fixed;',
      '  display: none;',
      '  pointer-events: auto;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, Arial, sans-serif;',
      '  background: #ffffff;',
      '  color: #1f3256;',
      '  border: 1px solid #cbd5e1;',
      '  border-radius: 12px;',
      '  box-shadow: 0 10px 28px rgba(15, 23, 42, 0.18);',
      '  padding: 6px;',
      '  max-width: min(360px, calc(100vw - 16px));',
      '  z-index: 2147483647;',
      '  direction: rtl;',
      '}',
      '@media (prefers-color-scheme: dark) {',
      '  .ym-menu {',
      '    background: #131924;',
      '    color: #f1f5f9;',
      '    border-color: #2e3d56;',
      '    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);',
      '  }',
      '}',
      '.ym-list {',
      '  display: flex;',
      '  flex-wrap: wrap;',
      '  align-items: center;',
      '  gap: 4px;',
      '}',
      '.ym-chip {',
      '  appearance: none;',
      '  border: 1px solid transparent;',
      '  background: #f1f5f9;',
      '  color: #1f3256;',
      '  font-size: 15px;',
      '  font-weight: 600;',
      '  line-height: 1.35;',
      '  padding: 4px 10px;',
      '  border-radius: 8px;',
      '  cursor: pointer;',
      '  font-family: "Amiri", "Tahoma", Arial, sans-serif;',
      '  transition: background 120ms ease, color 120ms ease;',
      '}',
      '.ym-chip:hover {',
      '  background: #e2e8f0;',
      '}',
      '.ym-chip.is-active {',
      '  background: #315da9;',
      '  color: #ffffff;',
      '}',
      '.ym-chip.is-latin {',
      '  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;',
      '  font-size: 12px;',
      '  direction: ltr;',
      '  opacity: 0.85;',
      '}',
      '@media (prefers-color-scheme: dark) {',
      '  .ym-chip { background: #1e2738; color: #e2e8f0; }',
      '  .ym-chip:hover { background: #29354c; }',
      '  .ym-chip.is-active { background: #3b82f6; color: #ffffff; }',
      '}',
      '.ym-foot {',
      '  display: flex;',
      '  align-items: center;',
      '  justify-content: space-between;',
      '  gap: 10px;',
      '  margin-top: 5px;',
      '  padding: 4px 4px 1px;',
      '  border-top: 1px solid rgba(148, 163, 184, 0.22);',
      '  font-size: 10px;',
      '  color: #64748b;',
      '  direction: ltr;',
      '}',
      '.ym-brand { font-weight: 700; color: #006d49; }',
      '@media (prefers-color-scheme: dark) {',
      '  .ym-foot { color: #94a3b8; }',
      '  .ym-brand { color: #34d399; }',
      '}',
      '.ym-toast {',
      '  position: fixed;',
      '  top: 14px;',
      '  right: 14px;',
      '  display: none;',
      '  align-items: center;',
      '  gap: 8px;',
      '  padding: 8px 13px;',
      '  border-radius: 10px;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif;',
      '  font-size: 12px;',
      '  font-weight: 700;',
      '  color: #ffffff;',
      '  background: #0f172a;',
      '  border: 1px solid rgba(255,255,255,0.16);',
      '  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.28);',
      '  z-index: 2147483647;',
      '  direction: ltr;',
      '}',
      '.ym-dot {',
      '  width: 8px;',
      '  height: 8px;',
      '  border-radius: 999px;',
      '  background: #10b981;',
      '}',
      '.ym-dot.is-off { background: #94a3b8; }'
    ].join('\n');

    menuEl = document.createElement('div');
    menuEl.className = 'ym-menu';
    menuEl.setAttribute('role', 'listbox');

    toastEl = document.createElement('div');
    toastEl.className = 'ym-toast';

    shadowRoot.appendChild(style);
    shadowRoot.appendChild(menuEl);
    shadowRoot.appendChild(toastEl);

    (document.documentElement || document.body).appendChild(hostEl);
  }

  function showStatusToast(enabled) {
    if (window.top !== window) return;
    ensureShadowUI();
    toastEl.textContent = '';

    var dot = document.createElement('span');
    dot.className = enabled ? 'ym-dot' : 'ym-dot is-off';

    var text = document.createElement('span');
    text.textContent = enabled
      ? 'YamliMobile ON (this tab) — Space to convert'
      : 'YamliMobile OFF (this tab)';

    toastEl.appendChild(dot);
    toastEl.appendChild(text);
    toastEl.style.display = 'flex';

    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() {
      if (toastEl) toastEl.style.display = 'none';
    }, 1800);
  }

  function hideMenu() {
    candidates = [];
    selectedIndex = 0;
    userNavigated = false;
    activeTokenState = null;
    if (menuEl) {
      menuEl.style.display = 'none';
      menuEl.textContent = '';
    }
  }

  function extractTokenFromTarget(el) {
    if (!el) return null;

    if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') {
      var pos = typeof el.selectionStart === 'number' ? el.selectionStart : el.value.length;
      if (typeof el.selectionEnd === 'number' && el.selectionEnd !== pos) return null;
      var before = el.value.slice(0, pos);
      var m = before.match(/([A-Za-z0-9']+)$/);
      if (!m) return null;
      var token = m[1];
      if (!/[A-Za-z]/.test(token) || token.length > 40) return null;
      var start = pos - token.length;
      if (start > 0 && /[@./:\\-]/.test(before.charAt(start - 1))) return null;
      return {
        kind: 'input',
        el: el,
        token: token,
        start: start,
        end: pos
      };
    }

    if (el.isContentEditable) {
      var sel = window.getSelection();
      if (!sel || !sel.isCollapsed || !sel.focusNode) return null;
      var node = sel.focusNode;
      if (node.nodeType !== 3) return null;
      if (!el.contains(node)) return null;
      var offset = sel.focusOffset;
      var textBefore = node.nodeValue.slice(0, offset);
      var cm = textBefore.match(/([A-Za-z0-9']+)$/);
      if (!cm) return null;
      var cToken = cm[1];
      if (!/[A-Za-z]/.test(cToken) || cToken.length > 40) return null;
      var cStart = offset - cToken.length;
      if (cStart > 0 && /[@./:\\-]/.test(textBefore.charAt(cStart - 1))) return null;
      return {
        kind: 'ce',
        el: el,
        node: node,
        token: cToken,
        start: cStart,
        end: offset
      };
    }

    return null;
  }

  function getAnchorRect(tokenState) {
    if (!tokenState) return null;
    if (tokenState.kind === 'ce') {
      try {
        var r = document.createRange();
        r.setStart(tokenState.node, tokenState.start);
        r.setEnd(tokenState.node, tokenState.end);
        var rect = r.getBoundingClientRect();
        if (rect && (rect.width > 0 || rect.height > 0)) return rect;
      } catch (e) {}
    }
    return tokenState.el.getBoundingClientRect();
  }

  function positionMenu(tokenState) {
    if (!menuEl || !tokenState) return;
    var rect = getAnchorRect(tokenState);
    if (!rect) return;

    menuEl.style.display = 'block';
    menuEl.style.visibility = 'hidden';

    var mw = menuEl.offsetWidth || 220;
    var mh = menuEl.offsetHeight || 68;
    var vw = window.innerWidth || document.documentElement.clientWidth || 800;
    var vh = window.innerHeight || document.documentElement.clientHeight || 600;

    var top = rect.bottom + 6;
    if (top + mh > vh - 8 && rect.top - mh - 6 > 8) {
      top = rect.top - mh - 6;
    }
    top = Math.max(8, Math.min(top, vh - mh - 8));

    var left = rect.left;
    if (left + mw > vw - 8) {
      left = vw - mw - 8;
    }
    left = Math.max(8, left);

    menuEl.style.top = Math.round(top) + 'px';
    menuEl.style.left = Math.round(left) + 'px';
    menuEl.style.visibility = 'visible';
  }

  function renderMenu() {
    if (!activeTokenState || !candidates.length) {
      hideMenu();
      return;
    }
    ensureShadowUI();
    menuEl.textContent = '';

    var list = document.createElement('div');
    list.className = 'ym-list';

    candidates.forEach(function(item, idx) {
      var btn = document.createElement('button');
      btn.type = 'button';
      var isOriginalLatin = idx === candidates.length - 1 && item === activeTokenState.token;
      btn.className =
        'ym-chip' +
        (idx === selectedIndex ? ' is-active' : '') +
        (isOriginalLatin ? ' is-latin' : '');
      btn.textContent = item;
      btn.addEventListener('mousedown', function(ev) {
        ev.preventDefault();
        ev.stopPropagation();
        selectedIndex = idx;
        commitSelection(false);
      });
      list.appendChild(btn);
    });

    var foot = document.createElement('div');
    foot.className = 'ym-foot';
    var brand = document.createElement('span');
    brand.className = 'ym-brand';
    brand.textContent = 'YamliMobile ON';
    var hint = document.createElement('span');
    hint.textContent = 'Space: select · Esc: Latin';
    foot.appendChild(brand);
    foot.appendChild(hint);

    menuEl.appendChild(list);
    menuEl.appendChild(foot);
    positionMenu(activeTokenState);
  }

  function setNativeInputValue(el, newVal) {
    var proto = el.tagName === 'TEXTAREA'
      ? window.HTMLTextAreaElement && window.HTMLTextAreaElement.prototype
      : window.HTMLInputElement && window.HTMLInputElement.prototype;
    var desc = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;
    if (desc && typeof desc.set === 'function') {
      desc.set.call(el, newVal);
    } else {
      el.value = newVal;
    }
  }

  function commitSelection(appendSpace) {
    if (!activeTokenState || !candidates.length) return false;
    var choice = candidates[selectedIndex] || candidates[0];
    var insertText = choice + (appendSpace ? ' ' : '');
    var state = activeTokenState;

    if (state.kind === 'input') {
      var el = state.el;
      var scrollTop = el.scrollTop;
      var scrollLeft = el.scrollLeft;
      var val = el.value;
      var nextVal = val.slice(0, state.start) + insertText + val.slice(state.end);

      setNativeInputValue(el, nextVal);
      var newCursor = state.start + insertText.length;
      try {
        el.setSelectionRange(newCursor, newCursor);
      } catch (e) {}
      el.scrollTop = scrollTop;
      el.scrollLeft = scrollLeft;

      try {
        el.dispatchEvent(new InputEvent('input', {
          bubbles: true,
          cancelable: false,
          inputType: 'insertReplacementText',
          data: insertText
        }));
      } catch (e) {
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
      el.dispatchEvent(new Event('change', { bubbles: true }));
    } else if (state.kind === 'ce') {
      var sel = window.getSelection();
      if (sel && state.node && state.node.parentNode) {
        var range = document.createRange();
        range.setStart(state.node, state.start);
        range.setEnd(state.node, state.end);
        sel.removeAllRanges();
        sel.addRange(range);

        var ok = false;
        try {
          ok = document.execCommand('insertText', false, insertText);
        } catch (e) {
          ok = false;
        }
        if (!ok) {
          range.deleteContents();
          var textNode = document.createTextNode(insertText);
          range.insertNode(textNode);
          var after = document.createRange();
          after.setStartAfter(textNode);
          after.collapse(true);
          sel.removeAllRanges();
          sel.addRange(after);
          state.el.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    }

    suppressedKey = null;
    hideMenu();
    return true;
  }

  function buildCandidateList(cloudList, token) {
    var fallback = window.__YamliMobileFallback
      ? window.__YamliMobileFallback.getSuggestionsForWord(token)
      : [];
    var merged = [];
    var seen = Object.create(null);

    function pushUnique(item) {
      if (!item || seen[item]) return;
      seen[item] = true;
      merged.push(item);
    }

    if (Array.isArray(cloudList)) {
      for (var i = 0; i < cloudList.length && merged.length < 5; i++) {
        pushUnique(cloudList[i]);
      }
    }
    for (var j = 0; j < fallback.length && merged.length < 5; j++) {
      pushUnique(fallback[j]);
    }
    pushUnique(token);
    return merged;
  }

  function refreshSuggestions(target) {
    if (!isEnabled) {
      hideMenu();
      return;
    }
    var state = extractTokenFromTarget(target);
    if (!state) {
      suppressedKey = null;
      hideMenu();
      return;
    }

    var tokenKey = state.start + ':' + state.token;
    if (suppressedKey === tokenKey) {
      hideMenu();
      return;
    }
    suppressedKey = null;

    var tokenChanged = !activeTokenState || activeTokenState.token !== state.token;
    activeTokenState = state;
    if (tokenChanged) {
      selectedIndex = 0;
      userNavigated = false;
    }

    // Immediate local fallback candidates while cloud Yamli responds
    candidates = buildCandidateList([], state.token);
    renderMenu();

    var mySeq = ++requestSeq;
    clearTimeout(lookupTimer);
    lookupTimer = setTimeout(function() {
      try {
        chrome.runtime.sendMessage(
          { type: 'YAMLI_TRANSLITERATE_WORD', word: state.token },
          function(resp) {
            if (chrome.runtime.lastError) return;
            if (!isEnabled || mySeq !== requestSeq || !activeTokenState) return;
            if (activeTokenState.token !== state.token) return;
            if (resp && Array.isArray(resp.candidates) && resp.candidates.length > 0) {
              candidates = buildCandidateList(resp.candidates, state.token);
              if (selectedIndex >= candidates.length) selectedIndex = 0;
              renderMenu();
            }
          }
        );
      } catch (e) {}
    }, 40);
  }

  function getEventTarget(e) {
    if (e && typeof e.composedPath === 'function') {
      var path = e.composedPath();
      if (path && path.length > 0 && path[0] !== window && path[0] !== document) {
        return path[0];
      }
    }
    return e ? e.target : null;
  }

  function onFocusIn(e) {
    if (!isEnabled) return;
    var target = getEditableTarget(getEventTarget(e));
    activeTarget = target;
    if (target) {
      if (!target.hasAttribute('data-yamli-orig-dir')) {
        target.setAttribute('data-yamli-orig-dir', target.getAttribute('dir') || '__none__');
      }
      if (!target.getAttribute('dir')) {
        target.setAttribute('dir', 'auto');
      }
      refreshSuggestions(target);
    } else {
      hideMenu();
    }
  }

  function onInput(e) {
    if (!isEnabled) return;
    var target = getEditableTarget(getEventTarget(e)) || activeTarget;
    if (!target) {
      hideMenu();
      return;
    }
    activeTarget = target;
    refreshSuggestions(target);
  }

  function onKeyDown(e) {
    if (!isEnabled) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;

    var target = getEditableTarget(getEventTarget(e)) || activeTarget;
    if (!target) return;

    if (e.key === 'Escape' && activeTokenState) {
      e.preventDefault();
      e.stopPropagation();
      suppressedKey = activeTokenState.start + ':' + activeTokenState.token;
      hideMenu();
      return;
    }

    if (!activeTokenState || !candidates.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      selectedIndex = (selectedIndex + 1) % candidates.length;
      userNavigated = true;
      renderMenu();
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      selectedIndex = (selectedIndex - 1 + candidates.length) % candidates.length;
      userNavigated = true;
      renderMenu();
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      commitSelection(true);
      return;
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      commitSelection(false);
      return;
    }

    if (e.key === 'Enter' && userNavigated) {
      e.preventDefault();
      e.stopPropagation();
      commitSelection(false);
    }
  }

  function onPointerDown(e) {
    if (!isEnabled) return;
    if (hostEl && (e.target === hostEl || (e.composedPath && e.composedPath().indexOf(hostEl) !== -1))) {
      return;
    }
    var target = getEditableTarget(getEventTarget(e));
    if (!target) {
      hideMenu();
    }
  }

  function onScrollOrResize() {
    if (isEnabled && activeTokenState && candidates.length) {
      positionMenu(activeTokenState);
    }
  }

  function attachListeners() {
    if (listenersAttached) return;
    listenersAttached = true;
    document.addEventListener('focusin', onFocusIn, true);
    document.addEventListener('input', onInput, true);
    document.addEventListener('keydown', onKeyDown, true);
    document.addEventListener('mousedown', onPointerDown, true);
    window.addEventListener('scroll', onScrollOrResize, true);
    window.addEventListener('resize', onScrollOrResize, true);
  }

  function restoreDirections() {
    document.querySelectorAll('[data-yamli-orig-dir]').forEach(function(el) {
      var orig = el.getAttribute('data-yamli-orig-dir');
      el.removeAttribute('data-yamli-orig-dir');
      if (orig === '__none__') {
        el.removeAttribute('dir');
      } else if (orig) {
        el.setAttribute('dir', orig);
      }
    });
  }

  function applyTabState(nextEnabled, shouldNotify) {
    isEnabled = Boolean(nextEnabled);
    if (isEnabled) {
      attachListeners();
      var current = getEditableTarget(document.activeElement);
      if (current) {
        activeTarget = current;
        refreshSuggestions(current);
      }
    } else {
      hideMenu();
      restoreDirections();
    }
    if (shouldNotify) {
      showStatusToast(isEnabled);
    }
  }

  chrome.runtime.onMessage.addListener(function(msg) {
    if (!msg || msg.type !== 'YAMLI_TAB_STATE') return;
    applyTabState(msg.enabled, msg.notify);
  });

  // Query initial per-tab state (each tab starts OFF unless toggled ON)
  try {
    chrome.runtime.sendMessage({ type: 'YAMLI_GET_MY_TAB_STATE' }, function(resp) {
      if (chrome.runtime.lastError) return;
      if (resp && resp.enabled) {
        applyTabState(true, false);
      }
    });
  } catch (e) {}
})();
