import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import { expect, openTimedPage, test } from "./site-fixture.js";

const standing = /spincat-voxel-still\.webp$/;
const spinning = /spincat-voxel-spin\.webp$/;
const catButton = (page) => page.getByRole("button", { name: /pet the cat/i });

async function expectSpin(image) {
  await expect(image).toHaveAttribute("src", spinning);
  await expect.poll(() => image.evaluate((img) =>
    img.currentSrc.endsWith("spincat-voxel-spin.webp") && img.complete && img.naturalWidth > 0,
  )).toBe(true);
  await image.evaluate((img) => img.decode());
}

async function expectChangingPose(page, cat) {
  const clip = await cat.boundingBox();
  const frame = async () => PNG.sync.read(await page.screenshot({
    clip, animations: "disabled", scale: "css",
  })).data;
  const first = await frame();
  await expect.poll(async () => {
    const next = await frame();
    const threshold = first.length / 4 * .02;
    let changed = 0;
    for (let i = 0; i < first.length; i += 4) {
      const difference = Math.abs(first[i] - next[i]) + Math.abs(first[i + 1] - next[i + 1]) +
        Math.abs(first[i + 2] - next[i + 2]);
      if (difference > 45 && ++changed > threshold) return true;
    }
    return false;
  }, { intervals: [80, 120, 160], timeout: 1800 }).toBe(true);
}

test("hover glows and a press stretches the cat before it settles", async ({ page }) => {
  await page.goto("/");
  const cat = catButton(page);
  const image = cat.locator("img");
  await expect(image).toHaveAttribute("src", standing);
  await expect(image).toHaveCSS("filter", "none");
  await cat.hover();
  await expect(image).toHaveCSS("filter", /drop-shadow/);

  const scaleY = () => image.evaluate((img) => {
    const { transform } = getComputedStyle(img);
    return transform === "none" ? 1 : new DOMMatrix(transform).d;
  });
  await cat.click();
  await expect.poll(scaleY, { intervals: [20, 40, 80], timeout: 1000 }).toBeGreaterThan(1.1);
  await expect(image).toHaveCSS("transform", "none", { timeout: 2000 });
  await expect(image).toHaveAttribute("src", standing);
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(image).toHaveCSS("filter", "none");
});

test("only the tenth consecutive press spins, then the cat can spin again", async ({ page }) => {
  await openTimedPage(page);
  const cat = catButton(page);
  const image = cat.locator("img");
  for (let i = 0; i < 6; i++) await cat.click();
  await page.getByRole("heading", { level: 1 }).click();
  for (let i = 0; i < 9; i++) await cat.press("Enter");
  await expect(image).toHaveAttribute("src", standing);
  await page.clock.fastForward(2500);
  await cat.press("Space");
  await expectSpin(image);
  await expectChangingPose(page, cat);
  await page.clock.fastForward(1200);
  await expect(image).toHaveAttribute("src", spinning);
  await page.clock.fastForward(3000);
  await expect(image).toHaveAttribute("src", standing);

  for (let i = 0; i < 10; i++) await cat.click();
  await expectSpin(image);
  await expectChangingPose(page, cat);
  await page.clock.fastForward(4000);
  await expect(image).toHaveAttribute("src", standing);
});

test("reduced motion stops both active animations without removing the glow", async ({ page }) => {
  await openTimedPage(page);
  const cat = catButton(page);
  const image = cat.locator("img");
  const waves = page.locator(".background-waves");
  await page.clock.runFor(4500);
  await expect(waves).toBeVisible();
  for (let i = 0; i < 10; i++) await cat.click();
  await expectSpin(image);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(cat).toBeDisabled();
  await expect(image).toHaveAttribute("src", standing);
  await expect(waves).toBeHidden();
  await page.clock.fastForward(23000);
  await expect(waves).toBeHidden();
  await cat.hover();
  await expect(image).toHaveCSS("filter", /drop-shadow/);
});

test("WebKit can play the spin when index.html is opened directly", async ({ page, browserName }) => {
  test.skip(browserName !== "webkit", "regression for WebKit file loading");
  await openTimedPage(page, pathToFileURL(resolve("index.html")).href);
  const cat = catButton(page);
  for (let i = 0; i < 10; i++) await cat.click();
  await expectSpin(cat.locator("img"));
});

test.describe("touch layout", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test("the tenth tap starts playback without horizontal overflow", async ({ page }) => {
    await openTimedPage(page);
    const cat = catButton(page);
    for (let i = 0; i < 9; i++) await cat.tap();
    await expect(cat.locator("img")).toHaveAttribute("src", standing);
    await cat.tap();
    await expectSpin(cat.locator("img"));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});

test.describe("without scripting", () => {
  test.use({ javaScriptEnabled: false });

  test("the cat stays visible and the background stays still", async ({ page }) => {
    await page.goto("/");
    const cat = catButton(page);
    await expect(cat).toBeDisabled();
    await expect(cat.locator("img")).toBeVisible();
    await expect(cat.locator("img")).toHaveAttribute("src", standing);
    await expect(page.locator(".background-waves")).toBeHidden();
  });
});
