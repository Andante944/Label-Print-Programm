/* StickerPrint — встроенные обновления */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var ui = SP.ui;

  var modalOpen = false;
  var progressEl = null;
  var statusEl = null;
  var checked = null;

  function init() {
    var badge = document.getElementById('version-badge');
    if (badge) {
      badge.title = 'Проверить обновления';
      badge.addEventListener('click', function () { open(); });
    }
    if (window.desktop && window.desktop.onUpdateProgress) {
      window.desktop.onUpdateProgress(onProgress);
    }
    if (window.desktop && window.desktop.onUpdateAvailable) {
      window.desktop.onUpdateAvailable(function (info) {
        if (modalOpen) return;
        var pill = document.getElementById('update-pill');
        if (pill) {
          pill.hidden = false;
          pill.textContent = SP.i18n.t('updates.update') + ' ' + info.latest;
          pill.onclick = function () { updateNow(info); };
        }
        ui.toast('Доступно обновление ' + info.latest, 'warn', {
          timeout: 20000,
          actions: [{ label: SP.i18n.t('updates.update'), onClick: function () { updateNow(info); } }]
        });
      });
    }
  }

  async function updateNow(prefill) {
    if (!window.desktop || !window.desktop.checkUpdates) {
      ui.toast('Обновления доступны в приложении StickerPrint', 'warn');
      return;
    }
    if (modalOpen) return;
    var state;
    try {
      state = await window.desktop.getUpdateSettings();
    } catch (err) {
      ui.toast('Не удалось получить настройки обновлений: ' + err.message, 'error');
      return;
    }
    var settings = state.settings || {};
    if (!settings.source) {
      open();
      return;
    }
    var result;
    try {
      result = await window.desktop.checkUpdates(settings.source);
    } catch (err) {
      ui.toast('Ошибка проверки обновлений: ' + err.message, 'error');
      open();
      return;
    }
    if (!result || !result.ok) {
      ui.toast('Не удалось проверить обновления: ' + (result && result.error ? result.error : 'неизвестная ошибка'), 'error');
      open();
      return;
    }
    if (!result.hasUpdate) {
      ui.toast(SP.i18n.t('updates.latest', { version: result.current }), 'ok');
      return;
    }
    open(Object.assign({}, result, { autoInstall: true }));
  }

  function onProgress(payload) {
    if (!progressEl) return;
    if (payload && typeof payload.percent === 'number') {
      progressEl.hidden = false;
      progressEl.value = Math.max(0, Math.min(100, payload.percent));
      if (payload.phase === 'download') {
        setStatus(SP.i18n.t('updates.downloadPercent', { percent: payload.percent }), '');
      }
    }
  }

  function setStatus(text, kind) {
    if (!statusEl) return;
    statusEl.textContent = text || '';
    statusEl.className = 'update-status' + (kind ? ' ' + kind : '');
  }

  function formatSize(bytes) {
    if (!bytes) return '';
    var mb = bytes / (1024 * 1024);
    return (mb >= 10 ? Math.round(mb) : mb.toFixed(1)) + ' ' + SP.i18n.t('unit.mb');
  }

  async function open(prefill) {
    if (!window.desktop || !window.desktop.getUpdateSettings) {
      ui.toast('Обновления доступны в приложении StickerPrint', 'warn');
      return;
    }
    if (modalOpen) return;

    var state;
    var info;
    try {
      state = await window.desktop.getUpdateSettings();
      info = await window.desktop.appInfo();
    } catch (err) {
      ui.toast('Не удалось получить настройки обновлений: ' + err.message, 'error');
      return;
    }
    var settings = state.settings || {};
    var currentVersion = info.version || state.currentVersion || '';
    checked = null;

    var body = document.createElement('div');
    body.innerHTML =
      '<div class="update-top">' +
      '<div class="side-meta"><span>Текущая версия</span><strong>' + U.escapeHtml(currentVersion) + '</strong></div>' +
      '<div class="side-meta"><span>' + U.escapeHtml(SP.i18n.t('updates.lastCheck')) + '</span><strong>' + U.escapeHtml(settings.lastCheckAt ? new Date(settings.lastCheckAt).toLocaleString(SP.i18n.getLang() === 'ru' ? 'ru-RU' : 'en-GB') : '—') + '</strong></div>' +
      '</div>' +
      '<div class="update-field">' +
      '<label class="mini-label" for="update-source">Источник обновлений</label>' +
      '<input class="input" id="update-source" spellcheck="false" placeholder="' + U.escapeHtml(SP.i18n.t('updates.sourcePlaceholder')) + '" value="' + U.escapeHtml(settings.source || '') + '">' +
      '<div class="hint" style="margin-top:5px">Папка с <b>updates.json</b> и установщиком, либо прямой URL к updates.json. Для сетевой папки нужен доступ на чтение.</div>' +
      '</div>' +
      '<label class="check" style="margin-top:10px"><input type="checkbox" id="update-auto"' + (settings.autoCheck !== false ? ' checked' : '') + '><span>Проверять при запуске</span></label>' +
      '<div id="update-status" class="update-status"></div>' +
      '<progress id="update-progress" class="update-progress" max="100" value="0" hidden></progress>' +
      '<div class="hint" style="margin-top:9px">Установщик скачивается с проверкой SHA-256, затем приложение тихо обновляется и перезапускается. Перед установкой закройте другие копии StickerPrint.</div>';

    var modal = ui.modal({
      title: 'Обновления',
      width: 'wide',
      body: body,
      backdropClose: false,
      onClose: function () {
        modalOpen = false;
        progressEl = null;
        statusEl = null;
      },
      actions: [
        {
          label: 'Из файла…',
          onClick: function () { installFromFile(); return false; }
        },
        {
          label: 'Проверить',
          onClick: function () { doCheck(); return false; }
        },
        {
          label: SP.i18n.t('updates.update'),
          kind: 'primary',
          onClick: function () { ensureInstall(); return false; }
        },
        { label: 'Закрыть' }
      ]
    });

    modalOpen = true;
    progressEl = body.querySelector('#update-progress');
    statusEl = body.querySelector('#update-status');
    var sourceInput = body.querySelector('#update-source');
    var autoInput = body.querySelector('#update-auto');
    var installButton = null;
    Array.prototype.forEach.call(modal.card.querySelectorAll('.modal-foot .btn'), function (btn, index) {
      if (index === 2) installButton = btn;
    });
    if (installButton) installButton.disabled = true;

    if (prefill && prefill.hasUpdate) {
      checked = prefill;
      if (prefill.source) sourceInput.value = prefill.source;
      if (installButton) installButton.disabled = false;
      var notes = prefill.notes ? '\n' + prefill.notes : '';
      setStatus(SP.i18n.t('updates.available', { latest: prefill.latest, current: prefill.current }) + notes +
        (prefill.size ? '\n' + SP.i18n.t('updates.size', { size: formatSize(prefill.size) }) : ''), 'warn');
      if (prefill.autoInstall) setTimeout(function () { doInstall(); }, 200);
    } else if (!settings.source) {
      setStatus('Укажите источник обновлений: сетевую папку или URL к updates.json.', 'warn');
    } else {
      setStatus(SP.i18n.t('updates.pressUpdate'), '');
    }

    sourceInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        doCheck();
      }
    });
    sourceInput.addEventListener('input', function () {
      checked = null;
      if (installButton) installButton.disabled = true;
      setStatus('Источник изменён — нажмите «Проверить».', '');
    });

    async function persistSettings() {
      await window.desktop.setUpdateSettings({
        source: sourceInput.value.trim(),
        autoCheck: autoInput.checked
      });
    }

    async function doCheck() {
      var source = sourceInput.value.trim();
      if (!source) {
        setStatus('Укажите папку или URL с updates.json.', 'err');
        sourceInput.focus();
        return;
      }
      await persistSettings();
      setStatus('Проверка обновлений…', '');
      if (progressEl) progressEl.hidden = true;
      var result;
      try {
        result = await window.desktop.checkUpdates(source);
      } catch (err) {
        setStatus('Ошибка проверки: ' + err.message, 'err');
        return;
      }
      if (!result || !result.ok) {
        setStatus('Не удалось проверить обновления: ' + (result && result.error ? result.error : 'неизвестная ошибка'), 'err');
        return;
      }
      checked = result;
      if (installButton) installButton.disabled = !result.hasUpdate;
      if (!result.hasUpdate) {
        setStatus(SP.i18n.t('updates.latest', { version: result.current }), 'ok');
        return;
      }
      setStatus(SP.i18n.t('updates.available', { latest: result.latest, current: result.current }) +
        (result.notes ? '\n' + result.notes : '') +
        (result.size ? '\n' + SP.i18n.t('updates.size', { size: formatSize(result.size) }) : '') +
        '\n' + SP.i18n.t('updates.clickInstall'), 'warn');
    }

    async function ensureInstall() {
      if (!checked || !checked.hasUpdate) {
        await doCheck();
        if (!checked || !checked.hasUpdate) return;
      }
      doInstall();
    }

    async function doInstall() {
      if (!checked || !checked.hasUpdate) {
        setStatus('Сначала нажмите «Проверить» — после этого станет доступна установка.', 'warn');
        return;
      }
      await persistSettings();
      setStatus('Скачивание обновления…', '');
      if (progressEl) {
        progressEl.hidden = false;
        progressEl.value = 0;
      }
      var download;
      try {
        download = await window.desktop.downloadUpdate();
      } catch (err) {
        setStatus('Ошибка скачивания: ' + err.message, 'err');
        return;
      }
      if (!download || !download.ok) {
        setStatus('Не удалось скачать обновление: ' + (download && download.error ? download.error : 'неизвестная ошибка'), 'err');
        if (progressEl) progressEl.hidden = true;
        return;
      }
      setStatus('Запускаю установку. Приложение закроется и откроется уже обновлённым…', 'ok');
      var install;
      try {
        install = await window.desktop.installUpdate();
      } catch (err) {
        setStatus('Ошибка установки: ' + err.message, 'err');
        return;
      }
      if (!install || !install.ok) {
        setStatus('Не удалось установить обновление: ' + (install && install.error ? install.error : 'неизвестная ошибка'), 'err');
        return;
      }
      setStatus('Установка идёт. Это окно закроется автоматически…', 'ok');
    }

    async function installFromFile() {
      var picked;
      try {
        picked = await window.desktop.pickInstaller();
      } catch (err) {
        setStatus('Не удалось выбрать файл: ' + err.message, 'err');
        return;
      }
      if (!picked || !picked.ok || picked.canceled) return;
      var confirmed = await ui.confirm({
        title: 'Установить обновление из файла?',
        message: SP.i18n.t('updates.confirmFile', { name: picked.fileName }),
        okText: SP.i18n.t('updates.install')
      });
      if (!confirmed) return;
      setStatus('Запускаю установщик…', 'ok');
      var result;
      try {
        result = await window.desktop.installUpdateFile(picked.path);
      } catch (err) {
        setStatus('Ошибка установки: ' + err.message, 'err');
        return;
      }
      if (!result || !result.ok) {
        setStatus('Не удалось запустить установщик: ' + (result && result.error ? result.error : 'неизвестная ошибка'), 'err');
        return;
      }
      setStatus('Установка идёт. Это окно закроется автоматически…', 'ok');
    }
  }

  SP.updates = {
    init: init,
    open: open,
    updateNow: updateNow
  };
})(window);
