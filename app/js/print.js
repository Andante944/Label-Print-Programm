/* StickerPrint — экран данных, предпросмотр и печать */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;
  var ui = SP.ui;

  var sideEl = null;
  var previewEl = null;
  var previewSummaryEl = null;
  var busy = false;
  var sideMuted = false;
  var previewTimer = null;

  function esc(value) { return U.escapeHtml(value); }

  function init() {
    sideEl = document.getElementById('print-side');
    previewEl = document.getElementById('preview');
    previewSummaryEl = document.getElementById('preview-summary');

    sideEl.addEventListener('click', onSideClick);
    sideEl.addEventListener('change', onSideChange);
    sideEl.addEventListener('input', onSideInput);

    document.getElementById('btn-refresh-preview').addEventListener('click', function () {
      renderPreview();
    });

    store.on('tab', function (tab) {
      if (tab === 'print') {
        renderSide();
        renderPreview();
        if (!store.state.printers.length) store.refreshPrinters();
      }
    });
    store.on('printers', function () {
      if (store.state.tab === 'print' && !sideMuted) renderSide();
    });
    store.on('template', function () {
      if (store.state.tab === 'print' && !sideMuted) {
        renderSide();
        schedulePreview();
      }
    });
    store.on('data', function () {
      if (store.state.tab === 'print' && !sideMuted) schedulePreview();
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (store.state.tab !== 'print') return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(renderPreview, 160);
    });

    renderSide();
  }

  function schedulePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(renderPreview, 220);
  }

  /* ------------------------------------------------------------------ */
  /* Правая панель                                                       */
  /* ------------------------------------------------------------------ */

  function modeCards(t) {
    var mode = t.printMode || 'thermal';
    return '<div class="mode-cards">' +
      '<button type="button" class="mode-card' + (mode !== 'sheet' ? ' is-active' : '') + '" data-action="set-mode" data-mode="thermal">' +
      '<strong>Термо</strong><span>Рулон, одна этикетка на страницу</span></button>' +
      '<button type="button" class="mode-card' + (mode === 'sheet' ? ' is-active' : '') + '" data-action="set-mode" data-mode="sheet">' +
      '<strong>Лист A4</strong><span>Сетка наклеек на листе</span></button>' +
      '</div>';
  }

  function printerSection() {
    var printers = store.state.printers || [];
    var selected = store.state.lastPrinter;
    var options = printers.map(function (p) {
      return '<option data-i18n-skip value="' + esc(p.name) + '"' + (p.name === selected ? ' selected' : '') + '>' +
        esc(p.displayName || p.name) + (p.isDefault ? SP.i18n.t('print.defaultPrinter') : '') + '</option>';
    }).join('');
    if (!printers.length) options = '<option data-i18n-skip value="">' + esc(SP.i18n.t('print.noPrinters')) + '</option>';
    if (selected && printers.length && !printers.some(function (p) { return p.name === selected; })) {
      options = '<option data-i18n-skip value="' + esc(selected) + '" selected>' + esc(SP.i18n.t('print.printerMissing', { name: selected })) + '</option>' + options;
    }

    var html = '<div class="printer-row">' +
      '<select class="select" data-printer="1">' + options + '</select>' +
      '<button type="button" class="icon-btn" data-action="refresh-printers" title="Обновить список принтеров">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/></svg>' +
      '</button></div>' +
      '<div class="printer-links">' +
      '<button type="button" class="btn btn-soft" data-action="print-check">Проверка печати</button>' +
      '<button type="button" class="btn btn-soft" data-action="printer-properties">Настройки драйвера</button>' +
      '</div>';

    if (!printers.length) {
      html += '<div class="printer-empty">' +
        (window.desktop
          ? 'Принтеры не найдены. Установите принтер в Windows и нажмите обновить.'
          : 'Печать доступна в настольном приложении StickerPrint. В браузере список принтеров недоступен.') +
        '</div>';
    }
    return html;
  }

  function sheetSection(t) {
    if (t.printMode !== 'sheet') return '';
    var s = t.sheet;
    var grid = SP.layout.grid(t, s);
    return '<div class="side-section">' +
      '<div class="side-title">Раскладка листа</div>' +
      '<div class="side-meta"><span>Сетка</span><strong id="sheet-grid-val">' + grid.cols + ' × ' + grid.rows + ' = ' + grid.perPage + '</strong></div>' +
      '<div class="seg-mini" style="margin-top:6px">' +
      '<button type="button" data-action="sheet-rows" data-rows="2">2 ряда</button>' +
      '<button type="button" data-action="sheet-rows" data-rows="3">3 ряда</button>' +
      '<button type="button" data-action="sheet-rows" data-rows="0">Авто</button>' +
      '</div>' +
      '<div class="insp-2col" style="margin-top:7px">' +
      '<div><label class="mini-label">Колонок (0 авто)</label><input class="input compact" type="number" min="0" step="1" data-sheet-prop="cols" value="' + esc(s.cols) + '"></div>' +
      '<div><label class="mini-label">Строк (0 авто)</label><input class="input compact" type="number" min="0" step="1" data-sheet-prop="rows" value="' + esc(s.rows) + '"></div>' +
      '<div><label class="mini-label">Пропуск ячеек</label><input class="input compact" type="number" min="0" step="1" data-sheet-prop="skip" value="' + esc(s.skip) + '"></div>' +
      '<div><label class="mini-label">Поле верх/низ</label><div class="nudge" style="gap:3px">' +
      '<input class="input compact" type="number" min="0" step="0.5" data-sheet-prop="marginTop" value="' + esc(s.marginTop) + '" title="Сверху">' +
      '<input class="input compact" type="number" min="0" step="0.5" data-sheet-prop="marginBottom" value="' + esc(s.marginBottom) + '" title="Снизу">' +
      '</div></div>' +
      '<div><label class="mini-label">Поле лево/право</label><div class="nudge" style="gap:3px">' +
      '<input class="input compact" type="number" min="0" step="0.5" data-sheet-prop="marginLeft" value="' + esc(s.marginLeft) + '" title="Слева">' +
      '<input class="input compact" type="number" min="0" step="0.5" data-sheet-prop="marginRight" value="' + esc(s.marginRight) + '" title="Справа">' +
      '</div></div>' +
      '<div><label class="mini-label">Зазор между колонками, мм</label><input class="input compact" type="number" min="0" step="0.5" data-sheet-prop="gapX" value="' + esc(s.gapX) + '"></div>' +
      '<div><label class="mini-label">Зазор между строками, мм</label><input class="input compact" type="number" min="0" step="0.5" data-sheet-prop="gapY" value="' + esc(s.gapY) + '"></div>' +
      '<div><label class="mini-label">Бумага</label><div class="side-meta" style="padding:0"><strong>' + s.paperWidthMm + ' × ' + s.paperHeightMm + ' мм</strong></div></div>' +
      '</div>' +
      '<button type="button" class="btn btn-soft" style="width:100%;margin-top:7px;height:28px;font-size:11.5px" data-action="page-setup">Настройка страницы…</button>' +
      '</div>';
  }

  function offsetsSection(t) {
    return '<div class="side-section">' +
      '<div class="side-title">Смещение печати</div>' +
      '<div class="offset-grid">' +
      '<div><label class="mini-label">X, мм</label><div class="nudge">' +
      '<button type="button" data-action="offset" data-axis="x" data-delta="-0.5">−</button>' +
      '<input class="input compact" type="number" step="0.1" data-offset="x" value="' + esc(t.offsets.x) + '">' +
      '<button type="button" data-action="offset" data-axis="x" data-delta="0.5">+</button>' +
      '</div></div>' +
      '<div><label class="mini-label">Y, мм</label><div class="nudge">' +
      '<button type="button" data-action="offset" data-axis="y" data-delta="-0.5">−</button>' +
      '<input class="input compact" type="number" step="0.1" data-offset="y" value="' + esc(t.offsets.y) + '">' +
      '<button type="button" data-action="offset" data-axis="y" data-delta="0.5">+</button>' +
      '</div></div>' +
      '</div>' +
      '<div class="hint" style="margin-top:6px">Корректировка, если принтер сдвигает этикетку. Для A4 обычно 0.</div>' +
      '</div>';
  }

  function serialElementOf(t) {
    return (t.elements || []).filter(function (el) {
      return el.type === 'barcode' && el.serial && el.serial.enabled;
    })[0] || null;
  }

  function copiesFormula(t) {
    var rows = store.getRows().filter(function (r) { return U.number(r.copies, 0) > 0; });
    var rowCopies = rows.reduce(function (sum, r) { return sum + U.clamp(Math.round(U.number(r.copies, 0)), 0, 2000); }, 0);
    var serialEl = serialElementOf(t);
    var parts = [rowCopies + ' (строки)'];
    if (serialEl) {
      parts.push(M.serialValues(serialEl.serial).length + ' (номеров серии)');
      parts.push(serialEl.serial.copies + ' (на номер)');
    }
    parts.push(store.globalCopies() + ' (на макет)');
    return parts.join(' × ') + ' = ' + store.labelCount() + ' этикеток';
  }

  function refreshCopiesInfo() {
    if (!sideEl) return;
    var t = store.active();
    if (!t) return;
    var total = sideEl.querySelector('#print-total');
    if (total) total.textContent = String(store.labelCount());
    var formula = sideEl.querySelector('#print-copies-formula');
    if (formula) formula.textContent = copiesFormula(t);
  }

  function renderSide() {
    if (!sideEl) return;
    var t = store.active();
    if (!t) { sideEl.innerHTML = ''; return; }
    var labels = store.labelCount();
    var mode = t.printMode || 'thermal';
    var gap = U.number(t.labelGapMm, 0);
    var thermalInfo = SP.layout.thermalInfo(t);
    var pageSize = mode === 'sheet'
      ? t.sheet.paperWidthMm + ' × ' + t.sheet.paperHeightMm + ' мм'
      : thermalInfo.pageWidth + ' × ' + thermalInfo.pageHeight + ' мм';
    var serialElement = (t.elements || []).filter(function (el) {
      return el.type === 'barcode' && el.serial && el.serial.enabled;
    })[0] || null;

    var html = '';
    html += '<div class="side-section"><div class="side-title">Режим печати</div>' + modeCards(t) +
      '<div class="seg-mini" style="margin-top:6px">' +
      '<button type="button" data-action="sheet-rows" data-rows="2" data-to-sheet="1">2 ряда (A4)</button>' +
      '<button type="button" data-action="sheet-rows" data-rows="3" data-to-sheet="1">3 ряда (A4)</button>' +
      '</div>' +
      '<div class="hint" style="margin-top:5px">2/3 ряда — это раскладка на листе A4. Для термо-рулона одна этикетка на страницу.</div>' +
      '</div>';
    html += '<div class="side-section"><div class="side-title">Принтер</div>' + printerSection() + '</div>';
    html += '<div class="side-section">' +
      '<div class="side-title">Параметры</div>' +
      '<div class="side-meta"><span>Этикетка</span><strong>' + t.widthMm + ' × ' + t.heightMm + ' мм</strong></div>' +
      '<div class="side-meta"><span>Страница</span><strong>' + pageSize + '</strong></div>' +
      '<div class="side-meta"><span>Печать</span><strong>' + (mode === 'sheet' ? 'лист A4' : 'термо, по одной') + '</strong></div>' +
      '<div class="side-meta"><span>Всего этикеток</span><strong id="print-total">' + labels + '</strong></div>' +
      '<div class="side-meta"><span>' + esc(SP.i18n.t('print.template')) + '</span><strong data-i18n-skip>' + esc(t.name) + '</strong></div>' +
      '</div>';

    html += '<div class="side-section">' +
      '<div class="side-title">Копии</div>' +
      '<div class="insp-2col">' +
      '<div><label class="mini-label">Копий на макет</label><input class="input compact" type="number" min="1" max="2000" step="1" data-global-copies value="' + store.globalCopies() + '"></div>' +
      (serialElement
        ? '<div><label class="mini-label">Копий на каждый номер</label><input class="input compact" type="number" min="1" max="999" step="1" data-serial-copies value="' + serialElement.serial.copies + '"></div>'
        : '') +
      '</div>' +
      '<div class="hint" style="margin-top:5px" id="print-copies-formula">' + esc(copiesFormula(t)) + '</div>' +
      '</div>';

    if (serialElement && String(serialElement.value || '').indexOf('{{serial}}') < 0) {
      html += '<div class="printer-empty">В значении штрихкода нет <b>{{serial}}</b> — серия не подставится. Откройте штрихкод в дизайне и добавьте поле.</div>';
    }

    if (mode !== 'sheet') {
      html += '<div class="side-section">' +
        '<div class="side-title">Термопечать</div>' +
        '<select class="select" data-print-method>' +
        '<option value="direct"' + (t.printMethod !== 'transfer' ? ' selected' : '') + '>Термопечать (прямая)</option>' +
        '<option value="transfer"' + (t.printMethod === 'transfer' ? ' selected' : '') + '>Термотрансфер</option>' +
        '</select>' +
        '<div class="seg-mini" style="margin-top:6px">' +
        '<button type="button" data-action="thermal-cols" data-cols="1" class="' + (thermalInfo.cols === 1 ? 'is-active' : '') + '">1 в ряд</button>' +
        '<button type="button" data-action="thermal-cols" data-cols="2" class="' + (thermalInfo.cols === 2 ? 'is-active' : '') + '">2 в ряд</button>' +
        '<button type="button" data-action="thermal-cols" data-cols="3" class="' + (thermalInfo.cols === 3 ? 'is-active' : '') + '">3 в ряд</button>' +
        '</div>' +
        '<div class="insp-2col" style="margin-top:7px">' +
        '<div><label class="mini-label">Ширина рулона</label><input class="input compact" type="number" min="20" max="500" step="0.5" data-thermal-roll value="' + thermalInfo.rollWidth + '"></div>' +
        '<div><label class="mini-label">Колонок в ряд</label><input class="input compact" type="number" min="1" max="10" step="1" data-thermal-cols-input value="' + thermalInfo.requestedCols + '"></div>' +
        '<div><label class="mini-label">Зазор между колонками, мм</label><input class="input compact" type="number" min="0" max="20" step="0.5" data-thermal-gap-x value="' + thermalInfo.gapX + '"></div>' +
        '<div><label class="mini-label">Зазор по длине рулона, мм</label><input class="input compact" type="number" min="0" max="20" step="0.5" data-label-gap value="' + gap + '"></div>' +
        '</div>' +
        '<div class="hint" style="margin-top:5px">Зазор между колонками — пустая полоса между этикетками в ряду. Зазор по длине — пустая полоса между этикетками вдоль рулона (для отреза).</div>' +
        '<div class="hint" style="margin-top:4px">' +
        SP.i18n.t('print.thermalFits', {
          roll: thermalInfo.rollWidth,
          cols: thermalInfo.autoCols,
          step: t.widthMm + thermalInfo.gapX
        }) +
        (thermalInfo.requestedCols > thermalInfo.autoCols
          ? ' <span style="color:#b23a2c">' + esc(SP.i18n.t('print.thermalTooMany', { requested: thermalInfo.requestedCols })) + '</span>'
          : '') +
        '</div>' +
        '<button type="button" class="btn btn-ghost" style="width:100%;margin-top:6px;height:27px;font-size:11.5px" data-action="printer-properties">Настройки драйвера…</button>' +
        '<div class="hint" style="margin-top:4px">Метод печати и зазоры должны совпадать с драйвером.</div>' +
        '</div>';
    }

    html += sheetSection(t);
    html += offsetsSection(t);

    html += '<div class="side-section">' +
      '<div class="print-actions">' +
      '<button type="button" class="btn btn-primary" data-action="print"' + (busy ? ' disabled' : '') + '>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9V3h12v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M6 14h12v7H6z"/></svg>' +
      esc(SP.i18n.t('print.button')) + (labels ? ' (' + labels + ')' : '') + '</button>' +
      '<button type="button" class="btn btn-soft" data-action="pdf"' + (busy ? ' disabled' : '') + '>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v11"/><path d="m8 10 4 4 4-4"/><path d="M5 20h14"/></svg>' +
      'Сохранить PDF</button>' +
      '</div>' +
      (busy
        ? '<div class="print-progress"><span class="spinner"></span><span>Отправка задания…</span></div>'
        : '<div class="print-note">Печать без диалога на выбранный принтер. Масштаб 100%, поля 0.<br>Проверьте формат бумаги в драйвере принтера.</div>') +
      '</div>';

    sideEl.innerHTML = html;
  }

  /* ------------------------------------------------------------------ */
  /* Предпросмотр                                                        */
  /* ------------------------------------------------------------------ */

  function pageNode(t, page) {
    var node = document.createElement('div');
    node.style.position = 'relative';
    node.style.width = page.widthMm + 'mm';
    node.style.height = page.heightMm + 'mm';
    node.style.background = '#ffffff';
    node.style.overflow = 'hidden';
    page.items.forEach(function (item) {
      var label = SP.render.labelNode(t, item.values, { mode: 'print' });
      label.style.position = 'absolute';
      label.style.left = item.x + 'mm';
      label.style.top = item.y + 'mm';
      node.appendChild(label);
    });
    return node;
  }

  function wrapScaled(node, widthPx, heightPx, scale) {
    var wrap = document.createElement('div');
    wrap.className = 'preview-scale';
    wrap.style.position = 'relative';
    wrap.style.width = Math.max(1, widthPx * scale) + 'px';
    wrap.style.height = Math.max(1, heightPx * scale) + 'px';
    wrap.style.overflow = 'hidden';
    wrap.style.background = '#fff';
    node.style.transformOrigin = 'top left';
    node.style.transform = 'scale(' + scale + ')';
    wrap.appendChild(node);
    return wrap;
  }

  function currentLabels(t) {
    var rows = store.getRows().filter(function (r) { return U.number(r.copies, 0) > 0; });
    if (!rows.length) return [];
    return M.buildLabels(t, rows, { counterStart: store.counterStart(), globalCopies: store.globalCopies() });
  }

  function renderPreview() {
    if (!previewEl) return;
    var t = store.active();
    if (!t) { previewEl.innerHTML = ''; return; }
    var labels;
    try {
      labels = currentLabels(t);
    } catch (err) {
      previewEl.innerHTML = '<div class="preview-empty">' + esc(err.message) + '</div>';
      return;
    }

    if (!labels.length) {
      previewEl.innerHTML = '<div class="preview-empty"><strong>Нет данных для печати</strong>Заполните таблицу и укажите количество копий. Или нажмите «Пример» внизу таблицы.</div>';
      if (previewSummaryEl) previewSummaryEl.textContent = 'Нет этикеток';
      return;
    }

    var mode = t.printMode || 'thermal';
    var pages = SP.layout.buildPages(t, labels, { mode: mode, sheet: t.sheet, offsets: t.offsets });
    if (previewSummaryEl) {
      previewSummaryEl.textContent = SP.i18n.t('print.labelsPages', {
        labels: labels.length + ' ' + SP.i18n.labelWord(labels.length),
        pages: pages.length + ' ' + SP.i18n.pageWord(pages.length)
      });

      previewEl.innerHTML = '';
      var avail = Math.max(240, previewEl.clientWidth - 40);

      if (mode === 'sheet') {
        var page = pages[0];
        var pageW = page.widthMm * U.PX_PER_MM;
        var pageH = page.heightMm * U.PX_PER_MM;
        var scale = Math.min(1, avail / pageW, 500 / pageH);
        var block = document.createElement('div');
        block.className = 'preview-sheet';
        block.appendChild(wrapScaled(pageNode(t, page), pageW, pageH, scale));
        var caption = document.createElement('div');
        caption.className = 'preview-caption';
        caption.textContent = SP.i18n.t('print.sheetCaption', {
          pages: pages.length,
          summary: SP.layout.summary(t, t.sheet)
        });
        block.appendChild(caption);
        previewEl.appendChild(block);
        if (pages.length > 1) {
          var more = document.createElement('div');
          more.className = 'preview-more';
          more.textContent = SP.i18n.t('print.moreSheets', {
            n: pages.length - 1,
            word: SP.i18n.sheetWord(pages.length - 1)
          });
          previewEl.appendChild(more);
        }
      } else {
        var shown = labels.slice(0, 8);
        shown.forEach(function (values, index) {
          var blockT = document.createElement('div');
          blockT.className = 'preview-block';
          var w = t.widthMm * U.PX_PER_MM;
          var h = t.heightMm * U.PX_PER_MM;
          var s = Math.min(1.15, 190 / w, 150 / h);
          blockT.appendChild(wrapScaled(SP.render.labelNode(t, values, { mode: 'print' }), w, h, s));
          var cap = document.createElement('div');
          cap.className = 'preview-caption';
          cap.textContent = '№ ' + (index + 1);
          blockT.appendChild(cap);
          previewEl.appendChild(blockT);
        });
        if (labels.length > shown.length) {
          var moreT = document.createElement('div');
          moreT.className = 'preview-more';
          moreT.textContent = SP.i18n.t('print.moreLabels', {
            n: labels.length - shown.length,
            word: SP.i18n.labelWord(labels.length - shown.length)
          });
          previewEl.appendChild(moreT);
        }
      }
    }
  }

  function plural(n, forms) {
    var abs = Math.abs(n) % 100;
    var last = abs % 10;
    if (abs > 10 && abs < 20) return forms[2];
    if (last > 1 && last < 5) return forms[1];
    if (last === 1) return forms[0];
    return forms[2];
  }

  /* ------------------------------------------------------------------ */
  /* Действия панели                                                     */
  /* ------------------------------------------------------------------ */

  function onSideClick(event) {
    var actionEl = U.closest(event.target, '[data-action]');
    if (!actionEl) return;
    var action = actionEl.dataset.action;
    var t = store.active();
    if (!t) return;

    if (action === 'set-mode') {
      sideMuted = true;
      try {
        store.mutate(function (tpl) { tpl.printMode = actionEl.dataset.mode; });
      } finally {
        sideMuted = false;
      }
      renderSide();
      renderPreview();
    } else if (action === 'refresh-printers') {
      store.refreshPrinters().then(function (list) {
        ui.toast(list.length ? SP.i18n.t('print.foundPrinters', { n: list.length }) : SP.i18n.t('print.noPrintersFound'), list.length ? 'ok' : 'warn');
      });
    } else if (action === 'printer-properties') {
      openPrinterProperties(store.state.lastPrinter);
    } else if (action === 'print-check') {
      openPrintCheck();
    } else if (action === 'page-setup') {
      if (SP.pageSetup) SP.pageSetup.open();
    } else if (action === 'thermal-cols') {
      var cols = U.clamp(Math.round(U.number(actionEl.dataset.cols, 1)), 1, 10);
      sideMuted = true;
      try {
        store.mutate(function (tpl) { tpl.thermalCols = cols; });
      } finally {
        sideMuted = false;
      }
      renderSide();
      renderPreview();
    } else if (action === 'sheet-rows') {
      var rows = Math.max(0, Math.round(U.number(actionEl.dataset.rows, 0)));
      sideMuted = true;
      try {
        store.mutate(function (tpl) {
          if (actionEl.dataset.toSheet) tpl.printMode = 'sheet';
          tpl.sheet.rows = rows;
        });
      } finally {
        sideMuted = false;
      }
      renderSide();
      renderPreview();
    } else if (action === 'offset') {
      var axis = actionEl.dataset.axis;
      var delta = Number(actionEl.dataset.delta);
      store.mutate(function (tpl) {
        tpl.offsets[axis] = U.round(U.number(tpl.offsets[axis], 0) + delta, 2);
      }, { coalesce: 'print-offset:' + axis });
      var input = sideEl.querySelector('[data-offset="' + axis + '"]');
      if (input) input.value = t.offsets[axis];
      schedulePreview();
    } else if (action === 'print') {
      printNow();
    } else if (action === 'pdf') {
      pdfNow();
    } else if (action === 'edit-sheet') {
      store.selectElement(null);
      store.setTab('design');
    }
  }

  function onSideChange(event) {
    var select = event.target;
    if (select.dataset && select.dataset.printer) {
      store.setLastPrinter(select.value);
      schedulePreview();
      return;
    }
    if (select.dataset && 'printMethod' in select.dataset) {
      sideMuted = true;
      try {
        store.mutate(function (tpl) {
          tpl.printMethod = select.value === 'transfer' ? 'transfer' : 'direct';
        });
      } finally {
        sideMuted = false;
      }
      schedulePreview();
      return;
    }

    if (select.dataset && ('thermalColsInput' in select.dataset || 'thermalRoll' in select.dataset || 'thermalGapX' in select.dataset)) {
      var patch = {};
      if ('thermalColsInput' in select.dataset) patch.thermalCols = U.clamp(Math.round(U.number(select.value, 1)), 1, 10);
      if ('thermalRoll' in select.dataset) patch.rollWidthMm = U.clamp(U.number(select.value, 104), 20, 500);
      if ('thermalGapX' in select.dataset) patch.thermalGapXMm = U.clamp(U.number(select.value, 2), 0, 20);
      sideMuted = true;
      try {
        store.mutate(function (tpl) {
          Object.keys(patch).forEach(function (key) { tpl[key] = patch[key]; });
        });
      } finally {
        sideMuted = false;
      }
      renderSide();
      renderPreview();
    }
  }

  function onSideInput(event) {
    var input = event.target;
    if (!input.dataset) return;
    var t = store.active();
    if (!t) return;

    if ('globalCopies' in input.dataset) {
      store.setGlobalCopies(input.value);
      refreshCopiesInfo();
      schedulePreview();
      return;
    }

    if ('serialCopies' in input.dataset) {
      var serialEl = serialElementOf(t);
      if (serialEl) {
        var perValue = U.clamp(Math.round(U.number(input.value, 1)), 1, 999);
        sideMuted = true;
        try {
          store.updateElement(serialEl.id, { serial: Object.assign({}, serialEl.serial, { copies: perValue }) }, { coalesce: 'serial-copies' });
        } finally {
          sideMuted = false;
        }
      }
      refreshCopiesInfo();
      schedulePreview();
      return;
    }

    if ('labelGap' in input.dataset) {
      var gap = U.clamp(U.number(input.value, 0), 0, 20);
      sideMuted = true;
      try {
        store.mutate(function (tpl) { tpl.labelGapMm = gap; }, { coalesce: 'label-gap' });
      } finally {
        sideMuted = false;
      }
      schedulePreview();
      return;
    }

    if (input.dataset.sheetProp) {
      var prop = input.dataset.sheetProp;
      var value = Math.max(0, U.number(input.value, 0));
      if (prop === 'skip') {
        var currentGrid = SP.layout.grid(t, t.sheet);
        value = Math.min(value, currentGrid.perPage - 1);
        input.value = value;
      }
      sideMuted = true;
      try {
        store.mutate(function (tpl) {
          tpl.sheet[prop] = prop === 'cols' || prop === 'skip' ? Math.round(value) : value;
        }, { coalesce: 'sheet-side:' + prop });
      } finally {
        sideMuted = false;
      }
      var gridEl = sideEl.querySelector('#sheet-grid-val');
      if (gridEl) {
        var gridNow = SP.layout.grid(t, t.sheet);
        gridEl.textContent = gridNow.cols + ' × ' + gridNow.rows + ' = ' + gridNow.perPage;
      }
      schedulePreview();
      return;
    }

    if (input.dataset.offset) {
      var axis = input.dataset.offset;
      var val = U.number(input.value, 0);
      sideMuted = true;
      try {
        store.mutate(function (tpl) { tpl.offsets[axis] = val; }, { coalesce: 'offset-input:' + axis });
      } finally {
        sideMuted = false;
      }
      schedulePreview();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Проверка настроек печати                                            */
  /* ------------------------------------------------------------------ */

  function sampleRawValues(t) {
    var raw = {};
    t.fields.forEach(function (f) {
      raw[f.key] = f.defaultValue || M.DESIGNER_SAMPLES[f.key] || f.label;
    });
    return raw;
  }

  function buildSampleJob() {
    var t = store.active();
    if (!t) throw new Error('Нет активного шаблона');
    var mode = t.printMode || 'thermal';
    var values = [M.buildValues(t, sampleRawValues(t), t.counter.start)];
    return {
      mode: mode,
      template: U.clone(t),
      values: values,
      sheet: U.clone(t.sheet),
      offsets: U.clone(t.offsets),
      pageSizeMm: mode === 'sheet'
        ? { width: t.sheet.paperWidthMm, height: t.sheet.paperHeightMm }
        : { width: t.widthMm, height: t.heightMm },
      printer: { deviceName: store.state.lastPrinter || '' },
      labelCount: 1,
      createdAt: new Date().toISOString()
    };
  }

  function checkRow(kind, label, value) {
    return '<div class="check-row"><span class="check-dot ' + kind + '"></span>' +
      '<span class="check-label">' + esc(label) + '</span>' +
      '<span class="check-value">' + value + '</span></div>';
  }

  function setCheckStatus(bodyEl, text, isError) {
    var el = bodyEl && bodyEl.querySelector ? bodyEl.querySelector('#print-test-status') : null;
    if (!el) return;
    el.textContent = text;
    el.style.color = isError ? '#b23a2c' : '#117a56';
  }

  function openPrinterProperties(name) {
    if (!name) {
      ui.toast('Сначала выберите принтер в списке', 'warn');
      return;
    }
    if (!window.desktop || !window.desktop.openPrinterProperties) {
      ui.toast('Настройки драйвера открываются в приложении StickerPrint', 'warn');
      return;
    }
    window.desktop.openPrinterProperties(name).then(function (res) {
      if (res && !res.ok) ui.toast(res.error || SP.i18n.t('print.driverOpenFailed'), 'error');
      else ui.toast(SP.i18n.t('print.openingDriver', { printer: name }), 'ok');
    }).catch(function (err) {
      ui.toast(SP.i18n.t('print.settingsOpenError', { message: err.message }), 'error');
    });
  }

  function openPrintCheck() {
    var t = store.active();
    if (!t) return;
    var name = store.state.lastPrinter || '';
    var printer = (store.state.printers || []).filter(function (p) { return p.name === name; })[0] || null;
    var mode = t.printMode || 'thermal';
    var thermalInfo = SP.layout.thermalInfo(t);
    var gap = thermalInfo.gapY;
    var pageText = mode === 'sheet'
      ? SP.i18n.t('check.pageSheet', { w: t.sheet.paperWidthMm, h: t.sheet.paperHeightMm })
      : SP.i18n.t('check.pageLabel', {
        w: thermalInfo.pageWidth,
        h: thermalInfo.pageHeight,
        lw: t.widthMm,
        lh: t.heightMm,
        gap: gap
      });
    var grid = mode === 'sheet' ? SP.layout.summary(t, t.sheet) : '';
    var copies = store.labelCount();
    var driverHint = mode === 'sheet'
      ? SP.i18n.t('check.driverHint')
      : SP.i18n.t('check.driverHintThermal', { w: thermalInfo.pageWidth, h: thermalInfo.pageHeight });

    var body = '<div class="modal-message">' +
      '<div class="check-grid">' +
      checkRow(name ? (printer ? 'ok' : 'bad') : 'bad', SP.i18n.t('check.printer'),
        name ? esc(name) + (printer ? SP.i18n.t('check.found') : SP.i18n.t('check.missing')) : SP.i18n.t('check.notSelected')) +
      checkRow('ok', SP.i18n.t('check.mode'), mode === 'sheet' ? SP.i18n.t('insp.sheet') : SP.i18n.t('print.thermalRoll')) +
      (mode !== 'sheet' ? checkRow('ok', SP.i18n.t('check.method'), t.printMethod === 'transfer' ? SP.i18n.t('print.transfer') : SP.i18n.t('print.thermal')) : '') +
      checkRow('ok', SP.i18n.t('check.page'), esc(pageText)) +
      (mode !== 'sheet'
        ? checkRow(thermalInfo.cols === thermalInfo.requestedCols ? 'ok' : 'bad', SP.i18n.t('check.across'),
          esc(SP.i18n.t('check.acrossValue', {
            cols: thermalInfo.cols,
            requested: thermalInfo.requestedCols,
            roll: thermalInfo.rollWidth
          })))
        : '') +
      (mode !== 'sheet' ? checkRow('ok', SP.i18n.t('check.gap'), SP.i18n.t('check.gapValue', { gap: gap })) : '') +
      (grid ? checkRow('ok', SP.i18n.t('check.layout'), esc(grid)) : '') +
      checkRow(copies > 0 ? 'ok' : 'info', SP.i18n.t('check.inTable'), esc(SP.i18n.t('print.labelsCount', { n: copies, word: SP.i18n.labelWord(copies) }))) +
      checkRow('ok', SP.i18n.t('check.offset'), esc(SP.i18n.t('check.offsetValue', { x: t.offsets.x, y: t.offsets.y }))) +
      checkRow('info', SP.i18n.t('check.driver'), esc(SP.i18n.t('check.driverUnknown'))) +
      '</div>' +
      '<p style="margin-bottom:6px">' + esc(SP.i18n.t('check.driverWhat')) + ' <b>' + esc(driverHint) + '</b>' + esc(SP.i18n.t('check.driverNative')) + '</p>' +
      '<p class="hint" style="margin:0 0 6px">' + esc(SP.i18n.t('check.demoHint')) + '</p>' +
      '<div id="print-test-status" class="hint" style="min-height:18px;margin:0"></div>' +
      '</div>';

    ui.modal({
      title: 'Проверка настроек печати',
      body: body,
      width: 'wide',
      actions: [
        {
          label: 'Настройки драйвера',
          onClick: function () { openPrinterProperties(name); return false; }
        },
        {
          label: 'PDF-проверка',
          onClick: function (close) { printSamplePdf(close); return false; }
        },
        {
          label: 'Тест 1 шт.',
          kind: 'primary',
          onClick: function (close, bodyEl) { printSampleTest(close, bodyEl); return false; }
        },
        { label: 'Закрыть' }
      ]
    });
  }

  async function printSampleTest(close, bodyEl) {
    var job;
    try {
      job = buildSampleJob();
    } catch (err) {
      ui.toast(err.message, 'error');
      return;
    }
    if (!job.printer.deviceName) {
      setCheckStatus(bodyEl, SP.i18n.t('print.selectPrinterRight'), true);
      return;
    }
    if (!window.desktop || !window.desktop.printJob) {
      setCheckStatus(bodyEl, SP.i18n.t('print.desktopOnly'), true);
      return;
    }
    var problems = store.validateJob(job);
    if (problems.length) {
      close();
      showProblems(problems, job);
      return;
    }

    setCheckStatus(bodyEl, SP.i18n.t('print.sendingLabel', { printer: job.printer.deviceName }), false);
    setBusy(true);
    try {
      var result = await window.desktop.printJob(job);
      setBusy(false);
      if (!result || !result.ok) {
        close();
        showPrintError(result && result.error ? result.error : 'Принтер вернул ошибку', job);
        return;
      }
      setCheckStatus(bodyEl, SP.i18n.t('print.testSent', { printer: job.printer.deviceName }), false);
      ui.toast(SP.i18n.t('print.testSentToast'), 'ok');
      if (result.warning) ui.toast(result.warning, 'warn');
    } catch (err) {
      setBusy(false);
      close();
      showPrintError(err.message || String(err), job);
    }
  }

  async function printSamplePdf(close) {
    var job;
    try {
      job = buildSampleJob();
    } catch (err) {
      ui.toast(err.message, 'error');
      return;
    }
    if (!window.desktop || !window.desktop.exportPdf) {
      ui.toast('Сохранение PDF доступно в приложении StickerPrint', 'warn');
      return;
    }
    var problems = store.validateJob(job).filter(function (p) {
      return p.indexOf('принтер') < 0 && p.indexOf('Принтер') < 0;
    });
    if (problems.length) {
      close();
      showProblems(problems, job);
      return;
    }
    setBusy(true);
    try {
      var result = await window.desktop.exportPdf(job);
      if (result && result.ok) ui.toast(SP.i18n.t('print.pdfCheckSaved', { path: result.path }), 'ok', { timeout: 7000 });
      else if (result && !result.canceled) ui.toast(result.error || SP.i18n.t('print.pdfSaveFailed'), 'error');
    } catch (err) {
      ui.toast('Не удалось сохранить PDF: ' + err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Печать                                                              */
  /* ------------------------------------------------------------------ */

  function setBusy(value) {
    busy = value;
    renderSide();
  }

  function buildJobOrExplain() {
    var t = store.active();
    if (!t) throw new Error('Нет активного шаблона');
    return store.buildJob(t.printMode || 'thermal');
  }

  function showProblems(problems, job) {
    var list = '<ul>' + problems.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
    ui.modal({
      title: 'Нельзя отправить на печать',
      width: 'narrow',
      body: '<div class="modal-message"><p>Исправьте следующее:</p>' + list + '</div>',
      actions: [
        { label: 'Открыть дизайн', onClick: function () { store.setTab('design'); } },
        { label: 'Понятно', kind: 'primary' }
      ]
    });
  }

  function showPrintError(message, job) {
    var body = '<div class="modal-message"><p><b>Принтер вернул ошибку:</b></p><p>' + esc(message) + '</p>' +
      '<p>Что проверить:</p><ul>' +
      '<li>Принтер включён, подключён и не в паузе.</li>' +
      '<li>В драйвере принтера задан формат ' + (job ? job.pageSizeMm.width + ' × ' + job.pageSizeMm.height + ' мм' : 'бумаги') + ' и поля 0.</li>' +
      '<li>Для термопринтеров нужен родной драйвер (Zebra, TSC, Xprinter), а не универсальный.</li>' +
      '<li>Масштаб печати — 100%, без «вписать в страницу».</li>' +
      '</ul></div>';
    ui.modal({
      title: 'Ошибка печати',
      width: 'narrow',
      body: body,
      actions: [{ label: 'Закрыть', kind: 'primary' }]
    });
  }

  async function printNow() {
    if (busy) return;
    var job;
    try {
      job = buildJobOrExplain();
    } catch (err) {
      ui.toast(err.message, 'error');
      return;
    }

    if (!window.desktop || !window.desktop.printJob) {
      ui.modal({
        title: 'Печать в приложении',
        width: 'narrow',
        body: '<div class="modal-message"><p>Печать работает в настольном приложении StickerPrint. Запустите <b>StickerPrint</b> (start.bat или установленное приложение) и повторите.</p></div>',
        actions: [{ label: 'Понятно', kind: 'primary' }]
      });
      return;
    }

    var problems = store.validateJob(job);
    if (problems.length) {
      showProblems(problems, job);
      return;
    }

    setBusy(true);
    try {
      var result = await window.desktop.printJob(job);
      if (!result || !result.ok) {
        showPrintError(result && result.error ? result.error : 'Неизвестная ошибка', job);
      } else {
        ui.toast(SP.i18n.t('print.sentCount', {
          n: job.labelCount,
          word: SP.i18n.labelWord(job.labelCount)
        }), 'ok');
        if (result.warning) ui.toast(result.warning, 'warn');
      }
    } catch (err) {
      showPrintError(err.message || String(err), job);
    } finally {
      setBusy(false);
    }
  }

  async function pdfNow() {
    if (busy) return;
    var job;
    try {
      job = buildJobOrExplain();
    } catch (err) {
      ui.toast(err.message, 'error');
      return;
    }

    if (!window.desktop || !window.desktop.exportPdf) {
      ui.modal({
        title: 'PDF в приложении',
        width: 'narrow',
        body: '<div class="modal-message"><p>Сохранение PDF работает в настольном приложении StickerPrint.</p></div>',
        actions: [{ label: 'Понятно', kind: 'primary' }]
      });
      return;
    }

    var problems = store.validateJob(job).filter(function (p) { return p.indexOf('принтер') < 0 && p.indexOf('Принтер') < 0; });
    if (problems.length) {
      showProblems(problems, job);
      return;
    }

    setBusy(true);
    try {
      var result = await window.desktop.exportPdf(job);
      if (result && result.canceled) return;
      if (!result || !result.ok) {
        showPrintError(result && result.error ? result.error : 'Не удалось сохранить PDF', job);
      } else {
        ui.toast(SP.i18n.t('print.pdfSaved', { path: result.path }), 'ok', { timeout: 7000 });
      }
    } catch (err) {
      ui.toast('Не удалось сохранить PDF: ' + err.message, 'error');
    } finally {
      setBusy(false);
    }
  }

  SP.print = {
    init: init,
    renderSide: renderSide,
    renderPreview: renderPreview,
    schedulePreview: schedulePreview,
    printNow: printNow,
    pdfNow: pdfNow
  };
})(window);
