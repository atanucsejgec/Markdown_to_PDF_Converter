/* ═══════════════════════════════════════════════════════
   utils.js — Helper & Utility Functions
   ═══════════════════════════════════════════════════════ */

'use strict';

const Utils = (() => {

  /* ── Debounce ── */
  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  /* ── Throttle ── */
  function throttle(fn, limit) {
    let lastCall = 0;
    return function (...args) {
      const now = Date.now();
      if (now - lastCall >= limit) {
        lastCall = now;
        return fn.apply(this, args);
      }
    };
  }

  /* ── Escape HTML ── */
  function escapeHtml(str) {
    const map = {
      '&': '&amp;', '<': '&lt;', '>': '&gt;',
      '"': '&quot;', "'": '&#39;'
    };
    return String(str).replace(/[&<>"']/g, ch => map[ch]);
  }

  /* ── Sanitize filename ── */
  function sanitizeFilename(name) {
    return String(name)
      .replace(/[^a-zA-Z0-9_\-. ]/g, '')
      .replace(/\s+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 100) || 'document';
  }

  /* ── Count words ── */
  function countWords(text) {
    const clean = (text || '').trim().replace(/\s+/g, ' ');
    if (!clean) return 0;
    return clean.split(' ').filter(w => w.length > 0).length;
  }

  /* ── Reading time ── */
  function readingTime(text, wpm = 200) {
    const words   = countWords(text);
    const minutes = Math.ceil(words / wpm);
    return minutes < 1 ? '< 1 min' : `${minutes} min`;
  }

  /* ── Deep clone ── */
  function deepClone(obj) {
    try { return JSON.parse(JSON.stringify(obj)); }
    catch { return obj; }
  }

  /* ── Deep merge ── */
  function deepMerge(target, source) {
    const result = Object.assign({}, target);
    for (const key of Object.keys(source)) {
      if (
        source[key] !== null &&
        typeof source[key] === 'object' &&
        !Array.isArray(source[key])
      ) {
        result[key] = deepMerge(target[key] || {}, source[key]);
      } else {
        result[key] = source[key];
      }
    }
    return result;
  }

  /* ── Clamp ── */
  function clamp(val, min, max) {
    return Math.min(Math.max(Number(val), min), max);
  }

  /* ── Format bytes ── */
  function formatBytes(bytes) {
    if (!bytes || bytes === 0) return '0 B';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  }

  /* ── Hex to rgba ── */
  function hexToRgba(hex, alpha) {
    alpha = alpha === undefined ? 1 : alpha;
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) return 'rgba(0,0,0,' + alpha + ')';
    return 'rgba(' +
      parseInt(result[1], 16) + ',' +
      parseInt(result[2], 16) + ',' +
      parseInt(result[3], 16) + ',' +
      alpha + ')';
  }

  /* ── Get cursor position ── */
  function getCursorPos(textarea) {
    const text  = textarea.value.substring(0, textarea.selectionStart);
    const lines = text.split('\n');
    return {
      line: lines.length,
      col:  lines[lines.length - 1].length + 1
    };
  }

  /* ── Get selection ── */
  function getSelection(textarea) {
    const start = textarea.selectionStart;
    const end   = textarea.selectionEnd;
    return {
      start,
      end,
      text:         textarea.value.substring(start, end),
      hasSelection: start !== end
    };
  }

  /* ── Insert at cursor ── */
  function insertAtCursor(textarea, before, after, defaultText) {
    after       = after       || '';
    defaultText = defaultText || '';
    const start    = textarea.selectionStart;
    const end      = textarea.selectionEnd;
    const selected = textarea.value.substring(start, end) || defaultText;
    const newText  = before + selected + after;

    textarea.focus();
    document.execCommand('insertText', false, newText);

    const newStart = start + before.length;
    const newEnd   = newStart + selected.length;
    try { textarea.setSelectionRange(newStart, newEnd); } catch(e) {}
  }

  /* ── Copy to clipboard ── */
  function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text)
        .then(function() { return true; })
        .catch(function() { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ── Download text ── */
  function downloadText(content, filename, mimeType) {
    mimeType = mimeType || 'text/plain';
    try {
      const blob = new Blob([content], { type: mimeType });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function() { URL.revokeObjectURL(url); }, 1000);
    } catch(e) {
      console.error('Download failed:', e);
    }
  }

  /* ── Read file as text ── */
  function readFileAsText(file) {
    return new Promise(function(resolve, reject) {
      const reader   = new FileReader();
      reader.onload  = function(e) { resolve(e.target.result); };
      reader.onerror = function()  { reject(new Error('Failed to read file')); };
      reader.readAsText(file, 'UTF-8');
    });
  }

  /* ── Read file as data URL ── */
  function readFileAsDataURL(file) {
    return new Promise(function(resolve, reject) {
      const reader   = new FileReader();
      reader.onload  = function(e) { resolve(e.target.result); };
      reader.onerror = function()  { reject(new Error('Failed to read file')); };
      reader.readAsDataURL(file);
    });
  }

  /* ── Sleep ── */
  function sleep(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms); });
  }

  /* ── Slugify ── */
  function slugify(str) {
    return String(str)
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      || 'section';
  }

  /* ── Capitalize ── */
  function capitalize(str) {
    if (!str) return '';
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /* ── Truncate ── */
  function truncate(str, maxLen, suffix) {
    maxLen = maxLen || 50;
    suffix = suffix || '...';
    if (!str || str.length <= maxLen) return str || '';
    return str.slice(0, maxLen - suffix.length) + suffix;
  }

  /* ── Remove extra spaces ── */
  function removeExtraSpaces(str) {
    return String(str).replace(/[ \t]+/g, ' ').replace(/^ | $/gm, '');
  }

  /* ── Remove extra blank lines ── */
  function removeExtraBlankLines(str) {
    return String(str).replace(/\n{3,}/g, '\n\n').trim();
  }

  /* ── pt to px ── */
  function ptToPx(pt) {
    return Number(pt) * (96 / 72);
  }

  /* ── cm to px ── */
  function cmToPx(cm) {
    return Number(cm) * (96 / 2.54);
  }

  /* ── Timestamp string ── */
  function timestamp() {
    return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  }

  /* ── Safe CSS escape ── */
  function cssEscape(str) {
    if (typeof CSS !== 'undefined' && CSS.escape) {
      return CSS.escape(str);
    }
    return str.replace(/([^\w-])/g, '\\$1');
  }

  /* ── Show toast ── */
  function showToast(message, type, duration) {
    type     = type     || 'info';
    duration = duration || 3000;

    const container = document.getElementById('toastContainer');
    if (!container) return;

    const icons = {
      success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️'
    };

    const toast = document.createElement('div');
    toast.className = 'toast ' + type;
    toast.setAttribute('role', 'alert');
    toast.innerHTML =
      '<span>' + (icons[type] || 'ℹ️') + '</span>' +
      '<span>' + escapeHtml(String(message)) + '</span>';

    container.appendChild(toast);

    setTimeout(function() {
      toast.classList.add('removing');
      setTimeout(function() {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, duration);
  }

  /* ── Show loading ── */
  function showLoading(text) {
    text = text || 'Processing...';
    const overlay  = document.getElementById('loadingOverlay');
    const loadText = document.getElementById('loadingText');
    const bar      = document.getElementById('progressBar');
    if (!overlay) return;
    if (loadText) loadText.textContent = text;
    if (bar)      bar.style.width = '0%';
    overlay.classList.add('visible');
  }

  /* ── Set progress ── */
  function setProgress(percent) {
    const bar = document.getElementById('progressBar');
    if (bar) bar.style.width = clamp(percent, 0, 100) + '%';
  }

  /* ── Hide loading ── */
  function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) overlay.classList.remove('visible');
  }

  /* ── Safe localStorage get ── */
  function lsGet(key, fallback) {
    if (fallback === undefined) fallback = null;
    try {
      const val = localStorage.getItem(key);
      if (val === null) return fallback;
      return JSON.parse(val);
    } catch (e) {
      return fallback;
    }
  }

  /* ── Safe localStorage set ── */
  function lsSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ── Safe localStorage remove ── */
  function lsRemove(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ── Toggle class ── */
  function toggleClass(el, cls, force) {
    if (!el) return;
    if (force !== undefined) {
      el.classList.toggle(cls, force);
    } else {
      el.classList.toggle(cls);
    }
  }

  /* ── Public API ── */
  return {
    debounce,
    throttle,
    escapeHtml,
    sanitizeFilename,
    countWords,
    readingTime,
    deepClone,
    deepMerge,
    clamp,
    formatBytes,
    hexToRgba,
    getCursorPos,
    getSelection,
    insertAtCursor,
    copyToClipboard,
    downloadText,
    readFileAsText,
    readFileAsDataURL,
    sleep,
    slugify,
    capitalize,
    truncate,
    removeExtraSpaces,
    removeExtraBlankLines,
    ptToPx,
    cmToPx,
    timestamp,
    cssEscape,
    showToast,
    showLoading,
    setProgress,
    hideLoading,
    lsGet,
    lsSet,
    lsRemove,
    toggleClass
  };

})();