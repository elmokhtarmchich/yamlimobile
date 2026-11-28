(function(window) {
  'use strict';

  var SETTINGS_KEY = 'yamliProSettings';
  var HISTORY_KEY = 'yamliHistory';
  var WORKER_TRANSLATE_URL = 'https://muddy-glade-1ceb.elmokhtar-mchich.workers.dev/translate';

  var DEFAULT_SETTINGS = {
    font: 'Amiri',
    fontSize: 26,
    autoSpaceConvert: true,
    showSuggestions: true,
    offlineEngine: true,
    dialect: 'msa',
    interfaceLang: 'ar'
  };

  var FRANCO_DICT = {
    'marhaban': 'مرحباً',
    'marhaba': 'مرحبا',
    'bikum': 'بكم',
    'fi': 'في',
    'yamli': 'يملي',
    'mobile': 'موبايل',
    'al': 'ال',
    'el': 'ال',
    'jaded': 'الجديد',
    'jadeed': 'جديد',
    'shukran': 'شكراً',
    'shokran': 'شكراً',
    '4okran': 'شكراً',
    'jazilan': 'جزيلاً',
    'jazeelan': 'جزيلاً',
    'salam': 'سلام',
    'salaam': 'سلام',
    'sabah': 'صباح',
    'sba7': 'صباح',
    '9aba7': 'صباح',
    'kheir': 'خير',
    '5er': 'خير',
    'ya': 'يا',
    'sadiqi': 'صديقي',
    '9a7eb': 'صاحب',
    'inshallah': 'إن شاء الله',
    'isa': 'إن شاء الله',
    'mashallah': 'ما شاء الله',
    'alhamdulillah': 'الحمد لله',
    'habibi': 'حبيبي',
    '7abibi': 'حبيبي',
    '7alwa': 'حلوة',
    '7elw': 'حلو',
    'ghali': 'غالي',
    'alghali': 'الغالي',
    '8aly': 'غالي',
    'kayfa': 'كيف',
    'kef': 'كيف',
    'kifak': 'كيفك',
    'kifek': 'كيفك',
    '3amel': 'عامل',
    'eh': 'إيه',
    'hal': 'حال',
    'halak': 'حالك',
    'haluka': 'حالك',
    'ahlan': 'أهلاً',
    'wa': 'و',
    'w': 'و',
    'sahlan': 'سهلاً',
    'na3am': 'نعم',
    'la': 'لا',
    'ta2keed': 'تأكيد',
    '3arab': 'عرب',
    '3arabi': 'عربي',
    '3alam': 'عالم',
    '3elm': 'علم',
    '2ahwa': 'قهوة',
    '2albi': 'قلبي',
    '5obz': 'خبز',
    '7\'obz': 'خبز',
    '5alas': 'خلاص',
    'khalas': 'خلاص',
    '6ayeb': 'طيب',
    'tayeb': 'طيب',
    '6aleb': 'طالب',
    '4ams': 'شمس',
    'shams': 'شمس',
    '8aym': 'غيم',
    '8orob': 'غروب',
    'ghoroob': 'غروب',
    'mabrouk': 'مبروك',
    'mabrook': 'مبروك',
    'teslam': 'تسلم',
    'tesslam': 'تسلم',
    'wallah': 'والله',
    'wallahi': 'واللهِ',
    'yalla': 'يلا',
    'bina': 'بينا',
    'kitab': 'كتاب',
    'ktab': 'كتاب',
    'ketab': 'كتاب',
    'mustaqbal': 'مستقبل',
    'mosta2bal': 'مستقبل',
    '7ekma': 'حكمة',
    'ibtikar': 'ابتكار',
    'noor': 'نور',
    'kabeer': 'كبير',
    'dhahab': 'ذهب',
    'kol': 'كل',
    'sana': 'سنة',
    'enta': 'انت',
    '3asall': 'عسل',
    'ma3loomat': 'معلومات',
    'ta3leem': 'تعليم',
    'ana': 'أنا',
    'hona': 'هنا',
    'oktob': 'اكتب'
  };

  function getSettings() {
    try {
      var raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return Object.assign({}, DEFAULT_SETTINGS);
      return Object.assign({}, DEFAULT_SETTINGS, JSON.parse(raw));
    } catch (e) {
      return Object.assign({}, DEFAULT_SETTINGS);
    }
  }

  function saveSettings(partial) {
    var next = Object.assign({}, getSettings(), partial);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (e) {
      console.warn('Could not save settings:', e);
    }
    return next;
  }

  function transliterateWord(word) {
    if (!word) return '';
    // Keep pure Arabic or non-latin tokens untouched
    if (/^[\u0600-\u06FF\s.,!?؟،؛:]+$/.test(word)) return word;

    var clean = word.toLowerCase().trim();
    if (!clean) return '';
    if (FRANCO_DICT[clean]) return FRANCO_DICT[clean];

    // Check if there are punctuation suffixes
    var match = clean.match(/^([a-z0-9']+)([^a-z0-9']*)$/);
    var core = match ? match[1] : clean;
    var tail = match ? match[2] : '';

    if (FRANCO_DICT[core]) {
      return FRANCO_DICT[core] + tail;
    }

    var res = '';
    for (var i = 0; i < core.length; i++) {
      var two = core.substr(i, 2);
      if (two === "3'") { res += 'غ'; i++; continue; }
      if (two === "6'") { res += 'ظ'; i++; continue; }
      if (two === "7'") { res += 'خ'; i++; continue; }
      if (two === "9'") { res += 'ض'; i++; continue; }
      if (two === 'kh') { res += 'خ'; i++; continue; }
      if (two === 'sh') { res += 'ش'; i++; continue; }
      if (two === 'th') { res += 'ث'; i++; continue; }
      if (two === 'gh') { res += 'غ'; i++; continue; }
      if (two === 'dh') { res += 'ذ'; i++; continue; }
      if (two === 'ch') { res += 'ش'; i++; continue; }
      if (two === 'ee' || two === 'ii') { res += 'ي'; i++; continue; }
      if (two === 'oo' || two === 'ou') { res += 'و'; i++; continue; }
      if (two === 'aa') { res += 'ا'; i++; continue; }

      var ch = core[i];
      var map = {
        '2': 'ء', '3': 'ع', '4': 'ش', '5': 'خ', '6': 'ط', '7': 'ح', '8': 'غ', '9': 'ص',
        'a': i === 0 ? 'ا' : 'ا',
        'b': 'ب', 'c': 'ك', 'd': 'د', 'e': i === 0 ? 'ا' : 'ي', 'f': 'ف',
        'g': 'ج', 'h': 'ه', 'i': 'ي', 'j': 'ج', 'k': 'ك', 'l': 'ل',
        'm': 'م', 'n': 'ن', 'o': 'و', 'p': 'ب', 'q': 'ق', 'r': 'ر',
        's': 'س', 't': 'ت', 'u': 'و', 'v': 'ف', 'w': 'و', 'x': 'كس',
        'y': 'ي', 'z': 'ز'
      };
      res += map[ch] || ch;
    }
    return res + tail;
  }

  function transliterateText(text) {
    if (!text) return '';
    return text.split(/(\s+)/).map(function(part) {
      if (/^\s+$/.test(part)) return part;
      return transliterateWord(part);
    }).join('');
  }

  function getSuggestionsForWord(word) {
    var clean = (word || '').toLowerCase().trim();
    if (!clean) return [];
    var results = [];
    if (FRANCO_DICT[clean]) {
      results.push({ ar: FRANCO_DICT[clean], lat: clean });
    }
    var heuristic = transliterateWord(clean);
    if (heuristic && !results.some(function(r) { return r.ar === heuristic; })) {
      results.push({ ar: heuristic, lat: clean });
    }
    Object.keys(FRANCO_DICT).forEach(function(k) {
      if (results.length >= 6) return;
      if (k.indexOf(clean) === 0 && k !== clean) {
        var ar = FRANCO_DICT[k];
        if (!results.some(function(r) { return r.ar === ar; })) {
          results.push({ ar: ar, lat: k });
        }
      }
    });
    return results;
  }

  function getHistory() {
    try {
      return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch (e) {
      return [];
    }
  }

  function saveToHistory(text) {
    var trimmed = (text || '').trim();
    if (!trimmed) return getHistory();
    var list = getHistory().filter(function(item) { return item.text !== trimmed; });
    list.unshift({
      id: Date.now().toString(36),
      text: trimmed,
      timestamp: new Date().toISOString()
    });
    if (list.length > 50) list = list.slice(0, 50);
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
    } catch (e) {
      console.warn('Could not save history:', e);
    }
    return list;
  }

  function showToast(message) {
    var toast = document.getElementById('v2Toast');
    var msgEl = document.getElementById('v2ToastMsg');
    if (!toast || !msgEl) return;
    msgEl.textContent = message;
    toast.classList.remove('opacity-0', '-translate-y-2', 'pointer-events-none');
    toast.classList.add('opacity-100', 'translate-y-0');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(function() {
      toast.classList.remove('opacity-100', 'translate-y-0');
      toast.classList.add('opacity-0', '-translate-y-2', 'pointer-events-none');
    }, 2200);
  }

  function copyToClipboard(text, successMsg) {
    var val = (text || '').trim();
    if (!val) {
      showToast('لا يوجد نص للنسخ');
      return Promise.resolve(false);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(val).then(function() {
        showToast(successMsg || 'تم نسخ النص إلى الحافظة');
        return true;
      }).catch(function() {
        return fallbackCopy(val, successMsg);
      });
    }
    return Promise.resolve(fallbackCopy(val, successMsg));
  }

  function fallbackCopy(val, successMsg) {
    try {
      var ta = document.createElement('textarea');
      ta.value = val;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast(successMsg || 'تم نسخ النص إلى الحافظة');
      return true;
    } catch (e) {
      showToast('تعذر النسخ التلقائي');
      return false;
    }
  }

  function speakArabic(text, lang) {
    var val = (text || '').trim();
    if (!val) {
      showToast('اكتب نصاً أولاً للاستماع');
      return;
    }
    if (!('speechSynthesis' in window)) {
      showToast('النطق الصوتي غير مدعوم في هذا المتصفح');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(val);
      utter.lang = lang || 'ar-SA';
      window.speechSynthesis.speak(utter);
    } catch (e) {
      showToast('تعذر تشغيل النطق الصوتي');
    }
  }

  function translateViaWorker(text, target) {
    return fetch(WORKER_TRANSLATE_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text, target: target })
    }).then(function(res) {
      if (!res.ok) throw new Error('Translation service unavailable (' + res.status + ')');
      return res.json();
    });
  }

  function getDeepLUrl(text, target) {
    var map = { en: 'en', de: 'de', fr: 'fr', es: 'es', 'zh-CN': 'zh', it: 'it', ar: 'ar' };
    var tl = map[target] || 'en';
    var src = target === 'ar' ? 'en' : 'ar';
    return 'https://www.deepl.com/translator#' + src + '/' + tl + '/' + encodeURIComponent(text || '');
  }

  // Shared PWA install prompt tracking & standalone suppression
  var deferredInstallPrompt = null;

  function isStandaloneMode() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true
    );
  }

  function syncInstallButtonsVisibility() {
    if (isStandaloneMode()) {
      document.querySelectorAll('[data-pwa-install-btn]').forEach(function(btn) {
        btn.classList.add('hidden');
      });
    }
  }

  window.addEventListener('beforeinstallprompt', function(e) {
    e.preventDefault();
    deferredInstallPrompt = e;
    document.querySelectorAll('[data-pwa-install-btn]').forEach(function(btn) {
      btn.classList.remove('opacity-75', 'hidden');
    });
  });

  window.addEventListener('appinstalled', function() {
    deferredInstallPrompt = null;
    document.querySelectorAll('[data-pwa-install-btn]').forEach(function(btn) {
      btn.classList.add('hidden');
    });
    showToast('تم تثبيت تطبيق يملي موبايل بنجاح');
  });

  function promptInstallPwa() {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      deferredInstallPrompt.userChoice.then(function() {
        deferredInstallPrompt = null;
      });
      return;
    }
    var modal = document.getElementById('pwaInstallModal');
    if (modal) {
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    } else {
      showToast('من قائمة المتصفح (⋮) اختر "إضافة إلى الشاشة الرئيسية"');
    }
  }

  // Real-time online/offline connectivity tracking
  function isOnline() {
    return typeof navigator === 'undefined' ? true : navigator.onLine !== false;
  }

  function notifyConnectivityChange(online) {
    try {
      window.dispatchEvent(new CustomEvent('yamli:connectivity', { detail: { online: online } }));
    } catch (e) {}
    if (!online) {
      showToast('وضع عدم الاتصال — يتم استخدام النسخة المخبأة والمحرك المحلي');
    } else {
      showToast('تمت استعادة الاتصال بالإنترنت');
    }
  }

  window.addEventListener('online', function() { notifyConnectivityChange(true); });
  window.addEventListener('offline', function() { notifyConnectivityChange(false); });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncInstallButtonsVisibility);
  } else {
    syncInstallButtonsVisibility();
  }

  // Register Service Worker with scope '/' and automatic update activation
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(function(reg) {
        reg.addEventListener('updatefound', function() {
          var newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', function() {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              newWorker.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });
      }).catch(function() {});
    });
  }

  window.YamliV2 = {
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    FRANCO_DICT: FRANCO_DICT,
    getSettings: getSettings,
    saveSettings: saveSettings,
    transliterateWord: transliterateWord,
    transliterateText: transliterateText,
    getSuggestionsForWord: getSuggestionsForWord,
    getHistory: getHistory,
    saveToHistory: saveToHistory,
    showToast: showToast,
    copyToClipboard: copyToClipboard,
    speakArabic: speakArabic,
    translateViaWorker: translateViaWorker,
    getDeepLUrl: getDeepLUrl,
    promptInstallPwa: promptInstallPwa,
    isOnline: isOnline,
    isStandaloneMode: isStandaloneMode
  };
})(window);

