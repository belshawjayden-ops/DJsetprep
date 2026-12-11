const { BASE, sleep, setup, caption, end, tap, scrollToEl, typeSlow } = require('../lib');

module.exports = {
  name: '02-library-sorted-for-mixing',
  async run(p, start) {
    await p.goto(BASE + '/library', { waitUntil: 'networkidle' });
    await p.waitForSelector('tbody tr');
    await setup(p);
    await p.evaluate(() => window.scrollTo(0, 0)); await sleep(400); await start();
    await caption(p, 'Your whole library. <em>Sorted for mixing.</em>');
    await sleep(1200);
    await scrollToEl(p, p.getByLabel('Search tracks'), 330, 900);
    await sleep(500);
    await caption(p, 'Sort by <em>Camelot key</em> in one tap');
    await tap(p, p.getByRole('button', { name: /^Key/ }));
    await sleep(1800);
    await caption(p, 'Find the right track <em>in seconds</em>');
    await tap(p, p.getByLabel('Search tracks'));
    await typeSlow(p.getByLabel('Search tracks'), 'techno', 110);
    await sleep(1400);
    await caption(p, 'Filter by <em>energy</em> for the peak');
    await p.getByLabel('Minimum energy').selectOption('8');
    await sleep(2000);
    await end(p, ['Your library, organised<br/>by BPM, key and energy.', 'Join the waitlist']);
    await sleep(2600);
  },
};
