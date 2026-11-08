const assert = require('node:assert/strict');
const { launch, fixture, origin, artifact } = require('./base.cjs');
const savedToken = page => page.evaluate(() => JSON.parse(localStorage.getItem('auth-storage')).state.token);
const verify = { valid: true, user: { id: 7, username: 'test-admin' } };
const ready = (page, mobile = true) => (mobile
  ? page.getByRole('button', { name: '관리 메뉴 열기' })
  : page.getByRole('link', { name: 'DASHBOARD', exact: true })).waitFor({ timeout: 15000 });
const restore = page => page.evaluate(() => {
  window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
});
const errorScreen = page => page.getByText('로그인 상태를 확인하지 못했습니다.', { exact: true });
async function close(f) { assert.deepEqual(f.errors, []); assert.equal(f.state.writes.length, 0); await f.context.close(); }

(async () => {
  const browser = await launch();
  try {
    // Observe every DOM commit: the form must never flash during verification/redirect.
    for (const mobile of [true, false]) {
      const f = await fixture(browser, mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
      await f.context.addInitScript(() => {
        window.loginFormSeen = false;
        new MutationObserver(() => {
          if (document.querySelector('#admin-username')) window.loginFormSeen = true;
        }).observe(document, { childList: true, subtree: true });
      });
      await f.page.goto(origin + '/admin'); await ready(f.page, mobile);
      assert.equal(await f.page.evaluate(() => window.loginFormSeen), false);
      // A warm verification cache must also redirect without rendering the form.
      await f.page.evaluate(() => { window.loginFormSeen = false; });
      await f.page.evaluate(() => {
        history.pushState({}, '', '/admin');
        dispatchEvent(new PopStateEvent('popstate'));
      });
      await ready(f.page, mobile);
      assert.equal(await f.page.evaluate(() => window.loginFormSeen), false);
      await close(f); console.log('PASS login form never flashes', { mobile });
    }

    // Verification errors keep the retry screen; only 401 reveals the login form.
    for (const status of [503, 401]) {
      const f = await fixture(browser, { width: 390, height: 844 });
      f.state.override = ({ p }) => p === '/auth/verify' ? { status, body: { error: 'Verification failure' } } : null;
      await f.page.goto(origin + '/admin');
      if (status === 503) {
        await errorScreen(f.page).waitFor();
        assert.equal(await f.page.locator('#admin-username').count(), 0);
        f.state.override = null;
        await f.page.getByRole('button', { name: '다시 시도' }).click();
        await ready(f.page);
      } else {
        await f.page.locator('#admin-username').waitFor();
        assert.equal(await savedToken(f.page), null);
      }
      await close(f); console.log('PASS login verification failure', status);
    }

    // Persisted login survives a closed/reopened tab and two temporary server failures.
    for (const mobile of [true, false]) {
      const f = await fixture(browser, mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
      await f.page.goto(origin + '/admin/dashboard'); await ready(f.page, mobile);
      await f.page.close();
      let attempts = 0;
      f.state.override = ({ p }) => p === '/auth/verify' ? (++attempts <= 2
        ? { status: 503, body: { error: 'Temporary connection failure' } }
        : { body: verify }) : null;
      f.page = await f.context.newPage();
      f.page.on('pageerror', e => f.errors.push(e.message));
      await f.page.goto(origin + '/admin/dashboard'); await ready(f.page, mobile);
      assert.equal(await savedToken(f.page), 'test-only');
      assert.ok(attempts >= 3 && attempts <= 4);
      assert.equal(await errorScreen(f.page).count(), 0);
      await close(f);
      console.log('PASS reopen + transient 503', { mobile });
    }

    // Real fetch failures are retried too, not just HTTP errors.
    {
      const f = await fixture(browser, { width: 390, height: 844 });
      let attempts = 0;
      await f.context.route('**/api/auth/verify', async route => {
        if (++attempts <= 2) return route.abort('connectionreset');
        return route.fulfill({ json: verify });
      });
      await f.page.goto(origin + '/admin/dashboard'); await ready(f.page);
      assert.ok(attempts >= 3 && attempts <= 4);
      assert.equal(await savedToken(f.page), 'test-only');
      await close(f); console.log('PASS network failure recovery');
    }

    // BFCache restore revalidates even a fresh cached session; requests are deduplicated.
    {
      const f = await fixture(browser, { width: 390, height: 844 });
      let failing = false, attempts = 0;
      f.state.override = ({ p }) => p === '/auth/verify' ? (++attempts, failing
        ? { status: 503, body: { error: 'Temporary server failure' } }
        : { body: verify }) : null;
      await f.page.goto(origin + '/admin/dashboard'); await ready(f.page);
      const before = attempts; failing = true;
      await restore(f.page); await restore(f.page);
      await errorScreen(f.page).waitFor({ timeout: 8000 });
      assert.equal(attempts - before, 3, 'Bounded retries, no duplicate resume requests');
      assert.equal(await savedToken(f.page), 'test-only');
      await f.page.screenshot({ path: artifact('session-unavailable.png') });
      failing = false;
      await restore(f.page); await ready(f.page);
      assert.equal(await savedToken(f.page), 'test-only');
      // The same restore path must reject an expired/revoked session without retrying.
      let denied = 0;
      f.state.override = ({ p }) => p === '/auth/verify'
        ? (++denied, { status: 401, body: { error: 'Session expired' } }) : null;
      await restore(f.page);
      await f.page.getByLabel('아이디', { exact: true }).waitFor();
      assert.equal(await savedToken(f.page), null);
      assert.equal(denied, 1);
      assert.equal(new URL(f.page.url()).pathname, '/admin');
      await close(f); console.log('PASS BFCache recovery + expired session');
    }

    // A failed session check stays paused while offline, then recovers on reconnect.
    {
      const f = await fixture(browser, { width: 390, height: 844 });
      f.state.fail = '/auth/verify';
      await f.page.goto(origin + '/admin/dashboard');
      await errorScreen(f.page).waitFor({ timeout: 8000 });
      await f.context.setOffline(true);
      await f.page.getByRole('button', { name: '다시 시도', exact: true }).click();
      await f.page.getByText('네트워크 연결을 기다리는 중...', { exact: true }).waitFor();
      assert.equal(await savedToken(f.page), 'test-only');
      f.state.fail = null; await f.context.setOffline(false); await ready(f.page);
      await close(f); console.log('PASS offline wait + automatic reconnect');
    }

    // A hung verification is bounded instead of blocking recovery forever.
    {
      const f = await fixture(browser, { width: 390, height: 844 });
      await f.page.goto(origin + '/admin/dashboard'); await ready(f.page);
      let attempts = 0;
      await f.context.route('**/api/auth/verify', async route => {
        if (++attempts === 1) await new Promise(resolve => setTimeout(resolve, 11000));
        await route.fulfill({ json: verify }).catch(() => {});
      });
      await restore(f.page);
      await f.page.waitForResponse(response => response.url().endsWith('/auth/verify') && response.ok(), { timeout: 15000 });
      await ready(f.page);
      assert.equal(attempts, 2);
      assert.equal(await savedToken(f.page), 'test-only');
      await close(f); console.log('PASS hung request timeout + recovery');
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
