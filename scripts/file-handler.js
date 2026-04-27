/* ═══════════════════════════════════════════════════════
   file-handler.js — Upload, Drag & Drop
   ═══════════════════════════════════════════════════════ */

'use strict';

var FileHandler = (function () {

  var ALLOWED_EXT  = ['.md', '.markdown', '.txt', '.mdown', '.mkd'];
  var MAX_SIZE     = 10 * 1024 * 1024; /* 10MB */
  var editor       = null;
  var dropOverlay  = null;
  var editorPane   = null;
  var dragCounter  = 0;

  /* ── Init ── */
  function init() {
    editor      = document.getElementById('mdEditor');
    dropOverlay = document.getElementById('dropOverlay');
    editorPane  = document.getElementById('editorPane');

    attachUploadButton();
    attachDragDrop();
    attachSettingsImport();
    attachPasteImage();
  }

  /* ── Upload button ── */
  function attachUploadButton() {
    var btn   = document.getElementById('uploadMdBtn');
    var input = document.getElementById('mdFileInput');
    if (!btn || !input) return;

    btn.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function (e) {
      var files = e.target.files;
      if (!files || !files.length) return;
      loadFile(files[0]);
      input.value = '';
    });
  }

  /* ── Drag & Drop ── */
  function attachDragDrop() {
    if (!editorPane) return;

    editorPane.addEventListener('dragenter', function (e) {
      e.preventDefault();
      dragCounter++;
      if (dragCounter === 1 && dropOverlay) {
        dropOverlay.classList.add('active');
      }
    });

    editorPane.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    });

    editorPane.addEventListener('dragleave', function () {
      dragCounter--;
      if (dragCounter === 0 && dropOverlay) {
        dropOverlay.classList.remove('active');
      }
    });

    editorPane.addEventListener('drop', function (e) {
      e.preventDefault();
      dragCounter = 0;
      if (dropOverlay) dropOverlay.classList.remove('active');

      var files   = e.dataTransfer ? Array.prototype.slice.call(e.dataTransfer.files) : [];
      var mdFiles = files.filter(function (f) { return isValidFile(f); });

      if (mdFiles.length === 0) {
        var text = e.dataTransfer ? e.dataTransfer.getData('text/plain') : '';
        if (text) { loadContent(text, 'Dropped Text'); return; }
        Utils.showToast('Please drop a .md or .txt file', 'warning');
        return;
      }
      loadFile(mdFiles[0]);
    });

    document.addEventListener('dragover',  function (e) { e.preventDefault(); });
    document.addEventListener('drop',      function (e) { e.preventDefault(); });
  }

  /* ── Load a file object ── */
  function loadFile(file) {
    if (!isValidFile(file)) {
      Utils.showToast('Invalid file. Allowed: ' + ALLOWED_EXT.join(', '), 'error');
      return;
    }
    if (file.size > MAX_SIZE) {
      Utils.showToast('File too large (max 10MB)', 'error');
      return;
    }

    Utils.showLoading('Loading file...');
    Utils.readFileAsText(file).then(function (content) {
      var name    = file.name.replace(/\.[^.]+$/, '');
      var fnInput = document.getElementById('filename');
      var ttInput = document.getElementById('pdfTitle');
      if (fnInput) fnInput.value = name;
      if (ttInput && !ttInput.value) ttInput.value = name;

      loadContent(content, file.name);
      Utils.hideLoading();
      Utils.showToast('Loaded: ' + file.name, 'success');
    }).catch(function (err) {
      Utils.hideLoading();
      Utils.showToast('Failed to load: ' + err.message, 'error');
    });
  }

  /* ── Load markdown content into editor ── */
  function loadContent(content, sourceName) {
    if (!editor) return;
    if (editor.value.trim() && editor.value !== content) {
      if (!confirm('Replace current content with "' + (sourceName || 'new content') + '"?')) return;
    }
    EditorManager.setValue(content);
    HistoryManager.init(content);
    PreviewManager.forceRender();
  }

  /* ── Settings import ── */
  function attachSettingsImport() {
    var btn   = document.getElementById('importSettingsBtn');
    var input = document.getElementById('settingsFileInput');
    if (!btn || !input) return;

    btn.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;

      StorageManager.importSettingsProfile(file).then(function (settings) {
        SettingsManager.resetToDefaults();
        Object.keys(settings).forEach(function (key) {
          SettingsManager.update(key, settings[key]);
        });
        SettingsManager.populateUI();
        SettingsManager.applyAll();
        Utils.showToast('Settings imported', 'success');
      }).catch(function (err) {
        Utils.showToast(err.message, 'error');
      });

      input.value = '';
    });
  }

  /* ── Paste image ── */
  function attachPasteImage() {
    if (!editor) return;
    editor.addEventListener('paste', function (e) {
      var items = e.clipboardData
        ? Array.prototype.slice.call(e.clipboardData.items)
        : [];
      var imgItem = null;
      for (var i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image/') === 0) {
          imgItem = items[i];
          break;
        }
      }
      if (!imgItem) return;
      e.preventDefault();

      var file = imgItem.getAsFile();
      if (!file) return;
      if (file.size > 2 * 1024 * 1024) {
        Utils.showToast('Pasted image too large (max 2MB)', 'warning');
        return;
      }

      Utils.showLoading('Processing image...');
      Utils.readFileAsDataURL(file).then(function (dataUrl) {
        document.execCommand('insertText', false, '![Pasted Image](' + dataUrl + ')');
        Utils.hideLoading();
        Utils.showToast('Image inserted', 'success', 2000);
      }).catch(function () {
        Utils.hideLoading();
        Utils.showToast('Failed to process image', 'error');
      });
    });
  }

  /* ── Validate file ── */
  function isValidFile(file) {
    if (!file || !file.name) return false;
    var ext = '.' + file.name.split('.').pop().toLowerCase();
    return ALLOWED_EXT.indexOf(ext) !== -1;
  }

  return {
    init:        init,
    loadFile:    loadFile,
    loadContent: loadContent,
    isValidFile: isValidFile
  };

}());