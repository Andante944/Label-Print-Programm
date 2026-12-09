/* StickerPrint — добавление изображений и PDF перетаскиванием */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var store = SP.store;
  var ui = SP.ui;

  var MIME = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    bmp: 'image/bmp',
    svg: 'image/svg+xml'
  };

  function init() {
    if (global.pdfjsLib && global.pdfjsLib.GlobalWorkerOptions) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    }
    if (window.desktop && window.desktop.onAddFile) {
      window.desktop.onAddFile(function (filePath) {
        addFromPath(filePath).catch(function (err) {
          ui.toast('Не удалось добавить файл: ' + (err && err.message ? err.message : err), 'error');
        });
      });
    }
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('не удалось прочитать изображение')); };
      img.src = src;
    });
  }

  function addImage(dataUrl, name, note) {
    var t = store.active();
    if (!t) {
      ui.toast('Сначала выберите шаблон', 'warn');
      return null;
    }
    return loadImage(dataUrl).then(function (img) {
      var naturalW = img.naturalWidth || 600;
      var naturalH = img.naturalHeight || 600;
      var maxW = Math.max(5, t.widthMm * 0.6);
      var maxH = Math.max(5, t.heightMm * 0.6);
      var ratio = Math.min(maxW / naturalW, maxH / naturalH);
      var w = Math.max(1, naturalW * ratio);
      var h = Math.max(1, naturalH * ratio);
      var el = store.addElement('image', {
        x: U.round((t.widthMm - w) / 2, 2),
        y: U.round((t.heightMm - h) / 2, 2),
        w: U.round(w, 2),
        h: U.round(h, 2),
        src: dataUrl,
        fit: 'contain'
      });
      if (SP.inspector) SP.inspector.render();
      if (SP.designer) SP.designer.render();
      ui.toast((note || 'Изображение добавлено') + (name ? ' — ' + name : ''), 'ok');
      return el;
    });
  }

  function pdfFirstPage(base64) {
    if (!global.pdfjsLib) return Promise.reject(new Error('библиотека PDF не загружена'));
    var bytes = Uint8Array.from(atob(base64), function (ch) { return ch.charCodeAt(0); });
    return global.pdfjsLib.getDocument({ data: bytes }).promise.then(function (pdf) {
      return pdf.getPage(1).then(function (page) {
        var base = page.getViewport({ scale: 1 });
        var maxSide = Math.max(base.width, base.height);
        var scale = Math.min(2.2, 2200 / Math.max(1, maxSide));
        var viewport = page.getViewport({ scale: scale });
        var canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        var ctx = canvas.getContext('2d');
        return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
          return canvas.toDataURL('image/png');
        });
      });
    });
  }

  function addFromPath(filePath) {
    if (!window.desktop || !window.desktop.readBinaryFile) {
      return Promise.reject(new Error('чтение файлов доступно только в приложении'));
    }
    return window.desktop.readBinaryFile(filePath).then(function (file) {
      if (!file || !file.ok) throw new Error((file && file.error) || 'файл не прочитан');
      var ext = String(file.ext || '').toLowerCase();
      if (ext === 'pdf') {
        return pdfFirstPage(file.data).then(function (dataUrl) {
          return addImage(dataUrl, file.name, 'PDF: первая страница добавлена');
        });
      }
      var mime = MIME[ext];
      if (!mime) throw new Error('формат не поддерживается');
      return addImage('data:' + mime + ';base64,' + file.data, file.name);
    });
  }

  SP.fileImport = {
    init: init,
    addFromPath: addFromPath,
    addImage: addImage
  };
})(window);
