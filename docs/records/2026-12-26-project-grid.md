# 项目首页局部方格纸验收记录

2026-12-26，用户选定[局部方格纸方案](../design/2026-12-26-project-grid.md)，要求移除全页散点，并说明今后可能更换精选项目。用户查看预览后确认验收，授权提交并推送到 GitHub。

按[实施路线](../implement-roadmap/2026-12-26-project-grid.md)删除散点组件、采样器、动画和专用测试。通用展台负责文案布局和封面背景，Nand2Tetris 组件单独提供课程内容、与非门和实验链接。项目分类、路由、依赖及部署配置保持原样。参见[网站架构](../documents/website-architecture.md)、[封面替换说明](../documents/content-authoring.md)和[桌面与手机效果](../documents/visual-and-interaction-system.md#16-项目与兴趣入口)。

按[测试策略](../testing-strategies/2026-09-03-testing-strategy.md)完成二级验证。中英文新用例先在旧页面检出散点。试换 4∶3 图片时，791px 和 850px 宽度下方格向下超出分隔线约 3px。限制外延后，320 至 1440px 的八种宽度均保留间距，已补充回归用例。实施符合原方案。

验收前运行 `pnpm run check`，没有错误、警告或提示。`pnpm run test:unit` 通过 99 项，`pnpm run build` 生成 58 页。Chromium 下的项目、卡片和路由用例通过 33 项。抽查中英文、明暗主题、键盘、减弱动效和无脚本阅读。本机只安装了 Chromium，未在本地运行 Firefox 和 WebKit。
