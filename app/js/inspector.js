/* StickerPrint — инспектор свойств (шаблон / элемент) */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;
  var ui = SP.ui;

  var panel = null;
  var muted = false;
  var pendingFocus = null;
  var richRange = null;
  var richEditor = null;

  function esc(value) { return U.escapeHtml(value); }

  function options(list, selected) {
    return list.map(function (item) {
      var value = typeof item === 'string' ? item : item.value;
      var label = typeof item === 'string' ? item : item.label;
      return '<option value="' + esc(value) + '"' + (String(value) === String(selected) ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
  }

  function fieldFormatOptions(selected) {
    return options([
      { value: 'text', label: 'Текст' },
      { value: 'number', label: 'Число' },
      { value: 'price', label: 'Цена' },
      { value: 'date', label: 'Дата' }
    ], selected);
  }

  function section(title, body, extra) {
    return '<div class="insp-section"><div class="insp-head"><h3>' + esc(title) + '</h3>' + (extra || '') + '</div>' + body + '</div>';
  }

  function row(label, control) {
    return '<div class="insp-row"><label>' + esc(label) + '</label>' + control + '</div>';
  }

  function num(label, scope, prop, value, step, unit, extra) {
    return '<div class="insp-row"><label>' + esc(label) + '</label>' +
      '<div class="unit-input"><input class="input" type="number" step="' + (step || 0.5) + '" value="' + esc(value) + '" ' +
      'data-scope="' + scope + '" data-prop="' + prop + '" data-type="number" ' + (extra || '') + '>' +
      (unit ? '<span class="unit">' + esc(unit) + '</span>' : '') + '</div></div>';
  }

  function numBox(label, scope, prop, value, step, unit, extra) {
    return '<div><label class="mini-label">' + esc(label) + '</label>' +
      '<div class="unit-input"><input class="input compact" type="number" step="' + (step || 0.5) + '" value="' + esc(value) + '" ' +
      'data-scope="' + scope + '" data-prop="' + prop + '" data-type="number" ' + (extra || '') + '>' +
      (unit ? '<span class="unit">' + esc(unit) + '</span>' : '') + '</div></div>';
  }

  function colorRow(label, scope, prop, value) {
    return '<div class="insp-row"><label>' + esc(label) + '</label>' +
      '<div class="color-row"><input type="color" value="' + esc(value || '#000000') + '" data-scope="' + scope + '" data-prop="' + prop + '" data-type="color">' +
      '<input class="input" value="' + esc(value || '#000000') + '" data-scope="' + scope + '" data-prop="' + prop + '" data-type="color-text" spellcheck="false"></div></div>';
  }

  /* ------------------------------------------------------------------ */
  /* Шаблон                                                              */
  /* ------------------------------------------------------------------ */

  function templatePanel(t) {
    var presetOptions = M.LABEL_PRESETS.map(function (p) {
      return '<option value="' + p.id + '"' + (p.widthMm === t.widthMm && p.heightMm === t.heightMm ? ' selected' : '') + '>' + esc(p.name) + '</option>';
    }).join('');

    var fieldsHtml = t.fields.map(function (f) {
      return '<div class="field-row">' +
        '<div class="field-main">' +
        '<input class="input" style="height:27px" data-scope="field" data-key="' + esc(f.key) + '" data-prop="label" value="' + esc(f.label) + '">' +
        '<div class="field-sub"><span class="badge">{{' + esc(f.key) + '}}</span>' +
        '<select class="select" style="height:24px;width:auto;padding:0 20px 0 5px;font-size:11px" data-scope="field" data-key="' + esc(f.key) + '" data-prop="format">' + fieldFormatOptions(f.format) + '</select>' +
        '<input class="input" style="height:24px;width:64px;font-size:11px" data-scope="field" data-key="' + esc(f.key) + '" data-prop="suffix" value="' + esc(f.suffix || '') + '" placeholder="суффикс">' +
        '</div></div>' +
        '<button type="button" class="icon-btn" data-action="remove-field" data-key="' + esc(f.key) + '" title="Удалить поле">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/></svg></button>' +
        '</div>';
    }).join('');

    var chips = t.fields.map(function (f) {
      return '<button type="button" class="chip" data-action="insert-field" data-key="' + esc(f.key) + '">{{' + esc(f.key) + '}}</button>';
    }).join('');

    var counter = t.counter;
    var sheet = t.sheet;
    var gridInfo = SP.layout.summary(t, sheet);

    var html = '';
    html += section('Шаблон',
      row('Название', '<input class="input" data-scope="template" data-prop="name" value="' + esc(t.name) + '" maxlength="80">') +
      '<div class="insp-row"><label>Размер</label><div class="select-wrap"><select class="select" data-action="preset">' +
      presetOptions + '</select></div></div>' +
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox('Ширина', 'template', 'widthMm', t.widthMm, 0.5, 'мм', 'min="10" max="420"') +
      numBox('Высота', 'template', 'heightMm', t.heightMm, 0.5, 'мм', 'min="10" max="420"') +
      '</div>' +
      colorRow('Фон', 'template', 'background', t.background) +
      '<div class="insp-actions" style="margin-top:9px">' +
      '<button type="button" class="btn btn-soft" data-action="duplicate-template">Дублировать</button>' +
      '<button type="button" class="btn btn-soft" data-action="export-template">Сохранить…</button>' +
      '<button type="button" class="btn btn-danger" data-action="delete-template">Удалить</button>' +
      '</div>'
    );

    html += section('Поля данных',
      '<div id="fields-list">' + (fieldsHtml || '<div class="hint">Добавьте поля, чтобы заполнять их в таблице данных.</div>') + '</div>' +
      '<button type="button" class="btn btn-soft" style="width:100%;margin-top:6px" data-action="add-field">+ Поле</button>' +
      '<div class="hint">Подставляйте поля в текст как <code>{{name}}</code>. Клик по чипу вставит поле в текст выбранного элемента:</div>' +
      '<div class="chip-row">' + chips + '</div>'
    );

    html += section('Счётчик',
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox('Начало', 'template', 'counter.start', counter.start, 1, '', 'min="0"') +
      numBox('Шаг', 'template', 'counter.step', counter.step, 1, '', 'min="0"') +
      '</div>' +
      row('Дополнять', '<div class="unit-input"><input class="input" type="number" min="0" max="12" step="1" value="' + esc(counter.pad) + '" data-scope="template" data-prop="counter.pad" data-type="number"><span class="unit">цифр</span></div>') +
      '<div class="insp-2col" style="margin-bottom:7px">' +
      '<div><label class="mini-label">Префикс</label><input class="input compact" data-scope="template" data-prop="counter.prefix" value="' + esc(counter.prefix || '') + '" placeholder="№"></div>' +
      '<div><label class="mini-label">Суффикс</label><input class="input compact" data-scope="template" data-prop="counter.suffix" value="' + esc(counter.suffix || '') + '"></div>' +
      '</div>' +
      '<div class="hint">В тексте используйте <code>{{counter}}</code>. Значение увеличивается на шаг для каждой копии.</div>'
    );

    if (t.printMode === 'sheet') {
      html += section('Лист A4',
        '<div class="insp-2col" style="margin-bottom:7px">' +
        numBox('Бумага, Ш', 'sheet', 'paperWidthMm', sheet.paperWidthMm, 1, 'мм', 'min="50" max="500"') +
        numBox('Бумага, В', 'sheet', 'paperHeightMm', sheet.paperHeightMm, 1, 'мм', 'min="50" max="500"') +
        '</div>' +
        '<div class="insp-2col" style="margin-bottom:7px">' +
        numBox('Поле верх', 'sheet', 'marginTop', sheet.marginTop, 0.5, 'мм', 'min="0"') +
        numBox('Поле низ', 'sheet', 'marginBottom', sheet.marginBottom, 0.5, 'мм', 'min="0"') +
        numBox('Поле лево', 'sheet', 'marginLeft', sheet.marginLeft, 0.5, 'мм', 'min="0"') +
        numBox('Поле право', 'sheet', 'marginRight', sheet.marginRight, 0.5, 'мм', 'min="0"') +
        '</div>' +
        '<div class="insp-2col" style="margin-bottom:7px">' +
        numBox('Зазор X', 'sheet', 'gapX', sheet.gapX, 0.5, 'мм', 'min="0"') +
        numBox('Зазор Y', 'sheet', 'gapY', sheet.gapY, 0.5, 'мм', 'min="0"') +
        numBox('Колонок', 'sheet', 'cols', sheet.cols, 1, '', 'min="0"') +
        numBox('Строк', 'sheet', 'rows', sheet.rows, 1, '', 'min="0"') +
        numBox('Пропуск', 'sheet', 'skip', sheet.skip, 1, '', 'min="0"') +
        '</div>' +
        '<div class="hint">Расчёт: <strong>' + esc(gridInfo) + '</strong>. «Колонок» и «Строк» = 0 — автоматически. «Пропуск» — сколько ячеек пропустить на первом листе.</div>' +
        '<button type="button" class="btn btn-primary" style="width:100%;margin-top:8px" data-action="page-setup">Настройка страницы…</button>'
      );
    }

    html += section('Печать',
      '<div class="insp-row"><label>Режим</label><div class="seg-mini">' +
      '<button type="button" data-action="set-mode" data-mode="thermal" class="' + (t.printMode !== 'sheet' ? 'is-active' : '') + '">Термо</button>' +
      '<button type="button" data-action="set-mode" data-mode="sheet" class="' + (t.printMode === 'sheet' ? 'is-active' : '') + '">Лист A4</button>' +
      '</div></div>' +
      '<div class="insp-2col" style="margin-bottom:0">' +
      '<div><label class="mini-label">Смещение X</label><div class="nudge">' +
      '<button type="button" data-action="offset" data-axis="x" data-delta="-0.5">−</button>' +
      '<input class="input compact" type="number" step="0.1" data-scope="offsets" data-prop="x" data-type="number" value="' + esc(t.offsets.x) + '">' +
      '<button type="button" data-action="offset" data-axis="x" data-delta="0.5">+</button>' +
      '</div></div>' +
      '<div><label class="mini-label">Смещение Y</label><div class="nudge">' +
      '<button type="button" data-action="offset" data-axis="y" data-delta="-0.5">−</button>' +
      '<input class="input compact" type="number" step="0.1" data-scope="offsets" data-prop="y" data-type="number" value="' + esc(t.offsets.y) + '">' +
      '<button type="button" data-action="offset" data-axis="y" data-delta="0.5">+</button>' +
      '</div></div>' +
      '</div>' +
      '<div class="hint">Смещение корректирует положение печати, если принтер сдвигает картинку. Положительное — вправо/вниз.</div>' +
      '<button type="button" class="btn btn-primary" style="width:100%;margin-top:8px" data-action="go-print">Перейти к печати</button>'
    );

    html += layersSection(t, null);
    return html;
  }

  function layersSection(t, selectedId) {
    var activeIds = store.state.selectionIds && store.state.selectionIds.length
      ? store.state.selectionIds
      : (selectedId ? [selectedId] : []);
    var items = t.elements.slice().reverse().map(function (el) {
      var glyph = { text: 'T', barcode: '▮', qr: '▦', image: '◧', rect: '▭', ellipse: '◯', line: '─', table: '▥' }[el.type] || '•';
      return '<div class="layer-item' + (activeIds.indexOf(el.id) >= 0 ? ' is-active' : '') + (el.hidden ? ' is-hidden-el' : '') + '" data-action="select-layer" data-id="' + esc(el.id) + '">' +
        '<span class="layer-type">' + glyph + '</span>' +
        '<span class="layer-name" data-i18n-skip>' + esc(M.elementLabel(el)) + '</span>' +
        '<button type="button" class="layer-eye" data-action="toggle-hidden" data-id="' + esc(el.id) + '" title="' + (el.hidden ? 'Показать' : 'Скрыть') + '">' +
        (el.hidden
          ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 3l18 18"/><path d="M10.6 6.2A9.9 9.9 0 0 1 12 6c5 0 9 6 9 6a15.8 15.8 0 0 1-3.2 3.8"/><path d="M6.3 6.5A16.7 16.7 0 0 0 3 12s4 6 9 6c1.3 0 2.5-.4 3.6-1"/></svg>'
          : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></svg>') +
        '</button></div>';
    }).join('');

    return section('Слои',
      '<div class="layers">' + (items || '<div class="hint">Пока нет элементов.</div>') + '</div>' +
      '<div class="hint">Верхний элемент в списке печатается поверх остальных.</div>' +
      '<div class="hint">' + esc(SP.i18n.t('layers.stackHint')) + '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Элемент                                                             */
  /* ------------------------------------------------------------------ */

  function elementPanel(t, el) {
    var html = '';
    html += section(M.TYPE_NAMES[el.type] || 'Элемент',
      '<div class="insp-actions" style="margin-bottom:9px">' +
      '<button type="button" class="btn btn-soft" data-action="layer-up" title="Выше">↑ Выше</button>' +
      '<button type="button" class="btn btn-soft" data-action="layer-down" title="Ниже">↓ Ниже</button>' +
      '</div>' +
      '<div class="insp-actions">' +
      '<button type="button" class="btn btn-soft" data-action="duplicate-element">Дублировать</button>' +
      '<button type="button" class="btn btn-danger" data-action="delete-element">Удалить</button>' +
      '</div>' +
      '<div class="hint">Двойной клик по элементу на холсте — быстро перейти к редактированию.</div>',
      '<span class="badge blue">' + esc(M.TYPE_NAMES[el.type] || el.type) + '</span>'
    );

    html += section('Положение',
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox('X', 'element', 'x', el.x, 0.5, 'мм') +
      numBox('Y', 'element', 'y', el.y, 0.5, 'мм') +
      numBox('Ширина', 'element', 'w', el.w, 0.5, 'мм', 'min="0.5"') +
      numBox('Высота', 'element', 'h', el.h, 0.5, 'мм', 'min="0.2"') +
      '</div>' +
      '<div class="insp-row"><label>Поворот</label><div style="display:flex;gap:5px;align-items:center">' +
      '<div class="unit-input" style="flex:1"><input class="input" type="number" step="1" value="' + esc(Math.round(el.rotation || 0)) + '" data-scope="element" data-prop="rotation" data-type="number"><span class="unit">°</span></div>' +
      '<button type="button" class="btn btn-soft" style="height:30px;padding:0 7px" data-action="rotate-quick" data-angle="0">0°</button>' +
      '<button type="button" class="btn btn-soft" style="height:30px;padding:0 7px" data-action="rotate-quick" data-angle="90">90°</button>' +
      '<button type="button" class="btn btn-soft" style="height:30px;padding:0 7px" data-action="rotate-quick" data-angle="270">270°</button>' +
      '</div></div>' +
      '<div class="insp-row"><label>Прозрачность</label><input type="range" min="10" max="100" step="5" value="' + Math.round((el.opacity == null ? 1 : el.opacity) * 100) + '" data-scope="element" data-prop="opacity" data-type="range" style="width:100%;accent-color:var(--accent)"></div>'
    );

    if (el.type === 'text') html += textProps(t, el);
    else if (el.type === 'barcode') {
      html += barcodeProps(t, el);
      html += serialProps(el);
    }
    else if (el.type === 'qr') html += qrProps(t, el);
    else if (el.type === 'image') html += imageProps(el);
    else if (el.type === 'rect' || el.type === 'ellipse') html += shapeProps(el);
    else if (el.type === 'line') html += lineProps(el);
    else if (el.type === 'table') html += tableProps(t, el);

    html += layersSection(t, el.id);
    return html;
  }

  function placeholderChips(t, action) {
    var list = t.fields.map(function (f) {
      return '<button type="button" class="chip" data-action="' + action + '" data-key="' + esc(f.key) + '">{{' + esc(f.key) + '}}</button>';
    }).join('');
    var builtins = M.BUILTIN_KEYS.map(function (key) {
      return '<button type="button" class="chip" data-action="' + action + '" data-key="' + key + '">{{' + key + '}}</button>';
    }).join('');
    return '<div class="chip-row">' + list + builtins + '</div>';
  }

  function textProps(t, el) {
    var fonts = M.FONTS.map(function (f) { return { value: f.id, label: f.name }; });
    var known = {};
    t.fields.forEach(function (f) { known[f.key] = true; });
    M.BUILTIN_KEYS.forEach(function (key) { known[key] = true; });
    var unknown = [];
    var plainForCheck = el.html && el.html.trim() ? U.htmlToText(el.html) : String(el.text || '');
    (plainForCheck.match(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g) || []).forEach(function (match) {
      var key = match.replace(/[{}]/g, '').trim();
      if (!known[key] && unknown.indexOf(key) < 0) unknown.push(key);
    });
    var initialHtml = el.html && el.html.trim() ? el.html : esc(el.text || '');
    return section('Текст',
      '<div class="insp-actions" style="margin-bottom:7px">' +
      '<button type="button" class="btn btn-soft" data-action="edit-text">Редактировать текст…</button>' +
      '</div>' +
      '<div class="insp-row stack"><label>Содержимое</label>' +
      '<div class="rich-toolbar">' +
      '<button type="button" class="rich-btn" data-rich-cmd="bold" title="Жирный (выделенный фрагмент)"><b>B</b></button>' +
      '<button type="button" class="rich-btn" data-rich-cmd="italic" title="Курсив"><i>I</i></button>' +
      '<button type="button" class="rich-btn" data-rich-cmd="underline" title="Подчёркнутый"><u>U</u></button>' +
      '<label class="rich-color" title="Цвет выделенного текста"><input type="color" data-rich-color value="' + esc(el.color || '#111111') + '"><span>A</span></label>' +
      '<button type="button" class="rich-clear" data-rich-cmd="removeFormat" title="Убрать форматирование с выделения">Tx</button>' +
      '<button type="button" class="rich-btn rich-expand" data-rich-expand="1" title="Развернуть редактор" aria-label="Развернуть редактор">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M16 21h5v-5"/></svg>' +
      '</button>' +
      '</div>' +
      '<div class="rich-editor js-primary" contenteditable="true" data-rich-editor="1" spellcheck="false">' + initialHtml + '</div>' +
      '<div class="hint" style="margin-top:4px">Выделите слова мышью и нажмите B / I / U или выберите цвет — изменится только выделение.</div>' +
      '</div>' +
      (unknown.length
        ? '<div class="hint" style="color:#b23a2c">Неизвестные поля: ' + esc(unknown.map(function (k) { return '{{' + k + '}}'; }).join(', ')) + ' — они напечатаются пустыми.</div>'
        : '') +
      '<div class="insp-row stack"><label>Поля для вставки</label>' + placeholderChips(t, 'insert-element-field') + '</div>' +
      '<div class="hint">Стрелки и Delete двигают элемент, когда фокус на холсте: кликните по этикетке. Внутри поля работает обычное редактирование текста.</div>' +
      '<div class="insp-head" style="margin:8px 0 6px"><h3>Шрифт</h3></div>' +
      '<div class="insp-row"><label>Гарнитура</label><select class="select" data-scope="element" data-prop="fontFamily">' + options(fonts, el.fontFamily) + '</select></div>' +
      '<div class="insp-row"><label>Размер</label><div class="unit-input"><input class="input" type="number" min="3" max="300" step="0.5" value="' + esc(el.fontSizePt) + '" data-scope="element" data-prop="fontSizePt" data-type="number"><span class="unit">pt</span></div></div>' +
      '<div class="insp-row"><label>Весь блок</label><div class="seg-mini">' +
      '<button type="button" data-action="toggle-text" data-prop="bold" class="' + (el.bold ? 'is-active' : '') + '" style="font-weight:700" title="Сделать весь текст жирным">B</button>' +
      '<button type="button" data-action="toggle-text" data-prop="italic" class="' + (el.italic ? 'is-active' : '') + '" style="font-style:italic" title="Сделать весь текст курсивом">I</button>' +
      '<button type="button" data-action="toggle-text" data-prop="underline" class="' + (el.underline ? 'is-active' : '') + '" style="text-decoration:underline" title="Подчеркнуть весь текст">U</button>' +
      '<button type="button" data-action="toggle-text" data-prop="uppercase" class="' + (el.uppercase ? 'is-active' : '') + '" title="Весь текст заглавными">AA</button>' +
      '</div></div>' +
      '<div class="insp-row"><label>По ширине</label><div class="seg-mini">' +
      '<button type="button" data-action="set-align" data-value="left" class="' + (el.align === 'left' ? 'is-active' : '') + '" title="Прижать текст к левому краю рамки">Слева</button>' +
      '<button type="button" data-action="set-align" data-value="center" class="' + (el.align === 'center' ? 'is-active' : '') + '" title="По центру рамки">Центр</button>' +
      '<button type="button" data-action="set-align" data-value="right" class="' + (el.align === 'right' ? 'is-active' : '') + '" title="Прижать текст к правому краю рамки">Справа</button>' +
      '</div></div>' +
      '<div class="insp-row"><label>По высоте</label><div class="seg-mini">' +
      '<button type="button" data-action="set-valign" data-value="top" class="' + (el.valign === 'top' ? 'is-active' : '') + '">Верх</button>' +
      '<button type="button" data-action="set-valign" data-value="middle" class="' + (el.valign === 'middle' ? 'is-active' : '') + '">Центр</button>' +
      '<button type="button" data-action="set-valign" data-value="bottom" class="' + (el.valign === 'bottom' ? 'is-active' : '') + '">Низ</button>' +
      '</div></div>' +
      colorRow('Цвет блока', 'element', 'color', el.color) +
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox('Межстроч.', 'element', 'lineHeight', el.lineHeight, 0.05, '') +
      numBox('Трекинг', 'element', 'letterSpacingPt', el.letterSpacingPt, 0.1, 'pt') +
      '</div>' +
      '<label class="check"><input type="checkbox" data-scope="element" data-prop="wrap"' + (el.wrap !== false ? ' checked' : '') + '><span>Переносить текст</span></label>'
    );
  }

  function barcodeProps(t, el) {
    var sample = M.resolve(el.value, M.sampleValues(t));
    var status = '';
    try {
      SP.render.barcodeSvg(sample, el.symbology);
      status = '<div class="hint" style="color:#117a56">Значение корректно для ' + esc(el.symbology) + '.</div>';
    } catch (err) {
      status = '<div class="hint" style="color:#b23a2c">' + esc(sample ? err.message : 'Пустое значение') + '</div>';
    }
    var formats = M.BARCODE_FORMATS.map(function (f) { return { value: f.id, label: f.name }; });
    return section('Штрихкод',
      '<div class="insp-row stack"><label>Значение</label><input class="input js-primary" data-scope="element" data-prop="value" value="' + esc(el.value) + '" spellcheck="false" placeholder="{{sku}}"></div>' +
      '<div class="insp-row"><label>Формат</label><select class="select" data-scope="element" data-prop="symbology">' + options(formats, el.symbology) + '</select></div>' +
      '<div class="insp-actions" style="margin-bottom:7px">' +
      '<button type="button" class="btn btn-soft" data-action="gen-ean">' + esc(SP.i18n.t('barcode.generateEan')) + '</button>' +
      '</div>' +
      status +
      '<div class="insp-row"><label>Подпись</label><label class="check"><input type="checkbox" data-scope="element" data-prop="showText"' + (el.showText ? ' checked' : '') + '><span>Показывать текст</span></label></div>' +
      '<div class="insp-row"><label>Размер текст</label><div class="unit-input"><input class="input" type="number" step="0.5" min="3" max="40" value="' + esc(el.textSizePt) + '" data-scope="element" data-prop="textSizePt" data-type="number"><span class="unit">pt</span></div></div>' +
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox(SP.i18n.t('barcode.offsetX'), 'element', 'textOffsetXMm', el.textOffsetXMm, 0.1, 'мм', 'min="-30" max="30"') +
      numBox(SP.i18n.t('barcode.offsetY'), 'element', 'textOffsetYMm', el.textOffsetYMm, 0.1, 'мм', 'min="-30" max="30"') +
      '</div>' +
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox(SP.i18n.t('barcode.spacing'), 'element', 'textLetterSpacingMm', el.textLetterSpacingMm, 0.1, 'мм', 'min="-5" max="20"') +
      '<div></div>' +
      '</div>' +
      colorRow('Цвет', 'element', 'lineColor', el.lineColor) +
      colorRow('Фон', 'element', 'background', el.background || '#ffffff') +
      '<div class="hint">EAN-13: 12–13 цифр. UPC-A: 11–12 цифр. Code 128: любые символы.</div>' +
      placeholderChips(t, 'insert-barcode-field')
    );
  }

  function serialProps(el) {
    var s = Object.assign({ enabled: false, from: 1, to: 1, step: -1, copies: 1, pad: 0 }, el.serial || {});
    var values = M.serialValues(s);
    var hasPlaceholder = String(el.value || '').indexOf('{{serial}}') >= 0;

    function serialField(label, prop, value) {
      return '<div><label class="mini-label">' + esc(label) + '</label>' +
        '<input class="input compact" type="number" step="1" data-serial-prop="' + prop + '" value="' + esc(value) + '"></div>';
    }

    return section('Серия номеров',
      '<label class="check"><input type="checkbox" data-serial-prop="enabled"' + (s.enabled ? ' checked' : '') + '><span>Печатать серию</span></label>' +
      '<div class="insp-2col" style="margin-top:7px">' +
      serialField('От', 'from', s.from) +
      serialField('До', 'to', s.to) +
      serialField('Шаг', 'step', s.step) +
      serialField('Копий на значение', 'copies', s.copies) +
      serialField('Дополнять нулями', 'pad', s.pad) +
      '</div>' +
      (s.enabled
        ? '<div class="hint">Значений: <b>' + values.length + '</b> · этикеток серии: <b>' + (values.length * s.copies) + '</b> (до умножения на копии строки и задания).</div>'
        : '') +
      (s.enabled && !hasPlaceholder
        ? '<div class="hint" style="color:#b23a2c">В значении штрихкода нет <code>{{serial}}</code> — серия не подставится. Добавьте его в «Значение», например <code>460{{serial}}</code>.</div>'
        : '') +
      '<div class="hint">Пример: От 20, До 10, Шаг -1, Копий 10 → номера 20…10 по 10 копий. <code>{{serial}}</code> можно использовать и в тексте.</div>'
    );
  }

  function tableProps(t, el) {
    var fonts = M.FONTS.map(function (f) { return { value: f.id, label: f.name }; });
    var headerFill = !!(el.headerBg && el.headerBg !== 'transparent');
    return section('Таблица',
      '<div class="insp-actions" style="margin-bottom:9px">' +
      '<button type="button" class="btn btn-primary" data-action="edit-table">Редактировать таблицу…</button>' +
      '<button type="button" class="btn btn-soft" data-action="even-table" title="' + esc(SP.i18n.t('table.evenHint')) + '">' + esc(SP.i18n.t('table.even')) + '</button>' +
      '</div>' +
      '<div class="hint" style="margin-top:0">Строк: <b>' + el.rows + '</b>, колонок: <b>' + el.cols + '</b>. ' +
      'В ячейках работают поля <code>{{name}}</code>, <code>{{price}}</code>, <code>{{serial}}</code>.</div>' +
      '<div class="hint" style="margin-top:0">' + esc(SP.i18n.t('table.dragHint')) + '</div>' +
      '<div class="insp-row"><label>Гарнитура</label><select class="select" data-scope="element" data-prop="fontFamily">' + options(fonts, el.fontFamily) + '</select></div>' +
      '<div class="insp-row"><label>Размер</label><div class="unit-input"><input class="input" type="number" min="3" max="72" step="0.5" value="' + esc(el.fontSizePt) + '" data-scope="element" data-prop="fontSizePt" data-type="number"><span class="unit">pt</span></div></div>' +
      '<div class="insp-row"><label>По ширине</label><div class="seg-mini">' +
      '<button type="button" data-action="set-align" data-value="left" class="' + (el.align === 'left' ? 'is-active' : '') + '">Слева</button>' +
      '<button type="button" data-action="set-align" data-value="center" class="' + (el.align === 'center' ? 'is-active' : '') + '">Центр</button>' +
      '<button type="button" data-action="set-align" data-value="right" class="' + (el.align === 'right' ? 'is-active' : '') + '">Справа</button>' +
      '</div></div>' +
      '<div class="insp-row"><label>По высоте</label><div class="seg-mini">' +
      '<button type="button" data-action="set-valign" data-value="top" class="' + (el.valign === 'top' ? 'is-active' : '') + '">Верх</button>' +
      '<button type="button" data-action="set-valign" data-value="middle" class="' + (el.valign === 'middle' ? 'is-active' : '') + '">Центр</button>' +
      '<button type="button" data-action="set-valign" data-value="bottom" class="' + (el.valign === 'bottom' ? 'is-active' : '') + '">Низ</button>' +
      '</div></div>' +
      '<div class="insp-2col" style="margin-bottom:7px">' +
      numBox('Отступ', 'element', 'paddingMm', el.paddingMm, 0.2, 'мм', 'min="0" max="10"') +
      numBox('Межстроч.', 'element', 'lineHeight', el.lineHeight, 0.05, '') +
      '</div>' +
      colorRow('Цвет текста', 'element', 'color', el.color) +
      '<label class="check check-block" style="margin:7px 0"><input type="checkbox" data-scope="element" data-prop="headerRow"' + (el.headerRow ? ' checked' : '') + '><span>Заголовок в первой строке</span></label>' +
      '<label class="check check-block" style="margin:0 0 7px"><input type="checkbox" data-scope="element" data-prop="headerBold"' + (el.headerBold ? ' checked' : '') + '><span>Жирный заголовок</span></label>' +
      '<label class="check check-block" style="margin:0 0 7px"><input type="checkbox" data-action="toggle-header-fill"' + (headerFill ? ' checked' : '') + '><span>' + esc(SP.i18n.t('table.headerFill')) + '</span></label>' +
      (headerFill ? colorRow('Фон заголовка', 'element', 'headerBg', el.headerBg) : '') +
      colorRow('Фон ячеек', 'element', 'cellBg', el.cellBg) +
      '<label class="check" style="margin:7px 0"><input type="checkbox" data-scope="element" data-prop="showBorders"' + (el.showBorders ? ' checked' : '') + '><span>Границы</span></label>' +
      colorRow('Цвет границ', 'element', 'borderColor', el.borderColor) +
      '<div class="insp-row"><label>Толщина</label><div class="unit-input"><input class="input" type="number" min="0" max="5" step="0.1" value="' + esc(el.borderWidthMm) + '" data-scope="element" data-prop="borderWidthMm" data-type="number"><span class="unit">мм</span></div></div>'
    );
  }

  function qrProps(t, el) {    var status = '';
    try {
      SP.render.qrSvg(M.resolve(el.value, M.sampleValues(t)), el.ecc);
      status = '<div class="hint" style="color:#117a56">QR строится корректно.</div>';
    } catch (err) {
      status = '<div class="hint" style="color:#b23a2c">' + esc(err.message) + '</div>';
    }
    return section('QR-код',
      '<div class="insp-row stack"><label>Значение</label><input class="input js-primary" data-scope="element" data-prop="value" value="' + esc(el.value) + '" spellcheck="false" placeholder="{{name}}"></div>' +
      '<div class="insp-row"><label>Коррекция</label><select class="select" data-scope="element" data-prop="ecc">' + options(['L', 'M', 'Q', 'H'], el.ecc) + '</select></div>' +
      status +
      colorRow('Цвет', 'element', 'foreground', el.foreground) +
      colorRow('Фон', 'element', 'background', el.background) +
      placeholderChips(t, 'insert-qr-field')
    );
  }

  function imageProps(el) {
    return section('Изображение',
      (el.src
        ? '<div style="border:1px solid #e3e8ef;border-radius:7px;padding:8px;background:#f8f9fb;margin-bottom:8px"><img src="' + el.src + '" style="display:block;width:100%;height:96px;object-fit:contain"></div>'
        : '<div class="hint" style="margin-top:0;margin-bottom:8px">Файл не выбран. Подойдёт PNG, JPG или SVG.</div>') +
      '<div class="insp-actions" style="margin-bottom:8px">' +
      '<button type="button" class="btn btn-soft" data-action="pick-image">' + (el.src ? 'Заменить' : 'Загрузить') + '</button>' +
      (el.src ? '<button type="button" class="btn btn-danger" data-action="remove-image">Убрать</button>' : '') +
      '</div>' +
      '<div class="insp-row"><label>Вписать</label><select class="select" data-scope="element" data-prop="fit">' +
      options([{ value: 'contain', label: 'Вписать целиком' }, { value: 'cover', label: 'Заполнить с обрезкой' }, { value: 'fill', label: 'Растянуть' }], el.fit) +
      '</select></div>' +
      '<div class="hint">Логотип хранится внутри шаблона. Рекомендуется PNG с прозрачным фоном.</div>'
    );
  }

  function shapeProps(el) {
    var hasFill = el.fill && el.fill !== 'transparent';
    return section(el.type === 'ellipse' ? 'Овал' : 'Прямоугольник',
      '<label class="check" style="margin-bottom:8px"><input type="checkbox" data-scope="element" data-prop="fillEnabled"' + (hasFill ? ' checked' : '') + '><span>Заливка</span></label>' +
      (hasFill ? colorRow('Цвет заливки', 'element', 'fill', el.fill) : '') +
      colorRow('Обводка', 'element', 'stroke', el.stroke) +
      '<div class="insp-row"><label>Толщина</label><div class="unit-input"><input class="input" type="number" step="0.1" min="0" max="10" value="' + esc(el.strokeWidthMm) + '" data-scope="element" data-prop="strokeWidthMm" data-type="number"><span class="unit">мм</span></div></div>' +
      (el.type === 'rect'
        ? '<div class="insp-row"><label>Радиус</label><div class="unit-input"><input class="input" type="number" step="0.5" min="0" value="' + esc(el.radiusMm || 0) + '" data-scope="element" data-prop="radiusMm" data-type="number"><span class="unit">мм</span></div></div>'
        : '')
    );
  }

  function lineProps(el) {
    return section('Линия',
      colorRow('Цвет', 'element', 'color', el.color) +
      '<div class="hint" style="margin-top:0">' + esc(SP.i18n.t('insp.lineHint', { h: U.round(el.h, 2) })) + '</div>'
    );
  }

  /* ------------------------------------------------------------------ */
  /* Применение изменений                                                */
  /* ------------------------------------------------------------------ */

  function setPath(object, path, value) {
    var parts = path.split('.');
    var cursor = object;
    for (var i = 0; i < parts.length - 1; i++) {
      if (!cursor[parts[i]] || typeof cursor[parts[i]] !== 'object') cursor[parts[i]] = {};
      cursor = cursor[parts[i]];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function numericValue(input) {
    var value = U.number(input.value, 0);
    if (input.dataset.prop === 'opacity') return U.clamp(value / 100, 0.1, 1);
    if (input.dataset.prop === 'widthMm' || input.dataset.prop === 'heightMm') return U.clamp(value, 10, 420);
    if (input.dataset.prop === 'w') return Math.max(0.5, value);
    if (input.dataset.prop === 'h') return Math.max(0.2, value);
    if (input.dataset.prop === 'rotation') return ((value % 360) + 360) % 360;
    if (input.dataset.prop === 'lineHeight') return U.clamp(value, 0.7, 3);
    return value;
  }

  function applySerialInput(input) {
    var el = store.selectedElement();
    if (!el || el.type !== 'barcode') return;
    var prop = input.dataset.serialProp;
    if (!prop) return;
    var value = input.type === 'checkbox' ? input.checked : Math.round(U.number(input.value, 0));
    if (prop === 'copies') value = U.clamp(value, 1, 999);
    if (prop === 'pad') value = U.clamp(value, 0, 12);
    var serial = Object.assign({ enabled: false, from: 1, to: 1, step: -1, copies: 1, pad: 0 }, el.serial || {});
    serial[prop] = value;
    muted = true;
    try {
      store.updateElement(el.id, { serial: serial }, { coalesce: 'serial:' + prop });
    } finally {
      muted = false;
    }
  }

  function applyInput(input) {    var scope = input.dataset.scope;
    var prop = input.dataset.prop;
    var key = input.dataset.key;
    var type = input.dataset.type || input.type;
    if (!scope || !prop) return;

    var value;
    if (input.type === 'checkbox') value = input.checked;
    else if (type === 'number' || type === 'range' || type === 'number-select') value = numericValue(input);
    else value = input.value;

    var el = store.selectedElement();
    var coalesce = scope + ':' + prop + ':' + (key || (el && el.id) || 'tpl');

    muted = true;
    try {
      if (scope === 'template') {
        store.mutate(function (t) { setPath(t, prop, value); }, { coalesce: coalesce });
      } else if (scope === 'sheet') {
        var sheetValue = Math.max(0, value);
        if (prop === 'skip') {
          sheetValue = Math.min(sheetValue, SP.layout.grid(store.active(), store.active().sheet).perPage - 1);
        }
        store.mutate(function (t) { setPath(t, 'sheet.' + prop, sheetValue); }, { coalesce: coalesce });
      } else if (scope === 'offsets') {
        store.mutate(function (t) { t.offsets[prop] = value; }, { coalesce: coalesce });
      } else if (scope === 'field') {
        store.updateField(key, (function () { var p = {}; p[prop] = value; return p; })(), { coalesce: coalesce });
      } else if (scope === 'element' && el) {
        var patch = {};
        patch[prop] = value;
        if (prop === 'fillEnabled') {
          patch.fill = value ? (el.fill && el.fill !== 'transparent' ? el.fill : '#ffffff') : 'transparent';
        }
        store.updateElement(el.id, patch, { coalesce: coalesce });
      }
    } finally {
      muted = false;
    }

    if (input.type === 'color') {
      var hex = input.parentElement.querySelector('[data-type="color-text"]');
      if (hex) hex.value = value;
    } else if (input.dataset.type === 'color-text') {
      var picker = input.parentElement.querySelector('input[type="color"]');
      if (picker) picker.value = value;
    }

    if (prop === 'widthMm' || prop === 'heightMm' || prop === 'name') {
      SP.templatesUI.render();
    }
    if (scope === 'template' && (prop === 'widthMm' || prop === 'heightMm')) {
      SP.designer.render();
    }
    if (prop === 'fillEnabled') {
      render();
    }
  }

  function handleAction(actionEl) {
    var action = actionEl.dataset.action;
    var t = store.active();
    if (!t) return;
    var el = store.selectedElement();

    switch (action) {
      case 'add-field': {
        var field = store.addField();
        setTimeout(function () {
          var input = panel.querySelector('[data-scope="field"][data-key="' + U.escapeSelector(field.key) + '"][data-prop="label"]');
          if (input) { input.focus(); input.select(); }
        }, 30);
        break;
      }      case 'remove-field':
        store.removeField(actionEl.dataset.key);
        break;
      case 'insert-field':
      case 'insert-element-field':
      case 'insert-barcode-field':
      case 'insert-qr-field': {
        var placeholder = '{{' + actionEl.dataset.key + '}}';
        if (el && el.type === 'text' && (action === 'insert-field' || action === 'insert-element-field')) {
          if (!insertRichPlaceholder(placeholder)) {
            var html = el.html && el.html.trim() ? el.html : esc(el.text || '');
            var plain = U.htmlToText(html);
            var next = html + (plain && !/\s$/.test(plain) ? ' ' : '') + placeholder;
            muted = true;
            store.updateElement(el.id, { html: next, text: U.htmlToText(next) });
            muted = false;
            render();
            focusFirst('.js-primary');
          }
        } else if (el && (el.type === 'barcode' || el.type === 'qr') && (action === 'insert-barcode-field' || action === 'insert-qr-field')) {
          muted = true;
          store.updateElement(el.id, { value: placeholder });
          muted = false;
          render();
          focusFirst('.js-primary');
        } else {
          copyText(placeholder, 'Поле ' + placeholder + ' скопировано');
        }
        break;
      }
      case 'select-layer':
        store.selectElement(actionEl.dataset.id);
        if (SP.designer.focusCanvas) SP.designer.focusCanvas();
        break;
      case 'toggle-hidden': {
        var target = t.elements.filter(function (e) { return e.id === actionEl.dataset.id; })[0];
        if (target) store.updateElement(target.id, { hidden: !target.hidden });
        break;
      }
      case 'layer-up':
        store.reorderSelected('up');
        break;
      case 'layer-down':
        store.reorderSelected('down');
        break;
      case 'duplicate-element':
        store.duplicateSelected();
        break;
      case 'delete-element':
        store.deleteSelected();
        break;
      case 'toggle-text':
        if (el) {
          var p = {};
          p[actionEl.dataset.prop] = !el[actionEl.dataset.prop];
          store.updateElement(el.id, p);
          render();
        }
        break;
      case 'set-align':
        if (el) { store.updateElement(el.id, { align: actionEl.dataset.value }); render(); }
        break;
      case 'set-valign':
        if (el) { store.updateElement(el.id, { valign: actionEl.dataset.value }); render(); }
        break;
      case 'rotate-quick':
        if (el) { store.updateElement(el.id, { rotation: Number(actionEl.dataset.angle) }); render(); }
        break;
      case 'offset': {
        var axis = actionEl.dataset.axis;
        var delta = Number(actionEl.dataset.delta);
        store.mutate(function (tpl) {
          tpl.offsets[axis] = U.round(U.number(tpl.offsets[axis], 0) + delta, 2);
        }, { coalesce: 'offset:' + axis });
        render();
        break;
      }
      case 'set-mode':
        store.mutate(function (tpl) { tpl.printMode = actionEl.dataset.mode; });
        render();
        break;
      case 'duplicate-template':
        store.duplicateTemplate(t.id);
        ui.toast('Шаблон продублирован', 'ok');
        break;
      case 'export-template':
        SP.templatesUI.exportTemplate(t.id);
        break;
      case 'delete-template':
        ui.confirm({
          title: 'Удалить шаблон?',
          message: 'Шаблон «' + t.name + '» будет удалён. Это действие нельзя отменить.',
          okText: 'Удалить',
          danger: true
        }).then(function (ok) {
          if (ok) {
            store.deleteTemplate(t.id);
            ui.toast('Шаблон удалён');
          }
        });
        break;
      case 'go-print':
        store.setTab('print');
        break;
      case 'page-setup':
        if (SP.pageSetup) SP.pageSetup.open();
        break;
      case 'edit-text':
        if (el && el.type === 'text') openTextEditor(el);
        break;
      case 'edit-table':
        if (el && el.type === 'table') openTableEditor(el);
        break;
      case 'gen-ean': {
        if (!el || el.type !== 'barcode') break;
        var body = '';
        for (var gi = 0; gi < 12; gi++) body += String(Math.floor(Math.random() * 10));
        var full = M.barcodeText('EAN13', body).replace(/\s+/g, '');
        store.updateElement(el.id, { symbology: 'EAN13', value: full });
        render();
        ui.toast(SP.i18n.t('barcode.generated', { value: full }), 'ok');
        break;
      }
      case 'even-table':
        if (el && el.type === 'table') {
          store.updateElement(el.id, {
            colWidths: M.tableWeights(null, el.cols),
            rowHeights: M.tableWeights(null, el.rows)
          });
          render();
        }
        break;
      case 'toggle-header-fill':
        if (el && el.type === 'table') {
          var headerFilled = !!(el.headerBg && el.headerBg !== 'transparent');
          store.updateElement(el.id, { headerBg: headerFilled ? 'transparent' : '#ffffff' });
          render();
        }
        break;
      case 'pick-image':
        pickImage(el);
        break;
      case 'remove-image':
        if (el) { store.updateElement(el.id, { src: '' }); render(); }
        break;
      default:
        break;
    }
  }

  function copyText(text, message) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        ui.toast(message || 'Скопировано', 'ok');
      }).catch(function () {
        ui.toast('Не удалось скопировать. Вставьте ' + text + ' вручную.', 'warn');
      });
    } else {
      ui.toast('Вставьте ' + text + ' в текст вручную.', 'warn');
    }
  }

  function pickImage(el) {
    if (!el) return;
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/svg+xml,image/webp';
    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      if (!file) return;
      if (file.size > 8 * 1024 * 1024) {
        ui.toast('Файл больше 8 МБ — выберите изображение меньше.', 'error');
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        var dataUrl = String(reader.result);
        if (/^data:image\/svg\+xml/.test(dataUrl)) {
          store.updateElement(el.id, { src: dataUrl });
          render();
          ui.toast('Изображение добавлено', 'ok');
          return;
        }
        var img = new Image();
        img.onload = function () {
          var max = 1200;
          var ratio = Math.min(1, max / Math.max(img.width, img.height));
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * ratio));
          canvas.height = Math.max(1, Math.round(img.height * ratio));
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var isJpeg = /jpe?g/i.test(file.type);
          var compressed = canvas.toDataURL(isJpeg ? 'image/jpeg' : 'image/png', 0.86);
          store.updateElement(el.id, { src: compressed });
          render();
          ui.toast('Изображение добавлено' + (ratio < 1 ? ' и уменьшено' : ''), 'ok');
        };
        img.onerror = function () { ui.toast('Не удалось прочитать изображение', 'error'); };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
    input.click();
  }

  function focusFirst(selector) {
    requestAnimationFrame(function () {
      var node = panel.querySelector(selector);
      if (!node) return;
      if (node.focus) node.focus();
      if (node.isContentEditable) {
        try {
          var range = document.createRange();
          range.selectNodeContents(node);
          range.collapse(false);
          var selection = window.getSelection();
          selection.removeAllRanges();
          selection.addRange(range);
          richRange = range.cloneRange();
          richEditor = node;
        } catch (err) { /* ignore */ }
      } else if (node.select && node.tagName === 'INPUT') {
        node.select();
      }
    });
  }

  function rememberRichSelection() {
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    var node = selection.anchorNode;
    if (!node) return;
    var host = node.nodeType === 1 ? node : node.parentNode;
    var editor = host && host.closest ? host.closest('[data-rich-editor]') : null;
    if (editor && panel.contains(editor)) {
      richEditor = editor;
      richRange = selection.getRangeAt(0).cloneRange();
    }
  }

  function restoreRichSelection(editor) {
    try {
      editor.focus();
      var selection = window.getSelection();
      if (richRange && editor.contains(richRange.commonAncestorContainer)) {
        selection.removeAllRanges();
        selection.addRange(richRange);
        return;
      }
      var range = document.createRange();
      range.selectNodeContents(editor);
      range.collapse(false);
      selection.removeAllRanges();
      selection.addRange(range);
      richRange = range.cloneRange();
    } catch (err) { /* ignore */ }
  }

  function saveRichHtml(editor) {
    if (!editor) return;
    var el = store.selectedElement();
    if (!el || el.type !== 'text') return;
    var html = U.sanitizeRichHtml(editor.innerHTML);
    var text = U.htmlToText(html);
    if (html === (el.html || '') && text === (el.text || '')) return;
    muted = true;
    try {
      store.updateElement(el.id, { html: html, text: text }, { coalesce: 'rich:' + el.id });
    } finally {
      muted = false;
    }
  }

  function applyRichCommand(command) {
    var editor = panel.querySelector('[data-rich-editor]');
    if (!editor) return;
    rememberRichSelection();
    restoreRichSelection(editor);
    try {
      document.execCommand('styleWithCSS', false, true);
      document.execCommand(command);
    } catch (err) { /* ignore */ }
    saveRichHtml(editor);
    rememberRichSelection();
  }

  function applyRichColor(color) {
    var editor = panel.querySelector('[data-rich-editor]');
    if (!editor) return;
    restoreRichSelection(editor);
    try {
      document.execCommand('styleWithCSS', false, true);
      document.execCommand('foreColor', false, color);
    } catch (err) { /* ignore */ }
    saveRichHtml(editor);
    rememberRichSelection();
  }

  function insertRichPlaceholder(placeholder) {
    var editor = panel.querySelector('[data-rich-editor]');
    if (!editor) return false;
    rememberRichSelection();
    restoreRichSelection(editor);
    try {
      document.execCommand('insertText', false, placeholder);
    } catch (err) {
      editor.textContent = (editor.textContent || '') + placeholder;
    }
    saveRichHtml(editor);
    rememberRichSelection();
    return true;
  }

  function openTextEditor(el) {
    if (!el || el.type !== 'text') return;
    var initialHtml = el.html && el.html.trim() ? el.html : esc(el.text || '');
    var body = document.createElement('div');
    body.className = 'text-editor-wrap';
    body.innerHTML =
      '<div class="rich-toolbar">' +
      '<button type="button" class="rich-btn" data-txt-cmd="bold" title="Жирный"><b>B</b></button>' +
      '<button type="button" class="rich-btn" data-txt-cmd="italic" title="Курсив"><i>I</i></button>' +
      '<button type="button" class="rich-btn" data-txt-cmd="underline" title="Подчёркнутый"><u>U</u></button>' +
      '<button type="button" class="rich-btn" data-txt-cmd="strikeThrough" title="Зачёркнутый"><s>S</s></button>' +
      '<select class="select inline-font" data-txt-font title="Гарнитура шрифта">' +
      M.FONTS.map(function (font) {
        return '<option value="' + U.escapeHtml(font.id) + '"' + (font.id === el.fontFamily ? ' selected' : '') + '>' + U.escapeHtml(font.name) + '</option>';
      }).join('') +
      '</select>' +
      '<input class="input inline-size" type="number" min="3" max="300" step="0.5" value="' + U.escapeHtml(el.fontSizePt) + '" data-txt-size title="Размер шрифта, pt">' +
      '<span class="inline-unit">pt</span>' +
      '<label class="rich-color" title="Цвет выделенного текста"><input type="color" data-txt-color value="' + esc(el.color || '#111111') + '"><span>A</span></label>' +
      '<button type="button" class="rich-clear" data-txt-cmd="removeFormat" title="Убрать форматирование">Tx</button>' +
      '<span class="hint" style="margin:0 0 0 auto">Ctrl+Shift+V — вставить без форматирования</span>' +
      '</div>' +
      '<div class="rich-editor text-modal-editor" contenteditable="true" spellcheck="false">' + initialHtml + '</div>' +
      '<div class="hint" style="margin-top:6px">Выделите слова и нажмите B / I / U / S или выберите цвет. Вставка из Word сохраняет жирный, курсив, подчёркивание и цвет; пустые абзацы убираются.</div>';

    var editor = body.querySelector('.text-modal-editor');
    var savedRange = null;

    var modalFont = body.querySelector('[data-txt-font]');
    modalFont.addEventListener('change', function () {
      store.updateElement(el.id, { fontFamily: modalFont.value });
      editor.style.fontFamily = '"' + modalFont.value + '", Arial, sans-serif';
    });
    var modalSize = body.querySelector('[data-txt-size]');
    modalSize.addEventListener('input', function () {
      var value = U.clamp(U.number(modalSize.value, el.fontSizePt), 3, 300);
      store.updateElement(el.id, { fontSizePt: value }, { coalesce: 'modal-size' });
      editor.style.fontSize = value + 'pt';
    });

    function saveRange() {
      var selection = window.getSelection();
      if (!selection || !selection.rangeCount) return;
      var range = selection.getRangeAt(0);
      if (editor.contains(range.commonAncestorContainer)) savedRange = range.cloneRange();
    }

    function restoreRange() {
      editor.focus();
      if (!savedRange) return;
      var selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(savedRange);
    }

    editor.addEventListener('keyup', saveRange);
    editor.addEventListener('mouseup', saveRange);
    editor.addEventListener('blur', saveRange);
    document.addEventListener('selectionchange', saveRange);

    body.querySelector('.rich-toolbar').addEventListener('mousedown', function (event) {
      if (U.closest(event.target, '[data-txt-cmd], .rich-color')) event.preventDefault();
    });

    body.addEventListener('click', function (event) {
      var button = U.closest(event.target, '[data-txt-cmd]');
      if (!button) return;
      restoreRange();
      document.execCommand(button.dataset.txtCmd, false, null);
      saveRange();
    });

    var colorInput = body.querySelector('[data-txt-color]');
    colorInput.addEventListener('input', function () {
      var selection = window.getSelection();
      if (!savedRange || !selection || !selection.rangeCount) return;
      restoreRange();
      document.execCommand('foreColor', false, colorInput.value);
      saveRange();
    });

    editor.addEventListener('paste', function (event) {
      event.preventDefault();
      var data = event.clipboardData || window.clipboardData;
      var plain = data.getData('text/plain').replace(/^(?:\r?\n)+/, '').replace(/(?:\r?\n)+$/, '');
      var html = data.getData('text/html');
      var plainOnly = event.shiftKey && (event.ctrlKey || event.metaKey);
      if (!plainOnly && html) {
        var rich = U.clipboardHtmlToRich(html);
        if (rich && U.htmlToText(rich).trim()) {
          try {
            document.execCommand('insertHTML', false, rich);
            saveRange();
            return;
          } catch (err) { /* fall back to plain text */ }
        }
      }
      document.execCommand('insertText', false, plain);
      saveRange();
    });

    ui.modal({
      title: 'Редактировать текст',
      width: 'ps-wide',
      body: body,
      actions: [
        { label: 'Отмена' },
        {
          label: 'Применить',
          kind: 'primary',
          onClick: function (close) {
            var clean = U.sanitizeRichHtml(editor.innerHTML);
            var text = U.htmlToText(clean);
            store.updateElement(el.id, { html: text.trim() ? clean : '', text: text });
            render();
            if (SP.designer && SP.designer.growTextToFit) SP.designer.growTextToFit(el.id);
            ui.toast('Текст обновлён', 'ok');
            close();
          }
        }
      ],
      onClose: function () {
        document.removeEventListener('selectionchange', saveRange);
      }
    });
  }

  function openTableEditor(el) {
    if (!el || el.type !== 'table') return;
    var rows = U.clamp(Math.round(U.number(el.rows, 3)), 1, 20);
    var cols = U.clamp(Math.round(U.number(el.cols, 2)), 1, 10);
    var cells = [];
    for (var r = 0; r < rows; r++) {
      var source = el.cells && el.cells[r] ? el.cells[r] : [];
      var line = [];
      for (var c = 0; c < cols; c++) line.push(String(source[c] == null ? '' : source[c]));
      cells.push(line);
    }

    var body = document.createElement('div');
    body.className = 'table-editor-wrap';
    body.innerHTML =
      '<div class="table-editor-controls">' +
      '<button type="button" class="btn btn-soft" data-table-action="add-row">+ Строка</button>' +
      '<button type="button" class="btn btn-soft" data-table-action="add-col">+ Колонка</button>' +
      '<span class="table-editor-dims" id="table-editor-dims"></span>' +
      '<span class="hint" style="margin:0">Ячейки: текст и поля, например <code>{{name}}</code></span>' +
      '</div>' +
      '<div class="table-editor-scroll" id="table-editor-grid"></div>' +
      '<div class="hint" style="margin:0">' + esc(SP.i18n.t('table.editorHint')) + '</div>';

    var gridHost = body.querySelector('#table-editor-grid');
    var dims = body.querySelector('#table-editor-dims');

    function ensureCells() {
      while (cells.length < rows) cells.push([]);
      cells.length = rows;
      for (var rr = 0; rr < rows; rr++) {
        if (!Array.isArray(cells[rr])) cells[rr] = [];
        while (cells[rr].length < cols) cells[rr].push('');
        cells[rr].length = cols;
      }
    }

    function renderGrid() {
      ensureCells();
      dims.textContent = rows + ' × ' + cols;
      gridHost.innerHTML = '';
      var table = document.createElement('table');
      table.className = 'table-editor';

      var thead = document.createElement('thead');
      var headRow = document.createElement('tr');
      var corner = document.createElement('th');
      corner.className = 'table-editor-corner';
      corner.textContent = '№';
      headRow.appendChild(corner);

      for (var cc = 0; cc < cols; cc++) {
        var th = document.createElement('th');
        var label = document.createElement('span');
        label.textContent = 'Колонка ' + (cc + 1);
        th.appendChild(label);
        if (cols > 1) {
          var removeCol = document.createElement('button');
          removeCol.type = 'button';
          removeCol.className = 'table-editor-remove';
          removeCol.dataset.tableAction = 'remove-col';
          removeCol.dataset.index = String(cc);
          removeCol.title = 'Удалить колонку';
          removeCol.textContent = '×';
          th.appendChild(removeCol);
        }
        headRow.appendChild(th);
      }
      thead.appendChild(headRow);
      table.appendChild(thead);

      var tbody = document.createElement('tbody');
      for (var rr = 0; rr < rows; rr++) {
        var tr = document.createElement('tr');
        var rowHead = document.createElement('th');
        rowHead.className = 'table-editor-row-head';
        var rowLabel = document.createElement('span');
        rowLabel.textContent = String(rr + 1);
        rowHead.appendChild(rowLabel);
        if (rows > 1) {
          var removeRow = document.createElement('button');
          removeRow.type = 'button';
          removeRow.className = 'table-editor-remove';
          removeRow.dataset.tableAction = 'remove-row';
          removeRow.dataset.index = String(rr);
          removeRow.title = 'Удалить строку';
          removeRow.textContent = '×';
          rowHead.appendChild(removeRow);
        }
        tr.appendChild(rowHead);

        for (var cc2 = 0; cc2 < cols; cc2++) {
          var td = document.createElement('td');
          var area = document.createElement('textarea');
          area.className = 'table-editor-cell';
          area.rows = 2;
          area.spellcheck = false;
          area.dataset.row = String(rr);
          area.dataset.col = String(cc2);
          area.value = cells[rr][cc2];
          area.addEventListener('input', function (event) {
            var target = event.target;
            var ar = Number(target.dataset.row);
            var ac = Number(target.dataset.col);
            if (cells[ar]) cells[ar][ac] = target.value;
          });
          td.appendChild(area);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      gridHost.appendChild(table);
    }

    body.addEventListener('click', function (event) {
      var btn = U.closest(event.target, '[data-table-action]');
      if (!btn) return;
      var action = btn.dataset.tableAction;
      var index = Number(btn.dataset.index);
      if (action === 'add-row') {
        cells.push(new Array(cols).fill(''));
        rows++;
      } else if (action === 'add-col') {
        cells.forEach(function (line) { line.push(''); });
        cols++;
      } else if (action === 'remove-row' && rows > 1) {
        cells.splice(index, 1);
        rows--;
      } else if (action === 'remove-col' && cols > 1) {
        cells.forEach(function (line) { line.splice(index, 1); });
        cols--;
      }
      renderGrid();
    });

    renderGrid();

    ui.modal({
      title: 'Редактор таблицы',
      width: 'wide',
      body: body,
      actions: [
        { label: 'Отмена' },
        {
          label: 'Применить',
          kind: 'primary',
          onClick: function (close) {
            store.updateElement(el.id, { rows: rows, cols: cols, cells: cells });
            ui.toast('Таблица обновлена', 'ok');
            close();
          }
        }
      ]
    });
  }

  function render() {
    if (!panel) return;
    var t = store.active();
    if (!t) { panel.innerHTML = ''; return; }
    var el = store.selectedElement();
    var scroll = panel.scrollTop;
    if (el) {
      panel.innerHTML = elementPanel(t, el);
    } else {
      panel.innerHTML = templatePanel(t);
    }
    panel.scrollTop = scroll;
    SP.designer.syncZoomSelect();
  }

  function init() {
    panel = document.getElementById('inspector');

    panel.addEventListener('input', function (event) {
      var input = event.target;
      if (input.matches && input.matches('[data-rich-editor]')) {
        saveRichHtml(input);
        return;
      }
      if (input.matches && input.matches('[data-rich-color]')) {
        applyRichColor(input.value);
        return;
      }
      if (input.dataset && input.dataset.serialProp) {
        if (input.type !== 'checkbox') applySerialInput(input);
        return;
      }
      if (!input.dataset || !input.dataset.scope) return;
      if (input.tagName === 'SELECT' || input.type === 'checkbox') return;
      if (input.dataset.type === 'color-text') return;
      applyInput(input);
    });

    panel.addEventListener('mousedown', function (event) {
      if (U.closest(event.target, '[data-rich-cmd]') || U.closest(event.target, '[data-rich-expand]')) {
        event.preventDefault();
        return;
      }
      if (U.closest(event.target, '.rich-color')) rememberRichSelection();
    });

    panel.addEventListener('paste', function (event) {
      var editor = U.closest(event.target, '[data-rich-editor]');
      if (!editor) return;
      event.preventDefault();
      var data = event.clipboardData || window.clipboardData;
      var plain = data.getData('text/plain').replace(/^(?:\r?\n)+/, '').replace(/(?:\r?\n)+$/, '');
      var html = data.getData('text/html');
      var plainOnly = event.shiftKey && (event.ctrlKey || event.metaKey);
      if (!plainOnly && html) {
        var rich = U.clipboardHtmlToRich(html);
        if (rich && U.htmlToText(rich).trim()) {
          try {
            document.execCommand('insertHTML', false, rich);
            saveRichHtml(editor);
            rememberRichSelection();
            if (SP.designer && SP.designer.growTextToFit) {
              var richEl = store.selectedElement();
              if (richEl) SP.designer.growTextToFit(richEl.id);
            }
            return;
          } catch (err) { /* fall back to plain text */ }
        }
      }
      try {
        document.execCommand('insertText', false, plain);
      } catch (err) { /* ignore */ }
      saveRichHtml(editor);
      rememberRichSelection();
      if (SP.designer && SP.designer.growTextToFit) {
        var plainEl = store.selectedElement();
        if (plainEl) SP.designer.growTextToFit(plainEl.id);
      }
    });

    document.addEventListener('selectionchange', rememberRichSelection);

    panel.addEventListener('change', function (event) {
      var input = event.target;
      if (input.dataset && input.dataset.serialProp) {
        applySerialInput(input);
        render();
        return;
      }
      if (!input.dataset || !input.dataset.scope) {
        var actionSel = U.closest(event.target, '[data-action="preset"]');
        if (actionSel) {
          var preset = M.LABEL_PRESETS.filter(function (p) { return p.id === actionSel.value; })[0];
          if (preset) {
            muted = true;
            store.mutate(function (t) {
              t.widthMm = preset.widthMm;
              t.heightMm = preset.heightMm;
              if (preset.sheet) Object.assign(t.sheet, preset.sheet);
            });
            muted = false;
            render();
            SP.designer.render();
          }
        }
        return;
      }
      if (input.tagName === 'SELECT' || input.type === 'checkbox' || input.type === 'color') {
        applyInput(input);
      }
      if (input.dataset.type === 'color-text') {
        var value = String(input.value || '').trim();
        if (!/^#[0-9a-fA-F]{6}$/.test(value)) {
          ui.toast('Цвет вводится как #RRGGBB', 'warn');
          return;
        }
        applyInput(input);
      }
    });

    panel.addEventListener('click', function (event) {
      var expandBtn = U.closest(event.target, '[data-rich-expand]');
      if (expandBtn) {
        event.preventDefault();
        var editor = panel.querySelector('[data-rich-editor]');
        if (editor) {
          editor.classList.toggle('is-expanded');
          expandBtn.classList.toggle('is-active', editor.classList.contains('is-expanded'));
        }
        return;
      }
      var richBtn = U.closest(event.target, '[data-rich-cmd]');
      if (richBtn) {
        event.preventDefault();
        applyRichCommand(richBtn.dataset.richCmd);
        return;
      }
      var actionEl = U.closest(event.target, '[data-action]');
      if (!actionEl) return;
      var action = actionEl.dataset.action;
      if (action === 'preset') return;
      event.preventDefault();
      handleAction(actionEl);
    });

    store.on('template', function () { if (!muted) render(); });
    store.on('selection', function () { if (!muted) render(); });
    render();
  }

  SP.inspector = {
    init: init,
    render: render,
    focusPrimary: function () { focusFirst('.js-primary'); }
  };
})(window);
