/* StickerPrint — модальные окна и уведомления */
(function (global) {
  'use strict';

  var SP = global.SP = global.SP || {};
  var U = SP.util;

  var toastRoot = null;
  var modalRoot = null;
  var openModals = [];

  function roots() {
    toastRoot = toastRoot || document.getElementById('toast-root');
    modalRoot = modalRoot || document.getElementById('modal-root');
    return { toastRoot: toastRoot, modalRoot: modalRoot };
  }

  function toast(message, kind, opts) {
    var o = opts || {};
    var root = roots().toastRoot;
    if (!root) return function () {};
    var node = document.createElement('div');
    node.className = 'toast ' + (kind || '');
    var text = document.createElement('div');
    text.textContent = message;
    node.appendChild(text);

    if (o.actions && o.actions.length) {
      var actions = document.createElement('div');
      actions.className = 'toast-actions';
      o.actions.forEach(function (action) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = action.label;
        btn.addEventListener('click', function () {
          try { action.onClick && action.onClick(); } finally { remove(); }
        });
        actions.appendChild(btn);
      });
      node.appendChild(actions);
    }
    root.appendChild(node);

    var timer = setTimeout(remove, o.timeout || (kind === 'error' ? 7000 : 3600));
    function remove() {
      clearTimeout(timer);
      node.style.opacity = '0';
      node.style.transform = 'translateY(6px)';
      node.style.transition = 'opacity .15s, transform .15s';
      setTimeout(function () { node.remove(); }, 170);
    }
    node.addEventListener('click', function (event) {
      if (event.target === node) remove();
    });
    return remove;
  }

  function modal(options) {
    var o = options || {};
    var root = roots().modalRoot;
    var overlay = document.createElement('div');
    overlay.className = 'modal-overlay';

    var card = document.createElement('div');
    card.className = 'modal ' + (o.width || '');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    var head = document.createElement('div');
    head.className = 'modal-head';
    var title = document.createElement('h2');
    title.textContent = o.title || '';
    head.appendChild(title);

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'modal-close';
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.title = 'Закрыть';
    head.appendChild(closeBtn);
    card.appendChild(head);

    var body = document.createElement('div');
    body.className = 'modal-body';
    if (o.body instanceof Node) body.appendChild(o.body);
    else if (typeof o.body === 'string') body.innerHTML = o.body;
    card.appendChild(body);

    var foot = null;
    if (o.actions && o.actions.length) {
      foot = document.createElement('div');
      foot.className = 'modal-foot';
      o.actions.forEach(function (action) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'btn ' + (action.kind === 'primary' ? 'btn-primary' : action.kind === 'danger' ? 'btn-danger' : 'btn-soft');
        btn.textContent = action.label;
        btn.addEventListener('click', function () {
          var keep = false;
          try {
            if (action.onClick) keep = action.onClick(close, body) === false;
          } catch (err) {
            console.error(err);
            toast(err.message || String(err), 'error');
          }
          if (!keep) close();
        });
        foot.appendChild(btn);
      });
      card.appendChild(foot);
    }

    overlay.appendChild(card);
    root.appendChild(overlay);
    openModals.push(overlay);

    function onKey(event) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    }

    function close() {
      document.removeEventListener('keydown', onKey, true);
      overlay.remove();
      openModals = openModals.filter(function (m) { return m !== overlay; });
      if (o.onClose) o.onClose();
    }

    closeBtn.addEventListener('click', close);
    overlay.addEventListener('pointerdown', function (event) {
      if (event.target === overlay && o.backdropClose !== false) close();
    });
    document.addEventListener('keydown', onKey, true);

    setTimeout(function () {
      var focusable = card.querySelector('input:not([type="hidden"]), select, textarea, button');
      if (focusable) focusable.focus();
    }, 30);

    return { close: close, overlay: overlay, body: body, card: card };
  }

  function confirmDialog(options) {
    var o = options || {};
    return new Promise(function (resolve) {
      var decided = false;
      var m = modal({
        title: o.title || 'Подтвердите действие',
        width: 'narrow',
        body: '<div class="modal-message"><p>' + U.escapeHtml(o.message || '') + '</p></div>',
        onClose: function () { if (!decided) resolve(false); },
        actions: [
          {
            label: o.cancelText || 'Отмена',
            onClick: function () { decided = true; resolve(false); }
          },
          {
            label: o.okText || 'Продолжить',
            kind: o.danger ? 'danger' : 'primary',
            onClick: function () { decided = true; resolve(true); }
          }
        ]
      });
      m.overlay.addEventListener('click', function (event) {
        if (event.target === m.overlay && !decided) {
          decided = true;
          resolve(false);
        }
      });
    });
  }

  SP.ui = {
    toast: toast,
    modal: modal,
    confirm: confirmDialog
  };
})(window);
