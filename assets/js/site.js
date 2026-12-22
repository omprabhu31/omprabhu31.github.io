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
  // Going back to light is instant and silent. The sound is made in start_sound.js.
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
    var lit = 0;
    timer = setTimeout(function next() {
      units[lit].classList.add('is-lit');
      lit += 1;
      if (sound) sound.light(lit);
      timer = lit < units.length
        ? setTimeout(next, STEP)
        : setTimeout(launch, HOLD_MIN + Math.random() * (HOLD_MAX - HOLD_MIN));
    }, STEP);
  }
  function launch() {
    if (sound) {
      sound.launch();
      soundEnd = setTimeout(silence, sound.LAUNCH_LENGTH * 1000 + 300);
    }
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
