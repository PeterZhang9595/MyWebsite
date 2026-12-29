import { expect, test } from '@playwright/test';

test('兴趣分类切换语言往返同一分类并声明对应译文', async ({page}) => {
  await page.goto('interests/sports/');
  for (const target of ['en/interests/sports/', 'interests/sports/']) {
    const link = page.locator('.utility-toolbar a');
    expect(await link.getAttribute('href')).toBe('/MyWebsite/' + target);
    await expect(page.locator('link[rel=alternate]')).toHaveCount(2);
    const lang = target.startsWith('en/') ? 'en' : 'zh-CN';
    await expect(page.locator('link[hreflang="' + lang + '"]')).toHaveAttribute('href',
      'https://peterzhang9595.github.io/MyWebsite/' + target);
    await link.click();
    await expect(page.locator('html')).toHaveAttribute('lang',lang);
    await expect(page.locator('.interests-wall')).toBeVisible();
  }
});

test('未知地址的 404 元数据不指向首页', async ({page}) => {
  expect((await page.goto('missing/'))?.status()).toBe(404);
  for (const [selector, attr] of [['link[rel=canonical]','href'], ['meta[property="og:url"]','content']]) {
    expect(await page.locator(selector).getAttribute(attr)).toBe('https://peterzhang9595.github.io/MyWebsite/404.html');
  }
});

test('会话存储不可用时仍可更换首页句子', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window, 'sessionStorage', {
    get() { throw new DOMException('Storage disabled', 'SecurityError'); }
  }));
  await page.goto('./');
  const quote = page.locator('.quote blockquote');
  const first = await quote.textContent();
  await page.locator('[data-next-quote]').click();
  expect(await quote.textContent()).not.toBe(first);
});

test('清空搜索后不再显示较晚返回的旧结果', async ({page}) => {
  await page.route('**/pagefind/pagefind.js', route => route.fulfill({
    contentType:'text/javascript',
    body:`export async function init() {}
      export async function search() {
        return {results:[{data:()=>new Promise(resolve=>{
          window.finishSearch=()=>resolve({url:'/MyWebsite/', meta:{title:'旧结果'}});
        })}]};
      }`
  }));
  await page.goto('./');
  await page.locator('[data-search-trigger]').click();
  const input = page.getByRole('searchbox');
  await input.fill('旧');
  await page.waitForFunction(() => 'finishSearch' in window);
  await input.clear();
  await page.evaluate(() => {
    if ('finishSearch' in window && typeof window.finishSearch === 'function') window.finishSearch();
  });
  await expect(page.locator('[data-search-results]')).toHaveText('输入文字开始搜索。');
});

test('搜索片段加载异常时显示当前语言提示，下一次查询可恢复', async ({page}) => {
  await page.route('**/pagefind/pagefind.js', route => route.fulfill({
    contentType:'text/javascript',
    body:`export async function init() {}
      export async function search(query) {
        return {results:[{data:async()=>{
          if (query==='fail') throw new Error('missing chunk');
          return {url:'/MyWebsite/en/',meta:{title:query},excerpt:'<mark>ok</mark>'};
        }}]};
      }`
  }));
  await page.goto('en/');
  const trigger = page.locator('[data-search-trigger]');
  await trigger.click();
  const input = page.getByRole('searchbox');
  await input.fill('fail');
  await expect(page.locator('[data-search-results]')).toHaveText('Search index unavailable.');
  await input.fill('ready');
  await expect(page.locator('[data-search-results] strong')).toHaveText('ready');
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('键盘可在图片浮层翻面，Tab 不会跳到背景或不可见的卡背', async ({page}) => {
  await page.goto('interests/sports/');
  const card = page.locator('.flip-card').first();
  await card.press('Enter');
  const dialog = page.locator('.interests-overlay');
  await page.keyboard.press('Tab');
  await expect(dialog.locator('.interests-overlay__front')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveAttribute('data-state','flipped');
  await expect(dialog.getByRole('region')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: '看正面', exact: true })).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: '关闭', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(card).toBeFocused();
});
