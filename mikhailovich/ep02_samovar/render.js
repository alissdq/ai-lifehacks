// Renders scene.html (served at http://localhost:8765) frame by frame into an mp4 (video only).
// Usage: python3 -m http.server 8765 &  node render.js out.mp4
const { chromium } = require('playwright'); const fs = require('fs'); const { spawn } = require('child_process');
(async () => {
  const tl = JSON.parse(fs.readFileSync(__dirname + '/timeline.json')); const FPS = 30;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', process.argv[2]]);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 720, height: 1280 } });
  p.on('pageerror', e => console.error(e.message));
  await p.goto('http://localhost:8765/scene.html'); await p.waitForFunction(() => window.ready);
  await p.evaluate(t => init(t), tl);
  const N = Math.ceil(tl.duration * FPS);
  for (let i = 0; i < N; i++) {
    const d = await p.evaluate(t => frame(t), i / FPS);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); console.log('frames', N);
})();
