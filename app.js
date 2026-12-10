'use strict';

(() => {
  const tasks = {
    toast: {
      title: 'Toasting bread in two batches',
      desc: 'Once the bread is back on the plates, the scene looks much as it did at the start. The robot has to remember which pair it has already toasted.',
      text: 'Load the two slices from the left plates into the toaster, one per slot. Press the lever down and return one slice to each left plate. Repeat with the two slices on the right.',
      duration: 68.33333333333333,
      chapters: [
        [648, 'Left batch'],
        [826, 'Return slices'],
        [1606, 'Right batch'],
        [2020, 'Both batches'],
      ],
    },
    mahjong: {
      title: 'Matching a mahjong tile to a die roll',
      desc: 'The robot sees the die only briefly. With the cup back in place, it must pick the tile with the same number of dots.',
      text: 'Lift the black dice cup, remember the number on the top face of the die, and cover it again. With the die hidden, choose the mahjong tile with the matching number of dots from the six tiles. Place it face up on the right side of the wooden board. Lift the cup again and set it aside so the die and the chosen tile are both visible.',
      duration: 35.7,
      chapters: [
        [323, 'Reveal the die'],
        [572, 'Choose a tile'],
        [789, 'Place the tile'],
        [1044, 'Check the match'],
      ],
    },
    blocks: {
      title: 'Returning blocks to their original positions',
      desc: 'The colored cards tell the robot where to place each block, but only its memory can tell it which cup each block came from.',
      text: 'Lift the three upside-down cups one at a time from left to right. As you uncover each block, remember where it was and place it on the card of the same color. Once all three blocks are on their cards, return the red, green, and blue blocks in that order to their original spots. Cover each block with its original cup before moving on to the next.',
      duration: 72.26666666666667,
      chapters: [
        [568, 'Find red'],
        [1191, 'Match colors'],
        [1401, 'Return red'],
        [2108, 'Cover all three'],
      ],
    },
    cups: {
      title: 'Sorting cups by hidden block count',
      desc: 'All three cups look alike. To put them in order without lifting them, the robot must track the hidden counts as the cups move.',
      text: 'Lift each of the three cups and remember how many blocks are underneath. Cover all three groups again. Slide the cups along the board without lifting them, moving the hidden blocks with them. Arrange the groups in increasing order from left to right, then lift the cups to reveal one block, two blocks, and three blocks.',
      duration: 63.233333333333334,
      chapters: [
        [548, 'Count blocks'],
        [1022, 'Cover again'],
        [1302, 'Slide the cups'],
        [1886, 'Reveal order'],
      ],
    },
  };
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));
  const el = (tag, text = '', cls = '') => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  function press(group, key, val) {
    $$(group + ' button').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset[key] === String(val))),
    );
  }
  const icon = (btn, id) => btn.querySelector('use').setAttribute('href', '#i-' + id);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 620px)');
  const video = $('#demo'),
    player = $('#player'),
    screen = $('.screen');
  const scr = $('#scrub'),
    play = $('#play'),
    rate = $('#rate');
  const info = $('#modal'),
    body = $('#dialog-content');
  const clock = (time) => Math.floor(time / 60) + ':' + String(Math.floor(time % 60)).padStart(2, '0');
  const clamp = (t, max) => Math.max(0, Math.min(max, t));
  let current = 'toast',
    speed = 1,
    pendingTime = null,
    scrubbing = false;
  let wasRunning = false,
    wristFrame = 0,
    timer,
    shouldResume = false;
  const duration = () =>
    Number.isFinite(video.duration) && video.duration > 0 ? video.duration : tasks[current].duration;
  video.controls = false;
  video.muted = true;
  let useAV1 = Boolean(video.canPlayType('video/mp4; codecs="av01.0.04M.08"'));
  player.classList.add('enhanced');

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 240;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d', { alpha: false });
  let still;
  function drawWrist() {
    if (!screen.classList.contains('reflow')) return;
    const source = video.readyState >= 2 && (video.currentTime > 0 || !video.paused) ? video : still;
    if (!source || (source === still && !still.naturalWidth)) return;
    ctx.drawImage(source, 640, 0, 320, 240, 0, 0, 320, 240);
    ctx.drawImage(source, 640, 240, 320, 240, 320, 0, 320, 240);
  }
  const requestFrame = video.requestVideoFrameCallback?.bind(video) ?? requestAnimationFrame;
  const cancelFrame = video.cancelVideoFrameCallback?.bind(video) ?? cancelAnimationFrame;
  function syncWrist() {
    if (wristFrame) cancelFrame(wristFrame);
    wristFrame = 0;
    if (!screen.classList.contains('reflow') || video.paused || video.ended) return;
    wristFrame = requestFrame(function draw() {
      drawWrist();
      wristFrame = requestFrame(draw);
    });
  }
  function isFull() {
    return document.fullscreenElement === player || player.classList.contains('expanded');
  }
  function resizeFilm() {
    const stacked = mobile.matches && !isFull();
    screen.classList.toggle('reflow', stacked);
    if (stacked) screen.insertBefore(canvas, $('.viewframe'));
    else canvas.remove();
    drawWrist();
    syncWrist();
    icon($('#expand'), isFull() ? 'collapse' : 'full');
    $('#expand').setAttribute('aria-label', isFull() ? 'Exit full screen' : 'Enter full screen');
  }
  mobile.addEventListener('change', resizeFilm);
  document.addEventListener('fullscreenchange', resizeFilm);
  async function fullscreen() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (player.classList.contains('expanded')) {
      player.classList.remove('expanded');
      resizeFilm();
      return;
    }
    if (player.requestFullscreen) {
      try {
        await player.requestFullscreen();
        return;
      } catch {}
    }
    if (video.webkitEnterFullscreen && video.readyState >= 1) {
      try {
        video.webkitEnterFullscreen();
        return;
      } catch {}
    }
    player.classList.add('expanded');
    resizeFilm();
  }
  $('#expand').onclick = fullscreen;
  function activity() {
    player.classList.remove('idle');
    clearTimeout(timer);
    if (!video.paused && $('#rates').hidden)
      timer = setTimeout(() => player.classList.add('idle'), 2900);
  }
  ['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach((event) =>
    player.addEventListener(event, activity),
  );
  const chapters = [],
    progress = $('#progress'),
    timeLabel = $('#time'),
    totalLabel = $('#total');
  function updateTime(t = video.currentTime) {
    const d = duration();
    if (Number(scr.max) !== d) scr.max = d;
    scr.value = t;
    progress.style.width = 100 * clamp(t / d, 1) + '%';
    const timeText = clock(t),
      totalText = clock(d);
    if (scr.getAttribute('aria-valuetext') !== timeText + ' of ' + totalText) {
      timeLabel.textContent = timeText;
      totalLabel.textContent = totalText;
      scr.setAttribute('aria-valuetext', timeText + ' of ' + totalText);
    }
    chapters.forEach((b) =>
      b.classList.toggle('current', Math.abs(Number(b.dataset.at) - t) < 1.7),
    );
  }
  function syncPlaying() {
    const running = !video.paused && !video.ended;
    player.classList.toggle('playing', running);
    $('#bigPlay').setAttribute(
      'aria-label',
      video.ended ? 'Replay demonstration' : 'Play demonstration',
    );
    play.setAttribute('aria-label', running ? 'Pause' : 'Play');
    icon(play, running ? 'pause' : 'play');
    activity();
    syncWrist();
    if (!running) drawWrist();
  }
  function safePlay() {
    video.playbackRate = speed;
    video.play().catch((err) => {
      if (err.name !== 'AbortError') syncPlaying();
    });
  }
  function toggle() {
    if (!video.paused) {
      video.pause();
      return;
    }
    if (video.ended) video.currentTime = 0;
    safePlay();
  }
  play.onclick = toggle;
  $('#bigPlay').onclick = toggle;
  video.onclick = toggle;
  canvas.onclick = toggle;
  ['play', 'pause', 'ended', 'playing'].forEach((e) => video.addEventListener(e, syncPlaying));
  video.addEventListener('timeupdate', () => {
    if (!scrubbing) updateTime();
  });
  ['seeked', 'loadeddata'].forEach((event) => video.addEventListener(event, drawWrist));
  video.addEventListener('loadedmetadata', () => {
    video.playbackRate = speed;
    if (pendingTime !== null) {
      video.currentTime = pendingTime;
      pendingTime = null;
    }
    updateTime();
  });
  video.addEventListener('error', () => {
    if (!video.error) return;
    if (useAV1) {
      useAV1 = false;
      const resume = play.getAttribute('aria-label') === 'Pause';
      pendingTime ??= video.currentTime;
      video.src = $('#direct').href;
      if (resume) safePlay();
      return;
    }
    $('.media-error').hidden = false;
    $('#bigPlay').hidden = true;
  });
  $('#reload').onclick = () => {
    loadTask(current, true);
  };
  function seek(t) {
    t = clamp(t, duration());
    if (video.readyState > 0) video.currentTime = t;
    else {
      pendingTime = t;
      video.preload = 'auto';
      if (video.networkState === 0) video.load();
    }
    updateTime(t);
    activity();
  }
  scr.addEventListener('pointerdown', (e) => {
    wasRunning = !video.paused;
    scrubbing = true;
    video.pause();
    try {
      scr.setPointerCapture(e.pointerId);
    } catch {}
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((ev) =>
    scr.addEventListener(ev, () => {
      if (!scrubbing) return;
      scrubbing = false;
      seek(Number(scr.value));
      if (wasRunning) safePlay();
    }),
  );
  scr.oninput = () => {
    if (scrubbing) updateTime(Number(scr.value));
    else seek(Number(scr.value));
  };
  scr.onpointermove = (e) => {
    const box = scr.getBoundingClientRect();
    const f = clamp((e.clientX - box.left) / box.width, 1);
    $('#bubble').style.left = f * 100 + '%';
    $('#bubble').textContent = clock(duration() * f);
  };
  const closeRates = () => {
    $('#rates').hidden = true;
    rate.setAttribute('aria-expanded', 'false');
  };
  rate.onclick = () => {
    const expanded = $('#rates').hidden;
    $('#rates').hidden = !expanded;
    rate.setAttribute('aria-expanded', String(expanded));
    if (expanded) clearTimeout(timer);
  };
  $$('[data-rate]').forEach(
    (btn) =>
      (btn.onclick = () => {
        speed = Number(btn.dataset.rate);
        press('#rates', 'rate', speed);
        video.playbackRate = speed;
        rate.textContent = speed + '×';
        rate.setAttribute('aria-label', 'Playback speed, ' + speed + ' times');
        closeRates();
        rate.focus();
        activity();
      }),
  );
  function loadTask(id, autoplay) {
    current = id;
    const task = tasks[id];
    pendingTime = null;
    shouldResume = false;
    scrubbing = false;
    $('.media-error').hidden = true;
    $('#bigPlay').hidden = false;
    video.pause();
    press('#tasks', 'task', id);
    $('#name').textContent = task.title;
    $('#description').textContent = task.desc;
    video.setAttribute('aria-label', task.title);
    still = new Image();
    still.onload = drawWrist;
    still.src = 'images/' + id + '.webp';
    video.poster = still.src;
    const fallback = 'media/' + id + '.mp4?v=2';
    const src = useAV1 ? 'media/' + id + '.av1.mp4' : fallback;
    $('#direct').href = fallback;
    if (video.getAttribute('src') !== src || video.error) video.src = src;
    video.preload = autoplay || !navigator.connection?.saveData ? 'auto' : 'metadata';
    $('#chapters').replaceChildren();
    chapters.length = 0;
    $('#ticks').replaceChildren();
    task.chapters.forEach(([n, label], i) => {
      const t = n / 30 + 0.001;
      const b = el('button', '', 'chapter');
      b.dataset.at = t;
      b.setAttribute('aria-label', label + ' at ' + t.toFixed(1) + ' seconds');
      const img = el('img');
      img.fetchPriority = 'low';
      img.src = 'images/' + id + '-' + i + '.webp';
      img.alt = '';
      img.loading = 'lazy';
      const cap = el('span');
      cap.append(el('b', label), el('small', clock(t) + '.' + ((n % 30) / 30).toFixed(1).slice(-1)));
      b.append(img, cap);
      b.onclick = () => {
        seek(t);
        if (video.ended) video.pause();
      };
      $('#chapters').append(b);
      chapters.push(b);
      const tick = el('i');
      tick.style.left = (100 * t) / task.duration + '%';
      $('#ticks').append(tick);
    });
    resizeFilm();
    updateTime(0);
    syncPlaying();
    if (autoplay) safePlay();
  }
  $$('[data-task]').forEach(
    (btn) =>
      (btn.onclick = () => {
        if (btn.dataset.task === current) {
          if (video.paused) safePlay();
          return;
        }
        loadTask(btn.dataset.task, true);
      }),
  );
  loadTask(
    current,
    !reduced.matches &&
      !navigator.connection?.saveData &&
      (!location.hash || ['#demos', '#top'].includes(location.hash)),
  );
  function autoVisibility(hidden) {
    if (hidden) {
      if (!video.paused) {
        shouldResume = true;
        video.pause();
      }
    } else if (shouldResume && !document.hidden && !info.open) {
      shouldResume = false;
      safePlay();
    }
  }
  let onScreen = true;
  const playerObserver = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (!isFull()) autoVisibility(!onScreen);
  });
  playerObserver.observe(player);
  document.addEventListener('visibilitychange', () => autoVisibility(document.hidden || !onScreen));
  function show(title, content, wide) {
    autoVisibility(true);
    $('#modal-title').textContent = title;
    info.classList.toggle('wide-modal', wide);
    body.replaceChildren(content);
    info.showModal();
  }
  $('#instruction').onclick = () => show('Task instruction', el('p', tasks[current].text), false);
  $('#architecture').onclick = () => {
    const im = el('img');
    im.src = 'images/architecture.webp';
    im.alt =
      'World DiT, Action DiT, recurrent memory updates, historical sampling, and training and inference attention masks.';
    show('WorldMemory architecture', im, true);
  };
  info.addEventListener('close', () => autoVisibility(!onScreen));
  $('#close').onclick = () => info.close();
  info.addEventListener('click', (e) => {
    if (e.target === info) {
      const b = info.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        info.close();
    }
  });
  $$('[data-pour]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const first = btn.dataset.pour === '1';
        press('#pours', 'pour', btn.dataset.pour);
        $('#prior').src = 'images/recall-' + (first ? 'first' : 'second') + '-pour.webp';
        $('#prevLabel').textContent = first ? 'First pour' : 'Second pour';
        $('#prior').alt = first
          ? 'Robot pouring sauce for the first time'
          : 'Robot pouring sauce a second time';
        $('#next').src = 'images/' + (first ? 'recall-second-pour' : 'future') + '.webp';
        $('#next').alt = first
          ? 'Robot tilting the bottle again'
          : 'Carrying the cookies to the microwave';
        $('#nextLabel').textContent = first ? 'Pour again' : 'Move the cookies';
      }),
  );
  $$('[data-mode]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const mode = btn.dataset.mode,
          swapped = mode === 'swap';
        press('#swap', 'mode', mode);
        $('.swap-board').classList.toggle('swapped', swapped);
        ['a', 'b'].forEach((k) => {
          const lid = (k === 'a') === swapped ? 'Right' : 'Middle';
          $('#out-' + k).src = 'images/' + k + '-' + mode + '.webp';
          $('#out-' + k).alt = 'Robot lifts the ' + lid.toLowerCase() + ' lid';
          $('#choice-' + k).textContent = lid;
        });
        $('#explanation').textContent = swapped
          ? 'Both choices reverse. The robot reaches for green’s location in the other episode and uncovers blue instead.'
          : 'With its own memory, the robot lifts the correct lid in both episodes and finds green.';
      }),
  );
  const datasets = {
    real: {
      description:
        'Mean success across four real-world tasks. WorldMemory completed 85 of 120 trials, 30 percentage points ahead of the strongest baseline.',
      columns: ['Method', 'Bread', 'Mahjong', 'Blocks', 'Cups', 'Mean'],
      rows: [
        ['WorldMemory', 86.67, 60, 63.33, 73.33, 70.83],
        ['π0.6-Mem', 53.33, 36.67, 23.33, 50, 40.83],
        ['Phoenix', 23.33, 6.67, 6.67, 20, 14.17],
        ['π0.5', 6.67, 0, 0, 13.33, 5],
      ],
      note: 'Each policy ran 30 trials per task on a dual-arm robot. All values are success rates (%).',
    },
    rmb: {
      description:
        'Task success on RMBench, where robots must use information that has disappeared from view. WorldMemory leads MemoryWAM by 3.67 percentage points.',
      columns: ['Method', 'Success'],
      rows: [
        ['WorldMemory', 86.67],
        ['WorldMemory|without memory pretraining', 85.22],
        ['MemoryWAM †', 83],
        ['EvoMem-VLA', 80.7],
        ['LingBot-VA †', 78.2],
        ['EventVLA', 67.8],
        ['Mem-0 †', 42],
        ['MemoryVLA', 41.7],
        ['π0.5', 10.4],
        ['X-VLA †', 9.8],
        ['FastWAM', 5.9],
      ],
      note: 'Success rates (%) across nine tasks, with 100 evaluation episodes each. WorldMemory trains jointly on 50 demonstrations per task. † Per-task training. Baseline results are publicly reported.',
    },
    arena: {
      description:
        'Full-task success on RoboMemArena, a simulated kitchen benchmark. WorldMemory completes 90.83% of task stages on average.',
      columns: ['Method', 'Full task', 'Stages'],
      rows: [
        ['WorldMemory', 82.46, 90.83],
        ['WorldMemory|without memory pretraining', 75.85, 86.21],
        ['Astra (Codex)', 67.31, 85.46],
        ['HarnessWAM', 59.6, 69.9],
        ['RoboFoundry', 53.5, 72.8],
        ['FrameSamp+Modul', 46.2, 63.9],
        ['PrediMem', 38.5, 55.2],
        ['MemER', 27.3, 49.1],
        ['π0.5', 21.5, 38.7],
        ['HiF-VLA', 16.9, 39.8],
        ['MemoryVLA', 15, 35.3],
      ],
      note: 'Full-task success and average stage completion (%) across 26 tasks, with 50 evaluation episodes each. WorldMemory trains jointly on 100 demonstrations per task. Baseline results are publicly reported.',
    },
  };
  function results(id) {
    const group = datasets[id];
    press('#benchmarks', 'bench', id);
    $('#scores').replaceChildren(
      el('b', group.rows[0][id === 'real' ? 5 : 1].toFixed(2) + '%'),
      el('p', group.description),
    );
    const table = $('#table');
    table.replaceChildren();
    table.dataset.bench = id;
    table.setAttribute('aria-label', $('[data-bench="' + id + '"]').textContent + ' results in percent');
    const head = table.createTHead().insertRow(),
      list = table.createTBody();
    group.columns.forEach((c) => {
      const th = el('th', c);
      th.scope = 'col';
      head.append(th);
    });
    group.rows.forEach(([name, ...numbers], i) => {
      const tr = list.insertRow(),
        parts = name.split('|');
      const th = el('th', parts[0]);
      th.scope = 'row';
      tr.append(th);
      if (id === 'real' && !i) {
        th.replaceChildren(el('span', 'WorldMemory', 'long-model'), el('span', 'Ours', 'short-model'));
      }
      if (parts[1]) th.append(el('small', parts[1]));
      if (!i) tr.className = 'ours';
      numbers.forEach((score) => {
        tr.insertCell().textContent = score.toFixed(2);
      });
    });
    $('#protocol').textContent = group.note;
    $('.data-table').scrollLeft = 0;
  }
  $$('[data-bench]').forEach((btn) => (btn.onclick = () => results(btn.dataset.bench)));
  results('real');
  function navOpen(isOpen) {
    $('.nav-trigger').setAttribute('aria-expanded', String(isOpen));
    $('.nav-trigger').setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
    $('#nav').classList.toggle('open', isOpen);
    icon($('.nav-trigger'), isOpen ? 'close' : 'menu');
  }
  $('.nav-trigger').onclick = () => navOpen(!$('#nav').classList.contains('open'));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.rate')) closeRates();
    if (!e.target.closest('.nav-trigger')) navOpen(false);
  });
  const anchors = $$('nav a');
  function activeNav() {
    let active = anchors[0];
    for (const a of anchors) if ($(a.hash).getBoundingClientRect().top <= 130) active = a;
    if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 6)
      active = anchors.at(-1);
    for (const a of anchors)
      if (a === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
  }
  window.addEventListener('scroll', activeNav, { passive: true });
  activeNav();
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      navOpen(false);
      closeRates();
      if (player.classList.contains('expanded')) fullscreen();
      return;
    }
    if (
      !onScreen ||
      info.open ||
      e.metaKey ||
      e.altKey ||
      e.ctrlKey ||
      e.target.closest('a,button,input,select,textarea,[contenteditable]')
    )
      return;
    if (e.code === 'Space' || e.key.toLowerCase() === 'k') {
      e.preventDefault();
      toggle();
    }
    if (e.key.toLowerCase() === 'f') fullscreen();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      seek(video.currentTime + (e.key === 'ArrowLeft' ? -5 : 5));
    }
  });
})();
