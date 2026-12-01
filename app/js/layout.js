/* StickerPrint — раскладка этикеток по страницам (термо и A4-лист) */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;

  var L = {};

  L.grid = function (template, sheet) {
    var s = Object.assign({}, SP.model.defaultSheet(), sheet || {});
    var w = template.widthMm;
    var h = template.heightMm;
    var usableW = Math.max(1, s.paperWidthMm - s.marginLeft - s.marginRight);
    var usableH = Math.max(1, s.paperHeightMm - s.marginTop - s.marginBottom);

    var autoCols = Math.max(1, Math.floor((usableW + s.gapX) / (w + s.gapX)));
    var autoRows = Math.max(1, Math.floor((usableH + s.gapY) / (h + s.gapY)));
    var requestedCols = Math.max(0, Math.round(U.number(s.cols, 0)));
    var requestedRows = Math.max(0, Math.round(U.number(s.rows, 0)));
    var cols = requestedCols > 0 ? Math.min(requestedCols, autoCols) : autoCols;
    var rows = requestedRows > 0 ? Math.min(requestedRows, autoRows) : autoRows;

    var perPage = cols * rows;
    var positions = [];
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        positions.push({
          col: c,
          row: r,
          x: s.marginLeft + c * (w + s.gapX),
          y: s.marginTop + r * (h + s.gapY)
        });
      }
    }
    return {
      cols: cols,
      rows: rows,
      perPage: perPage,
      autoCols: autoCols,
      autoRows: autoRows,
      requestedCols: requestedCols,
      requestedRows: requestedRows,
      usableW: usableW,
      usableH: usableH,
      positions: positions
    };
  };

  L.thermalInfo = function (template, gapMm) {
    var colsRequested = U.clamp(Math.round(U.number(template.thermalCols, 1)), 1, 10);
    var gapX = Math.max(0, U.number(template.thermalGapXMm, 0));
    var gapY = Math.max(0, U.number(gapMm == null ? template.labelGapMm : gapMm, 0));
    var rollWidth = U.clamp(U.number(template.rollWidthMm, 104), 20, 500);
    var width = U.number(template.widthMm, 58);
    var height = U.number(template.heightMm, 40);
    var autoCols = Math.max(1, Math.floor((rollWidth + gapX) / (width + gapX)));
    var cols = Math.min(colsRequested, autoCols);
    var pageWidth = cols > 1 ? rollWidth : width;
    return {
      requestedCols: colsRequested,
      autoCols: autoCols,
      cols: cols,
      gapX: gapX,
      gapY: gapY,
      rollWidth: rollWidth,
      pageWidth: pageWidth,
      pageHeight: height + gapY,
      labelWidth: width,
      labelHeight: height,
      contentWidth: cols * width + Math.max(0, cols - 1) * gapX
    };
  };

  L.thermalPages = function (template, values, offsets, gapMm) {
    var off = offsets || { x: 0, y: 0 };
    var info = L.thermalInfo(template, gapMm);
    var pages = [];
    var page = null;

    (values || []).forEach(function (vals, index) {
      var col = index % info.cols;
      if (col === 0) {
        page = {
          widthMm: info.pageWidth,
          heightMm: info.pageHeight,
          items: []
        };
        pages.push(page);
      }
      page.items.push({
        x: U.number(off.x, 0) + col * (info.labelWidth + info.gapX),
        y: U.number(off.y, 0),
        values: vals
      });
    });

    if (!values || !values.length) {
      pages = [{ widthMm: info.pageWidth, heightMm: info.pageHeight, items: [] }];
    }
    return pages;
  };

  L.sheetPages = function (template, values, sheet, offsets) {
    var s = Object.assign({}, SP.model.defaultSheet(), sheet || {});
    var off = offsets || { x: 0, y: 0 };
    var grid = L.grid(template, s);
    var pages = [];
    var page = null;
    var cell = 0;
    var skip = U.clamp(Math.round(U.number(s.skip, 0)), 0, grid.perPage - 1);

    function newPage() {
      page = {
        widthMm: s.paperWidthMm,
        heightMm: s.paperHeightMm,
        items: []
      };
      pages.push(page);
      cell = 0;
    }

    newPage();
    cell = skip;

    (values || []).forEach(function (vals) {
      if (cell >= grid.perPage) newPage();
      var pos = grid.positions[cell];
      page.items.push({
        x: pos.x + U.number(off.x, 0),
        y: pos.y + U.number(off.y, 0),
        values: vals
      });
      cell++;
    });

    if (!values || !values.length) {
      pages = [{ widthMm: s.paperWidthMm, heightMm: s.paperHeightMm, items: [] }];
    }
    return pages;
  };

  L.buildPages = function (template, values, opts) {
    var o = opts || {};
    if (o.mode === 'sheet') return L.sheetPages(template, values, o.sheet || template.sheet, o.offsets || template.offsets);
    return L.thermalPages(template, values, o.offsets || template.offsets, template.labelGapMm || 0);
  };

  L.summary = function (template, sheet) {
    var g = L.grid(template, sheet);
    return SP.i18n.t('layout.summary', { cols: g.cols, rows: g.rows, perPage: g.perPage });
  };

  SP.layout = L;
})(window);
