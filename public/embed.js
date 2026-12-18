/*
 * Oracle AI chat widget.
 *
 * <script src="https://YOUR-ORACLE-SITE/embed.js"
 *         data-primary-color="#1E473B"   button and chat colour (6-digit hex)
 *         data-position="bottom-right"   or bottom-left
 *         data-size="standard"           slim | standard | wide
 *         data-title="Ask us"            name shown in the chat header
 *         async></script>
 */
(function () {
  if (window.__oracleWidgetLoaded) return;

  var script = document.currentScript;
  if (!script) {
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      if (all[i].src && all[i].src.indexOf('embed.js') !== -1) { script = all[i]; break; }
    }
  }
  if (!script || !script.src) return;

  var origin;
  try { origin = new URL(script.src).origin; } catch (e) { return; }
  window.__oracleWidgetLoaded = true;

  var HEX = /^#[0-9a-fA-F]{6}$/;
  var color = script.getAttribute('data-primary-color') || '#1E473B';
  if (!HEX.test(color)) color = '#1E473B';
  var position = script.getAttribute('data-position') === 'bottom-left' ? 'bottom-left' : 'bottom-right';
  var sizeName = script.getAttribute('data-size') || 'standard';
  var title = (script.getAttribute('data-title') || 'Ask us').slice(0, 40);
  var baseUrl = script.getAttribute('data-chat-url') || origin + '/iframe/chat';

  var SIZES = { slim: [340, 500], standard: [400, 620], wide: [560, 720] };
  var size = SIZES[sizeName] || SIZES.standard;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Text colour that stays readable on the chosen button colour.
  function inkFor(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) > 160 ? '#15231e' : '#ffffff';
  }

  var side = position === 'bottom-left' ? 'left' : 'right';
  var host = document.createElement('div');
  host.setAttribute('data-oracle-widget', '');
  host.style.cssText = 'position:fixed;bottom:20px;' + side + ':20px;z-index:2147483000;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;';

  var style = document.createElement('style');
  style.textContent =
    '[data-oracle-widget] button:focus-visible{outline:3px solid ' + color + ';outline-offset:3px;box-shadow:0 0 0 6px #ffffff;}' +
    '@media (prefers-reduced-motion:reduce){[data-oracle-widget] *{transition:none !important;}}';
  document.head.appendChild(style);

  var panel = document.createElement('div');
  panel.id = 'oracle-widget-panel';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', title);
  panel.style.cssText =
    'position:absolute;bottom:76px;' + side + ':0;background:#ffffff;border-radius:16px;overflow:hidden;' +
    'box-shadow:0 18px 40px -12px rgba(0,0,0,0.35);visibility:hidden;opacity:0;' +
    'transform:translateY(12px);transition:' + (reduceMotion ? 'none' : 'opacity .22s ease-out,transform .22s ease-out,visibility 0s linear .22s') + ';';

  // Phones get a full-screen sheet (above the site's own navbar, with a close button inside the
  // chat); larger screens get a panel above the button. The real visible width is used, so a page
  // that is wider than the screen cannot push the panel off it.
  var sheet = false;
  function viewport() {
    var vv = window.visualViewport;
    return {
      w: Math.min(document.documentElement.clientWidth || window.innerWidth, vv ? vv.width : window.innerWidth),
      h: vv ? vv.height : window.innerHeight
    };
  }
  function fit() {
    var v = viewport();
    sheet = v.w <= 560;
    if (sheet) {
      panel.style.position = 'fixed';
      panel.style.top = '0';
      panel.style.left = '0';
      panel.style.right = 'auto';
      panel.style.bottom = 'auto';
      panel.style.width = v.w + 'px';
      panel.style.height = v.h + 'px';
      panel.style.borderRadius = '0';
    } else {
      panel.style.position = 'absolute';
      panel.style.top = 'auto';
      panel.style.bottom = '76px';
      panel.style.left = side === 'left' ? '0' : 'auto';
      panel.style.right = side === 'right' ? '0' : 'auto';
      panel.style.width = Math.min(size[0], v.w - 40) + 'px';
      panel.style.height = Math.min(size[1], v.h - 110) + 'px';
      panel.style.borderRadius = '16px';
    }
    if (open) button.style.display = sheet ? 'none' : 'flex';
  }
  window.addEventListener('resize', fit);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);

  var iframe = null;
  function ensureFrame() {
    if (iframe) return;
    iframe = document.createElement('iframe');
    var sep = baseUrl.indexOf('?') === -1 ? '?' : '&';
    iframe.src = baseUrl + sep + 'color=' + encodeURIComponent(color) + '&title=' + encodeURIComponent(title) + '&embedded=1';
    iframe.title = title;
    iframe.setAttribute('allow', 'clipboard-write');
    iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;background:#ffffff;';
    panel.appendChild(iframe);
  }

  var button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Open chat: ' + title);
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', panel.id);
  button.style.cssText =
    'width:60px;height:60px;border-radius:50%;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;' +
    'background:' + color + ';color:' + inkFor(color) + ';box-shadow:0 8px 20px -6px rgba(0,0,0,0.4);' +
    'transition:' + (reduceMotion ? 'none' : 'transform .2s ease-out') + ';';

  var chatIcon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  var closeIcon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
  button.innerHTML = chatIcon;
  button.addEventListener('mouseenter', function () { button.style.transform = 'scale(1.06)'; });
  button.addEventListener('mouseleave', function () { button.style.transform = 'scale(1)'; });

  var open = false;
  function setOpen(next) {
    open = next;
    if (open) ensureFrame();
    fit();
    panel.style.transition = reduceMotion ? 'none' : (open
      ? 'opacity .22s ease-out,transform .22s ease-out,visibility 0s'
      : 'opacity .22s ease-out,transform .22s ease-out,visibility 0s linear .22s');
    panel.style.visibility = open ? 'visible' : 'hidden';
    panel.style.opacity = open ? '1' : '0';
    panel.style.transform = open ? 'translateY(0)' : 'translateY(12px)';
    button.innerHTML = open ? closeIcon : chatIcon;
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    button.setAttribute('aria-label', (open ? 'Close chat: ' : 'Open chat: ') + title);
    button.style.display = open && sheet ? 'none' : 'flex';
    // A full-screen sheet should not let the page underneath scroll.
    if (open && sheet) { host.dataset.bodyOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden'; }
    else if (!open && host.dataset.bodyOverflow !== undefined) { document.body.style.overflow = host.dataset.bodyOverflow; delete host.dataset.bodyOverflow; }
    if (!open) button.focus();
  }

  // The chat's own close button (shown when embedded) asks this page to close it.
  window.addEventListener('message', function (e) {
    if (e.origin === origin && e.data && e.data.type === 'oracle-widget-close' && open) setOpen(false);
  });

  button.addEventListener('click', function () { setOpen(!open); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open) { setOpen(false); button.focus(); }
  });

  fit();
  host.appendChild(panel);
  host.appendChild(button);
  function mount() { document.body.appendChild(host); }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
