var pageThemeStorageKey = 'yamliMobileTheme';
var currentPageTheme = 'light';

function applyPageTheme(theme) {
  currentPageTheme = theme === 'dark' ? 'dark' : 'light';
  var root = document.documentElement;
  root.dataset.theme = currentPageTheme;
  if (currentPageTheme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  var themeIcon = document.getElementById('themeIcon');
  var themeToggle = document.getElementById('themeToggle');
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  var nextThemeLabel = currentPageTheme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';

  if (themeIcon) {
    if (themeIcon.classList && themeIcon.classList.contains('material-symbols-outlined')) {
      themeIcon.textContent = currentPageTheme === 'light' ? 'dark_mode' : 'light_mode';
    } else {
      themeIcon.textContent = currentPageTheme === 'light' ? '🌙' : '☀️';
    }
  }

  document.querySelectorAll('[data-theme-icon]').forEach(function(el) {
    if (el.classList.contains('material-symbols-outlined')) {
      el.textContent = currentPageTheme === 'light' ? 'dark_mode' : 'light_mode';
    } else {
      el.textContent = currentPageTheme === 'light' ? '🌙' : '☀️';
    }
  });

  if (themeToggle) {
    themeToggle.title = nextThemeLabel;
    themeToggle.setAttribute('aria-label', nextThemeLabel);
  }
  if (themeColorMeta) {
    themeColorMeta.content = currentPageTheme === 'light' ? '#f9f9ff' : '#0f141c';
  }
}

function setTheme(theme) {
  if (theme === 'system') {
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyPageTheme(prefersDark ? 'dark' : 'light');
    try {
      localStorage.setItem(pageThemeStorageKey, 'system');
    } catch (error) {
      console.warn('Unable to save theme preference:', error);
    }
    return;
  }

  applyPageTheme(theme);
  try {
    localStorage.setItem(pageThemeStorageKey, currentPageTheme);
  } catch (error) {
    console.warn('Unable to save theme preference:', error);
  }
}

function toggleTheme() {
  var nextTheme = currentPageTheme === 'light' ? 'dark' : 'light';
  setTheme(nextTheme);
}

function getSavedThemePreference() {
  try {
    return localStorage.getItem(pageThemeStorageKey) || 'light';
  } catch (error) {
    return 'light';
  }
}

(function initTheme() {
  var saved = getSavedThemePreference();
  if (saved === 'system') {
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    applyPageTheme(prefersDark ? 'dark' : 'light');
  } else if (saved === 'dark' || saved === 'light') {
    applyPageTheme(saved);
  } else {
    applyPageTheme('light');
  }

  document.addEventListener('DOMContentLoaded', function() {
    applyPageTheme(currentPageTheme);
    applyPageTextSize(currentPageTextSize);
  }, { once: true });
})();

var pageTextSizeStorageKey = 'yamliMobileTextSize';
var currentPageTextSize = 'normal';

function normalizePageTextSize(size) {
  if (size === 'large' || size === 'xlarge') return size;
  return 'normal';
}

function applyPageTextSize(size) {
  currentPageTextSize = normalizePageTextSize(size);
  var root = document.documentElement;
  root.dataset.textSize = currentPageTextSize;

  document.querySelectorAll('[data-text-size-btn]').forEach(function(btn) {
    var val = btn.getAttribute('data-text-size-btn');
    var isActive = val === currentPageTextSize;
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    if (btn.classList.contains('text-size-card-btn')) {
      btn.classList.toggle('border-2', isActive);
      btn.classList.toggle('border-primary', isActive);
      btn.classList.toggle('dark:border-blue-500', isActive);
      btn.classList.toggle('text-primary', isActive);
      btn.classList.toggle('dark:text-blue-400', isActive);
    } else {
      btn.classList.toggle('bg-primary', isActive);
      btn.classList.toggle('dark:bg-blue-600', isActive);
      btn.classList.toggle('text-white', isActive);
      btn.classList.toggle('shadow-xs', isActive);
      btn.classList.toggle('text-on-surface-variant', !isActive);
      btn.classList.toggle('dark:text-slate-300', !isActive);
      btn.classList.toggle('hover:text-on-surface', !isActive);
      btn.classList.toggle('dark:hover:text-white', !isActive);
    }
  });
}

function setPageTextSize(size, silent) {
  var normalized = normalizePageTextSize(size);
  applyPageTextSize(normalized);
  try {
    localStorage.setItem(pageTextSizeStorageKey, normalized);
  } catch (error) {
    console.warn('Unable to save text size preference:', error);
  }
  if (!silent && window.YamliV2 && typeof window.YamliV2.showToast === 'function') {
    var labels = { normal: 'حجم النص: قياسي (A)', large: 'حجم النص: كبير (A+)', xlarge: 'حجم النص: أكبر (A++)' };
    window.YamliV2.showToast(labels[normalized]);
  }
}

function getSavedTextSize() {
  try {
    return normalizePageTextSize(localStorage.getItem(pageTextSizeStorageKey));
  } catch (error) {
    return 'normal';
  }
}

(function initTextSize() {
  applyPageTextSize(getSavedTextSize());
})();