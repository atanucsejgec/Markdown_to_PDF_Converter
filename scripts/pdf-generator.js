/* ═══════════════════════════════════════════════════════
   pdf-generator.js — PDF, HTML Export, Copy HTML
   ═══════════════════════════════════════════════════════ */

'use strict';

var PDFGenerator = (function () {

  var QUALITY = { low: 1.0, medium: 0.85, high: 0.65 };
  var SCALE   = { low: 3,   medium: 2,    high: 1.5  };

  /* ── Init ── */
  function init() {
    var exportPdf  = document.getElementById('exportPdfBtn');
    var quickPdf   = document.getElementById('quickExportBtn');
    var exportHtml = document.getElementById('exportHtmlBtn');
    var copyHtml   = document.getElementById('copyHtmlBtn');

    if (exportPdf)  exportPdf.addEventListener('click',  exportPDF);
    if (quickPdf)   quickPdf.addEventListener('click',   exportPDF);
    if (exportHtml) exportHtml.addEventListener('click', exportHTML);
    if (copyHtml)   copyHtml.addEventListener('click',   copyHTMLFn);
  }

  /* ══════════════════════════════════════════
     EXPORT PDF
     ══════════════════════════════════════════ */

  function exportPDF() {
    var settings = SettingsManager.getAll();
    var content  = EditorManager.getValue();

    if (!content.trim()) {
      Utils.showToast('Editor is empty — nothing to export', 'warning');
      return;
    }

    if (typeof window.jspdf === 'undefined') {
      Utils.showToast('PDF library not loaded. Check your internet connection.', 'error');
      return;
    }

    Utils.showLoading('Preparing document...');
    Utils.setProgress(10);

    var htmlContent = PreviewManager.buildExportHTML(settings);

    Utils.setProgress(20);
    Utils.showLoading('Rendering...');

    createRenderFrame(htmlContent).then(function (iframe) {
      Utils.setProgress(40);
      Utils.showLoading('Capturing pages...');

      var dims    = SettingsManager.getPaperDimensions();
      var PX_MM   = 3.7795275591;
      var pageW   = dims.width  * PX_MM;
      var pageH   = dims.height * PX_MM;
      var comp    = settings.compression || 'medium';
      var scale   = SCALE[comp]   || 2;
      var quality = QUALITY[comp] || 0.85;

      var iframeBody = iframe.contentDocument.body;

      return html2canvas(iframeBody, {
        scale:           scale,
        useCORS:         true,
        allowTaint:      true,
        backgroundColor: settings.bgColor || '#ffffff',
        logging:         false,
        windowWidth:     Math.round(pageW)
      }).then(function (canvas) {
        Utils.setProgress(70);
        Utils.showLoading('Building PDF...');

        var jsPDF       = window.jspdf.jsPDF;
        var orientation = settings.orientation === 'landscape' ? 'l' : 'p';

        var pdf = new jsPDF({
          orientation: orientation,
          unit:        'mm',
          format:      [dims.width, dims.height],
          compress:    true
        });

        pdf.setProperties({
          title:    settings.pdfTitle    || settings.filename || 'Document',
          author:   settings.pdfAuthor   || '',
          subject:  settings.pdfSubject  || '',
          keywords: settings.pdfKeywords || '',
          creator:  'MD2PDF Converter'
        });

        var canvasW      = canvas.width;
        var canvasH      = canvas.height;
        var pageCanvasH  = Math.round((pageH / pageW) * canvasW);
        var totalPages   = Math.ceil(canvasH / pageCanvasH);

        for (var page = 0; page < totalPages; page++) {
          if (page > 0) pdf.addPage([dims.width, dims.height], orientation);

          var srcY = page * pageCanvasH;
          var srcH = Math.min(pageCanvasH, canvasH - srcY);

          var pageCanvas    = document.createElement('canvas');
          pageCanvas.width  = canvasW;
          pageCanvas.height = srcH;

          var ctx = pageCanvas.getContext('2d');
          ctx.drawImage(canvas, 0, srcY, canvasW, srcH, 0, 0, canvasW, srcH);

          var imgData = pageCanvas.toDataURL('image/jpeg', quality);
          var imgH    = (srcH / canvasW) * dims.width;
          pdf.addImage(imgData, 'JPEG', 0, 0, dims.width, imgH, '', 'FAST');

          /* Page numbers */
          if (settings.pageNumbers !== 'none' && totalPages > 1) {
            addPageNumber(pdf, page + 1, totalPages, dims, settings);
          }

          /* Header */
          if (settings.headerText) {
            addHeaderFooter(pdf, settings.headerText, 'header', dims, settings);
          }

          /* Footer */
          if (settings.footerText) {
            addHeaderFooter(pdf, settings.footerText, 'footer', dims, settings);
          }

          /* Border */
          if (settings.pageBorder) {
            pdf.setDrawColor(200, 200, 200);
            pdf.setLineWidth(0.3);
            pdf.rect(5, 5, dims.width - 10, dims.height - 10);
          }

          Utils.setProgress(70 + Math.round((page / totalPages) * 25));
        }

        /* Watermark */
        if (settings.watermarkText) {
          addWatermarks(pdf, totalPages, settings, dims);
        }

        /* Save */
        var filename = Utils.sanitizeFilename(settings.filename || 'document');
        pdf.save(filename + '.pdf');

        /* Cleanup */
        try { document.body.removeChild(iframe); } catch(e) {}

        Utils.setProgress(100);
        setTimeout(function () {
          Utils.hideLoading();
          Utils.showToast('PDF exported: ' + filename + '.pdf', 'success');
        }, 300);

      });
    }).catch(function (err) {
      Utils.hideLoading();
      console.error('PDF Export Error:', err);
      Utils.showToast('Export failed: ' + err.message, 'error');
    });
  }

  /* ── Create hidden render iframe ── */
  function createRenderFrame(htmlContent) {
    return new Promise(function (resolve, reject) {
      var iframe = document.createElement('iframe');
      iframe.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;' +
        'width:794px;height:1123px;' +
        'border:none;visibility:hidden;z-index:-1';

      document.body.appendChild(iframe);

      iframe.onload = function () {
        setTimeout(function () { resolve(iframe); }, 1000);
      };
      iframe.onerror = function (e) { reject(e); };

      var doc = iframe.contentDocument || iframe.contentWindow.document;
      doc.open();
      doc.write(htmlContent);
      doc.close();
    });
  }

  /* ── Page numbers ── */
  function addPageNumber(pdf, current, total, dims, settings) {
    pdf.setFontSize(9);
    pdf.setTextColor(150, 150, 150);
    var text = current + ' / ' + total;
    var y    = dims.height - 6;
    var mL   = parseFloat(settings.marginLeft)  * 10;
    var mR   = parseFloat(settings.marginRight) * 10;

    switch (settings.pageNumbers) {
      case 'bottom-center':
        pdf.text(text, dims.width / 2, y, { align: 'center' });
        break;
      case 'bottom-right':
        pdf.text(text, dims.width - mR - 5, y, { align: 'right' });
        break;
      case 'bottom-left':
        pdf.text(text, mL + 5, y);
        break;
    }
  }

  /* ── Header / Footer ── */
  function addHeaderFooter(pdf, text, type, dims, settings) {
    pdf.setFontSize(9);
    pdf.setTextColor(120, 120, 120);
    var mL = parseFloat(settings.marginLeft)  * 10;
    var mR = parseFloat(settings.marginRight) * 10;

    if (type === 'header') {
      pdf.text(text, dims.width / 2, 8, { align: 'center' });
      pdf.setDrawColor(220, 220, 220);
      pdf.setLineWidth(0.2);
      pdf.line(mL, 10, dims.width - mR, 10);
    } else {
      var y = dims.height - 10;
      pdf.setDrawColor(220, 220, 220);
      pdf.setLineWidth(0.2);
      pdf.line(mL, y - 2, dims.width - mR, y - 2);
      pdf.text(text, dims.width / 2, y + 2, { align: 'center' });
    }
  }

  /* ── Watermarks ── */
  function addWatermarks(pdf, totalPages, settings, dims) {
    var opacity = parseFloat(settings.watermarkOpacity) || 0.1;
    for (var p = 1; p <= totalPages; p++) {
      pdf.setPage(p);
      pdf.setFontSize(60);
      pdf.setTextColor(150, 150, 150);
      try {
        pdf.saveGraphicsState();
        pdf.setGState(new pdf.GState({ opacity: opacity }));
        pdf.text(settings.watermarkText,
          dims.width  / 2,
          dims.height / 2,
          { align: 'center', angle: 45, baseline: 'middle' }
        );
        pdf.restoreGraphicsState();
      } catch (e) {
        pdf.setTextColor(200, 200, 200);
        pdf.text(settings.watermarkText,
          dims.width  / 2,
          dims.height / 2,
          { align: 'center', angle: 45, baseline: 'middle' }
        );
      }
    }
  }

  /* ══════════════════════════════════════════
     EXPORT HTML
     ══════════════════════════════════════════ */

  function exportHTML() {
    var settings = SettingsManager.getAll();
    var content  = EditorManager.getValue();
    if (!content.trim()) {
      Utils.showToast('Editor is empty', 'warning');
      return;
    }
    try {
      var html     = PreviewManager.buildExportHTML(settings);
      var filename = Utils.sanitizeFilename(settings.filename || 'document');
      Utils.downloadText(html, filename + '.html', 'text/html');
      Utils.showToast('HTML exported: ' + filename + '.html', 'success');
    } catch (err) {
      Utils.showToast('HTML export failed: ' + err.message, 'error');
    }
  }

  /* ══════════════════════════════════════════
     COPY HTML
     ══════════════════════════════════════════ */

  function copyHTMLFn() {
    var settings = SettingsManager.getAll();
    var content  = EditorManager.getValue();
    if (!content.trim()) {
      Utils.showToast('Editor is empty', 'warning');
      return;
    }
    try {
      var html = PreviewManager.buildExportHTML(settings);
      Utils.copyToClipboard(html).then(function () {
        Utils.showToast('HTML copied to clipboard', 'success');
      });
    } catch (err) {
      Utils.showToast('Copy failed: ' + err.message, 'error');
    }
  }

  return {
    init:       init,
    exportPDF:  exportPDF,
    exportHTML: exportHTML,
    copyHTML:   copyHTMLFn
  };

}());