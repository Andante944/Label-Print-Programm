/* StickerPrint — модель шаблона, полей и элементов */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;

  var LABEL_PRESETS = [
    { id: '58x40', name: 'Термо 58 × 40 мм', widthMm: 58, heightMm: 40, mode: 'thermal' },
    { id: '40x30', name: 'Термо 40 × 30 мм', widthMm: 40, heightMm: 30, mode: 'thermal' },
    { id: '50x30', name: 'Термо 50 × 30 мм', widthMm: 50, heightMm: 30, mode: 'thermal' },
    { id: '60x40', name: 'Термо 60 × 40 мм', widthMm: 60, heightMm: 40, mode: 'thermal' },
    { id: '100x150', name: 'Термо 100 × 150 мм', widthMm: 100, heightMm: 150, mode: 'thermal' },
    {
      id: '70x37', name: 'A4 наклейки 70 × 37 мм', widthMm: 70, heightMm: 37, mode: 'sheet',
      sheet: { marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0, gapX: 0, gapY: 0 }
    },
    {
      id: '105x37', name: 'A4 наклейки 105 × 37 мм', widthMm: 105, heightMm: 37, mode: 'sheet',
      sheet: { marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0, gapX: 0, gapY: 0 }
    },
    {
      id: '70x50', name: 'A4 наклейки 70 × 50 мм', widthMm: 70, heightMm: 50, mode: 'sheet',
      sheet: { marginTop: 0, marginRight: 0, marginBottom: 0, marginLeft: 0, gapX: 0, gapY: 0 }
    },
    {
      id: '100x50', name: 'A4 наклейки 100 × 50 мм', widthMm: 100, heightMm: 50, mode: 'sheet',
      sheet: { marginTop: 2.5, marginRight: 2.5, marginBottom: 2.5, marginLeft: 2.5, gapX: 2, gapY: 2 }
    }
  ];

  var FONTS = [
    { id: 'Arial', name: 'Arial' },
    { id: 'Segoe UI', name: 'Segoe UI' },
    { id: 'Tahoma', name: 'Tahoma' },
    { id: 'Verdana', name: 'Verdana' },
    { id: 'Calibri', name: 'Calibri' },
    { id: 'Times New Roman', name: 'Times New Roman' },
    { id: 'Georgia', name: 'Georgia' },
    { id: 'Courier New', name: 'Courier New' },
    { id: 'Impact', name: 'Impact' }
  ];

  var BARCODE_FORMATS = [
    { id: 'CODE128', name: 'Code 128 (любой текст)' },
    { id: 'EAN13', name: 'EAN-13 (12–13 цифр)' },
    { id: 'CODE39', name: 'Code 39' },
    { id: 'UPC', name: 'UPC-A (11–12 цифр)' }
  ];

  var BUILTIN_KEYS = ['date', 'time', 'datetime', 'counter', 'serial'];

  var SAMPLE_VALUES = {
    name: 'Кофе зерновой 1 кг',
    sku: '7640164123456',
    price: '249.00'
  };

  var TYPE_NAMES = {
    text: 'Текст',
    barcode: 'Штрихкод',
    qr: 'QR-код',
    image: 'Изображение',
    rect: 'Прямоугольник',
    ellipse: 'Овал',
    line: 'Линия',
    table: 'Таблица'
  };

  var DESIGNER_SAMPLES = {
    name: 'Кофе зерновой 1 кг',
    sku: '7640164123456',
    price: '249',
    note: 'Срок годности: 12 мес.'
  };

  /* ------------------------------------------------------------------ */
  /* Фабрики элементов                                                   */
  /* ------------------------------------------------------------------ */

  function baseElement(type, patch) {
    return Object.assign({
      id: U.uid('el'),
      type: type,
      x: 5,
      y: 5,
      w: 30,
      h: 8,
      rotation: 0,
      opacity: 1,
      hidden: false
    }, patch || {});
  }

  function textElement(patch) {
    return baseElement('text', Object.assign({
      text: 'Текст',
      fontFamily: 'Arial',
      fontSizePt: 10,
      bold: false,
      italic: false,
      underline: false,
      uppercase: false,
      align: 'left',
      valign: 'middle',
      color: '#111111',
      lineHeight: 1.12,
      letterSpacingPt: 0,
      wrap: true
    }, patch || {}));
  }

  function barcodeElement(patch) {
    return baseElement('barcode', Object.assign({
      value: '{{sku}}',
      symbology: 'CODE128',
      showText: true,
      textSizePt: 6,
      textOffsetXMm: 0,
      textOffsetYMm: 0,
      textLetterSpacingMm: 0,
      lineColor: '#000000',
      background: '#ffffff',
      serial: { enabled: false, from: 1, to: 1, step: -1, copies: 1, pad: 0 }
    }, patch || {}));
  }

  function qrElement(patch) {
    return baseElement('qr', Object.assign({
      value: '{{name}}',
      ecc: 'M',
      foreground: '#000000',
      background: '#ffffff'
    }, patch || {}));
  }

  function imageElement(patch) {
    return baseElement('image', Object.assign({
      src: '',
      fit: 'contain'
    }, patch || {}));
  }

  function rectElement(patch) {
    return baseElement('rect', Object.assign({
      fill: 'transparent',
      stroke: '#111111',
      strokeWidthMm: 0.3,
      radiusMm: 0
    }, patch || {}));
  }

  function ellipseElement(patch) {
    return baseElement('ellipse', Object.assign({
      fill: 'transparent',
      stroke: '#111111',
      strokeWidthMm: 0.3
    }, patch || {}));
  }

  function lineElement(patch) {
    return baseElement('line', Object.assign({
      h: 0.4,
      color: '#111111',
      thicknessMm: 0.3
    }, patch || {}));
  }

  function tableElement(patch) {
    var tr = function (key, fallback) {
      return global.SP && global.SP.i18n && typeof global.SP.i18n.t === 'function'
        ? global.SP.i18n.t(key)
        : fallback;
    };
    return baseElement('table', Object.assign({
      rows: 3,
      cols: 2,
      cells: [
        [tr('table.defaultParam', 'Параметр'), tr('table.defaultValue', 'Значение')],
        [tr('table.defaultItem', 'Товар'), '{{name}}'],
        [tr('table.defaultPrice', 'Цена'), '{{price}}']
      ],
      colWidths: tableWeights(null, 2),
      rowHeights: tableWeights(null, 3),
      fontFamily: 'Arial',
      fontSizePt: 7.5,
      color: '#111111',
      align: 'left',
      valign: 'middle',
      lineHeight: 1.1,
      paddingMm: 1,
      showBorders: true,
      borderColor: '#333333',
      borderWidthMm: 0.2,
      headerRow: true,
      headerBold: true,
      headerBg: 'transparent',
      cellBg: 'transparent'
    }, patch || {}));
  }

  function tableWeights(list, count) {
    var n = Math.max(1, Math.round(count || 1));
    var source = Array.isArray(list) ? list : [];
    var values = [];
    var sum = 0;
    for (var i = 0; i < n; i++) {
      var value = U.number(source[i], 0);
      if (!(value > 0)) value = 0;
      values.push(value);
      sum += value;
    }
    var average = sum > 0 ? sum / n : 1;
    values = values.map(function (value) { return value > 0 ? value : average; });
    var total = values.reduce(function (acc, value) { return acc + value; }, 0) || 1;
    var result = values.map(function (value) { return U.round(value / total, 4); });
    var fixed = result.reduce(function (acc, value) { return acc + value; }, 0);
    result[result.length - 1] = U.round(result[result.length - 1] + (1 - fixed), 4);
    return result;
  }

  function factory(type, patch) {
    switch (type) {
      case 'text': return textElement(patch);
      case 'barcode': return barcodeElement(patch);
      case 'qr': return qrElement(patch);
      case 'image': return imageElement(patch);
      case 'rect': return rectElement(patch);
      case 'ellipse': return ellipseElement(patch);
      case 'line': return lineElement(patch);
      case 'table': return tableElement(patch);
      default: return textElement(patch);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Стартовая раскладка                                                 */
  /* ------------------------------------------------------------------ */

  function starterElements(width, height) {
    var p = width >= 70 ? 4 : 2.5;
    var list = [];
    var headerH = U.clamp(height * 0.08, 2.4, 6);
    var headerFont = U.clamp(height * 0.12, 5, 9);
    var nameTop = p * 0.7 + headerH + 0.6;

    list.push(textElement({
      x: p, y: p * 0.7, w: width - 2 * p, h: headerH,
      text: 'МОЯ КОМПАНИЯ', fontFamily: 'Arial', fontSizePt: headerFont,
      bold: true, uppercase: true, color: '#666666', valign: 'middle',
      letterSpacingPt: 0.3
    }));

    var large = width >= 70 && height >= 70;
    var medium = !large && width >= 50 && height >= 30;

    if (large) {
      var nameH = height * 0.18;
      list.push(textElement({
        x: p, y: nameTop, w: width - 2 * p, h: nameH,
        text: '{{name}}', fontSizePt: U.clamp(height * 0.1, 12, 22),
        bold: true, valign: 'top', wrap: true, lineHeight: 1.1
      }));

      var qrSize = Math.min(width * 0.24, 28);
      list.push(qrElement({
        x: width - p - qrSize, y: nameTop + nameH + 4, w: qrSize, h: qrSize,
        value: '{{sku}}'
      }));

      var priceH = U.clamp(height * 0.11, 10, 18);
      var priceY = height - p - priceH;
      var barY = priceY - 18;
      list.push(barcodeElement({
        x: p, y: barY, w: width - 2 * p - qrSize - 4, h: 14,
        value: '{{sku}}', textSizePt: 8
      }));
      list.push(textElement({
        x: p, y: priceY, w: width - 2 * p, h: priceH,
        text: '{{price}}', fontSizePt: U.clamp(height * 0.15, 18, 32),
        bold: true, align: 'left', valign: 'bottom'
      }));
      return list;
    }

    var priceHm = U.clamp(height * 0.22, 6, 10);
    var priceYm = height - p - priceHm;
    var nameHm = U.clamp(priceYm - nameTop - 2, 6, height >= 45 ? 14 : 10);
    list.push(textElement({
      x: p, y: nameTop, w: width - 2 * p, h: nameHm,
      text: '{{name}}',
      fontSizePt: medium ? U.clamp(width * 0.19, 8, 12) : U.clamp(width * 0.22, 7, 10),
      bold: true, valign: 'top', wrap: true, lineHeight: 1.08
    }));

    var barcodeTop = nameTop + nameHm + 1;
    var barcodeH = priceYm - barcodeTop - 1;
    if (height >= 36 && barcodeH >= 6) {
      list.push(barcodeElement({
        x: p, y: barcodeTop, w: width - 2 * p, h: barcodeH,
        value: '{{sku}}', textSizePt: U.clamp(barcodeH * 0.32, 4.5, 6.5)
      }));
    }

    list.push(textElement({
      x: p, y: priceYm, w: width - 2 * p, h: priceHm,
      text: '{{price}}',
      fontSizePt: medium ? U.clamp(height * 0.3, 12, 18) : U.clamp(height * 0.28, 10, 14),
      bold: true, align: 'left', valign: 'middle'
    }));

    return list;
  }

  /* ------------------------------------------------------------------ */
  /* Шаблон                                                              */
  /* ------------------------------------------------------------------ */

  function defaultFields() {
    return [
      { key: 'name', label: 'Название', format: 'text', decimals: 0, suffix: '', defaultValue: '' },
      { key: 'sku', label: 'Артикул / штрихкод', format: 'text', decimals: 0, suffix: '', defaultValue: '' },
      { key: 'price', label: 'Цена', format: 'price', decimals: 2, suffix: ' MDL', defaultValue: '' }
    ];
  }

  function defaultSheet() {
    return {
      paperWidthMm: 210,
      paperHeightMm: 297,
      marginTop: 5,
      marginRight: 5,
      marginBottom: 5,
      marginLeft: 5,
      gapX: 2,
      gapY: 2,
      cols: 0,
      rows: 0,
      skip: 0
    };
  }

  function createTemplate(opts) {
    opts = opts || {};
    var preset = LABEL_PRESETS.filter(function (x) { return x.id === opts.presetId; })[0];
    var width = U.number(opts.widthMm != null ? opts.widthMm : (preset ? preset.widthMm : 58), 58);
    var height = U.number(opts.heightMm != null ? opts.heightMm : (preset ? preset.heightMm : 40), 40);
    width = U.clamp(width, 10, 420);
    height = U.clamp(height, 10, 420);

    return {
      schema: 1,
      id: U.uid('tpl'),
      name: opts.name || ('Этикетка ' + width + '×' + height),
      widthMm: width,
      heightMm: height,
      background: '#ffffff',
      elements: opts.starter === false ? [] : starterElements(width, height),
      fields: defaultFields(),
      counter: { start: 1, step: 1, pad: 0, prefix: '', suffix: '' },
      sheet: Object.assign(defaultSheet(), preset && preset.sheet ? preset.sheet : {}),
      offsets: { x: 0, y: 0 },
      printMethod: 'direct',
      labelGapMm: opts.labelGapMm != null
        ? U.clamp(U.number(opts.labelGapMm, 0), 0, 20)
        : (preset && preset.id === '50x30' ? 2 : 0),
      rollWidthMm: 104,
      thermalCols: 1,
      thermalGapXMm: 2,
      printMode: (preset && preset.mode) || 'thermal',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  function normalizeTemplate(raw) {
    var t = raw && typeof raw === 'object' ? raw : createTemplate({ starter: false });
    var out = {
      schema: 1,
      id: t.id || U.uid('tpl'),
      name: String(t.name || 'Без названия'),
      widthMm: U.clamp(U.number(t.widthMm, 58), 10, 420),
      heightMm: U.clamp(U.number(t.heightMm, 40), 10, 420),
      background: t.background || '#ffffff',
      elements: Array.isArray(t.elements) ? t.elements.map(normalizeElement) : [],
      fields: normalizeFields(t.fields),
      counter: Object.assign({ start: 1, step: 1, pad: 0, prefix: '', suffix: '' }, t.counter || {}),
      sheet: Object.assign(defaultSheet(), t.sheet || {}),
      offsets: Object.assign({ x: 0, y: 0 }, t.offsets || {}),
      printMethod: t.printMethod === 'transfer' ? 'transfer' : 'direct',
      labelGapMm: U.clamp(U.number(t.labelGapMm, 0), 0, 20),
      rollWidthMm: U.clamp(U.number(t.rollWidthMm, 104), 20, 500),
      thermalCols: U.clamp(Math.round(U.number(t.thermalCols, 1)), 1, 10),
      thermalGapXMm: U.clamp(U.number(t.thermalGapXMm, 2), 0, 20),
      printMode: t.printMode === 'sheet' ? 'sheet' : 'thermal',
      createdAt: t.createdAt || new Date().toISOString(),
      updatedAt: t.updatedAt || new Date().toISOString()
    };
    out.counter.start = Math.max(0, Math.round(U.number(out.counter.start, 1)));
    out.counter.step = Math.max(0, Math.round(U.number(out.counter.step, 1)));
    out.counter.pad = U.clamp(Math.round(U.number(out.counter.pad, 0)), 0, 12);
    out.sheet.paperWidthMm = U.clamp(U.number(out.sheet.paperWidthMm, 210), 50, 500);
    out.sheet.paperHeightMm = U.clamp(U.number(out.sheet.paperHeightMm, 297), 50, 500);
    ['marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'gapX', 'gapY'].forEach(function (key) {
      out.sheet[key] = Math.max(0, U.number(out.sheet[key], 0));
    });
    out.sheet.cols = Math.max(0, Math.round(U.number(out.sheet.cols, 0)));
    out.sheet.rows = Math.max(0, Math.round(U.number(out.sheet.rows, 0)));
    out.sheet.skip = Math.max(0, Math.round(U.number(out.sheet.skip, 0)));
    out.offsets.x = U.number(out.offsets.x, 0);
    out.offsets.y = U.number(out.offsets.y, 0);
    return out;
  }

  function normalizeFields(fields) {
    var source = Array.isArray(fields) ? fields : defaultFields();
    var seen = {};
    return source.map(function (f, index) {
      var format = ['text', 'number', 'price', 'date'].indexOf(f.format) >= 0 ? f.format : 'text';
      var label = String(f.label || f.key || ('Поле ' + (index + 1)));
      var key = String(f.key || U.slug(label) || ('field_' + (index + 1))).replace(/[^a-zA-Z0-9_]/g, '_');
      if (!key || /^[0-9]/.test(key)) key = 'field_' + (index + 1);
      if (BUILTIN_KEYS.indexOf(key) >= 0) key = key + '_field';
      var base = key;
      var n = 2;
      while (seen[key]) { key = base + '_' + n; n++; }
      seen[key] = true;
      return {
        key: key,
        label: label,
        format: format,
        decimals: format === 'price' ? U.clamp(Math.round(U.number(f.decimals, 2)), 0, 4) : U.clamp(Math.round(U.number(f.decimals, 0)), 0, 4),
        suffix: String(f.suffix == null ? (format === 'price' ? ' MDL' : '') : f.suffix),
        defaultValue: String(f.defaultValue == null ? '' : f.defaultValue),
        uppercase: !!f.uppercase
      };
    });
  }

  function normalizeElement(raw) {
    var type = TYPE_NAMES[raw && raw.type] ? raw.type : 'text';
    var el = factory(type, raw || {});
    el.id = (raw && raw.id) || el.id;
    el.type = type;
    el.x = U.round(U.number(raw && raw.x, el.x), 2);
    el.y = U.round(U.number(raw && raw.y, el.y), 2);
    el.w = U.clamp(U.round(U.number(raw && raw.w, el.w), 2), 0.5, 1000);
    el.h = U.clamp(U.round(U.number(raw && raw.h, el.h), 2), 0.2, 1000);
    el.rotation = U.number(raw && raw.rotation, 0) % 360;
    el.opacity = U.clamp(U.number(raw && raw.opacity, 1), 0.05, 1);
    el.hidden = !!(raw && raw.hidden);

    if (type === 'text') {
      el.html = U.sanitizeRichHtml(raw.html || '');
      el.text = String(raw.text == null ? el.text : raw.text);
      el.fontSizePt = U.clamp(U.number(raw.fontSizePt, 10), 3, 300);
      el.lineHeight = U.clamp(U.number(raw.lineHeight, 1.12), 0.7, 3);
      el.letterSpacingPt = U.number(raw.letterSpacingPt, 0);
      el.align = ['left', 'center', 'right', 'justify'].indexOf(raw.align) >= 0 ? raw.align : 'left';
      el.valign = ['top', 'middle', 'bottom'].indexOf(raw.valign) >= 0 ? raw.valign : 'middle';
      el.wrap = raw.wrap !== false;
    }
    if (type === 'barcode') {
      el.textSizePt = U.clamp(U.number(raw.textSizePt, 6), 3, 40);
      el.textOffsetXMm = U.clamp(U.number(raw.textOffsetXMm, 0), -30, 30);
      el.textOffsetYMm = U.clamp(U.number(raw.textOffsetYMm, 0), -30, 30);
      el.textLetterSpacingMm = U.clamp(U.number(raw.textLetterSpacingMm, 0), -5, 20);
      el.showText = raw.showText !== false;
      el.symbology = BARCODE_FORMATS.some(function (f) { return f.id === raw.symbology; }) ? raw.symbology : 'CODE128';
      var serial = raw.serial || {};
      el.serial = {
        enabled: !!serial.enabled,
        from: Math.round(U.number(serial.from, 1)),
        to: Math.round(U.number(serial.to, 1)),
        step: Math.round(U.number(serial.step, -1)),
        copies: U.clamp(Math.round(U.number(serial.copies, 1)), 1, 999),
        pad: U.clamp(Math.round(U.number(serial.pad, 0)), 0, 12)
      };
    }
    if (type === 'qr') {
      el.ecc = ['L', 'M', 'Q', 'H'].indexOf(raw.ecc) >= 0 ? raw.ecc : 'M';
    }
    if (type === 'image') {
      el.fit = ['contain', 'cover', 'fill'].indexOf(raw.fit) >= 0 ? raw.fit : 'contain';
    }
    if (type === 'rect' || type === 'ellipse') {
      el.strokeWidthMm = U.clamp(U.number(raw.strokeWidthMm, 0.3), 0, 10);
      el.radiusMm = type === 'rect' ? U.clamp(U.number(raw.radiusMm, 0), 0, 100) : 0;
    }
    if (type === 'line') {
      el.thicknessMm = U.clamp(U.number(raw.thicknessMm, 0.3), 0.05, 20);
      el.h = U.clamp(el.h, 0.2, 1000);
    }
    if (type === 'table') {
      el.rows = U.clamp(Math.round(U.number(raw.rows, 3)), 1, 20);
      el.cols = U.clamp(Math.round(U.number(raw.cols, 2)), 1, 10);
      var sourceCells = Array.isArray(raw.cells) ? raw.cells : [];
      var cells = [];
      for (var r = 0; r < el.rows; r++) {
        var sourceRow = Array.isArray(sourceCells[r]) ? sourceCells[r] : [];
        var row = [];
        for (var c = 0; c < el.cols; c++) {
          row.push(String(sourceRow[c] == null ? '' : sourceRow[c]));
        }
        cells.push(row);
      }
      el.cells = cells;
      el.colWidths = tableWeights(raw.colWidths, el.cols);
      el.rowHeights = tableWeights(raw.rowHeights, el.rows);
      el.fontSizePt = U.clamp(U.number(raw.fontSizePt, 7.5), 3, 72);
      el.lineHeight = U.clamp(U.number(raw.lineHeight, 1.1), 0.7, 3);
      el.paddingMm = U.clamp(U.number(raw.paddingMm, 1), 0, 10);
      el.borderWidthMm = U.clamp(U.number(raw.borderWidthMm, 0.2), 0, 5);
      el.align = ['left', 'center', 'right'].indexOf(raw.align) >= 0 ? raw.align : 'left';
      el.valign = ['top', 'middle', 'bottom'].indexOf(raw.valign) >= 0 ? raw.valign : 'middle';
      el.showBorders = raw.showBorders !== false;
      el.headerRow = raw.headerRow !== false;
      el.headerBold = raw.headerBold !== false;
      el.headerBg = raw.headerBg === '#eef1f5' ? 'transparent' : (raw.headerBg || 'transparent');
      el.cellBg = raw.cellBg || 'transparent';
      el.fontFamily = raw.fontFamily || 'Arial';
      el.color = raw.color || '#111111';
      el.borderColor = raw.borderColor || '#333333';
    }
    return el;
  }

  /* ------------------------------------------------------------------ */
  /* Значения и подстановки                                              */
  /* ------------------------------------------------------------------ */

  function formatField(field, raw) {
    var value = raw;
    if (value == null || value === '') value = field.defaultValue || '';
    var text;
    if (field.format === 'price') {
      text = value === '' ? '' : U.formatNumber(value, field.decimals == null ? 2 : field.decimals);
    } else if (field.format === 'number') {
      text = value === '' ? '' : U.formatNumber(value, field.decimals == null ? 0 : field.decimals);
    } else if (field.format === 'date') {
      text = value === '' ? U.today() : (U.formatDate(value) || String(value));
    } else {
      text = String(value);
    }
    if (field.uppercase) text = text.toUpperCase();
    if (text !== '' && field.suffix) text += field.suffix;
    return text;
  }

  function formatCounter(counter, value) {
    var num = value == null ? counter.start : value;
    var text = counter.pad > 0 ? U.pad(num, counter.pad) : String(num);
    return (counter.prefix || '') + text + (counter.suffix || '');
  }

  function buildValues(template, rawValues, counterValue, serialValue) {
    var values = {};
    var source = rawValues || {};
    template.fields.forEach(function (field) {
      values[field.key] = formatField(field, source[field.key]);
    });
    values.counter = formatCounter(template.counter, counterValue);
    values.serial = serialValue == null ? '' : String(serialValue);
    values.date = U.today();
    values.time = U.formatTime();
    values.datetime = values.date + ' ' + values.time;
    return values;
  }

  function sampleValues(template) {
    var raw = {};
    template.fields.forEach(function (field) {
      raw[field.key] = field.defaultValue || DESIGNER_SAMPLES[field.key] || field.label;
    });
    var values = buildValues(template, raw, template.counter.start);
    var serialElement = (template.elements || []).filter(function (el) {
      return el.type === 'barcode' && el.serial && el.serial.enabled;
    })[0] || null;
    if (serialElement) {
      values.serial = formatSerialValue(serialElement.serial, serialElement.serial.from);
    }
    return values;
  }

  function serialValues(serial) {
    var s = serial || {};
    var from = Math.round(U.number(s.from, 0));
    var to = Math.round(U.number(s.to, from));
    var step = Math.round(U.number(s.step, -1));
    if (!step) return [from];
    var direction = step > 0 ? 1 : -1;
    if ((to - from) * direction < 0) return [from];
    var list = [];
    var value = from;
    var guard = 0;
    while (guard < 2000) {
      list.push(value);
      if (value === to) break;
      value += step;
      if (direction > 0 ? value > to : value < to) break;
      guard++;
    }
    return list.length ? list : [from];
  }

  function formatSerialValue(serial, value) {
    var text = String(value);
    var pad = Math.round(U.number(serial && serial.pad, 0));
    if (pad > 0) {
      var negative = text.charAt(0) === '-';
      var digits = negative ? text.slice(1) : text;
      while (digits.length < pad) digits = '0' + digits;
      text = (negative ? '-' : '') + digits;
    }
    return text;
  }

  function buildLabels(template, rows, opts) {
    opts = opts || {};
    var counter = opts.counterStart == null ? template.counter.start : U.number(opts.counterStart, template.counter.start);
    var step = template.counter.step;
    var serialElement = (template.elements || []).filter(function (el) {
      return el.type === 'barcode' && el.serial && el.serial.enabled;
    })[0] || null;
    var serials = serialElement ? serialValues(serialElement.serial) : [null];
    var perValueCopies = serialElement ? U.clamp(Math.round(U.number(serialElement.serial.copies, 1)), 1, 999) : 1;
    var labels = [];

    (rows || []).forEach(function (row) {
      if (labels.length >= 5000) return;
      var rowCopies = U.clamp(Math.round(U.number(row.copies, 1)), 0, 2000);
      serials.forEach(function (serialValue) {
        if (labels.length >= 5000) return;
        var copies = rowCopies * perValueCopies;
        for (var i = 0; i < copies; i++) {
          if (labels.length >= 5000) break;
          labels.push(buildValues(
            template,
            row.values || {},
            counter,
            serialElement ? formatSerialValue(serialElement.serial, serialValue) : null
          ));
          counter += step;
        }
      });
    });

    var globalCopies = U.clamp(Math.round(U.number(opts.globalCopies, 1)), 1, 2000);
    if (globalCopies > 1 && labels.length) {
      var base = labels;
      labels = [];
      for (var g = 0; g < globalCopies; g++) {
        for (var j = 0; j < base.length; j++) labels.push(base[j]);
      }
    }
    return labels;
  }

  function resolve(text, values) {
    return String(text == null ? '' : text).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, function (match, key) {
      return values && values[key] != null ? values[key] : '';
    });
  }

  function resolveHtml(html, values) {
    return String(html == null ? '' : html).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, function (match, key) {
      return U.escapeHtml(values && values[key] != null ? values[key] : '');
    });
  }

  function elementLabel(el) {
    if (el.type === 'table') return 'Таблица ' + el.rows + ' × ' + el.cols;
    if (el.type === 'text') {
      var source = el.html && el.html.trim() ? U.htmlToText(el.html) : String(el.text || '');
      var text = source.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, function (m, key) {
        return '{' + key + '}';
      });
      return text.length > 28 ? text.slice(0, 28) + '…' : (text || 'Текст');
    }
    if (el.type === 'barcode') return 'Штрихкод ' + el.symbology;
    return TYPE_NAMES[el.type] || el.type;
  }

  function newField(template, label) {
    var base = U.slug(label) || 'field';
    var keys = template.fields.map(function (f) { return f.key; });
    var key = base;
    var n = 2;
    while (keys.indexOf(key) >= 0 || BUILTIN_KEYS.indexOf(key) >= 0) {
      key = base + '_' + n;
      n++;
    }
    return { key: key, label: label || 'Новое поле', format: 'text', decimals: 0, suffix: '', defaultValue: '' };
  }

  function eanCheckDigit(body) {
    var sum = 0;
    for (var i = 0; i < body.length; i++) {
      var digit = Number(body[body.length - 1 - i]);
      sum += digit * (i % 2 === 0 ? 3 : 1);
    }
    return (10 - (sum % 10)) % 10;
  }

  function barcodeText(symbology, value) {
    var raw = String(value == null ? '' : value).trim();
    var digits = raw.replace(/\D/g, '');
    if (symbology === 'EAN13') {
      if (digits.length === 12) digits += eanCheckDigit(digits);
      if (digits.length === 13) {
        return digits.slice(0, 1) + ' ' + digits.slice(1, 7) + ' ' + digits.slice(7);
      }
    } else if (symbology === 'UPC') {
      if (digits.length === 11) digits += eanCheckDigit(digits);
      if (digits.length === 12) {
        return digits.slice(0, 1) + ' ' + digits.slice(1, 6) + ' ' + digits.slice(6, 11) + ' ' + digits.slice(11);
      }
    }
    return raw;
  }

  SP.model = {
    LABEL_PRESETS: LABEL_PRESETS,
    FONTS: FONTS,
    BARCODE_FORMATS: BARCODE_FORMATS,
    BUILTIN_KEYS: BUILTIN_KEYS,
    TYPE_NAMES: TYPE_NAMES,
    DESIGNER_SAMPLES: DESIGNER_SAMPLES,
    createTemplate: createTemplate,
    normalizeTemplate: normalizeTemplate,
    normalizeElement: normalizeElement,
    tableWeights: tableWeights,
    normalizeFields: normalizeFields,
    defaultFields: defaultFields,
    defaultSheet: defaultSheet,
    factory: factory,
    buildValues: buildValues,
    buildLabels: buildLabels,
    serialValues: serialValues,
    formatSerialValue: formatSerialValue,
    barcodeText: barcodeText,
    sampleValues: sampleValues,
    formatField: formatField,
    formatCounter: formatCounter,
    resolve: resolve,
    resolveHtml: resolveHtml,
    elementLabel: elementLabel,
    newField: newField,
    starterElements: starterElements
  };
})(window);
