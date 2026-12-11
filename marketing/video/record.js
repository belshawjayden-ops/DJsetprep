/**
 * Record vertical product videos from scene files.
 *
 *   node marketing/video/record.js              # every scene
 *   node marketing/video/record.js 02 03        # scenes whose name starts with 02 or 03
 *
 * Needs the app running (VIDEO_BASE_URL, default http://localhost:3100),
 * Playwright with Chromium, and ffmpeg. Output: marketing/video/out/final/*.mp4
 */
const fs = require('fs');
const path = require('path');
const { record } = require('./lib');

(async () => {
  const filters = process.argv.slice(2);
  const dir = path.join(__dirname, 'scenes');
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()
    .filter((f) => filters.length === 0 || filters.some((x) => f.startsWith(x)));
  if (files.length === 0) throw new Error('No scenes match ' + filters.join(', '));
  for (const f of files) {
    const scene = require(path.join(dir, f));
    const r = await record(scene.name, scene.run);
    if (r.seconds < 10 || r.seconds > 15.5) console.warn(`  warning: ${scene.name} is ${r.seconds.toFixed(1)}s, aim for 10 to 15s`);
  }
})().catch((e) => { console.error(e); process.exit(1); });
