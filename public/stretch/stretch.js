(function () {
  var GET_SET = 8;
  var rows = Array.prototype.slice.call(document.querySelectorAll('tbody tr'));
  var rhCells = rows.map(function (r) { return r.querySelector('.rh'); });
  var numCells = rows.map(function (r) { return r.querySelector('.n'); });
  var afterText = rhCells.map(function (c) { return c.textContent; });
  var afterCaption = document.getElementById('cap').textContent;

  var MODES = {
    after: {
      rows: [0, 1, 2, 3, 4, 5, 6, 7],
      text: {},
      caption: afterCaption,
      steps: [
        { r: 0, n: "Child's pose", s: 60, h: 'Hips back toward your heels' },
        { r: 1, n: 'Cat-cow', s: 30, h: '10 slow reps, breathe with it' },
        { r: 2, n: 'Thread the needle, left', s: 30, h: '6 reps, 5 sec each' },
        { r: 2, n: 'Thread the needle, right', s: 30, h: '6 reps, 5 sec each' },
        { r: 3, n: 'Figure-4, left', s: 45, h: 'Pull the thigh in gently' },
        { r: 3, n: 'Figure-4, right', s: 45, h: 'Pull the thigh in gently' },
        { r: 4, n: 'Low lunge, left', s: 45, h: 'Tuck your pelvis slightly' },
        { r: 4, n: 'Low lunge, right', s: 45, h: 'Tuck your pelvis slightly' },
        { r: 5, n: 'Hamstring, left', s: 30, h: 'Leg straight, strap on the foot' },
        { r: 5, n: 'Hamstring, right', s: 30, h: 'Leg straight, strap on the foot' },
        { r: 6, n: 'Knee-to-chest, left', s: 30, h: 'Other leg stays long' },
        { r: 6, n: 'Knee-to-chest, right', s: 30, h: 'Other leg stays long' },
        { r: 7, n: "Child's pose to finish", s: 45, h: 'Settle back and breathe' }
      ]
    },
    before: {
      rows: [1, 2, 4],
      text: { 1: '10 reps × 2 sec', 2: '6 reps per side × 2 sec', 4: '1 per side × 20 sec' },
      caption: 'Warm-up version: keep it moving and short. Save the long holds for after the hike.',
      steps: [
        { r: 1, n: 'Cat-cow', s: 20, h: '10 smooth reps' },
        { r: 2, n: 'Thread the needle, left', s: 15, h: '6 reps, 2 sec each' },
        { r: 2, n: 'Thread the needle, right', s: 15, h: '6 reps, 2 sec each' },
        { r: 4, n: 'Low lunge, left', s: 20, h: 'Ease in, no bouncing' },
        { r: 4, n: 'Low lunge, right', s: 20, h: 'Ease in, no bouncing' }
      ]
    }
  };

  var mode = 'after';
  var btnAfter = document.getElementById('modeAfter');
  var btnBefore = document.getElementById('modeBefore');
  var startBtn = document.getElementById('startBtn');
  var totalEl = document.getElementById('total');
  var capEl = document.getElementById('cap');
  var bar = document.getElementById('bar');
  var barLabel = document.getElementById('barLabel');
  var barSub = document.getElementById('barSub');
  var barTime = document.getElementById('barTime');
  var pauseBtn = document.getElementById('pauseBtn');
  var skipBtn = document.getElementById('skipBtn');
  var stopBtn = document.getElementById('stopBtn');

  function fmt(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function setMode(m) {
    mode = m;
    var cfg = MODES[m];
    var n = 0;
    rows.forEach(function (row, i) {
      var show = cfg.rows.indexOf(i) >= 0;
      row.hidden = !show;
      rhCells[i].textContent = cfg.text[i] || afterText[i];
      if (show) { n += 1; numCells[i].textContent = n; }
    });
    capEl.textContent = cfg.caption;
    btnAfter.setAttribute('aria-pressed', m === 'after' ? 'true' : 'false');
    btnBefore.setAttribute('aria-pressed', m === 'before' ? 'true' : 'false');
    var secs = 0;
    cfg.steps.forEach(function (s) { secs += s.s + GET_SET; });
    totalEl.textContent = 'About ' + Math.max(1, Math.round(secs / 60)) + ' min';
  }

  /* Sound and screen wake lock. Both are optional and fail quietly. */
  var audio = null;
  function beep(freq, dur) {
    try {
      if (!audio) return;
      var o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.value = 0.12;
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) {}
  }
  var lock = null;
  function acquire() {
    try {
      if (navigator.wakeLock) {
        navigator.wakeLock.request('screen').then(function (l) { lock = l; }, function () {});
      }
    } catch (e) {}
  }
  function release() { try { if (lock) lock.release(); } catch (e) {} lock = null; }
  document.addEventListener('visibilitychange', function () {
    if (running && document.visibilityState === 'visible') acquire();
  });

  /* Timer */
  var queue = [], idx = 0, remain = 0, paused = false, running = false, timerId = null;

  function clearHighlight() { rows.forEach(function (r) { r.classList.remove('on'); }); }

  function render() {
    var it = queue[idx];
    if (!it) return;
    var total = queue.length;
    if (it.prep) {
      barLabel.textContent = 'Get set';
      barSub.textContent = 'Next: ' + it.step.n;
    } else {
      barLabel.textContent = it.step.n;
      barSub.textContent = it.step.h;
    }
    barTime.textContent = fmt(remain);
  }

  function begin(i) {
    idx = i;
    if (idx >= queue.length) { finish(); return; }
    var it = queue[idx];
    remain = it.s;
    clearHighlight();
    var row = rows[it.step.r];
    row.classList.add('on');
    try {
      var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      row.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    } catch (e) {}
    beep(it.prep ? 520 : 760, 0.18);
    render();
  }

  function tick() {
    if (paused || !running) return;
    remain -= 1;
    if (remain <= 0) { beep(880, 0.25); begin(idx + 1); return; }
    if (remain <= 3) beep(620, 0.08);
    render();
  }

  function start() {
    if (running) return;
    queue = [];
    MODES[mode].steps.forEach(function (st) {
      queue.push({ prep: true, s: GET_SET, step: st });
      queue.push({ prep: false, s: st.s, step: st });
    });
    running = true; paused = false;
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; }
    acquire();
    document.body.classList.add('running');
    bar.hidden = false;
    pauseBtn.hidden = false; skipBtn.hidden = false;
    pauseBtn.textContent = 'Pause';
    stopBtn.textContent = 'Stop';
    btnAfter.disabled = true; btnBefore.disabled = true;
    startBtn.disabled = true;
    begin(0);
    timerId = setInterval(tick, 1000);
  }

  function endRun() {
    running = false;
    if (timerId) { clearInterval(timerId); timerId = null; }
    release();
    clearHighlight();
    btnAfter.disabled = false; btnBefore.disabled = false;
    startBtn.disabled = false;
  }

  function finish() {
    endRun();
    barLabel.textContent = 'Routine complete';
    barSub.textContent = '';
    barTime.textContent = '0:00';
    pauseBtn.hidden = true; skipBtn.hidden = true;
    stopBtn.textContent = 'Close';
    beep(660, 0.2);
  }

  function closeBar() {
    endRun();
    bar.hidden = true;
    document.body.classList.remove('running');
  }

  btnAfter.addEventListener('click', function () { setMode('after'); });
  btnBefore.addEventListener('click', function () { setMode('before'); });
  startBtn.addEventListener('click', start);
  pauseBtn.addEventListener('click', function () {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
  });
  skipBtn.addEventListener('click', function () { if (running) begin(idx + 1); });
  stopBtn.addEventListener('click', closeBar);

  /* Photo viewer */
  var lb = document.getElementById('lb');
  var lbImg = document.getElementById('lbImg');
  function openPhoto(k, color) { lbImg.style.backgroundImage = 'var(--' + k + ')'; lbImg.style.backgroundColor = color || '#FFFFFF'; lb.hidden = false; }
  function closePhoto() { lb.hidden = true; }
  Array.prototype.forEach.call(document.querySelectorAll('button.photo'), function (b) {
    b.addEventListener('click', function () { openPhoto(b.getAttribute('data-k'), getComputedStyle(b).backgroundColor); });
  });
  lb.addEventListener('click', closePhoto);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePhoto(); });

  setMode('after');
})();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  });
}
