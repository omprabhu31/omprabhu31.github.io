// Header behaviour: the light/dark switch, the drop-down menus and the phone menu.
(function () {
  var root = document.documentElement;

  // Light/dark. Everyone starts in light mode. A saved choice is applied early, in _includes/head.html.
  var toggle = document.querySelector('.theme-toggle');

  function isDark() {
    return root.dataset.theme === 'dark';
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

  // Going dark plays a Formula 1 start, in the order of the FIA's procedure: all lights off, one more
  // pair of reds at a time, a random hold, then lights out. The real one takes 1 second
  // per pair and holds for 0.2 to 3 seconds; this is a little quicker, with a hold that varies less.
  // Using the switch again, or pressing Escape, skips to the end without the engines launching.
  // Going back to light has no lights or sound. Either way, the colours fade (_sass/base/_global.scss).
  // The sound is made in start_sound.js.
  var STEP = 700, HOLD_MIN = 500, HOLD_MAX = 1500; // ms
  var gantry = null, units = [], timer = null, retract = null;
  var audio = null, sound = null, soundEnd = null;

  function buildGantry() {
    var unit = '<span class="start-gantry__unit"><i></i><i></i><i></i><i></i></span>';
    gantry = document.createElement('div');
    gantry.className = 'start-gantry';
    gantry.setAttribute('aria-hidden', 'true');
    gantry.innerHTML = '<div class="start-gantry__pole"></div><div class="start-gantry__units">' + unit.repeat(5) + '</div>';
    document.body.appendChild(gantry);
    units = Array.prototype.slice.call(gantry.querySelectorAll('.start-gantry__unit'));
    gantry.getBoundingClientRect(); // place it off screen first, so it slides in
  }
  function startSound() {
    silence();
    // The start must still work where sound is missing or blocked
    try {
      audio = new AudioContext(); // browsers only allow sound that follows a click, as this does
      audio.resume();
      sound = window.createStartSound(audio);
    } catch (e) { sound = null; }
  }
  // When to play something, on the sound's own clock, so that it is heard at `due` (a performance.now()
  // time). Speakers lag a little and Bluetooth ones a lot, so sounds are lined up ahead of the lights.
  function heardAt(due) {
    var lag = audio.outputLatency || audio.baseLatency || 0;
    return Math.max(audio.currentTime, audio.currentTime + (due - performance.now()) / 1000 - lag);
  }
  function silence() {
    clearTimeout(soundEnd);
    if (sound) sound.stop();
    var old = audio;
    audio = sound = null;
    if (old) setTimeout(function () { old.close(); }, 300); // after the short fade
  }
  function startSequence() {
    if (!gantry) buildGantry();
    startSound();
    clearTimeout(retract);
    gantry.classList.add('is-down');
    var lit = 0, first = performance.now() + STEP, playing = sound;
    // Not lined up straight away, as the sound's clock is uneven while it is starting
    setTimeout(function () { if (sound && sound === playing) sound.light(1, heardAt(first)); }, STEP - 300);
    timer = setTimeout(function next() {
      units[lit].classList.add('is-lit');
      lit += 1;
      var last = lit === units.length;
      var wait = last ? HOLD_MIN + Math.random() * (HOLD_MAX - HOLD_MIN) : STEP;
      var when = sound && heardAt(performance.now() + wait);
      if (sound && last) sound.launch(when);
      else if (sound) sound.light(lit + 1, when);
      timer = setTimeout(last ? launch : next, wait);
    }, STEP);
  }
  function launch() {
    if (sound) soundEnd = setTimeout(silence, sound.LAUNCH_LENGTH * 1000 + 300);
    lightsOut();
  }
  function skip() {
    silence();
    lightsOut();
  }
  function lightsOut() {
    clearTimeout(timer);
    timer = null;
    units.forEach(function (unit) { unit.classList.remove('is-lit'); });
    setTheme('dark');
    retract = setTimeout(function () { gantry.classList.remove('is-down'); }, 700);
  }
  toggle.addEventListener('click', function () {
    if (timer) skip();
    else if (isDark()) { silence(); setTheme('light'); }
    else if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setTheme('dark');
    else startSequence();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (timer) skip(); else silence(); } });
  // Following a link halfway through still counts as choosing dark
  window.addEventListener('pagehide', function () { if (timer) skip(); else silence(); });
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

  // With a mouse, groups also open on hover. The short waits stop them flashing open as the mouse
  // passes by, or closing when it slips off for a moment. The mouse only closes what it opened, and
  // never takes a menu away while the keyboard is on one of its links.
  var OPEN_WAIT = 60, CLOSE_WAIT = 200; // ms
  var hovered = null, openedByMouse = null, hoverTimer = null;

  function keyboardMenu() {
    var links = document.activeElement.closest('.nav-group__links');
    return links && links.previousElementSibling;
  }

  groupButtons.forEach(function (button) {
    var group = button.parentNode;
    group.addEventListener('pointerenter', function (e) {
      // On phones the groups are always open inside the Menu panel
      if (e.pointerType !== 'mouse' || menuButton.offsetParent) return;
      hovered = button;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        var inUse = keyboardMenu();
        if (isOpen(button) || (inUse && inUse !== button)) return;
        closeGroups(button);
        setOpen(button, true);
        openedByMouse = button;
      }, OPEN_WAIT);
    });
    group.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse' || hovered !== button) return;
      hovered = null;
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function () {
        if (openedByMouse && openedByMouse !== keyboardMenu()) setOpen(openedByMouse, false);
        openedByMouse = null;
      }, CLOSE_WAIT);
    });
    button.addEventListener('click', function (e) {
      clearTimeout(hoverTimer);
      closeGroups(button);
      // Hovering has already opened it, so a mouse click shouldn't shut it again. Keyboard "clicks" have detail 0.
      var byMouse = hovered === button && e.detail > 0;
      setOpen(button, byMouse || !isOpen(button));
      openedByMouse = byMouse ? button : null;
    });
    group.addEventListener('focusout', function (e) {
      if (hovered !== button && e.relatedTarget && !group.contains(e.relatedTarget)) setOpen(button, false);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-group')) closeGroups();
    if (!header.contains(e.target)) setOpen(menuButton, false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openButton = groupButtons.filter(isOpen)[0] || (isOpen(menuButton) ? menuButton : null);
    clearTimeout(hoverTimer);
    if (!openButton) return;
    // Don't pull the keyboard here from elsewhere just because the mouse was over a menu
    if (openButton.parentNode.contains(document.activeElement)) openButton.focus();
    setOpen(openButton, false);
  });
})();
