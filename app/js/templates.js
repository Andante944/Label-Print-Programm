/* StickerPrint — панель шаблонов */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;
  var ui = SP.ui;

  var listEl = null;
  var countEl = null;

  function init() {
    listEl = document.getElementById('template-list');
    countEl = document.getElementById('template-count');

    document.getElementById('btn-new-template').addEventListener('click', openNewTemplate);
    document.getElementById('btn-import-template').addEventListener('click', importTemplate);
    document.getElementById('btn-open-data').addEventListener('click', function () {
      if (window.desktop && window.desktop.openDataFolder) window.desktop.openDataFolder();
      else ui.toast('Папка данных доступна в приложении StickerPrint', 'warn');
    });

    listEl.addEventListener('click', onListClick);
    listEl.addEventListener('dblclick', function (event) {
      var item = U.closest(event.target, '[data-id]');
      if (item) openRename(item.dataset.id);
    });

    store.on('templates', render);
    render();
  }

  function render() {
    if (!listEl) return;
    var templates = store.templates();
    var active = store.active();
    if (countEl) countEl.textContent = templates.length ? String(templates.length) : '';
    listEl.innerHTML = '';

    templates.forEach(function (t) {
      var item = document.createElement('div');
      item.className = 'tpl-item' + (active && active.id === t.id ? ' is-active' : '');
      item.dataset.id = t.id;
      item.title = t.name + ' — ' + t.widthMm + ' × ' + t.heightMm + ' мм';

      var thumb = document.createElement('div');
      thumb.className = 'tpl-thumb';

      var meta = document.createElement('div');
      meta.className = 'tpl-meta';
      var name = document.createElement('div');
      name.className = 'tpl-name';
      name.textContent = t.name;
      var size = document.createElement('div');
      size.className = 'tpl-size';
      size.textContent = t.widthMm + ' × ' + t.heightMm + ' мм · ' + (t.printMode === 'sheet' ? 'лист' : 'термо');
      meta.appendChild(name);
      meta.appendChild(size);

      var actions = document.createElement('div');
      actions.className = 'tpl-actions';
      actions.innerHTML =
        '<button type="button" data-action="duplicate" title="Дублировать">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>' +
        '</button>' +
        '<button type="button" data-action="export" title="Экспорт">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 4v11"/><path d="m8 11 4 4 4-4"/><path d="M5 20h14"/></svg>' +
        '</button>' +
        '<button type="button" data-action="delete" class="danger" title="Удалить">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 7h16"/><path d="M9 7V5h6v2"/><path d="M6 7l1 13h10l1-13"/></svg>' +
        '</button>';

      item.appendChild(thumb);
      item.appendChild(meta);
      item.appendChild(actions);
      listEl.appendChild(item);
    });

    if (!templates.length) {
      var empty = document.createElement('div');
      empty.className = 'hint';
      empty.style.padding = '10px';
      empty.textContent = 'Нет шаблонов. Создайте первый.';
      listEl.appendChild(empty);
    }
  }

  function onListClick(event) {
    var item = U.closest(event.target, '[data-id]');
    if (!item) return;
    var id = item.dataset.id;
    var actionBtn = U.closest(event.target, '[data-action]');
    if (actionBtn) {
      event.stopPropagation();
      var action = actionBtn.dataset.action;
      if (action === 'duplicate') {
        store.duplicateTemplate(id);
        store.setTab('design');
        ui.toast('Шаблон продублирован', 'ok');
      } else if (action === 'delete') {
        confirmDelete(id);
      } else if (action === 'export') {
        exportTemplate(id);
      }
      return;
    }
    store.setActive(id);
  }

  function confirmDelete(id) {
    var t = store.findTemplate(id);
    if (!t) return;
    ui.confirm({
      title: 'Удалить шаблон?',
      message: 'Шаблон «' + t.name + '» будет удалён. Это действие нельзя отменить.',
      okText: 'Удалить',
      danger: true
    }).then(function (ok) {
      if (!ok) return;
      store.deleteTemplate(id);
      ui.toast('Шаблон удалён');
    });
  }

  function openRename(id) {
    var t = store.findTemplate(id);
    if (!t) return;
    var body = document.createElement('div');
    body.innerHTML = '<div class="form-grid"><label>Название</label><input class="input" id="rename-input" maxlength="80"></div>';
    var input = body.querySelector('#rename-input');
    input.value = t.name;
    ui.modal({
      title: 'Переименовать шаблон',
      body: body,
      width: 'narrow',
      actions: [
        { label: 'Отмена' },
        {
          label: 'Сохранить',
          kind: 'primary',
          onClick: function () {
            store.renameTemplate(id, input.value);
          }
        }
      ]
    });
    setTimeout(function () { input.select(); }, 40);
  }

  function openNewTemplate() {
    var selectedPreset = M.LABEL_PRESETS[0].id;
    var body = document.createElement('div');

    var presetHtml = M.LABEL_PRESETS.map(function (p) {
      return '<button type="button" class="preset-card' + (p.id === selectedPreset ? ' is-active' : '') + '" data-preset="' + p.id + '">' +
        '<strong>' + U.escapeHtml(p.name) + '</strong><span>' + p.widthMm + ' × ' + p.heightMm + ' мм</span></button>';
    }).join('');

    body.innerHTML =
      '<div class="form-grid" style="grid-template-columns:1fr;gap:12px">' +
      '<div><label class="mini-label" style="font-size:11px">Название</label>' +
      '<input class="input" id="new-template-name" value="' + U.escapeHtml(M.LABEL_PRESETS[0].name) + '" maxlength="80"></div>' +
      '<div><label class="mini-label" style="font-size:11px">Размер</label>' +
      '<div class="preset-grid">' + presetHtml + '</div></div>' +
      '<div class="insp-2col">' +
      '<div><label class="mini-label" style="font-size:11px">Ширина, мм</label><input class="input" id="new-template-w" type="number" min="10" max="420" step="0.5" value="58"></div>' +
      '<div><label class="mini-label" style="font-size:11px">Высота, мм</label><input class="input" id="new-template-h" type="number" min="10" max="420" step="0.5" value="40"></div>' +
      '</div>' +
      '<p class="hint" style="margin:0">Стартовая раскладка создастся автоматически: название, цена, штрихкод. Всё можно изменить.</p>' +
      '</div>';

    var nameInput = body.querySelector('#new-template-name');
    var wInput = body.querySelector('#new-template-w');
    var hInput = body.querySelector('#new-template-h');
    var nameTouched = false;
    nameInput.addEventListener('input', function () { nameTouched = true; });

    body.addEventListener('click', function (event) {
      var card = U.closest(event.target, '[data-preset]');
      if (!card) return;
      body.querySelectorAll('.preset-card').forEach(function (c) { c.classList.remove('is-active'); });
      card.classList.add('is-active');
      selectedPreset = card.dataset.preset;
      var preset = M.LABEL_PRESETS.filter(function (p) { return p.id === selectedPreset; })[0];
      if (!preset) return;
      wInput.value = preset.widthMm;
      hInput.value = preset.heightMm;
      if (!nameTouched) nameInput.value = preset.name;
    });

    ui.modal({
      title: 'Новый шаблон',
      body: body,
      width: 'wide',
      actions: [
        { label: 'Отмена' },
        {
          label: 'Создать',
          kind: 'primary',
          onClick: function (close, bodyEl) {
            var width = U.clamp(U.number(bodyEl.querySelector('#new-template-w').value, 58), 10, 420);
            var height = U.clamp(U.number(bodyEl.querySelector('#new-template-h').value, 40), 10, 420);
            var name = bodyEl.querySelector('#new-template-name').value.trim();
            var t = store.createNewTemplate({
              name: name || ('Этикетка ' + width + '×' + height),
              widthMm: width,
              heightMm: height,
              presetId: selectedPreset
            });
            store.setTab('design');
            ui.toast('Шаблон «' + t.name + '» создан', 'ok');
          }
        }
      ]
    });
  }

  async function importTemplate() {
    try {
      if (window.desktop && window.desktop.importTemplate) {
        var result = await window.desktop.importTemplate();
        if (!result || result.canceled) return;
        if (!result.ok) throw new Error(result.error || 'Ошибка импорта');
        var created = store.importTemplate(result.data);
        store.setTab('design');
        ui.toast('Импортирован шаблон «' + (created ? created.name : '') + '»', 'ok');
        return;
      }
      var input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json,application/json';
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var created = store.importTemplate(JSON.parse(reader.result));
            ui.toast('Импортирован шаблон «' + created.name + '»', 'ok');
          } catch (err) {
            ui.toast('Не удалось импортировать: ' + err.message, 'error');
          }
        };
        reader.readAsText(file, 'utf-8');
      });
      input.click();
    } catch (err) {
      ui.toast('Не удалось импортировать шаблон: ' + err.message, 'error');
    }
  }

  async function exportTemplate(id) {
    var payload = store.exportTemplate(id);
    if (!payload) return;
    if (window.desktop && window.desktop.exportTemplate) {
      var result = await window.desktop.exportTemplate(payload);
      if (result && result.ok) ui.toast('Шаблон сохранён: ' + result.path, 'ok');
      else if (result && !result.canceled) ui.toast(result.error || 'Не удалось сохранить', 'error');
      return;
    }
    U.downloadText(U.safeFileName(payload.name) + '.json', JSON.stringify(payload, null, 2), 'application/json');
    ui.toast('Шаблон скачан', 'ok');
  }

  SP.templatesUI = {
    init: init,
    render: render,
    exportTemplate: exportTemplate
  };
})(window);
