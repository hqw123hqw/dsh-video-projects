// 部件插画：手机、摄像头、云台、照片卡、顶栏、字幕
const C = require('./common');
const {
  W, H, clamp, lerp, seg, E, anim, rgba, mix,
  text, measure, wrapLines, rrPath, fillRR, strokeRR, circle, ellipse, line, curvePath, arrow, card, pill,
  icon, CATS, catAvatar, catFull,
} = C;

function topBar(ctx, label, accent, o = {}) {
  pill(ctx, label, 110, 62, { size: 25, weight: 700, color: accent, bg: '#FFFFFF', padX: 22, h: 48, shadow: true, alpha: o.alpha ?? 1 });
  text(ctx, '复盘一个失败的 AI 摄像头项目', 1810, 94, { size: 21, weight: 500, color: o.noteColor || '#6B6252', align: 'right', alpha: o.noteAlpha ?? 0.72, spacing: 1 });
}

function captions(ctx, t, lines, o = {}) {
  const { x = 120, y = 230, maxW = 900, defaultSize = 56, defaultWeight = 600, defaultColor = '#1B2433', lh = 1.32 } = o;
  const drawLine = (cur, alpha, dy) => {
    if (alpha <= 0.002) return;
    const size = cur.size || defaultSize;
    const weight = cur.weight || defaultWeight;
    const color = cur.color || defaultColor;
    const linesArr = wrapLines(ctx, cur.text, cur.maxW || maxW, size, weight, 'MiSans', cur.spacing || 0);
    const lhpx = size * (cur.lh || lh);
    linesArr.forEach((ln, k) => text(ctx, ln, x, y + dy + k * lhpx, {
      size, weight, color, alpha, spacing: cur.spacing || 0,
    }));
  };
  let idx = -1;
  for (let i = 0; i < lines.length; i++) if (t >= lines[i].at) idx = i;
  if (idx < 0) return;
  const cur = lines[idx];
  const next = lines[idx + 1];
  // 换句：先淡出、再淡入，不同时画两句，避免文字重叠
  if (next && t >= next.at - 0.25) {
    if (t < next.at - 0.12) {
      const pOut = E.inCubic(seg(t, next.at - 0.25, 0.13));
      drawLine(cur, 1 - pOut, -pOut * 8);
    } else {
      const pIn = E.outCubic(seg(t, next.at - 0.12, 0.25));
      drawLine(next, pIn, (1 - pIn) * 16);
    }
    return;
  }
  const aIn = E.outCubic(seg(t, cur.at - 0.12, 0.25));
  drawLine(cur, aIn, (1 - aIn) * 16);
}

function drawPhone(ctx, x, y, w, h, o = {}) {
  ctx.save();
  fillRR(ctx, x + 10, y + 18, w, h, 46, 'rgba(15,25,30,0.16)');
  fillRR(ctx, x, y, w, h, 46, o.body || '#123E3A');
  const sx = x + 14, sy = y + 14, sw = w - 28, sh = h - 28;
  ctx.save();
  rrPath(ctx, sx, sy, sw, sh, 34); ctx.clip();
  const g = ctx.createLinearGradient(sx, sy, sx, sy + sh);
  g.addColorStop(0, o.screenTop || '#F8FCF9');
  g.addColorStop(1, o.screenBottom || '#E2F4EC');
  ctx.fillStyle = g; ctx.fillRect(sx, sy, sw, sh);
  if (o.content) o.content(ctx, sx, sy, sw, sh);
  ctx.restore();
  fillRR(ctx, x + w / 2 - 42, y + 12, 84, 16, 8, 'rgba(8,20,20,0.45)');
  fillRR(ctx, x + w / 2 - 52, y + h - 22, 104, 6, 3, 'rgba(20,40,40,0.26)');
  ctx.restore();
}

function drawCameraDevice(ctx, cx, cy, s, o = {}) {
  const body = o.body || '#2B3648';
  const body2 = o.body2 || '#465873';
  const led = o.led || '#45D483';
  ctx.save();
  // 地影
  ctx.fillStyle = 'rgba(30,25,15,0.10)';
  ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.50, s * 0.46, s * 0.08, 0, 0, Math.PI * 2); ctx.fill();
  // 机身
  fillRR(ctx, cx - s * 0.50, cy - s * 0.36, s, s * 0.72, s * 0.16, body);
  // 顶部小凸起
  fillRR(ctx, cx - s * 0.16, cy - s * 0.45, s * 0.32, s * 0.12, s * 0.05, body);
  // 镜头
  circle(ctx, cx, cy, s * 0.27, body2);
  circle(ctx, cx, cy, s * 0.19, '#0E1826');
  circle(ctx, cx - s * 0.05, cy - s * 0.05, s * 0.055, 'rgba(150,215,255,0.85)');
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = s * 0.02;
  ctx.beginPath(); ctx.arc(cx, cy, s * 0.22, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  // LED
  circle(ctx, cx + s * 0.36, cy - s * 0.22, s * 0.042, led);
  // 支架
  fillRR(ctx, cx - s * 0.08, cy + s * 0.33, s * 0.16, s * 0.14, s * 0.03, body);
  fillRR(ctx, cx - s * 0.5, cy + s * 0.46, s * 1.0, s * 0.07, s * 0.035, body);
  ctx.restore();
}

// 轮盘式云台：打印版（带层纹与晃动重影） -> 金属版
function drawGimbal(ctx, cx, cy, R, lt, prog) {
  const body = mix('#8D6EF5', '#C2CDDF', prog);
  const bodyDark = mix('#5F3FE0', '#7E8DA8', prog);
  const bodyLight = mix('#B9A4FF', '#E9EEF7', prog);
  ctx.save();
  // 地面阴影
  ctx.fillStyle = 'rgba(30,20,60,0.10)';
  ctx.beginPath(); ctx.ellipse(cx, cy + R * 0.93, R * 0.62, R * 0.09, 0, 0, Math.PI * 2); ctx.fill();
  // 底座
  fillRR(ctx, cx - R * 0.50, cy + R * 0.72, R * 1.0, R * 0.20, R * 0.08, bodyDark);
  fillRR(ctx, cx - R * 0.36, cy + R * 0.70, R * 0.72, R * 0.055, R * 0.028, bodyLight);
  // 立柱
  fillRR(ctx, cx - R * 0.10, cy + R * 0.20, R * 0.20, R * 0.54, R * 0.07, bodyDark);
  // 外环
  const ringR = R * 0.44;
  circle(ctx, cx, cy, ringR, null, body, R * 0.07);
  // 刻度
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r1 = ringR + R * 0.045, r2 = ringR + R * (i % 3 === 0 ? 0.085 : 0.065);
    line(ctx, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, 'rgba(255,255,255,0.55)', R * 0.018);
  }
  circle(ctx, cx, cy, R * 0.31, null, rgba('#FFFFFF', 0.28), R * 0.02);

  const wob = (1 - prog) * 0.17 * Math.sin(lt * 2.6);
  const ang = wob + (1 - prog) * 0.03 * Math.sin(lt * 5.1) + prog * 0.02 * Math.sin(lt * 1.2);

  // 打印版的重影（误差可视化）
  if (prog < 0.95) {
    for (const sgn of [-1, 1]) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(sgn * 0.16);
      ctx.globalAlpha = (1 - prog) * (0.32 + 0.2 * Math.sin(lt * 5 + sgn));
      strokeRR(ctx, -R * 0.29, -R * 0.20, R * 0.58, R * 0.40, R * 0.08, '#E4572E', Math.max(2, R * 0.02));
      ctx.restore();
    }
  }
  // 云台头
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  fillRR(ctx, -R * 0.30, -R * 0.21, R * 0.60, R * 0.42, R * 0.09, body);
  fillRR(ctx, -R * 0.30, -R * 0.21, R * 0.60, R * 0.10, R * 0.05, bodyLight);
  circle(ctx, R * 0.05, 0, R * 0.14, bodyDark);
  circle(ctx, R * 0.05, 0, R * 0.09, '#1D2433');
  circle(ctx, R * 0.01, -R * 0.035, R * 0.025, 'rgba(255,255,255,0.75)');
  circle(ctx, -R * 0.20, -R * 0.10, R * 0.025, '#45D483');
  ctx.restore();
  // 打印层纹
  if (prog < 0.98) {
    ctx.save();
    ctx.globalAlpha = (1 - prog) * 0.5;
    ctx.strokeStyle = rgba(bodyDark, 0.9); ctx.lineWidth = Math.max(1, R * 0.012);
    for (let i = 0; i < 5; i++) {
      const y0 = cy + R * 0.73 + i * R * 0.04;
      ctx.beginPath(); ctx.moveTo(cx - R * 0.46, y0); ctx.lineTo(cx + R * 0.46, y0); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) {
      const y0 = cy + R * 0.22 + i * R * 0.085;
      ctx.beginPath(); ctx.moveTo(cx - R * 0.09, y0); ctx.lineTo(cx + R * 0.09, y0); ctx.stroke();
    }
    ctx.restore();
  }
  // 金属高光
  if (prog > 0.05) {
    ctx.save(); ctx.globalAlpha = prog * 0.55;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = R * 0.025; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, ringR - R * 0.12, Math.PI * 1.12, Math.PI * 1.52); ctx.stroke();
    ctx.restore();
  }
  // 右侧卡尺
  ctx.save(); ctx.globalAlpha = 0.62;
  const rx = cx + R * 0.80, y1 = cy - R * 0.30, y2 = cy + R * 0.30;
  line(ctx, rx, y1, rx, y2, rgba('#5F4A86', 0.7), Math.max(2, R * 0.012));
  for (let i = 0; i <= 12; i++) {
    const y0 = y1 + (y2 - y1) * i / 12;
    const len = i % 3 === 0 ? R * 0.055 : R * 0.03;
    line(ctx, rx - len, y0, rx, y0, rgba('#5F4A86', 0.7), Math.max(1.5, R * 0.009));
  }
  line(ctx, rx - R * 0.04, y1, rx + R * 0.06, y1, rgba('#5F4A86', 0.8), Math.max(3, R * 0.02));
  line(ctx, rx - R * 0.04, y2, rx + R * 0.06, y2, rgba('#5F4A86', 0.8), Math.max(3, R * 0.02));
  ctx.restore();
  ctx.restore();
}

// 照片卡（数据关卡用）
function catPhotoCard(ctx, x, y, w, h, item, a, rot = 0) {
  ctx.save();
  const cx = x + w / 2, cy = y + h / 2;
  ctx.translate(cx, cy); ctx.rotate(rot);
  const sc = 0.86 + 0.14 * a;
  ctx.scale(sc, sc);
  ctx.globalAlpha *= a;
  ctx.translate(-w / 2, -h / 2);
  fillRR(ctx, 0, 10, w, h, 22, 'rgba(25,30,45,0.10)');
  fillRR(ctx, 0, 0, w, h, 22, '#FFFFFF');
  const ph = h - 70;
  fillRR(ctx, 12, 12, w - 24, ph, 16, item.bg);
  if (item.label === '?') {
    text(ctx, '?', w / 2, 12 + ph * 0.74, { size: 110, weight: 700, color: '#8A7B66', align: 'center' });
  } else {
    const col = item.colors || CATS.orange;
    catAvatar(ctx, w / 2, 12 + ph * 0.56, 52, { colors: col, sleep: !!item.sleep, blink: item.blink || 0 });
    if (item.acc === 'bowl') {
      fillRR(ctx, w / 2 - 54, 12 + ph - 42, 108, 22, 11, '#FFFFFF');
      fillRR(ctx, w / 2 - 44, 12 + ph - 38, 88, 12, 6, '#E4572E');
      ellipse(ctx, w / 2, 12 + ph - 34, 54, 10, null, '#C2410C', 4);
    } else if (item.acc === 'drops') {
      text(ctx, 'z', w - 84, 64, { size: 44, weight: 700, color: '#6D4AFF' });
      text(ctx, 'z', w - 58, 40, { size: 30, weight: 700, color: '#6D4AFF' });
    } else if (item.acc === 'ball') {
      circle(ctx, w - 74, 12 + ph - 58, 26, '#FFC857');
      ctx.strokeStyle = '#C2410C'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w - 74, 12 + ph - 58, 16, 0, Math.PI); ctx.stroke();
    } else if (item.acc === 'hide') {
      fillRR(ctx, w * 0.18, 12 + ph * 0.46, w * 0.64, ph * 0.54, 12, '#E4C79B');
      line(ctx, w * 0.18 + 12, 12 + ph * 0.60, w * 0.82 - 12, 12 + ph * 0.60, 'rgba(120,90,50,0.28)', 3);
    }
  }
  text(ctx, item.label, w / 2, h - 26, { size: 31, weight: 600, color: '#1B2433', align: 'center' });
  ctx.restore();
}

module.exports = { topBar, captions, drawPhone, drawCameraDevice, drawGimbal, catPhotoCard };
