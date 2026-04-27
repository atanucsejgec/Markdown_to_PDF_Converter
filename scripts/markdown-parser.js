/* ═══════════════════════════════════════════════════════
   markdown-parser.js — Markdown Parser Engine
   ═══════════════════════════════════════════════════════ */

'use strict';

const MarkdownParser = (() => {

  /* ══════════════════════════════════════════
     INLINE PARSER
     ══════════════════════════════════════════ */

  function parseInline(src) {
    if (!src) return '';

    /* Protect inline code */
    var codeMap = {};
    var codeIdx = 0;
    src = src.replace(/`{1,2}([^`]+?)`{1,2}/g, function(_, code) {
      var key = '\x00CODE' + (codeIdx++) + '\x00';
      codeMap[key] = '<code>' + Utils.escapeHtml(code) + '</code>';
      return key;
    });

    /* Protect inline math */
    var mathMap = {};
    var mathIdx = 0;
    src = src.replace(/\$([^$\n]+?)\$/g, function(_, expr) {
      var key = '\x00MATH' + (mathIdx++) + '\x00';
      try {
        if (typeof katex !== 'undefined') {
          mathMap[key] = katex.renderToString(expr, { throwOnError: false });
        } else {
          mathMap[key] = '<code>$' + Utils.escapeHtml(expr) + '$</code>';
        }
      } catch (e) {
        mathMap[key] = '<code>$' + Utils.escapeHtml(expr) + '$</code>';
      }
      return key;
    });

    /* Bold + Italic */
    src = src.replace(/\*{3}(.+?)\*{3}/g, '<strong><em>$1</em></strong>');
    src = src.replace(/_{3}(.+?)_{3}/g,   '<strong><em>$1</em></strong>');

    /* Bold */
    src = src.replace(/\*{2}(.+?)\*{2}/g, '<strong>$1</strong>');
    src = src.replace(/_{2}(.+?)_{2}/g,   '<strong>$1</strong>');

    /* Italic */
    src = src.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
    src = src.replace(/_([^_\n]+?)_/g,   '<em>$1</em>');

    /* Strikethrough */
    src = src.replace(/~~(.+?)~~/g, '<del>$1</del>');

    /* Highlight */
    src = src.replace(/==(.+?)==/g, '<mark>$1</mark>');

    /* Superscript */
    src = src.replace(/\^([^\^\n]+?)\^/g, '<sup>$1</sup>');

    /* Subscript (single tilde, not double) */
    src = src.replace(/(?<!~)~(?!~)([^~\n]+?)~(?!~)/g, '<sub>$1</sub>');

    /* Image with link */
    src = src.replace(
      /\[!\[([^\]]*)\]\(([^)]+)\)\]\(([^)]+)\)/g,
      function(_, alt, img, url) {
        return '<a href="' + url + '" target="_blank" rel="noopener">' +
               '<img src="' + img + '" alt="' + Utils.escapeHtml(alt) +
               '" loading="lazy"></a>';
      }
    );

    /* Image */
    src = src.replace(
      /!\[([^\]]*)\]\(([^)"]+)(?:\s+"([^"]*)")?\)/g,
      function(_, alt, url, title) {
        var t = title ? ' title="' + Utils.escapeHtml(title) + '"' : '';
        return '<img src="' + url + '" alt="' +
               Utils.escapeHtml(alt) + '"' + t + ' loading="lazy">';
      }
    );

    /* Link */
    src = src.replace(
      /\[([^\]]+)\]\(([^)"]+)(?:\s+"([^"]*)")?\)/g,
      function(_, text, url, title) {
        var t      = title ? ' title="' + Utils.escapeHtml(title) + '"' : '';
        var target = /^https?:\/\//.test(url)
          ? ' target="_blank" rel="noopener"' : '';
        return '<a href="' + url + '"' + t + target + '>' + text + '</a>';
      }
    );

    /* Auto links */
    src = src.replace(
      /<(https?:\/\/[^\s>]+)>/g,
      '<a href="$1" target="_blank" rel="noopener">$1</a>'
    );

    /* Footnote refs */
    src = src.replace(/\[\^([^\]]+)\]/g, function(_, id) {
      var slug = Utils.slugify(id);
      return '<sup class="footnote-ref">' +
             '<a href="#fn-' + slug + '" id="fnref-' + slug + '">[' + id + ']</a>' +
             '</sup>';
    });

    /* Escape chars */
    src = src.replace(/\\([\\`*_{}\[\]()#+\-.!])/g, function(_, ch) {
      return Utils.escapeHtml(ch);
    });

    /* Restore code */
    Object.keys(codeMap).forEach(function(key) {
      src = src.split(key).join(codeMap[key]);
    });

    /* Restore math */
    Object.keys(mathMap).forEach(function(key) {
      src = src.split(key).join(mathMap[key]);
    });

    return src;
  }

  /* ══════════════════════════════════════════
     BLOCK PARSERS
     ══════════════════════════════════════════ */

  function parseHr(src) {
    return src.replace(
      /^[ \t]*(?:[-*_][ \t]*){3,}[ \t]*$/gm,
      '<hr>'
    );
  }

  function parseHeadings(src) {
    return src.replace(
      /^(#{1,6})\s+(.+?)(?:\s+\{#([^}]+)\})?\s*$/gm,
      function(_, hashes, content, customId) {
        var level = hashes.length;
        var id    = customId
          ? Utils.slugify(customId)
          : Utils.slugify(content.replace(/[*_`~\[\]]/g, ''));
        var inner = parseInline(content);
        return '<h' + level + ' id="' + id + '">' + inner +
               '<a class="heading-anchor" href="#' + id + '">#</a>' +
               '</h' + level + '>';
      }
    );
  }

  function parseSetextHeadings(src) {
    return src.replace(
      /^(.+)\n(=+|-+)\s*$/gm,
      function(_, content, mark) {
        var level = mark[0] === '=' ? 1 : 2;
        var id    = Utils.slugify(content.replace(/[*_`~\[\]]/g, ''));
        var inner = parseInline(content);
        return '<h' + level + ' id="' + id + '">' + inner +
               '<a class="heading-anchor" href="#' + id + '">#</a>' +
               '</h' + level + '>';
      }
    );
  }

  function parseCodeBlocks(src) {
    /* Fenced code blocks */
    src = src.replace(
      /^(`{3,}|~{3,})([^\n]*)\n([\s\S]*?)\n?\1\s*$/gm,
      function(_, fence, langLine, code) {
        var lang      = (langLine.trim().split(/\s+/)[0] || '').toLowerCase();
        var escaped   = Utils.escapeHtml(code);
        var langAttr  = lang ? ' class="language-' + lang + '"' : '';
        var langBadge = lang
          ? '<span class="code-lang-badge">' + Utils.escapeHtml(lang) + '</span>'
          : '';
        return '<pre class="code-block" data-lang="' + lang + '">' +
               '<button class="code-copy-btn" title="Copy code">Copy</button>' +
               langBadge +
               '<code' + langAttr + '>' + escaped + '</code>' +
               '</pre>';
      }
    );
    return src;
  }

  function parseMathBlocks(src) {
    src = src.replace(/\$\$([\s\S]+?)\$\$/g, function(_, expr) {
      try {
        if (typeof katex !== 'undefined') {
          return '<div class="math-block">' +
                 katex.renderToString(expr.trim(), {
                   displayMode: true,
                   throwOnError: false
                 }) +
                 '</div>';
        }
      } catch (e) { /* fall through */ }
      return '<div class="math-block"><code>' +
             Utils.escapeHtml(expr) + '</code></div>';
    });
    return src;
  }

  function parseBlockquotes(src) {
    return src.replace(/(?:^>.*\n?)+/gm, function(match) {
      var inner  = match.replace(/^> ?/gm, '');
      var parsed = parseBlockElements(inner);
      return '<blockquote>' + parsed + '</blockquote>';
    });
  }

  function parseTables(src) {
    return src.replace(
      /^(\|.+\|\n)([ \t]*\|[ \t]*[-:]+[-| \t:]*\|\n)((?:\|.+\|\n?)*)/gm,
      function(_, header, alignRow, body) {
        var alignCols = alignRow.trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map(function(cell) {
            var c = cell.trim();
            if (c.startsWith(':') && c.endsWith(':')) return 'center';
            if (c.endsWith(':'))   return 'right';
            if (c.startsWith(':')) return 'left';
            return '';
          });

        var headerCells = header.trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map(function(cell, i) {
            var a = alignCols[i] ? ' style="text-align:' + alignCols[i] + '"' : '';
            return '<th' + a + '>' + parseInline(cell.trim()) + '</th>';
          }).join('');

        var bodyRows = body.trim().split('\n')
          .filter(function(row) { return row.trim(); })
          .map(function(row) {
            var cells = row.trim()
              .replace(/^\||\|$/g, '')
              .split('|')
              .map(function(cell, i) {
                var a = alignCols[i]
                  ? ' style="text-align:' + alignCols[i] + '"' : '';
                return '<td' + a + '>' + parseInline(cell.trim()) + '</td>';
              }).join('');
            return '<tr>' + cells + '</tr>';
          }).join('');

        return '<div class="table-wrapper"><table>' +
               '<thead><tr>' + headerCells + '</tr></thead>' +
               '<tbody>' + bodyRows + '</tbody>' +
               '</table></div>';
      }
    );
  }

  function parseLists(src) {
    /* Task / unordered */
    src = src.replace(
      /(?:^[-*+] .+(?:\n|$)(?:  .+(?:\n|$))*)+/gm,
      function(block) {
        var items = block.trim().split(/\n(?=[-*+] )/);
        var html  = '<ul>';
        items.forEach(function(item) {
          var content = item.replace(/^[-*+] /, '').trim();
          var task    = content.match(/^\[( |x)\]\s*([\s\S]*)/i);
          if (task) {
            var checked = task[1].toLowerCase() === 'x';
            html += '<li class="task-item">' +
                    '<input type="checkbox"' + (checked ? ' checked' : '') +
                    ' disabled> <span>' + parseInline(task[2]) + '</span></li>';
          } else {
            html += '<li>' + parseInline(content) + '</li>';
          }
        });
        return html + '</ul>';
      }
    );

    /* Ordered lists */
    src = src.replace(
      /(?:^\d+\. .+(?:\n|$)(?:  .+(?:\n|$))*)+/gm,
      function(block) {
        var items = block.trim().split(/\n(?=\d+\. )/);
        var html  = '<ol>';
        items.forEach(function(item) {
          var content = item.replace(/^\d+\. /, '').trim();
          html += '<li>' + parseInline(content) + '</li>';
        });
        return html + '</ol>';
      }
    );

    return src;
  }

  function parseParagraphs(src) {
    var blocks = src.split(/\n{2,}/);
    return blocks.map(function(block) {
      block = block.trim();
      if (!block) return '';
      /* Skip already-HTML blocks */
      if (/^<[a-zA-Z]/.test(block)) return block;
      if (/^#{1,6}\s/.test(block))  return block;
      /* Line breaks */
      var withBreaks = block.replace(/(?:  |\\)\n/g, '<br>\n');
      return '<p>' + parseInline(withBreaks) + '</p>';
    }).join('\n');
  }

  /* ── Footnotes ── */
  function extractFootnotes(src) {
    var footnotes = {};
    var clean = src.replace(
      /^\[\^([^\]]+)\]:\s*([\s\S]*?)(?=\n\[\^|\n\n|$)/gm,
      function(_, id, content) {
        footnotes[id.trim()] = content.trim();
        return '';
      }
    );
    return { clean: clean, footnotes: footnotes };
  }

  function renderFootnotes(footnotes) {
    var keys = Object.keys(footnotes);
    if (keys.length === 0) return '';
    var html = '<div class="footnotes"><hr><ol>';
    keys.forEach(function(id) {
      var slug = Utils.slugify(id);
      html += '<li id="fn-' + slug + '">' +
              parseInline(footnotes[id]) +
              ' <a href="#fnref-' + slug + '" class="footnote-back">↩</a>' +
              '</li>';
    });
    return html + '</ol></div>';
  }

  /* ── TOC token ── */
  function parseTocToken(src, headings) {
    return src.replace(/^\[TOC\]\s*$/gim, function() {
      if (headings.length === 0) return '';
      var toc = '<div class="toc-block"><strong>Table of Contents</strong><ol>';
      headings.forEach(function(h) {
        toc += '<li><a href="#' + h.id + '">' + Utils.escapeHtml(h.text) + '</a></li>';
      });
      return toc + '</ol></div>';
    });
  }

  /* ── Block pipeline ── */
  function parseBlockElements(src) {
    src = parseHr(src);
    src = parseSetextHeadings(src);
    src = parseHeadings(src);
    src = parseCodeBlocks(src);
    src = parseMathBlocks(src);
    src = parseTables(src);
    src = parseBlockquotes(src);
    src = parseLists(src);
    src = parseParagraphs(src);
    return src;
  }

  /* ══════════════════════════════════════════
     EXTRACT HEADINGS (for TOC)
     ══════════════════════════════════════════ */

  function extractHeadings(src) {
    var headings = [];
    var regex    = /^(#{1,6})\s+(.+?)(?:\s+\{#([^}]+)\})?\s*$/gm;
    var match;
    while ((match = regex.exec(src)) !== null) {
      var rawText  = match[2];
      var customId = match[3];
      var text     = rawText.replace(/[*_`~\[\]]/g, '');
      var id       = customId ? Utils.slugify(customId) : Utils.slugify(text);
      headings.push({ level: match[1].length, text: text, id: id });
    }
    return headings;
  }

  /* ══════════════════════════════════════════
     MAIN PARSE
     ══════════════════════════════════════════ */

  function parse(rawSrc, options) {
    options = options || {};
    if (!rawSrc || typeof rawSrc !== 'string') return '';

    var src = rawSrc;

    /* Pre-processing */
    if (options.removeExtraSpaces) src = Utils.removeExtraSpaces(src);
    if (options.removeExtraLines)  src = Utils.removeExtraBlankLines(src);

    /* Normalize line endings */
    src = src.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    /* Extract footnotes */
    var fnResult   = extractFootnotes(src);
    src            = fnResult.clean;
    var footnotes  = fnResult.footnotes;

    /* Extract headings for TOC */
    var headings = extractHeadings(src);

    /* Replace [TOC] */
    src = parseTocToken(src, headings);

    /* Protect raw HTML blocks */
    var htmlBlocks = {};
    var htmlIdx    = 0;
    src = src.replace(
      /(^<(?:div|section|article|details|figure|table)[^>]*>[\s\S]*?<\/(?:div|section|article|details|figure|table)>)/gim,
      function(match) {
        var key = '\x00HTML' + (htmlIdx++) + '\x00';
        htmlBlocks[key] = match;
        return key;
      }
    );

    /* Parse blocks */
    src = parseBlockElements(src);

    /* Restore HTML blocks */
    Object.keys(htmlBlocks).forEach(function(key) {
      src = src.split(key).join(htmlBlocks[key]);
    });

    /* Append footnotes */
    src += renderFootnotes(footnotes);

    return src;
  }

  /* ══════════════════════════════════════════
     SYNTAX HIGHLIGHTING
     ══════════════════════════════════════════ */

  function highlightCode(container) {
    if (typeof Prism === 'undefined') return;
    try {
      var blocks = container.querySelectorAll('pre code[class*="language-"]');
      blocks.forEach(function(block) {
        Prism.highlightElement(block);
      });
    } catch(e) { /* ignore */ }
  }

  /* ══════════════════════════════════════════
     CODE COPY BUTTONS
     ══════════════════════════════════════════ */

  function attachCopyButtons(container) {
    var btns = container.querySelectorAll('.code-copy-btn');
    btns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        var pre  = btn.closest('pre');
        var code = pre && pre.querySelector('code');
        if (!code) return;
        Utils.copyToClipboard(code.textContent).then(function(ok) {
          if (ok) {
            var orig = btn.textContent;
            btn.textContent = '✓ Copied!';
            setTimeout(function() { btn.textContent = orig; }, 2000);
          }
        });
      });
    });
  }

  /* ── Public API ── */
  return {
    parse:             parse,
    extractHeadings:   extractHeadings,
    highlightCode:     highlightCode,
    attachCopyButtons: attachCopyButtons,
    parseInline:       parseInline
  };

})();