/* ═══════════════════════════════════════════════════════
   settings-manager.js — Settings Read / Write / Apply
   ═══════════════════════════════════════════════════════ */

'use strict';

const SettingsManager = (() => {

  /* ── Defaults ── */
  var DEFAULTS = {
    fontFamily:       "'Times New Roman', Times, serif",
    bgColor:          '#ffffff',
    textColor:        '#1a1a1a',
    headingColor:     '#111111',
    linkColor:        '#2563eb',
    accentColor:      '#2563eb',
    highlightColor:   '#fef08a',
    codeTheme:        'prism-tomorrow',
    sizeMode:         'uniform',
    baseSize:         10,
    lineHeight:       1.6,
    letterSpacing:    0,
    wordSpacing:      0,
    paraSpacing:      1,
    headingScale:     1.25,
    fontWeight:       '400',
    textAlign:        'left',
    firstLineIndent:  false,
    h1Size:           24,
    h2Size:           20,
    h3Size:           16,
    paperSize:        'a4',
    customWidth:      210,
    customHeight:     297,
    orientation:      'portrait',
    columns:          '1',
    columnGap:        0.5,
    marginTop:        1,
    marginBottom:     1,
    marginLeft:       1,
    marginRight:      1,
    pageNumbers:      'none',
    headerText:       '',
    footerText:       '',
    watermarkText:    '',
    watermarkOpacity: 0.1,
    pageBorder:       false,
    filename:         'document',
    compression:      'medium',
    pdfTitle:         '',
    pdfAuthor:        '',
    pdfSubject:       '',
    pdfKeywords:      '',
    removeExtraSpaces:false,
    removeExtraLines: false,
    includeTOC:       false
  };

  var PAPER_SIZES = {
    a4:     { width: 210,   height: 297   },
    a3:     { width: 297,   height: 420   },
    a5:     { width: 148,   height: 210   },
    letter: { width: 215.9, height: 279.4 },
    legal:  { width: 215.9, height: 355.6 },
    custom: { width: 210,   height: 297   }
  };

  var current   = Utils.deepClone(DEFAULTS);
  var listeners = {};

  /* ── Debounced save ── */
  var debouncedSave = Utils.debounce(function() {
    StorageManager.saveSettings(current);
  }, 500);

  /* ══════════════════════════════════════════
     INIT
     ══════════════════════════════════════════ */

  function init() {
    var saved = StorageManager.loadSettings();
    if (saved) {
      current = Utils.deepMerge(DEFAULTS, saved);
    }
    populateUI();
    attachListeners();
    applyAll();
  }

  /* ══════════════════════════════════════════
     POPULATE UI
     ══════════════════════════════════════════ */

  function populateUI() {
    var fields = [
      ['fontFamily',       'select'],
      ['bgColor',          'color'],
      ['textColor',        'color'],
      ['headingColor',     'color'],
      ['linkColor',        'color'],
      ['accentColor',      'color'],
      ['highlightColor',   'color'],
      ['codeTheme',        'select'],
      ['baseSize',         'number'],
      ['lineHeight',       'number'],
      ['letterSpacing',    'number'],
      ['wordSpacing',      'number'],
      ['paraSpacing',      'number'],
      ['headingScale',     'select'],
      ['fontWeight',       'select'],
      ['textAlign',        'select'],
      ['firstLineIndent',  'checkbox'],
      ['h1Size',           'number'],
      ['h2Size',           'number'],
      ['h3Size',           'number'],
      ['paperSize',        'select'],
      ['customWidth',      'number'],
      ['customHeight',     'number'],
      ['orientation',      'select'],
      ['columns',          'select'],
      ['columnGap',        'number'],
      ['marginTop',        'number'],
      ['marginBottom',     'number'],
      ['marginLeft',       'number'],
      ['marginRight',      'number'],
      ['pageNumbers',      'select'],
      ['headerText',       'text'],
      ['footerText',       'text'],
      ['watermarkText',    'text'],
      ['watermarkOpacity', 'range'],
      ['pageBorder',       'checkbox'],
      ['filename',         'text'],
      ['compression',      'select'],
      ['pdfTitle',         'text'],
      ['pdfAuthor',        'text'],
      ['pdfSubject',       'text'],
      ['pdfKeywords',      'text'],
      ['removeExtraSpaces','checkbox'],
      ['removeExtraLines', 'checkbox'],
      ['includeTOC',       'checkbox']
    ];

    fields.forEach(function(pair) {
      var id   = pair[0];
      var type = pair[1];
      var el   = document.getElementById(id);
      if (!el) return;
      var val = current[id];
      if (val === undefined) return;

      if (type === 'checkbox') {
        el.checked = Boolean(val);
      } else if (type === 'color') {
        el.value = val;
        var hexEl = document.getElementById(id + 'Hex');
        if (hexEl) hexEl.textContent = val;
      } else {
        el.value = val;
      }
    });

    /* Radio buttons */
    document.querySelectorAll('input[name="sizeMode"]').forEach(function(inp) {
      inp.checked = inp.value === current.sizeMode;
    });

    /* Watermark opacity display */
    var opEl = document.getElementById('watermarkOpacityVal');
    if (opEl) opEl.textContent = current.watermarkOpacity;

    updateConditionalUI();
  }

  /* ══════════════════════════════════════════
     ATTACH LISTENERS
     ══════════════════════════════════════════ */

  function attachListeners() {

    function bind(id, parser) {
      var el = document.getElementById(id);
      if (!el) return;
      function handler(e) {
        var val = parser ? parser(e.target) : e.target.value;
        update(id, val);
      }
      el.addEventListener('change', handler);
      if (el.type === 'text' || el.type === 'number') {
        el.addEventListener('input', handler);
      }
      if (el.type === 'range' || el.type === 'color') {
        el.addEventListener('input', handler);
      }
    }

    /* Appearance */
    bind('fontFamily');
    bind('codeTheme', function(t) {
      ThemeManager.updatePrismTheme(t.value);
      return t.value;
    });

    var colorFields = [
      'bgColor','textColor','headingColor',
      'linkColor','accentColor','highlightColor'
    ];
    colorFields.forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function(e) {
        var val   = e.target.value;
        var hexEl = document.getElementById(id + 'Hex');
        if (hexEl) hexEl.textContent = val;
        update(id, val);
      });
    });

    /* Color presets */
    document.querySelectorAll('.preset-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        ThemeManager.applyPreset(btn.dataset.preset);
      });
    });

    /* Typography */
    bind('baseSize',      function(t) { return parseFloat(t.value) || 10; });
    bind('lineHeight',    function(t) { return parseFloat(t.value) || 1.6; });
    bind('letterSpacing', function(t) { return parseFloat(t.value) || 0; });
    bind('wordSpacing',   function(t) { return parseFloat(t.value) || 0; });
    bind('paraSpacing',   function(t) { return parseFloat(t.value) || 1; });
    bind('headingScale',  function(t) { return parseFloat(t.value) || 1.25; });
    bind('fontWeight');
    bind('textAlign');
    bind('firstLineIndent', function(t) { return t.checked; });
    bind('h1Size', function(t) { return parseFloat(t.value) || 24; });
    bind('h2Size', function(t) { return parseFloat(t.value) || 20; });
    bind('h3Size', function(t) { return parseFloat(t.value) || 16; });

    /* Size mode radios */
    document.querySelectorAll('input[name="sizeMode"]').forEach(function(inp) {
      inp.addEventListener('change', function(e) {
        update('sizeMode', e.target.value);
        updateConditionalUI();
      });
    });

    /* Page Setup */
    bind('paperSize', function(t) {
      setTimeout(updateConditionalUI, 0);
      return t.value;
    });
    bind('customWidth',  function(t) { return parseFloat(t.value) || 210; });
    bind('customHeight', function(t) { return parseFloat(t.value) || 297; });
    bind('orientation');
    bind('columns');
    bind('columnGap',    function(t) { return parseFloat(t.value) || 0.5; });
    bind('marginTop',    function(t) { return parseFloat(t.value) || 0; });
    bind('marginBottom', function(t) { return parseFloat(t.value) || 0; });
    bind('marginLeft',   function(t) { return parseFloat(t.value) || 0; });
    bind('marginRight',  function(t) { return parseFloat(t.value) || 0; });
    bind('pageNumbers');
    bind('headerText');
    bind('footerText');
    bind('pageBorder',   function(t) { return t.checked; });

    bind('watermarkText', function(t) {
      setTimeout(updateConditionalUI, 0);
      return t.value;
    });
    bind('watermarkOpacity', function(t) {
      var val = parseFloat(t.value) || 0.1;
      var d   = document.getElementById('watermarkOpacityVal');
      if (d) d.textContent = val.toFixed(2);
      return val;
    });

    /* Export */
    bind('filename');
    bind('compression');
    bind('pdfTitle');
    bind('pdfAuthor');
    bind('pdfSubject');
    bind('pdfKeywords');
    bind('removeExtraSpaces', function(t) { return t.checked; });
    bind('removeExtraLines',  function(t) { return t.checked; });
    bind('includeTOC', function(t) {
      emit('tocChanged', t.checked);
      return t.checked;
    });

    /* Sidebar accordion */
    document.querySelectorAll('.panel-header').forEach(function(header) {
      header.addEventListener('click', function() {
        var panelId = header.dataset.panel;
        var bodyId  = 'body' + panelId.charAt(0).toUpperCase() + panelId.slice(1);
        var body    = document.getElementById(bodyId);
        if (!body) return;

        var isOpen = body.classList.contains('open');

        document.querySelectorAll('.panel-body').forEach(function(b) {
          b.classList.remove('open');
        });
        document.querySelectorAll('.panel-header').forEach(function(h) {
          h.classList.remove('active');
        });

        if (!isOpen) {
          body.classList.add('open');
          header.classList.add('active');
        }
      });
    });
  }

  /* ══════════════════════════════════════════
     UPDATE A SETTING
     ══════════════════════════════════════════ */

  function update(key, value) {
    current[key] = value;
    debouncedSave();
    applyToPreview(key, value);
    emit(key, value);
  }

  /* ══════════════════════════════════════════
     APPLY TO PREVIEW
     ══════════════════════════════════════════ */

  function applyToPreview(key, value) {
    var preview = document.getElementById('previewContent');
    var wrapper = document.getElementById('previewWrapper');
    if (!preview) return;

    switch (key) {
      case 'fontFamily':
        preview.style.fontFamily = value;
        break;
      case 'bgColor':
        if (wrapper) wrapper.style.background = value;
        preview.style.background = value;
        break;
      case 'textColor':
        preview.style.color = value;
        break;
      case 'headingColor':
        injectStyle('heading-color',
          '.preview-content h1,.preview-content h2,' +
          '.preview-content h3,.preview-content h4,' +
          '.preview-content h5,.preview-content h6' +
          '{ color:' + value + ' !important; }'
        );
        break;
      case 'linkColor':
        injectStyle('link-color',
          '.preview-content a { color:' + value + ' !important; }'
        );
        break;
      case 'highlightColor':
        injectStyle('highlight-color',
          '.preview-content mark { background:' + value + ' !important; }'
        );
        document.documentElement.style.setProperty('--highlight-color', value);
        break;
      case 'accentColor':
        document.documentElement.style.setProperty('--accent', value);
        break;
      case 'baseSize':
      case 'sizeMode':
      case 'headingScale':
      case 'h1Size':
      case 'h2Size':
      case 'h3Size':
        applyTypographySizes();
        break;
      case 'lineHeight':
        preview.style.lineHeight = value;
        break;
      case 'letterSpacing':
        preview.style.letterSpacing = value + 'em';
        break;
      case 'wordSpacing':
        preview.style.wordSpacing = value + 'em';
        break;
      case 'paraSpacing':
        injectStyle('para-spacing',
          '.preview-content p { margin-bottom:' + value + 'em !important; }'
        );
        break;
      case 'fontWeight':
        preview.style.fontWeight = value;
        break;
      case 'textAlign':
        preview.style.textAlign = value;
        break;
      case 'firstLineIndent':
        injectStyle('first-indent',
          '.preview-content p { text-indent:' + (value ? '1.5em' : '0') + '; }'
        );
        break;
      case 'columns':
        preview.style.columnCount = value === '1' ? '' : value;
        preview.style.columnGap   = value === '1' ? '' : current.columnGap + 'cm';
        break;
      case 'columnGap':
        if (current.columns !== '1') preview.style.columnGap = value + 'cm';
        break;
      case 'watermarkText':
      case 'watermarkOpacity':
        updateWatermark();
        break;
    }
  }

  /* ── Inject a named style tag ── */
  function injectStyle(id, css) {
    var styleId = 'dynamic-style-' + id;
    var el      = document.getElementById(styleId);
    if (!el) {
      el    = document.createElement('style');
      el.id = styleId;
      document.head.appendChild(el);
    }
    el.textContent = css;
  }

  /* ── Apply heading/font sizes ── */
  function applyTypographySizes() {
    var preview = document.getElementById('previewContent');
    if (!preview) return;

    var basePx = Utils.ptToPx(current.baseSize);
    var scale  = parseFloat(current.headingScale) || 1.25;
    preview.style.fontSize = basePx + 'px';

    var h1, h2, h3, h4, h5, h6;

    if (current.sizeMode === 'uniform') {
      h1 = h2 = h3 = h4 = h5 = h6 = basePx;
    } else if (current.sizeMode === 'scaled') {
      h1 = basePx * Math.pow(scale, 5);
      h2 = basePx * Math.pow(scale, 4);
      h3 = basePx * Math.pow(scale, 3);
      h4 = basePx * Math.pow(scale, 2);
      h5 = basePx * scale;
      h6 = basePx;
    } else {
      h1 = Utils.ptToPx(current.h1Size);
      h2 = Utils.ptToPx(current.h2Size);
      h3 = Utils.ptToPx(current.h3Size);
      h4 = h3 * 0.9;
      h5 = h3 * 0.8;
      h6 = h3 * 0.75;
    }

    injectStyle('heading-sizes',
      '.preview-content h1 { font-size:' + h1.toFixed(1) + 'px !important; }' +
      '.preview-content h2 { font-size:' + h2.toFixed(1) + 'px !important; }' +
      '.preview-content h3 { font-size:' + h3.toFixed(1) + 'px !important; }' +
      '.preview-content h4 { font-size:' + h4.toFixed(1) + 'px !important; }' +
      '.preview-content h5 { font-size:' + h5.toFixed(1) + 'px !important; }' +
      '.preview-content h6 { font-size:' + h6.toFixed(1) + 'px !important; }'
    );
  }

  /* ── Update watermark ── */
  function updateWatermark() {
    var wrapper = document.getElementById('previewWrapper');
    if (!wrapper) return;
    var wm = wrapper.querySelector('.preview-watermark');

    if (!current.watermarkText) {
      if (wm) wm.parentNode.removeChild(wm);
      return;
    }
    if (!wm) {
      wm = document.createElement('div');
      wm.className = 'preview-watermark';
      wrapper.appendChild(wm);
    }
    wm.textContent   = current.watermarkText;
    wm.style.opacity = current.watermarkOpacity;
  }

  /* ── Apply all settings at once ── */
  function applyAll() {
    var preview = document.getElementById('previewContent');
    var wrapper = document.getElementById('previewWrapper');
    if (!preview) return;

    preview.style.fontFamily    = current.fontFamily;
    preview.style.color         = current.textColor;
    preview.style.fontWeight    = current.fontWeight;
    preview.style.textAlign     = current.textAlign;
    preview.style.lineHeight    = current.lineHeight;
    preview.style.letterSpacing = current.letterSpacing + 'em';
    preview.style.wordSpacing   = current.wordSpacing + 'em';

    if (wrapper) wrapper.style.background = current.bgColor;
    preview.style.background = current.bgColor;

    applyTypographySizes();

    injectStyle('heading-color',
      '.preview-content h1,.preview-content h2,' +
      '.preview-content h3,.preview-content h4,' +
      '.preview-content h5,.preview-content h6' +
      '{ color:' + current.headingColor + ' !important; }'
    );
    injectStyle('link-color',
      '.preview-content a { color:' + current.linkColor + ' !important; }'
    );
    injectStyle('highlight-color',
      '.preview-content mark { background:' + current.highlightColor + ' !important; }'
    );
    injectStyle('para-spacing',
      '.preview-content p { margin-bottom:' + current.paraSpacing + 'em !important; }'
    );
    injectStyle('first-indent',
      '.preview-content p { text-indent:' + (current.firstLineIndent ? '1.5em' : '0') + '; }'
    );

    document.documentElement.style.setProperty('--highlight-color', current.highlightColor);
    document.documentElement.style.setProperty('--accent', current.accentColor);

    if (current.columns !== '1') {
      preview.style.columnCount = current.columns;
      preview.style.columnGap   = current.columnGap + 'cm';
    } else {
      preview.style.columnCount = '';
      preview.style.columnGap   = '';
    }

    ThemeManager.updatePrismTheme(current.codeTheme);
    updateWatermark();
    updateConditionalUI();
  }

  /* ── Conditional UI visibility ── */
  function updateConditionalUI() {
    var customPaper = document.getElementById('customPaper');
    if (customPaper) {
      customPaper.style.display = current.paperSize === 'custom' ? 'block' : 'none';
    }
    var customSizes = document.getElementById('customSizes');
    if (customSizes) {
      customSizes.style.display = current.sizeMode === 'custom' ? 'block' : 'none';
    }
    var wmGroup = document.getElementById('watermarkOpacityGroup');
    if (wmGroup) {
      wmGroup.style.display = current.watermarkText ? 'block' : 'none';
    }
  }

  /* ── Reset to defaults ── */
  function resetToDefaults() {
    current = Utils.deepClone(DEFAULTS);
    StorageManager.saveSettings(current);
    populateUI();
    applyAll();
    emit('reset', current);
    Utils.showToast('Settings reset to defaults', 'info');
  }

  /* ── Get paper dimensions in mm ── */
  function getPaperDimensions() {
    var dims;
    if (current.paperSize === 'custom') {
      dims = { width: current.customWidth, height: current.customHeight };
    } else {
      dims = PAPER_SIZES[current.paperSize] || PAPER_SIZES.a4;
    }
    if (current.orientation === 'landscape') {
      return { width: dims.height, height: dims.width };
    }
    return { width: dims.width, height: dims.height };
  }

  /* ── Get setting(s) ── */
  function get(key) {
    return key ? current[key] : Utils.deepClone(current);
  }

  function getAll() {
    return Utils.deepClone(current);
  }

  /* ── Event emitter ── */
  function on(event, callback) {
    if (!listeners[event]) listeners[event] = [];
    listeners[event].push(callback);
  }

  function off(event, callback) {
    if (!listeners[event]) return;
    listeners[event] = listeners[event].filter(function(cb) {
      return cb !== callback;
    });
  }

  function emit(event, data) {
    var cbs = listeners[event] || [];
    cbs.forEach(function(cb) {
      try { cb(data); } catch(e) { console.warn('SettingsManager emit error:', e); }
    });
  }

  return {
    init:               init,
    get:                get,
    getAll:             getAll,
    update:             update,
    applyAll:           applyAll,
    applyTypographySizes: applyTypographySizes,
    resetToDefaults:    resetToDefaults,
    getPaperDimensions: getPaperDimensions,
    populateUI:         populateUI,
    updateConditionalUI:updateConditionalUI,
    on:                 on,
    off:                off,
    DEFAULTS:           DEFAULTS,
    PAPER_SIZES:        PAPER_SIZES
  };

})();