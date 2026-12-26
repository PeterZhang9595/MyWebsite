# 项目展台与兴趣明信片验收记录

2026-12-26，用户确认验收并授权分别提交及推送网站与写作器。此次网站入口改版来自对话中的方案选择和运动人物姿势修正要求。参见[设计](../design/2026-12-26-projects-interests.md)、[实施路线](../implement-roadmap/2026-12-26-projects-interests.md)与[视觉效果](../documents/visual-and-interaction-system.md#16-项目与兴趣入口)。

项目首页增加交互式与非门、按公开笔记生成的实验清单和五类紧凑索引。沿用真实项目内容，保留子目录原有卡片。兴趣首页用六张可翻面明信片替换双图和横滑叠卡，修正晨跑插画的双臂摆动。分类导航独立于翻面，分类图片墙保留原来的放大与阅读功能。

实施时保留旧封面字段的兼容性。无照片时使用本地插画，长文及富文本以分类描述作摘要。原稿、路由、依赖和部署配置均未修改。维护入口见[内容指南](../documents/content-authoring.md)与[网站架构](../documents/website-architecture.md)。

按[测试策略](../testing-strategies/2026-09-03-testing-strategy.md)完成验证。项目与兴趣相关 Chromium 测试通过 64 项。抽查中英文、明暗主题、键盘、减弱动效、无脚本导航和 320 至 1440px 的五种窗口宽度。合并本轮网站改动后，Astro 检查无错误或警告，107 项单元测试、86 项 Chromium 测试及 58 页生产构建通过。未安装 Firefox 和 WebKit，本轮未运行这两种浏览器。
