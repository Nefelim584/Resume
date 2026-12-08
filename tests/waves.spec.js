import { PNG } from "pngjs";
import { expect, openTimedPage, test } from "./site-fixture.js";

const waves = (page) => page.locator(".background-waves");

function edgeColors(canvas) {
  return canvas.evaluate((el) => {
    const context = el.getContext("2d");
    const pixel = (x) => Array.from(context.getImageData(x, 1, 1, 1).data);
    return { left: pixel(1), right: pixel(el.width - 2) };
  });
}

function crestCoverage(canvas) {
  return canvas.evaluate((el) => {
    const cell = 20;
    const width = 12 * cell;
    const height = 6 * cell;
    const { data } = el.getContext("2d").getImageData(0, 0, width, height);
    let peak = 0;
    for (let top = 0; top < height; top += cell) {
      for (let left = 0; left < width; left += cell) {
        let pixels = 0;
        for (let y = top; y < top + cell; y++) {
          for (let x = left; x < left + cell; x++) {
            if (data[(y * width + x) * 4 + 3] > 160) pixels++;
          }
        }
        peak = Math.max(peak, pixels / (cell * cell));
      }
    }
    return peak;
  });
}

test("a dense, slow wave repaints the background in successive colors", async ({ page }) => {
  await openTimedPage(page);
  const canvas = waves(page);
  await page.clock.runFor(4200);
  await expect(canvas).toBeHidden();
  await page.clock.runFor(330);
  await page.clock.fastForward(710);
  await expect(canvas).toBeVisible();
  let { left, right } = await edgeColors(canvas);
  expect(left[3]).toBeGreaterThan(0);
  expect(left[1]).toBeGreaterThan(left[2]);
  expect(right[3]).toBe(0);
  expect(await crestCoverage(canvas)).toBeGreaterThan(.8);

  // The old, faster wave crossed this viewport before this point.
  await page.clock.fastForward(2350);
  ({ right } = await edgeColors(canvas));
  expect(right[3]).toBe(0);
  await page.clock.fastForward(3000);
  ({ left, right } = await edgeColors(canvas));
  expect(left).toEqual(right);
  expect(right[3]).toBeGreaterThan(0);

  await page.clock.fastForward(18000);
  await page.clock.fastForward(710);
  ({ left, right } = await edgeColors(canvas));
  expect(left[2]).toBeGreaterThan(left[1]);
  expect(right[1]).toBeGreaterThan(right[2]);
});

test("scroll never repaints the fixed tint, and opaque cards cover it", async ({ page }) => {
  await openTimedPage(page);
  const canvas = waves(page);
  const card = page.locator(".project:not(.project--feature)").first();
  await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  const clip = { x: Math.ceil(box.x) + 8, y: Math.ceil(box.y) + 8, width: 12, height: 10 };
  const plain = PNG.sync.read(await page.screenshot({ clip, scale: "css" }));

  await page.clock.runFor(4530);
  await page.clock.fastForward(5900);
  await expect(canvas).toBeVisible();
  const underneath = await canvas.evaluate((el, point) =>
    el.getContext("2d").getImageData(point.x, point.y, 1, 1).data[3], clip);
  expect(underneath).toBeGreaterThan(0);
  const tinted = PNG.sync.read(await page.screenshot({ clip, scale: "css" }));
  expect([tinted.width, tinted.height]).toEqual([plain.width, plain.height]);
  let maxDelta = 0;
  for (let i = 0; i < plain.data.length; i++) {
    maxDelta = Math.max(maxDelta, Math.abs(plain.data[i] - tinted.data[i]));
  }
  expect(maxDelta).toBeLessThanOrEqual(2);

  const snapshot = () => canvas.evaluate((el) => el.toDataURL());
  const before = await snapshot();
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await page.clock.runFor(45);
  expect(await snapshot()).toBe(before);
  await page.locator(".hero").scrollIntoViewIfNeeded();
  await page.clock.runFor(45);
  expect(await snapshot()).toBe(before);
});
