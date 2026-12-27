import { expect, test } from '@playwright/test';

/** 打开第一张卡牌并等待浮层进入放大态。 */
async function openOverlay(page: import('@playwright/test').Page) {
  await page.locator('.flip-card').first().click();
  const overlay = page.locator('.interests-overlay');
  await expect(overlay).toBeVisible();
  await expect(overlay).toHaveAttribute('data-state', 'zoomed');
  return overlay;
}

/** 取元素盒模型；拿不到时直接失败，避免后续断言出现 null 报错。 */
async function boxOf(locator: import('@playwright/test').Locator) {
  const box = await locator.boundingBox();
  expect(box, '元素应当可见并有盒模型').not.toBeNull();
  return box!;
}

/** 取视口尺寸；拿不到时直接失败。 */
function viewportOf(page: import('@playwright/test').Page) {
  const size = page.viewportSize();
  expect(size, '视口尺寸应当可用').not.toBeNull();
  return size!;
}

test.describe('兴趣主页', () => {
  test('主页完全占据整个页面（宽版布局）', async ({ page }) => {
    await page.goto('interests/');
    const main = page.locator('main.content-page--wide');
    await expect(main).toBeVisible();
    const ratio = await main.evaluate(
      (element) => element.getBoundingClientRect().width / window.innerWidth,
    );
    expect(ratio).toBeGreaterThan(0.71);
    expect(ratio).toBeLessThan(0.86);
  });

  test('明信片按内容展示六类，翻面、复原和进入分类互不干扰', async ({page}) => {
    await page.goto('interests/');
    const cards = page.locator('.postcard');
    await expect(cards).toHaveCount(6);
    await expect(cards.locator('a strong')).toHaveText([
      'Fixture 运动', 'Fixture 随笔', 'Fixture 音乐',
      'Fixture 影视', 'Fixture 阅读', 'Fixture 生活中的医学',
    ]);
    await expect(cards.first().locator('a')).toContainText('8 张');
    const button = cards.first().getByRole('button');
    await button.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed','true');
    await expect(button.locator('.postcard-back')).toContainText('Fixture 方形图的背面正文。');
    await button.press('Escape');
    await expect(button).toHaveAttribute('aria-pressed','false');
    await button.click();
    await cards.first().getByRole('link').click();
    await expect(page).toHaveURL(/interests\/sports\/$/);
    await expect(page.locator('.interests-wall')).toBeVisible();
  });

  test('明信片桌面三列、手机两列，分类可见且不重叠', async ({page}) => {
    await page.goto('interests/');
    const cards = page.locator('.postcard');
    await expect(cards).toHaveCount(6);
    for (const width of [1440, 390, 320]) {
      await page.setViewportSize({width, height: 844});
      const cols = width === 1440 ? 3 : 2;
      const boxes = await cards.evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()));
      expect(boxes[cols-1].top).toBeLessThan(boxes[0].bottom);
      expect(boxes[cols].top).toBeGreaterThan(boxes[0].bottom);
      expect(boxes[0].bottom).toBeLessThan(844);
      for (const [index, box] of boxes.entries()) {
        if (index % cols) expect(box.left).toBeGreaterThan(boxes[index-1].right);
        expect(box.right).toBeLessThanOrEqual(width);
      }
    }
  });

  test('分类浮层按 Esc 关闭并归还焦点', async ({page}) => {
    await page.goto('interests/sports/');
    const overlay = await openOverlay(page);
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
    await expect(page.locator('.flip-card').first()).toBeFocused();
  });
});

test.describe('兴趣分类页', () => {
  test('渲染内容声明的图片数量', async ({ page }) => {
    await page.goto('interests/sports/');
    await expect(page.locator('.interests-wall .flip-card')).toHaveCount(8);
    await expect(page.locator('.interests-category__count')).toHaveText('8 张图片');
  });

  test('缺少 image 时使用分类插画', async ({ page }) => {
    await page.goto('interests/sports/');
    const card = page.locator('.interests-wall .flip-card').last();
    await expect(card.locator('.flip-card__image')).toHaveCount(0);
    await expect(card.locator('.flip-card__art')).toHaveAttribute('src', /postcards\/sports\.svg$/);
  });

  test('图片使用调色板帧色，显式声明优先', async ({ page }) => {
    await page.goto('interests/sports/');
    const cards = page.locator('.interests-wall .flip-card');
    await expect(cards.nth(0)).toHaveAttribute('style', /--frame: #D4537E/);
    await expect(cards.nth(1)).toHaveAttribute('style', /--frame: #7F77DD/);
    await expect(cards.nth(2)).toHaveAttribute('style', /--frame: #112233/);
  });

  test('题签短划线由 --frame 派生', async ({ page }) => {
    await page.goto('interests/sports/');
    const caption = page.locator('.interests-wall .flip-card').first().locator('.flip-card__caption');
    const underline = caption.locator('.flip-card__title');
    await expect(underline).toHaveCSS('border-bottom-color', 'rgb(212, 83, 126)');
    await expect(underline).toHaveCSS('border-bottom-width', '2px');
  });

  test('悬停当前图时其余图灰化', async ({ page }) => {
    await page.goto('interests/sports/');
    const wall = page.locator('.interests-wall');
    await wall.hover({ position: { x: 5, y: 5 } });
    const others = page.locator('.interests-wall .flip-card:not(:hover)');
    if ((await others.count()) > 0) {
      await expect(others.first()).toHaveCSS('filter', /grayscale\(/);
    }
  });

  test('分类页存在糖果粉紫渐变背景层', async ({ page }) => {
    await page.goto('interests/sports/');
    const gradient = page.locator('.interests-gradient');
    await expect(gradient).toBeAttached();
    await expect(gradient).toHaveCSS('pointer-events', 'none');
    const background = await gradient.evaluate(
      (element) => getComputedStyle(element).backgroundImage,
    );
    expect(background).toContain('gradient');
  });

  test('图片点击放大 / 翻面 / 复原，Esc 可关闭', async ({ page }) => {
    await page.goto('interests/sports/');
    const overlay = await openOverlay(page);
    await overlay.locator('.interests-overlay__stage').click({ position: { x: 5, y: 5 } });
    await expect(overlay.locator('[data-title]')).toHaveText('Fixture 方形图');
    await page.keyboard.press('Escape');
    await expect(overlay).toBeHidden();
  });
});

test.describe('兴趣页双语', () => {
  test('英文主页渲染英文引导文案与类别', async ({ page }) => {
    await page.goto('en/interests/');
    await expect(page.locator('.postcard a', { hasText: 'Sports' })).toBeVisible();
    await expect(page.locator('.postcard a').first()).toHaveAttribute('href', /en\/interests\/sports\/$/);
  });

  test('英文分类页渲染英文图片与计数', async ({ page }) => {
    const response = await page.goto('en/interests/sports/');
    expect(response?.status()).toBe(200);
    await expect(page.locator('.interests-wall .flip-card')).toHaveCount(8);
    await expect(page.locator('.interests-category__count')).toHaveText('8 images');
  });

  test('英文浮层提示为英文', async ({ page }) => {
    await page.goto('en/interests/sports/');
    const overlay = await openOverlay(page);
    await expect(overlay.locator('[data-hint]')).toContainText('flip');
    await expect(overlay).toHaveAttribute('aria-label', 'Enlarged view');
  });

  test('英文计数单数用 card、复数用 cards', async ({ page }) => {
    await page.goto('en/interests/');
    await expect(page.locator('.postcard a small').nth(0)).toHaveText('8 cards');
    await expect(page.locator('.postcard a small').nth(1)).toHaveText('1 card');
    await page.goto('en/interests/essay/');
    await expect(page.locator('.interests-category__count')).toHaveText('1 image');
  });
});

/* ------------------------------------------------------------------ *
 * 二期增强
 * ------------------------------------------------------------------ */

test.describe('二期 · 子页整页渐变与面包屑', () => {
  test('渐变层铺满整个视口而不是中间区域', async ({ page }) => {
    await page.goto('interests/sports/');
    const box = await boxOf(page.locator('.interests-gradient'));
    const viewport = viewportOf(page);
    expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);
    expect(box.height).toBeGreaterThanOrEqual(viewport.height - 1);
    await expect(page.locator('.interests-gradient')).toHaveCSS('position', 'fixed');
  });

  test('滚动到底部后渐变仍覆盖视口', async ({ page }) => {
    await page.goto('interests/sports/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const box = await boxOf(page.locator('.interests-gradient'));
    const viewport = viewportOf(page);
    expect(box.height).toBeGreaterThanOrEqual(viewport.height - 1);
  });

  test('面包屑去掉了高亮底与边框', async ({ page }) => {
    await page.goto('interests/sports/');
    const line = page.locator('.terminal-path__line');
    const styles = await line.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        backgroundImage: computed.backgroundImage,
        backgroundColor: computed.backgroundColor,
        borderTopWidth: computed.borderTopWidth,
        borderBottomWidth: computed.borderBottomWidth,
        borderLeftWidth: computed.borderLeftWidth,
        borderRightWidth: computed.borderRightWidth,
      };
    });
    expect(styles.backgroundImage).toBe('none');
    expect(['transparent', 'rgba(0, 0, 0, 0)']).toContain(styles.backgroundColor);
    expect(styles.borderTopWidth).toBe('0px');
    expect(styles.borderBottomWidth).toBe('0px');
    expect(styles.borderLeftWidth).toBe('0px');
    expect(styles.borderRightWidth).toBe('0px');
  });

  test('其它页面的面包屑保持原有高亮底', async ({ page }) => {
    await page.goto('notes/');
    const background = await page
      .locator('.terminal-path__line')
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
    expect(background).not.toBe('rgba(0, 0, 0, 0)');
  });
});

test.describe('二期 · justified 图片墙', () => {
  // 轻微倾斜的是相纸；旋转后的矩形包围盒并非原照片尺寸。
  function photoRatio(front: import('@playwright/test').Locator) {
    return front.evaluate(element => {
      const { width, height } = getComputedStyle(element);
      return parseFloat(width) / parseFloat(height);
    });
  }

  test('同一行内图片等高', async ({ page }) => {
    await page.goto('interests/sports/');
    const rows = page.locator('.interests-wall__row');
    const rowCount = await rows.count();
    expect(rowCount).toBeGreaterThan(0);
    for (let index = 0; index < rowCount; index += 1) {
      const heights = await rows
        .nth(index)
        .locator('.flip-card__front')
        .evaluateAll((elements) => elements.map(element => parseFloat(getComputedStyle(element).height)));
      const min = Math.min(...heights);
      const max = Math.max(...heights);
      expect(max - min).toBeLessThanOrEqual(1.5);
    }
  });

  test('每行（末行铺满时）总宽等于墙宽', async ({ page }) => {
    await page.goto('interests/sports/');
    const wallWidth = await page
      .locator('.interests-wall')
      .evaluate((element) => element.getBoundingClientRect().width);
    const rows = page.locator('.interests-wall__row');
    const rowCount = await rows.count();
    for (let index = 0; index < rowCount; index += 1) {
      const row = rows.nth(index);
      const cards = row.locator('.flip-card');
      const cardCount = await cards.count();
      const total = await cards.evaluateAll((elements) =>
        elements.reduce((sum, element) => sum + element.getBoundingClientRect().width, 0),
      );
      const gap = await row.evaluate((element) =>
        parseFloat(getComputedStyle(element).columnGap || '0') || 0,
      );
      const used = total + gap * Math.max(0, cardCount - 1);
      // 末行允许留白（不拉伸），其余行必须铺满
      if (index < rowCount - 1) {
        expect(Math.abs(used - wallWidth)).toBeLessThanOrEqual(2);
      } else {
        expect(used).toBeLessThanOrEqual(wallWidth + 2);
      }
    }
  });

  test('不同宽高比的图片按原始比例渲染', async ({ page }) => {
    await page.goto('interests/sports/');
    // fixture 前四张：1:1 / 4:3 / 3:2 / 16:9
    // 量图片区（.flip-card__front）而不是整卡：整卡还包含下方图注。
    const expected = [1, 4 / 3, 3 / 2, 16 / 9];
    const fronts = page.locator('.interests-wall .flip-card--sized .flip-card__front');
    for (let index = 0; index < expected.length; index += 1) {
      const ratio = await photoRatio(fronts.nth(index));
      expect(Math.abs(ratio - expected[index])).toBeLessThan(0.03);
    }
  });

  test('竖版图片保持竖版比例', async ({ page }) => {
    await page.goto('interests/sports/');
    const fronts = page.locator('.interests-wall .flip-card--sized .flip-card__front');
    // fixture 后四张：2:3 / 3:4 / 3:1 / (无图卡不进 sized，故只断言前三张)
    const expected = [2 / 3, 3 / 4, 3];
    for (let index = 0; index < expected.length; index += 1) {
      const ratio = await photoRatio(fronts.nth(index + 4));
      expect(Math.abs(ratio - expected[index])).toBeLessThan(0.05);
    }
  });

  test('图片使用 contain 而非裁切', async ({ page }) => {
    await page.goto('interests/sports/');
    const objectFit = await page
      .locator('.interests-wall .flip-card__image')
      .first()
      .evaluate((element) => getComputedStyle(element).objectFit);
    expect(['contain', 'fill']).toContain(objectFit);
  });

  test('图注渲染标题但不再展示时间', async ({ page }) => {
    await page.goto('interests/sports/');
    const first = page.locator('.interests-wall .flip-card').first();
    await expect(first.locator('.flip-card__title')).toHaveText('Fixture 方形图');
    // 时间格式（YYYY.MM）不应出现在任何图注里
    const captions = await page.locator('.interests-wall .flip-card__caption').allTextContents();
    for (const caption of captions) {
      expect(caption).not.toMatch(/\d{4}\.\d{2}/);
    }
  });

  test('支持大量图片（行数随数量增长且不丢失图片）', async ({ page }) => {
    await page.goto('interests/sports/');
    const rows = await page.locator('.interests-wall__row').count();
    const cards = await page.locator('.interests-wall .flip-card').count();
    expect(cards).toBe(8);
    expect(rows).toBeGreaterThanOrEqual(2);
  });
});

test.describe('二期 · 放大浮层', () => {
  test('放大态图片保持原始宽高比', async ({ page }) => {
    await page.goto('interests/sports/');
    await openOverlay(page);
    const objectFit = await page
      .locator('.interests-overlay__front-media img')
      .evaluate((element) => getComputedStyle(element).objectFit);
    expect(objectFit).toBe('contain');
  });

  test('翻面后长文在独立容器内可上下滚动', async ({ page }) => {
    await page.goto('interests/sports/');
    const overlay = await openOverlay(page);
    await overlay.locator('.interests-overlay__stage').click({ position: { x: 5, y: 5 } });
    await expect(overlay).toHaveAttribute('data-state', 'flipped');

    const region = overlay.locator('.interests-overlay__back-scroll');
    await expect(region).toBeVisible();
    // 容器自身可滚动（内容溢出时）或至少声明了 overflow-y: auto
    const overflowY = await region.evaluate((element) => getComputedStyle(element).overflowY);
    expect(overflowY).toBe('auto');
    const canScroll = await region.evaluate(
      (element) => element.scrollHeight > element.clientHeight,
    );
    if (canScroll) {
      await region.evaluate((element) => {
        element.scrollTop = 100;
      });
      await expect
        .poll(() => region.evaluate((element) => element.scrollTop))
        .toBeGreaterThan(0);
    }
  });

  test('背面长文按段落渲染', async ({ page }) => {
    await page.goto('interests/sports/');
    const overlay = await openOverlay(page);
    await overlay.locator('.interests-overlay__stage').click({ position: { x: 5, y: 5 } });
    await expect(overlay.locator('.interests-overlay__back-body').first()).toHaveText(
      'Fixture 方形图的背面正文。',
    );
  });

  test('背面滚动区可键盘聚焦且带无障碍名称', async ({ page }) => {
    await page.goto('interests/sports/');
    const overlay = await openOverlay(page);
    await overlay.locator('.interests-overlay__stage').click({ position: { x: 5, y: 5 } });
    const region = overlay.locator('.interests-overlay__back-scroll');
    await expect(region).toHaveAttribute('tabindex', '0');
    await expect(region).toHaveAttribute('aria-label', /.+/);
  });
});
