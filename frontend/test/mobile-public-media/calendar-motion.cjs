const assert = require('node:assert/strict');
const { launch, fixture, artifact } = require('../pc-public-media/base.cjs');

// Inspect intermediate frames: settled screenshots cannot catch transient scrollbars.
async function startSampling(page) {
  await page.evaluate(() => {
    window.calendarFrames = [];
    window.sampleCalendar = true;
    const sample = () => {
      if (!window.sampleCalendar) return;
      const viewport = document.querySelector('[data-calendar-viewport]');
      window.calendarFrames.push({
        height: viewport.getBoundingClientRect().height,
        scrollTop: viewport.scrollTop,
        documentX: document.documentElement.scrollWidth - innerWidth,
        documentY: document.documentElement.scrollHeight - innerHeight,
        overflow: [...document.querySelectorAll('[data-calendar-view]')]
          .map(el => el.scrollHeight - el.clientHeight),
      });
      requestAnimationFrame(sample);
    };
    sample();
  });
}

(async () => {
  const browser = await launch();
  try {
    for (const [width, height, reducedMotion] of [
      [320, 568, 'no-preference'],
      [390, 844, 'no-preference'],
      [844, 390, 'no-preference'],
      [390, 844, 'reduce'],
    ]) {
      const { page, context, go, state } = await fixture(browser, { width, height }, reducedMotion);
      await go('/schedule');
      await page.getByRole('button', { name: '달력', exact: true }).waitFor();
      await page.waitForTimeout(600);
      await startSampling(page);
      const toggle = page.getByRole('button', { name: '달력', exact: true });
      await toggle.click();
      await page.waitForTimeout(350);
      for (let i = 0; i < 5; i++) {
        await page.getByRole('button', { name: '다음 달', exact: true }).click();
        await page.waitForTimeout(300);
      }
      await page.locator('button').filter({ hasText: '▼' }).click();
      await page.waitForTimeout(350);
      await page.getByRole('button', { name: '2', exact: true }).click();
      await page.waitForTimeout(350);
      for (let i = 0; i < 6; i++) {
        await toggle.dispatchEvent('click');
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(400);
      assert.equal(await page.locator('[data-calendar-month]').count(), 1);
      await page.getByRole('button', { name: '오늘', exact: true }).click();
      await page.waitForTimeout(400);
      assert.equal(await page.locator('[data-calendar-view]').count(), 1);
      assert.equal(await page.locator('[data-calendar-view]').getAttribute('data-calendar-view'), 'strip');
      const frames = await page.evaluate(() => {
        window.sampleCalendar = false;
        return window.calendarFrames;
      });
      assert.ok(frames.length > 20);
      assert.ok(frames.every(frame => frame.documentX === 0 && frame.documentY === 0));
      if (height >= 568) {
        assert.ok(frames.every(frame => frame.overflow.every(value => value <= 1)), 'Transient inner scroll');
        assert.ok(frames.every(frame => frame.scrollTop === 0), 'Animated clipping viewport scrolled');
      } else {
        assert.ok(frames.some(frame => frame.overflow.some(value => value > 1)), 'Short screens must remain scrollable');
      }
      const selected = await page.locator('[data-calendar-view="strip"] button[aria-pressed="true"]').boundingBox();
      assert.ok(selected.x >= 0 && selected.x + selected.width <= width);
      assert.deepEqual(state.errors, []);
      await page.screenshot({ path: artifact(`calendar-motion-${width}-${height}-${reducedMotion}.png`) });
      await context.close();
      console.log('PASS calendar intermediate frames', { width, height, reducedMotion, frames: frames.length });
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
