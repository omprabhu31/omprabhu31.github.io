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
  // A car waits under the lights and races off with them. Using the switch again, or pressing Escape,
  // skips to the end without the engines or the car launching.
  // Going back to light has no lights or sound. Either way, the colours fade (_sass/base/_global.scss).
  // The sound is made in start_sound.js.
  var STEP = 700, HOLD_MIN = 500, HOLD_MAX = 1500; // ms
  var gantry = null, units = [], timer = null, retract = null;
  var track = null, clearTrack = null;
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
  // Tyre smoke: a cloud pouring off the back tyre on the grid, and a trail left behind at the launch
  function smoke(where) {
    var puffs = '', i;
    for (i = 0; where === 'grid' && i < 18; i++) {
      puffs += '<i style="--delay:' + (-i * 1.3 / 18).toFixed(2) + 's;--x:' + (-2.5 - i * 5 % 18 * 0.5).toFixed(1) +
        'rem;--y:' + (-0.4 - i * 7 % 18 * 0.22).toFixed(1) + 'rem"></i>';
    }
    for (i = 0; where === 'launch' && i < 10; i++) { // timed to appear as the back tyre passes
      puffs += '<i style="--at:' + i * 4 + 'vw;--delay:' + (0.18 * Math.sqrt(i)).toFixed(2) + 's;--x:' + (-3 + i % 3) +
        'rem;--y:' + (-1.2 - i * 7 % 5 * 0.5).toFixed(1) + 'rem;--thick:' + (0.95 - i * 0.07).toFixed(2) + ';--grow:1.5"></i>';
    }
    return '<div class="start-smoke start-smoke--' + where + '">' + puffs + '</div>';
  }
  function buildCar() {
    track = document.createElement('div');
    track.className = 'start-track';
    track.setAttribute('aria-hidden', 'true');
    track.innerHTML = smoke('launch') + '<div class="start-car">' + // side view, facing right
      '<svg viewBox="0 0 300 76">' +
      '<ellipse class="start-car__shadow" cx="150" cy="72" rx="146" ry="3.5"/>' +
      '<g class="start-car__chassis">' +
      '<path class="start-car__carbon" d="M34 38l12 14h-7L27 38zM78 62h146l6 5H72z"/>' +
      '<path class="start-car__carbon" d="M150 34a8 8 0 0 1 16 0z"/>' +
      '<path class="start-car__helmet" d="M150 32a8.5 8.5 0 0 1 17 0l-1 4h-15z"/><path class="start-car__carbon" d="M159 27.5h7.300l.7 4.5h-8z"/>' +
      '<path class="start-car__body" d="M36 47C62 41 92 20 118 13q9-2 12 5l5 15 45 2c34 3 76 16 104 26q5 3 0 4H80C66 65 48 58 36 53z"/>' +
      '<path class="start-car__shade" d="M98 41c20-5 46-5 66-1 10 3 15 12 20 25H88c-6-8-2-20 10-24z"/>' +
      '<path class="start-car__accent" d="M184 41c32 3 68 12 92 20l-46-6c-18-3-34-8-46-14zM52 45C76 38 96 23 117 17l3 5C100 27 82 40 60 48z"/>' +
      '<path class="start-car__carbon" d="M120 13q8-2 10 5l1 5h-9z"/>' +
      '<path class="start-car__halo" d="M146 33c4-15 24-17 40 2M171 22l3 12"/>' +
      '<path class="start-car__body" d="M8 14h27q3 0 3 3v19q0 3-3 3H14q-3 0-4-3z"/><path class="start-car__accent" d="M8 14h27q3 0 3 3v3H8.8z"/>' +
      '<path class="start-car__carbon" d="M254 64h40q4 0 4 4v2h-44z"/><path class="start-car__accent" d="M282 56h12q4 0 4 4v8h-12z"/>' +
      '</g>' +
      '<g class="start-car__wheel start-car__wheel--back"><circle class="start-car__tyre" cx="58" cy="55" r="17"/><circle class="start-car__band" cx="58" cy="55" r="12.8"/><circle class="start-car__rim" cx="58" cy="55" r="9"/><path class="start-car__spokes" d="M58 46v18M49 55h18M51.6 48.6l12.8 12.8M51.6 61.4l12.8-12.8"/></g>' +
      '<g class="start-car__wheel"><circle class="start-car__tyre" cx="234" cy="55" r="17"/><circle class="start-car__band" cx="234" cy="55" r="12.8"/><circle class="start-car__rim" cx="234" cy="55" r="9"/><path class="start-car__spokes" d="M234 46v18M225 55h18M227.6 48.6l12.8 12.8M227.6 61.4l12.8-12.8"/></g>' +
      '</svg>' + '</div>' + smoke('grid');
    document.body.appendChild(track);
  }
  function rev(level) { track.style.setProperty('--rev', level); }
  function carWaits() {
    if (!track) buildCar();
    clearTimeout(clearTrack);
    track.className = 'start-track'; // back to the left, even if it was still racing away
    rev(1);
    track.getBoundingClientRect();
    track.classList.add('is-ready');
  }
  function carLeaves(how, time) {
    track.classList.add(how);
    if (how === 'is-racing') track.classList.remove('is-ready');
    clearTrack = setTimeout(function () { track.className = 'start-track'; }, time);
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
    carWaits();
    var lit = 0, first = performance.now() + STEP, playing = sound;
    // Not lined up straight away, as the sound's clock is uneven while it is starting
    setTimeout(function () { if (sound && sound === playing) sound.light(1, heardAt(first)); }, STEP - 300);
    timer = setTimeout(function next() {
      units[lit].classList.add('is-lit');
      lit += 1;
      rev(lit + 1);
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
    carLeaves('is-racing', 1900);
  }
  function skip() {
    silence();
    lightsOut();
    carLeaves('is-leaving', 300);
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
