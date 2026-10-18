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
        phase: window.calendarPhase,
        time: performance.now(),
        views: [...document.querySelectorAll('[data-calendar-shell]')].map(el => ({
          key: el.dataset.calendarShell, outgoing: el.hasAttribute('inert'),
          instance: el.dataset.calendarInstance,
          top: el.getBoundingClientRect().top,
          height: el.getBoundingClientRect().height,
          opacity: Number(getComputedStyle(el).opacity),
        })),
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
      await page.evaluate(() => { window.calendarPhase = 'open'; });
      await toggle.click();
      await page.waitForTimeout(400);
      for (let i = 0; i < 5; i++) {
        await page.getByRole('button', { name: '다음 달', exact: true }).click();
        await page.waitForTimeout(300);
      }
      await page.evaluate(() => { window.calendarPhase = 'picker'; });
      await page.locator('button').filter({ hasText: '▼' }).click();
      await page.waitForTimeout(500);
      await page.evaluate(() => { window.calendarPhase = 'return'; });
      await page.getByRole('button', { name: '2', exact: true }).click();
      await page.waitForTimeout(500);
      // Repeatedly reverse an in-flight transition, including reusing exiting keys.
      for (const interval of [30, 80, 150]) {
        await page.evaluate(() => { window.calendarPhase = 'rapid-picker'; });
        for (let i = 0; i < 8; i++) {
          await page.locator('button').filter({ hasText: '▼' }).dispatchEvent('click');
          assert.ok(await page.evaluate(() => {
            const panels = [...document.querySelectorAll('[data-calendar-shell]')];
            return panels.at(-1) && !panels.at(-1).hasAttribute('inert');
          }), 'A rapid picker change must enter after outgoing panels, not revive an earlier panel above them');
          await page.waitForTimeout(interval);
        }
        await page.waitForTimeout(400);
        assert.equal(await page.locator('[data-calendar-shell]').count(), 1);
        assert.equal(await page.locator('[data-calendar-shell]').getAttribute('data-calendar-shell'), 'calendar');
        await page.evaluate(() => { window.calendarPhase = 'rapid-toggle'; });
        for (let i = 0; i < 8; i++) {
          await toggle.dispatchEvent('click');
          await page.waitForTimeout(interval);
        }
        await page.waitForTimeout(400);
      }
      assert.equal(await page.locator('[data-calendar-month]').count(), 1);
      await page.evaluate(() => { window.calendarPhase = 'close'; });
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
      if (reducedMotion !== 'reduce') {
        const opening = frames.filter(frame => frame.phase === 'open')
          .flatMap(frame => frame.views.filter(view => view.key === 'calendar'));
        const maxHeight = Math.max(...opening.map(view => view.height));
        assert.ok(maxHeight > 200);
        assert.ok(opening.some(view => view.height < maxHeight * 0.2), 'Calendar must unfold from zero height');
        assert.ok(opening.filter(view => view.height > 10 && view.height < maxHeight - 10).length >= 3,
          'Opening must animate, not snap directly to full height');
        for (const [phase, key] of [['picker', 'year-month'], ['return', 'calendar']]) {
          const entering = frames.filter(frame => frame.phase === phase)
            .flatMap(frame => frame.views.filter(view => !view.outgoing && view.key === key));
          assert.ok(entering.length > 3);
          assert.ok(Math.max(...entering.map(view => view.top)) - entering.at(-1).top > 100,
            `${key} must rise as the previous panel collapses`);
        }
        for (let i = 1; i < frames.length; i++) {
          const before = frames[i - 1], after = frames[i];
          if (before.phase !== 'rapid-picker' || after.phase !== 'rapid-picker') continue;
          const active = after.views.find(view => !view.outgoing);
          const previous = before.views.find(view => view.instance === active?.instance);
          if (active && previous) {
            assert.ok(active.top <= previous.top + 1, 'The incoming panel must continue upward, never reverse downward');
          }
        }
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
