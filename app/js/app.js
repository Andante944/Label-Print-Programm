/* StickerPrint — запуск приложения, вкладки, горячие клавиши */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;
  var ui = SP.ui;

  var designScreen = null;
  var printScreen = null;
  var saveState = null;
  var saveText = null;

  function setTabUI(tab) {
    document.querySelectorAll('#main-tabs .seg-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.dataset.tab === tab);
    });
    designScreen.classList.toggle('is-hidden', tab !== 'design');
    printScreen.classList.toggle('is-hidden', tab !== 'print');
    if (tab === 'design') {
      SP.designer.render();
      SP.designer.syncZoomSelect();
    }
  }

  function initTabs() {
    document.querySelectorAll('#main-tabs .seg-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        store.setTab(btn.dataset.tab);
      });
    });
    store.on('tab', function (tab) {
      setTabUI(tab);
    });
    setTabUI(store.state.tab || 'design');
  }

  function initTopActions() {
    document.getElementById('btn-undo').addEventListener('click', function () {
      store.undo();
      SP.templatesUI.render();
      SP.designer.render();
    });
    document.getElementById('btn-redo').addEventListener('click', function () {
      store.redo();
      SP.templatesUI.render();
      SP.designer.render();
    });
    document.getElementById('btn-print-top').addEventListener('click', function () {
      if (store.state.tab !== 'print') store.setTab('print');
      else SP.print.printNow();
    });

    function updateHistoryButtons() {
      document.getElementById('btn-undo').disabled = !store.canUndo();
      document.getElementById('btn-redo').disabled = !store.canRedo();
    }
    store.on('history', updateHistoryButtons);
    store.on('template', updateHistoryButtons);
    store.on('templates', updateHistoryButtons);
    updateHistoryButtons();
  }

  function initSaveState() {
    saveState = document.getElementById('save-state');
    saveText = document.getElementById('save-text');
    store.on('status', function (status) {
      if (!saveState) return;
      saveState.dataset.kind = status.kind;
      saveState.title = status.text;
      saveText.textContent = status.text;
    });
  }

  function isEditable(target) {
    if (!target || target.nodeType !== 1) return false;
    var tag = target.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
  }

  function isLetter(event, letter) {
    var code = event.code || '';
    if (code) return code === 'Key' + letter.toUpperCase();
    return String(event.key || '').toLowerCase() === letter;
  }

  function initShortcuts() {
    document.addEventListener('keydown', function (event) {
      if (document.querySelector('.modal-overlay')) return;
      var mod = event.ctrlKey || event.metaKey;

      if (mod && isLetter(event, 'o')) {
        event.preventDefault();
        SP.templatesUI.openTemplateDialog();
        return;
      }
      if (mod && event.shiftKey && isLetter(event, 's')) {
        event.preventDefault();
        if (store.active()) SP.templatesUI.exportTemplate(store.active().id);
        return;
      }
      if (mod && isLetter(event, 's')) {
        event.preventDefault();
        store.flush();
        ui.toast('Сохранено', 'ok', { timeout: 1600 });
        return;
      }
      if (mod && isLetter(event, 'p')) {
        event.preventDefault();
        if (store.state.tab !== 'print') store.setTab('print');
        else SP.print.printNow();
        return;
      }

      if (isEditable(event.target)) return;

      if (mod && isLetter(event, 'z')) {
        event.preventDefault();
        if (event.shiftKey) store.redo();
        else store.undo();
        SP.templatesUI.render();
        SP.designer.render();
        return;
      }
      if (mod && isLetter(event, 'y')) {
        event.preventDefault();
        store.redo();
        SP.templatesUI.render();
        SP.designer.render();
        return;
      }

      if (isEditable(event.target)) return;

      if (store.state.tab !== 'design') return;

      if (mod && isLetter(event, 'a')) {
        event.preventDefault();
        store.selectAll();
        SP.designer.render();
        return;
      }

      if (mod && isLetter(event, 'x')) {
        event.preventDefault();
        SP.designer.rotateView();
        return;
      }

      if (mod && isLetter(event, 'd')) {
        event.preventDefault();
        store.duplicateSelected();
        return;
      }
      if (mod && isLetter(event, 'c')) {
        if (store.copySelected()) event.preventDefault();
        return;
      }
      if (mod && isLetter(event, 'v')) {
        event.preventDefault();
        store.pasteClipboard();
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (store.selectedElement()) {
          event.preventDefault();
          store.deleteSelected();
        }
        return;
      }
      if (event.key === 'Escape') {
        store.selectElement(null);
        return;
      }
      if (event.key === 'F2') {
        event.preventDefault();
        SP.inspector.focusPrimary();
        return;
      }
      if (event.key.indexOf('Arrow') === 0) {
        if (!store.selectedElements().length) return;
        event.preventDefault();
        var step = event.shiftKey ? 5 : 0.5;
        if (event.key === 'ArrowLeft') SP.designer.nudge(-step, 0);
        if (event.key === 'ArrowRight') SP.designer.nudge(step, 0);
        if (event.key === 'ArrowUp') SP.designer.nudge(0, -step);
        if (event.key === 'ArrowDown') SP.designer.nudge(0, step);
      }
    });
  }

  function initTitle() {
    store.on('template', function (t) {
      document.title = (t ? t.name + ' — ' : '') + 'StickerPrint';
    });
  }

  function initLanguage() {
    var root = document.getElementById('lang-switch');
    function sync() {
      var lang = SP.i18n.getLang();
      if (root) {
        root.querySelectorAll('[data-lang]').forEach(function (btn) {
          var active = btn.dataset.lang === lang;
          btn.classList.toggle('is-active', active);
          btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
      }
      if (document.documentElement) document.documentElement.lang = lang;
    }

    if (root) {
      root.addEventListener('click', function (event) {
        var btn = U.closest(event.target, '[data-lang]');
        if (btn) SP.i18n.setLang(btn.dataset.lang);
      });
    }

    SP.i18n.onLangChange(function () {
      sync();
      var tasks = [
        function () { SP.templatesUI.render(); },
        function () { SP.designer.render(); },
        function () { SP.inspector.render(); },
        function () { SP.dataUI.render(); },
        function () { SP.print.renderSide(); },
        function () { SP.print.renderPreview(); }
      ];
      tasks.forEach(function (fn) {
        try { fn(); } catch (err) { console.error(err); }
      });
      try { SP.i18n.applyTranslations(document.body); } catch (err) { console.error(err); }
    });

    sync();
  }

  async function boot() {
    designScreen = document.getElementById('design-screen');
    printScreen = document.getElementById('print-screen');

    SP.templatesUI.init();
    SP.designer.init();
    SP.inspector.init();
    SP.dataUI.init();
    SP.print.init();
    SP.pageSetup.init();
    SP.updates.init();
    if (SP.fileImport) SP.fileImport.init();
    initTabs();
    initTopActions();
    initSaveState();
    initShortcuts();
    initTitle();
    initLanguage();

    await store.init();
    setTabUI(store.state.tab || 'design');
    SP.designer.render();
    SP.dataUI.render();

    if (window.desktop && window.desktop.takeOpenFile) {
      try {
        var pendingFile = await window.desktop.takeOpenFile();
        if (pendingFile) SP.templatesUI.openPath(pendingFile);
      } catch (err) { /* ignore */ }
    }

    if (window.desktop && window.desktop.appInfo) {
      try {
        var info = await window.desktop.appInfo();
        var badge = document.getElementById('version-badge');
        if (badge && info.version) badge.textContent = 'v' + info.version;
        if (info.dataDir) store.state.meta.dataDir = info.dataDir;
      } catch (err) { /* ignore */ }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Диагностические хуки (используются smoke-тестом)                    */
  /* ------------------------------------------------------------------ */

  function languageCheck() {
    try {
      var i18n = SP.i18n;
      var before = i18n.getLang();
      var btn = document.querySelector('#main-tabs .seg-btn[data-tab="design"]');
      var ruText = btn ? btn.textContent : '';
      var nameNode = document.querySelector('.tpl-name');
      var nameBefore = nameNode ? nameNode.textContent : '';
      var canvasHost = document.getElementById('canvas-label');
      var canvasBefore = canvasHost ? canvasHost.textContent : '';

      i18n.setLang('en');
      var enText = btn ? btn.textContent : '';
      var nameNodeEn = document.querySelector('.tpl-name');
      var nameAfter = nameNodeEn ? nameNodeEn.textContent : '';
      var canvasHostEn = document.getElementById('canvas-label');
      var canvasAfter = canvasHostEn ? canvasHostEn.textContent : '';
      var head = document.querySelector('#inspector .insp-head h3');
      var headEn = head ? head.textContent : '';
      var enOk = enText.indexOf('Design') >= 0 && headEn === 'Template';
      var userDataOk = nameAfter === nameBefore && canvasAfter === canvasBefore;

      i18n.setLang('ru');
      var backText = btn ? btn.textContent : '';
      var backOk = backText === ruText;
      var headBack = document.querySelector('#inspector .insp-head h3');
      var headBackText = headBack ? headBack.textContent : '';

      return {
        ok: enOk && userDataOk && backOk,
        enOk: enOk,
        backOk: backOk,
        userDataOk: userDataOk,
        ruText: ruText,
        enText: enText,
        backText: backText,
        headEn: headEn,
        headBack: headBackText
      };
    } catch (err) {
      return { ok: false, error: err.message, stack: err.stack };
    }
  }

  global.__SP_TEST__ = function () {
    try {
      var t = store.active();
      if (!t) return { ok: false, error: 'no active template' };
      var elementsAtStart = t.elements.length;
      var labels = M.buildLabels(t, [{ id: 'smoke', values: {}, copies: 2 }], {});
      var pages = SP.layout.buildPages(t, labels, { mode: t.printMode, sheet: t.sheet, offsets: t.offsets });
      var canvasElements = document.querySelectorAll('#canvas-label .sp-el').length;
      var barcodes = document.querySelectorAll('#canvas-label .sp-el-barcode svg').length;
      var qrs = document.querySelectorAll('#canvas-label .sp-el-qr svg').length;
      var qrOk = false;
      try {
        var qrSvg = SP.render.qrSvg('Тест QR: Этикетки 123', 'M');
        qrOk = !!(qrSvg && qrSvg.querySelector('path'));
      } catch (qrErr) {
        qrOk = false;
      }
      var sheetTemplate = store.templates().filter(function (x) { return x.printMode === 'sheet'; })[0] || t;
      var sheetValues = M.buildLabels(sheetTemplate, [{ id: 'smoke-sheet', values: {}, copies: 30 }], {});
      var sheetPages = SP.layout.sheetPages(sheetTemplate, sheetValues, sheetTemplate.sheet, sheetTemplate.offsets);
      var counterOk = labels.length >= 2 &&
        labels[0].counter === M.formatCounter(t.counter, t.counter.start) &&
        labels[1].counter === M.formatCounter(t.counter, t.counter.start + t.counter.step);
      var priceSample = M.buildValues(t, { price: '249' }, 1).price || '';
      var priceOk = priceSample === '249,00 MDL';

      var beforeCount = store.active().elements.length;
      var tempEl = store.addElement('text');
      var afterAdd = store.active().elements.length;
      var addedOk = afterAdd === beforeCount + 1;
      store.undo();
      var afterUndo = store.active().elements.length;
      var undoneOk = afterUndo === beforeCount;
      store.redo();
      var afterRedo = store.active().elements.length;
      var redoneOk = afterRedo === beforeCount + 1;
      store.selectElement(tempEl.id);
      store.deleteSelected();
      var afterDelete = store.active().elements.length;
      var restoredOk = afterDelete === beforeCount;
      var interactionOk = addedOk && undoneOk && redoneOk && restoredOk;
      var interactionDebug = { beforeCount: beforeCount, afterAdd: afterAdd, afterUndo: afterUndo, afterRedo: afterRedo, afterDelete: afterDelete };

      var csv = U.parseCsv('name;price\nТест;249,00');
      var csvOk = csv.headers.length === 2 && csv.rows.length === 1 && csv.rows[0][1] === '249,00';

      var testField = M.newField({ fields: [] }, 'Артикул поставщика');
      var slugOk = testField.key === 'artikul_postavshchika';
      var counterPadOk = M.formatCounter({ start: 1, step: 1, pad: 4, prefix: '№ ', suffix: '' }, 7) === '№ 0007';

      var eanOk = false;
      try {
        var eanSvg = SP.render.barcodeSvg('460123456789', 'EAN13');
        var eanText = M.barcodeText('EAN13', '460123456789');
        var upcText = M.barcodeText('UPC', '12345678901');
        eanOk = !!eanSvg && eanSvg.querySelectorAll('rect').length > 10 &&
          eanText === '4 601234 567893' && upcText === '1 23456 78901 2';
      } catch (eanErr) {
        eanOk = false;
      }

      var gridTest = SP.layout.grid({ widthMm: 70, heightMm: 37 }, {
        paperWidthMm: 210, paperHeightMm: 297,
        marginTop: 10, marginRight: 10, marginBottom: 10, marginLeft: 10,
        gapX: 2, gapY: 2, cols: 2, rows: 3, skip: 0
      });
      var sheetRowsOk = gridTest.cols === 2 && gridTest.rows === 3 &&
        gridTest.perPage === 6 && gridTest.positions.length === 6 &&
        gridTest.positions[0].x === 10 && gridTest.positions[1].x === 82 &&
        gridTest.positions[2].y === 49;

      var dirtyHtml = '<b onclick="alert(1)">bold</b><script>alert(1)</script><img src=x onerror="alert(1)"><span style="color:#c0392b;background-image:url(x)">red</span>';
      var cleanHtml = U.sanitizeRichHtml(dirtyHtml);
      var resolvedHtml = M.resolveHtml('<b>{{name}}</b>', { name: '<x>' });
      var richOk = cleanHtml.indexOf('<b') >= 0 && cleanHtml.indexOf('onclick') < 0 &&
        cleanHtml.indexOf('<script') < 0 && cleanHtml.indexOf('onerror') < 0 &&
        cleanHtml.indexOf('url(') < 0 && resolvedHtml.indexOf('&lt;x&gt;') >= 0;
      var wordRich = U.clipboardHtmlToRich('<p class=MsoNormal><b>Ж</b> обычный <span style="color:#c00000;font-size:30pt">К</span></p><p>2</p>');
      var wordEmpty = U.clipboardHtmlToRich('<div><p>&nbsp;</p><p>&nbsp;</p><p>Есть</p></div>');
      var wordSpaces = U.clipboardHtmlToRich('<div>\n  <p>A</p>\n  <p>B</p>\n</div>');
      var richPasteOk = wordRich.indexOf('<b>') >= 0 && wordRich.indexOf('color') >= 0 &&
        wordRich.indexOf('<br>') >= 0 && wordRich.indexOf('font-size') < 0 &&
        wordEmpty.indexOf('Есть') === 0 && wordEmpty.indexOf('<br') < 0 &&
        wordSpaces === 'A<br>B';

      var inlineEditOk = false;
      try {
        var inlineEl = store.active().elements.filter(function (e) { return e.type === 'text'; })[0];
        if (inlineEl) {
          store.selectElement(inlineEl.id);
          SP.designer.render();
          SP.designer.startInlineEdit(inlineEl, document.querySelector('.sp-el-text'));
          inlineEditOk = !!document.querySelector('.inline-edit-bar') &&
            !!document.querySelector('.sp-el.is-inline-editing');
          SP.designer.finishInlineEdit(false);
          inlineEditOk = inlineEditOk && !document.querySelector('.inline-edit-bar');
        }
      } catch (inlineErr) {
        inlineEditOk = false;
      }

      var dropOverlayOk = false;
      try {
        var transfer = new DataTransfer();
        transfer.items.add(new File(['test'], 'test.btw', { type: 'application/octet-stream' }));
        document.body.dispatchEvent(new DragEvent('dragenter', { dataTransfer: transfer, bubbles: true, cancelable: true }));
        dropOverlayOk = document.body.classList.contains('is-file-drag');
        document.body.dispatchEvent(new DragEvent('dragleave', { dataTransfer: transfer, bubbles: true, cancelable: true }));
        document.body.classList.remove('is-file-drag');
      } catch (dropErr) {
        dropOverlayOk = false;
      }

      var rotBefore = store.state.view.rotation || 0;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ч', code: 'KeyX', ctrlKey: true, bubbles: true, cancelable: true }));
      var rotateOk = ((store.state.view.rotation - rotBefore + 360) % 360) === 90;
      store.setView({ rotation: rotBefore });

      var serialTemplate = M.createTemplate({ widthMm: 58, heightMm: 40, starter: false });
      serialTemplate.elements.push(M.factory('barcode', {
        x: 1, y: 1, w: 40, h: 10, value: '{{serial}}',
        serial: { enabled: true, from: 20, to: 10, step: -1, copies: 10, pad: 0 }
      }));
      var serialRows = [{ id: 'r', values: {}, copies: 1 }];
      var serialLabels = M.buildLabels(serialTemplate, serialRows, { globalCopies: 1 });
      var serialTwice = M.buildLabels(serialTemplate, serialRows, { globalCopies: 2 });
      var serialOk = serialLabels.length === 110 && serialLabels[0].serial === '20' &&
        serialLabels[10].serial === '19' && serialLabels[100].serial === '10' &&
        serialTwice.length === 220 && serialTwice[110].serial === '20';
      var gapPages = SP.layout.thermalPages({ widthMm: 58, heightMm: 40 }, [{ serial: '1' }], { x: 0, y: 0 }, 3);
      var gapOk = gapPages.length === 1 && Math.abs(gapPages[0].heightMm - 43) < 0.001;

      var multiTemplate = {
        widthMm: 50, heightMm: 30, rollWidthMm: 104,
        thermalCols: 3, thermalGapXMm: 3, labelGapMm: 2
      };
      var multiInfo = SP.layout.thermalInfo(multiTemplate);
      var multiPages = SP.layout.thermalPages(multiTemplate, [{}, {}, {}], { x: 0, y: 0 }, 2);
      var thermalMultiOk = multiInfo.autoCols === 2 && multiInfo.cols === 2 &&
        multiInfo.pageWidth === 104 && multiInfo.pageHeight === 32 &&
        multiPages.length === 2 && multiPages[0].items.length === 2 &&
        multiPages[0].items[1].x === 53;

      var shortcutBase = store.active().elements.length;
      store.addElement('text');
      var shortcutAdded = store.active().elements.length === shortcutBase + 1;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'я', code: 'KeyZ', ctrlKey: true, bubbles: true, cancelable: true }));
      var shortcutUndo = store.active().elements.length === shortcutBase;
      store.addElement('text');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'в', code: 'KeyD', ctrlKey: true, bubbles: true, cancelable: true }));
      var shortcutDup = store.active().elements.length === shortcutBase + 2;
      store.undo();
      store.undo();
      var shortcutRestored = store.active().elements.length === shortcutBase;
      var tabBeforeShortcut = store.state.tab;
      if (tabBeforeShortcut !== 'design') store.setTab('design');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'з', code: 'KeyP', ctrlKey: true, bubbles: true, cancelable: true }));
      var shortcutPrint = store.state.tab === 'print';
      store.setTab(tabBeforeShortcut);
      var shortcutsOk = shortcutAdded && shortcutUndo && shortcutDup && shortcutRestored && shortcutPrint;

      var selectAllCount = 0;
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA', ctrlKey: true, bubbles: true, cancelable: true }));
      selectAllCount = store.state.selectionIds.length;
      var selectAllOk = selectAllCount === store.active().elements.filter(function (e) { return !e.hidden; }).length;
      store.selectElement(null);
      var canvasLabel = SP.render.labelNode(store.active(), {}, { mode: 'screen', canvas: true });
      var printLabel = SP.render.labelNode(store.active(), {}, { mode: 'print' });
      var outsideOk = canvasLabel.style.overflow === 'visible' && printLabel.style.overflow === 'hidden';

      t = store.active();
      var lang = languageCheck();
      return {
        ok: stateCheck(t, canvasElements, labels, elementsAtStart) && qrOk && counterOk && priceOk && interactionOk && csvOk && slugOk && counterPadOk && eanOk && shortcutsOk && selectAllOk && outsideOk && sheetRowsOk && richOk && richPasteOk && inlineEditOk && dropOverlayOk && rotateOk && serialOk && gapOk && thermalMultiOk && lang.ok,
        lang: lang,
        templates: store.templates().length,
        active: t.name,
        elements: t.elements.length,
        canvasElements: canvasElements,
        barcodes: barcodes,
        qrs: qrs,
        qrOk: qrOk,
        counterOk: counterOk,
        priceOk: priceOk,
        interactionOk: interactionOk,
        interactionDebug: interactionDebug,
        csvOk: csvOk,
        slugOk: slugOk,
        counterPadOk: counterPadOk,
        eanOk: eanOk,
        shortcutsOk: shortcutsOk,
        selectAllOk: selectAllOk,
        outsideOk: outsideOk,
        sheetRowsOk: sheetRowsOk,
        richOk: richOk,
        richPasteOk: richPasteOk,
        inlineEditOk: inlineEditOk,
        dropOverlayOk: dropOverlayOk,
        rotateOk: rotateOk,
        serialOk: serialOk,
        gapOk: gapOk,
        thermalMultiOk: thermalMultiOk,
        labels: labels.length,
        pages: pages.length,
        sheetPages: sheetPages.length,
        grid: SP.layout.summary(t, t.sheet),
        scale: SP.designer.getScale(),
        printers: store.state.printers.length,
        desktop: !!window.desktop
      };
    } catch (err) {
      return { ok: false, error: err.message, stack: err.stack };
    }
  };

  function stateCheck(t, canvasElements, labels, elementsAtStart) {
    if (!store.templates().length) return false;
    if (!t.elements.length) return false;
    if (canvasElements !== elementsAtStart) return false;
    if (!labels.length) return false;
    if (document.querySelectorAll('#canvas-label .sp-el-text').length === 0) return false;
    return true;
  }

  global.__SP_SMOKE_JOB__ = function () {
    var t = store.active();
    if (!t) return null;
    var rows = [{
      id: 'smoke',
      values: (function () {
        var v = {};
        t.fields.forEach(function (f) { v[f.key] = M.DESIGNER_SAMPLES[f.key] || f.defaultValue || f.label; });
        return v;
      })(),
      copies: 2
    }];
    var values = M.buildLabels(t, rows, {});
    return {
      mode: 'thermal',
      template: U.clone(t),
      values: values,
      sheet: JSON.parse(JSON.stringify(t.sheet)),
      offsets: JSON.parse(JSON.stringify(t.offsets)),
      pageSizeMm: { width: t.widthMm, height: t.heightMm },
      labelCount: values.length,
      expectedPages: values.length,
      createdAt: new Date().toISOString(),
      jobId: 'smoke-job'
    };
  };

  global.__SP_SMOKE_SHEET_JOB__ = function () {
    var t = store.templates().filter(function (x) { return x.printMode === 'sheet'; })[0];
    if (!t) return null;
    var rows = [{
      id: 'smoke-sheet',
      values: (function () {
        var v = {};
        t.fields.forEach(function (f) { v[f.key] = M.DESIGNER_SAMPLES[f.key] || f.defaultValue || f.label; });
        return v;
      })(),
      copies: 30
    }];
    var values = M.buildLabels(t, rows, {});
    return {
      mode: 'sheet',
      template: U.clone(t),
      values: values,
      sheet: JSON.parse(JSON.stringify(t.sheet)),
      offsets: JSON.parse(JSON.stringify(t.offsets)),
      pageSizeMm: { width: t.sheet.paperWidthMm, height: t.sheet.paperHeightMm },
      labelCount: values.length,
      expectedPages: SP.layout.sheetPages(t, values, t.sheet, t.offsets).length,
      createdAt: new Date().toISOString(),
      jobId: 'smoke-sheet-job'
    };
  };

  global.__SP_SMOKE_ALL_JOB__ = function () {
    var t = M.createTemplate({ widthMm: 100, heightMm: 150, name: 'Smoke all elements', starter: false });

    var canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px Arial';
    ctx.fillText('SP', 10, 42);

    t.elements.push(M.factory('text', {
      x: 4, y: 4, w: 92, h: 14,
      text: 'Проверка всех элементов',
      html: 'Проверка <b>всех</b> <span style="color:#c0392b">элементов</span>',
      fontSizePt: 15, bold: true
    }));
    t.elements.push(M.factory('text', { x: 4, y: 20, w: 92, h: 10, text: '{{name}}', fontSizePt: 10 }));
    t.elements.push(M.factory('barcode', { x: 4, y: 32, w: 92, h: 16, value: '{{sku}}', textSizePt: 7 }));
    t.elements.push(M.factory('qr', { x: 4, y: 52, w: 30, h: 30, value: 'https://etichete.eu/{{sku}}' }));
    t.elements.push(M.factory('image', { x: 38, y: 52, w: 20, h: 20, src: canvas.toDataURL('image/png') }));
    t.elements.push(M.factory('rect', { x: 62, y: 52, w: 34, h: 20, fill: '#e8effd', stroke: '#2563eb', strokeWidthMm: 0.5, radiusMm: 2 }));
    t.elements.push(M.factory('ellipse', { x: 62, y: 76, w: 34, h: 20, fill: '#ffffff', stroke: '#c0392b', strokeWidthMm: 0.5 }));
    t.elements.push(M.factory('line', { x: 4, y: 100, w: 92, h: 0.5, color: '#111111' }));
    t.elements.push(M.factory('text', { x: 4, y: 108, w: 92, h: 20, text: '{{price}}', fontSizePt: 26, bold: true }));
    t.elements.push(M.factory('table', {
      x: 4, y: 130, w: 92, h: 16,
      rows: 3, cols: 2,
      cells: [
        ['Товар', '{{name}}'],
        ['Цена', '{{price}}'],
        ['Код', '{{sku}}']
      ],
      fontSizePt: 6, paddingMm: 0.6
    }));

    var values = M.buildLabels(t, [{
      id: 'smoke-all',
      values: { name: 'Тестовая этикетка', sku: '7640164123456', price: '1990' },
      copies: 1
    }], {});

    return {
      mode: 'thermal',
      template: U.clone(t),
      values: values,
      sheet: JSON.parse(JSON.stringify(t.sheet)),
      offsets: { x: 0, y: 0 },
      pageSizeMm: { width: t.widthMm, height: t.heightMm },
      labelCount: values.length,
      expectedPages: 1,
      createdAt: new Date().toISOString(),
      jobId: 'smoke-all-job'
    };
  };

  global.__SP_SMOKE_PREPARE_PRINT_SCREEN__ = function () {    var t = store.templates().filter(function (x) { return x.printMode === 'sheet'; })[0];
    if (t) store.setActive(t.id);
    var rows = [];
    var names = ['Кофе зерновой 1 кг', 'Чай чёрный 250 г', 'Мёд цветочный 500 г'];
    for (var i = 0; i < names.length; i++) {
      var values = {};
      t.fields.forEach(function (f) {
        values[f.key] = f.key === 'name' ? names[i] : (M.DESIGNER_SAMPLES[f.key] || f.defaultValue || f.label);
      });
      rows.push({ id: 'row-' + i, values: values, copies: i === 0 ? 2 : 1 });
    }
    store.setRows(rows);
    store.setTab('print');
    SP.designer.render();
    SP.dataUI.render();
    SP.print.renderSide();
    SP.print.renderPreview();
    return true;
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
