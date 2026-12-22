// Sound for the Formula 1 start (assets/js/site.js): a beep for each pair of lights, engines
// revving up on the grid, then the cars pulling away at lights out. Everything is generated here
// with the Web Audio API, so there are no audio files to load.
//
// createStartSound(ctx) returns { light, launch, stop }. Times are in seconds on ctx's clock.
window.createStartSound = function (ctx) {
  var VOLUME = 0.3;
  var CARS = [ // pitch differs a little between cars; pan is left (-1) to right (1)
    { tune: 1.00, pan: -0.5, level: 1.0, delay: 0.00 },
    { tune: 1.04, pan: 0.45, level: 0.8, delay: 0.09 },
    { tune: 0.95, pan: 0.05, level: 0.7, delay: 0.17 }
  ];
  // A V6 fires three times per turn, so revs / 20 gives the pitch in Hz: 200 is 4,000 rpm, 550 is 11,000
  var IDLE = 200, GRID = 500, TOP = 590, AFTER_SHIFT = 430;
  var LAUNCH_LENGTH = 3;

  var out = ctx.createGain();
  var limiter = ctx.createDynamicsCompressor();
  out.gain.value = VOLUME;
  out.connect(limiter);
  limiter.connect(ctx.destination);

  // Rough edges for the engine tone
  var curve = new Float32Array(1024);
  for (var i = 0; i < curve.length; i++) curve[i] = Math.tanh(3 * (i / 511.5 - 1));

  var noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  var samples = noise.getChannelData(0);
  for (var j = 0; j < samples.length; j++) samples[j] = Math.random() * 2 - 1;

  var sources = [];
  function start(source, when) { source.start(when); sources.push(source); return source; }

  var begin = ctx.currentTime;
  var engines = CARS.map(function (car) {
    var pitch = ctx.createConstantSource(); // drives every part of this engine together
    pitch.offset.setValueAtTime(IDLE * car.tune, begin);

    var mix = ctx.createGain();
    mix.gain.value = 0.5;
    // Main firing note, plus half and one-and-a-half times it for the growl
    [[1, 'sawtooth', 0.55], [0.5, 'sawtooth', 0.45], [1.5, 'triangle', 0.25]].forEach(function (part) {
      var osc = ctx.createOscillator(), ratio = ctx.createGain(), level = ctx.createGain();
      osc.type = part[1];
      osc.frequency.value = 0;
      ratio.gain.value = part[0];
      level.gain.value = part[2];
      pitch.connect(ratio).connect(osc.frequency);
      osc.connect(level).connect(mix);
      start(osc, begin);
    });
    // Uneven running, so it doesn't sound like a synthesiser holding a note
    var wobble = ctx.createBufferSource(), slow = ctx.createBiquadFilter(), depth = ctx.createGain();
    wobble.buffer = noise;
    wobble.loop = true;
    slow.type = 'lowpass';
    slow.frequency.value = 30;
    depth.gain.value = 90;
    wobble.connect(slow).connect(depth).connect(pitch.offset);
    start(wobble, begin);
    start(pitch, begin);

    var shaper = ctx.createWaveShaper(), tone = ctx.createBiquadFilter();
    var level = ctx.createGain(), pan = ctx.createStereoPanner();
    shaper.curve = curve;
    tone.type = 'lowpass';
    tone.frequency.setValueAtTime(700, begin);
    level.gain.setValueAtTime(0, begin);
    level.gain.linearRampToValueAtTime(0.12 * car.level, begin + 0.5);
    pan.pan.value = car.pan;
    mix.connect(shaper).connect(tone).connect(level).connect(pan).connect(out);
    return { car: car, pitch: pitch.offset, tone: tone.frequency, level: level.gain };
  });

  // Glide on from wherever the value is now
  function glide(param, value, when, time) { param.setTargetAtTime(value, when, time); }

  return {
    // n is 1 to 5: a beep, and the revs come up another step
    light: function (n, when) {
      when = when || ctx.currentTime;
      var osc = ctx.createOscillator(), env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 660;
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(0.6, when + 0.008);
      env.gain.setValueAtTime(0.6, when + 0.13);
      env.gain.linearRampToValueAtTime(0, when + 0.18);
      osc.connect(env).connect(out);
      start(osc, when).stop(when + 0.2);

      var revs = n / 5;
      engines.forEach(function (e) {
        var t = when + e.car.delay;
        glide(e.pitch, (IDLE + (GRID - IDLE) * revs) * e.car.tune, t, 0.14);
        glide(e.tone, 700 + 1500 * revs, t, 0.14);
        glide(e.level, (0.12 + 0.2 * revs) * e.car.level, t, 0.14);
      });
    },

    // Lights out: the revs dip as the clutch bites, then climb through the gears into the distance
    launch: function (when) {
      when = when || ctx.currentTime;
      engines.forEach(function (e, k) {
        var t = when + 0.05 + e.car.delay, tune = e.car.tune;
        e.pitch.cancelScheduledValues(when);
        glide(e.pitch, 360 * tune, t, 0.06);
        glide(e.tone, 4200, t, 0.08);
        glide(e.level, 0.5 * e.car.level, t, 0.05);
        t += 0.25;
        [0.6, 0.65, 0.8, 0.9].forEach(function (gear) {
          glide(e.pitch, TOP * 1.08 * tune, t, gear * 0.45);
          t += gear + k * 0.03;
          glide(e.pitch, AFTER_SHIFT * tune, t, 0.018);
          t += 0.06;
        });
        glide(e.level, 0, when + 1 + e.car.delay, 0.55);
        glide(e.tone, 900, when + 1 + e.car.delay, 0.7);
      });
      // Tyres and air
      var hiss = ctx.createBufferSource(), band = ctx.createBiquadFilter(), env = ctx.createGain();
      hiss.buffer = noise;
      hiss.loop = true;
      band.type = 'bandpass';
      band.frequency.value = 1800;
      band.Q.value = 0.6;
      env.gain.setValueAtTime(0, when);
      env.gain.linearRampToValueAtTime(0.16, when + 0.12);
      env.gain.setTargetAtTime(0, when + 0.35, 0.5);
      hiss.connect(band).connect(env).connect(out);
      start(hiss, when);
      this.stop(when + LAUNCH_LENGTH);
    },

    // Fade out quickly and end everything
    stop: function (when) {
      when = when || ctx.currentTime;
      out.gain.setTargetAtTime(0, when, 0.03);
      sources.forEach(function (source) { try { source.stop(when + 0.2); } catch (e) {} });
      sources = [];
    }
  };
};
