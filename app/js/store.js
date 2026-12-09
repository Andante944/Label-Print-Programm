/* StickerPrint — состояние, история, сохранение */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;

  var LS_KEY = 'stickerprint.state.v1';
  var HISTORY_LIMIT = 80;

  var state = {
    templates: [],
    activeId: null,
    selectionId: null,
    selectionIds: [],
    tab: 'design',
    printers: [],
    lastPrinter: '',
    view: { zoom: 'fit', grid: true, snap: true, rotation: 0 },
    drafts: {},
    status: { text: 'Готово', kind: 'idle' },
    meta: {}
  };

  var listeners = {};
  var history = {};
  var saveTimers = { templates: null, settings: null };
  var lastPush = { key: null, at: 0 };
  var initialized = false;
  var saveInFlight = null;

  function on(event, fn) {
    (listeners[event] = listeners[event] || []).push(fn);
    return function () {
      listeners[event] = listeners[event].filter(function (f) { return f !== fn; });
    };
  }

  function emit(event, payload) {
    (listeners[event] || []).forEach(function (fn) {
      try { fn(payload); } catch (err) { console.error(err); }
    });
  }

  function active() {
    return state.templates.filter(function (t) { return t.id === state.activeId; })[0] || null;
  }

  function findTemplate(id) {
    return state.templates.filter(function (t) { return t.id === id; })[0] || null;
  }

  function setStatus(text, kind) {
    state.status = { text: text, kind: kind || 'idle' };
    emit('status', state.status);
  }

  /* ------------------------------------------------------------------ */
  /* История                                                             */
  /* ------------------------------------------------------------------ */

  function stackOf(id) {
    if (!history[id]) history[id] = { undo: [], redo: [] };
    return history[id];
  }

  function pushHistory(templateId, json, coalesceKey) {
    var now = Date.now();
    if (coalesceKey && lastPush.key === coalesceKey && now - lastPush.at < 900) {
      lastPush.at = now;
      return;
    }
    lastPush = { key: coalesceKey || null, at: now };
    var st = stackOf(templateId);
    st.undo.push(json);
    if (st.undo.length > HISTORY_LIMIT) st.undo.shift();
    st.redo = [];
    emit('history');
  }

  function canUndo() {
    return !!(state.activeId && stackOf(state.activeId).undo.length);
  }

  function canRedo() {
    return !!(state.activeId && stackOf(state.activeId).redo.length);
  }

  function undo() {
    var t = active();
    if (!t) return;
    var st = stackOf(t.id);
    var entry = st.undo.pop();
    if (!entry) return;
    st.redo.push(JSON.stringify(t));
    replaceActive(JSON.parse(entry));
    lastPush = { key: null, at: 0 };
    emit('history');
  }

  function redo() {
    var t = active();
    if (!t) return;
    var st = stackOf(t.id);
    var entry = st.redo.pop();
    if (!entry) return;
    st.undo.push(JSON.stringify(t));
    replaceActive(JSON.parse(entry));
    lastPush = { key: null, at: 0 };
    emit('history');
  }

  function replaceActive(raw) {
    var normalized = M.normalizeTemplate(raw);
    var index = state.templates.findIndex(function (t) { return t.id === state.activeId; });
    if (index < 0) return;
    normalized.id = state.activeId;
    state.templates[index] = normalized;
    if (state.selectionId && !normalized.elements.some(function (e) { return e.id === state.selectionId; })) {
      state.selectionId = null;
      state.selectionIds = [];
    }
    emit('template', normalized);
    emit('selection', state.selectionId);
    scheduleSave('templates');
  }

  /* ------------------------------------------------------------------ */
  /* Изменение шаблона                                                   */
  /* ------------------------------------------------------------------ */

  function touch(template) {
    template.updatedAt = new Date().toISOString();
  }

  function mutate(fn, opts) {
    var t = active();
    if (!t) return t;
    var o = opts || {};
    var before = o.history === false ? null : JSON.stringify(t);
    fn(t);
    touch(t);
    if (before) pushHistory(t.id, before, o.coalesce);
    emit('template', t);
    scheduleSave('templates');
    return t;
  }

  function beginGesture() {
    var t = active();
    if (!t) return;
    pushHistory(t.id, JSON.stringify(t), null);
  }

  function endGesture() {
    var t = active();
    if (!t) return;
    touch(t);
    emit('template', t);
    scheduleSave('templates');
  }

  /* ------------------------------------------------------------------ */
  /* Шаблоны                                                             */
  /* ------------------------------------------------------------------ */

  function addTemplate(template, options) {
    var t = M.normalizeTemplate(template);
    state.templates.push(t);
    if (!options || options.activate !== false) {
      state.activeId = t.id;
      state.selectionId = null;
      state.selectionIds = [];
      ensureDraft(t);
    }
    emit('templates');
    emit('template', t);
    emit('selection', null);
    scheduleSave('templates');
    scheduleSave('settings');
    return t;
  }

  function createNewTemplate(opts) {
    var t = M.createTemplate(opts || {});
    var preset = M.LABEL_PRESETS.filter(function (p) { return p.id === (opts && opts.presetId); })[0];
    if (preset) t.printMode = preset.mode;
    if (opts && (opts.printMode === 'sheet' || opts.printMode === 'thermal')) t.printMode = opts.printMode;
    return addTemplate(t);
  }

  function duplicateTemplate(id) {
    var src = findTemplate(id || state.activeId);
    if (!src) return null;
    var copy = M.normalizeTemplate(U.clone(src));
    copy.id = U.uid('tpl');
    copy.name = src.name + ' (копия)';
    copy.createdAt = new Date().toISOString();
    copy.updatedAt = copy.createdAt;
    var index = state.templates.indexOf(src);
    state.templates.splice(index + 1, 0, copy);
    state.activeId = copy.id;
    state.selectionId = null;
    state.selectionIds = [];
    ensureDraft(copy);
    emit('templates');
    emit('template', copy);
    emit('selection', null);
    scheduleSave('templates');
    scheduleSave('settings');
    return copy;
  }

  function deleteTemplate(id) {
    var targetId = id || state.activeId;
    var index = state.templates.findIndex(function (t) { return t.id === targetId; });
    if (index < 0) return;
    state.templates.splice(index, 1);
    delete history[targetId];
    if (state.drafts[targetId]) delete state.drafts[targetId];
    if (state.activeId === targetId) {
      var next = state.templates[Math.min(index, state.templates.length - 1)];
      state.activeId = next ? next.id : null;
      state.selectionId = null;
      state.selectionIds = [];
      if (next) ensureDraft(next);
    }
    emit('templates');
    emit('template', active());
    emit('selection', null);
    scheduleSave('templates');
    scheduleSave('settings');
  }

  function renameTemplate(id, name) {
    var t = findTemplate(id);
    if (!t) return;
    t.name = String(name || '').trim() || t.name;
    touch(t);
    emit('templates');
    if (t.id === state.activeId) emit('template', t);
    scheduleSave('templates');
  }

  function setActive(id) {
    if (state.activeId === id) return;
    var t = findTemplate(id);
    if (!t) return;
    state.activeId = id;
    state.selectionId = null;
    state.selectionIds = [];
    ensureDraft(t);
    lastPush = { key: null, at: 0 };
    emit('template', t);
    emit('selection', null);
    emit('templates');
    scheduleSave('settings');
  }

  function importTemplate(raw) {
    if (!raw) return null;
    var source = raw;
    if (raw.templates && Array.isArray(raw.templates)) source = raw.templates[0];
    if (raw.template) source = raw.template;
    if (!source || !source.elements) throw new Error('Файл не похож на шаблон стикера');
    var t = M.normalizeTemplate(source);
    t.id = U.uid('tpl');
    t.name = (source.name || 'Импорт') + '';
    t.createdAt = new Date().toISOString();
    t.updatedAt = t.createdAt;
    return addTemplate(t);
  }

  function exportTemplate(id) {
    var t = findTemplate(id || state.activeId);
    if (!t) return null;
    return U.clone(t);
  }

  /* ------------------------------------------------------------------ */
  /* Элементы и выделение                                                */
  /* ------------------------------------------------------------------ */

  function selectElement(id) {
    state.selectionId = id || null;
    state.selectionIds = id ? [id] : [];
    emit('selection', state.selectionId);
  }

  function selectedElements() {
    var t = active();
    if (!t) return [];
    var ids = state.selectionIds.length
      ? state.selectionIds
      : (state.selectionId ? [state.selectionId] : []);
    return t.elements.filter(function (e) { return ids.indexOf(e.id) >= 0; });
  }

  function selectAll() {
    var t = active();
    if (!t) return;
    state.selectionIds = t.elements.filter(function (e) { return !e.hidden; }).map(function (e) { return e.id; });
    state.selectionId = state.selectionIds[state.selectionIds.length - 1] || null;
    emit('selection', state.selectionId);
  }

  function toggleSelected(id) {
    var t = active();
    if (!t) return;
    var exists = t.elements.some(function (e) { return e.id === id; });
    if (!exists) return;
    var ids = state.selectionIds.slice();
    var index = ids.indexOf(id);
    if (index >= 0) ids.splice(index, 1);
    else ids.push(id);
    state.selectionIds = ids;
    state.selectionId = ids.length ? ids[ids.length - 1] : null;
    emit('selection', state.selectionId);
  }

  function selectedElement() {
    var t = active();
    if (!t) return null;
    return t.elements.filter(function (e) { return e.id === state.selectionId; })[0] || null;
  }

  function addElement(type, patch) {
    var t = active();
    if (!t) return null;
    var el = M.factory(type, patch || {});
    var defaults = {
      text: { x: 3, y: Math.min(t.heightMm * 0.35, t.heightMm - 10), w: Math.max(10, t.widthMm - 6), h: 8 },
      barcode: { x: 3, y: Math.min(t.heightMm * 0.5, t.heightMm - 14), w: Math.max(10, t.widthMm - 6), h: 10 },
      qr: { x: Math.max(1, (t.widthMm - 18) / 2), y: Math.max(1, (t.heightMm - 18) / 2), w: 18, h: 18 },
      image: { x: 3, y: 3, w: 16, h: 16 },
      rect: { x: 3, y: 3, w: Math.max(8, t.widthMm - 6), h: Math.max(8, t.heightMm - 6) },
      ellipse: { x: 3, y: 3, w: 16, h: 16 },
      line: { x: 3, y: Math.max(1, t.heightMm / 2), w: Math.max(8, t.widthMm - 6), h: 0.4 },
      table: { x: 3, y: 3, w: Math.max(12, t.widthMm - 6), h: Math.min(24, Math.max(10, t.heightMm - 6)) }
    }[type] || {};
    Object.keys(defaults).forEach(function (key) {
      if (!patch || patch[key] == null) el[key] = defaults[key];
    });
    el.x = U.round(U.clamp(el.x, -50, t.widthMm - 1), 2);
    el.y = U.round(U.clamp(el.y, -50, t.heightMm - 1), 2);
    mutate(function (tpl) { tpl.elements.push(el); });
    selectElement(el.id);
    return el;
  }

  function updateElement(id, patch, opts) {
    mutate(function (t) {
      var el = t.elements.filter(function (e) { return e.id === id; })[0];
      if (!el) return;
      Object.assign(el, patch);
      if (el.type === 'line' && patch.h != null) el.h = U.clamp(el.h, 0.2, 5);
      if (el.type === 'table' && (patch.rows != null || patch.cols != null)) {
        el.colWidths = M.tableWeights(el.colWidths, el.cols);
        el.rowHeights = M.tableWeights(el.rowHeights, el.rows);
      }
    }, opts);
  }

  function deleteSelected() {
    var ids = state.selectionIds.length ? state.selectionIds.slice() : (state.selectionId ? [state.selectionId] : []);
    if (!ids.length) return;
    mutate(function (t) {
      t.elements = t.elements.filter(function (e) { return ids.indexOf(e.id) < 0; });
    });
    selectElement(null);
  }

  var clipboard = null;

  function copySelected() {
    var el = selectedElement();
    if (!el) return false;
    clipboard = U.clone(el);
    return true;
  }

  function pasteClipboard() {
    if (!clipboard) return;
    var el = U.clone(clipboard);
    el.id = U.uid('el');
    el.x = U.round(el.x + 2, 2);
    el.y = U.round(el.y + 2, 2);
    mutate(function (t) { t.elements.push(el); });
    selectElement(el.id);
  }

  function duplicateSelected() {
    var el = selectedElement();
    if (!el) return;
    var copy = U.clone(el);
    copy.id = U.uid('el');
    copy.x = U.round(copy.x + 2, 2);
    copy.y = U.round(copy.y + 2, 2);
    mutate(function (t) { t.elements.push(copy); });
    selectElement(copy.id);
  }

  function reorderSelected(dir) {
    var t = active();
    if (!t || !state.selectionId) return;
    var index = t.elements.findIndex(function (e) { return e.id === state.selectionId; });
    if (index < 0) return;
    var target = dir === 'up' ? Math.min(t.elements.length - 1, index + 1) : Math.max(0, index - 1);
    if (target === index) return;
    mutate(function (tpl) {
      var item = tpl.elements.splice(index, 1)[0];
      tpl.elements.splice(target, 0, item);
    });
  }

  /* ------------------------------------------------------------------ */
  /* Поля                                                                */
  /* ------------------------------------------------------------------ */

  function addField() {
    var t = active();
    if (!t) return null;
    var field = M.newField(t);
    mutate(function (tpl) { tpl.fields.push(field); });
    return field;
  }

  function updateField(key, patch, opts) {
    mutate(function (t) {
      var field = t.fields.filter(function (f) { return f.key === key; })[0];
      if (!field) return;
      Object.assign(field, patch);
    }, opts);
  }

  function removeField(key) {
    mutate(function (t) {
      t.fields = t.fields.filter(function (f) { return f.key !== key; });
    });
  }

  /* ------------------------------------------------------------------ */
  /* Черновики данных                                                    */
  /* ------------------------------------------------------------------ */

  function emptyRow() {
    return { id: U.uid('row'), values: {}, copies: 1 };
  }

  function ensureDraft(template) {
    if (!template) return;
    if (!state.drafts[template.id]) {
      state.drafts[template.id] = { rows: [emptyRow()], counterStart: null, copies: 1 };
      scheduleSave('settings');
    } else if (!Array.isArray(state.drafts[template.id].rows) || !state.drafts[template.id].rows.length) {
      state.drafts[template.id].rows = [emptyRow()];
      scheduleSave('settings');
    } else if (!state.drafts[template.id].copies) {
      state.drafts[template.id].copies = 1;
    }
  }

  function draft() {
    var t = active();
    if (!t) return { rows: [], counterStart: null };
    ensureDraft(t);
    return state.drafts[t.id];
  }

  function getRows() {
    return draft().rows;
  }

  function setRows(rows) {
    var d = draft();
    d.rows = rows.length ? rows : [emptyRow()];
    emit('data');
    scheduleSave('settings');
  }

  function addRow(values) {
    var d = draft();
    var row = emptyRow();
    if (values) row.values = values;
    d.rows.push(row);
    emit('data');
    scheduleSave('settings');
    return row;
  }

  function updateRow(id, patch) {
    var row = getRows().filter(function (r) { return r.id === id; })[0];
    if (!row) return;
    Object.assign(row, patch);
    emit('data');
    scheduleSave('settings');
  }

  function updateRowValue(id, key, value) {
    var row = getRows().filter(function (r) { return r.id === id; })[0];
    if (!row) return;
    row.values = row.values || {};
    row.values[key] = value;
    emit('data');
    scheduleSave('settings');
  }

  function deleteRow(id) {
    var d = draft();
    d.rows = d.rows.filter(function (r) { return r.id !== id; });
    if (!d.rows.length) d.rows = [emptyRow()];
    emit('data');
    scheduleSave('settings');
  }

  function clearRows() {
    draft().rows = [emptyRow()];
    emit('data');
    scheduleSave('settings');
  }

  function duplicateRow(id) {
    var row = getRows().filter(function (r) { return r.id === id; })[0];
    if (!row) return;
    addRow(U.clone(row.values));
  }

  function totalCopies() {
    var sum = getRows().reduce(function (acc, r) {
      return acc + U.clamp(Math.round(U.number(r.copies, 0)), 0, 2000);
    }, 0);
    return sum * globalCopies();
  }

  function globalCopies() {
    return U.clamp(Math.round(U.number(draft().copies, 1)), 1, 2000);
  }

  function setGlobalCopies(value) {
    var d = draft();
    d.copies = U.clamp(Math.round(U.number(value, 1)), 1, 2000);
    emit('data');
    scheduleSave('settings');
  }

  function labelCount() {
    var t = active();
    if (!t) return 0;
    try {
      var rows = getRows().filter(function (r) { return U.number(r.copies, 0) > 0; });
      var serialElement = (t.elements || []).filter(function (el) {
        return el.type === 'barcode' && el.serial && el.serial.enabled;
      })[0] || null;
      var serialCount = serialElement ? M.serialValues(serialElement.serial).length : 1;
      var perValue = serialElement ? serialElement.serial.copies : 1;
      var rowCopies = rows.reduce(function (sum, r) {
        return sum + U.clamp(Math.round(U.number(r.copies, 0)), 0, 2000);
      }, 0);
      return Math.min(200000, rowCopies * serialCount * perValue * globalCopies());
    } catch (err) {
      return 0;
    }
  }

  function counterStart() {
    var d = draft();
    return d.counterStart == null || d.counterStart === '' ? null : U.number(d.counterStart, null);
  }

  function setCounterStart(value) {
    var d = draft();
    d.counterStart = value === '' || value == null ? null : Math.max(0, Math.round(U.number(value, 0)));
    emit('data');
    scheduleSave('settings');
  }

  /* ------------------------------------------------------------------ */
  /* Вид и печать                                                        */
  /* ------------------------------------------------------------------ */

  function setTab(tab) {
    state.tab = tab === 'print' ? 'print' : 'design';
    emit('tab', state.tab);
  }

  function setSelection(id) { selectElement(id); }

  function setView(patch) {
    Object.assign(state.view, patch);
    emit('view', state.view);
    scheduleSave('settings');
  }

  function setLastPrinter(name) {
    state.lastPrinter = name || '';
    emit('printers', state.printers);
    scheduleSave('settings');
  }

  async function refreshPrinters() {
    if (!state.printers.length) {
      // keep old list while refreshing
    }
    try {
      var list = window.desktop && window.desktop.listPrinters ? await window.desktop.listPrinters() : [];
      state.printers = list || [];
      if (!state.lastPrinter) {
        var virtualName = /(pdf|onenote|xps|fax|send to)/i;
        var def = state.printers.filter(function (p) { return p.isDefault && !virtualName.test(p.name); })[0];
        var real = state.printers.filter(function (p) { return !virtualName.test(p.name); })[0];
        if (def) state.lastPrinter = def.name;
        else if (real) state.lastPrinter = real.name;
        else if (state.printers.length) state.lastPrinter = state.printers[0].name;
      }
      emit('printers', state.printers);
      return state.printers;
    } catch (err) {
      state.printers = [];
      emit('printers', state.printers);
      return [];
    }
  }

  function buildJob(mode) {
    var t = active();
    if (!t) throw new Error('Нет активного шаблона');
    var rows = getRows().filter(function (r) {
      return U.number(r.copies, 0) > 0;
    });
    if (!rows.length) throw new Error('Добавьте хотя бы одну строку и укажите количество копий');
    var estimated = labelCount();
    if (estimated > 2000) {
      throw new Error('Слишком много этикеток за один раз: ' + estimated + '. Уменьшите серию или копии.');
    }
    var labels = M.buildLabels(t, rows, { counterStart: counterStart(), globalCopies: globalCopies() });
    if (!labels.length) throw new Error('Нет этикеток для печати');
    if (labels.length > 2000) {
      throw new Error('Слишком много этикеток за один раз: ' + labels.length + '. Разделите печать на части до 2000.');
    }
    var sheet = Object.assign({}, t.sheet);
    var printMode = mode || t.printMode || 'thermal';
    var printerName = state.lastPrinter || '';
    var thermalInfo = SP.layout.thermalInfo(t);
    var pageSizeMm = printMode === 'sheet'
      ? { width: sheet.paperWidthMm, height: sheet.paperHeightMm }
      : { width: thermalInfo.pageWidth, height: thermalInfo.pageHeight };
    var job = {
      mode: printMode,
      template: U.clone(t),
      values: labels,
      sheet: sheet,
      offsets: { x: U.number(t.offsets.x, 0), y: U.number(t.offsets.y, 0) },
      pageSizeMm: pageSizeMm,
      printer: { deviceName: printerName },
      labelCount: labels.length,
      createdAt: new Date().toISOString()
    };
    return job;
  }

  function validateJob(job) {
    var problems = [];
    if (!job.values || !job.values.length) problems.push('Нет данных для печати.');
    if (!job.printer || !job.printer.deviceName) problems.push('Не выбран принтер.');

    var t = job.template;
    var visible = (t.elements || []).filter(function (el) { return !el.hidden; });
    if (!visible.length) problems.push('В шаблоне нет видимых элементов.');

    var serialElement = visible.filter(function (el) {
      return el.type === 'barcode' && el.serial && el.serial.enabled;
    })[0] || null;
    if (serialElement) {
      if (String(serialElement.value || '').indexOf('{{serial}}') < 0) {
        problems.push('У штрихкода включена серия, но в значении нет {{serial}}. Добавьте поле в значение штрихкода.');
      }
      if (!M.serialValues(serialElement.serial).length) {
        problems.push('Серия штрихкода пустая: проверьте поля «От», «До» и «Шаг».');
      }
    }

    visible.forEach(function (el) {
      if (el.type !== 'barcode' || problems.length >= 5) return;
      var unique = {};
      job.values.forEach(function (values) {
        unique[M.resolve(el.value, values)] = true;
      });
      Object.keys(unique).forEach(function (value) {
        if (problems.length >= 5) return;
        try {
          SP.render.barcodeSvg(value, el.symbology);
        } catch (err) {
          problems.push(SP.i18n.t('store.barcodeProblem', {
            format: el.symbology,
            value: value || SP.i18n.t('store.emptyValue'),
            error: SP.i18n.translateText(err.message)
          }));
        }
      });
    });

    if (job.mode === 'sheet' && job.sheet) {
      var sheet = job.sheet;
      var usableW = sheet.paperWidthMm - sheet.marginLeft - sheet.marginRight;
      var usableH = sheet.paperHeightMm - sheet.marginTop - sheet.marginBottom;
      if (t.widthMm > usableW + 0.01 || t.heightMm > usableH + 0.01) {
        problems.push('Этикетка ' + t.widthMm + ' × ' + t.heightMm + ' мм не помещается в область листа ' +
          usableW + ' × ' + usableH + ' мм. Уменьшите поля листа или размер этикетки.');
      }
    }
    return problems;
  }

  /* ------------------------------------------------------------------ */
  /* Сохранение                                                          */
  /* ------------------------------------------------------------------ */

  function scheduleSave(kind) {
    if (!initialized) return;
    if (kind === 'templates') {
      clearTimeout(saveTimers.templates);
      setStatus('Сохранение…', 'saving');
      saveTimers.templates = setTimeout(saveTemplatesNow, 600);
    } else {
      clearTimeout(saveTimers.settings);
      saveTimers.settings = setTimeout(saveSettingsNow, 500);
    }
  }

  async function saveTemplatesNow() {
    clearTimeout(saveTimers.templates);
    saveTimers.templates = null;
    var payload = { version: 1, templates: state.templates };
    try {
      if (window.desktop && window.desktop.saveTemplates) {
        await window.desktop.saveTemplates(payload);
      } else {
        saveLocal();
      }
      setStatus('Сохранено', 'saved');
    } catch (err) {
      setStatus('Ошибка сохранения: ' + err.message, 'error');
    }
  }

  async function saveSettingsNow() {
    clearTimeout(saveTimers.settings);
    saveTimers.settings = null;
    var payload = {
      version: 1,
      activeTemplateId: state.activeId,
      lastPrinter: state.lastPrinter,
      drafts: state.drafts,
      view: state.view,
      updatedAt: new Date().toISOString()
    };
    try {
      if (window.desktop && window.desktop.saveSettings) {
        await window.desktop.saveSettings(payload);
      } else {
        saveLocal();
      }
    } catch (err) {
      console.error('settings save failed', err);
      setStatus('Ошибка сохранения настроек: ' + err.message, 'error');
    }
  }

  function saveLocal() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        templates: state.templates,
        settings: {
          version: 1,
          activeTemplateId: state.activeId,
          lastPrinter: state.lastPrinter,
          drafts: state.drafts,
          view: state.view
        }
      }));
    } catch (err) {
      setStatus('Не удалось сохранить локально: ' + err.message, 'error');
    }
  }

  function flush() {
    var tasks = [];
    if (saveTimers.templates) tasks.push(saveTemplatesNow());
    if (saveTimers.settings) tasks.push(saveSettingsNow());
    return Promise.all(tasks);
  }

  /* ------------------------------------------------------------------ */
  /* Инициализация                                                       */
  /* ------------------------------------------------------------------ */

  function seed() {
    var templates = [];
    ['58x40', '40x30', '70x37'].forEach(function (presetId) {
      var preset = M.LABEL_PRESETS.filter(function (p) { return p.id === presetId; })[0];
      var t = M.createTemplate({ presetId: presetId, name: preset.name, starter: true });
      t.printMode = preset.mode;
      templates.push(t);
    });
    return templates;
  }

  function normalizeLoaded(rawTemplates) {
    var list = Array.isArray(rawTemplates) ? rawTemplates : [];
    return list.map(M.normalizeTemplate).filter(function (t) { return t && t.id; });
  }

  async function init() {
    var loaded = null;
    if (window.desktop && window.desktop.loadState) {
      loaded = await window.desktop.loadState();
    } else {
      try { loaded = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { loaded = null; }
    }

    var rawTemplates = loaded && loaded.templates && loaded.templates.templates
      ? loaded.templates.templates
      : (loaded && loaded.templates ? loaded.templates : null);
    var settings = loaded && loaded.settings ? loaded.settings : {};

    state.templates = normalizeLoaded(rawTemplates);
    var seeded = false;
    if (!state.templates.length) {
      state.templates = seed();
      seeded = true;
    }
    state.meta = loaded && loaded.meta ? loaded.meta : {};

    var wanted = settings.activeTemplateId;
    var found = state.templates.filter(function (t) { return t.id === wanted; })[0];
    state.activeId = found ? wanted : state.templates[0].id;
    state.lastPrinter = settings.lastPrinter || '';
    state.view = Object.assign({ zoom: 'fit', grid: true, snap: true, rotation: 0 }, settings.view || {});
    state.view.rotation = ((Math.round(U.number(state.view.rotation, 0) / 90) * 90) % 360 + 360) % 360;
    state.drafts = settings.drafts && typeof settings.drafts === 'object' ? settings.drafts : {};
    state.templates.forEach(ensureDraft);
    ensureDraft(active());

    initialized = true;
    if (seeded) scheduleSave('templates');
    scheduleSave('settings');
    emit('templates');
    emit('template', active());
    emit('selection', null);
    emit('data');
    emit('view', state.view);
    setStatus('Готово', 'idle');
    refreshPrinters().catch(function () {});

    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') flush();
    });
  }

  SP.store = {
    state: state,
    on: on,
    emit: emit,
    init: init,
    active: active,
    findTemplate: findTemplate,
    templates: function () { return state.templates; },
    setActive: setActive,
    createNewTemplate: createNewTemplate,
    addTemplate: addTemplate,
    duplicateTemplate: duplicateTemplate,
    deleteTemplate: deleteTemplate,
    renameTemplate: renameTemplate,
    importTemplate: importTemplate,
    exportTemplate: exportTemplate,
    mutate: mutate,
    beginGesture: beginGesture,
    endGesture: endGesture,
    undo: undo,
    redo: redo,
    canUndo: canUndo,
    canRedo: canRedo,
    selectElement: selectElement,
    selectedElement: selectedElement,
    selectedElements: selectedElements,
    selectAll: selectAll,
    toggleSelected: toggleSelected,
    addElement: addElement,
    updateElement: updateElement,
    deleteSelected: deleteSelected,
    copySelected: copySelected,
    pasteClipboard: pasteClipboard,
    duplicateSelected: duplicateSelected,
    reorderSelected: reorderSelected,
    addField: addField,
    updateField: updateField,
    removeField: removeField,
    getRows: getRows,
    setRows: setRows,
    addRow: addRow,
    updateRow: updateRow,
    updateRowValue: updateRowValue,
    deleteRow: deleteRow,
    clearRows: clearRows,
    duplicateRow: duplicateRow,
    totalCopies: totalCopies,
    globalCopies: globalCopies,
    setGlobalCopies: setGlobalCopies,
    labelCount: labelCount,
    counterStart: counterStart,
    setCounterStart: setCounterStart,
    setTab: setTab,
    setView: setView,
    setLastPrinter: setLastPrinter,
    refreshPrinters: refreshPrinters,
    buildJob: buildJob,
    validateJob: validateJob,
    flush: flush,
    setStatus: setStatus,
    emptyRow: emptyRow,
    draft: draft
  };
})(window);
