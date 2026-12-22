// Header behaviour: the light/dark switch, the drop-down menus and the phone menu.
(function () {
  var root = document.documentElement;

  // Light/dark. The saved choice is applied early, in _includes/head.html; without one
  // the site follows the device setting.
  var toggle = document.querySelector('.theme-toggle');
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  function isDark() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches;
  }
  function syncToggle() {
    toggle.setAttribute('aria-pressed', String(isDark()));
  }
  function setTheme(theme) {
    root.dataset.theme = theme;
    // Storage can be blocked (e.g. private windows); the switch still works for this page.
    try { localStorage.setItem('theme', theme); } catch (e) {}
    syncToggle();
  }

  // Going dark runs a Formula 1 start: five red lights come on one by one (the timing is in
  // _header.scss), hold for a moment, then it's lights out. A second click skips the wait.
  var LIGHTS_OUT_AFTER = 1200; // ms: the fifth light comes on at 800
  var countdown = null;
  function lightsOut() {
    clearTimeout(countdown);
    countdown = null;
    toggle.classList.remove('is-starting');
    setTheme('dark');
  }
  toggle.addEventListener('click', function () {
    toggle.classList.remove('is-lighting');
    if (countdown) {
      lightsOut();
    } else if (isDark()) {
      toggle.classList.add('is-lighting');
      setTheme('light');
    } else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      lightsOut();
    } else {
      toggle.classList.add('is-starting');
      countdown = setTimeout(lightsOut, LIGHTS_OUT_AFTER);
    }
  });
  systemDark.addEventListener('change', syncToggle);
  syncToggle();

  // Menus: a button with aria-expanded shows whatever comes right after it (see _header.scss).
  var header = document.querySelector('.site-header');
  var menuButton = header.querySelector('.menu-button');
  var groupButtons = Array.prototype.slice.call(header.querySelectorAll('.nav-group > button'));

  function setOpen(button, open) { button.setAttribute('aria-expanded', String(open)); }
  function isOpen(button) { return button.getAttribute('aria-expanded') === 'true'; }
  function closeGroups(except) {
    groupButtons.forEach(function (b) { if (b !== except) setOpen(b, false); });
  }

  menuButton.addEventListener('click', function () { setOpen(menuButton, !isOpen(menuButton)); });
  groupButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      closeGroups(button);
      setOpen(button, !isOpen(button));
    });
    button.parentNode.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !button.parentNode.contains(e.relatedTarget)) setOpen(button, false);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-group')) closeGroups();
    if (!header.contains(e.target)) setOpen(menuButton, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openButton = groupButtons.filter(isOpen)[0] || (isOpen(menuButton) ? menuButton : null);
    if (openButton) { setOpen(openButton, false); openButton.focus(); }
  });
})();
