/* ═══════════════════════════════════════════════════════
   storage-manager.js — LocalStorage Save/Load/Auto-save
   ═══════════════════════════════════════════════════════ */

'use strict';

const StorageManager = (() => {

  var KEYS = {
    SETTINGS:    'md2pdf_settings',
    CURRENT_SLOT:'md2pdf_current_slot',
    SLOT_PREFIX: 'md2pdf_slot_'
  };

  var TOTAL_SLOTS         = 5;
  var AUTO_SAVE_INTERVAL  = 30000;
  var autoSaveTimer       = null;
  var currentSlot         = 0;
  var changeCallback      = null;

  /* ── Init ── */
  function init() {
    currentSlot = Utils.lsGet(KEYS.CURRENT_SLOT, 0);
    return {
      currentSlot: currentSlot,
      slots:       getAllSlots()
    };
  }

  /* ── Settings ── */
  function saveSettings(settings) {
    return Utils.lsSet(KEYS.SETTINGS, settings);
  }

  function loadSettings() {
    return Utils.lsGet(KEYS.SETTINGS, null);
  }

  /* ── Slots ── */
  function saveSlot(slotIndex, content, name) {
    name = name || ('Document ' + (slotIndex + 1));
    var data = {
      content:   content,
      name:      name,
      savedAt:   new Date().toISOString(),
      wordCount: Utils.countWords(content)
    };
    return Utils.lsSet(KEYS.SLOT_PREFIX + slotIndex, data);
  }

  function loadSlot(slotIndex) {
    return Utils.lsGet(KEYS.SLOT_PREFIX + slotIndex, null);
  }

  function clearSlot(slotIndex) {
    Utils.lsRemove(KEYS.SLOT_PREFIX + slotIndex);
  }

  function slotHasData(slotIndex) {
    return Utils.lsGet(KEYS.SLOT_PREFIX + slotIndex, null) !== null;
  }

  function getAllSlots() {
    var result = [];
    for (var i = 0; i < TOTAL_SLOTS; i++) {
      var data = loadSlot(i);
      result.push({
        index:     i,
        hasData:   data !== null,
        name:      data ? data.name : ('Document ' + (i + 1)),
        savedAt:   data ? data.savedAt : null,
        wordCount: data ? data.wordCount : 0
      });
    }
    return result;
  }

  /* ── Current slot ── */
  function setCurrentSlot(index) {
    currentSlot = Utils.clamp(index, 0, TOTAL_SLOTS - 1);
    Utils.lsSet(KEYS.CURRENT_SLOT, currentSlot);
  }

  function getCurrentSlot() {
    return currentSlot;
  }

  /* ── Auto-save ── */
  function startAutoSave(getContentFn) {
    stopAutoSave();
    autoSaveTimer = setInterval(function() {
      var content = getContentFn();
      performAutoSave(content);
    }, AUTO_SAVE_INTERVAL);
  }

  function stopAutoSave() {
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer);
      autoSaveTimer = null;
    }
  }

  function performAutoSave(content) {
    if (content === undefined || content === null) return false;
    updateSaveIndicator('saving');
    var slot = getCurrentSlot();
    var ok   = saveSlot(slot, content);
    updateSaveIndicator(ok ? 'saved' : 'error');
    if (ok && typeof changeCallback === 'function') {
      changeCallback('autosave', slot);
    }
    return ok;
  }

  function manualSave(content, slot) {
    if (slot === undefined || slot === null) slot = getCurrentSlot();
    updateSaveIndicator('saving');
    var ok = saveSlot(slot, content);
    if (ok) {
      updateSaveIndicator('saved');
      try { HistoryManager.markSaved(); } catch(e) {}
      Utils.showToast('Saved to Slot ' + (slot + 1), 'success');
    } else {
      updateSaveIndicator('error');
      Utils.showToast('Save failed — storage may be full', 'error');
    }
    return ok;
  }

  function updateSaveIndicator(state) {
    var dot  = document.querySelector('.status-dot');
    var text = document.getElementById('autoSaveText');
    var bar  = document.getElementById('autoSaveIndicator');

    if (state === 'saving') {
      if (dot)  dot.className = 'status-dot saving';
      if (text) text.textContent = 'Saving...';
      if (bar)  bar.textContent  = '⏳ Saving...';
    } else if (state === 'saved') {
      if (dot)  dot.className = 'status-dot';
      if (text) text.textContent = 'Auto-save on';
      if (bar)  bar.textContent  = '💾 Saved';
    } else {
      if (dot)  dot.className = 'status-dot error';
      if (text) text.textContent = 'Save failed';
      if (bar)  bar.textContent  = '❌ Error';
    }
  }

  /* ── Settings profile export/import ── */
  function exportSettingsProfile(settings) {
    var profile = {
      version:    '1.0.0',
      exportedAt: new Date().toISOString(),
      settings:   settings
    };
    Utils.downloadText(
      JSON.stringify(profile, null, 2),
      'md2pdf-settings-' + Utils.timestamp() + '.json',
      'application/json'
    );
  }

  function importSettingsProfile(file) {
    return Utils.readFileAsText(file).then(function(text) {
      var data = JSON.parse(text);
      if (!data.settings) throw new Error('Invalid settings file');
      return data.settings;
    });
  }

  /* ── onChange callback ── */
  function onChange(fn) {
    changeCallback = fn;
  }

  return {
    init:                  init,
    saveSettings:          saveSettings,
    loadSettings:          loadSettings,
    saveSlot:              saveSlot,
    loadSlot:              loadSlot,
    clearSlot:             clearSlot,
    slotHasData:           slotHasData,
    getAllSlots:            getAllSlots,
    setCurrentSlot:        setCurrentSlot,
    getCurrentSlot:        getCurrentSlot,
    startAutoSave:         startAutoSave,
    stopAutoSave:          stopAutoSave,
    performAutoSave:       performAutoSave,
    manualSave:            manualSave,
    updateSaveIndicator:   updateSaveIndicator,
    exportSettingsProfile: exportSettingsProfile,
    importSettingsProfile: importSettingsProfile,
    onChange:              onChange,
    TOTAL_SLOTS:           TOTAL_SLOTS
  };

})();