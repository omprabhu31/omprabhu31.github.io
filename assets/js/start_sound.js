// Sound for the Formula 1 start (assets/js/site.js): a car fires up and idles while the lights come
// on, revs up for the last two, and pulls away at lights out. Each pair of lights has a thump and a
// tone, like the TV coverage. F1 doesn't allow its audio to be copied, so there are no recordings
// here: everything is generated with the Web Audio API, tuned to match measured pitches and timings.
//
// createStartSound(ctx) starts the engine and returns { light, launch, stop }.
// Times are in seconds on ctx's clock.
window.createStartSound = function (ctx) {
  var VOLUME = 0.4;
  // Engine pitch, as cylinder firings per second. A V6 fires three times per turn, so revs = pitch * 20:
  // it idles near 6,000 rpm and launches near 11,500
  var IDLE = 293, LAUNCH = 575, LIMIT = 600, AFTER_SHIFT = 490;
  var LAUNCH_LENGTH = 3;

  // How loud each part of the engine note is, in dB, at 1/6, 2/6, 3/6... of the firing pitch.
  // The parts between the firings are what make it growl rather than hum.
  var IDLE_NOTE = [-23, -14, -9, -11, -18, 0, -12, -14, -15, -19, -19, -14, -16, -12, -16, -17, -19, -18, -20, -19,
    -16, -12, -10, -18, -15, -12, -16, -17, -14, -16, -15, -16, -20, -19, -18, -23, -26, -24, -25, -27];
  var LAUNCH_NOTE = [-20, -12, -12, -10, -23, 0, -19, -11, -12, -9, -4, -4, -5, -12, -4, -13, -10, -24, -20, -27,
    -21, -26, -25, -12, -17, -22, -18, -7, -18, -7, -17, -26, -19, -12, -29, -16, -23, -32, -22, -18];

  var begin = ctx.currentTime;
  var out = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
  out.gain.value = VOLUME;
  out.connect(limiter);
  limiter.connect(ctx.destination);

  var noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  var samples = noise.getChannelData(0);
  for (var i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  var sources = [];
  function start(source, when) { source.start(when); sources.push(source); return source; }
  function gain(value) { var g = ctx.createGain(); g.gain.value = value; return g; }
  function filter(type, frequency, q) {
    var f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    if (q) f.Q.value = q;
    return f;
  }
  function hiss(when) {
    var source = ctx.createBufferSource();
    source.buffer = noise;
    source.loop = true;
    return start(source, when);
  }
  // Glide on from wherever the value is now
  function glide(param, value, when, time) { param.setTargetAtTime(value, when, time); }

  // --- Engine ---
  var pitch = ctx.createConstantSource(); // drives every part of the engine together
  pitch.offset.value = 90;
  start(pitch, begin);
  // It never runs perfectly evenly: a slow wander and a fast flutter
  [[4, 60], [40, 45]].forEach(function (wobble) {
    hiss(begin).connect(filter('lowpass', wobble[0])).connect(gain(wobble[1])).connect(pitch.offset);
  });

  var engine = gain(0), tone = filter('lowpass', 1500), pan = ctx.createStereoPanner();
  engine.connect(tone).connect(pan).connect(out);

  function note(levels, volume) {
    var real = new Float32Array(levels.length + 1), imag = new Float32Array(levels.length + 1);
    levels.forEach(function (db, k) {
      var size = Math.pow(10, db / 20), phase = 2.4 * (k + 1) * (k + 1); // scattered, so it isn't one sharp buzz
      real[k + 1] = size * Math.cos(phase);
      imag[k + 1] = size * Math.sin(phase);
    });
    var osc = ctx.createOscillator(), level = gain(volume);
    osc.setPeriodicWave(ctx.createPeriodicWave(real, imag));
    osc.frequency.value = 0;
    pitch.connect(gain(1 / 6)).connect(osc.frequency);
    osc.connect(level).connect(engine);
    start(osc, begin);
    return level.gain;
  }
  var idleNote = note(IDLE_NOTE, 1), launchNote = note(LAUNCH_NOTE, 0);
  hiss(begin).connect(filter('highpass', 500)).connect(gain(0.3)).connect(engine); // exhaust roar and air

  // Firing up: the starter spins it over, it catches with a flare of revs, then settles
  var starter = ctx.createOscillator(), whirr = gain(0);
  starter.type = 'sawtooth';
  starter.frequency.setValueAtTime(110, begin);
  starter.frequency.linearRampToValueAtTime(260, begin + 0.3);
  whirr.gain.setValueAtTime(0, begin);
  whirr.gain.linearRampToValueAtTime(0.4, begin + 0.05);
  glide(whirr.gain, 0, begin + 0.26, 0.03);
  starter.connect(filter('bandpass', 900, 0.8)).connect(whirr).connect(out);
  start(starter, begin);
  glide(engine.gain, 0.95, begin + 0.2, 0.03);
  glide(pitch.offset, 430, begin + 0.2, 0.06);
  glide(tone.frequency, 5000, begin + 0.2, 0.05);
  glide(pitch.offset, IDLE, begin + 0.42, 0.1);
  glide(engine.gain, 0.55, begin + 0.45, 0.12);
  glide(tone.frequency, 4500, begin + 0.45, 0.15);

  return {
    // n is 1 to 5: a thump and a tone. The car revs up from the fourth.
    light: function (n, when) {
      when = when || ctx.currentTime;
      var end = when + 0.34;

      var thump = ctx.createOscillator(), low = gain(0);
      thump.frequency.setValueAtTime(110, when);
      glide(thump.frequency, 53, when, 0.035);
      low.gain.setValueAtTime(0, when);
      low.gain.linearRampToValueAtTime(0.42, when + 0.01);
      low.gain.setValueAtTime(0.42, end - 0.03);
      low.gain.linearRampToValueAtTime(0, end);
      thump.connect(low).connect(out);
      start(thump, when).stop(end);

      // Its overtones, mostly the odd ones, let it cut through on phones, which can't play the thump
      [[1, 0.38], [2, 0.045], [3, 0.035], [4, 0.02], [5, 0.015], [6, 0.015]].forEach(function (part) {
        var osc = ctx.createOscillator(), env = gain(0);
        osc.frequency.value = 494 * part[0];
        env.gain.setValueAtTime(0, when);
        env.gain.linearRampToValueAtTime(part[1], when + 0.006);
        glide(env.gain, 0, when + 0.13, 0.025);
        osc.connect(env).connect(out);
        start(osc, when).stop(end);
      });

      var knock = gain(0);
      knock.gain.setValueAtTime(0.4, when);
      glide(knock.gain, 0, when + 0.01, 0.02);
      hiss(when).connect(filter('lowpass', 900)).connect(knock).connect(out);

      if (n !== 4) return;
      var t = when + 0.1;
      glide(pitch.offset, LAUNCH, t, 0.18);
      glide(tone.frequency, 9000, t, 0.15);
      glide(engine.gain, 0.8, t, 0.15);
      glide(idleNote, 0, t, 0.12);
      glide(launchNote, 1, t, 0.12);
      glide(pitch.offset, LAUNCH + 15, t + 1, 1); // the revs creep up while it waits
    },

    // Lights out: the revs dip as the clutch bites, then climb through the gears into the distance
    launch: function (when) {
      when = when || ctx.currentTime;
      pitch.offset.cancelScheduledValues(when);
      glide(pitch.offset, 545, when, 0.06);
      glide(engine.gain, 1.3, when, 0.05);
      glide(pitch.offset, LIMIT, when + 0.35, 0.25);
      [1.25, 1.95, 2.6].forEach(function (shift) {
        glide(pitch.offset, AFTER_SHIFT, when + shift, 0.015);
        glide(pitch.offset, LIMIT, when + shift + 0.06, 0.25);
      });
      glide(pan.pan, 0.6, when + 0.5, 0.8);
      glide(tone.frequency, 1100, when + 1, 0.7);
      glide(engine.gain, 0, when + 1, 0.6);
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
