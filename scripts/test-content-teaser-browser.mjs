/** Real-browser checks for the experimental content contract and shared card CSS. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { storybookGateUrl } from './lib/storybook-gate-url.mjs';

const base = await storybookGateUrl(
  'TEASER_STORYBOOK_URL',
  'http://127.0.0.1:6010'
);
const output =
  process.env.TEASER_ARTIFACT_DIR || '/tmp/mangrove-content-teaser';
const themes = [
  'Global UNDRR Theme',
  'PreventionWeb Theme',
  'IRP Theme',
  'MCR2030 Theme',
  'DELTA Resilience Theme',
];
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  for (const [index, theme] of themes.entries()) {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: { width: mobile ? 320 : 1280, height: 1000 },
        reducedMotion: 'reduce',
        forcedColors: mobile ? 'active' : 'none',
      });
      await page.goto(
        `${base}/iframe.html?id=patterns-content-teaser--mixed-content&viewMode=story&globals=theme:${encodeURIComponent(theme)}`
      );
      await page.locator('.mg-content-teaser').first().waitFor();
      await page.locator('body').evaluate(el => {
        el.tabIndex = -1;
        el.focus();
      });
      await page.evaluate(() => document.fonts.ready);
      if (mobile)
        await page.locator('body').evaluate(el => {
          el.dir = 'rtl';
        });
      const cards = page.locator('.mg-content-teaser');
      assert.equal(await cards.count(), 16);
      await page.locator('.mg-card__image').evaluateAll(images =>
        Promise.all(
          images.map(img => {
            img.loading = 'eager';
            return img.decode();
          })
        )
      );
      const groupedDeadline = await page
        .locator('[data-content-type="opportunity"] time')
        .evaluate(time => {
          const group = time.parentElement;
          if (
            group.tagName !== 'SPAN' ||
            !group.textContent.includes('Closing date:')
          )
            return false;
          const label = document.createRange();
          label.selectNodeContents(group.firstChild);
          return (
            Math.abs(
              label.getBoundingClientRect().top -
                time.getBoundingClientRect().top
            ) < 2
          );
        });
      assert(
        groupedDeadline,
        `${theme}: deadline label and date must share one metadata item and line`
      );
      const typography = await page.evaluate(() => {
        const probe = document.createElement('span');
        probe.style.cssText =
          'position:absolute;visibility:hidden;font-family:var(--mg-font-family-ui);font-size:var(--mg-content-meta-font-size)';
        document.body.append(probe);
        const expected = getComputedStyle(probe);
        const fontSize = expected.fontSize;
        const fontFamily = expected.fontFamily;
        probe.remove();
        const metadata = [
          ...document.querySelectorAll(
            '.mg-content-meta__before-title time, .mg-content-meta__metadata, .mg-content-meta__attribution li, .mg-content-teaser .mg-card__label'
          ),
        ];
        const summary = document.querySelector(
          '.mg-content-teaser .mg-card__summary'
        );
        return {
          count: metadata.length,
          consistent: metadata.every(el => {
            const style = getComputedStyle(el);
            return (
              style.fontSize === fontSize && style.fontFamily === fontFamily
            );
          }),
          smallerThanSummary:
            parseFloat(fontSize) <
            parseFloat(getComputedStyle(summary).fontSize),
        };
      });
      assert(typography.count > 15, `${theme}: metadata missing`);
      assert(
        typography.consistent,
        `${theme}: metadata typography falls back to body styling`
      );
      assert(
        typography.smallerThanSummary,
        `${theme}: metadata should be secondary to summary`
      );
      if (!mobile) {
        const original = await cards.first().evaluate(card => {
          const summarySize = getComputedStyle(
            card.querySelector('.mg-card__summary')
          ).fontSize;
          const metadataSize = getComputedStyle(
            card.querySelector('.mg-card__label')
          ).fontSize;
          card.style.setProperty('--mg-content-meta-font-size', '19px');
          return { summarySize, metadataSize };
        });
        // Poll computed values rather than assuming a fixed number of frames
        // settles reduced-motion transitions while build/browser jobs compete.
        await page.waitForFunction(
          expected => {
            const card = document.querySelector('.mg-content-teaser');
            return (
              [
                ...card.querySelectorAll(
                  'time, .mg-content-meta__attribution li, .mg-card__label'
                ),
              ].every(el => getComputedStyle(el).fontSize === '19px') &&
              getComputedStyle(card.querySelector('.mg-card__summary'))
                .fontSize === expected.summarySize
            );
          },
          original,
          { timeout: 5000 }
        );
        await cards
          .first()
          .evaluate(card =>
            card.style.removeProperty('--mg-content-meta-font-size')
          );
        await page.waitForFunction(
          expected =>
            getComputedStyle(
              document.querySelector('.mg-content-teaser .mg-card__label')
            ).fontSize === expected.metadataSize,
          original,
          { timeout: 5000 }
        );
      }
      const geometry = await page.evaluate(() => {
        const cover = document.querySelector(
          '[data-content-type="publication"] img'
        );
        const image = cover.getBoundingClientRect();
        return {
          overflow: document.documentElement.scrollWidth > innerWidth,
          naturalRatio: cover.naturalWidth / cover.naturalHeight,
          renderedRatio: image.width / image.height,
          textOutsideCards: [
            ...document.querySelectorAll('.mg-content-teaser'),
          ].some(card => card.scrollWidth > card.clientWidth + 1),
          horizontal: [
            ...document.querySelectorAll(
              '.mg-content-teaser:has(.mg-card__visual)'
            ),
          ].every(card => {
            const visual = card
              .querySelector('.mg-card__visual')
              .getBoundingClientRect();
            const text = card
              .querySelector('.mg-card__content')
              .getBoundingClientRect();
            const media = card.dataset.contentMedia;
            const content = card.querySelector('.mg-card__content');
            const expectedTop =
              text.top +
              (media === 'photo'
                ? 0
                : parseFloat(getComputedStyle(content).paddingTop));
            return (
              Math.abs(visual.top - expectedTop) < 2 &&
              visual.right <= text.left
            );
          }),
          loaded: [...document.images].every(
            img => img.complete && img.naturalWidth > 0
          ),
        };
      });
      assert.equal(geometry.overflow, false, `${theme}: viewport overflow`);
      assert.equal(geometry.textOutsideCards, false, `${theme}: text overflow`);
      assert.equal(geometry.loaded, true);
      const surface = await cards.first().evaluate(card => {
        const content = card.querySelector('.mg-card__content');
        const visual = card.querySelector('.mg-card__visual');
        const outer = card.getBoundingClientRect();
        const image = visual.getBoundingClientRect();
        return {
          padding: parseFloat(getComputedStyle(content).paddingInlineStart),
          shadow: getComputedStyle(card).boxShadow,
          outline: getComputedStyle(card).outlineStyle,
          edge:
            Math.abs(outer.top - image.top) < 1 &&
            Math.min(
              Math.abs(outer.left - image.left),
              Math.abs(outer.right - image.right)
            ) < 1,
          clipped: getComputedStyle(visual).overflow === 'hidden',
        };
      });
      assert(surface.padding > 0, `${theme}: teaser text needs an inset`);
      assert(surface.edge, `${theme}: photo should meet the card edge`);
      assert(
        surface.clipped,
        `${theme}: only the photo should clip at the radius`
      );
      if (mobile) assert.notEqual(surface.outline, 'none');
      else assert.notEqual(surface.shadow, 'none');
      if (!mobile) {
        // The teaser reads its surface from its own token, so the card's
        // publication token must not move it and the teaser token must.
        // Poll for each expected colour, as above, rather than reading after
        // a fixed number of frames: a slow runner can still be applying
        // styles two frames later.
        const before = await cards.first().evaluate(card => {
          const colour = getComputedStyle(card).backgroundColor;
          card.style.setProperty(
            '--mg-card-publication-background',
            'rgb(255, 0, 255)'
          );
          card.style.setProperty(
            '--mg-content-teaser-background',
            'rgb(1, 2, 3)'
          );
          return colour;
        });
        const surfaceIs = expected =>
          page
            .waitForFunction(
              colour =>
                getComputedStyle(document.querySelector('.mg-content-teaser'))
                  .backgroundColor === colour,
              expected,
              { timeout: 5000 }
            )
            .then(
              () => true,
              () => false
            );
        const overridden = await surfaceIs('rgb(1, 2, 3)');
        await cards
          .first()
          .evaluate(card =>
            card.style.removeProperty('--mg-content-teaser-background')
          );
        // The publication token is still set here, so the surface only
        // returns to its original colour if that token does not reach it.
        const unchanged = await surfaceIs(before);
        await cards
          .first()
          .evaluate(card =>
            card.style.removeProperty('--mg-card-publication-background')
          );
        const isolated = unchanged && overridden;
        assert(
          isolated,
          `${theme}: teaser surfaces must have independent token overrides`
        );
      }

      if (!mobile)
        assert.equal(
          geometry.horizontal,
          true,
          `${theme}: expected side-by-side media and text`
        );
      assert(
        Math.abs(geometry.naturalRatio - geometry.renderedRatio) < 0.01,
        `${theme}: cover cropped`
      );
      await page.keyboard.press('Tab');
      assert.equal(
        await page.locator(':focus').evaluate(el => el.tagName),
        'A'
      );
      assert.equal(
        await page
          .locator(':focus')
          .evaluate(el => el.matches(':focus-visible')),
        true
      );
      const metadataLink = page.locator(
        '[data-content-type="publication"] .mg-content-meta__metadata-link'
      );
      await metadataLink.focus();
      assert.equal(
        await metadataLink.evaluate(el => el === document.activeElement),
        true
      );
      assert.equal(
        await metadataLink.evaluate(el => getComputedStyle(el).zIndex),
        '2'
      );
      const topics = page.locator(
        '[data-content-type="event"][data-content-profile="programme-session"] .mg-content-meta__metadata-link'
      );
      assert.equal(await topics.count(), 2);
      const firstTopic = await topics.nth(0).boundingBox();
      const secondTopic = await topics.nth(1).boundingBox();
      if (Math.abs(firstTopic.y - secondTopic.y) < 2) {
        assert(
          Math.max(
            secondTopic.x - (firstTopic.x + firstTopic.width),
            firstTopic.x - (secondTopic.x + secondTopic.width)
          ) > 0,
          `${theme}: topic links touch or overlap`
        );
      }
      assert.equal(
        await topics.first().locator('..').textContent(),
        'Risk governance Local action'
      );
      await page.screenshot({
        path: `${output}/${index}-${mobile ? 'mobile-rtl-forced' : 'desktop'}.png`,
        fullPage: true,
      });
      await page.route('**/publications/guidance', route =>
        route.fulfill({
          contentType: 'text/html',
          body: '<p>Taxonomy destination fixture</p>',
        })
      );
      await Promise.all([
        page.waitForURL('**/publications/guidance'),
        metadataLink.click(),
      ]);
      assert(
        new URL(page.url()).pathname === '/publications/guidance',
        `${theme}: taxonomy link activated the wrong destination`
      );
      await page.close();
    }
  }
  console.log(
    'Content teaser browser checks passed: five themes, desktop and 320px RTL/forced colours, reduced motion, native focus and complete covers.'
  );
} finally {
  await browser.close();
}
