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
  }, { once: true });
})();