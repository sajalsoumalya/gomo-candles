/* HOW ARE YOU? — January 2027 campaign self-reflection questionnaire.
   Privacy: answers, score and the #BeyondImFine card live only in this page's memory.
   Nothing is stored (no cookies/localStorage) or sent anywhere. Analytics events carry no answers, score or text. */
(function () {
  'use strict';

  // "well‑being" uses a non-breaking hyphen so it never splits across lines
  var SECTIONS = ['Emotional well‑being', 'Your everyday energy', 'Your connections', 'Your relationship with yourself'];
  // [question, section index, reverse-scored?] — wording exactly as in the concept note
  var QUESTIONS = [
    ['how often have you genuinely felt happy or content, even about the little things?', 0, false],
    ['how often have you felt overwhelmed by your thoughts or emotions?', 0, true],
    ['how often have you felt positive about what lies ahead?', 0, false],
    ['how often have you woken up feeling refreshed and ready to face the day?', 1, false],
    ['how often have you found it difficult to relax, even when you had time for yourself?', 1, true],
    ['how often have you been able to concentrate on the things that matter to you?', 1, false],
    ['how often have you felt that you have someone you can genuinely talk to?', 2, false],
    ['how often have you felt lonely, even when surrounded by people?', 2, true],
    ['how often have you felt comfortable expressing your true emotions instead of pretending everything is okay?', 2, false],
    ['how often have you made time for yourself without feeling guilty about it?', 3, false],
    ['how often have you felt able to respond to everyday challenges in a way that works for you?', 3, false],
    ['how often have you felt that you were taking care of yourself, both physically and emotionally?', 3, false]
  ];
  var OPTIONS = [['Almost always', 4], ['Often', 3], ['Sometimes', 2], ['Rarely', 1], ['Never', 0]];
  // Campaign-only presentation bands (not clinical cut-offs), exactly as approved in the concept note.
  var BANDS = [
    [0, 'You deserve a little more care.', 'Your answers suggest that some aspects of your everyday well-being may need attention. Give yourself permission to slow down, acknowledge what you are feeling and reach out to someone you trust.'],
    [40, 'You might be carrying more than you realise.', 'Some parts of your life may be going well, while others could be taking an emotional toll. Make space for rest, meaningful connections and activities that help you feel grounded.'],
    [70, 'Keep nurturing what makes you feel good.', 'Your answers indicate positive self-reported experiences across several areas. Continue making time for yourself, maintaining meaningful relationships and looking after your emotional needs.']
  ];

  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var answers = new Array(QUESTIONS.length);
  var current = 0, busy = false, timers = [];
  var $ = function (id) { return document.getElementById(id); };
  var stages = { intro: $('stage-intro'), chapter: $('stage-chapter'), quiz: $('stage-quiz'), breathe: $('stage-breathe'), result: $('stage-result') };
  var later = function (fn, ms) { timers.push(setTimeout(fn, reduced ? Math.min(ms, 120) : ms)); };
  var clearTimers = function () { timers.forEach(clearTimeout); timers = []; };

  function track(event, extra) { // anonymous funnel events only: never answers, scores or card text
    var o = { event: event, campaign: 'how_are_you_2027' };
    if (extra) for (var k in extra) o[k] = extra[k];
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(o);
  }

  function show(name) {
    clearTimers();
    Object.keys(stages).forEach(function (k) { stages[k].hidden = k !== name; });
    document.body.setAttribute('data-stage', name);
    window.scrollTo(0, 0);
  }

  /* ---------------- Stage 1: the "I'm fine" chat ---------------- */
  var chat = $('chat'), say = $('say'), introDone = false;

  function typeText(text, speed, done) {
    var i = say.textContent.length && say.textContent === text ? text.length : 0;
    (function step() {
      say.textContent = text.slice(0, ++i);
      if (i < text.length) later(step, speed); else if (done) done();
    })();
  }
  function eraseText(speed, done) {
    (function step() {
      var t = Array.from(say.textContent); t.pop();
      say.textContent = t.join('');
      if (t.length) later(step, speed); else if (done) done();
    })();
  }
  function finishIntro() {
    if (introDone) return;
    introDone = true; clearTimers();
    chat.setAttribute('data-at', '3');
    say.textContent = "Honestly? I don't really know.";
    chat.classList.add('honest');
    stages.intro.classList.add('revealed');
    $('skip').hidden = true;
  }
  function playIntro() {
    introDone = false;
    stages.intro.classList.remove('revealed'); chat.classList.remove('honest');
    say.textContent = ''; $('skip').hidden = false;
    if (reduced) { finishIntro(); return; }
    chat.setAttribute('data-at', '0');
    later(function () { chat.setAttribute('data-at', '1'); }, 400);
    later(function () { chat.setAttribute('data-at', '2'); }, 1300);
    later(function () {
      chat.setAttribute('data-at', '2t');
      typeText("I'm fine 🙂", 70, function () {
        later(function () {
          chat.classList.add('doubt');
          later(function () {
            eraseText(40, function () {
              chat.classList.remove('doubt');
              chat.classList.add('honest');
              later(function () { typeText("Honestly? I don't really know.", 55, function () { later(finishIntro, 700); }); }, 450);
            });
          }, 500);
        }, 900);
      });
    }, 2500);
  }
  $('skip').addEventListener('click', finishIntro);
  chat.addEventListener('click', finishIntro);

  /* ---------------- progress: twelve little wicks ---------------- */
  var wicks = '';
  for (var w = 0; w < QUESTIONS.length; w++) wicks += '<i></i>';
  $('wicks').innerHTML = wicks;
  function lightWicks() {
    [].forEach.call($('wicks').children, function (el, i) {
      el.className = answers[i] !== undefined && i !== current ? 'lit' : i === current ? 'now' : '';
    });
  }

  /* ---------------- chapter cards ---------------- */
  function chapter(sec, then) {
    show('chapter');
    $('ch-num').textContent = 'Part ' + (sec + 1) + ' of 4';
    $('ch-title').textContent = SECTIONS[sec];
    var go = function () { stages.chapter.onclick = null; document.onkeydown = null; then(); };
    stages.chapter.onclick = go;
    later(go, 1900);
  }

  /* ---------------- Stage 2: the questions ---------------- */
  function render(dir) {
    show('quiz');
    var q = QUESTIONS[current];
    var form = $('q-form');
    form.classList.remove('in-next', 'in-prev');
    void form.offsetWidth;
    form.classList.add(dir === 'prev' ? 'in-prev' : 'in-next');

    $('q-section').textContent = SECTIONS[q[1]];
    $('q-count').textContent = (current + 1) + ' of ' + QUESTIONS.length;
    $('q-text').innerHTML = '<span class="period">In the last 7 days,</span> ' + q[0];
    lightWicks();

    var html = '';
    OPTIONS.forEach(function (o, i) {
      var id = 'opt-' + i;
      html += '<label class="opt" for="' + id + '" style="--i:' + i + '"><input type="radio" name="answer" id="' + id + '" value="' + o[1] + '"' +
        (answers[current] === o[1] ? ' checked' : '') + '><span class="moon m' + o[1] + '" aria-hidden="true"></span><span class="o-label">' + o[0] + '</span><kbd aria-hidden="true">' + (i + 1) + '</kbd></label>';
    });
    $('q-opts').innerHTML = html;
    busy = false;
    $('q-text').focus({ preventScroll: true });
  }

  function goTo(i, dir) {
    current = i;
    var startsSection = dir === 'next' && (i === 0 || QUESTIONS[i][1] !== QUESTIONS[i - 1][1]);
    if (startsSection) chapter(QUESTIONS[i][1], function () { render('next'); }); else render(dir);
  }

  function pick(value) {
    if (busy) return;
    answers[current] = value;
    busy = true;
    lightWicks();
    $('wicks').children[current].className = 'lit';
    later(function () {
      if (current < QUESTIONS.length - 1) goTo(current + 1, 'next'); else breathe();
    }, 420);
  }

  function score() {
    var total = 0;
    for (var i = 0; i < QUESTIONS.length; i++) {
      if (answers[i] === undefined) return null; // no result until all 12 are answered
      total += QUESTIONS[i][2] ? 4 - answers[i] : answers[i];
    }
    return Math.round(total / 48 * 100);
  }

  /* ---------------- the pause ---------------- */
  function breathe() {
    if (score() === null) { goTo(answers.findIndex(function (a) { return a === undefined; }), 'prev'); return; }
    show('breathe');
    var t = $('breath-text');
    var lines = ['You just made time for yourself.', 'Breathe in…', '…and let it go.'];
    t.textContent = lines[0];
    later(function () { t.textContent = lines[1]; }, 1900);
    later(function () { t.textContent = lines[2]; }, 3700);
    later(showResult, 5500);
  }

  /* ---------------- Stage 3: the reflection, three screens ---------------- */
  var SLIDE_MS = 3000;                // each result screen shows for 3 seconds; the last one stays
  var HANDLE = '@gomobyeb';
  var SITE = 'https://gomo.earthenbeauty.in/how-are-you/';
  var slidesEl = $('slides'), barsEl = $('bars'), slide = 0, held = false, userPaused = false;
  barsEl.style.setProperty('--dur', SLIDE_MS + 'ms');

  function setPaused() {
    barsEl.classList.toggle('paused', held || userPaused);
    $('pp').textContent = userPaused ? '▶' : '❚❚';
    $('pp').setAttribute('aria-label', userPaused ? 'Play' : 'Pause');
  }

  function goSlide(i) {
    slide = Math.max(0, Math.min(2, i));
    slidesEl.style.transform = 'translateX(' + (-100 * slide) + '%)';
    [].forEach.call(slidesEl.children, function (el, k) {
      el.classList.toggle('on', k === slide);
      el.inert = k !== slide;
      el.setAttribute('aria-hidden', k !== slide ? 'true' : 'false');
    });
    [].forEach.call(barsEl.querySelectorAll('i'), function (el, k) {
      el.className = '';
      if (k < slide) el.className = 'done';
      else if (k === slide) { void el.offsetWidth; el.className = slide === 2 ? 'done' : reduced ? 'still' : 'now'; }
    });
    $('pp').hidden = slide === 2 || reduced;
    window.scrollTo(0, 0);
    if (slide === 2) { prepCard(); track('campaign_card_view'); }
  }

  // the filling bar is the timer: when it finishes, move on (pausing the bar pauses the timer)
  barsEl.addEventListener('animationend', function (e) {
    if (e.target.parentNode.className === 'now') goSlide(slide + 1);
  });
  barsEl.addEventListener('click', function (e) {
    var i = e.target.closest('[data-go]');
    if (i) goSlide(+i.getAttribute('data-go'));
  });
  $('pp').addEventListener('click', function () { userPaused = !userPaused; setPaused(); });

  // tap right = next, tap left = back, swipe either way, press and hold = pause
  var down = null;
  slidesEl.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button,input,label,#card-img')) return;
    down = { x: e.clientX, t: Date.now() }; held = true; setPaused();
  });
  window.addEventListener('pointerup', function (e) {
    if (!down) return;
    var dx = e.clientX - down.x, dt = Date.now() - down.t;
    down = null; held = false; setPaused();
    if (Math.abs(dx) > 50) goSlide(slide + (dx < 0 ? 1 : -1));
    else if (dt < 300 && slide < 2) {
      var r = slidesEl.getBoundingClientRect();
      goSlide(slide + (e.clientX - r.left < r.width * 0.3 ? -1 : 1));
    }
  });
  window.addEventListener('pointercancel', function () { down = null; held = false; setPaused(); });

  function showResult() {
    var pct = score();
    var band = BANDS[0];
    BANDS.forEach(function (b) { if (pct >= b[0]) band = b; });
    $('r-heading').textContent = band[1];
    $('r-text').textContent = band[2];
    userPaused = false; held = false; setPaused();
    show('result');
    goSlide(0);
    $('r-heading').focus({ preventScroll: true });
    track('campaign_quiz_complete');

    var C = 2 * Math.PI * 90, ring = $('r-ring'), num = $('r-score');
    ring.style.strokeDasharray = C;
    ring.style.strokeDashoffset = C;
    if (reduced) { num.textContent = pct; ring.style.strokeDashoffset = C * (1 - pct / 100); return; }
    var t0 = null, dur = 1500;
    setTimeout(function () {
      requestAnimationFrame(function step(ts) {
        if (t0 === null) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        num.textContent = Math.round(pct * e);
        ring.style.strokeDashoffset = C * (1 - (pct / 100) * e);
        if (p < 1) requestAnimationFrame(step);
      });
    }, 200);
  }

  /* ---------------- #BeyondImFine story image (1080×1920) ---------------- */
  var inA = $('in-a'), inB = $('in-b'), cardFile = null, cardDirty = true, cardTimer = null, previewUrl = null;
  var prod = new Image();
  prod.src = '/assets/img/candle-desk-800.webp';
  prod.onload = function () { cardDirty = true; if (slide === 2 && !stages.result.hidden) renderCard(); };

  function clean(v) { return v.trim().replace(/^["“]+|["”]+$/g, ''); }
  function cardA() { return clean(inA.value) || "I'm fine"; }
  function cardB() { return clean(inB.value); }
  function caption() {
    return 'When someone asks me how I am, I say "' + cardA() + '", but honestly ' + (cardB() || '…') +
      '\n\n#BeyondImFine #HowAreYou ' + HANDLE + '\nTake two minutes for yourself: ' + SITE;
  }
  function onType() { cardDirty = true; clearTimeout(cardTimer); cardTimer = setTimeout(renderCard, 250); }
  inA.addEventListener('input', onType);
  inB.addEventListener('input', onType);

  function prepCard() { (document.fonts ? document.fonts.ready : Promise.resolve()).then(renderCard); }

  function rr(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b);
    x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }

  function drawCard() {
    var W = 1080, H = 1920, c = document.createElement('canvas');
    c.width = W; c.height = H;
    var x = c.getContext('2d');
    x.fillStyle = '#120d09'; x.fillRect(0, 0, W, H);
    var g1 = x.createRadialGradient(120, 160, 0, 120, 160, 1100);
    g1.addColorStop(0, 'rgba(185,166,224,.38)'); g1.addColorStop(1, 'rgba(185,166,224,0)');
    x.fillStyle = g1; x.fillRect(0, 0, W, H);
    var g2 = x.createRadialGradient(W, H, 0, W, H, 1200);
    g2.addColorStop(0, 'rgba(196,122,72,.5)'); g2.addColorStop(1, 'rgba(196,122,72,0)');
    x.fillStyle = g2; x.fillRect(0, 0, W, H);

    // hashtag (kept below the Story app's top bar)
    x.fillStyle = '#e9b86a'; x.font = '600 40px Oswald, sans-serif';
    if ('letterSpacing' in x) x.letterSpacing = '8px';
    x.fillText('#BEYONDIMFINE', 100, 270);
    if ('letterSpacing' in x) x.letterSpacing = '0px';

    // the sentence, answers in gold italics, shrunk to fit
    var parts = [['When someone asks me how I am, I say', 0], ['"' + cardA() + '",', 1], ['but honestly', 0], [cardB() ? cardB() + '.' : '…', 1]];
    var words = [];
    parts.forEach(function (p) { p[0].split(/\s+/).forEach(function (wd) { if (wd) words.push([wd, p[1]]); }); });
    var size = 92, maxW = 880, boxTop = 330, boxH = 580, lines, lh;
    var font = function (it, sz) { return (it ? 'italic 500 ' : '500 ') + sz + 'px "Cormorant Garamond", Georgia, serif'; };
    do {
      lines = [[]]; lh = size * 1.2;
      var lineW = 0;
      words.forEach(function (wd) {
        x.font = font(wd[1], size);
        var ww = x.measureText(wd[0] + ' ').width;
        if (lineW + ww > maxW && lines[lines.length - 1].length) { lines.push([]); lineW = 0; }
        lines[lines.length - 1].push([wd[0], wd[1], ww]); lineW += ww;
      });
      size -= 4;
    } while (lines.length * lh > boxH && size > 44);
    size += 4;
    var y = boxTop + (boxH - lines.length * lh) / 2 + size * 0.9;
    lines.forEach(function (ln) {
      var cx = 100;
      ln.forEach(function (wd) {
        x.font = font(wd[1], size);
        x.fillStyle = wd[1] ? '#e9b86a' : '#fbf8f4';
        x.fillText(wd[0], cx, y); cx += wd[2];
      });
      y += lh;
    });

    // product moment
    var px = 100, py = 960, pw = 880, ph = 480;
    x.save(); rr(x, px, py, pw, ph, 36); x.clip();
    if (prod.complete && prod.naturalWidth) {
      var s = Math.max(pw / prod.naturalWidth, ph / prod.naturalHeight);
      var sw = pw / s, sh = ph / s;
      x.drawImage(prod, (prod.naturalWidth - sw) / 2, (prod.naturalHeight - sh) / 2, sw, sh, px, py, pw, ph);
    } else { x.fillStyle = '#2b211a'; x.fillRect(px, py, pw, ph); }
    var g3 = x.createLinearGradient(0, py + 180, 0, py + ph);
    g3.addColorStop(0, 'rgba(12,8,5,0)'); g3.addColorStop(1, 'rgba(12,8,5,.9)');
    x.fillStyle = g3; x.fillRect(px, py, pw, ph);
    x.restore();
    x.fillStyle = '#fbf8f4'; x.font = font(1, 46);
    x.fillText('A little ritual. A little time.', px + 40, py + ph - 92);
    x.fillText('A little more you.', px + 40, py + ph - 40);

    // footer (kept above the Story app's reply bar)
    x.fillStyle = 'rgba(251,248,244,.22)'; x.fillRect(100, 1500, 880, 2);
    x.textAlign = 'left';
    x.fillStyle = '#fbf8f4'; x.font = '600 52px Oswald, sans-serif'; x.fillText('HOW ARE YOU?', 100, 1574);
    x.fillStyle = 'rgba(251,248,244,.7)'; x.font = '400 30px "DM Sans", sans-serif'; x.fillText('Everyone asks. Nobody really knows.', 100, 1622);
    x.fillStyle = 'rgba(251,248,244,.45)'; x.font = '400 26px "DM Sans", sans-serif'; x.fillText('gomo.earthenbeauty.in/how-are-you', 100, 1664);
    x.textAlign = 'right';
    x.fillStyle = '#e9b86a'; x.font = '600 46px Oswald, sans-serif'; x.fillText(HANDLE, 980, 1574);
    x.fillStyle = 'rgba(251,248,244,.7)'; x.font = '400 28px "DM Sans", sans-serif'; x.fillText('GoMo by Earthen Beauty', 980, 1622);
    return c;
  }

  // built synchronously so the share button can hand the file straight to the share sheet
  function renderCard() {
    clearTimeout(cardTimer);
    var url = drawCard().toDataURL('image/jpeg', 0.92);
    var bin = atob(url.split(',')[1]), arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    var blob = new Blob([arr], { type: 'image/jpeg' });
    cardFile = new File([blob], 'beyond-im-fine-gomo.jpg', { type: 'image/jpeg' });
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(blob);
    $('card-img').src = previewUrl;
    cardDirty = false;
  }

  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('show'); }, 6000);
  }
  function copyCaption() {
    try { if (navigator.clipboard) navigator.clipboard.writeText(caption()).catch(function () {}); } catch (e) {}
  }
  function download() {
    var a = document.createElement('a');
    a.href = previewUrl; a.download = 'beyond-im-fine-gomo.jpg';
    document.body.appendChild(a); a.click(); a.remove();
  }

  var NET = { instagram: ['Instagram', 'Your story'], whatsapp: ['WhatsApp', 'My status'], facebook: ['Facebook', 'Your story'] };
  [].forEach.call(document.querySelectorAll('[data-net]'), function (btn) {
    btn.addEventListener('click', function () {
      var net = btn.getAttribute('data-net');
      if (cardDirty || !cardFile) renderCard();
      track('campaign_card_share', { network: net }); // network only, never the text
      if (net === 'save') { download(); toast('Image saved. Tag ' + HANDLE + ' when you post it.'); return; }
      copyCaption();
      var files = [cardFile];
      if (navigator.canShare && navigator.canShare({ files: files })) {
        navigator.share({ files: files, text: caption() }).catch(function () {});
        toast('Choose ' + NET[net][0] + ' → ' + NET[net][1] + '. The caption with ' + HANDLE + ' is copied, so just paste it.');
        return;
      }
      // computers can't post Stories: save the image and open what the platform allows
      download();
      if (net === 'whatsapp') window.open('https://wa.me/?text=' + encodeURIComponent(caption()), '_blank', 'noopener');
      if (net === 'facebook') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(SITE), '_blank', 'noopener');
      toast(net === 'instagram'
        ? 'Image saved and caption copied. Stories are posted from the Instagram app, so send it to your phone and tag ' + HANDLE + '.'
        : 'Image saved and caption copied. Attach the image and paste the caption.');
    });
  });

  $('share').addEventListener('click', function () {
    var data = { title: 'How are you?', text: 'Hey, how are you? No, really. Take two minutes for yourself:', url: SITE };
    track('campaign_share');
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    window.open('https://wa.me/?text=' + encodeURIComponent(data.text + ' ' + data.url), '_blank', 'noopener');
  });

  /* ---------------- controls ---------------- */
  $('start').addEventListener('click', function () {
    answers = new Array(QUESTIONS.length);
    goTo(0, 'next');
    track('campaign_quiz_start');
  });

  $('q-opts').addEventListener('change', function (e) { pick(Number(e.target.value)); });
  $('q-form').addEventListener('submit', function (e) { e.preventDefault(); });

  document.addEventListener('keydown', function (e) {
    if ($('disc').open || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!stages.chapter.hidden && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); stages.chapter.onclick && stages.chapter.onclick(); return; }
    if (!stages.result.hidden && e.target.tagName !== 'INPUT') {
      if (e.key === 'ArrowRight') goSlide(slide + 1);
      if (e.key === 'ArrowLeft') goSlide(slide - 1);
      return;
    }
    if (stages.quiz.hidden) return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= 5) {
      var input = $('opt-' + (n - 1));
      if (input) { input.checked = true; pick(Number(input.value)); }
    }
  });

  $('back').addEventListener('click', function () {
    if (busy) return;
    if (current === 0) { show('intro'); finishIntro(); $('start').focus(); } else goTo(current - 1, 'prev');
  });

  $('restart').addEventListener('click', function () {
    answers = new Array(QUESTIONS.length);
    show('intro'); finishIntro(); $('start').focus();
  });

  var disc = $('disc');
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('[data-disc]')) { disc.showModal(); return; }
    if (t === disc) { disc.close(); return; } // backdrop click
    var a = t.closest('[data-evt]');
    if (a) track(a.getAttribute('data-evt'));
  });

  playIntro();
})();
