/**
 * Recording helpers for short vertical (1080x1920) product videos.
 * Drives the real app with Playwright, captures frames with the Chrome
 * screencast API (true 2x resolution) and encodes H.264 with ffmpeg.
 */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const { makeMusic } = require('./music');
const fs = require('fs');
const path = require('path');
const BASE = process.env.VIDEO_BASE_URL || 'http://localhost:3100';
const OUT_DIR = process.env.VIDEO_OUT_DIR || path.join(__dirname, 'out');
const RAW = path.join(OUT_DIR, 'raw');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const OVERLAY_JS = `
(() => {
  if (window.__ov) return;
  const css = document.createElement('style');
  css.textContent = \`
    #__cap, .__tap, #__end { margin: 0; border: 0; padding: 0; background: transparent; overflow: visible; color: inherit; }
    #__cap { position: fixed; inset: auto; left: 50%; top: 7.5%; transform: translate(-50%, 8px); width: 88%; z-index: 99999;
      text-align: center; font-family: var(--font-geist-sans), sans-serif; font-weight: 700; font-size: 30px; line-height: 1.15;
      letter-spacing: -0.02em; color: #fff; opacity: 0; transition: opacity .35s ease, transform .35s ease; pointer-events: none; }
    #__cap.show { opacity: 1; transform: translate(-50%, 0); }
    #__cap span.box { display: inline-block; padding: 14px 18px 15px; background: #0c0e11; border: 1px solid rgba(47,134,255,.45);
      border-radius: 10px; box-shadow: 0 18px 50px -10px rgba(0,0,0,.9), 0 0 40px -12px rgba(47,134,255,.5); }
    #__cap em { font-style: normal; color: #4a96ff; }
    .__tap { position: fixed; inset: auto; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; z-index: 99998; pointer-events: none;
      background: rgba(255,255,255,.35); border: 2px solid rgba(255,255,255,.8); animation: __tap .55s ease-out forwards; }
    @keyframes __tap { from { transform: scale(.4); opacity: 1 } to { transform: scale(1.4); opacity: 0 } }
    #__end { position: fixed; inset: 0; width: 100vw; height: 100vh; z-index: 100000; background: #07080a !important; display: flex; flex-direction: column; align-items: center;
      justify-content: center; gap: 18px; opacity: 0; transition: opacity .45s ease; font-family: var(--font-geist-sans), sans-serif; }
    #__end.show { opacity: 1; }
    #__end .grid { position:absolute; inset:0; background-image: linear-gradient(to right, rgba(255,255,255,.04) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(255,255,255,.04) 1px, transparent 1px); background-size: 40px 40px;
      mask-image: radial-gradient(ellipse at center, black 20%, transparent 70%); }
    #__end .glow { position:absolute; width: 420px; height: 420px; border-radius: 50%; background: rgba(47,134,255,.18); filter: blur(90px); }
  \`;
  document.head.appendChild(css);
  const top = (el) => { el.popover = 'manual'; document.body.appendChild(el); el.showPopover(); return el; };
  const cap = document.createElement('div'); cap.id = '__cap'; top(cap);
  window.__raise = () => { cap.hidePopover(); cap.showPopover(); };
  window.__ov = {
    caption(html) {
      cap.classList.remove('show');
      setTimeout(() => { cap.innerHTML = html ? '<span class="box">' + html + '</span>' : ''; if (html) cap.classList.add('show'); }, html && cap.innerHTML ? 250 : 0);
    },
    tap(x, y) { const d = document.createElement('div'); d.className = '__tap'; d.style.left = x + 'px'; d.style.top = y + 'px';
      d.style.background = 'rgba(255,255,255,.35)'; d.style.border = '2px solid rgba(255,255,255,.8)'; d.style.borderRadius = '50%';
      top(d); setTimeout(() => d.remove(), 700); },
    end(lines) {
      cap.classList.remove('show');
      const e = document.createElement('div'); e.id = '__end';
      e.innerHTML = '<div class="grid"></div><div class="glow"></div>' +
        '<svg viewBox="0 0 24 24" width="84" height="84" style="position:relative"><rect x="0.5" y="0.5" width="23" height="23" rx="5" fill="#0f1217" stroke="#2f353e"/><circle cx="12" cy="12" r="7" fill="none" stroke="#2f86ff" stroke-width="1.6"/><circle cx="12" cy="12" r="3.6" fill="none" stroke="#414854" stroke-width="1.2"/><circle cx="12" cy="12" r="1.2" fill="#f1f3f6"/><path d="M12 5v3.2" stroke="#f1f3f6" stroke-width="1.6" stroke-linecap="round"/></svg>' +
        '<div style="position:relative;font-size:40px;font-weight:700;letter-spacing:-0.03em;color:#f1f3f6">DJ Set<span style="color:#2f86ff">Prep</span></div>' +
        '<div style="position:relative;font-size:22px;font-weight:600;color:#f1f3f6;text-align:center;line-height:1.25">' + lines[0] + '</div>' +
        '<div style="position:relative;margin-top:6px;font-size:15px;color:#9098a6;font-family:var(--font-geist-mono),monospace;letter-spacing:.08em;text-transform:uppercase">' + lines[1] + '</div>';
      top(e); requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('show')));
    },
  };
})();`;

async function setup(page) {
  await page.evaluate(OVERLAY_JS);
  await page.evaluate(() => document.fonts.ready);
}
const caption = (p, html) => p.evaluate((h) => window.__ov.caption(h), html);
const end = (p, lines) => p.evaluate((l) => window.__ov.end(l), lines);
async function tap(p, locator) {
  const box = await locator.boundingBox();
  await p.evaluate(([x, y]) => window.__ov.tap(x, y), [box.x + box.width / 2, box.y + box.height / 2]);
  await sleep(180);
  await locator.click();
}
async function smoothScrollTo(p, y, ms = 1200) {
  await p.evaluate(async ([target, dur]) => {
    const start = window.scrollY, t0 = performance.now();
    await new Promise((res) => {
      const step = (t) => {
        const k = Math.min(1, (t - t0) / dur); const e = k < .5 ? 4*k*k*k : 1 - Math.pow(-2*k + 2, 3) / 2;
        window.scrollTo(0, start + (target - start) * e);
        if (k < 1) requestAnimationFrame(step); else res();
      }; requestAnimationFrame(step);
    });
  }, [y, ms]);
}
async function scrollToEl(p, locator, offset = 260, ms = 1200) {
  const y = await locator.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
  await smoothScrollTo(p, Math.max(0, y - offset), ms);
}
async function typeSlow(locator, text, delay = 70) { await locator.pressSequentially(text, { delay }); }

async function record(name, fn) {
  const browser = await chromium.launch({ args: ['--force-device-scale-factor=2'] });
  const ctx = await browser.newContext({ viewport: { width: 540, height: 960 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto(BASE + '/login');
  await page.evaluate(() => localStorage.clear());
  const dir = path.join(RAW, name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    const file = path.join(dir, String(frames.length).padStart(5, '0') + '.jpg');
    fs.writeFileSync(file, Buffer.from(f.data, 'base64'));
    frames.push({ file, ts: f.metadata.timestamp });
    try { await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }); } catch {}
  });
  let started = false;
  await fn(page, async () => {
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: 2160, maxHeight: 3840, everyNthFrame: 1 });
    started = true;
  });
  const endTs = Date.now() / 1000;
  if (started) await cdp.send('Page.stopScreencast');
  await sleep(300);
  await browser.close();
  // Variable-frame-rate concat list (screencast only emits frames on change)
  const lines = ['ffconcat version 1.0'];
  frames.forEach((fr, i) => {
    const next = i + 1 < frames.length ? frames[i + 1].ts : endTs;
    lines.push(`file '${fr.file}'`, `duration ${Math.max(0.001, next - fr.ts).toFixed(4)}`);
  });
  lines.push(`file '${frames.at(-1).file}'`);
  const list = path.join(RAW, name + '.txt');
  fs.writeFileSync(list, lines.join('\n'));
  const seconds = endTs - frames[0].ts;
  const mp4 = encode(list, name, seconds);
  console.log(`${name}: ${frames.length} frames, ${seconds.toFixed(1)}s -> ${mp4}`);
  return { name, seconds, mp4 };
}


/**
 * Encode frames to MP4 with the original background loop (music.js).
 * Set VIDEO_MUSIC=off for silent videos, or VIDEO_MUSIC=/path/to.wav to use
 * your own track (only one you have the rights to).
 */
function encode(list, name, seconds) {
  const dir = path.join(OUT_DIR, 'final');
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, name + '.mp4');
  const video = ['-vf', 'fps=30,scale=1080:1920:flags=lanczos,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-movflags', '+faststart'];
  const setting = process.env.VIDEO_MUSIC || 'on';
  if (setting === 'off') {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...video, out]);
    return out;
  }
  const music = setting === 'on' ? makeMusic(path.join(OUT_DIR, 'music.wav')) : setting;
  const fadeAt = Math.max(0, seconds - 1).toFixed(2);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error',
    '-f', 'concat', '-safe', '0', '-i', list,
    '-stream_loop', '-1', '-i', music,
    '-map', '0:v', '-map', '1:a', ...video,
    // Background level (about -16 LUFS), fade in and out with the video.
    '-af', `loudnorm=I=-16:TP=-1.5:LRA=11,afade=t=in:d=0.3,afade=t=out:st=${fadeAt}:d=1`,
    '-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-shortest', out]);
  return out;
}

module.exports = { BASE, sleep, setup, caption, end, tap, smoothScrollTo, scrollToEl, typeSlow, record };
