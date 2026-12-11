/* StickerPrint — общие утилиты (классический скрипт, без модулей) */
(function (global) {
  'use strict';

  var U = {};

  U.MM_PER_INCH = 25.4;
  U.PX_PER_MM = 96 / 25.4;
  U.PT_PER_MM = 72 / 25.4;

  U.mmToPx = function (mm, scale) {
    return Number(mm) * U.PX_PER_MM * (scale == null ? 1 : scale);
  };

  U.pxToMm = function (px, scale) {
    return Number(px) / (U.PX_PER_MM * (scale == null ? 1 : scale));
  };

  U.clamp = function (value, min, max) {
    return Math.min(max, Math.max(min, value));
  };

  U.round = function (value, digits) {
    var f = Math.pow(10, digits == null ? 2 : digits);
    return Math.round(Number(value) * f) / f;
  };

  U.uid = function (prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) +
      Math.random().toString(36).slice(2, 7);
  };

  U.escapeHtml = function (text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  U.clipboardHtmlToRich = function (html) {
    var template = document.createElement('template');
    template.innerHTML = String(html == null ? '' : html);
    var keepStyles = ['color', 'background-color', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line'];
    var dropped = /^(SCRIPT|STYLE|META|LINK|TITLE|HEAD|XML|IMG|SVG|VIDEO|AUDIO|IFRAME|OBJECT|EMBED|INPUT|BUTTON|TEXTAREA|SELECT|FORM)$/;

    function walk(parent) {
      Array.prototype.slice.call(parent.childNodes).forEach(function (node) {
        if (node.nodeType === 3) {
          var rawText = node.nodeValue || '';
          var normalized = rawText.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ');
          node.nodeValue = normalized.trim() ? normalized : ' ';
          return;
        }
        if (node.nodeType !== 1) { node.remove(); return; }
        var tag = node.tagName;
        if (dropped.test(tag)) { node.remove(); return; }
        if (tag === 'BR') return;

        if (tag === 'B' || tag === 'STRONG' || tag === 'I' || tag === 'EM' || tag === 'U' || tag === 'S' || tag === 'STRIKE' || tag === 'SPAN' || tag === 'FONT') {
          walk(node);
          if (tag === 'FONT') {
            var fontSpan = document.createElement('span');
            var color = node.getAttribute('color');
            if (color && !/url\s*\(|javascript:/i.test(color)) fontSpan.style.color = color;
            while (node.firstChild) fontSpan.appendChild(node.firstChild);
            parent.replaceChild(fontSpan, node);
            return;
          }
          var styleText = node.getAttribute('style');
          Array.prototype.slice.call(node.attributes).forEach(function (attr) {
            node.removeAttribute(attr.name);
          });
          if (tag === 'SPAN' && styleText) {
            var probe = document.createElement('span');
            probe.setAttribute('style', styleText);
            keepStyles.forEach(function (prop) {
              var value = probe.style.getPropertyValue(prop);
              if (value && !/url\s*\(|expression|javascript:/i.test(value)) {
                node.style.setProperty(prop, value);
              }
            });
          }
          return;
        }

        walk(node);
        var plainText = String(node.textContent || '').replace(/\u00a0/g, '').trim();
        var hasBreak = !!node.querySelector('br');
        if (!plainText && !hasBreak) { node.remove(); return; }
        if (tag === 'LI') parent.insertBefore(document.createTextNode('• '), node);
        if (tag === 'TD' || tag === 'TH') parent.insertBefore(document.createTextNode(' '), node.nextSibling);
        if (/^(P|DIV|H[1-6]|TR|LI|BLOCKQUOTE|SECTION|ARTICLE)$/.test(tag)) {
          var last = node.lastChild;
          if (!(last && last.nodeName === 'BR')) {
            parent.insertBefore(document.createElement('br'), node.nextSibling);
          }
        }
        while (node.firstChild) parent.insertBefore(node.firstChild, node);
        node.remove();
      });
    }

    walk(template.content);
    var cleaned = template.innerHTML
      .replace(/\s+/g, ' ')
      .replace(/\s*(<br\s*\/?>)\s*/gi, '$1')
      .replace(/(?:<br\s*\/?>){3,}/gi, '<br><br>')
      .replace(/^(?:\s|&nbsp;|<br\s*\/?>)+/i, '')
      .replace(/(?:\s|&nbsp;|<br\s*\/?>)+$/i, '');
    return U.sanitizeRichHtml(cleaned);
  };

  U.sanitizeRichHtml = function (html) {
    var template = document.createElement('template');
    template.innerHTML = String(html == null ? '' : html);
    var allowedTags = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, S: 1, STRIKE: 1, BR: 1, DIV: 1, P: 1, SPAN: 1 };
    var allowedStyles = ['color', 'background-color', 'font-size', 'font-weight', 'font-style', 'text-decoration', 'text-decoration-line', 'text-decoration-color', 'text-decoration-style', 'font-family', 'line-height'];
    var blockedTags = ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'LINK', 'META', 'IMG', 'VIDEO', 'AUDIO', 'SVG', 'MATH', 'FORM', 'INPUT', 'BUTTON', 'TEXTAREA', 'SELECT'];

    function walk(parent) {
      Array.prototype.slice.call(parent.childNodes).forEach(function (node) {
        if (node.nodeType === 3) return;
        if (node.nodeType !== 1) { node.remove(); return; }
        var tag = node.tagName;
        if (blockedTags.indexOf(tag) >= 0) { node.remove(); return; }
        walk(node);

        var styleText = node.getAttribute('style');
        if (!allowedTags[tag]) {
          while (node.firstChild) parent.insertBefore(node.firstChild, node);
          node.remove();
          return;
        }

        Array.prototype.slice.call(node.attributes).forEach(function (attr) {
          node.removeAttribute(attr.name);
        });

        if (tag === 'SPAN' && styleText) {
          var probe = document.createElement('span');
          probe.setAttribute('style', styleText);
          allowedStyles.forEach(function (prop) {
            var value = probe.style.getPropertyValue(prop);
            if (value && !/url\s*\(|expression|javascript:/i.test(value)) {
              node.style.setProperty(prop, value);
            }
          });
        }
      });
    }

    walk(template.content);
    return template.innerHTML;
  };

  U.htmlToText = function (html) {
    var box = document.createElement('div');
    box.innerHTML = U.sanitizeRichHtml(html);
    return box.textContent || '';
  };

  U.clone = function (value) {
    if (typeof structuredClone === 'function') return structuredClone(value);
    return JSON.parse(JSON.stringify(value));
  };

  U.debounce = function (fn, wait) {
    var timer = null;
    function debounced() {
      var args = arguments;
      var self = this;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(self, args); }, wait);
    }
    debounced.cancel = function () { clearTimeout(timer); };
    debounced.flush = function () { clearTimeout(timer); fn(); };
    return debounced;
  };

  U.throttle = function (fn, wait) {
    var last = 0;
    var timer = null;
    return function () {
      var now = Date.now();
      var args = arguments;
      var self = this;
      var run = function () { last = Date.now(); fn.apply(self, args); };
      if (now - last >= wait) run();
      else {
        clearTimeout(timer);
        timer = setTimeout(run, wait - (now - last));
      }
    };
  };

  U.number = function (value, fallback) {
    if (typeof value === 'number' && isFinite(value)) return value;
    var text = String(value == null ? '' : value).trim();
    if (!text) return fallback == null ? 0 : fallback;
    text = text.replace(/\s|\u00a0/g, '').replace(',', '.');
    var parsed = parseFloat(text);
    return isFinite(parsed) ? parsed : (fallback == null ? 0 : fallback);
  };

  var numberFormatRu = null;
  U.formatNumber = function (value, decimals) {
    var n = U.number(value, NaN);
    if (!isFinite(n)) return String(value == null ? '' : value);
    if (!numberFormatRu) numberFormatRu = {};
    var d = decimals == null ? 0 : decimals;
    if (!numberFormatRu[d]) {
      numberFormatRu[d] = new Intl.NumberFormat('ru-RU', {
        minimumFractionDigits: d,
        maximumFractionDigits: d
      });
    }
    return numberFormatRu[d].format(n);
  };

  U.pad = function (value, width) {
    var text = String(value);
    while (text.length < width) text = '0' + text;
    return text;
  };

  U.parseDate = function (value) {
    if (!value) return null;
    if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
    var text = String(value).trim();
    var m = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    m = text.match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{2,4})$/);
    if (m) {
      var year = Number(m[3]);
      if (year < 100) year += 2000;
      return new Date(year, Number(m[2]) - 1, Number(m[1]));
    }
    var d = new Date(text);
    return isNaN(d.getTime()) ? null : d;
  };

  U.formatDate = function (value) {
    var d = U.parseDate(value);
    if (!d) return '';
    return U.pad(d.getDate(), 2) + '.' + U.pad(d.getMonth() + 1, 2) + '.' + d.getFullYear();
  };

  U.formatTime = function (value) {
    var d = value ? U.parseDate(value) : new Date();
    if (!d) return '';
    return U.pad(d.getHours(), 2) + ':' + U.pad(d.getMinutes(), 2);
  };

  U.today = function () {
    return U.formatDate(new Date());
  };

  /* ------------------------------------------------------------------ */
  /* CSV                                                                 */
  /* ------------------------------------------------------------------ */

  U.detectDelimiter = function (text) {
    var sample = String(text || '').split(/\r?\n/).slice(0, 5).join('\n');
    var candidates = [';', '\t', ','];
    var best = ';';
    var bestCount = 0;
    for (var i = 0; i < candidates.length; i++) {
      var d = candidates[i];
      var count = 0;
      var inQuotes = false;
      for (var j = 0; j < sample.length; j++) {
        var ch = sample[j];
        if (ch === '"') inQuotes = !inQuotes;
        else if (ch === d && !inQuotes) count++;
      }
      if (count > bestCount) { bestCount = count; best = d; }
    }
    return best;
  };

  U.parseCsv = function (text, delimiter) {
    var src = String(text == null ? '' : text).replace(/^\uFEFF/, '');
    var delim = delimiter || U.detectDelimiter(src);
    var rows = [];
    var row = [];
    var cell = '';
    var inQuotes = false;

    for (var i = 0; i < src.length; i++) {
      var ch = src[i];
      if (inQuotes) {
        if (ch === '"') {
          if (src[i + 1] === '"') { cell += '"'; i++; }
          else inQuotes = false;
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delim) {
        row.push(cell);
        cell = '';
      } else if (ch === '\n') {
        row.push(cell);
        rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\r') {
        /* skip */
      } else {
        cell += ch;
      }
    }
    if (cell.length || row.length) {
      row.push(cell);
      rows.push(row);
    }

    rows = rows.filter(function (r) {
      return r.some(function (c) { return String(c).trim() !== ''; });
    });
    if (!rows.length) return { headers: [], rows: [], delimiter: delim };

    var headers = rows.shift().map(function (h) { return String(h).trim(); });
    return { headers: headers, rows: rows, delimiter: delim };
  };

  U.toCsv = function (headers, rows, delimiter) {
    var delim = delimiter || ';';
    function cell(value) {
      var text = String(value == null ? '' : value);
      if (text.indexOf(delim) >= 0 || text.indexOf('"') >= 0 || /[\r\n]/.test(text)) {
        return '"' + text.replace(/"/g, '""') + '"';
      }
      return text;
    }
    var lines = [headers.map(cell).join(delim)];
    rows.forEach(function (row) {
      lines.push(row.map(cell).join(delim));
    });
    return lines.join('\r\n');
  };

  U.downloadText = function (filename, text, mime) {
    var blob = new Blob([text], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  };

  U.safeFileName = function (name) {
    return String(name || 'sticker').replace(/[\\/:*?"<>|]+/g, '-').trim().slice(0, 80) || 'sticker';
  };

  U.closest = function (node, selector) {
    while (node && node.nodeType === 1) {
      if (node.matches(selector)) return node;
      node = node.parentNode;
    }
    return null;
  };

  U.escapeSelector = function (value) {
    if (global.CSS && CSS.escape) return CSS.escape(value);
    return String(value).replace(/["\\]/g, '\\$&');
  };

  U.slug = function (value) {
    var map = {
      'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e', 'ж': 'zh',
      'з': 'z', 'и': 'i', 'й': 'y', 'к': 'k', 'л': 'l', 'м': 'm', 'н': 'n', 'о': 'o',
      'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u', 'ф': 'f', 'х': 'kh', 'ц': 'ts',
      'ч': 'ch', 'ш': 'sh', 'щ': 'shch', 'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya',
      'і': 'i', 'ї': 'yi', 'є': 'ye', 'ґ': 'g',
      'ă': 'a', 'â': 'a', 'î': 'i', 'ș': 's', 'ş': 's', 'ț': 't', 'ţ': 't'
    };
    return String(value || '')
      .toLowerCase()
      .split('')
      .map(function (ch) { return map[ch] != null ? map[ch] : ch; })
      .join('')
      .replace(/[^a-z0-9_]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 40);
  };

  U.readTextFile = function (file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      var buffer = reader.result;
      var text = '';
      try {
        text = new TextDecoder('utf-8').decode(buffer);
      } catch (err) {
        text = '';
      }
      if (text.indexOf('\uFFFD') >= 0) {
        try {
          text = new TextDecoder('windows-1251').decode(buffer);
        } catch (err) { /* оставить utf-8 */ }
      }
      callback(text);
    };
    reader.onerror = function () {
      callback('');
    };
    reader.readAsArrayBuffer(file);
  };

  global.SP = global.SP || {};
  global.SP.util = U;
})(window);
