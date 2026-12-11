/* StickerPrint — интерактивный холст дизайнера */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;
  var M = SP.model;
  var store = SP.store;

  var area = null;
  var viewport = null;
  var rotor = null;
  var stage = null;
  var labelHost = null;
  var gridEl = null;
  var overlay = null;
  var infoEl = null;
  var rulerTop = null;
  var rulerLeft = null;

  var scale = 1;
  var pxPerMm = U.PX_PER_MM;
  var drag = null;
  var renderQueued = false;

  function scheduleRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(function () {
      renderQueued = false;
      render();
    });
  }

  function rotation() {
    var value = U.number(store.state.view.rotation, 0);
    value = ((Math.round(value / 90) * 90) % 360 + 360) % 360;
    return value;
  }

  function computeScale(template) {
    var zoom = store.state.view.zoom;
    if (zoom !== 'fit' && zoom != null) {
      return U.clamp(Number(zoom) || 1, 0.1, 6);
    }
    if (!viewport) return 1;
    var rot = rotation();
    var widthMm = rot === 90 || rot === 270 ? template.heightMm : template.widthMm;
    var heightMm = rot === 90 || rot === 270 ? template.widthMm : template.heightMm;
    var naturalW = widthMm * U.PX_PER_MM;
    var naturalH = heightMm * U.PX_PER_MM;
    var availW = Math.max(80, viewport.clientWidth - 48);
    var availH = Math.max(80, viewport.clientHeight - 48);
    return U.clamp(Math.min(availW / naturalW, availH / naturalH), 0.12, 2.2);
  }

  function drawRulers(t) {
    if (!rulerTop || !rulerLeft || !viewport || !stage || !t) return;
    var dpr = window.devicePixelRatio || 1;
    var viewW = viewport.clientWidth;
    var viewH = viewport.clientHeight;
    if (!viewW || !viewH) return;

    var topH = 22;
    var leftW = 22;
    rulerTop.width = Math.max(1, Math.round(viewW * dpr));
    rulerTop.height = Math.round(topH * dpr);
    rulerLeft.width = Math.round(leftW * dpr);
    rulerLeft.height = Math.max(1, Math.round(viewH * dpr));

    var tc = rulerTop.getContext('2d');
    var lc = rulerLeft.getContext('2d');
    tc.setTransform(dpr, 0, 0, dpr, 0, 0);
    lc.setTransform(dpr, 0, 0, dpr, 0, 0);

    tc.fillStyle = '#fbfcfe';
    tc.fillRect(0, 0, viewW, topH);
    lc.fillStyle = '#fbfcfe';
    lc.fillRect(0, 0, leftW, viewH);

    var viewRect = viewport.getBoundingClientRect();
    var stageRect = stage.getBoundingClientRect();
    var originX = stageRect.left - viewRect.left;
    var originY = stageRect.top - viewRect.top;
    var rot = rotation();
    var visualWmm = rot === 90 || rot === 270 ? t.heightMm : t.widthMm;
    var visualHmm = rot === 90 || rot === 270 ? t.widthMm : t.heightMm;
    var labelW = visualWmm * pxPerMm;
    var labelH = visualHmm * pxPerMm;

    tc.fillStyle = 'rgba(37, 99, 235, 0.075)';
    tc.fillRect(originX, 0, labelW, topH);
    lc.fillStyle = 'rgba(37, 99, 235, 0.075)';
    lc.fillRect(0, originY, leftW, labelH);

    var labelStep = 10;
    if (pxPerMm * 10 < 34) labelStep = 20;
    if (pxPerMm * 20 < 34) labelStep = 50;
    if (pxPerMm * 50 < 34) labelStep = 100;
    var minorStep = pxPerMm >= 4 ? 1 : (pxPerMm * 5 >= 8 ? 5 : 10);

    tc.strokeStyle = '#c7cfda';
    tc.fillStyle = '#7c8593';
    tc.font = '8px "Segoe UI", Arial, sans-serif';
    tc.textAlign = 'center';
    tc.textBaseline = 'top';
    tc.lineWidth = 1;

    var firstMm = Math.floor((0 - originX) / pxPerMm);
    var lastMm = Math.ceil((viewW - originX) / pxPerMm);
    var startMm = Math.floor(firstMm / minorStep) * minorStep;
    for (var mm = startMm; mm <= lastMm + 0.001; mm += minorStep) {
      var x = originX + mm * pxPerMm;
      if (x < -1 || x > viewW + 1) continue;
      var xx = Math.round(x) + 0.5;
      var isLabel = Math.abs(mm % labelStep) < 0.001;
      var len = isLabel ? 11 : (Math.abs(mm % 5) < 0.001 ? 7 : 4);
      tc.beginPath();
      tc.moveTo(xx, topH);
      tc.lineTo(xx, topH - len);
      tc.stroke();
      if (isLabel) tc.fillText(String(Math.round(mm)), xx, 3);
    }

    lc.strokeStyle = '#c7cfda';
    lc.fillStyle = '#7c8593';
    lc.font = '8px "Segoe UI", Arial, sans-serif';
    lc.textAlign = 'left';
    lc.textBaseline = 'middle';
    lc.lineWidth = 1;

    var firstMmY = Math.floor((0 - originY) / pxPerMm);
    var lastMmY = Math.ceil((viewH - originY) / pxPerMm);
    var startMmY = Math.floor(firstMmY / minorStep) * minorStep;
    for (var my = startMmY; my <= lastMmY + 0.001; my += minorStep) {
      var y = originY + my * pxPerMm;
      if (y < -1 || y > viewH + 1) continue;
      var yy = Math.round(y) + 0.5;
      var isLabelY = Math.abs(my % labelStep) < 0.001;
      var lenY = isLabelY ? 11 : (Math.abs(my % 5) < 0.001 ? 7 : 4);
      lc.beginPath();
      lc.moveTo(leftW, yy);
      lc.lineTo(leftW - lenY, yy);
      lc.stroke();
      if (isLabelY) lc.fillText(String(Math.round(my)), 3, yy);
    }
  }

  function render() {
    if (inlineEdit) return;
    if (!area) return;
    var t = store.active();
    if (!t) {
      labelHost.innerHTML = '';
      overlay.innerHTML = '';
      infoEl.textContent = '';
      return;
    }

    scale = computeScale(t);
    pxPerMm = U.PX_PER_MM * scale;

    var rot = rotation();
    var widthPx = t.widthMm * pxPerMm;
    var heightPx = t.heightMm * pxPerMm;
    var visualW = rot === 90 || rot === 270 ? heightPx : widthPx;
    var visualH = rot === 90 || rot === 270 ? widthPx : heightPx;

    stage.style.width = widthPx + 'px';
    stage.style.height = heightPx + 'px';
    rotor.style.width = visualW + 'px';
    rotor.style.height = visualH + 'px';

    if (rot === 90 || rot === 270) {
      stage.style.left = ((heightPx - widthPx) / 2) + 'px';
      stage.style.top = ((widthPx - heightPx) / 2) + 'px';
    } else {
      stage.style.left = '0px';
      stage.style.top = '0px';
    }
    stage.style.transform = rot ? 'rotate(' + rot + 'deg)' : 'none';

    var values = M.sampleValues(t);
    SP.render.renderLabelInto(labelHost, t, values, { mode: 'screen', scale: scale, canvas: true });

    drawRulers(t);

    var gridOn = store.state.view.grid && document.getElementById('chk-grid').checked;
    gridEl.style.backgroundSize = (5 * pxPerMm) + 'px ' + (5 * pxPerMm) + 'px';
    gridEl.classList.toggle('is-visible', !!gridOn);

    var rotateLabel = document.getElementById('rotate-view-label');
    if (rotateLabel) rotateLabel.textContent = SP.i18n.t('tool.rotateLabel', { angle: rot });
    var rotateBtn = document.getElementById('btn-rotate-view');
    if (rotateBtn) rotateBtn.classList.toggle('is-active', rot !== 0);

    infoEl.innerHTML =
      '<strong data-i18n-skip>' + U.escapeHtml(t.name) + '</strong>' +
      '<span class="sep">·</span>' + SP.i18n.t('designer.infoSize', { w: t.widthMm, h: t.heightMm }) +
      (rot ? '<span class="sep">·</span>' + SP.i18n.t('designer.viewShort', { angle: rot }) : '') +
      '<span class="sep">·</span>' + SP.i18n.t(t.printMode === 'sheet' ? 'designer.modeSheet' : 'designer.modeThermal') +
      '<span class="sep">·</span>' + SP.i18n.t('designer.elements', { n: t.elements.length }) +
      '<span class="sep">·</span>' + Math.round(scale * 100) + '%';

    updateOverlay();
  }

  function elementNode(id) {
    return labelHost.querySelector('[data-el-id="' + U.escapeSelector(id) + '"]');
  }

  var hoverIds = [];

  function setHover(ids) {
    if (hoverIds.join('|') === ids.join('|')) return;
    hoverIds.forEach(function (id) {
      var node = elementNode(id);
      if (node) node.classList.remove('is-hover');
    });
    hoverIds = ids.slice();
    hoverIds.forEach(function (id) {
      var node = elementNode(id);
      if (node) node.classList.add('is-hover');
    });
  }

  function stackIds(event) {
    if (!document.elementsFromPoint) return [];
    var nodes = document.elementsFromPoint(event.clientX, event.clientY);
    var ids = [];
    for (var i = 0; i < nodes.length; i++) {
      var host = nodes[i].closest ? nodes[i].closest('[data-el-id]') : null;
      if (!host) continue;
      var id = host.dataset.elId;
      if (id && ids.indexOf(id) < 0) ids.push(id);
    }
    return ids;
  }

  function onStagePointerMove(event) {
    if (drag) return;
    setHover(stackIds(event));
  }

  function applyElementStyle(el) {
    var node = elementNode(el.id);
    if (!node) return;
    node.style.left = (el.x * pxPerMm) + 'px';
    node.style.top = (el.y * pxPerMm) + 'px';
    node.style.width = (el.w * pxPerMm) + 'px';
    node.style.height = (el.h * pxPerMm) + 'px';
    node.style.transform = el.rotation ? 'rotate(' + el.rotation + 'deg)' : '';
  }

  function updateOverlay() {
    overlay.innerHTML = '';
    var selected = store.selectedElements();
    if (!selected.length) return;

    if (selected.length > 1) {
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      selected.forEach(function (item) {
        var itemNode = document.createElement('div');
        itemNode.className = 'sel-item';
        itemNode.style.left = (item.x * pxPerMm) + 'px';
        itemNode.style.top = (item.y * pxPerMm) + 'px';
        itemNode.style.width = Math.max(1, item.w * pxPerMm) + 'px';
        itemNode.style.height = Math.max(1, item.h * pxPerMm) + 'px';
        if (item.rotation) {
          itemNode.style.transform = 'rotate(' + item.rotation + 'deg)';
          itemNode.style.transformOrigin = 'center center';
        }
        overlay.appendChild(itemNode);
        minX = Math.min(minX, item.x);
        minY = Math.min(minY, item.y);
        maxX = Math.max(maxX, item.x + item.w);
        maxY = Math.max(maxY, item.y + item.h);
      });
      var union = document.createElement('div');
      union.className = 'sel-box is-multi';
      union.style.left = (minX * pxPerMm) + 'px';
      union.style.top = (minY * pxPerMm) + 'px';
      union.style.width = Math.max(1, (maxX - minX) * pxPerMm) + 'px';
      union.style.height = Math.max(1, (maxY - minY) * pxPerMm) + 'px';
      var count = document.createElement('div');
      count.className = 'sel-size';
      count.textContent = SP.i18n.t('designer.selectedCount', { n: selected.length });
      union.appendChild(count);
      overlay.appendChild(union);
      return;
    }

    var el = selected[0];

    var box = document.createElement('div');
    box.className = 'sel-box';
    box.style.left = (el.x * pxPerMm) + 'px';
    box.style.top = (el.y * pxPerMm) + 'px';
    box.style.width = Math.max(1, el.w * pxPerMm) + 'px';
    box.style.height = Math.max(1, el.h * pxPerMm) + 'px';
    if (el.rotation) box.style.transform = 'rotate(' + el.rotation + 'deg)';
    box.style.transformOrigin = 'center center';

    ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].forEach(function (handle) {
      var h = document.createElement('div');
      h.className = 'sel-handle';
      h.dataset.handle = handle;
      var x = handle.indexOf('w') >= 0 ? 0 : (handle.indexOf('e') >= 0 ? 100 : 50);
      var y = handle.indexOf('n') >= 0 ? 0 : (handle.indexOf('s') >= 0 ? 100 : 50);
      h.style.left = x + '%';
      h.style.top = y + '%';
      box.appendChild(h);
    });

    var rotate = document.createElement('div');
    rotate.className = 'sel-rotate';
    rotate.dataset.handle = 'rotate';
    box.appendChild(rotate);

    var size = document.createElement('div');
    size.className = 'sel-size';
    size.textContent = SP.i18n.t('designer.size', { w: U.round(el.w, 1), h: U.round(el.h, 1) });
    box.appendChild(size);

    if (el.type === 'table') {
      var cols = Math.max(1, Math.round(el.cols || 1));
      var rows = Math.max(1, Math.round(el.rows || 1));
      var colWeights = M.tableWeights(el.colWidths, cols);
      var rowWeights = M.tableWeights(el.rowHeights, rows);
      var cSum = 0;
      for (var ci = 0; ci < cols - 1; ci++) {
        cSum += colWeights[ci];
        var colGrip = document.createElement('div');
        colGrip.className = 'table-grip table-grip-col';
        colGrip.dataset.handle = 'col:' + ci;
        colGrip.style.left = (cSum * 100) + '%';
        colGrip.title = SP.i18n.t('table.gripCol');
        box.appendChild(colGrip);
      }
      var rSum = 0;
      for (var ri = 0; ri < rows - 1; ri++) {
        rSum += rowWeights[ri];
        var rowGrip = document.createElement('div');
        rowGrip.className = 'table-grip table-grip-row';
        rowGrip.dataset.handle = 'row:' + ri;
        rowGrip.style.top = (rSum * 100) + '%';
        rowGrip.title = SP.i18n.t('table.gripRow');
        box.appendChild(rowGrip);
      }
    }

    overlay.appendChild(box);
  }

  function applyTableGrid(el) {
    var node = elementNode(el.id);
    if (!node) return;
    var cols = Math.max(1, Math.round(el.cols || 1));
    var rows = Math.max(1, Math.round(el.rows || 1));
    node.style.gridTemplateColumns = M.tableWeights(el.colWidths, cols).map(function (w) {
      return 'minmax(0, ' + w + 'fr)';
    }).join(' ');
    node.style.gridTemplateRows = M.tableWeights(el.rowHeights, rows).map(function (h) {
      return 'minmax(0, ' + h + 'fr)';
    }).join(' ');
  }

  function pointerMm(event, rect, rot, stageWidth, stageHeight) {
    var r = rect || stage.getBoundingClientRect();
    var angle = U.number(rot, 0) * Math.PI / 180;
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var centerX = r.left + r.width / 2;
    var centerY = r.top + r.height / 2;
    var vx = event.clientX - centerX;
    var vy = event.clientY - centerY;
    var qx = cos * vx + sin * vy;
    var qy = -sin * vx + cos * vy;
    var localW = stageWidth || stage.offsetWidth;
    var localH = stageHeight || stage.offsetHeight;
    return {
      x: (localW / 2 + qx) / pxPerMm,
      y: (localH / 2 + qy) / pxPerMm
    };
  }

  function snapValue(value, fine) {
    var enabled = store.state.view.snap && !fine;
    if (!enabled) return U.round(value, 2);
    return U.round(Math.round(value * 2) / 2, 2);
  }

  function startDrag(event, mode, handle, el) {
    if (event.button !== 0) return;
    var rect = stage.getBoundingClientRect();
    var rot = rotation();
    drag = {
      mode: mode,
      handle: handle,
      pointerId: event.pointerId,
      rect: {
        left: rect.left,
        top: rect.top,
        width: rect.width,
        height: rect.height
      },
      rotation: rot,
      stageW: stage.offsetWidth,
      stageH: stage.offsetHeight,
      start: pointerMm(event, rect, rot, stage.offsetWidth, stage.offsetHeight),
      startEl: { x: el.x, y: el.y, w: el.w, h: el.h, rotation: el.rotation },
      startWeights: {
        cols: (el.colWidths || []).slice(),
        rows: (el.rowHeights || []).slice()
      },
      group: mode === 'move' ? store.selectedElements().map(function (item) {
        return { el: item, x: item.x, y: item.y };
      }) : null,
      el: el,
      moved: false,
      gesture: false
    };
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    event.preventDefault();
  }

  function firstMove() {
    if (!drag || drag.gesture) return;
    drag.gesture = true;
    store.beginGesture();
  }

  function onPointerMove(event) {
    if (!drag) return;
    var el = drag.el;
    var p = pointerMm(event, drag.rect, drag.rotation, drag.stageW, drag.stageH);
    var dx = p.x - drag.start.x;
    var dy = p.y - drag.start.y;

    if (Math.abs(dx) > 0.05 || Math.abs(dy) > 0.05) drag.moved = true;
    if (!drag.moved) return;
    firstMove();

    if (drag.mode === 'move') {
      var nx = snapValue(drag.startEl.x + dx, event.shiftKey);
      var ny = snapValue(drag.startEl.y + dy, event.shiftKey);
      var ddx = nx - drag.startEl.x;
      var ddy = ny - drag.startEl.y;
      if (drag.group && drag.group.length > 1) {
        drag.group.forEach(function (item) {
          item.el.x = U.round(item.x + ddx, 2);
          item.el.y = U.round(item.y + ddy, 2);
          applyElementStyle(item.el);
        });
      } else {
        el.x = U.round(drag.startEl.x + ddx, 2);
        el.y = U.round(drag.startEl.y + ddy, 2);
        applyElementStyle(el);
      }
      updateOverlay();
      return;
    }

    if (drag.mode === 'resize') {
      resizeElement(event, p);
      applyElementStyle(el);
      updateOverlay();
      return;
    }

    if (drag.mode === 'col' || drag.mode === 'row') {
      resizeTableLine(event, p);
      return;
    }

    if (drag.mode === 'rotate') {
      var cx = el.x + el.w / 2;
      var cy = el.y + el.h / 2;
      var angle = Math.atan2(p.y - cy, p.x - cx) * 180 / Math.PI + 90;
      angle = ((angle % 360) + 360) % 360;
      if (event.shiftKey) {
        angle = Math.round(angle / 15) * 15;
      } else {
        [0, 90, 180, 270, 360].forEach(function (target) {
          if (Math.abs(angle - target) < 2.5) angle = target % 360;
        });
        angle = Math.round(angle);
      }
      el.rotation = angle % 360;
      applyElementStyle(el);
      updateOverlay();
    }
  }

  function resizeElement(event, p) {
    var start = drag.startEl;
    var handle = drag.handle;
    var el = drag.el;
    var sx = handle.indexOf('e') >= 0 ? 1 : (handle.indexOf('w') >= 0 ? -1 : 0);
    var sy = handle.indexOf('s') >= 0 ? 1 : (handle.indexOf('n') >= 0 ? -1 : 0);

    var angle = (start.rotation || 0) * Math.PI / 180;
    var cos = Math.cos(angle);
    var sin = Math.sin(angle);
    var cx = start.x + start.w / 2;
    var cy = start.y + start.h / 2;
    var hw = start.w / 2;
    var hh = start.h / 2;

    var fx = cx + (-sx * hw) * cos - (-sy * hh) * sin;
    var fy = cy + (-sx * hw) * sin + (-sy * hh) * cos;
    var vx = p.x - fx;
    var vy = p.y - fy;
    var lx = vx * cos + vy * sin;
    var ly = -vx * sin + vy * cos;

    var newW = start.w;
    var newH = start.h;
    if (sx) newW = Math.max(el.type === 'line' ? 1 : 0.5, Math.abs(lx));
    if (sy) newH = Math.max(el.type === 'line' ? 0.2 : 0.5, Math.abs(ly));

    if (store.state.view.snap && !event.shiftKey) {
      newW = Math.max(0.5, Math.round(newW * 2) / 2);
      newH = Math.max(0.2, Math.round(newH * 2) / 2);
    }

    var t = store.active();
    newW = Math.min(newW, t.widthMm * 2);
    newH = Math.min(newH, t.heightMm * 2);

    var ncx = fx + (sx * newW / 2) * cos - (sy * newH / 2) * sin;
    var ncy = fy + (sx * newW / 2) * sin + (sy * newH / 2) * cos;

    el.w = U.round(newW, 2);
    el.h = U.round(newH, 2);
    el.x = U.round(ncx - newW / 2, 2);
    el.y = U.round(ncy - newH / 2, 2);
  }

  function resizeTableLine(event, p) {
    var el = drag.el;
    var isCol = drag.mode === 'col';
    var index = Number(drag.handle);
    var count = Math.max(1, Math.round(isCol ? (el.cols || 1) : (el.rows || 1)));
    if (index < 0 || index >= count - 1) return;
    var prop = isCol ? 'colWidths' : 'rowHeights';
    var source = drag.startWeights[isCol ? 'cols' : 'rows'];
    if (!source || source.length !== count) source = M.tableWeights(el[prop], count);
    var totalMm = isCol ? el.w : el.h;
    var sizes = source.map(function (w) { return w * totalMm; });

    var angle = (drag.startEl.rotation || 0) * Math.PI / 180;
    var dx = p.x - drag.start.x;
    var dy = p.y - drag.start.y;
    var along = isCol ? (dx * Math.cos(angle) + dy * Math.sin(angle))
      : (-dx * Math.sin(angle) + dy * Math.cos(angle));

    var leftStart = sizes[index];
    var rightStart = sizes[index + 1];
    var min = Math.min(2, (leftStart + rightStart) / 3);
    var delta = along;

    if (!event.shiftKey && store.state.view.snap) {
      var before = sizes.slice(0, index).reduce(function (acc, value) { return acc + value; }, 0);
      var boundary = Math.round((before + leftStart + delta) * 2) / 2;
      delta = boundary - before - leftStart;
    }

    var newLeft = leftStart + delta;
    var newRight = rightStart - delta;
    if (newLeft < min) {
      newRight -= (min - newLeft);
      newLeft = min;
    }
    if (newRight < min) {
      newLeft -= (min - newRight);
      newRight = min;
    }
    sizes[index] = newLeft;
    sizes[index + 1] = newRight;

    var sum = sizes.reduce(function (acc, value) { return acc + value; }, 0) || 1;
    el[prop] = sizes.map(function (value) { return U.round(value / sum, 4); });
    applyTableGrid(el);
    updateOverlay();
  }

  function onPointerUp() {
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    window.removeEventListener('pointercancel', onPointerUp);

    if (!drag) return;
    var d = drag;
    drag = null;
    if (!d.moved) return;

    if (d.gesture) store.endGesture();
    else {
      store.emit('template', store.active());
      store.emit('selection', store.state.selectionId);
    }
    render();
  }

  function onStagePointerDown(event) {
    if (event.button !== 0) return;
    if (inlineEdit && (inlineEdit.node.contains(event.target) ||
      (inlineEdit.bar && inlineEdit.bar.contains(event.target)))) {
      return;
    }
    stage.focus({ preventScroll: true });
    var t = store.active();
    if (!t) return;

    var handleEl = U.closest(event.target, '[data-handle]');
    var el = store.selectedElement();

    if (event.altKey) {
      var stack = stackIds(event);
      if (stack.length) {
        var index = stack.indexOf(store.state.selectionId);
        var nextId = stack[(index + 1) % stack.length];
        store.selectElement(nextId);
        var picked = store.selectedElement();
        if (picked && SP.ui && SP.ui.toast) SP.ui.toast(M.elementLabel(picked), 'ok');
        setHover([]);
        return;
      }
    }

    setHover([]);

    if (handleEl && el) {
      var handle = handleEl.dataset.handle;
      if (handle === 'rotate') startDrag(event, 'rotate', handle, el);
      else if (handle.indexOf('col:') === 0) startDrag(event, 'col', handle.slice(4), el);
      else if (handle.indexOf('row:') === 0) startDrag(event, 'row', handle.slice(4), el);
      else startDrag(event, 'resize', handle, el);
      return;
    }

    var node = U.closest(event.target, '[data-el-id]');
    if (node) {
      var id = node.dataset.elId;
      if (event.shiftKey || event.ctrlKey || event.metaKey) {
        store.toggleSelected(id);
        setHover([]);
        return;
      }
      if (store.state.selectionIds.indexOf(id) < 0) store.selectElement(id);
      var dragEl = store.active().elements.filter(function (item) { return item.id === id; })[0] || store.selectedElement();
      if (dragEl) startDrag(event, 'move', null, dragEl);
      return;
    }

    store.selectElement(null);
  }

  var inlineEdit = null;

  function inlineSaveRange() {
    if (!inlineEdit) return;
    var selection = window.getSelection();
    if (!selection || !selection.rangeCount) return;
    var range = selection.getRangeAt(0);
    if (inlineEdit.content.contains(range.commonAncestorContainer)) {
      inlineEdit.savedRange = range.cloneRange();
    }
  }

  function inlineRestoreRange() {
    if (!inlineEdit || !inlineEdit.savedRange) return;
    inlineEdit.content.focus();
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(inlineEdit.savedRange);
  }

  function inlineGrow() {
    if (!inlineEdit) return;
    var need = inlineEdit.content.scrollHeight;
    var nodeHeight = inlineEdit.node.getBoundingClientRect().height;
    if (need > nodeHeight + 1) {
      var mm = need / pxPerMm;
      var el = inlineEdit.el;
      el.h = U.round(Math.max(el.h, mm + 0.3), 1);
      inlineEdit.node.style.height = (el.h * pxPerMm) + 'px';
      store.updateElement(el.id, { h: el.h }, { coalesce: 'inline-grow' });
    }
  }

  function inlineApplyFont(patch) {
    if (!inlineEdit) return;
    var el = inlineEdit.el;
    store.updateElement(el.id, patch, { coalesce: 'inline-font' });
    if (patch.fontFamily) {
      inlineEdit.node.style.fontFamily = '"' + patch.fontFamily + '", Arial, sans-serif';
    }
    if (patch.fontSizePt != null) {
      inlineEdit.node.style.fontSize = (patch.fontSizePt * 96 / 72 * scale) + 'px';
    }
    inlineGrow();
  }

  function finishInlineEdit(save) {
    if (!inlineEdit) return;
    var state = inlineEdit;
    inlineEdit = null;
    document.removeEventListener('pointerdown', onInlineOutside, true);
    document.removeEventListener('selectionchange', inlineSaveRange);
    state.content.removeAttribute('contenteditable');
    state.node.classList.remove('is-inline-editing');
    if (state.bar) state.bar.remove();

    var html = save ? U.sanitizeRichHtml(state.content.innerHTML) : state.originalHtml;
    var text = U.htmlToText(html);
    var patch = { html: text.trim() ? html : '', text: text };
    var contentHeight = state.content.scrollHeight;
    var nodeHeight = state.node.getBoundingClientRect().height;
    if (contentHeight > nodeHeight + 2) {
      patch.h = U.round(Math.max(state.el.h, contentHeight / pxPerMm + 0.3), 1);
    }
    store.updateElement(state.el.id, patch);
    render();
    if (SP.inspector) SP.inspector.render();
  }

  function onInlineOutside(event) {
    if (!inlineEdit) return;
    if (inlineEdit.node.contains(event.target)) return;
    if (inlineEdit.bar && inlineEdit.bar.contains(event.target)) return;
    finishInlineEdit(true);
  }

  function onInlineKey(event) {
    if (!inlineEdit) return;
    if (event.key === 'Escape' || (event.key === 'Enter' && (event.ctrlKey || event.metaKey))) {
      event.preventDefault();
      event.stopPropagation();
      finishInlineEdit(true);
    }
  }

  function onInlinePaste(event) {
    if (!inlineEdit) return;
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
          inlineSaveRange();
          inlineGrow();
          return;
        } catch (err) { /* fall back to plain text */ }
      }
    }
    document.execCommand('insertText', false, plain);
    inlineSaveRange();
    inlineGrow();
  }

  function startInlineEdit(el, node) {
    if (inlineEdit) return;
    var content = node.querySelector(':scope > div') || node.querySelector('div');
    if (!content) return;
    inlineEdit = {
      el: el,
      node: node,
      content: content,
      originalHtml: content.innerHTML,
      savedRange: null,
      bar: null
    };
    node.classList.add('is-inline-editing');
    content.setAttribute('contenteditable', 'true');
    content.spellcheck = false;
    content.focus();
    var range = document.createRange();
    range.selectNodeContents(content);
    range.collapse(false);
    var selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    var bar = document.createElement('div');
    bar.className = 'inline-edit-bar';
    bar.innerHTML =
      '<button type="button" class="rich-btn" data-ie-cmd="bold" title="Жирный"><b>B</b></button>' +
      '<button type="button" class="rich-btn" data-ie-cmd="italic" title="Курсив"><i>I</i></button>' +
      '<button type="button" class="rich-btn" data-ie-cmd="underline" title="Подчёркнутый"><u>U</u></button>' +
      '<select class="select inline-font" data-ie-font title="Гарнитура шрифта">' +
      M.FONTS.map(function (font) {
        return '<option value="' + U.escapeHtml(font.id) + '"' + (font.id === el.fontFamily ? ' selected' : '') + '>' + U.escapeHtml(font.name) + '</option>';
      }).join('') +
      '</select>' +
      '<input class="input inline-size" type="number" min="3" max="300" step="0.5" value="' + U.escapeHtml(el.fontSizePt) + '" data-ie-size title="Размер шрифта, pt">' +
      '<span class="inline-unit">pt</span>' +
      '<label class="rich-color" title="Цвет выделенного текста"><input type="color" data-ie-color value="#c00000"><span>A</span></label>' +
      '<button type="button" class="rich-clear" data-ie-clear="1" title="Убрать форматирование">Tx</button>' +
      '<button type="button" class="btn btn-primary inline-edit-done" data-ie-done="1">Готово</button>';
    var left = Math.max(4, el.x * pxPerMm);
    var top = Math.max(4, el.y * pxPerMm - 38);
    bar.style.left = left + 'px';
    bar.style.top = top + 'px';
    stage.appendChild(bar);
    if (left + bar.offsetWidth > stage.offsetWidth - 4) {
      bar.style.left = Math.max(4, stage.offsetWidth - bar.offsetWidth - 4) + 'px';
    }
    inlineEdit.bar = bar;

    var fontSelect = bar.querySelector('[data-ie-font]');
    fontSelect.addEventListener('change', function () {
      inlineApplyFont({ fontFamily: fontSelect.value });
    });
    var sizeInput = bar.querySelector('[data-ie-size]');
    sizeInput.addEventListener('input', function () {
      var value = U.clamp(U.number(sizeInput.value, el.fontSizePt), 3, 300);
      inlineApplyFont({ fontSizePt: value });
    });

    bar.addEventListener('mousedown', function (event) {
      if (U.closest(event.target, '[data-ie-cmd], [data-ie-clear]')) event.preventDefault();
    });
    bar.addEventListener('click', function (event) {
      var button = U.closest(event.target, '[data-ie-cmd]');
      if (button) {
        inlineRestoreRange();
        document.execCommand(button.dataset.ieCmd, false, null);
        inlineSaveRange();
        return;
      }
      if (U.closest(event.target, '[data-ie-clear]')) {
        inlineRestoreRange();
        document.execCommand('removeFormat', false, null);
        inlineSaveRange();
        return;
      }
      if (U.closest(event.target, '[data-ie-done]')) finishInlineEdit(true);
    });
    var color = bar.querySelector('[data-ie-color]');
    color.addEventListener('input', function () {
      inlineRestoreRange();
      document.execCommand('foreColor', false, color.value);
      inlineSaveRange();
    });

    content.addEventListener('paste', onInlinePaste);
    content.addEventListener('keydown', onInlineKey);
    content.addEventListener('keyup', inlineSaveRange);
    content.addEventListener('keyup', inlineGrow);
    content.addEventListener('mouseup', inlineSaveRange);
    document.addEventListener('selectionchange', inlineSaveRange);
    document.addEventListener('pointerdown', onInlineOutside, true);
  }

  function growTextToFit(id) {
    requestAnimationFrame(function () {
      if (!stage) return;
      var node = elementNode(id);
      if (!node) return;
      var content = node.querySelector(':scope > div');
      if (!content) return;
      var need = content.scrollHeight;
      var heightPx = node.getBoundingClientRect().height;
      if (need <= heightPx + 1) return;
      var el = store.active().elements.filter(function (item) { return item.id === id; })[0];
      if (!el) return;
      el.h = U.round(Math.max(el.h, need / pxPerMm + 0.3), 1);
      store.updateElement(id, { h: el.h });
    });
  }

  function onStageDoubleClick(event) {
    var node = U.closest(event.target, '[data-el-id]');
    if (!node) return;
    var id = node.dataset.elId;
    store.selectElement(id);
    var el = store.active().elements.filter(function (item) { return item.id === id; })[0];
    if (el && el.type === 'text') {
      startInlineEdit(el, node);
      return;
    }
    if (SP.inspector && SP.inspector.focusPrimary) SP.inspector.focusPrimary();
  }

  function nudge(dx, dy) {
    var items = store.selectedElements();
    if (!items.length) return;
    store.mutate(function (t) {
      t.elements.forEach(function (el) {
        if (!items.some(function (item) { return item.id === el.id; })) return;
        el.x = U.round(el.x + dx, 2);
        el.y = U.round(el.y + dy, 2);
      });
    }, { coalesce: 'nudge' });
  }

  function rotateView() {
    var next = (rotation() + 90) % 360;
    store.setView({ rotation: next });
  }

  function init() {
    area = document.getElementById('canvas-area');
    viewport = document.getElementById('canvas-viewport');
    rotor = document.getElementById('canvas-rotor');
    stage = document.getElementById('canvas-stage');
    labelHost = document.getElementById('canvas-label');
    gridEl = document.getElementById('canvas-grid');
    overlay = document.getElementById('selection-layer');
    infoEl = document.getElementById('canvas-info');
    rulerTop = document.getElementById('ruler-top');
    rulerLeft = document.getElementById('ruler-left');

    document.getElementById('element-palette').addEventListener('click', function (event) {
      var btn = U.closest(event.target, '[data-add]');
      if (!btn) return;
      var el = store.addElement(btn.dataset.add);
      if (el) {
        render();
        setTimeout(function () {
          if (SP.inspector && SP.inspector.focusPrimary) SP.inspector.focusPrimary();
        }, 40);
      }
    });

    stage.addEventListener('pointerdown', onStagePointerDown);
    stage.addEventListener('pointermove', onStagePointerMove);
    stage.addEventListener('pointerleave', function () { setHover([]); });
    stage.addEventListener('dblclick', onStageDoubleClick);

    var rotateBtn = document.getElementById('btn-rotate-view');
    if (rotateBtn) rotateBtn.addEventListener('click', rotateView);

    store.on('template', scheduleRender);
    store.on('selection', updateOverlay);
    store.on('view', function () {
      scheduleRender();
      syncZoomSelect();
    });

    var zoomSelect = document.getElementById('zoom-select');
    zoomSelect.addEventListener('change', function () {
      store.setView({ zoom: zoomSelect.value === 'fit' ? 'fit' : Number(zoomSelect.value) });
    });

    document.getElementById('chk-grid').addEventListener('change', function (event) {
      store.setView({ grid: event.target.checked });
      render();
    });
    document.getElementById('chk-snap').addEventListener('change', function (event) {
      store.setView({ snap: event.target.checked });
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (store.state.view.zoom === 'fit') render();
        else drawRulers(store.active());
      }, 120);
    });

    var rulerFrame = null;
    viewport.addEventListener('scroll', function () {
      if (rulerFrame) return;
      rulerFrame = requestAnimationFrame(function () {
        rulerFrame = null;
        drawRulers(store.active());
      });
    }, { passive: true });

    area.addEventListener('wheel', function (event) {
      if (!event.ctrlKey) return;
      event.preventDefault();
      var current = store.state.view.zoom === 'fit' ? scale : Number(store.state.view.zoom);
      var next = U.clamp(current * (event.deltaY < 0 ? 1.1 : 0.9), 0.12, 6);
      store.setView({ zoom: Math.round(next * 100) / 100 });
      zoomSelect.value = 'fit';
    }, { passive: false });

    render();
  }

  function syncZoomSelect() {
    var zoomSelect = document.getElementById('zoom-select');
    if (!zoomSelect) return;
    var value = store.state.view.zoom;
    if (value === 'fit') zoomSelect.value = 'fit';
    else if (Array.from(zoomSelect.options).some(function (o) { return o.value === String(value); })) {
      zoomSelect.value = String(value);
    } else {
      zoomSelect.value = 'fit';
    }
  }

  SP.designer = {
    init: init,
    render: render,
    fit: function () { store.setView({ zoom: 'fit' }); render(); },
    setZoom: function (value) { store.setView({ zoom: value }); render(); },
    nudge: nudge,
    rotateView: rotateView,
    rotation: rotation,
    startInlineEdit: startInlineEdit,
    finishInlineEdit: finishInlineEdit,
    growTextToFit: growTextToFit,
    syncZoomSelect: syncZoomSelect,
    focusCanvas: function () {
      if (stage) stage.focus({ preventScroll: true });
    },
    getScale: function () { return scale; }
  };
})(window);
