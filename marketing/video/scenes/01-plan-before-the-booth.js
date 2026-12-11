const { BASE, sleep, setup, caption, end, smoothScrollTo, scrollToEl } = require('../lib');

module.exports = {
  name: '01-plan-before-the-booth',
  async run(p, start) {
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    await setup(p); await sleep(400); await start();
    await caption(p, 'Still planning your sets <em>in your head?</em>');
    await sleep(2600);
    await caption(p, 'Map the running order <em>before</em> the booth');
    await scrollToEl(p, p.getByText('Friday warm-up into peak'), 330, 1400);
    await sleep(1300);
    await smoothScrollTo(p, await p.evaluate(() => window.scrollY + 380), 1800);
    await caption(p, 'Every transition labelled by <em>key, BPM and energy</em>');
    await sleep(1600);
    await caption(p, 'Keys in <em>Camelot</em>. Built for Rekordbox DJs.');
    await scrollToEl(p, p.getByRole('heading', { name: 'Harmonic mixing assistant' }), 520, 1600);
    await sleep(1500);
    await end(p, ['Prepare better sets.<br/>Play with confidence.', 'Join the waitlist']);
    await sleep(2600);
  },
};
