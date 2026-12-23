// Sound for the Formula 1 start (assets/js/site.js): a standing start. Cars wait on the grid while
// the lights come on, then pull away at lights out. Each pair of lights has a soft thump and tone,
// like the TV coverage.
// F1 doesn't allow its audio to be copied, so there are no recordings here. It's all generated with
// the Web Audio API, following revs, pitches and timings measured from real starts.
// Visitors who click the switch aren't expecting a sound, so it fades in and stays fairly quiet.
//
// createStartSound(ctx) starts the engines and returns { light, launch, stop, LAUNCH_LENGTH }.
// Times are in seconds on ctx's clock.
window.createStartSound = function (ctx) {
  var VOLUME = 0.3;
  var FADE_IN = 2.5;
  var LAUNCH_LENGTH = 4.5;

  // Engine pitch, as cylinder firings per second. A V6 fires three times per turn, so revs = pitch * 20
  var WAITING = 485, READY = 550, RELEASE = 205;
  var CARS = [ // the first car leaves exactly at lights out, the rest just after; pan is left (-1) to right (1)
    { tune: 1.00, level: 1.00, pan: -0.1, delay: 0.00 },
    { tune: 1.03, level: 0.45, pan: 0.55, delay: 0.04 },
    { tune: 0.97, level: 0.40, pan: -0.6, delay: 0.09 },
    { tune: 1.015, level: 0.30, pan: 0.3, delay: 0.14 }
  ];

  // How loud each part of the engine note is, in dB, at 1/6, 2/6, 3/6... of the firing pitch: held on
  // the grid, then pulling away
  var GRID_NOTE = [-25, -23, -2, -18, -24, -14, -20, -14, 0, -5, -18, -11, -16, -25, -26, -27, -34, -30, -20, -32,
    -25, -21, -24, -26, -28, -34, -36, -29, -28, -28];
  var PULL_NOTE = [-31, -22, -4, -14, -24, -3, -19, -17, 0, -15, -19, -9, -16, -17, -2, -19, -22, -12, -21, -25,
    -18, -25, -26, -20, -29, -28, -24, -30, -32, -30];

  var begin = ctx.currentTime;
  var out = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
  out.gain.value = VOLUME;
  out.connect(limiter);
  limiter.connect(ctx.destination);

  function noise(seconds, shape) {
    var buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate), data = buffer.getChannelData(0);
    for (var i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (shape ? shape(i / data.length) : 1);
    return buffer;
  }
  var hissing = noise(2);

  var sources = [];
  function start(source, when) { source.start(when); sources.push(source); return source; }
  function gain(value) { var g = ctx.createGain(); g.gain.value = value; return g; }
  function filter(type, frequency) {
    var f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    return f;
  }
  function hiss() {
    var source = ctx.createBufferSource();
    source.buffer = hissing;
    source.loop = true;
    source.loopStart = Math.random(); // so the cars don't all wobble together
    return start(source, begin);
  }
  // Glide on from wherever the value is now
  function glide(param, value, when, time) { param.setTargetAtTime(value, when, time); }

  // All engines go through one fade, a filter that muffles them at a distance, and a little echo
  // off the grandstands
  var engines = gain(0), distance = filter('lowpass', 500), echo = ctx.createConvolver();
  echo.buffer = noise(0.9, function (t) { return Math.pow(1 - t, 4); });
  engines.connect(distance).connect(out);
  distance.connect(echo).connect(gain(0.35)).connect(out);
  engines.gain.setValueAtTime(0, begin);
  engines.gain.linearRampToValueAtTime(0.3, begin + FADE_IN);
  distance.frequency.setValueAtTime(500, begin);
  distance.frequency.exponentialRampToValueAtTime(3500, begin + FADE_IN);

  function wave(levels) {
    var real = new Float32Array(levels.length + 1), imag = new Float32Array(levels.length + 1);
    levels.forEach(function (db, k) {
      var size = Math.pow(10, db / 20), phase = 2.4 * (k + 1) * (k + 1); // scattered, so it isn't one sharp buzz
      real[k + 1] = size * Math.cos(phase);
      imag[k + 1] = size * Math.sin(phase);
    });
    return ctx.createPeriodicWave(real, imag);
  }
  var gridWave = wave(GRID_NOTE), pullWave = wave(PULL_NOTE);

  var cars = CARS.map(function (car) {
    var pitch = ctx.createConstantSource(), level = gain(car.level), pan = ctx.createStereoPanner();
    pitch.offset.value = WAITING * car.tune;
    start(pitch, begin);
    // It never runs perfectly evenly: a slow wander and a fast flutter
    [[3, 70], [40, 45]].forEach(function (wobble) {
      hiss().connect(filter('lowpass', wobble[0])).connect(gain(wobble[1])).connect(pitch.offset);
    });
    function note(shape, volume) {
      var osc = ctx.createOscillator(), mix = gain(volume);
      osc.setPeriodicWave(shape);
      osc.frequency.value = 0;
      pitch.connect(gain(1 / 6)).connect(osc.frequency);
      osc.connect(mix).connect(level);
      start(osc, begin);
      return mix.gain;
    }
    pan.pan.value = car.pan;
    level.connect(pan).connect(engines);
    return { tune: car.tune, delay: car.delay, pitch: pitch.offset, grid: note(gridWave, 1), pull: note(pullWave, 0) };
  });
  var roar = gain(0.36); // exhaust and air
  hiss().connect(filter('highpass', 400)).connect(roar).connect(engines);

  function tone(frequency, when, length) {
    var osc = ctx.createOscillator(), level = gain(0);
    osc.frequency.setValueAtTime(frequency, when);
    level.gain.setValueAtTime(0, when);
    osc.connect(level).connect(out);
    start(osc, when).stop(when + length);
    return { pitch: osc.frequency, level: level.gain };
  }

  return {
    LAUNCH_LENGTH: LAUNCH_LENGTH,

    // n is 1 to 5
    light: function (n, when) {
      when = when || ctx.currentTime;
      var size = Math.min(1, 0.4 + 0.2 * n) * 0.5, length = 0.34; // the first two are softer

      var thump = tone(110, when, length);
      glide(thump.pitch, 53, when, 0.035);
      thump.level.linearRampToValueAtTime(0.42 * size, when + 0.015);
      thump.level.setValueAtTime(0.42 * size, when + length - 0.05);
      thump.level.linearRampToValueAtTime(0, when + length);

      // A 494 Hz tone and its overtones. Phones can't play the thump, so this is what they get.
      [0.38, 0.045, 0.035, 0.02, 0.015].forEach(function (loudness, k) {
        var part = tone(494 * (k + 1), when, length);
        part.level.linearRampToValueAtTime(loudness * size, when + 0.015);
        glide(part.level, 0, when + 0.13, 0.025);
      });

      if (n === 3) cars.forEach(function (car) { glide(car.pitch, READY * car.tune, when + car.delay, 0.35); });
    },

    // Lights out: the clutch bites and pulls the revs right down, then they climb through the gears
    // as the cars disappear up the road
    launch: function (when) {
      when = when || ctx.currentTime;
      cars.forEach(function (car) {
        var t = when + car.delay;
        glide(car.pitch, RELEASE * car.tune, t, 0.045);
        glide(car.grid, 0, t, 0.04);
        glide(car.pull, 1, t, 0.04);
        glide(car.pitch, 700 * car.tune, t + 0.15, 1.9);
        [1.75, 2.5, 3.25].forEach(function (shift) {
          glide(car.pitch, 442 * car.tune, t + shift, 0.015);
          glide(car.pitch, 640 * car.tune, t + shift + 0.07, 1.4);
        });
      });
      engines.gain.cancelScheduledValues(when);
      glide(engines.gain, 0.525, when, 0.05);
      glide(roar.gain, 0.6, when, 0.05);
      glide(distance.frequency, 6000, when, 0.05);
      glide(distance.frequency, 700, when + 1.6, 0.9);
      glide(engines.gain, 0, when + 1.6, 0.75);
      this.stop(when + LAUNCH_LENGTH);
    },

    // Fade out quickly and end everything
    stop: function (when) {
      when = when || ctx.currentTime;
      glide(out.gain, 0, when, 0.03);
      sources.forEach(function (source) { try { source.stop(when + 0.2); } catch (e) {} });
      sources = [];
    }
  };
};
