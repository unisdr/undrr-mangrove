/**
 * Native Dialog gate against the built Storybook: trusted Escape presses
 * (Chrome's close watcher ignores synthetic ones), backdrop behaviour in both
 * modes, alertdialog focus and reflow at 400% zoom on 1280x720.
 */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const base = process.env.DIALOG_STORYBOOK_URL || 'http://127.0.0.1:6099';
const browser = await chromium.launch();
const deadline = setTimeout(() => {
  console.error('Dialog browser gate exceeded two minutes');
  browser.close().finally(() => process.exit(1));
}, 120_000);

async function open(page, story, { rtl = false } = {}) {
  const url = new URL('/iframe.html', base);
  url.searchParams.set('id', `components-dialog--${story}`);
  url.searchParams.set('viewMode', 'story');
  if (rtl) url.searchParams.set('globals', 'addonRtl:rtl');
  await page.goto(url.href);
  await page
    .locator('[data-mg-dialog] > dialog')
    .waitFor({ state: 'attached' });
  await page.locator('[data-mg-dialog-trigger]').click();
  await page.locator('dialog[open]').waitFor();
}

// Let any queued close settle (two frames) before reading the open state.
const isOpen = page =>
  page
    .locator('dialog')
    .evaluate(
      dialog =>
        new Promise(resolve =>
          requestAnimationFrame(() =>
            requestAnimationFrame(() => resolve(dialog.open))
          )
        )
    );

// Record mg-dialog:close reasons; native close events are asynchronous.
const recordCloses = page =>
  page.evaluate(() => {
    window.mgCloses = [];
    document.addEventListener('mg-dialog:close', event =>
      window.mgCloses.push(event.detail.reason)
    );
  });
const closes = page =>
  page
    .waitForFunction(() => window.mgCloses)
    .then(() => page.evaluate(() => window.mgCloses));

// Computed header and footer positions of the open dialog.
const chrome = page =>
  page.locator('dialog').evaluate(dialog => ({
    sticky: dialog.classList.contains('mg-dialog--sticky-header'),
    header: getComputedStyle(dialog.querySelector('.mg-dialog__header'))
      .position,
    footer: dialog.querySelector('.mg-dialog__footer')
      ? getComputedStyle(dialog.querySelector('.mg-dialog__footer')).position
      : null,
  }));

try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });

  // Repeated trusted Escape presses never bypass a blocking listener.
  await open(page, 'unsaved-changes');
  await recordCloses(page);
  await page.getByRole('textbox', { name: 'Full name' }).fill('Amina D.');
  for (let press = 0; press < 3; press += 1) {
    await page.keyboard.press('Escape');
    assert.equal(await isOpen(page), true, `Escape ${press + 1} closed`);
  }
  await page
    .getByRole('group', { name: 'Discard your unsaved changes?' })
    .waitFor();
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent),
    'Keep editing'
  );
  // No user activation between these presses: the Chrome case in #1590.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  assert.equal(await isOpen(page), true, 'Repeated Escape closed the dialog');
  await page.getByRole('button', { name: 'Discard changes' }).click();
  assert.equal(await isOpen(page), false);
  // Cancelled attempts announce nothing; the discard closes programmatically.
  assert.deepEqual(await closes(page), ['programmatic']);
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent.trim()),
    'Edit contact details'
  );

  // No backdrop dismiss in transactional mode; a clean Escape closes it.
  await open(page, 'edit-form');
  await recordCloses(page);
  // A widget that handles Escape through a delegating ancestor (React listens
  // on the story root, above the dialog) keeps the dialog open.
  await page.evaluate(() => {
    window.mgAsked = 0;
    document
      .querySelector('[data-mg-dialog]')
      .addEventListener('mg-dialog:beforeclose', () => (window.mgAsked += 1));
    document.querySelector('#storybook-root').addEventListener(
      'keydown',
      event => {
        if (event.key === 'Escape') event.preventDefault();
      },
      { once: true }
    );
  });
  await page.keyboard.press('Escape');
  assert.equal(await isOpen(page), true, 'Delegated Escape closed the dialog');
  assert.equal(await page.evaluate(() => window.mgAsked), 0);
  await page.mouse.click(4, 4);
  assert.equal(await isOpen(page), true, 'Backdrop closed transactional');
  await page.keyboard.press('Escape');
  assert.equal(await isOpen(page), false, 'Clean Escape did not close');
  assert.deepEqual(await closes(page), ['escape']);

  // The reading dialog keeps backdrop and Escape dismissal.
  await open(page, 'long-reading');
  await recordCloses(page);
  assert.equal(
    await page.locator('dialog').getAttribute('class'),
    'mg-dialog mg-dialog--sticky-header'
  );
  assert.equal((await chrome(page)).header, 'sticky');
  await page.mouse.click(4, 4);
  assert.equal(await isOpen(page), false, 'Backdrop did not close reading');
  await page.locator('[data-mg-dialog-trigger]').click();
  await page.keyboard.press('Escape');
  assert.equal(await isOpen(page), false, 'Escape did not close reading');
  await page.waitForFunction(() => window.mgCloses.length === 2);
  assert.deepEqual(await closes(page), ['backdrop', 'escape']);

  // Destructive confirmation: alertdialog starting on Cancel.
  await open(page, 'destructive-confirmation');
  assert.equal(
    await page.locator('dialog').getAttribute('role'),
    'alertdialog'
  );
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent.trim()),
    'Cancel'
  );
  await page.keyboard.press('Enter');
  assert.equal(await isOpen(page), false);
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent.trim()),
    'Delete event'
  );

  // Roomy viewport: header and footer are pinned.
  await open(page, 'edit-form');
  const roomy = await page.locator('dialog').evaluate(dialog => ({
    header: getComputedStyle(dialog.querySelector('.mg-dialog__header'))
      .position,
    footer: getComputedStyle(dialog.querySelector('.mg-dialog__footer'))
      .position,
  }));
  assert.deepEqual(roomy, { header: 'sticky', footer: 'sticky' });
  await page.close();

  // 1280x400 is under 30rem tall. The measured rule would still pin the
  // chrome (the sticky class stays), but the media query unpins it, in the
  // reading dialog as well as the transactional one.
  const short = await browser.newPage({
    viewport: { width: 1280, height: 400 },
  });
  for (const story of ['long-reading', 'edit-form']) {
    await open(short, story);
    const result = await chrome(short);
    // The long reading header is small enough for the measured rule.
    if (story === 'long-reading')
      assert.equal(result.sticky, true, `${story}: measured rule unpinned`);
    assert.equal(result.header, 'static', `${story}: header pinned`);
    if (result.footer) assert.equal(result.footer, 'static');
  }
  await short.close();

  // 400% zoom on 1280x720 is a 320x180 CSS px viewport.
  for (const rtl of [false, true]) {
    const zoomed = await browser.newPage({
      viewport: { width: 320, height: 180 },
    });
    await open(zoomed, 'edit-form', { rtl });
    const tight = await zoomed.locator('dialog').evaluate(dialog => {
      const rect = dialog.getBoundingClientRect();
      const body = dialog.querySelector('.mg-dialog__body');
      return {
        header: getComputedStyle(dialog.querySelector('.mg-dialog__header'))
          .position,
        footer: getComputedStyle(dialog.querySelector('.mg-dialog__footer'))
          .position,
        body: body.getBoundingClientRect().height,
        scrolls: dialog.scrollHeight > dialog.clientHeight,
        clearance: Math.min(
          rect.top,
          rect.left,
          innerWidth - rect.right,
          innerHeight - rect.bottom
        ),
        pageOverflow: document.documentElement.scrollWidth > innerWidth + 1,
      };
    });
    assert.equal(tight.header, 'static', 'Header stayed pinned');
    assert.equal(tight.footer, 'static', 'Footer stayed pinned');
    assert.ok(tight.body > 40, `Body collapsed to ${tight.body}px`);
    assert.equal(tight.scrolls, true);
    assert.ok(tight.clearance >= 15.5, `Clearance ${tight.clearance}px`);
    assert.equal(tight.pageOverflow, false);
    // The footer actions are still reachable by scrolling the one surface.
    await zoomed.getByRole('button', { name: 'Save changes' }).focus();
    await zoomed
      .getByRole('button', { name: 'Save changes' })
      .evaluate(button => {
        const rect = button.getBoundingClientRect();
        if (rect.bottom > innerHeight || rect.top < 0)
          throw new Error('Focused Save is outside the viewport');
      });
    await open(zoomed, 'long-reading', { rtl });
    assert.equal((await chrome(zoomed)).header, 'static');
    await zoomed.close();
  }
  console.log('Dialog browser gate passed');
} finally {
  clearTimeout(deadline);
  await browser.close();
}
