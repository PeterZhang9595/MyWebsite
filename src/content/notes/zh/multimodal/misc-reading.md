---
title: "杂乱的泛读"
description: "DeepSeek-R1、Qwen2.5-VL 和 Qwen3-VL，想到哪儿看到哪儿。"
tags: ["多模态学习","论文泛读"]
order: 3
lang: "zh"
slug: "notes/multimodal/misc-reading"
draft: false
publishedAtOverride: "2026-12-28T16:35:00+08:00"
updatedAtOverride: "2026-12-28T16:35:00+08:00"
---

## DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning

[原论文](https://arxiv.org/abs/2501.12948)里只给格式奖励和答案奖励，直接上 GRPO 就能涌现出推理能力的是 R1-Zero。R1 还先拿了一批冷启动数据做 SFT。

![大模型对话交互的格式说明](./misc-reading.assets/01.webp)

![GRPO算法的核心相关内容](./misc-reading.assets/02.webp)

以后可以再看一下附录里面的细节，感觉理论和实践的距离太远了。

## Qwen2.5-VL Technical Report

![Qwen2.5-VL的技术架构示意图](./misc-reading.assets/03.webp)

- ViT 采用大多数层window attention以及少数层full attention以提高运行效率并且降低显存占用。
- 处理不同分辨率的图片，按长宽比和像素预算做 resize，最后的 vision token 个数也跟着变，见[技术报告](https://arxiv.org/abs/2502.13923)
- 后面复习RoPE的时候可以关注一下本文中RoPE的一些使用
- Grounding Data with absolute position coordinates

相对坐标无法抓住现实中实际的物体尺寸和位置，因此Qwen训练的时候使用的是绝对坐标，提高grounding能力。

![这段文本聚焦于将思维链推理应用于多模态大模型的相关核心问题](./misc-reading.assets/04.webp)

## Qwen3-VL Technical Report

<https://arxiv.org/pdf/2511.21631>

![Qwen3-VL技术报告对应的模型架构示意图](./misc-reading.assets/05.webp)

在架构上主要的改动是引入 DeepStack

![DeepStack的两种架构设计图](./misc-reading.assets/06.webp)

![杂乱的泛读 · 图 7](./misc-reading.assets/07.webp)

ViT 都已经算了一遍了，中间层的输出也别浪费。取几个不同深度的特征，分别 merge 之后，加到 LLM 前几层对应的 vision token 上。
