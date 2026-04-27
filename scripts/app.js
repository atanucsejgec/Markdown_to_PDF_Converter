/* ═══════════════════════════════════════════════════════
   app.js — Main Application Bootstrap
   ═══════════════════════════════════════════════════════ */

'use strict';

const App = (() => {

  var VERSION = '1.0.0';

  var SAMPLE = [
    '# Welcome to MD2PDF Converter',
    '',
    'A **powerful** Markdown to PDF converter with live preview.',
    '',
    '---',
    '',
    '## Features',
    '',
    '- 📝 **Live Preview** with scroll sync',
    '- 🎨 **Customizable** appearance & typography',
    '- 📄 **Multiple paper sizes** (A4, A3, Letter...)',
    '- 🔢 **Math** via KaTeX: $E = mc^2$',
    '- 💻 **Syntax highlighted** code blocks',
    '',
    '## Code Example',
    '',
    '```javascript',
    'function hello(name) {',
    '  return `Hello, ${name}!`;',
    '}',
    'console.log(hello("World"));',
    '```',
    '',
    '## Table',
    '',
    '| Feature    | Status |',
    '|:-----------|:------:|',
    '| PDF Export | ✅     |',
    '| Dark Mode  | ✅     |',
    '| Math       | ✅     |',
    '',
    '## Task List',
    '',
    '- [x] Live preview',
    '- [x] PDF export',
    '- [ ] Mobile support',
    '',
    '> "The best tool is the one you actually use."',
    '',
    '---',
    '',
    '*Happy writing! — MD2PDF v' + '1.0.0' + '*'
  ].join('\n');

  /* ══════════════════════════════════════════
     INIT
     ══════════════════════════════════════════ */

  function init() {
    try {

      /* Version display */
      var versionEl = document.getElementById('appVersion');
      if (versionEl) versionEl.textContent = 'v' + VERSION;

      /* 1. Theme (no DOM dependency except body class) */
      ThemeManager.init();

      /* 2. Storage */
      var storageState = StorageManager.init();

      /* 3. Settings (reads storage, populates UI) */
      SettingsManager.init();

      /* 4. History */
      HistoryManager.init('');

      /* 5. Editor */
      EditorManager.init();
      EditorManager.initPaneResizer();
      EditorManager.initSidebarResizer();

      /* 6. Preview */
      PreviewManager.init();

      /* 7. File handler */
      FileHandler.init();

      /* 8. PDF generator */
      PDFGenerator.init();

      /* 9. Load content */
      loadInitialContent(storageState);

      /* 10. Session UI */
      initSessionUI();

      /* 11. Auto-save */
      StorageManager.startAutoSave(function() {
        return EditorManager.getValue();
      });

      /* 12. Save listeners */
      setupSaveListeners();

      /* 13. Settings profile buttons */
      setupSettingsButtons();

      /* 14. Update slot UI */
      updateSlotUI();

      /* 15. Force first render */
      PreviewManager.forceRender();

      console.log(
        '%c MD2PDF v' + VERSION + ' ready ',
        'background:#2563eb;color:#fff;padding:4px 8px;' +
        'border-radius:4px;font-weight:bold'
      );

    } catch(err) {
      console.error('App init error:', err);
      Utils.showToast(
        'Initialization error: ' + err.message + '. Check console.',
        'error',
        8000
      );
    }
  }

  /* ══════════════════════════════════════════
     LOAD INITIAL CONTENT
     ══════════════════════════════════════════ */

  function loadInitialContent(storageState) {
    var slot  = StorageManager.getCurrentSlot();
    var saved = StorageManager.loadSlot(slot);

    if (saved && saved.content) {
      EditorManager.setValue(saved.content);
      HistoryManager.init(saved.content);
      HistoryManager.markSaved();
      updateDocSlotIndicator(slot, saved.name);
      Utils.showToast('Restored: "' + saved.name + '"', 'info', 2500);
    } else {
      EditorManager.setValue(SAMPLE);
      HistoryManager.init(SAMPLE);
    }
  }

  /* ══════════════════════════════════════════
     SESSION UI
     ══════════════════════════════════════════ */

  function initSessionUI() {
    /* Slot buttons */
    document.querySelectorAll('.slot-btn').forEach(function(btn) {
      btn.addEventListener('click', function() {
        switchSlot(parseInt(btn.dataset.slot, 10));
      });
    });

    /* Save to slot */
    var saveBtn = document.getElementById('saveSessionBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function() {
        var slot = StorageManager.getCurrentSlot();
        StorageManager.manualSave(EditorManager.getValue(), slot);
        updateSlotUI();
      });
    }

    /* Load from slot */
    var loadBtn = document.getElementById('loadSessionBtn');
    if (loadBtn) {
      loadBtn.addEventListener('click', function() {
        var slot = StorageManager.getCurrentSlot();
        var data = StorageManager.loadSlot(slot);
        if (!data) {
          Utils.showToast('Slot ' + (slot + 1) + ' is empty', 'warning');
          return;
        }
        if (HistoryManager.isDirty()) {
          if (!confirm('Load slot? Unsaved changes will be lost.')) return;
        }
        EditorManager.setValue(data.content);
        HistoryManager.init(data.content);
        HistoryManager.markSaved();
        PreviewManager.forceRender();
        Utils.showToast('Loaded from Slot ' + (slot + 1), 'success');
      });
    }

    /* Clear slot */
    var clearBtn = document.getElementById('clearSlotBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function() {
        var slot = StorageManager.getCurrentSlot();
        if (!confirm('Clear Slot ' + (slot + 1) + '?')) return;
        StorageManager.clearSlot(slot);
        updateSlotUI();
        Utils.showToast('Slot ' + (slot + 1) + ' cleared', 'info');
      });
    }
  }

  /* ── Switch slot ── */
  function switchSlot(slotIndex) {
    var currentSlot = StorageManager.getCurrentSlot();

    /* Save current content */
    var val = EditorManager.getValue();
    if (val.trim()) {
      StorageManager.saveSlot(currentSlot, val);
    }

    StorageManager.setCurrentSlot(slotIndex);

    /* Update active button */
    document.querySelectorAll('.slot-btn').forEach(function(btn, i) {
      btn.classList.toggle('active', i === slotIndex);
    });

    var data = StorageManager.loadSlot(slotIndex);
    if (data) {
      EditorManager.setValue(data.content);
      HistoryManager.init(data.content);
      HistoryManager.markSaved();
      PreviewManager.forceRender();
      updateDocSlotIndicator(slotIndex, data.name);
      Utils.showToast('Slot ' + (slotIndex + 1) + ': "' + data.name + '"', 'info', 2000);
    } else {
      EditorManager.setValue('');
      HistoryManager.init('');
      updateDocSlotIndicator(slotIndex, 'Document ' + (slotIndex + 1));
      Utils.showToast('Switched to empty Slot ' + (slotIndex + 1), 'info', 2000);
    }

    updateSlotUI();
  }

  /* ── Update slot button UI ── */
  function updateSlotUI() {
    var currentSlot = StorageManager.getCurrentSlot();
    var slots       = StorageManager.getAllSlots();

    document.querySelectorAll('.slot-btn').forEach(function(btn, i) {
      var slot = slots[i];
      btn.classList.toggle('active',   i === currentSlot);
      btn.classList.toggle('has-data', slot && slot.hasData);

      if (slot && slot.hasData && slot.savedAt) {
        var d = new Date(slot.savedAt).toLocaleString();
        btn.title = slot.name + '\nSaved: ' + d + '\nWords: ' + slot.wordCount;
      } else {
        btn.title = 'Slot ' + (i + 1) + ' (empty)';
      }
    });
  }

  /* ── Update status bar slot indicator ── */
  function updateDocSlotIndicator(slot, name) {
    var el = document.getElementById('docSlotIndicator');
    if (!el) return;
    var label = 'Slot ' + (slot + 1);
    if (name) label += ' · ' + Utils.truncate(name, 18);
    el.textContent = label;
  }

  /* ══════════════════════════════════════════
     SAVE LISTENERS
     ══════════════════════════════════════════ */

  function setupSaveListeners() {
    /* Ctrl+S */
    document.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        StorageManager.manualSave(EditorManager.getValue());
        updateSlotUI();
      }
    });

    /* Auto-save callback */
    StorageManager.onChange(function(type, slot) {
      updateSlotUI();
    });
  }

  /* ══════════════════════════════════════════
     SETTINGS BUTTONS
     ══════════════════════════════════════════ */

  function setupSettingsButtons() {
    var exportBtn = document.getElementById('exportSettingsBtn');
    if (exportBtn) {
      exportBtn.addEventListener('click', function() {
        StorageManager.exportSettingsProfile(SettingsManager.getAll());
        Utils.showToast('Settings exported', 'success');
      });
    }

    var resetBtn = document.getElementById('resetSettingsBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        if (!confirm('Reset all settings to defaults?')) return;
        SettingsManager.resetToDefaults();
      });
    }
  }

  /* ══════════════════════════════════════════
     GLOBAL ERROR HANDLERS
     ══════════════════════════════════════════ */

  function setupErrorHandlers() {
    window.addEventListener('error', function(e) {
      console.error('Global error:', e.error || e.message);
      Utils.hideLoading();
    });
    window.addEventListener('unhandledrejection', function(e) {
      console.error('Unhandled rejection:', e.reason);
      Utils.hideLoading();
    });
  }

  /* ══════════════════════════════════════════
     START
     ══════════════════════════════════════════ */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function() {
      setupErrorHandlers();
      init();
    });
  } else {
    setupErrorHandlers();
    init();
  }

  return {
    VERSION:    VERSION,
    switchSlot: switchSlot,
    updateSlotUI: updateSlotUI
  };

})();