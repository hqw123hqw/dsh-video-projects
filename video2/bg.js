// 章节配色背景 — 每章一套，不再全黑
const { createCanvas } = require('@napi-rs/canvas');
const C = require('./common');
const { W, H, rgba, grainPattern, fillRR, circle } = C;

function softBlob(ctx, x, y, r, color, a = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, a));
  g.addColorStop(0.55, rgba(color, a * 0.55));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function dotGrid(ctx, color, step = 56, r = 1.6, offset = false) {
  ctx.save(); ctx.fillStyle = color;
  for (let y = 0; y < H + step; y += step) {
    for (let x = 0; x < W + step; x += step) {
      const dx = offset && (Math.round(y / step) % 2) ? step / 2 : 0;
      ctx.beginPath(); ctx.arc(x + dx, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}
function gridLines(ctx, color, step = 64, lw = 1.5) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
  for (let x = 0; x <= W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
}
function plusMarks(ctx, color, step = 240, s = 8) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2;
  for (let y = step / 2; y < H; y += step) {
    for (let x = step / 2; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s); ctx.stroke();
    }
  }
  ctx.restore();
}
function diagLines(ctx, color, step = 80, lw = 2) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
  for (let x = -H; x < W + H; x += step) {
    ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke();
  }
  ctx.restore();
}
function gradient(ctx, c1, c2, x1 = 0, y1 = 0, x2 = W, y2 = H) {
  const g = ctx.createLinearGradient(x1, y1, x2, y2);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

function makeBg(theme) {
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F6EEDF'; ctx.fillRect(0, 0, W, H);

  if (theme === 'cream') {
    gradient(ctx, '#FBF4E8', '#F2E3CB');
    softBlob(ctx, 1660, 230, 580, '#FFD98F', 0.62);
    softBlob(ctx, 1500, 1040, 560, '#FFE7C2', 0.7);
    dotGrid(ctx, 'rgba(180,155,110,0.22)', 58, 1.5, true);
  } else if (theme === 'blueprint') {
    gradient(ctx, '#EAF3FF', '#D9E8FF');
    gridLines(ctx, 'rgba(47,107,255,0.075)', 64, 1.5);
    plusMarks(ctx, 'rgba(47,107,255,0.20)', 256, 8);
    softBlob(ctx, 1690, 930, 540, '#C3DAFF', 0.75);
  } else if (theme === 'apricot') {
    gradient(ctx, '#FFF2E4', '#FFE1C9');
    softBlob(ctx, 1650, 220, 580, '#FFD0A8', 0.68);
    softBlob(ctx, 250, 990, 520, '#FFE7CF', 0.75);
    ctx.save(); ctx.strokeStyle = 'rgba(210,120,70,0.07)'; ctx.lineWidth = 2;
    for (const r of [280, 360, 440]) { ctx.beginPath(); ctx.arc(1700, 920, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  } else if (theme === 'mint') {
    gradient(ctx, '#E8FCF4', '#C5EEEF');
    softBlob(ctx, 1650, 200, 560, '#B4EDE2', 0.75);
    softBlob(ctx, 240, 1000, 520, '#D8F8EF', 0.7);
    dotGrid(ctx, 'rgba(255,255,255,0.55)', 48, 2);
  } else if (theme === 'butter') {
    gradient(ctx, '#FFF8E1', '#FFEFC0');
    softBlob(ctx, 1620, 900, 560, '#FFE39A', 0.75);
    softBlob(ctx, 260, 160, 420, '#FFF1C2', 0.8);
    dotGrid(ctx, 'rgba(210,160,70,0.18)', 52, 1.8, true);
  } else if (theme === 'peach') {
    gradient(ctx, '#FFEEE2', '#FFD7BD');
    softBlob(ctx, 1660, 220, 560, '#FFC9A8', 0.68);
    softBlob(ctx, 240, 980, 520, '#FFE8D5', 0.78);
    ctx.save(); ctx.strokeStyle = 'rgba(200,110,70,0.08)'; ctx.lineWidth = 2;
    for (const r of [280, 360, 440]) { ctx.beginPath(); ctx.arc(1680, 900, r, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  } else if (theme === 'lilac') {
    gradient(ctx, '#F2EDFF', '#E4DCFF');
    softBlob(ctx, 1700, 230, 560, '#D6C8FF', 0.72);
    softBlob(ctx, 220, 960, 500, '#EFE8FF', 0.78);
    dotGrid(ctx, 'rgba(110,80,220,0.10)', 56, 1.6);
  } else if (theme === 'green') {
    gradient(ctx, '#E4F8F0', '#CDF0E4');
    softBlob(ctx, 1660, 230, 560, '#B9EADB', 0.72);
    softBlob(ctx, 250, 980, 520, '#DDF6EE', 0.78);
    diagLines(ctx, 'rgba(11,122,99,0.05)', 90, 2);
  } else if (theme === 'poster') {
    ctx.fillStyle = '#F8EFE2'; ctx.fillRect(0, 0, W, H);
    // 右上蓝色色块
    ctx.fillStyle = '#2F6BFF'; ctx.fillRect(1500, -100, 520, 380);
    // 右下方橙色大圆
    circle(ctx, 1850, 980, 320, '#E4572E');
    // 左下黄色条
    ctx.fillStyle = 'rgba(255,205,90,0.85)'; ctx.fillRect(0, 1020, 560, 60);
    dotGrid(ctx, 'rgba(31,36,51,0.055)', 60, 1.5, true);
    softBlob(ctx, 1050, 520, 560, '#FBE3CF', 0.5);
  } else if (theme === 'paper') {
    gradient(ctx, '#F8F5EE', '#F2EEE4');
    dotGrid(ctx, 'rgba(70,55,30,0.06)', 40, 1.2, true);
    softBlob(ctx, 1660, 200, 540, '#EDE6D8', 0.7);
  } else if (theme === 'split') {
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W / 2, H); ctx.clip();
    gradient(ctx, '#FAF5EA', '#F0E6D2');
    softBlob(ctx, 200, 920, 480, '#FFE6C3', 0.7);
    dotGrid(ctx, 'rgba(170,145,100,0.16)', 60, 1.4, true);
    ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.rect(W / 2, 0, W / 2, H); ctx.clip();
    gradient(ctx, '#254470', '#172B49');
    softBlob(ctx, 1700, 220, 520, '#3D5D8C', 0.65);
    dotGrid(ctx, 'rgba(255,255,255,0.10)', 70, 1.2, true);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(W / 2 - 1, 0, 2, H);
  } else if (theme === 'sunset') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#FFE9C4'); g.addColorStop(0.42, '#FFC69C');
    g.addColorStop(0.72, '#DD9590'); g.addColorStop(1, '#6F567C');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    softBlob(ctx, 1430, 690, 390, '#FFF1CE', 0.85);
  }

  // 纸张颗粒
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = grainPattern(ctx);
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
  // 暗角
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(40,30,20,0)');
  vg.addColorStop(1, 'rgba(40,30,20,0.085)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  return c;
}

const BG_CACHE = new Map();
function getBg(theme) {
  if (!BG_CACHE.has(theme)) BG_CACHE.set(theme, makeBg(theme));
  return BG_CACHE.get(theme);
}
function drawBg(ctx, theme) {
  ctx.drawImage(getBg(theme), 0, 0);
}

module.exports = { getBg, drawBg };
