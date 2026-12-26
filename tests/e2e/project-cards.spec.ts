import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 1440, height: 900 } });

test('与非门支持键盘、点击和全部输入组合', async ({ page }) => {
  await page.goto('projects/');
  const a = page.getByRole('button', { name: '输入 A' });
  const b = page.getByRole('button', { name: '输入 B' });
  const value = page.locator('.nand output');
  await expect(value).toHaveText('1');
  await expect(a).toHaveAttribute('aria-pressed', 'true');
  await expect(b).toHaveAttribute('aria-pressed', 'false');
  await b.press('Space');
  await expect(value).toHaveText('0');
  await a.click();
  await expect(value).toHaveText('1');
  await b.click();
  await expect(value).toHaveText('1');
  await expect(a).toHaveText('0');
  await expect(b).toHaveText('0');
});

test('展台下方项目按双栏显示，手机上单栏且没有横向溢出', async ({page}) => {
  await page.goto('projects/');
  const groups = page.locator('.project-group');
  for (const width of [1440, 390]) {
    await page.setViewportSize({width, height: 850});
    const [first, second] = await groups.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()));
    if (width === 1440) {
      expect(first.top).toBeCloseTo(second.top);
      expect(second.left).toBeGreaterThan(first.right);
    } else {
      expect(second.top).toBeGreaterThanOrEqual(first.bottom);
      expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

test('副标题截断为两行且不撑破卡片', async ({ page }) => {
  await page.goto('projects/');
  const card = page.locator('.project-card', { hasText: 'Fixture 富内容项目' });
  const subtitle = card.locator('.project-card__subtitle');
  await expect(subtitle).toBeVisible();

  const clamp = await subtitle.evaluate((el) => getComputedStyle(el).webkitLineClamp);
  expect(clamp).toBe('2');
  // fixture 的副标题远长于两行 —— scrollHeight > clientHeight 证明截断真的发生了
  const truncated = await subtitle.evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(truncated).toBe(true);

  // 信息条完整落在卡片盒内（不因副标题溢出卡片边界）
  const contained = await card.evaluate((el) => {
    const cardRect = el.getBoundingClientRect();
    const meta = el.querySelector('.project-card__meta')?.getBoundingClientRect();
    if (!meta) return false;
    return meta.bottom <= cardRect.bottom + 0.5 && meta.left >= cardRect.left - 0.5 && meta.right <= cardRect.right + 0.5;
  });
  expect(contained).toBe(true);
});

test('紧凑项目封面不遮住标题和副标题', async ({page}) => {
  await page.goto('projects/');
  const card = page.locator('.project-card', { hasText: 'Fixture 富内容项目' });
  const cover = card.locator('img');
  await cover.scrollIntoViewIfNeeded();
  await expect.poll(() => cover.evaluate(img => img instanceof HTMLImageElement && img.naturalWidth || 0)).toBeGreaterThan(0);
  const image = await cover.boundingBox();
  const title = await card.locator('.project-card__title').boundingBox();
  expect(image!.x + image!.width).toBeLessThanOrEqual(title!.x);
});

test('信息条容器承载标题与副标题（结构断言）', async ({ page }) => {
  await page.goto('projects/');
  const card = page.locator('.project-card', { hasText: 'Fixture 富内容项目' });
  const meta = card.locator('.project-card__meta');
  await expect(meta).toBeVisible();
  await expect(meta.locator('.project-card__title')).toHaveText('Fixture 富内容项目');
  await expect(meta.locator('.project-card__subtitle')).toContainText('副标题');
});
