# 项目首页的局部方格纸

2026-12-26，用户在项目页背景对照稿中选定「局部方格纸」，要求移除散点，明确本轮开始开发。用户提到未来很可能更换 Nand2Tetris 封面，暂未指定新项目。[实施路线](../implement-roadmap/2026-12-26-project-grid.md)与本设计配套。

## 背景与选择

本次取代[散点方案](2026-09-10-projects-atmosphere-visibility.md)及[项目展台设计](2026-12-26-projects-interests.md)中的全屏散点部分。保留终端路径、标题、双栏项目索引及现有项目内容。

- 选定的局部方格纸沿用 [Bartosz Ciechanowski 的交互图解](https://ciechanow.ski/mechanical-watch/) 中图解与文字分区的做法。封面后方使用浅钢蓝底，细线每 17px 一格，五格加深一次，边缘逐渐透明。标题、文字与列表保持主题底色，深色模式降低亮度。窄屏时纹理随封面移到介绍下方。
- 纯色留白参考 [Anthony Fu 的项目目录](https://antfu.me/projects) 的简洁排布，维护成本最低，但缺少图纸质感。蓝晒方案将工程图的反白线条铺到整个展台，识别度强，换用其他类型项目时还需要重新考虑文案和图片的对比度。

## 封面可替换性

当前仍展示 Nand2Tetris。把通用文字、视觉区域和背景放在 `ProjectShowcase.astro`，具体项目提供双语文案、可选链接及视觉内容。与非门脚本、样式和读取课程笔记的逻辑只属于当前示例。将来可以直接用图片、线稿或其他交互组件替换。更换项目时保留相同的方格，无需修改项目分类或其他页面。

更换时，将 `src/components/pages/ProjectSectionIndex.astro` 中的 `FeaturedProject` 导入指向新项目组件。新组件接收 `lang`，给 `ProjectShowcase` 传入 `eyebrow`、`title` 和 `description`，用 `slot="visual"` 指定封面，默认插槽可放链接。普通图片建议使用透明背景以露出方格。与非门的专用交互测试随示例同步替换。

方格由静态 CSS 绘制，不加载图片、脚本或动画，不响应指针。删除旧散点组件、采样器、专用测试和样式。项目详情状态灯及其他页面保持原样。
