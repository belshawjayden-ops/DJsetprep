const { BASE, sleep, setup, caption, end, tap, typeSlow } = require('../lib');

module.exports = {
  name: '03-key-to-camelot',
  async run(p, start) {
    await p.goto(BASE + '/library', { waitUntil: 'networkidle' });
    await p.waitForSelector('tbody tr');
    await setup(p); await sleep(400); await start();
    await caption(p, 'Not sure what <em>F#m</em> is in Camelot?');
    await sleep(1600);
    await tap(p, p.getByRole('button', { name: 'Add track' }).first());
    await sleep(500);
    const d = p.getByRole('dialog');
    await p.evaluate(() => window.__raise());
    await caption(p, 'Type the key. <em>Get the Camelot instantly.</em>');
    await typeSlow(d.getByLabel('Title'), 'Late Train', 60);
    await typeSlow(d.getByLabel('Artist'), 'Your Name', 60);
    await typeSlow(d.getByLabel('BPM'), '126', 90);
    await typeSlow(d.getByLabel('Key'), 'F#m', 260);
    await sleep(1600);
    await typeSlow(d.getByLabel('Duration'), '6:45', 80);
    await sleep(300);
    await caption(p, 'Saved to your library. <em>Ready to plan.</em>');
    await tap(p, d.getByRole('button', { name: 'Add track' }));
    await sleep(1800);
    await end(p, ['Keys, BPM and energy<br/>in one prep workspace.', 'Join the waitlist']);
    await sleep(2600);
  },
};
