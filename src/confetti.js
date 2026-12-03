const CONFETTI_COLORS = [
  '#ffd166', // champagne gold
  '#f3c669', // warm gold
  '#e63946', // cranberry crimson
  '#c1121f', // deep red
  '#52b788', // pine emerald
  '#95d5b2', // frosted mint
  '#fdf8f0', // snow ivory
];

const SHAPES = ['ribbon', 'ribbon', 'star', 'circle'];

/**
 * Dört köşeli yılbaşı yıldızı çizer.
 */
function drawStar(ctx, radius) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.42;
    const angle = (i * Math.PI) / 4;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/**
 * Yılbaşı temalı konfeti patlamasını başlatır.
 */
export function launchFestiveConfetti(canvas) {
  if (!canvas) return () => {};
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return () => {};
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resize();
  window.addEventListener('resize', resize);

  const particles = [];

  function spawnBurst(originX, originY, count, spreadMin, spreadMax, speedMin, speedMax) {
    for (let i = 0; i < count; i += 1) {
      const angle = spreadMin + Math.random() * (spreadMax - spreadMin);
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x: originX,
        y: originY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 6 + Math.random() * 6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        shape: SHAPES[Math.floor(Math.random() * SHAPES.length)],
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.16,
        tilt: Math.random() * Math.PI * 2,
        tiltSpeed: 0.06 + Math.random() * 0.08,
        gravity: 0.16 + Math.random() * 0.09,
        drag: 0.985,
        alpha: 1,
      });
    }
  }

  // Üst ve yanlardan kutlama patlaması
  spawnBurst(width * 0.2, height * 0.35, 55, -Math.PI * 0.45, -Math.PI * 0.05, 6, 14);
  spawnBurst(width * 0.8, height * 0.35, 55, -Math.PI * 0.95, -Math.PI * 0.55, 6, 14);
  spawnBurst(width * 0.5, height * 0.15, 65, 0.15 * Math.PI, 0.85 * Math.PI, 3, 9);

  let rafId = 0;
  let active = true;

  function frame() {
    if (!active) return;

    ctx.clearRect(0, 0, width, height);

    for (let i = particles.length - 1; i >= 0; i -= 1) {
      const p = particles[i];
      p.vx *= p.drag;
      p.vy = p.vy * p.drag + p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.rotationSpeed;
      p.tilt += p.tiltSpeed;

      if (p.y > height * 0.82) {
        p.alpha -= 0.02;
      }

      if (p.alpha <= 0 || p.y > height + 40) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;

      if (p.shape === 'ribbon') {
        const scaleY = Math.cos(p.tilt);
        ctx.scale(1, Math.abs(scaleY) < 0.2 ? 0.2 : scaleY);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
      } else if (p.shape === 'star') {
        drawStar(ctx, p.size * 0.58);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.34, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    if (particles.length > 0) {
      rafId = requestAnimationFrame(frame);
    } else {
      ctx.clearRect(0, 0, width, height);
      cleanup();
    }
  }

  function cleanup() {
    active = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener('resize', resize);
  }

  rafId = requestAnimationFrame(frame);
  return cleanup;
}
