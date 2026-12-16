/** Run after yarn scss. No CMS stylesheet is present in this fixture. */
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch();
try {
  for (const theme of [
    'style',
    'style-preventionweb',
    'style-irp',
    'style-mcr',
    'style-delta',
    'style-arise',
    'style-all',
  ]) {
    const brand = theme === 'style-all' ? 'preventionweb' : theme.slice(6);
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.route('https://**', route => route.abort());
    await page.setContent(`<!doctype html>
      <style>blockquote { border-left: 5px solid }</style>
      <body class="${brand ? `mg-theme-${brand}` : ''}">
      <div class="mg-buttons" style="width: 320px">
        <a class="mg-button mg-button-primary" href="#one">One</a>
        <a class="mg-button mg-button-primary" href="#two">Two</a>
      </div>
      <div class="mg-grid mg-grid__col-2 mg-grid--template" style="--mg-grid-template: 1fr 2fr">
        <div>One</div><div>Two</div>
      </div>
      <blockquote class="mg-quote-highlight__quote">Quote</blockquote>
      <div class="mg-highlight-box mg-highlight-box--primary">
        <a href="#action" class="mg-button mg-button-secondary">Action</a>
        <a href="#outline" class="mg-button mg-button-secondary mg-button-outline">Outline</a>
      </div>
      <div class="mg-hero--split">
        <a class="mg-button mg-button-secondary" href="#details">Details</a>
      </div></body>`);
    await page.addStyleTag({ path: `stories/assets/css/${theme}.css` });
    const group = page.locator('.mg-buttons');
    for (const dir of ['ltr', 'rtl']) {
      for (const vertical of [false, true]) {
        for (const align of ['center', 'end']) {
          const offset = await group.evaluate(
            (el, options) => {
              el.dir = options.dir;
              el.className =
                'mg-buttons mg-buttons--' +
                options.align +
                (options.vertical ? ' mg-buttons--vertical' : '');
              const bounds = el.getBoundingClientRect();
              const items = Array.from(el.children, child =>
                child.getBoundingClientRect()
              );
              const left =
                Math.min(...items.map(item => item.left)) - bounds.left;
              const right =
                bounds.right - Math.max(...items.map(item => item.right));
              return options.align === 'center'
                ? Math.abs(left - right)
                : options.dir === 'ltr'
                  ? right
                  : left;
            },
            { dir, vertical, align }
          );
          assert.ok(
            Math.abs(offset) < 1,
            `${theme} ${dir} ${align} vertical=${vertical}`
          );
        }
      }
    }
    const layout = await group.evaluate(el => {
      el.className = 'mg-buttons mg-buttons--between mg-buttons--nowrap';
      const style = getComputedStyle(el);
      return [style.justifyContent, style.flexWrap];
    });
    assert.deepEqual(layout, ['space-between', 'nowrap']);
    const grid = page.locator('.mg-grid');
    const tracks = () =>
      grid.evaluate(el =>
        getComputedStyle(el)
          .gridTemplateColumns.split(' ')
          .map(Number.parseFloat)
      );
    const [first, second] = await tracks();
    assert.ok(Math.abs(2 * first - second) < 1);
    await grid.evaluate(el => el.removeAttribute('style'));
    const [left, right] = await tracks();
    assert.ok(Math.abs(left - right) < 1);
    await grid.evaluate(el =>
      el.style.setProperty('--mg-grid-template', '1fr 2fr')
    );
    await page.setViewportSize({ width: 375, height: 800 });
    assert.equal((await tracks()).length, 1);
    await grid.evaluate(el => el.classList.add('mg-grid--unstacked'));
    assert.equal((await tracks()).length, 2);
    assert.equal(
      await page
        .locator('blockquote')
        .evaluate(el => getComputedStyle(el).borderLeftWidth),
      '0px'
    );
    const ink = await page
      .locator('.mg-highlight-box')
      .evaluate(el => getComputedStyle(el).color);
    for (const action of await page
      .locator('.mg-highlight-box .mg-button-secondary')
      .all()) {
      for (const hover of [false, true]) {
        if (hover) await action.hover();
        assert.deepEqual(
          await action.evaluate(el => {
            const style = getComputedStyle(el);
            return [style.color, style.borderColor];
          }),
          [ink, ink]
        );
      }
    }
    if (theme === 'style-arise' || theme === 'style-all') {
      // A custom property inherited from :root can keep the UNDRR hero ink
      // even when a wrapper supplies the ARISE background.
      await page.evaluate(() => {
        document.body.className = 'mg-theme-arise';
      });
      await page.waitForFunction(
        () =>
          getComputedStyle(document.querySelector('.mg-hero--split a'))
            .color === 'rgb(146, 29, 44)',
        undefined,
        { timeout: 2000 }
      );
    }
    await page.close();
  }
} finally {
  await browser.close();
}
