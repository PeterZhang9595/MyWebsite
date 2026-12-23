import { expect, test } from '@playwright/test';

test('移动端使用单栏且路径不溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const main = page.locator('.home-main');
  const aside = page.locator('.home-aside');
  expect((await aside.boundingBox())!.y).toBeGreaterThan((await main.boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
});

for (const [width, height] of [[390, 844], [932, 430]]) {
  test(`窄屏 ${width}px 的工具栏在正文上方并随页面滚走`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('notes/rich-content/');
    const tools = page.getByRole('navigation', { name: '页面工具' });
    await expect(tools).toBeInViewport();
    const bottom = await tools.evaluate((el) => el.getBoundingClientRect().bottom);
    const start = await page.locator('main').evaluate((el) => el.getBoundingClientRect().top);
    expect(bottom).toBeLessThanOrEqual(start);

    await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(bottom);
    await expect(tools).not.toBeInViewport();

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(tools).toBeInViewport();
  });
}
