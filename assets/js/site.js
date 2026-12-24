// Header behaviour: the light/dark switch, the drop-down menus, the phone menu and showing it on scrolling up.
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
    for (i = 0; where === 'grid' && i < 22; i++) {
      puffs += '<i style="--delay:' + (-i * 1.3 / 22).toFixed(2) + 's;--x:' + (-2.5 - i * 5 % 22 * 0.5).toFixed(1) +
        'rem;--y:' + (-0.4 - i * 7 % 22 * 0.2).toFixed(1) + 'rem"></i>';
    }
    for (i = 0; where === 'launch' && i < 12; i++) { // timed to appear as the back tyre passes
      puffs += '<i style="--at:' + i * 4 + 'vw;--delay:' + (0.18 * Math.sqrt(i)).toFixed(2) + 's;--x:' + (-3 + i % 3) +
        'rem;--y:' + (-1.2 - i * 7 % 5 * 0.5).toFixed(1) + 'rem;--thick:' + (1 - i * 0.05).toFixed(2) + ';--grow:1.6"></i>';
    }
    return '<div class="start-smoke start-smoke--' + where + '">' + puffs + '</div>';
  }
  function wheel(x, extra) { // drawn around its own middle, so that it spins without wobbling
    return '<g class="start-car__wheel' + extra + '"><g transform="translate(' + x + ' 54.5)">' +
      '<circle class="start-car__tyre" r="17.5"/><circle class="start-car__band" r="13.6"/><circle class="start-car__rim" r="10.4"/>' +
      '<path class="start-car__spokes" d="M0-9.5v19M-9.5 0h19M-6.7-6.7L6.7 6.7M-6.7 6.7L6.7-6.7"/><circle class="start-car__hub" r="2.6"/></g></g>';
  }
  // One of these is picked for each start; their colours are in _sass/base/_variables.scss
  var CARS = [['ferrari', '14'], ['red-bull', '33'], ['mercedes', '44'], ['mclaren', '27']];
  var DIGITS = { // drawn as lines, 6 wide and 10 tall
    1: 'M1 2.2L4 0V10',
    2: 'M.3 2.6C.6-.8 6-.8 5.8 2.8 5.7 5 2.5 7 .2 10H6',
    3: 'M.4 1.2C2-.6 5.8-.2 5.6 2.6 5.5 4.4 4 4.8 2.4 4.8 4.4 4.8 6 5.6 6 7.4 5.9 10.4 1.8 10.8 0 8.6',
    4: 'M4.4 10V0L0 7H6.2',
    7: 'M0 0H6L2.2 10'
  };
  var car = null;
  function pickCar() {
    var others = CARS.filter(function (c) { return c !== car; }); // never the same one twice in a row
    car = others[Math.floor(Math.random() * others.length)];
    track.querySelector('.start-car').className = 'start-car start-car--' + car[0];
    track.querySelectorAll('.start-car__number path').forEach(function (path, i) {
      path.setAttribute('d', DIGITS[car[1][i]]);
    });
  }
  function buildCar() {
    track = document.createElement('div');
    track.className = 'start-track';
    track.setAttribute('aria-hidden', 'true');
    track.innerHTML = smoke('launch') + '<div class="start-car">' + // side view, facing right
      '<svg viewBox="0 0 300 76">' +
      '<ellipse class="start-car__shadow" cx="154" cy="72" rx="142" ry="3.5"/>' +
      '<g class="start-car__chassis">' +
      // Floor, diffuser and the dark lower half of the chassis
      '<path class="start-car__carbon" d="M66 48L84 48 172 47 242 50 290 59 252 61 212 59 209 69H92Q78 68 66 60z"/>' +
      '<path class="start-car__edge" d="M97 65.5H207M181 53l-4 10M190 53l-4 10M199 54l-4 9"/>' +
      // Rear wing
      '<path class="start-car__carbon" d="M22 21h33q2 0 2 2v7l-5 3v24H40L36 45H20V23q0-2 2-2z"/><path class="start-car__edge" d="M22 27.5h33M37 45l12-9"/><path class="start-car__trim" d="M20 41h17l1.5 4H20z"/>' +
      // Driver, behind the cockpit side
      '<path class="start-car__carbon" d="M146 35q1-7 8-7.5l2 8z"/><path class="start-car__helmet" d="M152.5 33a8.3 8.3 0 0 1 16.5 0l-1 4h-15z"/><path class="start-car__carbon" d="M161 28.5h7.200l.8 4.5h-8z"/>' +
      // Engine cover, with the camera on top of the air intake
      '<path class="start-car__carbon" d="M131 11.5h9q1.5 0 1.5 1.5v2h-10.5zM135 14h3v5h-3zM138 17.5h5q3.5 7 4 16.5H138z"/><path class="start-car__accent" d="M64 40C65 31 72 27 84 25 104 22 122 22 131 17q5-1.5 10 .5 2.5 6 3 14.5L150 37 130 47z"/><path class="start-car__spine" d="M64 38C66 31 72 27 84 25 104 22 122 22 131 17q5-1.5 9 .5"/><path class="start-car__fold" d="M122 27q9-1 15-4"/>' +
      // Side and nose, with a coloured nose tip and a stripe along the bottom
      '<path class="start-car__body" d="M62 37.5C76 34 90 35 102 40 118 46 130 43 143 34.5Q147 32.5 152 33.5L188 35C214 36.5 236 40 254 45 272 50 285 54.5 293 60 278 59.5 258 56 242 53.5L186 50.5 179 50C174 51 173 60 162 60.5H104C88 60 82 49 62 46z"/>' +
      '<path class="start-car__shade" d="M179 50C174 51 173 60 162 60.5H104C96 60 90 57 84.5 53.5 110 57.5 150 56 166 48.5zM179 50L186 50.5 242 53.5C258 56 278 59.5 293 60 276 54 250 50.5 232 49 212 47.5 196 47.5 181 46.5z"/>' +
      '<path class="start-car__carbon" d="M165 41.5Q174 39.5 181 40.5 183.5 45 179 50 174 49.5 171.5 46.5 169.5 43 165 41.5z"/><path class="start-car__shine" d="M106 44.5Q128 48.5 148 38.5M200 39Q210 39.5 219 41.200"/>' +
      '<path class="start-car__nose" d="M246 42.7L254 45C272 50 285 54.5 293 60 278 59.5 258 56 242 53.5z"/><path class="start-car__stripe" d="M79 48.5C87 53.5 96 55.8 108 56 131 56.3 150 54.5 164 49"/>' +
      // Number, filled in by pickCar
      '<g class="start-car__number" transform="translate(89 26.2) skewX(-11)"><path/><path transform="translate(9)"/></g>' +
      // Halo and mirror
      '<path class="start-car__halo" d="M146 32C152 25.5 163 23.5 174 25.5 183 27.5 190 31.5 196 36.5M179 27.5l3.5 8"/><path class="start-car__trim" d="M187 28.5h6q1.5 0 1.5 1.5v2.5H188z"/>' +
      // Front wing
      '<path class="start-car__carbon" d="M250 61L293 58.5Q298 61 298 65V70H254z"/><path class="start-car__trim" d="M279 60.5L293 58.5Q298 61 298 65V67z"/><path class="start-car__edge" d="M254 66H290"/>' +
      '</g>' + wheel(58, ' start-car__wheel--back') + wheel(234, '') +
      '</svg>' + '</div>' + smoke('grid');
    document.body.appendChild(track);
    var backdrop = document.createElement('div'); // shown by is-starting, below
    backdrop.className = 'start-backdrop';
    document.body.appendChild(backdrop);
    track.getBoundingClientRect(); // place both first, so the car rolls in and the backdrop fades in
  }
  function rev(level) { track.style.setProperty('--rev', level); }
  function carWaits() {
    if (!track) buildCar();
    pickCar();
    clearTimeout(clearTrack);
    track.className = 'start-track'; // back to the left, even if it was still racing away
    rev(1);
    track.getBoundingClientRect();
    track.classList.add('is-ready');
    root.classList.add('is-starting'); // the page dims
  }
  function carLeaves(how, time) {
    track.classList.add(how);
    root.classList.remove('is-starting');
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

  // Further down the page, scrolling up brings the header back and scrolling down puts it away.
  // Near the top it is just part of the page. Styles: is-pinned and is-away in _header.scss.
  var MIN_SCROLL = 8; // px, so that a shaky finger doesn't set it off
  var lastY = 0, turnedAt = 0, goingUp = false;

  function menuOpen() { return isOpen(menuButton) || groupButtons.some(isOpen); }
  function inUse() { return menuOpen() || !!header.querySelector(':focus-visible'); }
  function pin() { // out of sight, ready to slide in
    header.style.transition = 'none';
    header.classList.add('is-pinned', 'is-away');
    header.getBoundingClientRect();
    header.style.transition = '';
  }
  function onScroll() {
    // Phones bounce past both ends of the page, which isn't the reader changing direction
    var y = Math.max(0, Math.min(window.scrollY, root.scrollHeight - window.innerHeight));
    if (y !== lastY && y < lastY !== goingUp) {
      goingUp = y < lastY;
      turnedAt = lastY;
    }
    lastY = y;
    if (y === 0) header.classList.remove('is-pinned', 'is-away');
    else if (!header.classList.contains('is-pinned')) { if (y > header.offsetHeight && !menuOpen()) pin(); }
    else if (Math.abs(y - turnedAt) >= MIN_SCROLL && (goingUp || !inUse())) header.classList.toggle('is-away', !goingUp);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  header.addEventListener('focusin', function () { header.classList.remove('is-away'); }); // reached with the keyboard
  onScroll(); // the page can load already scrolled
})();
