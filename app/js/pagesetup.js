/* StickerPrint — настройка страницы: бумага, поля, колонки, строки, зазоры */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;
  var ui = SP.ui;

  var PAPER_PRESETS = [
    { id: 'a4', name: 'A4 — 210 × 297 мм', w: 210, h: 297 },
    { id: 'a5', name: 'A5 — 148 × 210 мм', w: 148, h: 210 },
    { id: 'letter', name: 'Letter — 216 × 279 мм', w: 216, h: 279 },
    { id: 'custom', name: 'Свой размер' }
  ];

  var modal = null;
  var draft = null;
  var refs = {};
  var resizeHandler = null;

  function esc(value) { return U.escapeHtml(value); }

  function getPath(object, path) {
    return path.split('.').reduce(function (acc, key) {
      return acc == null ? undefined : acc[key];
    }, object);
  }

  function setPath(object, path, value) {
    var parts = path.split('.');
    var cursor = object;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!cursor[parts[i]] || typeof cursor[parts[i]] !== 'object') cursor[parts[i]] = {};
      cursor = cursor[parts[i]];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function field(label, path, unit, extra) {
    return '<div><label class="mini-label">' + esc(label) + '</label>' +
      '<div class="unit-input"><input class="input compact" type="number" data-ps="' + path + '" ' +
      (extra || '') + '>' +
      (unit ? '<span class="unit">' + esc(unit) + '</span>' : '') + '</div></div>';
  }

  function paperPresetFor(w, h) {
    var match = PAPER_PRESETS.filter(function (p) {
      if (!p.w) return false;
      return (p.w === w && p.h === h) || (p.w === h && p.h === w);
    })[0];
    return match ? match.id : 'custom';
  }

  function labelPresetFor(w, h) {
    var match = M.LABEL_PRESETS.filter(function (p) {
      return p.widthMm === w && p.heightMm === h;
    })[0];
    return match ? match.id : 'custom';
  }

  function formHtml() {
    var paperOptions = PAPER_PRESETS.map(function (p) {
      return '<option value="' + p.id + '">' + esc(p.name) + '</option>';
    }).join('');

    return '<div class="ps-form">' +
      '<div class="ps-section">' +
      '<div class="ps-title">Режим печати</div>' +
      '<div class="seg-mini">' +
      '<button type="button" data-ps-mode="thermal">Термо (рулон)</button>' +
      '<button type="button" data-ps-mode="sheet">Лист A4</button>' +
      '</div>' +
      '</div>' +

      '<div class="ps-section ps-sheet-only">' +
      '<div class="ps-title">Бумага</div>' +
      '<select class="select" data-ps-paper>' + paperOptions + '</select>' +
      '<div class="insp-2col" style="margin-top:7px">' +
      field('Ширина', 'sheet.paperWidthMm', 'мм', 'min="50" max="500" step="0.5"') +
      field('Высота', 'sheet.paperHeightMm', 'мм', 'min="50" max="500" step="0.5"') +
      '</div>' +
      '<div class="seg-mini" style="margin-top:7px">' +
      '<button type="button" data-ps-orient="portrait">Книжная</button>' +
      '<button type="button" data-ps-orient="landscape">Альбомная</button>' +
      '</div>' +
      '</div>' +

      '<div class="ps-section ps-thermal-only">' +
      '<div class="ps-title">Термопечать</div>' +
      '<select class="select" data-ps="printMethod" data-ps-text="1">' +
      '<option value="direct">Термопечать (прямая)</option>' +
      '<option value="transfer">Термотрансфер</option>' +
      '</select>' +
      '<div class="insp-2col" style="margin-top:7px">' +
      field('Ширина рулона', 'rollWidthMm', 'мм', 'min="20" max="500" step="0.5"') +
      field('Колонок в ряд', 'thermalCols', '', 'min="1" max="10" step="1"') +
      field('Зазор между колонками', 'thermalGapXMm', 'мм', 'min="0" max="20" step="0.5"') +
      field('Зазор по длине рулона', 'labelGapMm', 'мм', 'min="0" max="20" step="0.5"') +
      '</div>' +
      '<div class="seg-mini" style="margin-top:6px">' +
      '<button type="button" data-ps-action="thermal-cols" data-cols="1">1 в ряд</button>' +
      '<button type="button" data-ps-action="thermal-cols" data-cols="2">2 в ряд</button>' +
      '<button type="button" data-ps-action="thermal-cols" data-cols="3">3 в ряд</button>' +
      '</div>' +
      '<div class="hint" style="margin-top:4px">Шаг = ширина этикетки + зазор по ширине. Количество в ряд ограничено шириной рулона и драйвером.</div>' +
      '</div>' +

      '<div class="ps-section ps-sheet-only">' +
      '<div class="ps-title">Поля листа</div>' +
      '<div class="insp-2col">' +
      field('Слева', 'sheet.marginLeft', 'мм', 'min="0" step="0.5"') +
      field('Справа', 'sheet.marginRight', 'мм', 'min="0" step="0.5"') +
      field('Сверху', 'sheet.marginTop', 'мм', 'min="0" step="0.5"') +
      field('Снизу', 'sheet.marginBottom', 'мм', 'min="0" step="0.5"') +
      '</div>' +
      '<button type="button" class="btn btn-ghost" style="width:100%;margin-top:7px;height:27px;font-size:11.5px" data-ps-action="reset">Сбросить поля (5 мм, зазор 2 мм)</button>' +
      '</div>' +

      '<div class="ps-section">' +
      '<div class="ps-title">Этикетка (Ш × В)</div>' +
      '<select class="select" data-ps-label>' +
      '<option value="custom">Свой размер</option>' +
      M.LABEL_PRESETS.map(function (p) {
        return '<option value="' + p.id + '">' + esc(p.name) + '</option>';
      }).join('') +
      '</select>' +
      '<div class="insp-2col" style="margin-top:7px">' +
      field('Ширина', 'widthMm', 'мм', 'min="10" max="420" step="0.5"') +
      field('Высота', 'heightMm', 'мм', 'min="10" max="420" step="0.5"') +
      '</div>' +
      '<div class="hint" style="margin-top:4px">Для термоэтикетки зазор добавляется к высоте страницы автоматически.</div>' +
      '</div>' +

      '<div class="ps-section ps-sheet-only">' +
      '<div class="ps-title">Сетка</div>' +
      '<div class="insp-2col">' +
      field('Колонок', 'sheet.cols', '', 'min="0" step="1"') +
      field('Строк', 'sheet.rows', '', 'min="0" step="1"') +
      field('Между колонками', 'sheet.gapX', 'мм', 'min="0" step="0.5"') +
      field('Между строками', 'sheet.gapY', 'мм', 'min="0" step="0.5"') +
      '</div>' +
      '<div class="hint" style="margin-top:4px">0 = автоматически по размеру листа.</div>' +
      '<button type="button" class="btn btn-soft" style="width:100%;margin-top:7px;height:28px" data-ps-action="auto">Авто (0 колонок / 0 строк)</button>' +
      '<div class="seg-mini" style="margin-top:6px">' +
      '<button type="button" data-ps-action="rows" data-rows="2">2 ряда (A4)</button>' +
      '<button type="button" data-ps-action="rows" data-rows="3">3 ряда (A4)</button>' +
      '<button type="button" data-ps-action="rows" data-rows="0">Авто</button>' +
      '</div>' +
      '</div>' +

      '<div class="ps-section">' +
      '<div class="ps-title">Смещение печати</div>' +
      '<div class="insp-2col">' +
      field('X', 'offsets.x', 'мм', 'step="0.1"') +
      field('Y', 'offsets.y', 'мм', 'step="0.1"') +
      '</div>' +
      '<div class="hint" style="margin-top:4px">Корректировка, если принтер сдвигает картинку.</div>' +
      '</div>' +

      '<div class="ps-section ps-sheet-only">' +
      '<div class="ps-title">Начало печати</div>' +
      '<div class="insp-2col">' +
      field('Пропуск ячеек', 'sheet.skip', '', 'min="0" step="1"') +
      '</div>' +
      '<div class="hint" style="margin-top:4px">Для начатого листа: сколько ячеек пропустить.</div>' +
      '</div>' +
      '</div>';
  }

  function previewHtml() {
    return '<div class="ps-preview-wrap">' +
      '<div class="ps-preview-title">Предпросмотр</div>' +
      '<canvas class="ps-canvas" id="ps-canvas"></canvas>' +
      '<div class="ps-summary" id="ps-summary"></div>' +
      '<div class="ps-warning" id="ps-warning"></div>' +
      '<div class="ps-legend" id="ps-legend">Пунктир — граница полей листа. Голубые ячейки — этикетки.</div>' +
      '</div>';
  }

  function refreshInputs() {
    if (!modal) return;
    var body = modal.body;
    body.querySelectorAll('[data-ps]').forEach(function (input) {
      var value = getPath(draft, input.dataset.ps);
      if (value == null) value = 0;
      input.value = value;
    });
    body.querySelectorAll('[data-ps-mode]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.psMode === draft.printMode);
    });
    var orientation = draft.sheet.paperWidthMm > draft.sheet.paperHeightMm ? 'landscape' : 'portrait';
    body.querySelectorAll('[data-ps-orient]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.psOrient === orientation);
    });
    var paper = body.querySelector('[data-ps-paper]');
    if (paper) paper.value = paperPresetFor(draft.sheet.paperWidthMm, draft.sheet.paperHeightMm);
    var labelPreset = body.querySelector('[data-ps-label]');
    if (labelPreset) labelPreset.value = labelPresetFor(draft.widthMm, draft.heightMm);
    var method = body.querySelector('[data-ps="printMethod"]');
    if (method) method.value = draft.printMethod || 'direct';
    var layout = body.querySelector('.ps-layout') || body;
    layout.dataset.mode = draft.printMode;
    body.dataset.mode = draft.printMode;
    var legend = body.querySelector('#ps-legend');
    if (legend) {
      legend.textContent = draft.printMode === 'sheet'
        ? 'Пунктир — граница полей листа. Голубые ячейки — этикетки.'
        : 'Голубые ячейки — этикетки. Пунктир — граница страницы.';
    }
  }

  function renderPreview() {
    if (!modal) return;
    var canvas = refs.canvas;
    if (!canvas) return;
    var dpr = window.devicePixelRatio || 1;
    var cssW = Math.max(280, canvas.clientWidth || 380);
    var cssH = 430;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.height = cssH + 'px';
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    var isSheet = draft.printMode === 'sheet';
    var labelW = U.clamp(U.number(draft.widthMm, 58), 1, 1000);
    var labelH = U.clamp(U.number(draft.heightMm, 40), 1, 1000);
    var gapMm = U.clamp(U.number(draft.labelGapMm, 0), 0, 20);
    var thermalInfo = isSheet ? null : SP.layout.thermalInfo(draft);
    var paperW = isSheet
      ? U.clamp(U.number(draft.sheet.paperWidthMm, 210), 1, 1000)
      : thermalInfo.pageWidth;
    var paperH = isSheet
      ? U.clamp(U.number(draft.sheet.paperHeightMm, 297), 1, 1000)
      : thermalInfo.pageHeight;
    var pad = 14;
    var scale = Math.min((cssW - pad * 2) / paperW, (cssH - pad * 2) / paperH);
    var ox = (cssW - paperW * scale) / 2;
    var oy = (cssH - paperH * scale) / 2;

    function X(mm) { return ox + mm * scale; }
    function Y(mm) { return oy + mm * scale; }

    ctx.fillStyle = 'rgba(16, 24, 40, 0.13)';
    ctx.fillRect(ox + 4, oy + 4, paperW * scale, paperH * scale);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(ox, oy, paperW * scale, paperH * scale);
    ctx.strokeStyle = '#cbd3de';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox + 0.5, oy + 0.5, paperW * scale, paperH * scale);

    var summary = [];
    var warnings = [];

    if (!isSheet) {
      if (gapMm > 0) {
        ctx.fillStyle = '#f0f3f7';
        ctx.fillRect(ox, oy + labelH * scale, thermalInfo.contentWidth * scale, gapMm * scale);
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = '#c3ccd8';
        ctx.strokeRect(ox + 0.5, oy + labelH * scale + 0.5, thermalInfo.contentWidth * scale, gapMm * scale);
        ctx.restore();
      }

      for (var ci = 0; ci < thermalInfo.cols; ci++) {
        var cx = ox + ci * (labelW + thermalInfo.gapX) * scale;
        ctx.fillStyle = '#e9effd';
        ctx.fillRect(cx, oy, labelW * scale, labelH * scale);
        ctx.strokeStyle = '#93aef1';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx + 0.5, oy + 0.5, labelW * scale, labelH * scale);
        if (labelW * scale > 42 && labelH * scale > 24) {
          ctx.fillStyle = '#2f5bb7';
          ctx.font = '600 11px "Segoe UI", Arial, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(ci + 1), cx + labelW * scale / 2, oy + labelH * scale / 2);
        }
      }

      summary.push('Страница: <strong>' + thermalInfo.pageWidth + ' × ' + thermalInfo.pageHeight + ' мм</strong>');
      summary.push('В ряд: <strong>' + thermalInfo.cols + '</strong> × ' + labelW + ' мм, зазор ' +
        thermalInfo.gapX + ' мм, шаг ' + (labelW + thermalInfo.gapX) + ' мм');
      summary.push('Зазор по длине: ' + thermalInfo.gapY + ' мм');
      if (thermalInfo.requestedCols > thermalInfo.autoCols) {
        warnings.push('В рулон ' + thermalInfo.rollWidth + ' мм помещается ' + thermalInfo.autoCols +
          ' в ряд; запрошено ' + thermalInfo.requestedCols + '. Ограничение драйвера/ширины рулона.');
      }
      if (thermalInfo.requestedCols === 1) {
        summary.push('Подсказка: для 2/3 в ряд увеличьте «Колонок в ряд» и ширину рулона.');
      }
    } else {
      var margins = {
        top: Math.max(0, U.number(draft.sheet.marginTop, 0)),
        right: Math.max(0, U.number(draft.sheet.marginRight, 0)),
        bottom: Math.max(0, U.number(draft.sheet.marginBottom, 0)),
        left: Math.max(0, U.number(draft.sheet.marginLeft, 0))
      };
      var gapX = Math.max(0, U.number(draft.sheet.gapX, 0));
      var gapY = Math.max(0, U.number(draft.sheet.gapY, 0));
      var sheetForGrid = Object.assign({}, draft.sheet, {
        marginTop: margins.top, marginRight: margins.right,
        marginBottom: margins.bottom, marginLeft: margins.left,
        gapX: gapX, gapY: gapY
      });
      var grid = SP.layout.grid({ widthMm: labelW, heightMm: labelH }, sheetForGrid);

      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#c3ccd8';
      ctx.strokeRect(
        X(margins.left) + 0.5,
        Y(margins.top) + 0.5,
        Math.max(0, grid.usableW) * scale,
        Math.max(0, grid.usableH) * scale
      );
      ctx.restore();

      var skip = U.clamp(Math.round(U.number(draft.sheet.skip, 0)), 0, grid.perPage - 1);
      for (var i = 0; i < grid.perPage; i++) {
        var pos = grid.positions[i];
        var cellX = X(pos.x);
        var cellY = Y(pos.y);
        var cellW = labelW * scale;
        var cellH = labelH * scale;

        if (i < skip) {
          ctx.save();
          ctx.setLineDash([3, 3]);
          ctx.strokeStyle = '#cbd3de';
          ctx.strokeRect(cellX + 0.5, cellY + 0.5, cellW, cellH);
          ctx.restore();
        } else {
          ctx.fillStyle = '#e9effd';
          ctx.fillRect(cellX, cellY, cellW, cellH);
          ctx.strokeStyle = '#93aef1';
          ctx.lineWidth = 1;
          ctx.strokeRect(cellX + 0.5, cellY + 0.5, cellW, cellH);
          if (cellW > 28 && cellH > 16) {
            ctx.fillStyle = '#2f5bb7';
            ctx.font = '600 10px "Segoe UI", Arial, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(i - skip + 1), cellX + cellW / 2, cellY + cellH / 2);
          }
        }
      }

      summary.push('Сетка: <strong>' + grid.cols + ' × ' + grid.rows + ' = ' + grid.perPage + ' шт. на лист</strong>');
      summary.push('Этикетка: ' + labelW + ' × ' + labelH + ' мм');
      summary.push('Поля: слева ' + margins.left + ' · справа ' + margins.right +
        ' · сверху ' + margins.top + ' · снизу ' + margins.bottom + ' мм');

      if (labelW > grid.usableW + 0.01 || labelH > grid.usableH + 0.01) {
        warnings.push('Этикетка не помещается в область листа: доступно ' +
          grid.usableW + ' × ' + grid.usableH + ' мм.');
      }
      if (grid.requestedCols > grid.autoCols) {
        warnings.push('Запрошено колонок: ' + grid.requestedCols + ', помещается: ' + grid.autoCols + '.');
      }
      if (grid.requestedRows > grid.autoRows) {
        warnings.push('Запрошено строк: ' + grid.requestedRows + ', помещается: ' + grid.autoRows + '.');
      }
      if (U.number(draft.sheet.skip, 0) > grid.perPage - 1) {
        warnings.push('Пропуск ячеек больше, чем ячеек на листе (' + grid.perPage + ').');
      }
    }

    refs.summary.innerHTML = summary.join('<br>');
    refs.warning.textContent = warnings.join(' ');
    refs.warning.className = 'ps-warning' + (warnings.length ? ' err' : '');
  }

  function onInput(event) {
    var input = U.closest(event.target, '[data-ps]');
    if (!input) return;
    var path = input.dataset.ps;
    if (input.dataset.psText) {
      setPath(draft, path, input.value);
      renderPreview();
      return;
    }
    var value = U.number(input.value, 0);

    if (path === 'widthMm' || path === 'heightMm') value = U.clamp(value, 10, 420);
    else if (path === 'rollWidthMm') value = U.clamp(value, 20, 500);
    else if (path === 'thermalCols') value = U.clamp(Math.round(value), 1, 10);
    else if (path === 'thermalGapXMm') value = U.clamp(value, 0, 20);
    else if (path.indexOf('paper') >= 0) value = U.clamp(value, 50, 500);
    else if (path === 'sheet.cols' || path === 'sheet.rows' || path === 'sheet.skip') value = Math.max(0, Math.round(value));
    else if (path === 'labelGapMm') value = U.clamp(value, 0, 20);
    else if (path.indexOf('margin') >= 0 || path.indexOf('gap') >= 0) value = Math.max(0, value);

    setPath(draft, path, value);
    renderPreview();
  }

  function onPaperChange(event) {
    var select = U.closest(event.target, '[data-ps-paper]');
    if (!select) return;
    var preset = PAPER_PRESETS.filter(function (p) { return p.id === select.value; })[0];
    if (!preset || !preset.w) return;
    draft.sheet.paperWidthMm = preset.w;
    draft.sheet.paperHeightMm = preset.h;
    refreshInputs();
    renderPreview();
  }

  function onLabelPresetChange(event) {
    var select = U.closest(event.target, '[data-ps-label]');
    if (!select || select.value === 'custom') return;
    var preset = M.LABEL_PRESETS.filter(function (p) { return p.id === select.value; })[0];
    if (!preset) return;
    draft.widthMm = preset.widthMm;
    draft.heightMm = preset.heightMm;
    if (draft.printMode !== 'sheet' && U.number(draft.labelGapMm, 0) === 0) {
      draft.labelGapMm = 2;
    }
    if (draft.printMode !== 'sheet' && U.number(draft.thermalGapXMm, 0) === 0) {
      draft.thermalGapXMm = 2;
    }
    refreshInputs();
    renderPreview();
  }

  function onClick(event) {
    var modeBtn = U.closest(event.target, '[data-ps-mode]');
    if (modeBtn) {
      draft.printMode = modeBtn.dataset.psMode === 'sheet' ? 'sheet' : 'thermal';
      refreshInputs();
      renderPreview();
      return;
    }

    var orientBtn = U.closest(event.target, '[data-ps-orient]');
    if (orientBtn) {
      var wantLandscape = orientBtn.dataset.psOrient === 'landscape';
      var currentLandscape = draft.sheet.paperWidthMm > draft.sheet.paperHeightMm;
      if (wantLandscape !== currentLandscape) {
        var tmp = draft.sheet.paperWidthMm;
        draft.sheet.paperWidthMm = draft.sheet.paperHeightMm;
        draft.sheet.paperHeightMm = tmp;
      }
      refreshInputs();
      renderPreview();
      return;
    }

    var actionBtn = U.closest(event.target, '[data-ps-action]');
    if (!actionBtn) return;
    if (actionBtn.dataset.psAction === 'auto') {
      draft.sheet.cols = 0;
      draft.sheet.rows = 0;
    } else if (actionBtn.dataset.psAction === 'thermal-cols') {
      draft.thermalCols = U.clamp(Math.round(U.number(actionBtn.dataset.cols, 1)), 1, 10);
    } else if (actionBtn.dataset.psAction === 'rows') {
      draft.printMode = 'sheet';
      draft.sheet.rows = Math.max(0, Math.round(U.number(actionBtn.dataset.rows, 0)));
    } else if (actionBtn.dataset.psAction === 'reset') {
      draft.sheet.marginTop = 5;
      draft.sheet.marginRight = 5;
      draft.sheet.marginBottom = 5;
      draft.sheet.marginLeft = 5;
      draft.sheet.gapX = 2;
      draft.sheet.gapY = 2;
      draft.sheet.cols = 0;
      draft.sheet.rows = 0;
      draft.sheet.skip = 0;
    }
    refreshInputs();
    renderPreview();
  }

  function applySettings() {
    var t = store.active();
    if (!t) return;
    var sheet = {
      paperWidthMm: U.clamp(U.number(draft.sheet.paperWidthMm, 210), 50, 500),
      paperHeightMm: U.clamp(U.number(draft.sheet.paperHeightMm, 297), 50, 500),
      marginTop: Math.max(0, U.number(draft.sheet.marginTop, 0)),
      marginRight: Math.max(0, U.number(draft.sheet.marginRight, 0)),
      marginBottom: Math.max(0, U.number(draft.sheet.marginBottom, 0)),
      marginLeft: Math.max(0, U.number(draft.sheet.marginLeft, 0)),
      gapX: Math.max(0, U.number(draft.sheet.gapX, 0)),
      gapY: Math.max(0, U.number(draft.sheet.gapY, 0)),
      cols: Math.max(0, Math.round(U.number(draft.sheet.cols, 0))),
      rows: Math.max(0, Math.round(U.number(draft.sheet.rows, 0))),
      skip: Math.max(0, Math.round(U.number(draft.sheet.skip, 0)))
    };

    store.mutate(function (template) {
      template.widthMm = U.clamp(U.number(draft.widthMm, 58), 10, 420);
      template.heightMm = U.clamp(U.number(draft.heightMm, 40), 10, 420);
      template.printMode = draft.printMode === 'sheet' ? 'sheet' : 'thermal';
      template.printMethod = draft.printMethod === 'transfer' ? 'transfer' : 'direct';
      template.labelGapMm = U.clamp(U.number(draft.labelGapMm, 0), 0, 20);
      template.rollWidthMm = U.clamp(U.number(draft.rollWidthMm, 104), 20, 500);
      template.thermalCols = U.clamp(Math.round(U.number(draft.thermalCols, 1)), 1, 10);
      template.thermalGapXMm = U.clamp(U.number(draft.thermalGapXMm, 2), 0, 20);
      template.sheet = sheet;
      template.offsets = {
        x: U.number(draft.offsets.x, 0),
        y: U.number(draft.offsets.y, 0)
      };
    });

    ui.toast('Настройки страницы применены', 'ok');
  }

  function open() {
    if (modal) return;
    var template = store.active();
    if (!template) return;

    draft = U.clone({
      widthMm: template.widthMm,
      heightMm: template.heightMm,
      printMode: template.printMode || 'thermal',
      printMethod: template.printMethod === 'transfer' ? 'transfer' : 'direct',
      labelGapMm: U.number(template.labelGapMm, 0),
      rollWidthMm: U.number(template.rollWidthMm, 104),
      thermalCols: U.number(template.thermalCols, 1),
      thermalGapXMm: U.number(template.thermalGapXMm, 2),
      sheet: Object.assign(M.defaultSheet(), template.sheet || {}),
      offsets: template.offsets || { x: 0, y: 0 }
    });

    var body = document.createElement('div');
    body.className = 'ps-layout';
    body.innerHTML = formHtml() + previewHtml();

    modal = ui.modal({
      title: 'Настройка страницы',
      width: 'ps-wide',
      body: body,
      backdropClose: false,
      onClose: function () {
        modal = null;
        refs = {};
        if (resizeHandler) window.removeEventListener('resize', resizeHandler);
      },
      actions: [
        {
          label: 'Сбросить',
          onClick: function () {
            draft = U.clone({
              widthMm: template.widthMm,
              heightMm: template.heightMm,
              printMode: template.printMode || 'thermal',
              printMethod: template.printMethod === 'transfer' ? 'transfer' : 'direct',
              labelGapMm: U.number(template.labelGapMm, 0),
              rollWidthMm: U.number(template.rollWidthMm, 104),
              thermalCols: U.number(template.thermalCols, 1),
              thermalGapXMm: U.number(template.thermalGapXMm, 2),
              sheet: Object.assign(M.defaultSheet(), template.sheet || {}),
              offsets: template.offsets || { x: 0, y: 0 }
            });
            refreshInputs();
            renderPreview();
            return false;
          }
        },
        { label: 'Отмена' },
        {
          label: 'Применить',
          kind: 'primary',
          onClick: function (close) {
            applySettings();
            close();
          }
        }
      ]
    });

    refs.canvas = body.querySelector('#ps-canvas');
    refs.summary = body.querySelector('#ps-summary');
    refs.warning = body.querySelector('#ps-warning');

    body.addEventListener('input', onInput);
    body.addEventListener('change', function (event) {
      onPaperChange(event);
      onLabelPresetChange(event);
      onInput(event);
    });
    body.addEventListener('click', onClick);

    resizeHandler = function () { renderPreview(); };
    window.addEventListener('resize', resizeHandler);

    refreshInputs();
    renderPreview();
    setTimeout(renderPreview, 60);
  }

  function init() {
    var button = document.getElementById('btn-page-setup');
    if (button) button.addEventListener('click', open);
  }

  SP.pageSetup = {
    init: init,
    open: open
  };
})(window);
