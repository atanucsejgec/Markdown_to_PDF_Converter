/* ═══════════════════════════════════════════════════════
   editor-manager.js — Editor, Toolbar, Shortcuts,
                        Line Numbers, Find & Replace
   ═══════════════════════════════════════════════════════ */

'use strict';

var EditorManager = (function () {

  var editor      = null;
  var lineNumbers = null;
  var cursorPosEl = null;
  var wordCountEl = null;
  var charCountEl = null;
  var readTimeEl  = null;

  /* Find & Replace state */
  var FR = { matches: [], current: -1 };

  /* ══════════════════════════════════════════
     INIT
     ══════════════════════════════════════════ */

  function init() {
    editor      = document.getElementById('mdEditor');
    lineNumbers = document.getElementById('lineNumbers');
    cursorPosEl = document.getElementById('cursorPos');
    wordCountEl = document.getElementById('wordCount');
    charCountEl = document.getElementById('charCount');
    readTimeEl  = document.getElementById('readTime');

    if (!editor) {
      console.error('EditorManager: #mdEditor not found');
      return;
    }

    attachEditorEvents();
    attachToolbarButtons();
    attachKeyboardShortcuts();
    attachFindReplace();
    attachViewToggle();
    attachSidebarToggle();
    attachClearBtn();

    updateLineNumbers();
    updateStatusBar();
  }

  /* ══════════════════════════════════════════
     EDITOR EVENTS
     ══════════════════════════════════════════ */

  function attachEditorEvents() {
    var recordHistory = Utils.debounce(function () {
      HistoryManager.record(
        editor.value,
        editor.selectionStart,
        editor.selectionEnd
      );
    }, 400);

    editor.addEventListener('input', function () {
      updateLineNumbers();
      updateStatusBar();
      recordHistory();
    });

    editor.addEventListener('keyup',  updateCursorPos);
    editor.addEventListener('click',  updateCursorPos);

    editor.addEventListener('keydown', function (e) {
      /* Tab → 2 spaces */
      if (e.key === 'Tab') {
        e.preventDefault();
        document.execCommand('insertText', false, '  ');
        return;
      }
      /* Enter → auto-list continue */
      if (e.key === 'Enter') {
        handleAutoList(e);
        return;
      }
    });

    /* Sync line numbers scroll */
    editor.addEventListener('scroll', function () {
      if (lineNumbers) lineNumbers.scrollTop = editor.scrollTop;
    });
  }

  /* ── Auto-continue lists ── */
  function handleAutoList(e) {
    var pos      = editor.selectionStart;
    var text     = editor.value;
    var lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    var line      = text.substring(lineStart, pos);

    var ulMatch   = line.match(/^(\s*)([-*+])\s+/);
    var olMatch   = line.match(/^(\s*)(\d+)\.\s+/);
    var taskMatch = line.match(/^(\s*[-*+])\s+\[[ x]\]\s+/i);

    if (taskMatch) {
      e.preventDefault();
      document.execCommand('insertText', false, '\n' + taskMatch[1] + ' [ ] ');
      return;
    }
    if (ulMatch) {
      if (line.trim() === ulMatch[2]) {
        e.preventDefault();
        editor.setSelectionRange(lineStart, pos);
        document.execCommand('insertText', false, '');
        return;
      }
      e.preventDefault();
      document.execCommand('insertText', false,
        '\n' + ulMatch[1] + ulMatch[2] + ' ');
      return;
    }
    if (olMatch) {
      if (line.trim() === olMatch[2] + '.') {
        e.preventDefault();
        editor.setSelectionRange(lineStart, pos);
        document.execCommand('insertText', false, '');
        return;
      }
      e.preventDefault();
      document.execCommand('insertText', false,
        '\n' + olMatch[1] + (parseInt(olMatch[2], 10) + 1) + '. ');
      return;
    }
  }

  /* ══════════════════════════════════════════
     LINE NUMBERS
     ══════════════════════════════════════════ */

  function updateLineNumbers() {
    if (!lineNumbers || !editor) return;
    var lines = editor.value.split('\n');
    var count = lines.length;

    if (lineNumbers.children.length === count) return;

    var frag = document.createDocumentFragment();
    for (var i = 1; i <= count; i++) {
      var span = document.createElement('span');
      span.textContent = i;
      frag.appendChild(span);
    }
    lineNumbers.innerHTML = '';
    lineNumbers.appendChild(frag);
  }

  /* ══════════════════════════════════════════
     STATUS BAR
     ══════════════════════════════════════════ */

  function updateStatusBar() {
    var text = editor ? editor.value : '';
    if (wordCountEl) wordCountEl.textContent = Utils.countWords(text)  + ' words';
    if (charCountEl) charCountEl.textContent = text.length             + ' chars';
    if (readTimeEl)  readTimeEl.textContent  = Utils.readingTime(text) + ' read';
  }

  function updateCursorPos() {
    if (!editor || !cursorPosEl) return;
    var pos = Utils.getCursorPos(editor);
    cursorPosEl.textContent = 'Ln ' + pos.line + ', Col ' + pos.col;
    updateLineNumbers();
  }

  /* ══════════════════════════════════════════
     TOOLBAR
     ══════════════════════════════════════════ */

  function attachToolbarButtons() {
    document.querySelectorAll('.tool-btn[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.dataset.action;
        runAction(action);
        if (editor) editor.focus();
      });
    });
  }

  function runAction(action) {
    switch (action) {
      case 'bold':          wrap('**', '**', 'bold text');         break;
      case 'italic':        wrap('*', '*', 'italic text');         break;
      case 'strikethrough': wrap('~~', '~~', 'strikethrough');     break;
      case 'underline':     wrap('<u>', '</u>', 'underlined');      break;
      case 'highlight':     wrap('==', '==', 'highlighted');       break;
      case 'h1':            prependLine('# ');                     break;
      case 'h2':            prependLine('## ');                    break;
      case 'h3':            prependLine('### ');                   break;
      case 'ul':            prependLine('- ');                     break;
      case 'ol':            prependLine('1. ');                    break;
      case 'task':          prependLine('- [ ] ');                 break;
      case 'blockquote':    prependLine('> ');                     break;
      case 'inlineCode':    wrap('`', '`', 'code');                break;
      case 'codeBlock':     insertCodeBlock();                     break;
      case 'math':          wrap('$', '$', 'expression');          break;
      case 'link':          insertLink();                          break;
      case 'image':         insertImage();                         break;
      case 'table':         insertTable();                         break;
      case 'hr':            insertRaw('\n---\n');                  break;
      case 'toc':           insertRaw('[TOC]\n');                  break;
      case 'undo':          HistoryManager.undo(editor);           break;
      case 'redo':          HistoryManager.redo(editor);           break;
      case 'findReplace':   toggleFindReplace();                   break;
      case 'fullscreen':    toggleFullscreen();                    break;
    }
  }

  /* ── Wrap selection ── */
  function wrap(before, after, placeholder) {
    Utils.insertAtCursor(editor, before, after, placeholder || 'text');
  }

  /* ── Prepend to current line ── */
  function prependLine(prefix) {
    if (!editor) return;
    var pos       = editor.selectionStart;
    var text      = editor.value;
    var lineStart = text.lastIndexOf('\n', pos - 1) + 1;
    editor.setSelectionRange(lineStart, lineStart);
    document.execCommand('insertText', false, prefix);
  }

  /* ── Insert code block ── */
  function insertCodeBlock() {
    var lang = prompt('Language (e.g. javascript, python):', '') || '';
    var sel  = Utils.getSelection(editor);
    var code = sel.hasSelection ? sel.text : 'your code here';
    Utils.insertAtCursor(editor, '```' + lang + '\n', '\n```', code);
  }

  /* ── Insert link ── */
  function insertLink() {
    var sel  = Utils.getSelection(editor);
    var text = sel.hasSelection ? sel.text : 'link text';
    var url  = prompt('Enter URL:', 'https://') || 'https://';
    Utils.insertAtCursor(editor, '[', '](' + url + ')', text);
  }

  /* ── Insert image ── */
  function insertImage() {
    var url = prompt('Enter image URL:', 'https://') || '';
    var alt = prompt('Alt text:', 'image') || 'image';
    if (!url) return;
    document.execCommand('insertText', false, '![' + alt + '](' + url + ')');
  }

  /* ── Insert table ── */
  function insertTable() {
    var rows = parseInt(prompt('Rows:', '3'), 10) || 3;
    var cols = parseInt(prompt('Columns:', '3'), 10) || 3;
    var i, j;

    var header  = '|';
    var divider = '|';
    var row     = '|';
    for (i = 0; i < cols; i++) {
      header  += ' Header |';
      divider += ' --- |';
      row     += ' Cell |';
    }

    var table = header + '\n' + divider;
    for (j = 0; j < rows - 1; j++) {
      table += '\n' + row;
    }
    insertRaw('\n' + table + '\n');
  }

  /* ── Insert raw text ── */
  function insertRaw(text) {
    if (!editor) return;
    editor.focus();
    document.execCommand('insertText', false, text);
  }

  /* ══════════════════════════════════════════
     KEYBOARD SHORTCUTS
     ══════════════════════════════════════════ */

  function attachKeyboardShortcuts() {
    document.addEventListener('keydown', function (e) {
      var ctrl = e.ctrlKey || e.metaKey;
      if (!ctrl) return;

      switch (e.key.toLowerCase()) {
        case 'b':
          e.preventDefault(); runAction('bold');        break;
        case 'i':
          e.preventDefault(); runAction('italic');      break;
        case 'u':
          e.preventDefault(); runAction('underline');   break;
        case 'k':
          e.preventDefault(); runAction('link');        break;
        case 'z':
          if (!e.shiftKey) {
            e.preventDefault();
            HistoryManager.undo(editor);
          } else {
            e.preventDefault();
            HistoryManager.redo(editor);
          }
          break;
        case 'y':
          e.preventDefault(); HistoryManager.redo(editor); break;
        case 'h':
          e.preventDefault(); toggleFindReplace();     break;
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'F11') {
        e.preventDefault(); toggleFullscreen();
      }
      if (e.key === 'Escape') {
        closeFindReplace();
        if (document.body.classList.contains('fullscreen-editor')) {
          toggleFullscreen();
        }
      }
    });
  }

  /* ══════════════════════════════════════════
     FIND & REPLACE
     ══════════════════════════════════════════ */

  function attachFindReplace() {
    var findInput    = document.getElementById('findInput');
    var prevBtn      = document.getElementById('findPrevBtn');
    var nextBtn      = document.getElementById('findNextBtn');
    var replInput    = document.getElementById('replaceInput');
    var replOneBtn   = document.getElementById('replaceOneBtn');
    var replAllBtn   = document.getElementById('replaceAllBtn');
    var closeBtn     = document.getElementById('findReplaceClose');

    var doSearch = Utils.debounce(performSearch, 200);

    if (findInput) {
      findInput.addEventListener('input', doSearch);
      findInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.shiftKey ? goToPrev() : goToNext();
        }
      });
    }

    var caseCb  = document.getElementById('frCaseSensitive');
    var wordCb  = document.getElementById('frWholeWord');
    var regexCb = document.getElementById('frRegex');
    if (caseCb)  caseCb.addEventListener('change',  doSearch);
    if (wordCb)  wordCb.addEventListener('change',  doSearch);
    if (regexCb) regexCb.addEventListener('change', doSearch);

    if (prevBtn)    prevBtn.addEventListener('click',   goToPrev);
    if (nextBtn)    nextBtn.addEventListener('click',   goToNext);
    if (replOneBtn) replOneBtn.addEventListener('click', replaceOne);
    if (replAllBtn) replAllBtn.addEventListener('click', replaceAll);
    if (closeBtn)   closeBtn.addEventListener('click',  closeFindReplace);
  }

  function toggleFindReplace() {
    var bar = document.getElementById('findReplaceBar');
    if (!bar) return;
    var visible = bar.classList.contains('visible');
    if (visible) {
      closeFindReplace();
    } else {
      bar.classList.add('visible');
      var fi = document.getElementById('findInput');
      if (fi) { fi.focus(); fi.select(); }
    }
  }

  function closeFindReplace() {
    var bar = document.getElementById('findReplaceBar');
    if (bar) bar.classList.remove('visible');
    FR.matches = [];
    FR.current = -1;
  }

  function performSearch() {
    var findInput = document.getElementById('findInput');
    var countEl   = document.getElementById('findCount');
    var query     = findInput ? findInput.value : '';
    FR.matches    = [];
    FR.current    = -1;

    if (!query || !editor) {
      if (countEl) countEl.textContent = '0/0';
      return;
    }

    var caseSensitive = document.getElementById('frCaseSensitive');
    var wholeWord     = document.getElementById('frWholeWord');
    var useRegex      = document.getElementById('frRegex');
    var cs  = caseSensitive && caseSensitive.checked;
    var ww  = wholeWord     && wholeWord.checked;
    var rx  = useRegex      && useRegex.checked;

    var pattern = rx
      ? query
      : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (ww) pattern = '\\b' + pattern + '\\b';

    var regex;
    try {
      regex = new RegExp(pattern, cs ? 'g' : 'gi');
    } catch (e) {
      if (countEl) countEl.textContent = 'ERR';
      return;
    }

    var text  = editor.value;
    var match;
    while ((match = regex.exec(text)) !== null) {
      FR.matches.push({ start: match.index, end: match.index + match[0].length });
      if (FR.matches.length > 5000) break;
    }

    if (countEl) {
      countEl.textContent = FR.matches.length > 0
        ? '1/' + FR.matches.length : '0/0';
    }

    if (FR.matches.length > 0) {
      FR.current = 0;
      highlightMatch(0);
    }
  }

  function goToNext() {
    if (!FR.matches.length) return;
    FR.current = (FR.current + 1) % FR.matches.length;
    highlightMatch(FR.current);
  }

  function goToPrev() {
    if (!FR.matches.length) return;
    FR.current = (FR.current - 1 + FR.matches.length) % FR.matches.length;
    highlightMatch(FR.current);
  }

  function highlightMatch(index) {
    var match   = FR.matches[index];
    var countEl = document.getElementById('findCount');
    if (!match || !editor) return;
    editor.focus();
    editor.setSelectionRange(match.start, match.end);
    var lineH = parseInt(window.getComputedStyle(editor).lineHeight, 10) || 20;
    var before = editor.value.substring(0, match.start).split('\n');
    editor.scrollTop = Math.max(0, (before.length - 3) * lineH);
    if (countEl) countEl.textContent = (index + 1) + '/' + FR.matches.length;
  }

  function replaceOne() {
    if (!FR.matches.length || FR.current < 0) return;
    var replInput = document.getElementById('replaceInput');
    var replText  = replInput ? replInput.value : '';
    var match     = FR.matches[FR.current];
    editor.focus();
    editor.setSelectionRange(match.start, match.end);
    document.execCommand('insertText', false, replText);
    performSearch();
  }

  function replaceAll() {
    if (!FR.matches.length) return;
    var replInput = document.getElementById('replaceInput');
    var findInput = document.getElementById('findInput');
    var replText  = replInput ? replInput.value : '';
    var query     = findInput ? findInput.value : '';
    if (!query) return;

    var caseSensitive = document.getElementById('frCaseSensitive');
    var wholeWord     = document.getElementById('frWholeWord');
    var useRegex      = document.getElementById('frRegex');
    var cs  = caseSensitive && caseSensitive.checked;
    var ww  = wholeWord     && wholeWord.checked;
    var rx  = useRegex      && useRegex.checked;

    var pattern = rx
      ? query
      : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (ww) pattern = '\\b' + pattern + '\\b';

    try {
      var regex   = new RegExp(pattern, cs ? 'g' : 'gi');
      var count   = FR.matches.length;
      var newText = editor.value.replace(regex, replText);
      editor.value = newText;
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      HistoryManager.record(newText, 0, 0);
      FR.matches = [];
      FR.current = -1;
      var countEl = document.getElementById('findCount');
      if (countEl) countEl.textContent = '0/0';
      Utils.showToast('Replaced ' + count + ' occurrence(s)', 'success');
    } catch (e) {
      Utils.showToast('Invalid search pattern', 'error');
    }
  }

  /* ══════════════════════════════════════════
     VIEW TOGGLE
     ══════════════════════════════════════════ */

  function attachViewToggle() {
    document.querySelectorAll('.view-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        document.querySelectorAll('.view-btn').forEach(function (b) {
          b.classList.remove('active');
        });
        btn.classList.add('active');

        var view = btn.dataset.view;
        document.body.classList.remove(
          'view-editor', 'view-preview', 'view-split'
        );
        if (view !== 'split') {
          document.body.classList.add('view-' + view);
        }
      });
    });
  }

  /* ══════════════════════════════════════════
     SIDEBAR TOGGLE
     ══════════════════════════════════════════ */

  function attachSidebarToggle() {
    var btn = document.getElementById('sidebarToggleBtn');
    if (btn) {
      btn.addEventListener('click', function () {
        document.body.classList.toggle('sidebar-hidden');
        var hidden = document.body.classList.contains('sidebar-hidden');
        Utils.lsSet('md2pdf_sidebar_hidden', hidden);
      });
    }
    var wasHidden = Utils.lsGet('md2pdf_sidebar_hidden', false);
    if (wasHidden) document.body.classList.add('sidebar-hidden');
  }

  /* ══════════════════════════════════════════
     FULLSCREEN
     ══════════════════════════════════════════ */

  function toggleFullscreen() {
    document.body.classList.toggle('fullscreen-editor');
  }

  /* ══════════════════════════════════════════
     CLEAR BUTTON
     ══════════════════════════════════════════ */

  function attachClearBtn() {
    var btn = document.getElementById('clearEditorBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!editor || !editor.value) return;
      if (!confirm('Clear the editor?')) return;
      HistoryManager.record(editor.value, 0, 0);
      editor.value = '';
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      editor.focus();
      Utils.showToast('Editor cleared', 'info', 2000);
    });
  }

  /* ══════════════════════════════════════════
     PANE RESIZER
     ══════════════════════════════════════════ */

  function initPaneResizer() {
    var resizer     = document.getElementById('paneResizer');
    var workspace   = document.getElementById('workspace');
    var editorPane  = document.getElementById('editorPane');
    var previewPane = document.getElementById('previewPane');
    if (!resizer || !workspace || !editorPane || !previewPane) return;

    var dragging = false;
    var startX   = 0;
    var startW   = 0;

    resizer.addEventListener('mousedown', function (e) {
      dragging = true;
      startX   = e.clientX;
      startW   = editorPane.getBoundingClientRect().width;
      resizer.classList.add('dragging');
      document.body.style.cursor     = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', Utils.throttle(function (e) {
      if (!dragging) return;
      var total   = workspace.getBoundingClientRect().width;
      var delta   = e.clientX - startX;
      var newW    = Utils.clamp(startW + delta, 200, total - 200);
      var pct     = (newW / total) * 100;
      editorPane.style.flex  = '0 0 ' + pct + '%';
      previewPane.style.flex = '0 0 ' + (100 - pct) + '%';
    }, 16));

    document.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      resizer.classList.remove('dragging');
      document.body.style.cursor     = '';
      document.body.style.userSelect = '';
    });
  }

  /* ══════════════════════════════════════════
     SIDEBAR RESIZER
     ══════════════════════════════════════════ */

  function initSidebarResizer() {
    var resizer = document.getElementById('sidebarResizer');
    var sidebar = document.getElementById('sidebar');
    if (!resizer || !sidebar) return;

    var dragging = false;
    var startX   = 0;
    var startW   = 0;

    resizer.addEventListener('mousedown', function (e) {
      dragging = true;
      startX   = e.clientX;
      startW   = sidebar.getBoundingClientRect().width;
      document.body.style.cursor     = 'col-resize';
      document.body.style.userSelect = 'none';
    });

    document.addEventListener('mousemove', Utils.throttle(function (e) {
      if (!dragging) return;
      var delta = startX - e.clientX;
      var newW  = Utils.clamp(startW + delta, 220, 500);
      sidebar.style.width = newW + 'px';
      document.documentElement.style.setProperty('--sidebar-width', newW + 'px');
    }, 16));

    document.addEventListener('mouseup', function () {
      if (!dragging) return;
      dragging = false;
      document.body.style.cursor     = '';
      document.body.style.userSelect = '';
    });
  }

  /* ══════════════════════════════════════════
     GET / SET VALUE
     ══════════════════════════════════════════ */

  function getValue() {
    return editor ? editor.value : '';
  }

  function setValue(text) {
    if (!editor) return;
    editor.value = text;
    editor.dispatchEvent(new Event('input', { bubbles: true }));
    updateLineNumbers();
    updateStatusBar();
    try { editor.setSelectionRange(0, 0); } catch(e) {}
    editor.scrollTop = 0;
  }

  return {
    init:             init,
    getValue:         getValue,
    setValue:         setValue,
    insertRaw:        insertRaw,
    updateLineNumbers:updateLineNumbers,
    updateStatusBar:  updateStatusBar,
    updateCursorPos:  updateCursorPos,
    toggleFindReplace:toggleFindReplace,
    closeFindReplace: closeFindReplace,
    toggleFullscreen: toggleFullscreen,
    initPaneResizer:  initPaneResizer,
    initSidebarResizer: initSidebarResizer
  };

}());