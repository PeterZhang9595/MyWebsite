import { expect, test } from '@playwright/test';

test('代表卡决定首页封面和题签，带图长信回退到分类简介', async ({ page }) => {
  await page.goto('interests/');
  const link = page.locator('.postcard a[href$="/reading/"]');
  await expect(link).toContainText('旧书');
  const postcard = page.locator('.postcard:has(a[href$="/reading/"])');
  await expect(postcard.locator('.postcard-back')).toHaveText('Fixture 中文阅读分类页。');
  await expect(postcard.locator('.postcard-front img')).toHaveAttribute('src', /portrait-23/);
  await link.click();
  const card = page.locator('.flip-card').nth(1);
  await expect(card).toHaveAttribute('data-decoration', 'clip');
  await expect(card.locator('img')).toHaveAttribute('alt', '一本书');
  await expect(card.getByText('第九页')).toBeVisible();
});

for (const width of [1280, 390, 320]) {
  test('短笺、带图正文和纯文字长信自动切换 · ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 710 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('interests/reading/');
    const overlay = page.locator('.interests-overlay');
    const cards = page.locator('.flip-card');
    const region = overlay.getByRole('region');
    for (const index of [0, 2, 1]) {
      const card = cards.nth(index);
      await card.click();
      await overlay.locator('.interests-overlay__front').click();
      await expect(overlay).toHaveAttribute('data-layout', index ? 'letter' : 'note');
      await expect(region).toBeFocused();
      expect(await region.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      if (index === 1) {
        await expect(region.locator('figcaption')).toHaveText('第一页');
        const picture = region.getByRole('button', { name: /新书/ });
        await region.locator('img').evaluateAll(images =>
          Promise.all(images.filter(img => img instanceof HTMLImageElement).map(img => img.decode())),
        );
        await region.evaluate(el => { el.scrollTop = el.scrollHeight; });
        await picture.focus();
        const y = await region.evaluate(el => el.scrollTop);
        expect(y).toBeGreaterThan(0);
        await page.keyboard.press('Enter');
        await expect(page.locator('[data-photo]')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-photo]')).toBeHidden();
        await expect(picture).toBeFocused();
        expect(await region.evaluate(el => el.scrollTop)).toBe(y);
        await overlay.getByRole('button', { name: '看正面' }).click();
        await expect(overlay).toHaveAttribute('data-state', 'zoomed');
        await expect(overlay.locator('.interests-overlay__front')).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(region).toBeFocused();
        expect(await region.evaluate(el => el.scrollTop)).toBe(y);
      }
      if (index === 0) await region.click();
      else {
        await region.click({ position: { x: 5, y: 5 } });
        await expect(overlay).toBeVisible();
        await page.keyboard.press('Escape');
      }
      await expect(overlay).toBeHidden();
      await expect(card).toBeFocused();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
