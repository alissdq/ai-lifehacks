// node render2.js <firstFrame> <endFrame(excl)> <out.mp4>  — renders scene.html (or $PAGE) frames at 30 fps into an mp4 segment
const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => {
  const [f0, f1, out] = [+process.argv[2], +process.argv[3], process.argv[4]];
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on('pageerror', e => console.log('PAGEERR', e.message));
  await p.goto('http://localhost:8768/' + (process.env.PAGE || 'preview.html')); await p.waitForFunction('window.ready === true', null, { timeout: 180000 });
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  await p.evaluate(t => window.frame(t), f0 / 30); // warm-up (shader compile, state)
  const t0 = Date.now();
  for (let i = f0; i < f1; i++) {
    const d = await p.evaluate(t => window.frame(t), i / 30);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
    if ((i - f0) % 60 === 0) console.log(out, i, ((Date.now() - t0) / (i - f0 + 1)).toFixed(0), 'ms/f');
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('DONE', out);
})().catch(e => { console.log('ERR', e.message); process.exit(1); });
