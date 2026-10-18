const assert = require('node:assert/strict');
const fs = require('node:fs');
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
        views: [...document.querySelectorAll('[data-calendar-view]')].map(el => {
          const style = getComputedStyle(el);
          const matrix = new DOMMatrixReadOnly(style.transform);
          return { key: el.dataset.calendarView, outgoing: el.hasAttribute('inert'),
            x: matrix.m41, y: matrix.m42, opacity: Number(style.opacity) };
        }),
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
      await page.waitForTimeout(500);
      await page.getByRole('button', { name: '2', exact: true }).click();
      await page.waitForTimeout(500);
      for (let i = 0; i < 6; i++) {
        await toggle.dispatchEvent('click');
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(400);
      assert.equal(await page.locator('[data-calendar-month]').count(), 1);
      await page.getByRole('button', { name: '오늘', exact: true }).click();
      await page.waitForTimeout(500);
      assert.equal(await page.locator('[data-calendar-view]').count(), 1);
      assert.equal(await page.locator('[data-calendar-view]').getAttribute('data-calendar-view'), 'strip');
      const frames = await page.evaluate(() => {
        window.sampleCalendar = false;
        return window.calendarFrames;
      });
      fs.writeFileSync(artifact(`calendar-frames-${width}-${height}-${reducedMotion}.json`), JSON.stringify(frames));
      assert.ok(frames.length > 20);
      const covers = frames.filter(frame => frame.views.length === 2 &&
        frame.views.every(view => view.key !== 'strip'));
      if (reducedMotion !== 'reduce') {
        assert.ok(frames.filter(frame => frame.views.some(view =>
          !view.outgoing && view.key === 'year-month' && view.y > 1))
          .every(frame => frame.views.some(view => view.outgoing && view.key === 'calendar')),
          'The calendar must remain visible until the picker covers it');
        for (const key of ['calendar', 'year-month']) {
          const incoming = covers.flatMap(frame => frame.views.filter(view => !view.outgoing && view.key === key));
          assert.ok(incoming.some(view => view.y > 40), `${key} must rise from below, not fade or slide sideways`);
          assert.ok(incoming.every(view => view.x === 0 && view.y >= 0 && view.opacity === 1));
        }
        assert.ok(covers.every(frame => frame.views.filter(view => view.outgoing)
          .every(view => view.y === 0 && view.opacity === 1)), 'Previous panel must stay still underneath');
      } else {
        assert.ok(frames.every(frame => frame.views.every(view => view.x === 0 && view.y === 0)),
          'Reduced motion must not slide');
      }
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
