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
    document.getElementById('btn-import-template').addEventListener('click', openTemplateDialog);
    document.getElementById('btn-save-template').addEventListener('click', function () {
      if (store.active()) exportTemplate(store.active().id);
    });
    document.getElementById('btn-open-data').addEventListener('click', function () {
      if (window.desktop && window.desktop.openDataFolder) window.desktop.openDataFolder();
      else ui.toast('Папка данных доступна в приложении StickerPrint', 'warn');
    });

    if (window.desktop && window.desktop.onOpenFile) {
      window.desktop.onOpenFile(function (filePath) { openPath(filePath); });
    }
    if (window.desktop && window.desktop.onOpenError) {
      window.desktop.onOpenError(function (message) {
        ui.toast(message || 'Не удалось открыть файл', 'error');
      });
    }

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
      item.title = t.name + ' — ' + t.widthMm + ' × ' + t.heightMm + ' ' + SP.i18n.t('unit.mm');

      var thumb = document.createElement('div');
      thumb.className = 'tpl-thumb';

      var meta = document.createElement('div');
      meta.className = 'tpl-meta';
      var name = document.createElement('div');
      name.className = 'tpl-name';
      name.textContent = t.name;
      var size = document.createElement('div');
      size.className = 'tpl-size';
      size.textContent = SP.i18n.t('tpl.sizeMeta', {
        w: t.widthMm,
        h: t.heightMm,
        mode: t.printMode === 'sheet' ? SP.i18n.t('tpl.modeSheet') : SP.i18n.t('tpl.modeThermal')
      });
      meta.appendChild(name);
      meta.appendChild(size);

      var actions = document.createElement('div');
      actions.className = 'tpl-actions';
      actions.innerHTML =
        '<button type="button" data-action="duplicate" title="Дублировать">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5h10"/></svg>' +
        '</button>' +
        '<button type="button" data-action="export" title="Сохранить как…">' +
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
    var selectedMode = 'thermal';
    var selectedPreset = '58x40';
    var body = document.createElement('div');

    function modePresets() {
      return M.LABEL_PRESETS.filter(function (p) { return (p.mode || 'thermal') === selectedMode; });
    }

    function presetCards() {
      return modePresets().map(function (p) {
        return '<button type="button" class="preset-card' + (p.id === selectedPreset ? ' is-active' : '') + '" data-preset="' + p.id + '">' +
          '<strong>' + U.escapeHtml(p.name) + '</strong><span>' + p.widthMm + ' × ' + p.heightMm + ' мм</span></button>';
      }).join('');
    }

    body.innerHTML =
      '<div class="form-grid" style="grid-template-columns:1fr;gap:12px">' +
      '<div><label class="mini-label" style="font-size:11px">Что печатаем?</label>' +
      '<div class="preset-grid" style="grid-template-columns:1fr 1fr">' +
      '<button type="button" class="preset-card is-active" data-new-mode="thermal"><strong>Этикетка в рулоне</strong><span>термопринтер, по одной</span></button>' +
      '<button type="button" class="preset-card" data-new-mode="sheet"><strong>Лист A4</strong><span>наклейки на листе</span></button>' +
      '</div></div>' +
      '<div><label class="mini-label" style="font-size:11px">Название</label>' +
      '<input class="input" id="new-template-name" value="' + U.escapeHtml(M.LABEL_PRESETS[0].name) + '" maxlength="80"></div>' +
      '<div><label class="mini-label" style="font-size:11px">Размер</label>' +
      '<div class="preset-grid" id="new-preset-grid">' + presetCards() + '</div></div>' +
      '<div class="insp-2col">' +
      '<div><label class="mini-label" style="font-size:11px">Ширина, мм</label><input class="input" id="new-template-w" type="number" min="10" max="420" step="0.5" value="58"></div>' +
      '<div><label class="mini-label" style="font-size:11px">Высота, мм</label><input class="input" id="new-template-h" type="number" min="10" max="420" step="0.5" value="40"></div>' +
      '</div>' +
      '<p class="hint" style="margin:0">Стартовая раскладка создастся автоматически: название, цена, штрихкод. Всё можно изменить.</p>' +
      '</div>';

    var nameInput = body.querySelector('#new-template-name');
    var wInput = body.querySelector('#new-template-w');
    var hInput = body.querySelector('#new-template-h');
    var presetGrid = body.querySelector('#new-preset-grid');
    var nameTouched = false;
    nameInput.addEventListener('input', function () { nameTouched = true; });

    function usePreset(preset) {
      if (!preset) return;
      selectedPreset = preset.id;
      wInput.value = preset.widthMm;
      hInput.value = preset.heightMm;
      if (!nameTouched) nameInput.value = preset.name;
    }

    body.addEventListener('click', function (event) {
      var modeCard = U.closest(event.target, '[data-new-mode]');
      if (modeCard) {
        selectedMode = modeCard.dataset.newMode;
        body.querySelectorAll('[data-new-mode]').forEach(function (card) {
          card.classList.toggle('is-active', card === modeCard);
        });
        selectedPreset = '';
        presetGrid.innerHTML = presetCards();
        usePreset(modePresets()[0]);
        return;
      }
      var card = U.closest(event.target, '[data-preset]');
      if (!card) return;
      presetGrid.querySelectorAll('.preset-card').forEach(function (c) { c.classList.remove('is-active'); });
      card.classList.add('is-active');
      var preset = M.LABEL_PRESETS.filter(function (p) { return p.id === card.dataset.preset; })[0];
      usePreset(preset);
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
              presetId: selectedPreset,
              printMode: selectedMode
            });
            store.setTab('design');
            ui.toast('Шаблон «' + t.name + '» создан', 'ok');
          }
        }
      ]
    });
  }

  async function openTemplateDialog() {
    try {
      if (window.desktop && window.desktop.openTemplateDialog) {
        var result = await window.desktop.openTemplateDialog();
        if (!result || result.canceled) return;
        handleOpenResult(result);
        return;
      }

      var input = document.createElement('input');
      input.type = 'file';
      input.accept = '.sticker,.json,application/json';
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        U.readTextFile(file, function (text) {
          try {
            handleOpenResult({
              ok: true,
              kind: 'template',
              fileName: file.name,
              data: JSON.parse(text)
            });
          } catch (err) {
            ui.toast('Не удалось открыть файл: ' + err.message, 'error');
          }
        });
      });
      input.click();
    } catch (err) {
      ui.toast('Не удалось открыть шаблон: ' + err.message, 'error');
    }
  }

  async function openPath(filePath, attempt) {
    if (!filePath) return;
    if (!store.templates().length && (attempt || 0) < 20) {
      setTimeout(function () { openPath(filePath, (attempt || 0) + 1); }, 250);
      return;
    }
    try {
      if (window.desktop && window.desktop.openTemplatePath) {
        var result = await window.desktop.openTemplatePath(filePath);
        handleOpenResult(result);
      } else {
        ui.toast('Открытие файлов доступно в приложении StickerPrint', 'warn');
      }
    } catch (err) {
      ui.toast('Не удалось открыть файл: ' + err.message, 'error');
    }
  }

  function handleOpenResult(result) {
    if (!result) return;
    if (result.canceled) return;
    if (!result.ok) {
      ui.toast(result.error || 'Не удалось открыть файл', 'error');
      return;
    }
    if (result.kind === 'btw') {
      showBtwModal(result);
      return;
    }
    try {
      var created = store.importTemplate(result.data);
      store.setTab('design');
      ui.toast('Открыт шаблон «' + (created ? created.name : '') + '»', 'ok');
    } catch (err) {
      ui.toast('Не удалось открыть шаблон: ' + err.message, 'error');
    }
  }

  function copyBtwTexts(result) {
    var texts = result.texts || [];
    if (!texts.length) {
      ui.toast('В этом .btw текстовые строки не найдены', 'warn');
      return;
    }
    var text = texts.join('\r\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        ui.toast('Скопировано строк: ' + texts.length, 'ok');
      }).catch(function () {
        fallbackCopy(text, texts.length);
      });
    } else {
      fallbackCopy(text, texts.length);
    }
  }

  function fallbackCopy(text, count) {
    var area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try {
      document.execCommand('copy');
      ui.toast('Скопировано строк: ' + count, 'ok');
    } catch (err) {
      ui.toast('Не удалось скопировать. Выделите текст в списке вручную.', 'warn');
    }
    area.remove();
  }

  async function saveBtwTexts(result) {
    var texts = result.texts || [];
    if (!texts.length) {
      ui.toast('В этом .btw текстовые строки не найдены', 'warn');
      return;
    }
    var baseName = String(result.fileName || 'barTender').replace(/\.btw$/i, '');
    var text = texts.join('\r\n');
    if (window.desktop && window.desktop.saveTextFile) {
      var saved = await window.desktop.saveTextFile(text, baseName + '-text.txt');
      if (saved && saved.ok) ui.toast('Текст сохранён: ' + saved.path, 'ok', { timeout: 6000 });
      else if (saved && !saved.canceled) ui.toast(saved.error || 'Не удалось сохранить текст', 'error');
      return;
    }
    U.downloadText(baseName + '-text.txt', text, 'text/plain;charset=utf-8');
    ui.toast('Текст сохранён', 'ok');
  }

  function showBtwModal(result) {
    var preview = result.preview;
    var baseName = String(result.fileName || 'BarTender').replace(/\.btw$/i, '');
    var width = 58;
    var height = 40;
    if (preview && preview.width && preview.height) {
      height = U.clamp(U.round(58 * preview.height / preview.width, 1), 10, 420);
    }
    var texts = result.texts || [];

    var previewHtml = preview
      ? '<div class="btw-preview"><img src="' + preview.dataUrl + '" alt="Превью этикетки из BarTender"></div>'
      : '<div class="btw-empty">Превью внутри файла не найдено — можно создать пустой шаблон нужного размера и повторить дизайн вручную.</div>';

    var textsHtml = texts.length
      ? '<details class="btw-texts" open><summary>' + SP.i18n.t('btw.textsFromFile', { n: texts.length }) + '</summary>' +
        '<div class="btw-text-list">' + texts.slice(0, 100).map(function (text) {
          return '<div>' + U.escapeHtml(text) + '</div>';
        }).join('') + '</div>' +
        '<div class="hint" style="margin-top:4px">Выделите нужное и скопируйте, или используйте «Скопировать текст» / «Сохранить TXT».</div>' +
        '</details>'
      : '<div class="hint" style="margin-top:8px">Текстовые строки в этом .btw не найдены — остаётся превью-подложка.</div>';

    var bodyHtml = '<div class="modal-message">' +
      '<p><b data-i18n-skip>' + U.escapeHtml(result.fileName || '') + '</b> — файл BarTender. Формат закрытый: объекты (текст, штрихкоды, привязки к данным) нельзя импортировать как элементы.</p>' +
      (preview
        ? '<p>Мы извлекли картинку-превью. Создайте шаблон с подложкой, обведите элементы заново и сохраните в <b>.sticker</b> — дальше редактирование и печать идут без BarTender.</p>'
        : '<p>Создайте шаблон нужного размера и повторите дизайн вручную. Сохранять будем в <b>.sticker</b>.</p>') +
      previewHtml +
      '<div class="insp-2col" style="margin-top:12px">' +
      '<div><label class="mini-label">Ширина, мм</label><input id="btw-width" class="input" type="number" min="10" max="420" step="0.5" value="' + width + '"></div>' +
      '<div><label class="mini-label">Высота, мм</label><input id="btw-height" class="input" type="number" min="10" max="420" step="0.5" value="' + height + '"></div>' +
      '</div>' +
      textsHtml +
      '<div class="hint">Подложка кладётся на фон с прозрачностью 40%. Её можно скрыть или удалить в разделе «Слои».</div>' +
      '</div>';

    var bodyNode = document.createElement('div');
    bodyNode.innerHTML = bodyHtml;

    ui.modal({
      title: 'Открыть файл BarTender',
      width: 'wide',
      body: bodyNode,
      actions: [
        {
          label: 'Открыть папку',
          onClick: function () {
            if (window.desktop && window.desktop.showItemInFolder && result.filePath) {
              window.desktop.showItemInFolder(result.filePath);
            }
            return false;
          }
        },
        {
          label: 'Скопировать текст',
          onClick: function () {
            copyBtwTexts(result);
            return false;
          }
        },
        {
          label: 'Сохранить TXT',
          onClick: function () {
            saveBtwTexts(result);
            return false;
          }
        },
        { label: 'Только посмотреть' },
        {
          label: 'Создать шаблон с подложкой',
          kind: 'primary',
          onClick: function (close, bodyEl) {
            var w = U.clamp(U.number(bodyEl.querySelector('#btw-width').value, 58), 10, 420);
            var h = U.clamp(U.number(bodyEl.querySelector('#btw-height').value, 40), 10, 420);
            var template = M.createTemplate({
              name: baseName + ' — из BarTender',
              widthMm: w,
              heightMm: h,
              starter: false
            });
            if (preview) {
              var image = M.factory('image', {
                x: 0, y: 0, w: w, h: h,
                src: preview.dataUrl,
                fit: 'fill',
                opacity: 0.4
              });
              template.elements.unshift(image);
            }
            store.addTemplate(template);
            store.setTab('design');
            ui.toast(preview
              ? 'Создан шаблон с подложкой. Обведите элементы заново и сохраните как .sticker.'
              : 'Создан пустой шаблон. Разместите элементы и сохраните как .sticker.', 'ok', { timeout: 6500 });
            close();
          }
        }
      ]
    });

    if (preview && preview.width && preview.height) {
      var ratio = preview.height / preview.width;
      var widthInput = bodyNode.querySelector('#btw-width');
      var heightInput = bodyNode.querySelector('#btw-height');
      widthInput.addEventListener('input', function () {
        var w = U.number(widthInput.value, 0);
        if (w >= 10) heightInput.value = U.clamp(U.round(w * ratio, 1), 10, 420);
      });
      heightInput.addEventListener('input', function () {
        var h = U.number(heightInput.value, 0);
        if (h >= 10) widthInput.value = U.clamp(U.round(h / ratio, 1), 10, 420);
      });
    }
  }

  async function exportTemplate(id) {
    var template = store.exportTemplate(id);
    if (!template) return;
    var payload = {
      format: 'stickerprint',
      formatVersion: 1,
      app: 'StickerPrint',
      savedAt: new Date().toISOString(),
      template: template
    };

    if (window.desktop && window.desktop.saveTemplateFile) {
      var result = await window.desktop.saveTemplateFile(payload, template.name);
      if (result && result.ok) ui.toast('Шаблон сохранён: ' + result.path, 'ok', { timeout: 6500 });
      else if (result && !result.canceled) ui.toast(result.error || 'Не удалось сохранить', 'error');
      return;
    }

    U.downloadText(U.safeFileName(template.name) + '.sticker', JSON.stringify(payload, null, 2), 'application/json');
    ui.toast('Шаблон сохранён в .sticker', 'ok');
  }

  SP.templatesUI = {
    init: init,
    render: render,
    exportTemplate: exportTemplate,
    openTemplateDialog: openTemplateDialog,
    openPath: openPath,
    handleOpenResult: handleOpenResult
  };
})(window);
