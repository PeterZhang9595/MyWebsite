# 项目展台与兴趣明信片实施路线

依据[选定设计](../design/2026-12-26-projects-interests.md)和[测试策略](../testing-strategies/2026-09-03-testing-strategy.md)，在当前工作区逐项执行。用户已审阅交互稿并明确授权实现，范围限于两个入口及兴趣分类背景，保留 Astro 静态输出、双语、主题和 /MyWebsite 前缀。

1. 在 tests/e2e/project-cards.spec.ts 和 interests.spec.ts 更新被选定布局取代的断言，保留详情、封面、副标题和图片墙回归。先在旧页面确认新增用例失败。与非门四组输入 00、01、10、11 分别期望 1、1、1、0。明信片检查翻面和分类导航互不干扰。
2. ProjectSectionIndex.astro 组合展台和项目分类，复用公开内容加载和分组。用原生按钮切换输入，实验目录只链接已发布文章。保留嵌套目录原版式。
3. InterestsHome.astro 按公开分类生成封面、短文和独立链接。用本地 SVG 实现六幅插画与邮戳，单独放大检查晨跑姿势。更新 interests.css 的渐变，清理旧滑轨专用样式与行为。
4. 按三级验证页面和入口导航。执行 pnpm run check、pnpm run test:unit、pnpm run build 与 Chromium 相关用例。检查中英文、明暗主题、键盘、减弱动效、无脚本、桌面及移动端，截图放入 tests/artifacts/2026-12-26-projects-interests/。分别复核设计和代码。无需部署测试，不改部署或依赖。
5. 展示截图和验证结果等待用户验收，验收后再更新现状文档与历史记录。
