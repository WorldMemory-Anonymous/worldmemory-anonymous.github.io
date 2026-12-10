'use strict';
(() => {
  const canvas = document.getElementById('waves');
  const headline = document.querySelector('.headline');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let pending;
  function draw() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const small = w <= 620,
      mid = w < 940;
    const edge = Math.max(0, (w - headline.getBoundingClientRect().width) / 2);
    if (edge < 1) return;
    let seed = 721071;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (const side of [0, 1]) {
      const m = side ? 1 : -1;
      const width = small ? w * 0.305 : mid ? w * 0.28 : Math.min(w * 0.344, (w - 443) * 0.59);
      ctx.save();
      if (side) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      const fog = ctx.createRadialGradient(0, h * 0.46, 0, 0, h * 0.48, width * 0.89);
      const color = side ? '104,93,243' : '54,150,255';
      fog.addColorStop(0, 'rgba(' + color + ',.10)');
      fog.addColorStop(1, 'rgba(' + color + ',0)');
      ctx.fillStyle = fog;
      ctx.fillRect(0, 0, width, h);
      const line = ctx.createLinearGradient(0, 0, width, 0);
      line.addColorStop(0, side ? '#7558ee' : '#228de9');
      line.addColorStop(0.44, side ? '#585cec' : '#4369f0');
      line.addColorStop(1, side ? '#237bd7' : '#4a36d9');
      const path = (t, v, layer) => {
        const falloff = 1 - t;
        let base, offset;
        if (layer === 1) {
          base = 0.51 + 0.22 * Math.sin(t * 5.2 + 0.2 * m);
          offset = 0.145 * Math.cos(t * 4.8) * v + 0.058 * Math.sin(v * 2.8 + t * 5.5);
        } else if (layer === 2) {
          base = 0.473 + 0.154 * Math.sin(t * 5.8 + 0.16 * m);
          offset = 0.18 * Math.cos(t * 5.9 - 1) * v;
        } else if (!side) {
          base = 0.51 - 0.18 * Math.cos(5.53 * t + 0.25) + 0.015 * Math.sin(9 * t);
          offset = 0.185 * Math.cos(6.16 * t + 0.26) * v + 0.12 * Math.sin(5.7 * t) * Math.sin(v * 1.92);
        } else {
          base = 0.51 - 0.184 * Math.cos(t * 5.48 - 0.48) + 0.041 * Math.cos(7.8 * t);
          offset =
            0.246 * Math.cos(5.05 * t + 0.4) * v - 0.093 * Math.sin(t * 6.28 + 0.5) * Math.cos(v * 2.4);
        }
        return h * (base + offset * (0.56 + 0.44 * falloff) + 0.03 * falloff * Math.sin(t * 10 + v * 2));
      };
      ctx.strokeStyle = line;
      for (let layer = 2; layer >= 0; layer--) {
        const count = layer === 0 ? 44 : layer === 1 ? 25 : 15;
        ctx.lineWidth = layer === 0 ? 0.82 : 0.63;
        for (let i = 0; i < count; i++) {
          const v = (i / (count - 1)) * 2 - 1;
          ctx.beginPath();
          ctx.globalAlpha =
            (layer === 0 ? 0.34 : layer === 1 ? 0.19 : 0.105) *
            (0.51 + 0.49 * Math.cos(v * 0.91)) *
            (small ? 0.65 : 1);
          for (let k = 0; k <= 150; k++) {
            const t = k / 150;
            const x = t * width,
              y = path(t, v, layer);
            if (!k) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }
      ctx.fillStyle = line;
      for (let i = 0; i < (small ? 360 : 2620); i++) {
        const t = rnd(),
          local = rnd() * 2 - 1,
          layer = rnd() < 0.61 ? 0 : 1;
        const x = t * width,
          y = path(t, local, layer) + (rnd() + rnd() + rnd() - 1.5) * h * (0.041 + 0.15 * rnd());
        const rad = (0.25 + rnd() ** 3 * 0.91) * (small ? 0.74 : 1);
        ctx.globalAlpha = (0.18 + 0.48 * rnd()) * (small ? 0.7 : 1);
        ctx.beginPath();
        ctx.arc(x, y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const fade = ctx.createLinearGradient(0, 0, Math.min(width, edge), 0);
      fade.addColorStop(0, '#fff');
      fade.addColorStop(0.3, small ? '#ffffff5c' : '#ffffffd9');
      fade.addColorStop(0.65, small ? '#ffffff0a' : '#ffffff65');
      fade.addColorStop(1, '#ffffff00');
      ctx.beginPath();
      ctx.rect(-1, 0, width + 3, h);
      ctx.clip();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, width + 2, h);
      ctx.restore();
    }
  }
  draw();
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(draw);
  });
  observer.observe(canvas);
  observer.observe(headline);
})();
