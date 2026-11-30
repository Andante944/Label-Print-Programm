/* StickerPrint — рендер печатных страниц в отдельном окне */
(function (global) {
  'use strict';

  var SP = global.SP;
  var U = SP.util;

  function renderJob(job) {
    var root = document.getElementById('print-root');
    root.innerHTML = '';

    var template = job.template;
    var mode = job.mode === 'sheet' ? 'sheet' : 'thermal';
    var pages = SP.layout.buildPages(template, job.values, {
      mode: mode,
      sheet: job.sheet || template.sheet,
      offsets: job.offsets || template.offsets
    });

    if (!pages.length) throw new Error('Нет страниц для печати');

    var first = pages[0];
    var style = document.createElement('style');
    style.textContent = '@page { size: ' + first.widthMm + 'mm ' + first.heightMm + 'mm; margin: 0; }';
    document.head.appendChild(style);

    var imagePromises = [];

    pages.forEach(function (page, pageIndex) {
      var pageEl = document.createElement('div');
      pageEl.className = 'print-page';
      pageEl.style.width = page.widthMm + 'mm';
      pageEl.style.height = page.heightMm + 'mm';
      pageEl.dataset.page = String(pageIndex + 1);

      page.items.forEach(function (item) {
        var label = SP.render.labelNode(template, item.values, { mode: 'print' });
        label.style.position = 'absolute';
        label.style.left = item.x + 'mm';
        label.style.top = item.y + 'mm';
        pageEl.appendChild(label);

        label.querySelectorAll('img').forEach(function (img) {
          if (img.complete) return;
          imagePromises.push(new Promise(function (resolve) {
            img.addEventListener('load', resolve, { once: true });
            img.addEventListener('error', resolve, { once: true });
          }));
        });
      });

      root.appendChild(pageEl);
    });

    return Promise.all(imagePromises).then(function () {
      return document.fonts && document.fonts.ready ? document.fonts.ready : null;
    }).then(function () {
      return pages.length;
    });
  }

  function fail(error) {
    var root = document.getElementById('print-root');
    root.innerHTML = '<div class="print-error">Ошибка подготовки печати: ' +
      U.escapeHtml(error && error.message ? error.message : String(error)) + '</div>';
  }

  if (global.printBridge && global.printBridge.onJob) {
    global.printBridge.onJob(function (job) {
      renderJob(job).then(function () {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            global.printBridge.ready(job.jobId);
          });
        });
      }).catch(function (error) {
        fail(error);
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            global.printBridge.ready(job.jobId);
          });
        });
      });
    });
  }

  global.__SP_PRINT_READY__ = true;
})(window);
