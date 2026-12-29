'use strict';

(() => {
  const tasks = {
    toast: {
      title: 'Toasting bread in two batches',
      desc: 'After the first two slices go back on their plates, the table looks the same. The robot must remember which pair still needs toasting.',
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
      title: 'Matching a tile to a die roll',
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
      title: 'Returning blocks to their original spots',
      desc: 'The robot always picks up red from the same card. Where it puts red back depends on which cup originally hid it.',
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
  const duration = () => tasks[current].duration;
  video.controls = false;
  video.muted = true;
  const cinema = $('#cinema');
  const quality = $('#quality');
  const codecs = { av1: 'video/mp4; codecs="av01.0.04M.08"', avc: 'video/mp4; codecs="avc1.64001F"' };
  const chunks = {
    toast: {
      av1: {
        low: [
          747, 75150, 170836, 258001, 329058, 415186, 495353, 568807, 658489, 729838, 807221, 896990,
          970407, 1055594, 1132425, 1206906, 1290442, 1367793, 1378458,
        ],
        high: [
          731, 345201, 724480, 1056363, 1375251, 1728279, 2062131, 2390952, 2743348, 3059339, 3400328,
          3746078, 4079574, 4420374, 4755292, 5083118, 5418865, 5754132, 5787495,
        ],
      },
      avc: {
        low: [
          745, 48164, 131575, 242556, 336463, 451294, 549876, 649603, 745251, 822753, 869923, 964504,
          1065830, 1183047, 1271357, 1369717, 1481635, 1538858, 1546845,
        ],
        high: [
          745, 398706, 913745, 1547591, 2116631, 2791986, 3407071, 4033323, 4636131, 5184568, 5622679,
          6240257, 6881992, 7583273, 8184937, 8852904, 9543452, 10054798, 10119169,
        ],
      },
    },
    mahjong: {
      av1: {
        low: [747, 69459, 168220, 251811, 331668, 412419, 485834, 568609, 649349, 715603],
        high: [731, 340911, 724131, 1041554, 1379677, 1722759, 2045815, 2391726, 2720916, 3037624],
      },
      avc: {
        low: [745, 64170, 172977, 269266, 361280, 472923, 580621, 648678, 753172, 813428],
        high: [745, 468607, 1052804, 1657950, 2241882, 2926627, 3612528, 4155671, 4801516, 5302204],
      },
    },
    blocks: {
      av1: {
        low: [
          747, 78107, 173543, 253623, 334917, 414725, 490770, 571452, 650190, 731123, 796749, 887476,
          970477, 1050007, 1128734, 1208390, 1288078, 1366896, 1439658, 1456004,
        ],
        high: [
          731, 347300, 722508, 1052390, 1389187, 1728896, 2057655, 2398319, 2729638, 3066346, 3377110,
          3739112, 4075713, 4419049, 4746743, 5084132, 5414971, 5748671, 6076143, 6135823,
        ],
      },
      avc: {
        low: [
          745, 60056, 152356, 261299, 384486, 495598, 594021, 654580, 752302, 838301, 881853, 969548,
          1081034, 1191533, 1287142, 1385142, 1455986, 1546250, 1606638, 1618399,
        ],
        high: [
          745, 455324, 988948, 1651342, 2310671, 3002740, 3644673, 4145845, 4776921, 5373716, 5808987,
          6380849, 7019395, 7681817, 8292323, 8924547, 9458982, 10092835, 10610467, 10680726,
        ],
      },
    },
    cups: {
      av1: {
        low: [
          747, 75133, 169944, 253436, 332108, 402827, 491432, 570353, 652043, 733285, 810903, 892859,
          970783, 1046762, 1130950, 1208610, 1270456,
        ],
        high: [
          731, 342483, 717812, 1047603, 1389766, 1712539, 2054311, 2386825, 2732435, 3071509, 3400155,
          3748221, 4082158, 4413212, 4751724, 5081002, 5363815,
        ],
      },
      avc: {
        low: [
          745, 48034, 134804, 245983, 367710, 445196, 524498, 627947, 735001, 797344, 884435, 1017549,
          1125401, 1198061, 1289181, 1393434, 1436884,
        ],
        high: [
          745, 400739, 911069, 1549429, 2238076, 2806583, 3341041, 3976979, 4622147, 5119091, 5701196,
          6469007, 7172027, 7725620, 8331377, 8994247, 9363707,
        ],
      },
    },
  };
  const net = navigator.connection;
  const av1 = Boolean(video.canPlayType(codecs.av1));
  const motion = $('#motion');
  const reels = $$('.clip video');
  let animate =
    !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !net?.saveData &&
    !/2g/.test(net?.effectiveType || '');
  if (net?.downlink && net.downlink < 0.65) animate = false;
  let galleryVisible = false;
  let session;
  let bandwidth = 0;

  function preview(v) {
    if (!v.src) {
      const key = v.closest('.reel').dataset.task;
      const base = 'teasers/' + key + '.clip';
      v.muted = true;
      v.onerror = () => {
        if (!v.src.endsWith('av1.mp4')) return;
        v.src = base + '.mp4';
        refreshGallery();
      };
      v.src = base + (av1 ? 'av1' : '') + '.mp4';
    }
    v.play().catch(() => {});
  }
  function refreshGallery() {
    const active = animate && galleryVisible && !document.hidden && !cinema.open && !info.open;
    const label = animate ? 'Pause previews' : 'Play previews';
    motion.setAttribute('aria-label', label);
    motion.querySelector('span').textContent = label;
    icon(motion, animate ? 'pause' : 'play');
    for (const v of reels) {
      if (active) preview(v);
      else {
        v.pause();
        if (
          cinema.open &&
          v.src &&
          v.networkState === v.NETWORK_LOADING &&
          v.readyState < v.HAVE_ENOUGH_DATA
        ) {
          v.removeAttribute('src');
          v.load();
        }
      }
    }
  }
  motion.onclick = () => {
    animate = !animate;
    refreshGallery();
  };
  new IntersectionObserver(([entry]) => {
    galleryVisible = entry.isIntersecting;
    refreshGallery();
  }).observe($('.reels'));

  function knownSpeed() {
    if (bandwidth) return bandwidth;
    const transfers = performance
      .getEntriesByType('resource')
      .filter(
        (e) =>
          e.transferSize > 20000 && e.responseEnd > e.responseStart && e.name.startsWith(location.origin),
      )
      .map((e) => (e.transferSize * 8) / Math.max(1, e.duration) / 1000);
    return transfers.length ? Math.max(...transfers) : net?.downlink || 0;
  }
  function stopMedia() {
    session?.stop();
    session = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
    player.classList.remove('loading');
  }
  function progressive(t = 0, resume = true) {
    session?.stop();
    session = null;
    $('.quality').hidden = true;
    pendingTime = t;
    video.src = $('#direct').href;
    if (resume) safePlay();
  }
  function startMedia(key) {
    const codec =
      window.MediaSource && Object.keys(codecs).find((c) => MediaSource.isTypeSupported(codecs[c]));
    if (!codec || location.protocol === 'file:') return progressive();
    $('.quality').hidden = false;
    const media = new MediaSource();
    const src = URL.createObjectURL(media);
    const length = tasks[key].duration;
    const tracks = chunks[key][codec];
    const max = tracks.low.length - 1;
    const life = new AbortController();
    const opts = { signal: life.signal };
    const headers = {};
    const loaded = new Map();
    let buffer,
      currentTrack,
      request,
      busy = false,
      forceLow = false;
    let speedEstimate = knownSpeed();
    const segment = () => Math.max(0, Math.min(max - 1, Math.floor(video.currentTime / 4)));
    const fallback = () => {
      if (!life.signal.aborted) progressive(pendingTime ?? video.currentTime, !video.paused || video.error);
    };
    function choose(index) {
      if (quality.value !== 'auto') return quality.value;
      if (forceLow || net?.saveData) return 'low';
      const cost = ((tracks.high[index + 1] - tracks.high[index]) * 8) / 1e6;
      return speedEstimate > Math.max(1.2, cost * speed * 0.37) ? 'high' : 'low';
    }
    function append(bytes) {
      return new Promise((resolve) => {
        buffer.addEventListener('updateend', resolve, { once: true });
        buffer.appendBuffer(bytes);
      });
    }
    async function pump() {
      if (busy || life.signal.aborted || !buffer || buffer.updating || media.readyState === 'closed')
        return;
      const here = segment();
      let index = here;
      while (loaded.has(index)) index++;
      if (index >= max) {
        if (media.readyState === 'open') media.endOfStream();
        return;
      }
      if (index > here + (video.paused ? 1 : Math.max(3, Math.ceil(speed * 3)))) return;
      const track = choose(index);
      const points = tracks[track];
      const needHeader = !headers[track] && index !== 0;
      const start = index || headers[track] ? points[index] : 0;
      const prime =
        index === 0 && !loaded.size && codec === 'avc' && track === 'low' && speedEstimate < 0.4;
      const end = points[index + (prime ? 2 : 1)];
      busy = true;
      const pending = new AbortController();
      request = { index, pending };
      let slow = false,
        timeout;
      async function range(first, last) {
        const response = await fetch('stream/' + key + '.' + codec + track + '.mp4', {
          signal: pending.signal,
          priority: 'high',
          headers: { Range: 'bytes=' + first + '-' + (last - 1) },
        });
        if (response.status !== 206) throw new Error('Range unavailable');
        const total = last - first;
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (bytes.length !== total) throw new Error('Incomplete range');
        return bytes;
      }
      try {
        const then = performance.now();
        if (quality.value === 'auto' && track === 'high') {
          const ahead = Math.max(0, index * 4 - video.currentTime) / speed;
          timeout = setTimeout(
            () => {
              slow = true;
              pending.abort();
            },
            Math.max(1250, Math.min(4200, ahead * 500)),
          );
        }
        if (needHeader) headers[track] = await range(0, points[0]);
        const data = await range(start, end);
        clearTimeout(timeout);
        const elapsed = Math.max(1, performance.now() - then);
        const measured = (data.length * 8) / elapsed / 1000;
        speedEstimate = bandwidth = speedEstimate
          ? Math.min(measured, 0.35 * speedEstimate + 0.65 * measured)
          : measured;
        if (life.signal.aborted) return;
        if (start === 0) headers[track] = data.slice(0, points[0]);
        if (start !== 0 && currentTrack !== track) await append(headers[track]);
        if (life.signal.aborted) return;
        await append(data);
        currentTrack = track;
        loaded.set(index, track);
        if (prime) loaded.set(1, track);
        forceLow = false;
      } catch (error) {
        if (slow) {
          forceLow = true;
          speedEstimate = 0;
        } else if (!pending.signal.aborted) {
          fallback();
          return;
        }
      } finally {
        clearTimeout(timeout);
        busy = false;
        request = null;
      }
      if (!life.signal.aborted) pump();
    }
    function jump() {
      if (request && !loaded.has(segment()) && request.index !== segment()) request.pending.abort();
      pump();
    }
    media.addEventListener(
      'sourceopen',
      () => {
        try {
          buffer = media.addSourceBuffer(codecs[codec]);
          media.duration = length;
          buffer.addEventListener('error', fallback, opts);
          pump();
        } catch {
          fallback();
        }
      },
      { once: true, signal: life.signal },
    );
    video.addEventListener('seeking', jump, opts);
    for (const event of ['timeupdate', 'play', 'ratechange']) video.addEventListener(event, pump, opts);
    quality.addEventListener(
      'change',
      () => {
        const next = segment() + 1;
        for (const index of loaded.keys())
          if (index >= next && loaded.get(index) !== choose(index)) loaded.delete(index);
        if (request && request.index >= next) request.pending.abort();
        pump();
      },
      opts,
    );
    session = {
      fallback,
      stop() {
        life.abort();
        request?.pending.abort();
        URL.revokeObjectURL(src);
      },
    };
    video.src = src;
    safePlay();
  }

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
    const w = (source.videoWidth || source.naturalWidth) / 3;
    const h = (source.videoHeight || source.naturalHeight) / 2;
    ctx.drawImage(source, w * 2, 0, w, h, 0, 0, 320, 240);
    ctx.drawImage(source, w * 2, h, w, h, 320, 0, 320, 240);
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
    if (!video.paused && $('#rates').hidden) timer = setTimeout(() => player.classList.add('idle'), 2900);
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
    const timeText = clock(t >= d - 0.001 ? Math.round(d) : t),
      totalText = clock(Math.round(d));
    if (scr.getAttribute('aria-valuetext') !== timeText + ' of ' + totalText) {
      timeLabel.textContent = timeText;
      totalLabel.textContent = totalText;
      scr.setAttribute('aria-valuetext', timeText + ' of ' + totalText);
    }
    chapters.forEach((b) => b.classList.toggle('current', Math.abs(Number(b.dataset.at) - t) < 1.7));
  }
  function syncPlaying() {
    const running = !video.paused && !video.ended;
    player.classList.toggle('playing', running);
    $('#bigPlay').setAttribute('aria-label', video.ended ? 'Replay demonstration' : 'Play demonstration');
    play.setAttribute('aria-label', running ? 'Pause' : 'Play');
    icon(play, running ? 'pause' : 'play');
    activity();
    syncWrist();
    if (!running) drawWrist();
  }
  for (const e of ['waiting', 'loadstart'])
    video.addEventListener(e, () => {
      if (cinema.open && !video.paused) player.classList.add('loading');
    });
  for (const e of ['playing', 'pause', 'ended'])
    video.addEventListener(e, () => player.classList.remove('loading'));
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
    if (!video.error || !cinema.open) return;
    if (session) {
      session.fallback();
      return;
    }
    player.classList.remove('loading');
    $('.media-error').hidden = false;
    $('#bigPlay').hidden = true;
  });
  $('#reload').onclick = () => {
    loadTask(current);
  };
  function seek(t) {
    t = clamp(t, duration());
    if (video.readyState > 0) video.currentTime = t;
    else {
      pendingTime = t;
      video.preload = 'auto';
      if (!session && video.networkState === 0) video.load();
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
  function loadTask(id) {
    stopMedia();
    closeRates();
    $('.cinema-body').scrollTop = 0;
    current = id;
    const task = tasks[id];
    pendingTime = null;
    shouldResume = false;
    scrubbing = false;
    $('.media-error').hidden = true;
    $('#bigPlay').hidden = false;
    video.pause();
    const index = Object.keys(tasks).indexOf(id) + 1;
    $('#counter').textContent = 'Task 0' + index + ' / 04';
    $('#name').textContent = task.title;
    $('#description').textContent = task.desc;
    video.setAttribute('aria-label', task.title);
    still = new Image();
    still.fetchPriority = 'low';
    still.onload = drawWrist;
    still.src = 'images/' + id + '.webp?v=4';
    video.poster = still.src;
    $('#direct').href = 'media/' + id + '.mp4';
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
      img.src = 'images/' + id + '-' + i + '.webp?v=4';
      img.alt = '';
      img.loading = 'lazy';
      const cap = el('span');
      cap.append(el('b', label), el('small', clock(t)));
      b.append(img, cap);
      b.onclick = () => {
        seek(t);
        safePlay();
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
    startMedia(id);
  }
  $$('.reel').forEach((btn) => {
    btn.onclick = () => {
      cinema.showModal();
      refreshGallery();
      loadTask(btn.dataset.task);
    };
  });
  function switchTask(by) {
    const ids = Object.keys(tasks);
    loadTask(ids[(ids.indexOf(current) + by + ids.length) % ids.length]);
  }
  $('#back').onclick = () => switchTask(-1);
  $('#nextTask').onclick = () => switchTask(1);
  $('#exit').onclick = () => cinema.close();
  cinema.addEventListener('click', (e) => {
    const box = cinema.getBoundingClientRect();
    if (
      e.target === cinema &&
      (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    )
      cinema.close();
  });
  cinema.addEventListener('close', () => {
    shouldResume = false;
    stopMedia();
    player.classList.remove('expanded');
    clearTimeout(timer);
    refreshGallery();
  });
  $$('[data-panel]').forEach((button) => {
    button.onclick = () => {
      const panel = document.getElementById(button.dataset.panel);
      show(panel.dataset.title, panel.content.cloneNode(true), false);
    };
  });
  function autoVisibility(hidden) {
    if (!cinema.open) return;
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
  let onScreen = false;
  const playerObserver = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    if (!isFull()) autoVisibility(!onScreen);
  });
  playerObserver.observe(player);
  document.addEventListener('visibilitychange', () => {
    refreshGallery();
    autoVisibility(document.hidden || !onScreen);
  });
  function show(title, content, wide) {
    autoVisibility(true);
    $('#modal-title').textContent = title;
    info.classList.toggle('wide-modal', wide);
    body.replaceChildren(content);
    info.showModal();
    refreshGallery();
  }
  $('#instruction').onclick = () => show('Task instruction', el('p', tasks[current].text), false);
  $('#architecture').onclick = () => {
    const im = el('img');
    im.src = 'images/architecture.webp';
    im.alt =
      'World DiT, Action DiT, recurrent memory updates, historical sampling, and training and inference attention masks.';
    im.tabIndex = 0;
    im.title = 'Zoom in or out';
    im.onclick = () => {
      im.classList.toggle('magnified');
      body.scrollTo(0, 0);
    };
    im.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        im.click();
      }
    };
    show('WorldMemory architecture', im, true);
  };
  info.addEventListener('close', () => {
    refreshGallery();
    autoVisibility(!onScreen);
  });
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
        $('#next').alt = first ? 'Robot tilting the bottle again' : 'Carrying the cookies to the microwave';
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
          const donor = swapped ? (k === 'a' ? 'B' : 'A') : k.toUpperCase();
          $('#from-' + k).textContent = 'Memory ' + donor;
          const lid = (k === 'a') === swapped ? 'Right' : 'Middle';
          $('#out-' + k).src = 'images/' + k + '-' + mode + '.webp';
          $('#out-' + k).alt = 'Robot lifts the ' + lid.toLowerCase() + ' lid';
          $('#choice-' + k).textContent = lid;
        });
        $('#explanation').textContent = swapped
          ? 'Both choices reverse. The robot uncovers blue each time, reaching for the lid that hid green in the other episode.'
          : 'With its own memory, the robot finds green under the middle lid in A and the right lid in B.';
      }),
  );
  const windows = [
    [65.982228, 0.011325],
    [65.683216, -0.031551],
    [66.597952, 0.038322],
    [66.239828, 31.944286],
  ];
  const plot = $('#windows');
  const lossSeries = ['historical', 'predictive'];
  const change = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(Math.abs(v) < 0.1 ? 3 : 2) + '%';
  function selectWindow(i) {
    const [recall, future] = windows[i];
    press('#windows', 'window', i);
    $('#recall-value').textContent = change(recall);
    $('#future-value').textContent = change(future);
    $('#window-number').textContent = i + 1;
    $('#red-window').setAttribute('aria-hidden', String(i === 3));
    $('#green-window').setAttribute('aria-hidden', String(i !== 3));
  }
  lossSeries.forEach((name, j) => {
    const points = windows.map((pair, i) => [50 + i * 100, 72 - pair[j]].join(','));
    plot.querySelector('polyline.' + name).setAttribute('points', points.join(' '));
  });
  const windowButtons = windows.map(([recall, future], i) => {
    const button = el('button');
    button.type = 'button';
    button.dataset.window = i;
    button.setAttribute(
      'aria-label',
      'Window ' +
        (i + 1) +
        ', historical recall ' +
        change(recall) +
        ', future prediction ' +
        change(future),
    );
    [recall, future].forEach((value, j) => {
      const marker = el('span', '', lossSeries[j]);
      marker.style.top = ((72 - value) / 80) * 100 + '%';
      button.append(marker);
    });
    button.append(el('b', 'Window ' + (i + 1)));
    button.onclick = () => selectWindow(i);
    button.onkeydown = (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + windows.length) % windows.length;
      windowButtons[j].focus();
      selectWindow(j);
    };
    plot.append(button);
    return button;
  });
  selectWindow(3);
  const datasets = {
    real: {
      description:
        'WorldMemory succeeded in 85 of 120 trials, 30 percentage points ahead of the strongest baseline.',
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
      description: 'WorldMemory completed 780 of 900 episodes, 3.67 percentage points ahead of MemoryWAM.',
      columns: ['Method', 'Success'],
      rows: [
        ['WorldMemory|with memory pretraining', 86.67],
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
        'WorldMemory completed 1,072 of 1,300 trials, 15.15 percentage points ahead of Astra (Codex) in task success.',
      columns: ['Method', 'TSR', 'CSR'],
      rows: [
        ['WorldMemory|with memory pretraining', 82.46, 90.83],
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
      note: 'TSR is the percentage of trials in which the robot completes every stage. CSR is the mean percentage of stages completed per trial. We train jointly on 26 kitchen tasks with 100 demonstrations per task and evaluate each task over 50 trials. Baseline results are publicly reported.',
    },
  };
  function results(id) {
    const group = datasets[id];
    press('#benchmarks', 'bench', id);
    $('#scores').replaceChildren(
      el('span', id === 'real' ? 'Mean success' : 'Task success', 'eyebrow'),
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
        const cell = tr.insertCell();
        cell.textContent = score.toFixed(2);
        if (id !== 'real') cell.style.setProperty('--ratio', score / 100);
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
    if (!e.target.closest('.nav-trigger') && $('#nav').classList.contains('open')) navOpen(false);
  });
  const anchors = $$('nav a');
  function activeNav() {
    let active;
    for (const a of anchors) if ($(a.hash).getBoundingClientRect().top <= 155) active = a;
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
      if (!$('#rates').hidden || player.classList.contains('expanded')) e.preventDefault();
      navOpen(false);
      closeRates();
      if (player.classList.contains('expanded')) fullscreen();
      return;
    }
    if (
      !cinema.open ||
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
