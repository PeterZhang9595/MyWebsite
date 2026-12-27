import { expect, test } from '@playwright/test';

test('鼠标移入局部褪色，停留扩散，离开后恢复原图', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./');
  const art = page.locator('film-reveal.film-ready');
  const canvas = art.locator('canvas');
  await expect(canvas).toBeVisible();
  // 取脸颊与手部的暖色差均值，避开红色信号灯和口袋巾。
  const sample = () => canvas.evaluate((node: HTMLCanvasElement) => {
    const ctx = node.getContext('2d')!;
    const warmth = (x: number, y: number) => {
      const { data } = ctx.getImageData(x * node.width, y * node.height, 6, 6);
      let sum = 0;
      for (let i = 0; i < data.length; i += 4) sum += data[i] - data[i + 2];
      return sum / 36;
    };
    return [warmth(0.56, 0.37) > 28, warmth(0.43, 0.89) > 28];
  });
  expect(await sample()).toEqual([true, true]);
  const bounds = (await art.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width * 0.56, bounds.y + bounds.height * 0.37);
  await expect.poll(sample).toEqual([false, true]);
  await expect.poll(sample, { timeout: 6500 }).toEqual([false, false]);
  await page.mouse.move(0, 0);
  await expect.poll(sample).toEqual([true, true]);
});

for (const [path, name] of [['./', /切换.*色/], ['./en/', /toggle.*color/i]] as const) {
  test(`${path} 首页插画支持键盘切换及复原`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path);
    const art = page.locator('.home-aside film-reveal');
    await expect(art).toHaveCount(1);
    await expect(art).toHaveAccessibleName(name);
    const canvas = art.locator('canvas');
    await expect(canvas).toBeVisible();
    await art.focus();
    const gold = await canvas.screenshot();
    await page.keyboard.press('Enter');
    await expect.poll(async () => (await canvas.screenshot()).equals(gold)).toBe(false);
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await canvas.screenshot()).equals(gold)).toBe(true);
  });
}

test('没有脚本时右栏保留静态插画', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  try {
    await page.goto('./');
    const poster = page.locator('.home-aside film-reveal img');
    await expect(poster).toBeVisible();
    await expect.poll(() => poster.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  } finally {
    await page.close();
  }
});
