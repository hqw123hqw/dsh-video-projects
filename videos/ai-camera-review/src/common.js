// 公共绘图工具、图标、猫、背景 —— 基于 @napi-rs/canvas (Skia)
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');

GlobalFonts.registerFromPath('/system/fonts/MiSansVF.ttf', 'MiSans');
GlobalFonts.registerFromPath('/system/fonts/NotoSerifCJK-Regular.ttc', 'SerifSC');

const W = 1920, H = 1080, FPS = 30;
const DUR = 136.0;

// ---------- 数学 ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, p) => a + (b - a) * p;
const seg = (t, at, dur = 1) => clamp((t - at) / dur);
const E = {
  linear: (p) => p,
  outCubic: (p) => 1 - Math.pow(1 - clamp(p), 3),
  inCubic: (p) => Math.pow(clamp(p), 3),
  inOutCubic: (p) => { p = clamp(p); return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; },
  outQuint: (p) => 1 - Math.pow(1 - clamp(p), 5),
  inOutSine: (p) => -(Math.cos(Math.PI * clamp(p)) - 1) / 2,
  outBack: (p) => { p = clamp(p); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); },
  outQuart: (p) => 1 - Math.pow(1 - clamp(p), 4),
};
const anim = (t, at, dur = 0.5, fn = E.outCubic) => fn(seg(t, at, dur));

// ---------- 颜色 ----------
function hexRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
function rgba(hex, a = 1) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}
function mix(hexA, hexB, p) {
  const A = hexRgb(hexA), B = hexRgb(hexB);
  const c = A.map((v, i) => Math.round(lerp(v, B[i], clamp(p))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---------- 文本 ----------
function setFont(ctx, size, weight = 500, family = 'MiSans') {
  ctx.font = `${weight} ${size}px ${family}`;
}
function text(ctx, str, x, y, o = {}) {
  const {
    size = 40, weight = 500, color = '#1B2433', align = 'left', baseline = 'alphabetic',
    alpha = 1, spacing = 0, family = 'MiSans', stroke = null, strokeW = 0,
  } = o;
  ctx.save();
  ctx.globalAlpha *= alpha;
  setFont(ctx, size, weight, family);
  ctx.letterSpacing = spacing ? `${spacing}px` : '0px';
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeW;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillText(str, x, y);
  const w = ctx.measureText(str).width;
  ctx.restore();
  return w;
}
function measure(ctx, str, size, weight = 500, family = 'MiSans', spacing = 0) {
  ctx.save(); setFont(ctx, size, weight, family); ctx.letterSpacing = spacing ? `${spacing}px` : '0px';
  const w = ctx.measureText(str).width; ctx.restore(); return w;
}
function wrapLines(ctx, str, maxW, size, weight = 400, family = 'MiSans', spacing = 0) {
  setFont(ctx, size, weight, family);
  ctx.letterSpacing = spacing ? `${spacing}px` : '0px';
  const lines = [];
  for (const para of String(str).split('\n')) {
    let cur = '';
    for (const ch of para) {
      const test = cur + ch;
      if (cur && ctx.measureText(test).width > maxW) {
        lines.push(cur); cur = ch;
      } else cur = test;
    }
    lines.push(cur);
  }
  return lines;
}
function drawLines(ctx, lines, x, y, o = {}) {
  const { size = 40, weight = 400, color = '#1B2433', lh = 1.5, alpha = 1, align = 'left', family = 'MiSans' } = o;
  lines.forEach((ln, i) => text(ctx, ln, x, y + i * size * lh, { ...o, size, weight, color, alpha, align, family }));
  return y + lines.length * size * lh;
}

// ---------- 形状 ----------
function rrPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}
function fillRR(ctx, x, y, w, h, r, fill) {
  rrPath(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
}
function strokeRR(ctx, x, y, w, h, r, stroke, lw = 3) {
  rrPath(ctx, x, y, w, h, r); ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke();
}
function circle(ctx, x, y, r, fill, stroke = null, lw = 3) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function ellipse(ctx, x, y, rx, ry, fill, stroke = null, lw = 3) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function line(ctx, x1, y1, x2, y2, color, lw = 3, dash = null) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
}
function curvePath(ctx, pts, color, lw = 3, dash = null) {
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i += 2) ctx.quadraticCurveTo(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1]);
  ctx.stroke(); ctx.restore();
}
function arrow(ctx, x1, y1, x2, y2, color, lw = 4, head = 14, dash = null) {
  line(ctx, x1, y1, x2, y2, color, lw, dash);
  const a = Math.atan2(y2 - y1, x2 - x1);
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - Math.cos(a - 0.5) * head, y2 - Math.sin(a - 0.5) * head);
  ctx.lineTo(x2 - Math.cos(a + 0.5) * head, y2 - Math.sin(a + 0.5) * head);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function card(ctx, x, y, w, h, o = {}) {
  const { r = 28, fill = '#FFFFFF', stroke = null, sw = 3, shadow = true, sh = 10, alpha = 1, shadowColor = 'rgba(25,30,45,0.10)' } = o;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (shadow) fillRR(ctx, x, y + sh, w, h, r, shadowColor);
  if (fill) fillRR(ctx, x, y, w, h, r, fill);
  if (stroke) strokeRR(ctx, x, y, w, h, r, stroke, sw);
  ctx.restore();
}
function pill(ctx, str, x, y, o = {}) {
  const { size = 26, weight = 600, color = '#1B2433', bg = '#FFFFFF', padX = 24, h = 52, stroke = null, sw = 3, alpha = 1, spacing = 0, family = 'MiSans', shadow = false, iconFn = null } = o;
  setFont(ctx, size, weight, family);
  ctx.letterSpacing = spacing ? `${spacing}px` : '0px';
  const tw = ctx.measureText(str).width;
  const iconW = iconFn ? h * 0.55 : 0;
  const w = tw + padX * 2 + iconW;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (shadow) fillRR(ctx, x, y + 6, w, h, h / 2, 'rgba(25,30,45,0.10)');
  fillRR(ctx, x, y, w, h, h / 2, bg);
  if (stroke) strokeRR(ctx, x, y, w, h, h / 2, stroke, sw);
  if (iconFn) iconFn(ctx, x + padX + iconW * 0.4, y + h / 2, h * 0.52);
  text(ctx, str, x + padX + iconW, y + h / 2, { size, weight, color, alpha: 1, baseline: 'middle', family, spacing });
  ctx.restore();
  return w;
}

// ---------- 图标（本地坐标 100x100） ----------
const ICONS = {
  camera(ctx, color, opt = {}) {
    ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 机身
    rrPath(ctx, -46, -30, 92, 60, 12); ctx.strokeStyle = color; ctx.stroke();
    // 顶部凸起
    rrPath(ctx, -16, -41, 32, 12, 5); ctx.fillStyle = color; ctx.fill();
    // 镜头
    circle(ctx, 0, 0, 20, null, color, 6);
    circle(ctx, 0, 0, 8, color);
    // 指示灯
    circle(ctx, 32, -17, 4.5, opt.accent || color);
  },
  chip(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.fillStyle = color;
    rrPath(ctx, -27, -27, 54, 54, 8); ctx.stroke();
    rrPath(ctx, -12, -12, 24, 24, 4); ctx.stroke();
    for (let i = -1; i <= 1; i++) {
      const p = i * 14;
      line(ctx, p, -42, p, -27, color, 5);
      line(ctx, p, 27, p, 42, color, 5);
      line(ctx, -42, p, -27, p, color, 5);
      line(ctx, 27, p, 42, p, color, 5);
    }
  },
  circuit(ctx, color, opt = {}) {
    ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.lineCap = 'round';
    rrPath(ctx, -36, -30, 72, 60, 8); ctx.stroke();
    const acc = opt.accent || color;
    line(ctx, -24, -10, -4, -10, acc, 5); line(ctx, -4, -10, 8, 2, acc, 5);
    line(ctx, -22, 12, 2, 12, acc, 5); line(ctx, 2, 12, 18, -4, acc, 5);
    circle(ctx, -24, -10, 5, acc); circle(ctx, 20, 10, 5, acc); circle(ctx, 18, -4, 4, acc);
  },
  gimbal(ctx, color, opt = {}) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    circle(ctx, 0, 0, 34, null, color, 5);
    circle(ctx, 0, 0, 14, null, color, 5);
    circle(ctx, 0, 0, 5, opt.accent || color);
    line(ctx, -34, 0, -48, 0, color, 5); line(ctx, 34, 0, 48, 0, color, 5);
    line(ctx, 0, -34, 0, -46, color, 5);
    rrPath(ctx, -12, 40, 24, 10, 3); ctx.fillStyle = color; ctx.fill();
  },
  phone(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    rrPath(ctx, -24, -42, 48, 84, 10); ctx.stroke();
    rrPath(ctx, -15, -32, 30, 54, 3); ctx.stroke();
    circle(ctx, 0, 33, 3.5, color);
  },
  photo(ctx, color, opt = {}) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    rrPath(ctx, -38, -30, 76, 60, 8); ctx.stroke();
    circle(ctx, 19, -13, 8, opt.accent || color);
    ctx.beginPath(); ctx.moveTo(-30, 22); ctx.lineTo(-8, -4); ctx.lineTo(8, 14); ctx.lineTo(20, 2); ctx.lineTo(32, 22);
    ctx.closePath(); ctx.fillStyle = color; ctx.globalAlpha *= .85; ctx.fill(); ctx.globalAlpha /= .85;
  },
  cloud(ctx, color, opt = {}) {
    ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-30, 18); ctx.arc(-28, 2, 18, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(-8, -14, 22, Math.PI, Math.PI * 1.85);
    ctx.arc(20, -4, 18, Math.PI * 1.25, Math.PI * 2.05);
    ctx.arc(28, 12, 16, -Math.PI * 0.2, Math.PI * 0.5);
    ctx.lineTo(-30, 18); ctx.stroke();
    if (opt.slash) line(ctx, -36, 36, 36, -34, opt.accent || '#E4572E', 6);
  },
  lock(ctx, color) {
    ctx.lineWidth = 6; ctx.strokeStyle = color;
    rrPath(ctx, -26, -6, 52, 40, 8); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -6, 16, Math.PI, 0); ctx.stroke();
    circle(ctx, 0, 13, 5, color);
    line(ctx, 0, 18, 0, 25, color, 5);
  },
  shield(ctx, color, opt = {}) {
    ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(0, -38); ctx.lineTo(30, -26); ctx.lineTo(30, 4);
    ctx.quadraticCurveTo(28, 26, 0, 40); ctx.quadraticCurveTo(-28, 26, -30, 4);
    ctx.lineTo(-30, -26); ctx.closePath(); ctx.stroke();
    ctx.strokeStyle = opt.accent || color; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-12, 2); ctx.lineTo(-3, 12); ctx.lineTo(14, -8); ctx.stroke();
  },
  video(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    rrPath(ctx, -40, -26, 80, 52, 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, -12); ctx.lineTo(14, 0); ctx.lineTo(-8, 12); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
  },
  person(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    circle(ctx, 0, -18, 16, null, color, 5);
    ctx.beginPath(); ctx.moveTo(-28, 34); ctx.quadraticCurveTo(-28, 2, 0, 2); ctx.quadraticCurveTo(28, 2, 28, 34); ctx.stroke();
  },
  receipt(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(-28, -38); ctx.lineTo(28, -38); ctx.lineTo(28, 32);
    for (let i = 0; i < 4; i++) ctx.lineTo(21 - i * 14, 40); ctx.lineTo(-28, 32); ctx.closePath(); ctx.stroke();
    line(ctx, -16, -18, 16, -18, color, 4); line(ctx, -16, -2, 16, -2, color, 4); line(ctx, -16, 14, 6, 14, color, 4);
  },
  network(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    line(ctx, 0, 0, -26, -26, color, 4); line(ctx, 0, 0, 26, -26, color, 4); line(ctx, 0, 0, 0, 30, color, 4);
    circle(ctx, 0, 0, 8, color); circle(ctx, -26, -26, 8, null, color, 4); circle(ctx, 26, -26, 8, null, color, 4); circle(ctx, 0, 30, 8, null, color, 4);
  },
  box(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    rrPath(ctx, -34, -30, 68, 58, 6); ctx.stroke();
    line(ctx, 0, -30, 0, 28, color, 5); line(ctx, -34, -12, 34, -12, color, 5);
  },
  check(ctx, color, opt = {}) {
    circle(ctx, 0, 0, 34, opt.fill || null, color, 6);
    ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.lineTo(-4, 12); ctx.lineTo(17, -12); ctx.stroke();
  },
  cross(ctx, color) {
    circle(ctx, 0, 0, 34, null, color, 6);
    line(ctx, -13, -13, 13, 13, color, 7); line(ctx, 13, -13, -13, 13, color, 7);
  },
  play(ctx, color) {
    circle(ctx, 0, 0, 36, null, color, 6);
    ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(18, 0); ctx.lineTo(-10, 16); ctx.closePath(); ctx.fill();
  },
  cpu(ctx, color) { ICONS.chip(ctx, color); },
  wifi(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(0, 14, 12 + i * 14, Math.PI * 1.25, Math.PI * 1.75); ctx.stroke();
    }
    circle(ctx, 0, 20, 4.5, color);
  },
  eye(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(0, -30, 36, 0); ctx.quadraticCurveTo(0, 30, -36, 0); ctx.stroke();
    circle(ctx, 0, 0, 10, null, color, 5); circle(ctx, 0, 0, 4, color);
  },
  chipAI(ctx, color) {
    ctx.lineWidth = 5; ctx.strokeStyle = color;
    rrPath(ctx, -32, -32, 64, 64, 8); ctx.stroke();
    for (let i = 0; i < 3; i++) { circle(ctx, -15 + i * 15, 0, 4, color); }
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(-46, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(34, 0); ctx.lineTo(46, 0); ctx.stroke();
  },
};
function icon(ctx, name, cx, cy, size, color, opt = {}) {
  const fn = ICONS[name];
  if (!fn) return;
  ctx.save();
  ctx.translate(cx, cy);
  const k = size / 100;
  ctx.scale(k, k);
  ctx.globalAlpha *= (opt.alpha ?? 1);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  fn(ctx, color, opt);
  ctx.restore();
}

// ---------- 猫 ----------
const CATS = {
  orange: { base: '#F2A24A', shade: '#D9862F', light: '#FFE4BC', pink: '#FF9E88', dark: '#3B2A20' },
  gray:   { base: '#9CB4C9', shade: '#7B93AA', light: '#E8F0F7', pink: '#FFB6A8', dark: '#22303D' },
  cream:  { base: '#F0DCC0', shade: '#D5BC97', light: '#FFF7EA', pink: '#FFC1B0', dark: '#3B2A20' },
  white:  { base: '#F5F1EA', shade: '#DAD3C6', light: '#FFFFFF', pink: '#FFB8AD', dark: '#2C2A26' },
  black:  { base: '#4A4A52', shade: '#34343B', light: '#6C6C75', pink: '#D98F88', dark: '#141418' },
};

function catHead(ctx, cx, cy, r, col, o = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  const blink = o.blink || 0;
  const sleep = !!o.sleep;
  const lw = Math.max(2, r * 0.075);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // 耳朵
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = col.base;
    ctx.beginPath();
    ctx.moveTo(sgn * r * 0.92, -r * 0.62);
    ctx.lineTo(sgn * r * 0.58, -r * 1.42);
    ctx.lineTo(sgn * r * 0.16, -r * 0.9);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = col.pink;
    ctx.beginPath();
    ctx.moveTo(sgn * r * 0.76, -r * 0.72);
    ctx.lineTo(sgn * r * 0.6, -r * 1.16);
    ctx.lineTo(sgn * r * 0.38, -r * 0.84);
    ctx.closePath(); ctx.fill();
  }
  // 头
  ctx.fillStyle = col.base;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // 额头条纹
  ctx.strokeStyle = col.shade; ctx.lineWidth = r * 0.1;
  ctx.beginPath(); ctx.moveTo(-r * 0.18, -r * 0.72); ctx.lineTo(-r * 0.14, -r * 0.42); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -r * 0.78); ctx.lineTo(0, -r * 0.46); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * 0.18, -r * 0.72); ctx.lineTo(r * 0.14, -r * 0.42); ctx.stroke();
  // 腮红
  ctx.fillStyle = rgba(col.pink, 0.35);
  ctx.beginPath(); ctx.ellipse(-r * 0.55, r * 0.22, r * 0.2, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * 0.55, r * 0.22, r * 0.2, r * 0.14, 0, 0, Math.PI * 2); ctx.fill();
  // 眼睛
  if (sleep || blink > 0.5) {
    ctx.strokeStyle = col.dark; ctx.lineWidth = lw;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(sgn * r * 0.33, -r * 0.05, r * 0.14, Math.PI * 0.12, Math.PI * 0.88); ctx.stroke();
    }
  } else {
    for (const sgn of [-1, 1]) {
      ctx.fillStyle = col.dark;
      ctx.beginPath(); ctx.ellipse(sgn * r * 0.33, -r * 0.05, r * 0.115, r * 0.15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(sgn * r * 0.33 - r * 0.035, -r * 0.095, r * 0.04, 0, Math.PI * 2); ctx.fill();
    }
  }
  // 鼻子和嘴
  ctx.fillStyle = col.pink;
  ctx.beginPath();
  ctx.moveTo(-r * 0.07, r * 0.14); ctx.lineTo(r * 0.07, r * 0.14); ctx.lineTo(0, r * 0.23);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = col.dark; ctx.lineWidth = lw * 0.9;
  ctx.beginPath(); ctx.moveTo(0, r * 0.23); ctx.lineTo(0, r * 0.32); ctx.stroke();
  ctx.beginPath(); ctx.arc(-r * 0.1, r * 0.32, r * 0.1, 0, Math.PI * 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(r * 0.1, r * 0.32, r * 0.1, Math.PI * 0.1, Math.PI); ctx.stroke();
  // 胡须
  ctx.strokeStyle = rgba(col.dark, 0.65); ctx.lineWidth = lw * 0.75;
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sgn * r * 0.28, r * 0.26); ctx.lineTo(sgn * r * 0.9, r * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sgn * r * 0.28, r * 0.34); ctx.lineTo(sgn * r * 0.86, r * 0.44); ctx.stroke();
  }
  ctx.restore();
}

function catFull(ctx, x, y, s, o = {}) {
  const col = o.colors || CATS.orange;
  const ph = o.phase || 0;
  ctx.save();
  ctx.translate(x, y);
  // 地影
  ctx.fillStyle = 'rgba(35,28,20,0.10)';
  ctx.beginPath(); ctx.ellipse(-s * 0.08, 2, s * 0.72, s * 0.15, 0, 0, Math.PI * 2); ctx.fill();
  // 尾巴
  ctx.save();
  ctx.translate(-s * 0.42, -s * 0.28);
  ctx.rotate(Math.sin(ph) * 0.22 + (o.tailTilt || 0));
  ctx.strokeStyle = col.base; ctx.lineWidth = s * 0.17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-s * 0.58, -s * 0.12, -s * 0.36, -s * 0.84); ctx.stroke();
  ctx.strokeStyle = col.shade; ctx.lineWidth = s * 0.17;
  ctx.beginPath(); ctx.moveTo(-s * 0.4, -s * 0.66); ctx.lineTo(-s * 0.36, -s * 0.84); ctx.stroke();
  ctx.restore();
  // 身体
  ctx.fillStyle = col.base;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.6, s * 0.55, s * 0.68, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col.light;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.3, s * 0.44, 0, 0, Math.PI * 2); ctx.fill();
  // 前爪
  ctx.fillStyle = col.base;
  for (const sgn of [-1, 1]) {
    ctx.beginPath(); ctx.ellipse(sgn * s * 0.24, -s * 0.05, s * 0.18, s * 0.1, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = col.shade; ctx.lineWidth = s * 0.045;
  for (const sgn of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(sgn * s * 0.24 + i * s * 0.055, -s * 0.1); ctx.lineTo(sgn * s * 0.24 + i * s * 0.055, -s * 0.02); ctx.stroke();
    }
  }
  // 头
  catHead(ctx, 0, -s * 1.34, s * 0.5, col, { blink: o.blink, sleep: o.sleep });
  ctx.restore();
}

function catAvatar(ctx, cx, cy, r, o = {}) {
  catHead(ctx, cx, cy, r, o.colors || CATS.orange, o);
}

// ---------- 谷粒纹理 ----------
let _grainCanvas = null;
function grainPattern(ctx) {
  if (!_grainCanvas) {
    _grainCanvas = createCanvas(256, 256);
    const g = _grainCanvas.getContext('2d');
    const img = g.createImageData(256, 256);
    let seed = 1234567;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 256 * 256; i++) {
      const v = rand();
      const dark = v < 0.5;
      const alpha = Math.floor(rand() * 26);
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = dark ? 20 : 255;
      img.data[i * 4 + 3] = alpha;
    }
    g.putImageData(img, 0, 0);
  }
  return ctx.createPattern(_grainCanvas, 'repeat');
}

module.exports = {
  W, H, FPS, DUR, clamp, lerp, seg, E, anim, rgba, mix, hexRgb,
  setFont, text, measure, wrapLines, drawLines,
  rrPath, fillRR, strokeRR, circle, ellipse, line, curvePath, arrow, card, pill,
  ICONS, icon, CATS, catHead, catFull, catAvatar, grainPattern,
};
