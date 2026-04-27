/* ═══════════════════════════════════════════════════════
   theme-manager.js — Dark / Light / Preset Themes
   ═══════════════════════════════════════════════════════ */

'use strict';

var ThemeManager = (function () {

  var currentTheme = 'light';
  var THEME_KEY    = 'md2pdf_theme';

  var COLOR_PRESETS = {
    'default': {
      bgColor: '#ffffff', textColor: '#1a1a1a',
      headingColor: '#111111', linkColor: '#2563eb',
      accentColor: '#2563eb', highlightColor: '#fef08a'
    },
    'cream': {
      bgColor: '#fdf6e3', textColor: '#3b3228',
      headingColor: '#1a1612', linkColor: '#d33682',
      accentColor: '#b58900', highlightColor: '#eee8d5'
    },
    'dark': {
      bgColor: '#1e1e1e', textColor: '#d4d4d4',
      headingColor: '#f0f0f0', linkColor: '#569cd6',
      accentColor: '#569cd6', highlightColor: '#4d4000'
    },
    'blue': {
      bgColor: '#eff6ff', textColor: '#1e3a5f',
      headingColor: '#1e3a5f', linkColor: '#1d4ed8',
      accentColor: '#1d4ed8', highlightColor: '#bfdbfe'
    },
    'green': {
      bgColor: '#f0fdf4', textColor: '#14532d',
      headingColor: '#052e16', linkColor: '#15803d',
      accentColor: '#16a34a', highlightColor: '#bbf7d0'
    },
    'purple': {
      bgColor: '#faf5ff', textColor: '#3b0764',
      headingColor: '#1a0036', linkColor: '#7c3aed',
      accentColor: '#9333ea', highlightColor: '#e9d5ff'
    }
  };

  /* ── Init ── */
  function init() {
    var saved = Utils.lsGet(THEME_KEY, 'light');
    applyTheme(saved);

    var btn = document.getElementById('themeToggleBtn');
    if (btn) {
      btn.addEventListener('click', function () { toggle(); });
    }
  }

  /* ── Apply theme ── */
  function applyTheme(theme) {
    document.body.classList.remove('theme-light', 'theme-dark');
    if (theme === 'dark') {
      document.body.classList.add('theme-dark');
    } else {
      document.body.classList.add('theme-light');
    }
    currentTheme = theme;
    Utils.lsSet(THEME_KEY, theme);
    updateButton(theme);
  }

  /* ── Toggle ── */
  function toggle() {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
  }

  /* ── Get current ── */
  function getTheme() { return currentTheme; }

  /* ── Update button appearance ── */
  function updateButton(theme) {
    var btn = document.getElementById('themeToggleBtn');
    if (!btn) return;
    if (theme === 'dark') {
      btn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"' +
        ' stroke="currentColor" stroke-width="2">' +
        '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>' +
        '</svg>';
      btn.title = 'Switch to Light Mode';
    } else {
      btn.innerHTML =
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"' +
        ' stroke="currentColor" stroke-width="2">' +
        '<circle cx="12" cy="12" r="5"/>' +
        '<line x1="12" y1="1" x2="12" y2="3"/>' +
        '<line x1="12" y1="21" x2="12" y2="23"/>' +
        '<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>' +
        '<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>' +
        '<line x1="1" y1="12" x2="3" y2="12"/>' +
        '<line x1="21" y1="12" x2="23" y2="12"/>' +
        '<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>' +
        '<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>' +
        '</svg>';
      btn.title = 'Switch to Dark Mode';
    }
  }

  /* ── Update Prism theme ── */
  function updatePrismTheme(themeId) {
    var valid = [
      'prism', 'prism-tomorrow',
      'prism-okaidia', 'prism-solarizedlight', 'prism-dracula'
    ];
    if (valid.indexOf(themeId) === -1) themeId = 'prism-tomorrow';

    var link = document.getElementById('prismThemeLink');
    if (!link) {
      link    = document.createElement('link');
      link.id = 'prismThemeLink';
      link.rel = 'stylesheet';
      document.head.appendChild(link);
    }
    link.href =
      'https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/themes/' +
      themeId + '.min.css';
  }

  /* ── Apply color preset ── */
  function applyPreset(presetName) {
    var preset = COLOR_PRESETS[presetName];
    if (!preset) return;

    var keys = Object.keys(preset);
    keys.forEach(function (key) {
      var input = document.getElementById(key);
      var hex   = document.getElementById(key + 'Hex');
      if (input) {
        input.value = preset[key];
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (hex) hex.textContent = preset[key];
    });

    document.querySelectorAll('.preset-btn').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.preset === presetName);
    });

    if (presetName === 'dark') {
      applyTheme('dark');
    } else {
      applyTheme('light');
    }

    Utils.showToast('Applied "' + presetName + '" preset', 'success', 2000);
  }

  return {
    init:             init,
    applyTheme:       applyTheme,
    toggle:           toggle,
    getTheme:         getTheme,
    updatePrismTheme: updatePrismTheme,
    applyPreset:      applyPreset,
    COLOR_PRESETS:    COLOR_PRESETS
  };

}());