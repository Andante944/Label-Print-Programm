/* StickerPrint — таблица данных и импорт CSV */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;
  var ui = SP.ui;

  var tableHost = null;
  var summaryEl = null;
  var counterInput = null;
  var muted = false;
  var lastSignature = '';

  function esc(value) { return U.escapeHtml(value); }

  function init() {
    tableHost = document.getElementById('data-table');
    summaryEl = document.getElementById('data-summary');
    counterInput = document.getElementById('counter-start');

    document.getElementById('btn-add-row').addEventListener('click', function () {
      store.addRow();
      focusLastRow();
    });

    document.getElementById('btn-sample-row').addEventListener('click', fillSampleRow);

    document.getElementById('btn-clear-rows').addEventListener('click', function () {
      ui.confirm({
        title: 'Очистить данные?',
        message: 'Все строки таблицы будут удалены. Шаблон и его поля останутся.',
        okText: 'Очистить',
        danger: true
      }).then(function (ok) {
        if (ok) {
          store.clearRows();
          ui.toast('Таблица очищена');
        }
      });
    });

    document.getElementById('btn-import-csv').addEventListener('click', openImportWizard);
    document.getElementById('btn-export-csv').addEventListener('click', exportCsv);

    counterInput.addEventListener('input', function () {
      store.setCounterStart(counterInput.value);
      if (SP.print) SP.print.schedulePreview();
    });

    tableHost.addEventListener('input', onTableInput);
    tableHost.addEventListener('change', onTableChange);
    tableHost.addEventListener('click', onTableClick);
    tableHost.addEventListener('keydown', onTableKeyDown);

    store.on('data', function () { if (!muted) render(); });
    store.on('template', function () {
      if (muted) return;
      var t = store.active();
      if (!t) return;
      var signature = t.id + '|' + JSON.stringify(t.fields);
      if (signature !== lastSignature) {
        lastSignature = signature;
        render();
      }
    });
    render();
  }

  function render() {
    if (!tableHost) return;
    var t = store.active();
    if (!t) {
      tableHost.innerHTML = '';
      return;
    }
    var rows = store.getRows();
    var fields = t.fields;
    lastSignature = t.id + '|' + JSON.stringify(fields);

    var head = '<table class="data-table"><thead><tr><th class="row-num">#</th>';
    fields.forEach(function (f) {
      head += '<th><span data-i18n-skip>' + esc(f.label) + '</span><span class="th-format">' + formatName(f.format) + ' · {{' + esc(f.key) + '}}</span></th>';
    });
    head += '<th class="cell-copies">' + SP.i18n.t('data.copies') + '</th><th class="cell-actions"></th></tr></thead><tbody>';

    var body = rows.map(function (row, index) {
      var tr = '<tr data-row="' + esc(row.id) + '"><td class="row-num">' + (index + 1) + '</td>';
      fields.forEach(function (f) {
        var value = row.values && row.values[f.key] != null ? row.values[f.key] : '';
        var placeholder = f.defaultValue || M.DESIGNER_SAMPLES[f.key] || '';
        tr += '<td><input class="cell-input" data-i18n-skip data-row-id="' + esc(row.id) + '" data-field="' + esc(f.key) + '" value="' + esc(value) + '" placeholder="' + esc(placeholder) + '" spellcheck="false"></td>';
      });
      tr += '<td class="cell-copies"><input class="input" type="number" min="0" max="2000" step="1" data-row-id="' + esc(row.id) + '" data-copies="1" value="' + esc(row.copies == null ? 1 : row.copies) + '"></td>';
      tr += '<td class="cell-actions">' +
        '<button type="button" class="row-btn" data-action="duplicate-row" data-id="' + esc(row.id) + '" title="Дублировать строку">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg></button>' +
        '<button type="button" class="row-btn danger" data-action="delete-row" data-id="' + esc(row.id) + '" title="Удалить строку">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/></svg></button>' +
        '</td></tr>';
      return tr;
    }).join('');

    tableHost.innerHTML = head + body + '</tbody></table>';
    counterInput.value = store.counterStart() == null ? '' : store.counterStart();
    updateSummary();
  }

  function formatName(format) {
    return SP.i18n.t('format.' + ({ text: 'text', number: 'number', price: 'price', date: 'date' }[format] || 'text'));
  }

  function updateSummary() {
    if (!summaryEl) return;
    var rows = store.getRows();
    var copies = store.labelCount();
    var t = store.active();
    summaryEl.innerHTML =
      '<span>Строк: <strong>' + rows.length + '</strong></span>' +
      '<span>Копий: <strong>' + copies + '</strong></span>' +
      '<span>Полей: <strong>' + (t ? t.fields.length : 0) + '</strong></span>';
  }

  function fillSampleRow() {
    var t = store.active();
    if (!t) return;
    var rows = store.getRows();
    if (!rows.length) store.addRow();
    rows = store.getRows();
    var values = {};
    t.fields.forEach(function (f) {
      values[f.key] = f.defaultValue || M.DESIGNER_SAMPLES[f.key] || f.label;
    });
    muted = true;
    try {
      store.updateRow(rows[0].id, { values: values, copies: 1 });
    } finally {
      muted = false;
    }
    render();
    if (SP.print) SP.print.schedulePreview();
    ui.toast('Строка заполнена примером — проверьте данные перед печатью', 'ok');
  }

  function focusLastRow() {    setTimeout(function () {
      var inputs = tableHost.querySelectorAll('input[data-field]');
      if (inputs.length) {
        var last = inputs[inputs.length - 1];
        var row = U.closest(last, '[data-row]');
        var first = row ? row.querySelector('input[data-field]') : null;
        (first || last).focus();
      }
      updateSummary();
    }, 30);
  }

  function onTableInput(event) {
    var input = event.target;
    if (!input.dataset) return;
    var rowId = input.dataset.rowId;
    if (!rowId) return;

    muted = true;
    try {
      if (input.dataset.field) {
        store.updateRowValue(rowId, input.dataset.field, input.value);
        updateSummary();
      } else if (input.dataset.copies) {
        var copies = U.clamp(Math.round(U.number(input.value, 0)), 0, 2000);
        store.updateRow(rowId, { copies: copies });
        updateSummary();
      }
    } finally {
      muted = false;
    }
  }

  function onTableChange(event) {
    var input = event.target;
    if (input.dataset && input.dataset.copies) {
      var copies = U.clamp(Math.round(U.number(input.value, 0)), 0, 2000);
      input.value = copies;
      muted = true;
      store.updateRow(input.dataset.rowId, { copies: copies });
      muted = false;
      updateSummary();
    }
  }

  function onTableKeyDown(event) {
    if (event.key !== 'Enter') return;
    var input = event.target;
    if (!input.dataset || !input.dataset.field) return;
    event.preventDefault();
    var row = U.closest(input, '[data-row]');
    var rows = Array.from(tableHost.querySelectorAll('[data-row]'));
    var index = rows.indexOf(row);
    if (index === rows.length - 1) {
      store.addRow();
      focusLastRow();
    } else {
      var next = rows[index + 1];
      var target = next.querySelector('input[data-field]');
      if (target) target.focus();
    }
  }

  function onTableClick(event) {
    var btn = U.closest(event.target, '[data-action]');
    if (!btn) return;
    var action = btn.dataset.action;
    if (action === 'duplicate-row') {
      store.duplicateRow(btn.dataset.id);
      ui.toast('Строка продублирована');
    } else if (action === 'delete-row') {
      store.deleteRow(btn.dataset.id);
    }
  }

  /* ------------------------------------------------------------------ */
  /* CSV                                                                 */
  /* ------------------------------------------------------------------ */

  function openCsvImport() {
    var t = store.active();
    if (!t) return;
    var body = document.createElement('div');
    body.innerHTML =
      '<div class="csv-tools">' +
      '<button type="button" class="btn btn-soft" id="csv-pick-file">Выбрать файл…</button>' +
      '<span class="hint" style="margin:0">или вставьте CSV в поле ниже. Разделитель — <b>;</b>, <b>,</b> или табуляция. Текущие строки будут заменены.</span>' +
      '</div>' +
      '<textarea class="textarea csv-area" id="csv-text" data-i18n-skip placeholder="Название;Артикул;Цена\nКофе зерновой;7640164123456;249\nЧай чёрный;4601234567890;199"></textarea>' +
      '<div id="csv-preview"></div>';

    var textArea = body.querySelector('#csv-text');
    var preview = body.querySelector('#csv-preview');
    var fileBtn = body.querySelector('#csv-pick-file');
    var parsed = null;

    fileBtn.addEventListener('click', function () {
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = '.csv,.txt,text/csv';
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        U.readTextFile(file, function (text) {
          textArea.value = text;
          parseAndPreview();
        });
      });
      input.click();
    });

    function parseAndPreview() {
      var text = textArea.value.trim();
      if (!text) {
        parsed = null;
        preview.innerHTML = '';
        return;
      }
      parsed = U.parseCsv(text);
      if (!parsed.rows.length || !parsed.headers.length) {
        parsed = null;
        preview.innerHTML = '<div class="hint" style="color:#b23a2c">Не удалось распознать данные.</div>';
        return;
      }
      var mapping = mapHeaders(parsed.headers, t);
      var html = '<div class="csv-map">';
      parsed.headers.forEach(function (h, index) {
        var target = mapping[index];
        var targetLabel = target === '__copies' ? SP.i18n.t('data.copies') : target;
        html += '<span class="map-tag ' + (target ? 'ok' : 'no') + '">' + esc(h || SP.i18n.t('data.untitled')) + (target ? ' → ' + esc(targetLabel) : ' — ' + SP.i18n.t('data.skipped')) + '</span>';
      });
      html += '</div>';

      html += '<div class="csv-preview"><table><thead><tr>';
      parsed.headers.forEach(function (h) { html += '<th>' + esc(h) + '</th>'; });
      html += '</tr></thead><tbody>';
      parsed.rows.slice(0, 5).forEach(function (row) {
        html += '<tr>';
        parsed.headers.forEach(function (h, index) {
          html += '<td>' + esc(row[index] == null ? '' : row[index]) + '</td>';
        });
        html += '</tr>';
      });
      html += '</tbody></table></div>';
      html += '<div class="hint">Строк в файле: <b>' + parsed.rows.length + '</b>. Сопоставление — по названию поля или его коду (например, «Цена» или «price»).</div>';
      preview.innerHTML = html;
    }

    var debounced = U.debounce(parseAndPreview, 200);
    textArea.addEventListener('input', debounced);
    textArea.addEventListener('paste', function () { setTimeout(parseAndPreview, 30); });

    ui.modal({
      title: 'Импорт из CSV',
      body: body,
      width: 'wide',
      actions: [
        { label: 'Отмена' },
        {
          label: 'Импортировать',
          kind: 'primary',
          onClick: function (close) {
            parseAndPreview();
            if (!parsed || !parsed.rows.length) {
              ui.toast('Вставьте CSV с данными', 'warn');
              return false;
            }
            var mapping = mapHeaders(parsed.headers, t);
            var mappedFields = Object.keys(mapping).some(function (k) { return mapping[k] !== '__copies'; });
            if (!mappedFields) {
              ui.toast('Ни одна колонка не сопоставлена с полями шаблона. Назовите колонки как поля: ' +
                t.fields.map(function (f) { return f.label; }).join(', '), 'warn');
              return false;
            }
            var rows = parsed.rows.map(function (row) {
              var values = {};
              var copies = 1;
              parsed.headers.forEach(function (h, index) {
                var target = mapping[index];
                if (!target) return;
                var cell = row[index] == null ? '' : String(row[index]).trim();
                if (target === '__copies') copies = U.clamp(Math.round(U.number(cell, 1)), 0, 2000);
                else values[target] = cell;
              });
              return { id: U.uid('row'), values: values, copies: copies };
            });

            store.setRows(rows);
            if (SP.print) SP.print.schedulePreview();
            ui.toast('Импортировано строк: ' + rows.length, 'ok');
          }
        }
      ]
    });
  }

  function openImportWizard() {
    var t = store.active();
    if (!t) return;

    var state = {
      workbook: null,
      sheetNames: [],
      sheetName: '',
      sourceName: '',
      grid: [],
      headers: [],
      rows: [],
      mapping: [],
      headerRow: true,
      append: false
    };

    var body = document.createElement('div');
    body.className = 'imp-body';
    body.innerHTML =
      '<div class="imp-tools">' +
      '<button type="button" class="btn btn-soft" id="imp-pick">Выбрать файл…</button>' +
      '<span class="hint" style="margin:0">Excel (.xlsx, .xls) или CSV. Файл можно перетащить в это окно.</span>' +
      '</div>' +
      '<div class="imp-drop" id="imp-drop">Перетащите сюда файл Excel/CSV<span>или вставьте CSV в поле ниже</span></div>' +
      '<textarea class="textarea csv-area imp-text" id="imp-text" data-i18n-skip placeholder="Название;Артикул;Цена\nКофе зерновой;7640164123456;249"></textarea>' +
      '<div class="imp-sheetbar" id="imp-sheetbar" hidden>' +
      '<label class="imp-inline">Лист <select class="select" id="imp-sheet"></select></label>' +
      '<label class="check"><input type="checkbox" id="imp-header" checked><span>Первая строка — заголовки</span></label>' +
      '<label class="check"><input type="checkbox" id="imp-append"><span>Добавить к текущим строкам</span></label>' +
      '</div>' +
      '<div id="imp-map" class="imp-map"></div>' +
      '<div class="imp-preview" id="imp-preview" hidden>' +
      '<div class="imp-table" id="imp-table"></div>' +
      '<div class="imp-label" id="imp-label"></div>' +
      '</div>' +
      '<div class="hint" id="imp-status"></div>';

    var textArea = body.querySelector('#imp-text');
    var drop = body.querySelector('#imp-drop');
    var sheetbar = body.querySelector('#imp-sheetbar');
    var sheetSelect = body.querySelector('#imp-sheet');
    var headerCheck = body.querySelector('#imp-header');
    var appendCheck = body.querySelector('#imp-append');
    var mapHost = body.querySelector('#imp-map');
    var previewWrap = body.querySelector('#imp-preview');
    var tableHost = body.querySelector('#imp-table');
    var labelHost = body.querySelector('#imp-label');
    var statusEl = body.querySelector('#imp-status');

    function setStatus(text, error) {
      statusEl.textContent = text || '';
      statusEl.style.color = error ? '#b23a2c' : '';
    }

    function csvToGrid(text) {
      var parsed = U.parseCsv(text);
      if (!parsed.headers.length) return [];
      return [parsed.headers].concat(parsed.rows);
    }

    function derive() {
      var grid = (state.grid || []).filter(function (row) {
        return row && row.some(function (cell) { return String(cell == null ? '' : cell).trim() !== ''; });
      });
      state.grid = grid;
      if (!grid.length) {
        state.headers = [];
        state.rows = [];
        return;
      }
      var width = 0;
      grid.forEach(function (row) { width = Math.max(width, row.length); });
      if (state.headerRow) {
        state.headers = [];
        for (var i = 0; i < width; i++) {
          var value = grid[0][i] == null ? '' : String(grid[0][i]).trim();
          state.headers.push(value || ('Колонка ' + (i + 1)));
        }
        state.rows = grid.slice(1);
      } else {
        state.headers = [];
        for (var j = 0; j < width; j++) state.headers.push('Колонка ' + (j + 1));
        state.rows = grid.slice();
      }
      state.rows = state.rows.map(function (row) {
        var out = [];
        for (var k = 0; k < width; k++) out.push(row[k] == null ? '' : String(row[k]));
        return out;
      });
    }

    function autoMap() {
      var auto = mapHeaders(state.headers, t);
      state.mapping = state.headers.map(function (header, index) { return auto[index] || ''; });
    }

    function fieldOptions(selected) {
      var html = '<option value="">— не печатать —</option>';
      t.fields.forEach(function (field) {
        html += '<option value="' + esc(field.key) + '"' + (selected === field.key ? ' selected' : '') + '>' + esc(field.label) + '</option>';
      });
      html += '<option value="__copies"' + (selected === '__copies' ? ' selected' : '') + '>Копии</option>';
      return html;
    }

    function mappedValues(row) {
      var values = {};
      state.headers.forEach(function (header, index) {
        var target = state.mapping[index];
        if (!target || target === '__copies') return;
        values[target] = row[index] == null ? '' : String(row[index]).trim();
      });
      return values;
    }

    function renderMap() {
      if (!state.headers.length) {
        mapHost.innerHTML = '';
        previewWrap.hidden = true;
        return;
      }
      var html = '<div class="imp-map-title">Сопоставьте колонки файла с полями этикетки</div>' +
        '<table class="imp-map-table"><thead><tr><th>Колонка в файле</th><th>Образец</th><th>Печатать как</th></tr></thead><tbody>';
      state.headers.forEach(function (header, index) {
        var sample = state.rows.slice(0, 2).map(function (row) { return row[index]; }).filter(function (v) { return v; }).join(' · ');
        html += '<tr><td><b>' + esc(header) + '</b></td><td class="imp-sample">' + esc(sample) + '</td>' +
          '<td><select class="select" data-imp-col="' + index + '">' + fieldOptions(state.mapping[index]) + '</select></td></tr>';
      });
      html += '</tbody></table>';
      mapHost.innerHTML = html;
      previewWrap.hidden = false;
    }

    function renderPreview() {
      var rows = state.rows.slice(0, 6);
      var fieldLabels = {};
      t.fields.forEach(function (field) { fieldLabels[field.key] = field.label; });
      var mappedCols = [];
      var html = '<table class="imp-preview-table"><thead><tr><th>#</th>';
      state.headers.forEach(function (header, index) {
        if (!state.mapping[index]) return;
        mappedCols.push(index);
        html += '<th>' + esc(state.mapping[index] === '__copies' ? 'Копии' : (fieldLabels[state.mapping[index]] || state.mapping[index])) + '</th>';
      });
      html += '</tr></thead><tbody>';
      rows.forEach(function (row, index) {
        html += '<tr><td class="imp-row-num">' + (index + 1) + '</td>';
        mappedCols.forEach(function (col) { html += '<td>' + esc(row[col]) + '</td>'; });
        html += '</tr>';
      });
      html += '</tbody></table>';
      tableHost.innerHTML = html;

      labelHost.innerHTML = '';
      if (state.rows.length) {
        try {
          var values = M.buildValues(t, mappedValues(state.rows[0]), t.counter.start);
          var scale = Math.min(2.2, 240 / (t.widthMm * U.PX_PER_MM));
          var wrap = document.createElement('div');
          wrap.className = 'imp-label-box';
          wrap.appendChild(SP.render.labelNode(t, values, { mode: 'screen', scale: scale }));
          labelHost.appendChild(wrap);
        } catch (err) { /* ignore */ }
      }

      var mappedCount = state.mapping.filter(function (m) { return m; }).length;
      setStatus('Колонок: ' + state.headers.length + ' · строк: ' + state.rows.length + ' · сопоставлено: ' + mappedCount);
    }

    function renderAll() {
      renderMap();
      if (state.headers.length) {
        renderPreview();
        setStatus((state.sourceName ? state.sourceName + ' · ' : '') + 'строк: ' + state.rows.length);
      }
    }

    function loadGrid(grid, label) {
      state.grid = Array.isArray(grid) ? grid : [];
      state.sourceName = label || '';
      derive();
      autoMap();
      renderAll();
    }

    function loadSheet(name) {
      if (!state.workbook) return;
      state.sheetName = name;
      try {
        var grid = XLSX.utils.sheet_to_json(state.workbook.Sheets[name], { header: 1, raw: false, defval: '' });
        loadGrid(grid, (state.sourceName.split(' · ')[0] || 'Excel') + ' · лист «' + name + '»');
      } catch (err) {
        setStatus('Не удалось прочитать лист: ' + err.message, true);
      }
    }

    function readWorkbook(buffer, name) {
      if (typeof XLSX === 'undefined') {
        setStatus('Библиотека Excel не загружена', true);
        return;
      }
      try {
        var wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
        state.workbook = wb;
        state.sheetNames = wb.SheetNames || [];
        state.sourceName = name || 'Excel';
        sheetbar.hidden = false;
        sheetSelect.innerHTML = state.sheetNames.map(function (sheet) {
          return '<option value="' + esc(sheet) + '">' + esc(sheet) + '</option>';
        }).join('');
        if (state.sheetNames.length) loadSheet(state.sheetNames[0]);
      } catch (err) {
        setStatus('Не удалось прочитать Excel: ' + err.message, true);
      }
    }

    function handleFile(file) {
      if (!file) return;
      var name = file.name || '';
      if (/\.(xlsx|xls)$/i.test(name)) {
        var reader = new FileReader();
        reader.onload = function () { readWorkbook(reader.result, name); };
        reader.onerror = function () { setStatus('Не удалось прочитать файл', true); };
        reader.readAsArrayBuffer(file);
      } else {
        U.readTextFile(file, function (text) {
          textArea.value = text;
          var grid = csvToGrid(text);
          if (!grid.length) { setStatus('Не удалось распознать CSV', true); return; }
          loadGrid(grid, name);
        });
      }
    }

    var pick = body.querySelector('#imp-pick');
    pick.addEventListener('click', function () {
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = '.xlsx,.xls,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (file) handleFile(file);
      });
      input.click();
    });

    drop.addEventListener('dragover', function (event) {
      event.preventDefault();
      drop.classList.add('is-over');
    });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (event) {
      event.preventDefault();
      drop.classList.remove('is-over');
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      handleFile(file);
    });

    var debounced = U.debounce(function () {
      var grid = csvToGrid(textArea.value);
      if (!grid.length) { setStatus('Вставьте CSV с данными', true); return; }
      loadGrid(grid, 'CSV');
    }, 250);
    textArea.addEventListener('input', debounced);

    headerCheck.addEventListener('change', function () {
      state.headerRow = headerCheck.checked;
      derive();
      autoMap();
      renderAll();
    });
    appendCheck.addEventListener('change', function () {
      state.append = appendCheck.checked;
    });
    sheetSelect.addEventListener('change', function () { loadSheet(sheetSelect.value); });

    mapHost.addEventListener('change', function (event) {
      var select = U.closest(event.target, '[data-imp-col]');
      if (!select) return;
      state.mapping[Number(select.dataset.impCol)] = select.value;
      renderPreview();
    });

    ui.modal({
      title: 'Импорт из Excel / CSV',
      body: body,
      width: 'wide',
      actions: [
        { label: 'Отмена' },
        {
          label: 'Импортировать',
          kind: 'primary',
          onClick: function (close) {
            if (!state.rows.length) {
              setStatus('Нет строк для импорта', true);
              return false;
            }
            var mapped = state.mapping.some(function (target) { return target; });
            if (!mapped) {
              setStatus('Сопоставьте хотя бы одну колонку с полем этикетки', true);
              return false;
            }
            var rows = state.rows.map(function (row) {
              var values = {};
              var copies = 1;
              state.headers.forEach(function (header, index) {
                var target = state.mapping[index];
                if (!target) return;
                var cell = row[index] == null ? '' : String(row[index]).trim();
                if (target === '__copies') copies = U.clamp(Math.round(U.number(cell, 1)), 0, 2000);
                else values[target] = cell;
              });
              return { id: U.uid('row'), values: values, copies: copies };
            });
            store.setRows(state.append ? store.getRows().concat(rows) : rows);
            if (SP.print) SP.print.schedulePreview();
            ui.toast('Импортировано строк: ' + rows.length, 'ok');
          }
        }
      ]
    });
  }

  function mapHeaders(headers, template) {
    var map = {};
    var copiesNames = ['copies', 'copy', 'копии', 'копий', 'количество', 'кол-во', 'qty', 'quantity', 'шт'];
    var aliases = {
      name: ['название', 'наименование', 'товар', 'name', 'title', 'product'],
      sku: ['артикул', 'штрихкод', 'штрих-код', 'код', 'sku', 'barcode', 'code'],
      price: ['цена', 'стоимость', 'price', 'cost']
    };
    headers.forEach(function (header, index) {
      var normalized = String(header || '').trim().toLowerCase().replace(/\s+/g, ' ');
      if (!normalized) return;
      if (copiesNames.indexOf(normalized) >= 0) {
        map[index] = '__copies';
        return;
      }
      var byKey = template.fields.filter(function (f) { return f.key.toLowerCase() === normalized; })[0];
      var byLabel = template.fields.filter(function (f) { return f.label.toLowerCase() === normalized; })[0];
      var byAlias = template.fields.filter(function (f) {
        return (aliases[f.key] || []).indexOf(normalized) >= 0;
      })[0];
      var byLabelStart = template.fields.filter(function (f) {
        var short = f.label.toLowerCase().replace(/\s*[\/,(].*$/, '').trim();
        return short && short === normalized;
      })[0];
      var field = byKey || byLabel || byAlias || byLabelStart;
      if (field) map[index] = field.key;
    });
    return map;
  }

  function exportCsv() {
    var t = store.active();
    if (!t) return;
    var rows = store.getRows();
    var headers = t.fields.map(function (f) { return f.label; }).concat(['Копии']);
    var data = rows.map(function (row) {
      return t.fields.map(function (f) {
        return row.values && row.values[f.key] != null ? row.values[f.key] : '';
      }).concat([row.copies == null ? 1 : row.copies]);
    });
    U.downloadText(U.safeFileName(t.name) + '.csv', '\uFEFF' + U.toCsv(headers, data, ';'), 'text/csv;charset=utf-8');
    ui.toast('CSV сохранён', 'ok');
  }

  SP.dataUI = {
    init: init,
    render: render,
    updateSummary: updateSummary
  };
})(window);
