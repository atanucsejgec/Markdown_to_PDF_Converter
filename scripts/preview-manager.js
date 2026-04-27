/* ═══════════════════════════════════════════════════════
   preview-manager.js — Live Preview & Scroll Sync
   ═══════════════════════════════════════════════════════ */

'use strict';

var PreviewManager = (function () {

  var editor         = null;
  var previewContent = null;
  var previewWrapper = null;
  var tocContainer   = null;
  var syncEnabled    = true;
  var scrollingEd    = false;
  var scrollingPr    = false;

  var debouncedRender = null;

  /* ══════════════════════════════════════════
     INIT
     ══════════════════════════════════════════ */

  function init() {
    editor         = document.getElementById('mdEditor');
    previewContent = document.getElementById('previewContent');
    previewWrapper = document.getElementById('previewWrapper');
    tocContainer   = document.getElementById('tocContainer');

    if (!editor || !previewContent) {
      console.error('PreviewManager: required elements not found');
      return;
    }

    debouncedRender = Utils.debounce(render, 250);

    editor.addEventListener('input', function () {
      debouncedRender();
    });

    var syncToggle = document.getElementById('syncScrollToggle');
    if (syncToggle) {
      syncToggle.addEventListener('change', function (e) {
        syncEnabled = e.target.checked;
      });
    }

    /* Listen to TOC setting */
    SettingsManager.on('tocChanged', function () {
      render();
    });

    attachScrollSync();

    if (editor.value) render();
  }

  /* ══════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════ */

  function render() {
    if (!editor || !previewContent) return;

    var raw = editor.value;

    if (!raw.trim()) {
      previewContent.innerHTML =
        '<div class="empty-preview"><p>Your preview will appear here</p></div>';
      if (tocContainer) tocContainer.style.display = 'none';
      return;
    }

    var settings = SettingsManager.getAll();

    var html = MarkdownParser.parse(raw, {
      removeExtraSpaces: settings.removeExtraSpaces,
      removeExtraLines:  settings.removeExtraLines
    });

    /* Save scroll ratio */
    var ratio = 0;
    if (previewWrapper && previewWrapper.scrollHeight > previewWrapper.clientHeight) {
      ratio = previewWrapper.scrollTop /
              (previewWrapper.scrollHeight - previewWrapper.clientHeight);
    }

    previewContent.innerHTML = html;

    /* TOC */
    renderTOC(raw, settings.includeTOC);

    /* Syntax highlighting */
    MarkdownParser.highlightCode(previewContent);

    /* Copy buttons */
    MarkdownParser.attachCopyButtons(previewContent);

    /* KaTeX auto-render */
    renderMath(previewContent);

    /* Re-apply styles */
    SettingsManager.applyAll();

    /* Restore scroll */
    if (previewWrapper && ratio > 0) {
      previewWrapper.scrollTop =
        ratio * (previewWrapper.scrollHeight - previewWrapper.clientHeight);
    }
  }

  /* ══════════════════════════════════════════
     TOC
     ══════════════════════════════════════════ */

  function renderTOC(src, enabled) {
    if (!tocContainer) return;

    if (!enabled) {
      tocContainer.style.display = 'none';
      tocContainer.innerHTML     = '';
      return;
    }

    var headings = MarkdownParser.extractHeadings(src);
    if (!headings.length) {
      tocContainer.style.display = 'none';
      return;
    }

    tocContainer.innerHTML     = buildTOCHtml(headings);
    tocContainer.style.display = 'block';

    tocContainer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        var id = link.getAttribute('href').slice(1);
        var el = previewContent.querySelector('#' + Utils.cssEscape(id));
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  function buildTOCHtml(headings) {
    var html = '<h4>📋 Table of Contents</h4><ol>';
    headings.forEach(function (h) {
      html += '<li style="padding-left:' + ((h.level - 1) * 12) + 'px">' +
              '<a href="#' + h.id + '">' + Utils.escapeHtml(h.text) + '</a>' +
              '</li>';
    });
    return html + '</ol>';
  }

  /* ══════════════════════════════════════════
     KATEX
     ══════════════════════════════════════════ */

  function renderMath(container) {
    if (typeof renderMathInElement === 'undefined') return;
    try {
      renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true  },
          { left: '$',  right: '$',  display: false  }
        ],
        throwOnError: false,
        strict:       false
      });
    } catch (e) { /* ignore */ }
  }

  /* ══════════════════════════════════════════
     SCROLL SYNC
     ══════════════════════════════════════════ */

  function attachScrollSync() {
    if (!editor || !previewWrapper) return;

    editor.addEventListener('scroll', Utils.throttle(function () {
      if (!syncEnabled || scrollingPr) return;
      scrollingEd = true;
      var ratio = editor.scrollTop /
                  Math.max(1, editor.scrollHeight - editor.clientHeight);
      previewWrapper.scrollTop =
        ratio * (previewWrapper.scrollHeight - previewWrapper.clientHeight);
      setTimeout(function () { scrollingEd = false; }, 100);
    }, 50));

    previewWrapper.addEventListener('scroll', Utils.throttle(function () {
      if (!syncEnabled || scrollingEd) return;
      scrollingPr = true;
      var ratio = previewWrapper.scrollTop /
                  Math.max(1, previewWrapper.scrollHeight - previewWrapper.clientHeight);
      editor.scrollTop =
        ratio * (editor.scrollHeight - editor.clientHeight);
      setTimeout(function () { scrollingPr = false; }, 100);
    }, 50));
  }

  /* ══════════════════════════════════════════
     BUILD EXPORT HTML
     ══════════════════════════════════════════ */

  function buildExportHTML(settings) {
    var raw = editor ? editor.value : '';

    if (settings.removeExtraSpaces) raw = Utils.removeExtraSpaces(raw);
    if (settings.removeExtraLines)  raw = Utils.removeExtraBlankLines(raw);

    var body = MarkdownParser.parse(raw, settings);

    var tocHtml = '';
    if (settings.includeTOC) {
      var headings = MarkdownParser.extractHeadings(raw);
      if (headings.length) tocHtml = buildTOCHtml(headings);
    }

    var basePx = Utils.ptToPx(settings.baseSize);
    var scale  = parseFloat(settings.headingScale) || 1.25;
    var h1, h2, h3, h4, h5, h6;

    if (settings.sizeMode === 'uniform') {
      h1 = h2 = h3 = h4 = h5 = h6 = basePx;
    } else if (settings.sizeMode === 'scaled') {
      h1 = basePx * Math.pow(scale, 5);
      h2 = basePx * Math.pow(scale, 4);
      h3 = basePx * Math.pow(scale, 3);
      h4 = basePx * Math.pow(scale, 2);
      h5 = basePx * scale;
      h6 = basePx;
    } else {
      h1 = Utils.ptToPx(settings.h1Size);
      h2 = Utils.ptToPx(settings.h2Size);
      h3 = Utils.ptToPx(settings.h3Size);
      h4 = h3 * 0.9; h5 = h3 * 0.8; h6 = h3 * 0.75;
    }

    var dims = SettingsManager.getPaperDimensions();
    var marginStr = settings.marginTop + 'cm ' +
                    settings.marginRight + 'cm ' +
                    settings.marginBottom + 'cm ' +
                    settings.marginLeft + 'cm';

    var watermarkHtml = '';
    if (settings.watermarkText) {
      watermarkHtml =
        '<div style="position:fixed;top:50%;left:50%;' +
        'transform:translate(-50%,-50%) rotate(-35deg);' +
        'font-size:72px;font-weight:900;pointer-events:none;' +
        'color:rgba(0,0,0,' + settings.watermarkOpacity + ');' +
        'user-select:none;white-space:nowrap;z-index:0;">' +
        Utils.escapeHtml(settings.watermarkText) + '</div>';
    }

    var columnCSS = settings.columns !== '1'
      ? 'column-count:' + settings.columns + ';column-gap:' + settings.columnGap + 'cm;'
      : '';

    var headerHtml = settings.headerText
      ? '<div class="pg-header">' + Utils.escapeHtml(settings.headerText) + '</div>'
      : '';
    var footerHtml = settings.footerText
      ? '<div class="pg-footer">' + Utils.escapeHtml(settings.footerText) + '</div>'
      : '';

    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n' +
      '<meta charset="UTF-8">\n' +
      '<title>' + Utils.escapeHtml(settings.pdfTitle || settings.filename || 'Document') + '</title>\n' +
      '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/themes/prism-tomorrow.min.css">\n' +
      '<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">\n' +
      '<style>\n' +
      '*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}\n' +
      '@page{size:' + dims.width + 'mm ' + dims.height + 'mm;margin:' + marginStr + '}\n' +
      'body{font-family:' + settings.fontFamily + ';font-size:' + basePx.toFixed(1) + 'px;' +
        'line-height:' + settings.lineHeight + ';color:' + settings.textColor + ';' +
        'background:' + settings.bgColor + ';' +
        'letter-spacing:' + settings.letterSpacing + 'em;' +
        'word-spacing:' + settings.wordSpacing + 'em;' +
        'font-weight:' + settings.fontWeight + ';' +
        'text-align:' + settings.textAlign + ';' + columnCSS + '}\n' +
      '.pg-header{text-align:center;font-size:0.85em;color:#666;' +
        'border-bottom:1px solid #eee;padding-bottom:8px;margin-bottom:16px}\n' +
      '.pg-footer{text-align:center;font-size:0.85em;color:#666;' +
        'border-top:1px solid #eee;padding-top:8px;margin-top:16px}\n' +
      'h1,h2,h3,h4,h5,h6{color:' + settings.headingColor + ';font-weight:700;' +
        'line-height:1.3;margin-top:1.4em;margin-bottom:0.5em;page-break-after:avoid}\n' +
      'h1{font-size:' + h1.toFixed(1) + 'px;border-bottom:2px solid #eee;padding-bottom:.3em}\n' +
      'h2{font-size:' + h2.toFixed(1) + 'px;border-bottom:1px solid #eee;padding-bottom:.2em}\n' +
      'h3{font-size:' + h3.toFixed(1) + 'px}\n' +
      'h4{font-size:' + h4.toFixed(1) + 'px}\n' +
      'h5{font-size:' + h5.toFixed(1) + 'px}\n' +
      'h6{font-size:' + h6.toFixed(1) + 'px;color:#666}\n' +
      'p{margin-bottom:' + settings.paraSpacing + 'em;' +
        (settings.firstLineIndent ? 'text-indent:1.5em;' : '') + '}\n' +
      'a{color:' + settings.linkColor + ';text-decoration:underline}\n' +
      'strong{font-weight:700}em{font-style:italic}\n' +
      'del{text-decoration:line-through}mark{background:' + settings.highlightColor + ';padding:0 2px;border-radius:2px}\n' +
      'code{background:#f1f5f9;padding:1px 5px;border-radius:4px;' +
        'font-family:monospace;font-size:.88em;border:1px solid #e2e8f0}\n' +
      'pre{background:#1e1e1e;border-radius:8px;padding:16px;' +
        'overflow-x:auto;margin:1em 0;page-break-inside:avoid}\n' +
      'pre code{background:none;border:none;padding:0;color:#d4d4d4;font-size:.9em}\n' +
      'blockquote{border-left:4px solid ' + settings.accentColor + ';' +
        'background:#f8fafc;margin:1em 0;padding:10px 16px;' +
        'font-style:italic;color:#64748b}\n' +
      'hr{border:none;border-top:2px solid #e2e8f0;margin:1.5em 0}\n' +
      'ul,ol{margin:.5em 0 1em 1.5em}li{margin:.3em 0;line-height:1.7}\n' +
      'ul.task-list{list-style:none;margin-left:.5em}\n' +
      '.task-item{display:flex;align-items:flex-start;gap:8px}\n' +
      'table{width:100%;border-collapse:collapse;margin:1em 0;font-size:.93em;page-break-inside:avoid}\n' +
      'th{background:#f1f5f9;font-weight:700;padding:9px 12px;border:1px solid #e2e8f0;text-align:left}\n' +
      'td{padding:8px 12px;border:1px solid #e2e8f0}\n' +
      'tr:nth-child(even){background:#f8fafc}\n' +
      'img{max-width:100%;height:auto;border-radius:4px}\n' +
      '.toc-block{background:#f8fafc;border:1px solid #e2e8f0;' +
        'border-radius:8px;padding:16px;margin-bottom:24px;page-break-inside:avoid}\n' +
      '.footnotes{margin-top:2em;border-top:1px solid #e2e8f0;' +
        'padding-top:1em;font-size:.9em;color:#64748b}\n' +
      '.math-block{overflow-x:auto;margin:1em 0;text-align:center}\n' +
      '.code-copy-btn,.heading-anchor,.code-lang-badge{display:none}\n' +
      '@media print{body{print-color-adjust:exact;-webkit-print-color-adjust:exact}' +
        'pre,table{page-break-inside:avoid}h1,h2,h3{page-break-after:avoid}}\n' +
      '</style>\n</head>\n<body>\n' +
      watermarkHtml +
      headerHtml +
      (tocHtml ? '<nav class="toc-block">' + tocHtml + '</nav>\n' : '') +
      '<div style="position:relative;z-index:1">\n' + body + '\n</div>\n' +
      footerHtml +
      '<script src="https://cdnjs.cloudflare.com/ajax/libs/prism/1.29.0/prism.min.js"><\/script>\n' +
      '</body>\n</html>';
  }

  function getRenderedHTML() {
    return previewContent ? previewContent.innerHTML : '';
  }

  function forceRender() {
    render();
  }

  return {
    init:            init,
    render:          render,
    forceRender:     forceRender,
    getRenderedHTML: getRenderedHTML,
    buildExportHTML: buildExportHTML
  };

}());