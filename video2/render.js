// 渲染入口：--preview <t...> 出单帧 PNG；不带参数出整片 MP4
const { createCanvas } = require('@napi-rs/canvas');
const { spawn } = require('child_process');
const { once } = require('events');
const fs = require('fs');
const path = require('path');
const { W, H, FPS, DUR, clamp, seg, E } = require('./common');
const { SHOTS } = require('./scenes');

const HERE = __dirname;
const OUT = path.join(HERE, '一个失败的AI摄像头.mp4');
const AUDIO = path.join(HERE, 'bgm.wav');
const TRANS = 0.45;

const outCanvas = createCanvas(W, H);
const outCtx = outCanvas.getContext('2d');
const prevCanvas = createCanvas(W, H);
const prevCtx = prevCanvas.getContext('2d');
const curCanvas = createCanvas(W, H);
const curCtx = curCanvas.getContext('2d');

function shotIndexAt(t) {
  for (let i = 0; i < SHOTS.length; i++) {
    const s = SHOTS[i];
    if (t >= s.start && t < s.end) return i;
  }
  return SHOTS.length - 1;
}
function drawShot(ctx, idx, t) {
  const s = SHOTS[idx];
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  s.draw(ctx, t, Math.max(0, t - s.start));
  ctx.restore();
}

function renderFrame(t) {
  const idx = shotIndexAt(t);
  const s = SHOTS[idx];
  const dt = t - s.start;
  if (idx > 0 && dt < TRANS) {
    const p = E.inOutCubic(clamp(dt / TRANS));
    drawShot(prevCtx, idx - 1, s.start - 0.0001);
    drawShot(curCtx, idx, t);
    const g = outCtx.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.10)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    outCtx.fillStyle = '#F6EEDF'; outCtx.fillRect(0, 0, W, H);
    outCtx.drawImage(prevCanvas, -p * W, 0);
    outCtx.drawImage(curCanvas, (1 - p) * W, 0);
    // 交界处一条柔和阴影
    outCtx.save();
    outCtx.fillStyle = g;
    outCtx.fillRect((1 - p) * W - 120, 0, 240, H);
    outCtx.restore();
  } else {
    drawShot(outCtx, idx, t);
  }
}

function preview(times) {
  const dir = path.join(HERE, 'previews');
  fs.mkdirSync(dir, { recursive: true });
  for (const t of times) {
    renderFrame(t);
    const file = path.join(dir, `t_${String(t).replace('.', '_')}.png`);
    fs.writeFileSync(file, outCanvas.toBuffer('image/png'));
    console.log('preview', t, '->', file);
  }
}

async function renderFull() {
  if (!fs.existsSync(AUDIO)) {
    console.log('[audio] 生成配乐…');
    require('child_process').execFileSync('python3', [path.join(HERE, 'music.py')], { stdio: 'inherit' });
  }
  const totalFrames = Math.ceil(DUR * FPS);
  const args = [
    '-y', '-loglevel', 'error',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-i', AUDIO,
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '160k', '-shortest', OUT,
  ];
  const proc = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'pipe'] });
  proc.stderr.on('data', (d) => process.stderr.write(d));
  const t0 = Date.now();
  for (let i = 0; i < totalFrames; i++) {
    const t = i / FPS;
    renderFrame(t);
    const buf = outCanvas.data();
    if (!proc.stdin.write(buf)) await once(proc.stdin, 'drain');
    if (i % 60 === 0) {
      const el = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`frame ${i}/${totalFrames} t=${t.toFixed(1)}s elapsed=${el}s`);
    }
  }
  proc.stdin.end();
  const [code] = await once(proc, 'close');
  console.log('ffmpeg exit', code);
  console.log('out', OUT, fs.existsSync(OUT) ? fs.statSync(OUT).size : 0);
}

(async () => {
  const args = process.argv.slice(2);
  if (args[0] === '--preview') {
    preview(args.slice(1).map(Number));
  } else {
    await renderFull();
  }
})().catch((e) => { console.error(e); process.exit(1); });
