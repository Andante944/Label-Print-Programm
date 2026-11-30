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

  L.thermalPages = function (template, values, offsets, gapMm) {
    var off = offsets || { x: 0, y: 0 };
    var gap = Math.max(0, U.number(gapMm, 0));
    return (values || []).map(function (vals) {
      return {
        widthMm: template.widthMm,
        heightMm: template.heightMm + gap,
        items: [{ x: U.number(off.x, 0), y: U.number(off.y, 0), values: vals }]
      };
    });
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
    return g.cols + ' × ' + g.rows + ' = ' + g.perPage + ' шт. на лист';
  };

  SP.layout = L;
})(window);
