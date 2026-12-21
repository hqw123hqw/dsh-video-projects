// 12 个场景 —— 基于文章事实，Vibe 知识 / 扁平插画 / 章节配色
const C = require('./common');
const { drawBg } = require('./bg');
const { topBar, captions, drawPhone, drawCameraDevice, drawGimbal, catPhotoCard } = require('./parts');

const {
  W, H, clamp, lerp, seg, E, rgba, mix, text, measure, wrapLines,
  fillRR, strokeRR, circle, ellipse, line, arrow, card, pill,
  icon, CATS, catAvatar, catFull,
} = C;

const P = Math.PI;

// ============================================================
// 0 — 开场：他养了两只猫 (0–10)
// ============================================================
function s0(ctx, t, lt) {
  drawBg(ctx, 'cream');
  topBar(ctx, '从一个养猫需求开始', '#D9532F', { noteColor: '#6B5E4A' });

  // 地面柔光
  ellipse(ctx, 1470, 1035, 780, 120, 'rgba(240,220,190,0.55)');

  // 窗户
  const wx = 1110, wy = 140, ww = 620, wh = 530;
  fillRR(ctx, wx + 10, wy + 16, ww, wh, 30, 'rgba(90,65,30,0.10)');
  fillRR(ctx, wx, wy, ww, wh, 30, '#FFFFFF');
  ctx.save();
  C.rrPath(ctx, wx + 16, wy + 16, ww - 32, wh - 32, 18); ctx.clip();
  const sg = ctx.createLinearGradient(0, wy, 0, wy + wh);
  sg.addColorStop(0, '#CDE9FF'); sg.addColorStop(1, '#F0FAFF');
  ctx.fillStyle = sg; ctx.fillRect(wx, wy, ww, wh);
  circle(ctx, wx + ww * 0.74, wy + wh * 0.26, 76, '#FFD27A');
  fillRR(ctx, wx + 70, wy + wh * 0.32, 180, 44, 22, 'rgba(255,255,255,0.86)');
  fillRR(ctx, wx + 120, wy + wh * 0.27, 110, 44, 22, 'rgba(255,255,255,0.86)');
  fillRR(ctx, wx + ww * 0.52, wy + wh * 0.52, 150, 36, 18, 'rgba(255,255,255,0.65)');
  ctx.restore();
  line(ctx, wx + ww / 2, wy + 16, wx + ww / 2, wy + wh - 16, '#FFFFFF', 14);
  line(ctx, wx + 16, wy + wh * 0.55, wx + ww - 16, wy + wh * 0.55, '#FFFFFF', 14);
  // 窗台
  fillRR(ctx, wx - 40, wy + wh - 16, ww + 80, 28, 14, '#E7C9A3');
  fillRR(ctx, wx - 40, wy + wh - 16, ww + 80, 8, 4, '#F2DDBE');

  // 两只猫
  const blinkA = Math.max(0, Math.sin(t * 1.15) - 0.965) * 28;
  const blinkB = Math.max(0, Math.sin(t * 1.05 + 2.1) - 0.965) * 28;
  catFull(ctx, wx + 305, wy + wh + 6, 152, { colors: CATS.orange, phase: t * 1.7, blink: blinkA });
  catFull(ctx, wx + 520, wy + wh + 6, 140, { colors: CATS.gray, phase: t * 1.7 + 1.4, blink: blinkB });

  // 小桌 + 摄像头
  fillRR(ctx, 880, 704, 230, 16, 8, '#D9B88F');
  fillRR(ctx, 908, 720, 14, 128, 6, '#C8A67C');
  fillRR(ctx, 1068, 720, 14, 128, 6, '#C8A67C');
  // 亮相（7.6s 后）
  const camIn = E.outBack(seg(lt, 7.55, 0.6));
  if (camIn > 0) {
    ctx.save(); ctx.translate(0, (1 - camIn) * 24); ctx.globalAlpha = clamp(camIn);
    drawCameraDevice(ctx, 995, 628, 166, {});
    ctx.restore();
    // 脉冲环
    if (lt > 7.9) {
      const pp = ((lt - 7.9) % 1.3) / 1.3;
      if (pp < 0.75) circle(ctx, 995, 628, 120 + pp * 70, null, rgba('#D9532F', 0.30 * (1 - pp / 0.75)), 4);
    }
    const pa = E.outCubic(seg(lt, 7.9, 0.4));
    if (pa > 0) pill(ctx, '本地 AI · 不订阅', 880, 468, {
      size: 27, weight: 600, color: '#1F7A4D', bg: '#FFFFFF', h: 50, padX: 20, stroke: '#BDE7CB', sw: 3,
      shadow: true, alpha: pa,
      iconFn: (c, x, y, s) => icon(c, 'check', x, y, s * 0.92, '#2E9E6B'),
    });
  }

  // 字幕
  captions(ctx, lt, [
    { at: 0.15, text: '他养了两只猫。', size: 92, weight: 700 },
    { at: 2.3, text: '想知道自己不在家时，\n它们在干嘛。', size: 56, weight: 500 },
    { at: 5.2, text: '市面上的宠物摄像头：\n要上云，还要订阅。', size: 52, weight: 500 },
    { at: 7.6, text: '于是，他决定自己做一台。', size: 62, weight: 700, color: '#D9532F' },
  ], { x: 120, y: 250, maxW: 810, lh: 1.3 });

  // “要上云 / 要订阅” 标签
  const aP = Math.min(E.outCubic(seg(lt, 5.35, 0.4)), 1 - E.inCubic(seg(lt, 7.42, 0.22)));
  if (aP > 0.01) {
    let xx = 120;
    xx += pill(ctx, '云端 AI ✕', xx, 462, { size: 30, weight: 600, color: '#C2410C', bg: '#FFF9F4', stroke: '#F1C3AE', sw: 3, h: 54, padX: 24, alpha: aP, shadow: false }) + 18;
    pill(ctx, '订阅制 ✕', xx, 462, { size: 30, weight: 600, color: '#C2410C', bg: '#FFF9F4', stroke: '#F1C3AE', sw: 3, h: 54, padX: 24, alpha: aP, shadow: false });
  }
}

// ============================================================
// 1 — 他真的做出来了 (10–21)
// ============================================================
function s1(ctx, t, lt) {
  drawBg(ctx, 'blueprint');
  topBar(ctx, '他做出来了', '#2F6BFF', { noteColor: '#5F6F88' });

  captions(ctx, lt, [
    { at: 0.15, text: '他真的做出来了。', size: 82, weight: 700 },
    { at: 2.0, text: 'RDK X3 跑 YOLO，\n自己重画 MIPI 电路。', size: 46, weight: 500 },
    { at: 4.4, text: '云台、iOS App、几千张猫图。', size: 46, weight: 500 },
    { at: 6.6, text: '两个人，把进度推到了 50%。', size: 56, weight: 700, color: '#2F6BFF' },
  ], { x: 120, y: 225, maxW: 800, lh: 1.3 });

  // 圆环进度
  const dx = 405, dy = 750, R = 168;
  circle(ctx, dx, dy, R, null, '#C7DBF8', 30);
  const prog = E.inOutCubic(seg(lt, 0.4, 6.1)) * 0.5;
  if (prog > 0.001) {
    ctx.save(); ctx.strokeStyle = '#2F6BFF'; ctx.lineWidth = 30; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(dx, dy, R, -P / 2, -P / 2 + P * 2 * prog); ctx.stroke(); ctx.restore();
  }
  text(ctx, `${Math.round(prog * 100)}%`, dx, dy + 30, { size: 96, weight: 700, color: '#1B2433', align: 'center' });
  text(ctx, '模块进度', dx, dy + 82, { size: 28, weight: 500, color: '#5B6F8E', align: 'center' });
  const pp = E.outCubic(seg(lt, 6.7, 0.5));
  if (pp > 0) pill(ctx, '2 个人', dx - 56, 958, { size: 27, weight: 600, color: '#2F6BFF', bg: '#FFFFFF', h: 48, padX: 22, alpha: pp, shadow: true });

  // 五张卡片
  const items = [
    { icon: 'chipAI', color: '#2F6BFF', title: 'RDK X3 + YOLO', sub: '本地跑猫行为推理' },
    { icon: 'circuit', color: '#2F6BFF', title: '自研 MIPI 摄像头电路', sub: '找朋友重画 PCB，把尺寸做小' },
    { icon: 'gimbal', color: '#7C4DFF', title: '云台结构', sub: '一个简单的旋转云台' },
    { icon: 'phone', color: '#0E8F7A', title: 'iOS App', sub: '识别结果 → 手机通知' },
    { icon: 'photo', color: '#D97706', title: '几千张猫图', sub: '自己拍、自己标' },
  ];
  items.forEach((it, i) => {
    const at = 1.8 + i * 0.72;
    const a = E.outCubic(seg(lt, at, 0.5));
    if (a <= 0) return;
    const x = 940 + (1 - a) * 70, y = 300 + i * 116, w = 830, h = 96;
    card(ctx, x, y, w, h, { r: 24, fill: '#FFFFFF', stroke: 'rgba(47,107,255,0.10)', sw: 2, alpha: a, shadow: true });
    circle(ctx, x + 58, y + 48, 32, rgba(it.color, 0.10));
    icon(ctx, it.icon, x + 58, y + 48, 42, it.color, { alpha: a });
    text(ctx, it.title, x + 108, y + 44, { size: 32, weight: 600, color: '#1B2433', alpha: a });
    text(ctx, it.sub, x + 108, y + 76, { size: 23, weight: 400, color: '#6B7280', alpha: a });
    const ck = E.outBack(seg(lt, at + 0.35, 0.35));
    if (ck > 0) {
      ctx.save(); ctx.translate(x + w - 52, y + 48); ctx.scale(0.6 + 0.4 * ck, 0.6 + 0.4 * ck); ctx.globalAlpha = clamp(ck);
      circle(ctx, 0, 0, 20, '#E3F6EC'); icon(ctx, 'check', 0, 0, 28, '#2E9E6B'); ctx.restore();
    }
  });
}

// ============================================================
// 2 — 转折 (21–27)
// ============================================================
function s2(ctx, t, lt) {
  drawBg(ctx, 'apricot');
  topBar(ctx, '转折', '#C2410C', { noteColor: '#7A5A44' });

  captions(ctx, lt, [
    { at: 0.15, text: '看起来，只剩一半。', size: 84, weight: 700 },
    { at: 2.2, text: '可原型和产品之间，\n隔的不是时间。', size: 58, weight: 500 },
    { at: 4.2, text: '是接下来六件事。', size: 64, weight: 700, color: '#C2410C' },
  ], { x: 120, y: 215, maxW: 820, lh: 1.3 });

  // 巨大的 50%
  const cx = 1320, cy = 560;
  circle(ctx, cx, cy, 310, null, 'rgba(194,65,12,0.16)', 4);
  text(ctx, '技术模块进度', cx, 330, { size: 32, weight: 600, color: '#8A5A3C', align: 'center', alpha: E.outCubic(seg(lt, 0.25, 0.4)) });

  const stampAt = 2.25;
  const shake = lt > stampAt ? Math.sin((lt - stampAt) * 28) * 14 * Math.exp(-(lt - stampAt) * 7) : 0;
  text(ctx, '50%', cx + shake, 640, { size: 300, weight: 700, color: '#1B2433', align: 'center', alpha: E.outCubic(seg(lt, 0.1, 0.5)) });

  // 印章
  const sa = E.outBack(seg(lt, stampAt, 0.38));
  if (sa > 0) {
    ctx.save();
    ctx.translate(cx, 745);
    ctx.rotate(-7 * P / 180);
    ctx.scale(1.45 - 0.45 * sa, 1.45 - 0.45 * sa);
    ctx.globalAlpha = clamp(sa * 1.2);
    fillRR(ctx, -270, -52, 540, 104, 14, 'rgba(255,248,240,0.92)');
    strokeRR(ctx, -270, -52, 540, 104, 14, '#C2410C', 7);
    text(ctx, '≠ 产品进度', 0, 4, { size: 62, weight: 700, color: '#C2410C', align: 'center', baseline: 'middle' });
    ctx.restore();
  }

  // 六个章节标签
  const chips = [
    ['01', '视频流', '#0E8F7A'], ['02', '数据', '#D97706'], ['03', '成本', '#C2410C'],
    ['04', '结构', '#6D4AFF'], ['05', 'App 安全', '#0B7A63'], ['06', '两个人', '#E4572E'],
  ];
  let x = 120;
  chips.forEach((ch, i) => {
    const a = E.outBack(seg(lt, 4.45 + i * 0.16, 0.4));
    if (a <= 0) return;
    const label = `${ch[0]}  ${ch[1]}`;
    setChip(ctx, x, 895 + (1 - clamp(a)) * 20, label, ch[2], clamp(a));
    const tw = measure(ctx, label, 28, 600) + 70;
    x += tw + 16;
  });
}
function setChip(ctx, x, y, label, accent, a) {
  const tw = measure(ctx, label, 28, 600) + 70;
  card(ctx, x, y, tw, 58, { r: 29, fill: '#FFFDF8', stroke: rgba('#B37A5B', 0.25), sw: 2, alpha: a, shadow: true });
  circle(ctx, x + 30, y + 29, 8, accent);
  text(ctx, label, x + 48, y + 30, { size: 28, weight: 600, color: '#1B2433', alpha: a, baseline: 'middle' });
  return tw;
}

// ============================================================
// 3 — 01 视频流 (27–40)
// ============================================================
function s3(ctx, t, lt) {
  drawBg(ctx, 'mint');
  topBar(ctx, '01 · 视频流', '#0E8F7A', { noteColor: '#4F7268' });

  captions(ctx, lt, [
    { at: 0.1, text: '第一关：视频流。', size: 78, weight: 700, color: '#0E3B43' },
    { at: 1.8, text: '用户只想要：\n打开 App，看到猫。', size: 50, weight: 500, color: '#123F45' },
    { at: 4.3, text: '背后要跑通：\n采集、编码、传输、解码、显示。', size: 46, weight: 500, color: '#123F45' },
    { at: 7.0, text: '卡顿、延迟、随机断连。', size: 56, weight: 700, color: '#D14B32' },
    { at: 9.6, text: 'Demo 重连一下就好；\n产品里，用户会直接卸载。', size: 46, weight: 600, color: '#123F45' },
  ], { x: 120, y: 225, maxW: 960, lh: 1.3 });

  // 手机
  const px = 1490, py = 150, pw = 300, ph = 540;
  drawPhone(ctx, px, py, pw, ph, {
    body: '#143E3F',
    content: (c, sx, sy, sw, sh) => {
      circle(c, sx + 28, sy + 36, 5, '#E4572E');
      text(c, 'LIVE', sx + 42, sy + 42, { size: 20, weight: 700, color: '#0E3B33' });
      text(c, '09:41', sx + sw - 22, sy + 42, { size: 20, weight: 600, color: '#5E7C76', align: 'right' });
      fillRR(c, sx + 16, sy + 62, sw - 32, 244, 18, '#D8EFE4');
      fillRR(c, sx + 36, sy + 236, sw - 72, 46, 10, 'rgba(255,255,255,0.55)');
      catHeadLocal(c, sx + sw / 2, sy + 168, 70, CATS.orange, t);
      fillRR(c, sx + 16, sy + 326, sw - 32, 136, 18, 'rgba(255,255,255,0.62)');
      fillRR(c, sx + 36, sy + 362, sw - 72, 6, 3, 'rgba(14,59,67,0.18)');
      circle(c, sx + sw - 82, sy + 365, 10, '#0E8F7A');
      text(c, '实时画面', sx + 36, sy + 420, { size: 23, weight: 600, color: '#2F5B54' });
      // 卡顿 / 断连覆盖层
      if (lt >= 7.0) {
        const fa = E.outCubic(seg(lt, 7.0, 0.4));
        c.save(); c.globalAlpha = fa;
        fillRR(c, sx + 16, sy + 62, sw - 32, 244, 18, 'rgba(246,252,249,0.72)');
        const sp = lt * 5;
        c.strokeStyle = '#0E8F7A'; c.lineWidth = 7; c.lineCap = 'round';
        c.beginPath(); c.arc(sx + sw / 2, sy + 184, 28, sp, sp + 4.3); c.stroke();
        text(c, '缓冲中…', sx + sw / 2, sy + 258, { size: 22, weight: 600, color: '#0E5A50', align: 'center' });
        fillRR(c, sx + sw - 112, sy + 78, 92, 34, 17, '#E4572E');
        text(c, '断连', sx + sw - 66, sy + 101, { size: 20, weight: 700, color: '#FFFFFF', align: 'center' });
        c.restore();
      }
    },
  });
  if (lt >= 7.0) {
    const a = E.outCubic(seg(lt, 7.0, 0.4));
    pill(ctx, '卡顿 · 延迟 · 断连', 1490, 700, { size: 22, weight: 700, color: '#FFFFFF', bg: '#E4572E', h: 42, padX: 18, alpha: a, shadow: false });
  }

  // 五节点链路
  const nodes = [
    { icon: 'camera', label: '采集' }, { icon: 'chip', label: '编码' }, { icon: 'wifi', label: '传输' },
    { icon: 'phone', label: '解码' }, { icon: 'eye', label: '显示' },
  ];
  const nw = 290, nh = 124, gap = 42, startX = 151, y = 760;
  const appear = [];
  nodes.forEach((n, i) => {
    const at = 4.2 + i * 0.28;
    const a = E.outCubic(seg(lt, at, 0.5));
    appear.push(a);
    if (a <= 0) return;
    const nx = startX + i * (nw + gap), ny = y + (1 - a) * 24;
    const bad = i === 2 && lt >= 7.0;
    card(ctx, nx, ny, nw, nh, { r: 26, fill: '#FFFFFF', stroke: bad ? 'rgba(228,87,46,0.75)' : 'rgba(14,143,122,0.16)', sw: 3, alpha: a, shadow: true });
    circle(ctx, nx + 52, ny + 62, 30, bad ? 'rgba(228,87,46,0.10)' : 'rgba(14,143,122,0.10)');
    icon(ctx, n.icon, nx + 52, ny + 62, 40, bad ? '#E4572E' : '#0E8F7A', { alpha: a });
    text(ctx, n.label, nx + 96, ny + 73, { size: 30, weight: 600, color: bad ? '#E4572E' : '#123F45', alpha: a });
    if (bad) {
      circle(ctx, nx + nw - 40, ny + 40, 20, '#E4572E');
      text(ctx, '!', nx + nw - 40, ny + 50, { size: 28, weight: 700, color: '#FFFFFF', align: 'center' });
    }
  });
  // 连接箭头
  for (let i = 0; i < 4; i++) {
    const a = Math.min(appear[i], appear[i + 1]);
    if (a <= 0.2) continue;
    const x1 = startX + i * (nw + gap) + nw + 8;
    const x2 = startX + (i + 1) * (nw + gap) - 8;
    if (i === 2 && lt >= 7.0) {
      const mx = (x1 + x2) / 2;
      line(ctx, mx - 12, y + 62 - 12, mx + 12, y + 62 + 12, '#E4572E', 5);
      line(ctx, mx + 12, y + 62 - 12, mx - 12, y + 62 + 12, '#E4572E', 5);
    } else {
      arrow(ctx, x1, y + 62, x2, y + 62, rgba('#0E8F7A', 0.5 * a), 4, 11);
    }
  }
  // 流动光点
  if (lt > 4.8) {
    const a = E.outCubic(seg(lt, 4.8, 0.5));
    if (a > 0.01) {
      line(ctx, startX, y - 28, startX + 1618, y - 28, rgba('#0E8F7A', 0.18 * a), 3, [8, 12]);
      for (let k = 0; k < 3; k++) {
        const xx = startX + ((lt * 170 + k * 540) % 1618);
        circle(ctx, xx, y - 28, 6, rgba('#0E8F7A', 0.55 * a));
      }
    }
  }
}

function catHeadLocal(ctx, cx, cy, r, colors, t) {
  const blink = Math.max(0, Math.sin(t * 1.1) - 0.965) * 28;
  catAvatar(ctx, cx, cy, r, { colors, blink });
}

// ============================================================
// 4 — 02 数据 (40–52)
// ============================================================
function s4(ctx, t, lt) {
  drawBg(ctx, 'butter');
  topBar(ctx, '02 · 数据', '#C2410C', { noteColor: '#7A5F35' });

  captions(ctx, lt, [
    { at: 0.1, text: '第二关：数据。', size: 78, weight: 700 },
    { at: 1.8, text: '几千张猫图，\n全靠自己拍、自己标。', size: 48, weight: 500 },
    { at: 4.2, text: '同一只猫，换个角度、\n换种光，就不认识了。', size: 46, weight: 500 },
    { at: 6.8, text: '睡觉还是趴着？\n吃饭被挡住，算什么？', size: 46, weight: 600 },
    { at: 9.2, text: '单帧检测，\n不等于连续行为识别。', size: 54, weight: 700, color: '#C2410C' },
  ], { x: 120, y: 225, maxW: 930, lh: 1.3 });

  // 六张照片卡
  const items = [
    { label: '吃饭', bg: '#FFE5D2', colors: CATS.orange, acc: 'bowl' },
    { label: '睡觉', bg: '#E4E8FF', colors: CATS.gray, sleep: true, acc: 'drops' },
    { label: '玩耍', bg: '#E5F7DA', colors: CATS.cream, acc: 'ball' },
    { label: '趴着', bg: '#FFF0C9', colors: CATS.gray },
    { label: '被挡住', bg: '#FFE3EE', colors: CATS.orange, acc: 'hide' },
    { label: '?', bg: '#ECE6D8' },
  ];
  const cw = 310, ch = 226, gx = 22, gy = 20, sx0 = 1148, sy0 = 205;
  const highlight = lt >= 6.8 ? E.outCubic(seg(lt, 6.8, 0.4)) : 0;
  items.forEach((it, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const at = 1.8 + i * 0.26;
    const a = E.outBack(seg(lt, at, 0.45));
    if (a <= 0) return;
    const rot = (col === 0 ? -1 : 1) * 0.018 + (i === 5 ? 0.03 : 0);
    catPhotoCard(ctx, sx0 + col * (cw + gx), sy0 + row * (ch + gy), cw, ch, it, clamp(a), rot);
    if ([1, 3, 4].includes(i) && highlight > 0) {
      const x = sx0 + col * (cw + gx), y = sy0 + row * (ch + gy);
      ctx.save(); ctx.globalAlpha = highlight * (0.65 + 0.35 * Math.sin(lt * 4 + i));
      strokeRR(ctx, x - 4, y - 4, cw + 8, ch + 8, 26, '#E4572E', 6);
      circle(ctx, x + cw - 26, y + 26, 20, '#E4572E');
      text(ctx, '?', x + cw - 26, y + 35, { size: 26, weight: 700, color: '#FFFFFF', align: 'center' });
      ctx.restore();
    }
  });

  // 换光扫过
  if (lt > 4.2 && lt < 5.8) {
    const p = (lt - 4.2) / 1.6;
    ctx.save();
    ctx.beginPath(); ctx.rect(1130, 190, 700, 760); ctx.clip();
    ctx.translate(1080 + p * 760, 540); ctx.rotate(-0.32);
    ctx.fillStyle = 'rgba(255,255,255,0.30)'; ctx.fillRect(-90, -420, 180, 840);
    ctx.restore();
  }

  // 底部胶片对比
  const fa = E.outCubic(seg(lt, 9.2, 0.5));
  if (fa > 0) {
    const fy = 800 + (1 - fa) * 30;
    card(ctx, 120, fy, 940, 180, { r: 26, fill: '#FFFFFF', stroke: 'rgba(194,65,12,0.15)', sw: 3, alpha: fa, shadow: true });
    ctx.save(); ctx.globalAlpha *= fa;
    text(ctx, '单帧检测', 150, fy + 44, { size: 26, weight: 600, color: '#5C4A2A' });
    fillRR(ctx, 150, fy + 64, 120, 92, 14, '#F7F1E3');
    strokeRR(ctx, 150, fy + 64, 120, 92, 14, '#E4D7BC', 3);
    catAvatar(ctx, 210, fy + 112, 36, { colors: CATS.gray });
    text(ctx, '≠', 355, fy + 132, { size: 84, weight: 700, color: '#C2410C', align: 'center' });
    text(ctx, '连续帧 → 行为识别', 440, fy + 44, { size: 26, weight: 600, color: '#5C4A2A' });
    const faces = [
      { colors: CATS.orange }, { colors: CATS.gray }, { colors: CATS.orange, sleep: true }, { colors: CATS.cream },
    ];
    faces.forEach((f, i) => {
      const fx = 440 + i * 118;
      fillRR(ctx, fx, fy + 64, 92, 92, 14, ['#FFE5D2', '#E4E8FF', '#FFF0C9', '#E5F7DA'][i]);
      catAvatar(ctx, fx + 46, fy + 112, 27, f);
      if (i < faces.length - 1) arrow(ctx, fx + 96, fy + 110, fx + 114, fy + 110, 'rgba(92,74,42,0.55)', 3, 7);
    });
    ctx.restore();
  }
}

// ============================================================
// 5 — 03 成本 (52–65)
// ============================================================
function s5(ctx, t, lt) {
  drawBg(ctx, 'peach');
  topBar(ctx, '03 · 成本', '#C2410C', { noteColor: '#7A5642' });

  captions(ctx, lt, [
    { at: 0.1, text: '第三关：成本。', size: 78, weight: 700 },
    { at: 1.8, text: '能跑 AI 的芯片，\n不一定适合量产。', size: 48, weight: 500 },
    { at: 4.2, text: '传感器、存储、无线、\n电源、PCB、外壳、结构……', size: 44, weight: 500 },
    { at: 6.6, text: '同类产品卖 200 到 300 美元。', size: 52, weight: 700, color: '#C2410C' },
    { at: 9.0, text: 'BOM 之外，还有模具、认证、\n损耗、运输、售后。', size: 44, weight: 500 },
    { at: 11.4, text: '多出来的成本，\n用户凭什么付？', size: 54, weight: 700, color: '#C2410C' },
  ], { x: 120, y: 220, maxW: 880, lh: 1.3 });

  // 左侧零件卡
  const parts = [
    ['camera', '传感器', '#C2410C'], ['chip', '存储', '#C2410C'], ['wifi', '无线', '#C2410C'],
    ['box', '电源', '#C2410C'], ['circuit', 'PCB', '#C2410C'], ['box', '外壳', '#C2410C'],
  ];
  parts.forEach((p, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const at = 4.25 + i * 0.2;
    const a = E.outCubic(seg(lt, at, 0.45));
    if (a <= 0) return;
    const x = 120 + col * 355, y = 542 + row * 108 + (1 - a) * 20;
    card(ctx, x, y, 330, 92, { r: 22, fill: '#FFFFFF', stroke: 'rgba(194,65,12,0.12)', sw: 2, alpha: a, shadow: true });
    circle(ctx, x + 46, y + 46, 27, 'rgba(194,65,12,0.10)');
    icon(ctx, p[0], x + 46, y + 46, 36, p[2], { alpha: a });
    text(ctx, p[1], x + 88, y + 55, { size: 30, weight: 600, color: '#3B2214', alpha: a });
  });

  // 右侧小票
  const ra = E.outCubic(seg(lt, 0.05, 0.6));
  const rx = 1060 + (1 - ra) * 90, ry = 120, rw = 720, rh = 880;
  ctx.save(); ctx.globalAlpha *= clamp(ra);
  card(ctx, rx, ry, rw, rh, { r: 28, fill: '#FFFDF8', stroke: 'rgba(150,100,60,0.18)', sw: 3, shadow: true });
  text(ctx, 'BOM · 物料清单', rx + 52, ry + 72, { size: 34, weight: 700, color: '#3B2214' });
  text(ctx, 'Bill of Materials', rx + rw - 52, ry + 72, { size: 20, weight: 500, color: '#A08C74', align: 'right' });
  dashed(ctx, rx + 52, ry + 104, rx + rw - 52, ry + 104, 'rgba(140,110,80,0.35)', 3, [10, 10]);
  const lines = ['图像传感器', '存储芯片', '无线模块', '电源 / PCB', '外壳 / 结构'];
  lines.forEach((l, i) => {
    const y = ry + 156 + i * 52;
    circle(ctx, rx + 62, y - 10, 5, '#C2410C');
    text(ctx, l, rx + 84, y, { size: 29, weight: 500, color: '#4B3524' });
    text(ctx, '必选', rx + rw - 56, y, { size: 22, weight: 500, color: '#A08C74', align: 'right' });
  });
  dashed(ctx, rx + 52, ry + 410, rx + rw - 52, ry + 410, 'rgba(140,110,80,0.35)', 3, [10, 10]);
  // 价格框
  const pa = E.outBack(seg(lt, 6.6, 0.45));
  if (pa > 0) {
    ctx.save(); ctx.translate(rx + rw / 2, ry + 500); ctx.scale(0.85 + 0.15 * pa, 0.85 + 0.15 * pa); ctx.globalAlpha *= clamp(pa);
    fillRR(ctx, -rw / 2 + 48, -82, rw - 96, 164, 20, '#FFF3E8');
    strokeRR(ctx, -rw / 2 + 48, -82, rw - 96, 164, 20, '#F2BE98', 3);
    text(ctx, '同类产品售价', -rw / 2 + 76, -36, { size: 26, weight: 500, color: '#9A5B36' });
    text(ctx, '$200–$300', -rw / 2 + 76, 56, { size: 92, weight: 700, color: '#C2410C' });
    ctx.restore();
  }
  text(ctx, 'BOM 之外', rx + 52, ry + 632, { size: 22, weight: 500, color: '#9A5B36', alpha: E.outCubic(seg(lt, 8.9, 0.3)) });
  if (lt >= 9.0) text(ctx, '+ 模具 · 认证 · 生产损耗', rx + 52, ry + 678, { size: 30, weight: 500, color: '#C2410C', alpha: E.outCubic(seg(lt, 9.0, 0.35)) });
  if (lt >= 9.4) text(ctx, '+ 包装运输 · 售后 · 退货', rx + 52, ry + 722, { size: 30, weight: 500, color: '#C2410C', alpha: E.outCubic(seg(lt, 9.4, 0.35)) });
  if (lt >= 9.8) text(ctx, 'BOM ≠ 产品总成本', rx + 52, ry + 786, { size: 34, weight: 700, color: '#3B2214', alpha: E.outCubic(seg(lt, 9.8, 0.35)) });
  // 印章
  const sA = E.outBack(seg(lt, 11.4, 0.4));
  if (sA > 0) {
    ctx.save(); ctx.translate(rx + rw / 2, ry + 830); ctx.rotate(-5 * P / 180);
    ctx.scale(1.35 - 0.35 * sA, 1.35 - 0.35 * sA); ctx.globalAlpha *= clamp(sA * 1.1);
    fillRR(ctx, -270, -44, 540, 88, 12, 'rgba(255,246,236,0.94)');
    strokeRR(ctx, -270, -44, 540, 88, 12, '#C2410C', 5);
    text(ctx, '多花的钱，谁买单？', 0, 2, { size: 40, weight: 700, color: '#C2410C', align: 'center', baseline: 'middle' });
    ctx.restore();
  }
  ctx.restore();
}
function dashed(ctx, x1, y1, x2, y2, color, lw = 2, dash = [10, 10]) { line(ctx, x1, y1, x2, y2, color, lw, dash); }

// ============================================================
// 6 — 04 结构 (65–77)
// ============================================================
function s6(ctx, t, lt) {
  drawBg(ctx, 'lilac');
  topBar(ctx, '04 · 结构', '#6D4AFF', { noteColor: '#6C6386' });

  captions(ctx, lt, [
    { at: 0.1, text: '第四关：结构。', size: 78, weight: 700 },
    { at: 1.8, text: '3D 打印的云台，能转。', size: 50, weight: 500 },
    { at: 4.0, text: '但误差，肉眼可见。', size: 58, weight: 700, color: '#5A3BD6' },
    { at: 6.4, text: '量产要的不是能转，\n是每个都一样、\n转一万次还一样。', size: 46, weight: 600 },
  ], { x: 120, y: 220, maxW: 840, lh: 1.36 });

  const cx = 1410, cy = 540, R = 340;
  const prog = E.inOutCubic(seg(lt, 5.8, 2.2));
  drawGimbal(ctx, cx, cy, R, lt, prog);

  // 标签：Demo / 量产
  const ta = 1 - E.inOutCubic(seg(lt, 5.7, 0.5));
  if (ta > 0.01) pill(ctx, '3D 打印 · Demo', cx - 230, 250, { size: 27, weight: 600, color: '#6D4AFF', bg: '#FFFFFF', h: 50, padX: 22, alpha: ta, stroke: 'rgba(109,74,255,0.25)', sw: 2 });
  const tb = E.outCubic(seg(lt, 7.9, 0.4));
  if (tb > 0.01) pill(ctx, '量产 · 金属模具', cx - 230, 250, { size: 27, weight: 600, color: '#2E9E6B', bg: '#FFFFFF', h: 50, padX: 22, alpha: tb, stroke: 'rgba(46,158,107,0.28)', sw: 2 });

  // 误差标签
  const ea = Math.min(E.outCubic(seg(lt, 4.05, 0.4)), 1 - E.inCubic(seg(lt, 7.5, 0.4)));
  if (ea > 0.01) {
    pill(ctx, '误差 · 肉眼可见', cx + 150, 320, { size: 25, weight: 700, color: '#E4572E', bg: '#FFFFFF', h: 48, padX: 20, alpha: ea, stroke: 'rgba(228,87,46,0.35)', sw: 2 });
  }
  // 10,000 次徽章
  const ba = E.outBack(seg(lt, 8.7, 0.45));
  if (ba > 0.01) pill(ctx, '转 10,000 次，一样', cx + 70, 300, {
    size: 27, weight: 700, color: '#1F7A4D', bg: '#FFFFFF', h: 50, padX: 20, alpha: clamp(ba), stroke: 'rgba(46,158,107,0.3)', sw: 2,
    iconFn: (c, x, y, s) => icon(c, 'check', x, y, s * 0.9, '#2E9E6B'),
  });
}

// ============================================================
// 7 — 05 App 与安全 (77–89)
// ============================================================
function s7(ctx, t, lt) {
  drawBg(ctx, 'green');
  topBar(ctx, '05 · App 与安全', '#0B7A63', { noteColor: '#4F6E64' });

  captions(ctx, lt, [
    { at: 0.1, text: '第五关：App 和安全。', size: 74, weight: 700, color: '#0E3B33' },
    { at: 1.8, text: 'App 只装在自己手机上，\n上不了架。', size: 46, weight: 500, color: '#123F3A' },
    { at: 4.4, text: '设备怎么认证？\n视频怎么加密？谁能看？', size: 46, weight: 600, color: '#123F3A' },
    { at: 7.0, text: '这些不是加分项，\n是用户敢不敢用的前提。', size: 50, weight: 700, color: '#0B7A63' },
  ], { x: 120, y: 210, maxW: 880, lh: 1.3 });

  // 手机
  const px = 1400, py = 120, pw = 360, ph = 660;
  drawPhone(ctx, px, py, pw, ph, {
    body: '#123E3A',
    content: (c, sx, sy, sw, sh) => {
      text(c, '09:41', sx + sw / 2, sy + 38, { size: 20, weight: 600, color: '#4F6E64', align: 'center' });
      fillRR(c, sx + sw / 2 - 56, sy + 92, 112, 112, 28, '#FFE3D2');
      catAvatar(c, sx + sw / 2, sy + 152, 38, { colors: CATS.orange });
      text(c, '宠物摄像头', sx + sw / 2, sy + 258, { size: 29, weight: 600, color: '#123F3A', align: 'center' });
      text(c, '仅本机可运行', sx + sw / 2, sy + 298, { size: 23, weight: 600, color: '#D9532F', align: 'center' });
      const sta = E.outBack(seg(lt, 1.8, 0.4));
      if (sta > 0) {
        c.save(); c.translate(sx + sw / 2, sy + 366); c.rotate(-6 * P / 180);
        c.scale(1.35 - 0.35 * sta, 1.35 - 0.35 * sta); c.globalAlpha *= clamp(sta * 1.1);
        fillRR(c, -130, -32, 260, 64, 10, 'rgba(255,250,246,0.92)');
        strokeRR(c, -130, -32, 260, 64, 10, '#D9532F', 5);
        text(c, '上不了架', 0, 2, { size: 38, weight: 700, color: '#D9532F', align: 'center', baseline: 'middle' });
        c.restore();
      }
      fillRR(c, sx + 24, sy + 440, sw - 48, 74, 18, 'rgba(255,255,255,0.78)');
      text(c, 'App 商店', sx + 44, sy + 486, { size: 25, weight: 500, color: '#8A9A95' });
      icon(c, 'cross', sx + sw - 62, sy + 477, 30, '#D9532F');
    },
  });

  // 盾牌与数据包
  const shx = 1110, shy = 560;
  circle(ctx, shx, shy, 148, 'rgba(255,255,255,0.55)');
  strokeRR(ctx, shx - 148, shy - 148, 296, 296, 148, 'rgba(11,122,99,0.16)', 3);
  icon(ctx, 'shield', shx, shy, 220, '#0B7A63');
  dashed(ctx, 980, shy, 1370, shy, 'rgba(11,122,99,0.28)', 4, [12, 14]);
  if (lt >= 4.4) {
    const pa = E.outCubic(seg(lt, 4.4, 0.4));
    const pk = 980 + ((lt - 4.4) * 230) % 390;
    ctx.save(); ctx.globalAlpha *= pa;
    circle(ctx, pk, shy, 26, '#FFFFFF', '#0B7A63', 4);
    icon(ctx, 'lock', pk, shy + 1, 28, '#0B7A63');
    const near = Math.max(0, 1 - Math.abs(pk - shx) / 90);
    if (near > 0) circle(ctx, shx, shy, 160 + near * 20, null, rgba('#0B7A63', 0.3 * near), 4);
    ctx.restore();
  }

  // 安全清单
  const list = ['设备认证', '加密传输', '访问控制', '固件更新', '隐私合规', '上架审核'];
  list.forEach((l, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const at = 4.5 + i * 0.3;
    const a = E.outCubic(seg(lt, at, 0.4));
    if (a <= 0) return;
    const x = 120 + col * 370, y = 690 + row * 70 + (1 - a) * 18;
    card(ctx, x, y, 350, 56, { r: 28, fill: '#FFFFFF', stroke: 'rgba(11,122,99,0.14)', sw: 2, alpha: a, shadow: true });
    circle(ctx, x + 34, y + 28, 16, '#E3F5EE');
    icon(ctx, 'check', x + 34, y + 28, 26, '#0B7A63', { alpha: a });
    text(ctx, l, x + 62, y + 37, { size: 27, weight: 600, color: '#123F3A', alpha: a });
  });
}

// ============================================================
// 8 — 06 两个人 (89–100)
// ============================================================
function s8(ctx, t, lt) {
  drawBg(ctx, 'poster');
  topBar(ctx, '06 · 两个人', '#E4572E', { noteColor: '#FFFFFF', noteAlpha: 0.88 });

  captions(ctx, lt, [
    { at: 0.1, text: '第六关：人。', size: 78, weight: 700 },
    { at: 1.6, text: '两个人，要扛八个专业。', size: 58, weight: 700, color: '#C2410C' },
    { at: 4.0, text: '硬件、AI、视频、网络、\n结构、App、安全、产品化。', size: 42, weight: 500 },
    { at: 7.2, text: '改视频，动软件；\n改结构，动 PCB；改 App，动协议。', size: 44, weight: 600 },
    { at: 9.2, text: '改一处，动全身。', size: 58, weight: 700, color: '#C2410C' },
  ], { x: 120, y: 210, maxW: 930, lh: 1.3 });

  const cx = 1460, cy = 700, rx = 330, ry = 235;
  // 虚线轨道
  ctx.save(); ctx.strokeStyle = 'rgba(31,36,51,0.18)'; ctx.lineWidth = 3; ctx.setLineDash([10, 14]);
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, P * 2); ctx.stroke(); ctx.restore();

  // 中间两个人
  const avaA = E.outBack(seg(lt, 0.4, 0.5));
  const avaB = E.outBack(seg(lt, 0.55, 0.5));
  if (avaA > 0) { ctx.save(); ctx.translate(0, (1 - clamp(avaA)) * 20); ctx.globalAlpha = clamp(avaA); circle(ctx, cx - 56, cy - 10, 58, '#2F6BFF'); icon(ctx, 'person', cx - 56, cy - 12, 70, '#FFFFFF'); ctx.restore(); }
  if (avaB > 0) { ctx.save(); ctx.translate(0, (1 - clamp(avaB)) * 20); ctx.globalAlpha = clamp(avaB); circle(ctx, cx + 58, cy - 10, 58, '#E4572E'); icon(ctx, 'person', cx + 58, cy - 12, 70, '#FFFFFF'); ctx.restore(); }
  text(ctx, '2 个人', cx, cy + 96, { size: 26, weight: 600, color: '#3B2A20', align: 'center', alpha: E.outCubic(seg(lt, 0.8, 0.4)) });

  // 八个专业
  const labels = ['硬件开发', 'AI 视觉', '视频系统', '网络通信', '机械结构', 'App 开发', '安全设计', '产品化'];
  const chips = [];
  labels.forEach((label, i) => {
    const ang = -P / 2 + i * (P / 4);
    const x = cx + Math.cos(ang) * rx, y = cy + Math.sin(ang) * ry;
    const at = 4.0 + i * 0.16;
    const a = E.outBack(seg(lt, at, 0.42));
    chips.push({ x, y, a });
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha *= clamp(a);
    ctx.translate(x, y); ctx.scale(0.82 + 0.18 * clamp(a), 0.82 + 0.18 * clamp(a));
    const tw = measure(ctx, label, 26, 600) + 48;
    card(ctx, -tw / 2, -28 + 8, tw, 56, { r: 28, fill: '#FFFDF8', stroke: 'rgba(31,36,51,0.08)', sw: 2, shadow: true });
    // 遮盖卡片阴影上移导致的重复绘制：重新画一遍主体
    fillRR(ctx, -tw / 2, -28, tw, 56, 28, '#FFFDF8');
    strokeRR(ctx, -tw / 2, -28, tw, 56, 28, 'rgba(31,36,51,0.08)', 2);
    text(ctx, label, 0, 2, { size: 26, weight: 600, color: '#1B2433', align: 'center', baseline: 'middle' });
    ctx.restore();
  });

  // 汇向两个人的连线 + 流动点
  if (lt > 4.6) {
    const lineA = E.outCubic(seg(lt, 4.6, 0.5));
    chips.forEach((ch, i) => {
      if (ch.a <= 0.1) return;
      const dx = cx - ch.x, dy = cy - ch.y;
      const d = Math.hypot(dx, dy);
      const sx = ch.x + (dx / d) * 58, sy = ch.y + (dy / d) * 48;
      const ex = cx - (dx / d) * 30 - (ch.x < cx ? 88 : -88), ey = cy - (dy / d) * 30;
      line(ctx, sx, sy, ex, ey, rgba('#3B2A20', 0.15 * lineA), 3, [6, 10]);
      const p = ((lt * 0.5 + i / 8) % 1);
      const px = lerp(sx, ex, p), py = lerp(sy, ey, p);
      circle(ctx, px, py, 5, rgba(i % 2 ? '#E4572E' : '#2F6BFF', 0.75 * lineA));
    });
  }
}

// ============================================================
// 9 — 复盘：三个错 (100–115)
// ============================================================
function s9(ctx, t, lt) {
  drawBg(ctx, 'paper');
  topBar(ctx, '复盘', '#E4572E', { noteColor: '#6B6252' });

  const a0 = E.outCubic(seg(lt, 0.1, 0.4));
  text(ctx, '复盘一下。', 120, 196, { size: 42, weight: 500, color: '#7A7468', alpha: a0 });
  text(ctx, '他们犯了三个错。', 120, 268, { size: 64, weight: 700, color: '#1B2433', alpha: E.outCubic(seg(lt, 0.35, 0.45)) });

  const rows = [
    { num: '01', text: '把技术进度，\n当成了产品进度。', y: 398, at: 2.6 },
    { num: '02', text: '没尽早跑通完整链路。', y: 556, at: 5.2 },
    { num: '03', text: '没分清：什么是核心，什么是想要。', y: 714, at: 7.8 },
  ];
  rows.forEach((row, i) => {
    const a = E.outCubic(seg(lt, row.at, 0.45));
    if (a <= 0) return;
    const dx = (1 - a) * 44;
    const na = E.outBack(seg(lt, row.at, 0.5));
    ctx.save(); ctx.translate(dx, 0); ctx.globalAlpha *= a;
    ctx.save(); ctx.translate(120, row.y); const ns = 0.8 + 0.2 * clamp(na); ctx.scale(ns, ns);
    text(ctx, row.num, 0, 0, { size: 106, weight: 700, color: '#E4572E' });
    ctx.restore();
    const lines = row.text.split('\n');
    lines.forEach((ln, k) => text(ctx, ln, 330, row.y - 4 + k * 58, { size: 46, weight: 600, color: '#1B2433' }));
    line(ctx, 120, row.y + 86, 1800, row.y + 86, 'rgba(31,36,51,0.12)', 2);
    ctx.restore();
  });

  // 引用
  const qa = E.outCubic(seg(lt, 10.6, 0.5));
  if (qa > 0) {
    const qy = 852 + (1 - qa) * 30;
    card(ctx, 120, qy, 1680, 150, { r: 24, fill: '#FFFFFF', stroke: 'rgba(31,36,51,0.08)', sw: 2, alpha: qa, shadow: true });
    ctx.save(); ctx.globalAlpha *= qa;
    text(ctx, '“I forgot I was running a pet market, not a DIY business.”', 170, qy + 68, {
      size: 40, weight: 500, color: '#1B2433', family: 'SerifSC',
    });
    text(ctx, '—— 开发者复盘', 1740, qy + 120, { size: 26, weight: 500, color: '#7A7468', align: 'right' });
    ctx.restore();
  }
}

// ============================================================
// 10 — 原型 vs 产品 (115–126)
// ============================================================
function s10(ctx, t, lt) {
  drawBg(ctx, 'split');
  topBar(ctx, '原型 vs 产品', '#2F6BFF', { noteColor: '#C9D8EC', noteAlpha: 0.9 });

  // 顶部两侧标题
  const aL = E.outCubic(seg(lt, 0.1, 0.45));
  if (aL > 0) {
    text(ctx, '原型', 120, 220, { size: 78, weight: 700, color: '#1B2433', alpha: aL });
    text(ctx, '能跑。', 120, 300, { size: 62, weight: 500, color: '#1B2433', alpha: aL });
  }
  const aR = E.outCubic(seg(lt, 1.6, 0.45));
  if (aR > 0) {
    text(ctx, '产品', 1020, 220, { size: 78, weight: 700, color: '#FFFFFF', alpha: aR });
    text(ctx, '一直能跑，', 1020, 300, { size: 44, weight: 500, color: '#EDF3FC', alpha: aR });
    text(ctx, '而且有人愿意付钱。', 1020, 356, { size: 44, weight: 500, color: '#EDF3FC', alpha: aR });
  }

  const rows = [
    { topic: '视频', icon: 'video', l: '能采集、能显示', r: '长时间稳定、断连自动恢复' },
    { topic: 'AI', icon: 'chipAI', l: '模型能推理', r: '准确、能泛化、资源可控' },
    { topic: '硬件', icon: 'chip', l: '设备能运行', r: 'BOM 合理、可制造、良率可控' },
    { topic: '结构', icon: 'gimbal', l: '云台能转动', r: '精度一致、耐用、装配可靠' },
    { topic: '安全', icon: 'shield', l: '能建立连接', r: '认证、加密、访问控制、安全更新' },
  ];
  rows.forEach((r, i) => {
    const at = 3.0 + i * 0.45;
    const a = E.outCubic(seg(lt, at, 0.45));
    if (a <= 0) return;
    const y = 400 + i * 102, h = 88;
    // 左
    ctx.save(); ctx.translate((1 - a) * -70, 0); ctx.globalAlpha *= a;
    card(ctx, 120, y, 780, h, { r: 22, fill: '#FFFDF7', stroke: 'rgba(120,100,70,0.14)', sw: 2, shadow: true });
    icon(ctx, r.icon, 164, y + h / 2, 40, '#2F6BFF');
    text(ctx, r.l, 204, y + h / 2 + 10, { size: 30, weight: 500, color: '#1B2433' });
    ctx.restore();
    // 右
    ctx.save(); ctx.translate((1 - a) * 70, 0); ctx.globalAlpha *= a;
    card(ctx, 1020, y, 780, h, { r: 22, fill: '#2C4C77', stroke: 'rgba(160,190,230,0.22)', sw: 2, shadow: true, shadowColor: 'rgba(0,0,0,0.18)' });
    icon(ctx, r.icon, 1064, y + h / 2, 40, '#AFC8EA');
    text(ctx, r.r, 1104, y + h / 2 + 10, { size: 29, weight: 500, color: '#FFFFFF' });
    ctx.restore();
    // 中间主题
    const tw = measure(ctx, r.topic, 25, 700) + 44;
    pill(ctx, r.topic, 960 - tw / 2, y + 20, { size: 25, weight: 700, color: '#1B2433', bg: '#F8F2E6', h: 48, padX: 22, alpha: a, shadow: true });
  });

  // 底部横幅
  const ba = E.outCubic(seg(lt, 4.2, 0.45));
  if (ba > 0) {
    card(ctx, 410, 940, 1100, 84, { r: 42, fill: '#FFFFFF', shadow: true, alpha: ba, stroke: 'rgba(31,36,51,0.06)', sw: 2 });
    const t2 = E.outCubic(seg(lt, 7.0, 0.45));
    const a1 = ba * (1 - t2), a2 = ba * t2;
    if (a1 > 0.002) text(ctx, '原型证明技术可行；产品证明系统长期可靠。', 960, 983, { size: 34, weight: 600, color: '#1B2433', align: 'center', baseline: 'middle', alpha: a1 });
    if (a2 > 0.002) text(ctx, '两者之间，不止一块 PCB、一段代码、一个模型。', 960, 983, { size: 34, weight: 600, color: '#1B2433', align: 'center', baseline: 'middle', alpha: a2 });
  }
}

// ============================================================
// 11 — 结尾 (126–136)
// ============================================================
function s11(ctx, t, lt) {
  drawBg(ctx, 'sunset');
  topBar(ctx, '写在最后', '#B5542E', { noteColor: '#FFF1DC', noteAlpha: 0.75 });

  // 太阳与光晕
  circle(ctx, 1430, 700, 190, null, 'rgba(255,244,214,0.18)', 4);
  circle(ctx, 1430, 700, 150, '#FFF0C8');
  circle(ctx, 1430, 700, 250, null, 'rgba(255,244,214,0.12)', 40);

  // 山丘
  ctx.save();
  ctx.fillStyle = '#8A6A88';
  ctx.beginPath(); ctx.moveTo(0, 905); ctx.quadraticCurveTo(520, 825, 1050, 915);
  ctx.quadraticCurveTo(1500, 985, 1920, 885); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5F486E';
  ctx.beginPath(); ctx.moveTo(0, 995); ctx.quadraticCurveTo(600, 945, 1200, 1015);
  ctx.quadraticCurveTo(1600, 1055, 1920, 995); ctx.lineTo(1920, 1080); ctx.lineTo(0, 1080); ctx.closePath(); ctx.fill();
  ctx.restore();

  // 摄像头剪影
  drawCameraDevice(ctx, 1050, 880, 128, {
    body: '#3D2D49', body2: '#4D3A5B', led: '#FFB47A',
  });
  // 猫的剪影
  const darkA = { base: '#3B2A46', shade: '#302239', light: '#3B2A46', pink: '#4C3859', dark: '#241A2C' };
  const darkB = { base: '#4A3558', shade: '#3B2A46', light: '#4A3558', pink: '#5A4268', dark: '#2A1F34' };
  catFull(ctx, 1290, 945, 158, { colors: darkA, phase: lt * 1.2 + 0.4 });
  catFull(ctx, 1530, 950, 140, { colors: darkB, phase: lt * 1.2 + 1.6 });

  // 文案
  captions(ctx, lt, [
    { at: 0.4, text: '这个项目最后没有做成。', size: 74, weight: 600, color: '#FFF7EC' },
    { at: 3.0, text: '也许，少做几个功能，\n反而更有机会把产品做出来。', size: 44, weight: 400, color: '#FFF1E6' },
  ], { x: 120, y: 280, maxW: 1100, lh: 1.32 });

  // 署名
  const ca = E.outCubic(seg(lt, 6.6, 0.5));
  if (ca > 0) {
    text(ctx, '参考：《复盘一个失败的 AI 摄像头项目》 · 二进制人生', 120, 944, { size: 25, weight: 500, color: 'rgba(255,244,230,0.86)', alpha: ca, spacing: 0.5 });
    text(ctx, '本视频部分由 AI 生成', 120, 982, { size: 21, weight: 400, color: 'rgba(255,244,230,0.65)', alpha: ca, spacing: 1 });
  }
}

// ============================================================
// 场景表
// ============================================================
const SHOTS = [
  { start: 0,   end: 10,  name: 'hook',  theme: 'cream',     draw: s0 },
  { start: 10,  end: 21,  name: 'build', theme: 'blueprint', draw: s1 },
  { start: 21,  end: 27,  name: 'turn',  theme: 'apricot',   draw: s2 },
  { start: 27,  end: 40,  name: 'video', theme: 'mint',      draw: s3 },
  { start: 40,  end: 52,  name: 'data',  theme: 'butter',    draw: s4 },
  { start: 52,  end: 65,  name: 'cost',  theme: 'peach',     draw: s5 },
  { start: 65,  end: 77,  name: 'struct',theme: 'lilac',     draw: s6 },
  { start: 77,  end: 89,  name: 'app',   theme: 'green',     draw: s7 },
  { start: 89,  end: 100, name: 'people',theme: 'poster',    draw: s8 },
  { start: 100, end: 115, name: 'review',theme: 'paper',     draw: s9 },
  { start: 115, end: 126, name: 'vs',    theme: 'split',     draw: s10 },
  { start: 126, end: 136, name: 'end',   theme: 'sunset',    draw: s11 },
];

module.exports = { SHOTS };
