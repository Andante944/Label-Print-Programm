/* StickerPrint — рендер элементов шаблона в DOM (экран и печать) */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;

  var R = {};

  function unitFactory(mode, scale) {
    if (mode === 'print') {
      return {
        len: function (mm) { return Number(mm) + 'mm'; },
        font: function (pt) { return (pt * 25.4 / 72) + 'mm'; },
        border: function (mm) { return Math.max(0, Number(mm)) + 'mm'; }
      };
    }
    var s = scale || 1;
    return {
      len: function (mm) { return (Number(mm) * U.PX_PER_MM * s) + 'px'; },
      font: function (pt) { return (pt * 96 / 72 * s) + 'px'; },
      border: function (mm) { return Math.max(0, Number(mm) * U.PX_PER_MM * s) + 'px'; }
    };
  }

  function applyBase(node, el, units) {
    node.style.position = 'absolute';
    node.style.left = units.len(el.x);
    node.style.top = units.len(el.y);
    node.style.width = units.len(el.w);
    node.style.height = units.len(el.h);
    node.style.opacity = String(el.opacity == null ? 1 : el.opacity);
    if (el.rotation) node.style.transform = 'rotate(' + el.rotation + 'deg)';
    node.style.transformOrigin = 'center center';
    node.dataset.elId = el.id;
  }

  function svgFromMarkup(markup) {
    var box = document.createElement('div');
    box.innerHTML = markup;
    return box.querySelector('svg');
  }

  R.qrSvg = function (value, ecc, foreground, background) {
    if (typeof global.qrcode !== 'function') {
      throw new Error('Библиотека QR не загружена');
    }
    var qr = global.qrcode(0, ecc || 'M');
    qr.addData(String(value == null || value === '' ? ' ' : value));
    qr.make();
    var svg = svgFromMarkup(qr.createSvgTag({ cellSize: 1, margin: 2, scalable: true }));
    if (!svg) throw new Error('Не удалось построить QR');
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.style.display = 'block';
    var path = svg.querySelector('path');
    if (path) path.setAttribute('fill', foreground || '#000000');
    var rect = svg.querySelector('rect');
    if (rect) rect.setAttribute('fill', background || '#ffffff');
    return svg;
  };

  R.barcodeSvg = function (value, symbology, options) {
    if (typeof global.JsBarcode !== 'function') {
      throw new Error('Библиотека штрихкодов не загружена');
    }
    var text = String(value == null ? '' : value).trim();
    if (!text) throw new Error('Пустое значение');
    var opts = options || {};
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    var config = {
      format: symbology || 'CODE128',
      width: 2,
      height: opts.barHeight || 80,
      displayValue: false,
      margin: 0,
      background: 'transparent',
      lineColor: '#000000'
    };
    if (opts.fontSize) {
      config.fontSize = opts.fontSize;
      config.textMargin = 0;
    }
    try {
      global.JsBarcode(svg, text, config);
    } catch (err) {
      var hints = {
        EAN13: 'для EAN-13 нужно 12 или 13 цифр',
        UPC: 'для UPC-A нужно 11 или 12 цифр',
        CODE39: 'для Code 39 допустимы цифры, латиница и символы - . $ / + %',
        CODE128: 'для Code 128 нужны латинские символы и цифры без спецзнаков'
      };
      throw new Error(hints[symbology] || 'значение не подходит для выбранного формата');
    }
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.display = 'block';
    return svg;
  };

  function textNode(el, values, units) {
    var node = document.createElement('div');
    var content = document.createElement('div');
    content.style.width = '100%';
    content.style.minWidth = '0';
    if (el.html && el.html.trim()) {
      content.innerHTML = M.resolveHtml(el.html, values);
    } else {
      content.textContent = M.resolve(el.text, values);
    }
    node.appendChild(content);
    node.style.display = 'flex';
    node.style.flexDirection = 'column';
    node.style.justifyContent = el.valign === 'top' ? 'flex-start' : (el.valign === 'bottom' ? 'flex-end' : 'center');
    node.style.alignItems = 'stretch';
    node.style.textAlign = el.align || 'left';
    node.style.fontFamily = '"' + (el.fontFamily || 'Arial') + '", Arial, sans-serif';
    node.style.fontSize = units.font(el.fontSizePt || 10);
    node.style.fontWeight = el.bold ? '700' : '400';
    node.style.fontStyle = el.italic ? 'italic' : 'normal';
    node.style.textDecoration = el.underline ? 'underline' : 'none';
    node.style.textTransform = el.uppercase ? 'uppercase' : 'none';
    node.style.color = el.color || '#111111';
    node.style.lineHeight = String(el.lineHeight || 1.12);
    node.style.letterSpacing = units.font(el.letterSpacingPt || 0);
    node.style.whiteSpace = el.wrap === false ? 'nowrap' : 'pre-wrap';
    node.style.overflow = 'hidden';
    node.style.wordBreak = 'break-word';
    node.style.background = 'transparent';
    return node;
  }

  function barcodeNode(el, values, units, opts) {
    var node = document.createElement('div');
    node.style.display = 'flex';
    node.style.flexDirection = 'column';
    node.style.alignItems = 'stretch';
    node.style.justifyContent = 'center';
    node.style.background = el.background && el.background !== 'transparent' ? el.background : 'transparent';

    var host = document.createElement('div');
    host.style.flex = '1 1 auto';
    host.style.minHeight = '0';
    host.style.position = 'relative';
    host.style.overflow = 'hidden';

    var value = M.resolve(el.value, values);
    var isEan = el.symbology === 'EAN13' || el.symbology === 'UPC';
    var eanText = isEan ? M.barcodeText(el.symbology, value) : '';
    var textMm = (el.textSizePt || 6) * 25.4 / 72;
    var maxFitMm = (el.w * 0.42) / (6 * 0.6);
    var eanFontMm = Math.min(textMm, maxFitMm);
    var eanFontPt = U.clamp(eanFontMm * 72 / 25.4, 3, 40);
    var band = isEan ? U.clamp(eanFontMm / Math.max(1, el.h), 0.14, 0.35) : 0;
    var offsetX = units.len(el.textOffsetXMm || 0);
    var offsetY = units.len(el.textOffsetYMm || 0);
    var letterSpacing = units.len(el.textLetterSpacingMm || 0);
    if (isEan) {
      host.style.paddingLeft = '8%';
      host.style.paddingRight = '8%';
      host.style.boxSizing = 'border-box';
      host.style.overflow = 'visible';
    }
    try {
      var svg = R.barcodeSvg(value, el.symbology, isEan ? {
        barHeight: 80 * (1 - band),
        fontSize: 80 * band
      } : null);
      svg.querySelectorAll('rect, path').forEach(function (shape) {
        if (shape.getAttribute('fill') !== 'transparent') shape.setAttribute('fill', el.lineColor || '#000000');
      });
      if (isEan) svg.style.height = ((1 - band) * 100) + '%';
      host.appendChild(svg);
    } catch (err) {
      var placeholder = document.createElement('div');
      placeholder.style.width = '100%';
      placeholder.style.height = '100%';
      placeholder.style.border = '1px dashed ' + (opts.mode === 'print' ? '#999' : '#d08b8b');
      placeholder.style.boxSizing = 'border-box';
      placeholder.style.display = 'flex';
      placeholder.style.alignItems = 'center';
      placeholder.style.justifyContent = 'center';
      placeholder.style.fontSize = units.font(5);
      placeholder.style.color = '#b04a4a';
      placeholder.style.overflow = 'hidden';
      placeholder.style.textAlign = 'center';
      placeholder.style.fontFamily = 'Arial, sans-serif';
      if (opts.mode !== 'print') {
        placeholder.textContent = !value ? 'нет данных' : 'ошибка: ' + err.message;
      }
      host.appendChild(placeholder);
    }
    node.appendChild(host);

    if (el.showText && isEan) {
      var digits = document.createElement('div');
      digits.className = 'sp-barcode-digits';
      digits.style.position = 'absolute';
      digits.style.left = '0';
      digits.style.right = '0';
      digits.style.bottom = '0';
      digits.style.height = (band * 100) + '%';
      digits.style.pointerEvents = 'none';
      digits.style.transform = 'translate(' + offsetX + ', ' + offsetY + ')';
      var bandLen = units.len(band * el.h);
      var parts = eanText.split(' ').filter(function (part) { return part; });
      var isUpc = el.symbology === 'UPC';
      var firstPart = parts.length ? parts[0] : '';
      var lastPart = isUpc && parts.length > 1 ? parts[parts.length - 1] : '';
      var middleParts = isUpc ? parts.slice(1, -1) : parts.slice(1);

      function digitsSpan(text, left, transform) {
        var span = document.createElement('span');
        span.textContent = text;
        span.style.position = 'absolute';
        span.style.left = left + '%';
        span.style.top = '0';
        span.style.transform = transform;
        span.style.fontFamily = 'Arial, sans-serif';
        span.style.fontSize = units.font(eanFontPt);
        span.style.lineHeight = bandLen;
        span.style.letterSpacing = letterSpacing;
        span.style.color = el.lineColor || '#000000';
        span.style.whiteSpace = 'nowrap';
        digits.appendChild(span);
      }

      if (firstPart) digitsSpan(firstPart, 4, 'none');
      if (middleParts[0]) digitsSpan(middleParts[0], isUpc ? 28 : 29, 'translateX(-50%)');
      if (middleParts[1]) digitsSpan(middleParts[1], isUpc ? 70 : 71, 'translateX(-50%)');
      if (lastPart) digitsSpan(lastPart, 96, 'translateX(-100%)');
      host.appendChild(digits);
    } else if (el.showText) {
      var caption = document.createElement('div');
      caption.textContent = M.barcodeText(el.symbology, value);
      caption.style.flex = '0 0 auto';
      caption.style.fontSize = units.font(el.textSizePt || 6);
      caption.style.fontFamily = 'Arial, sans-serif';
      caption.style.lineHeight = '1.1';
      caption.style.letterSpacing = letterSpacing;
      caption.style.textAlign = 'center';
      caption.style.whiteSpace = 'nowrap';
      caption.style.overflow = 'hidden';
      caption.style.color = el.lineColor || '#000000';
      caption.style.marginTop = units.len(0.1);
      caption.style.transform = 'translate(' + offsetX + ', ' + offsetY + ')';
      node.appendChild(caption);
    }
    return node;
  }

  function qrNode(el, values, units) {
    var node = document.createElement('div');
    node.style.background = el.background || '#ffffff';
    var value = M.resolve(el.value, values);
    try {
      node.appendChild(R.qrSvg(value, el.ecc, el.foreground, el.background));
    } catch (err) {
      var placeholder = document.createElement('div');
      placeholder.style.width = '100%';
      placeholder.style.height = '100%';
      placeholder.style.border = '1px dashed #d08b8b';
      placeholder.style.boxSizing = 'border-box';
      placeholder.style.display = 'flex';
      placeholder.style.alignItems = 'center';
      placeholder.style.justifyContent = 'center';
      placeholder.style.fontSize = units.font(5);
      placeholder.style.color = '#b04a4a';
      placeholder.style.textAlign = 'center';
      placeholder.textContent = 'QR: ' + err.message;
      node.appendChild(placeholder);
    }
    return node;
  }

  function imageNode(el, units, opts) {
    var node = document.createElement('div');
    node.style.overflow = 'hidden';
    if (!el.src) {
      if (opts.mode !== 'print') {
        node.style.border = '1px dashed #9aa3ad';
        node.style.boxSizing = 'border-box';
        node.style.display = 'flex';
        node.style.alignItems = 'center';
        node.style.justifyContent = 'center';
        node.style.color = '#7b848e';
        node.style.fontSize = units.font(6);
        node.style.background = 'rgba(0,0,0,0.02)';
        node.textContent = 'Логотип';
      }
      return node;
    }
    var img = document.createElement('img');
    img.src = el.src;
    img.draggable = false;
    img.style.width = '100%';
    img.style.height = '100%';
    img.style.objectFit = el.fit || 'contain';
    img.style.display = 'block';
    node.appendChild(img);
    return node;
  }

  function shapeNode(el, units) {
    var node = document.createElement('div');
    node.style.boxSizing = 'border-box';
    node.style.background = el.fill && el.fill !== 'transparent' ? el.fill : 'transparent';
    node.style.borderStyle = 'solid';
    node.style.borderColor = el.stroke || '#111111';
    node.style.borderWidth = units.border(el.strokeWidthMm || 0);
    node.style.borderRadius = el.type === 'ellipse' ? '50%' : units.len(el.radiusMm || 0);
    return node;
  }

  function lineNode(el, units) {
    var node = document.createElement('div');
    node.style.background = el.color || '#111111';
    return node;
  }

  function tableNode(el, values, units) {
    var node = document.createElement('div');
    var rows = Math.max(1, Math.round(el.rows || 1));
    var cols = Math.max(1, Math.round(el.cols || 1));
    var colWeights = M.tableWeights(el.colWidths, cols);
    var rowWeights = M.tableWeights(el.rowHeights, rows);
    node.style.display = 'grid';
    node.style.gridTemplateColumns = colWeights.map(function (w) { return 'minmax(0, ' + w + 'fr)'; }).join(' ');
    node.style.gridTemplateRows = rowWeights.map(function (h) { return 'minmax(0, ' + h + 'fr)'; }).join(' ');
    node.style.boxSizing = 'border-box';
    node.style.overflow = 'hidden';
    node.style.fontFamily = '"' + (el.fontFamily || 'Arial') + '", Arial, sans-serif';
    node.style.fontSize = units.font(el.fontSizePt || 7.5);
    node.style.color = el.color || '#111111';
    node.style.lineHeight = String(el.lineHeight || 1.1);
    node.style.background = el.cellBg && el.cellBg !== 'transparent' ? el.cellBg : 'transparent';

    if (el.showBorders !== false) {
      node.style.border = units.border(el.borderWidthMm || 0) + ' solid ' + (el.borderColor || '#333333');
    }

    var align = el.align || 'left';
    var valign = el.valign || 'middle';
    var justify = align === 'center' ? 'center' : (align === 'right' ? 'flex-end' : 'flex-start');
    var alignItems = valign === 'top' ? 'flex-start' : (valign === 'bottom' ? 'flex-end' : 'center');

    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var cell = document.createElement('div');
        cell.style.boxSizing = 'border-box';
        cell.style.minWidth = '0';
        cell.style.display = 'flex';
        cell.style.alignItems = alignItems;
        cell.style.justifyContent = justify;
        cell.style.textAlign = align;
        cell.style.padding = units.len(el.paddingMm || 0);
        cell.style.overflow = 'hidden';
        cell.style.whiteSpace = 'pre-wrap';
        cell.style.wordBreak = 'break-word';
        cell.style.lineHeight = String(el.lineHeight || 1.1);

        var isHeader = el.headerRow !== false && r === 0;
        cell.style.background = isHeader && el.headerBg ? el.headerBg : 'transparent';
        if (isHeader && el.headerBold !== false) cell.style.fontWeight = '700';

        if (el.showBorders !== false) {
          var border = units.border(el.borderWidthMm || 0) + ' solid ' + (el.borderColor || '#333333');
          if (c < cols - 1) cell.style.borderRight = border;
          if (r < rows - 1) cell.style.borderBottom = border;
        }

        var row = el.cells && el.cells[r] ? el.cells[r] : [];
        cell.textContent = M.resolve(row[c] == null ? '' : row[c], values);
        node.appendChild(cell);
      }
    }
    return node;
  }

  R.elementNode = function (el, template, values, opts) {
    var o = opts || {};
    var units = unitFactory(o.mode === 'print' ? 'print' : 'screen', o.scale || 1);
    var node;
    switch (el.type) {
      case 'barcode': node = barcodeNode(el, values, units, o); break;
      case 'qr': node = qrNode(el, values, units); break;
      case 'image': node = imageNode(el, units, o); break;
      case 'rect':
      case 'ellipse': node = shapeNode(el, units); break;
      case 'line': node = lineNode(el, units); break;
      case 'table': node = tableNode(el, values, units); break;
      default: node = textNode(el, values, units);
    }
    node.classList.add('sp-el', 'sp-el-' + el.type);
    applyBase(node, el, units);
    if (el.type === 'line' && el.rotation === 90 || el.type === 'line' && el.rotation === 270) {
      node.style.transformOrigin = 'center center';
    }
    return node;
  };

  R.labelNode = function (template, values, opts) {
    var o = opts || {};
    var units = unitFactory(o.mode === 'print' ? 'print' : 'screen', o.scale || 1);
    var node = document.createElement('div');
    node.className = 'sp-label';
    node.style.position = 'relative';
    node.style.width = units.len(template.widthMm);
    node.style.height = units.len(template.heightMm);
    node.style.background = template.background || '#ffffff';
    node.style.overflow = o.canvas ? 'visible' : 'hidden';
    node.style.boxSizing = 'border-box';

    template.elements.forEach(function (el) {
      if (el.hidden) return;
      node.appendChild(R.elementNode(el, template, values, o));
    });
    return node;
  };

  R.renderLabelInto = function (container, template, values, opts) {
    container.innerHTML = '';
    var node = R.labelNode(template, values, opts);
    container.appendChild(node);
    return node;
  };

  R.units = unitFactory;

  SP.render = R;
})(window);
