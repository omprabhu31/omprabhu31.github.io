// Sound for the Formula 1 start (assets/js/site.js): a soft thump and tone for each pair of lights,
// like the TV coverage. F1 doesn't allow its audio to be copied, so this isn't a recording: it's
// generated with the Web Audio API to match measured pitches and timings.
// Kept quiet and simple on purpose, as visitors who click the switch aren't expecting a sound.
//
// createStartSound(ctx) returns { light, stop }. Times are in seconds on ctx's clock.
window.createStartSound = function (ctx) {
  var VOLUME = 0.2;
  var LENGTH = 0.34;

  var out = ctx.createGain();
  out.gain.value = VOLUME;
  out.connect(ctx.destination);

  function tone(frequency, when) {
    var osc = ctx.createOscillator(), level = ctx.createGain();
    osc.frequency.setValueAtTime(frequency, when);
    level.gain.setValueAtTime(0, when);
    osc.connect(level).connect(out);
    osc.start(when);
    osc.stop(when + LENGTH);
    return { pitch: osc.frequency, level: level.gain };
  }

  return {
    light: function (when) {
      when = when || ctx.currentTime;

      var thump = tone(110, when);
      thump.pitch.setTargetAtTime(53, when, 0.035);
      thump.level.linearRampToValueAtTime(0.42, when + 0.015);
      thump.level.setValueAtTime(0.42, when + LENGTH - 0.05);
      thump.level.linearRampToValueAtTime(0, when + LENGTH);

      // A 494 Hz tone and its overtones. Phones can't play the thump, so this is what they get.
      [0.38, 0.045, 0.035, 0.02, 0.015].forEach(function (loudness, k) {
        var part = tone(494 * (k + 1), when);
        part.level.linearRampToValueAtTime(loudness, when + 0.015);
        part.level.setTargetAtTime(0, when + 0.13, 0.025);
      });
    },

    // Fade out quickly
    stop: function () {
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.03);
    }
  };
};
