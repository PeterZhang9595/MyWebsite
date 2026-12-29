---
title: "多模态学习论文泛读"
description: "从给图片配一句话，一路看到 BAGEL。"
tags: ["多模态学习","论文泛读"]
order: 2
lang: "zh"
slug: "notes/multimodal/papers"
draft: false
publishedAtOverride: "2026-12-28T16:35:00+08:00"
updatedAtOverride: "2026-12-28T16:35:00+08:00"
---

## 2026.9.13

### Unifying Visual-Semantic Embeddings with Multimodal Neural Language Models（2014）

使用神经网络进行visual-semantic的联合多模态embedding。

本篇工作目标是图像描述。

![多模态学习中Encoder和Decoder的结构](./papers.assets/01.webp)

#### Encoder

![Encoder训练目标函数公式（6）](./papers.assets/02.webp)

训练目标是优化这个函数，和后期contrastive learning的主要差别在于，这里用的是带 margin $\alpha$ 的 ranking loss。负样本已经比正样本低了一个 margin 的话，这一项就没梯度了。

#### Decoder (SC-NLM)

这里的东西都过时了，但是有一个比较有意思的trick，就是结构向量v。

这个东西属于是pretrain的句子结构编码约束向量，是全局共享，inference-time固定的。

![多模态学习论文泛读 · 图 3](./papers.assets/03.webp)

这相比于一些hard-code的语法模板规定，显然是更拥抱nlm的一种方式。

### Language2Pose: Natural Language Grounded Pose Forecasting （2019）

给定一个句子，生成一个pose动作序列。

![论文中模型的概述](./papers.assets/04.webp)

![多模态学习论文泛读 · 图 5](./papers.assets/05.webp)

使用e2e训练同时训练encoder和decoder共三个网络。

![多模态学习中encoder部分的两个关键公式](./papers.assets/06.webp)

![多模态学习中用于训练的损失函数公式](./papers.assets/07.webp)

![多模态学习中用于统一视觉-语义嵌入的损失函数公式](./papers.assets/08.webp)

![多模态学习中损失函数的计算公式](./papers.assets/09.webp)

一条是利用语言生成Pose，一条是利用pose重建pose，相当于对encoder+decoder的正则化约束。

**Training Tips**

- 设置了一个validation集，一开始只训练预测两帧，直到在val数据集上损失开始下降，延长sequence长度
- 使用smoothL1,减少离群点的影响。

![SmoothL1损失函数的公式](./papers.assets/10.webp)

### VICO: PLUG-AND-PLAY VISUAL CONDITION FOR PERSONALIZED TEXT-TO-IMAGE GENERATION（2023）

**任务：个性化文生图，给定一系列照片作为参考图（自己家的狗、自己的玩具），固定原来的扩散模型，训练额外的模块，根据自然语言描述生成基于参考图更个性化精细化的照片**

![ViCo模型生成个性化文本到图像的示例](./papers.assets/11.webp)

目标：在图像生成模型中同时注入text condition和image condition

![VICO模型方法概述](./papers.assets/12.webp)

**Tips: 关于注意力机制的QKV查询**

在多模态中，为了混合多个模态，一般有两种方式，一种是所有模态全部编码之后concat到一起，然后使用self-attention。

另一种是在main stream中进行模态注入，选定一个模态为Q，另一个模态为KV，利用attention实现main stream从另一个模态中提取信息并且融合，就像本文中使用的方法。

**小巧思：掩码M，从参考图中学习前景主体，剔除背景**

![VICO模型中Mask机制的流程](./papers.assets/13.webp)

在语句中设置了token S\*来指代参考图，通过和S\*的cross attention得到的map经过二值化之后得到了mask。

在后续的image attention中使用这个mask来对参考图的KV patch进行掩码处理。

![ImageAttention的计算公式](./papers.assets/14.webp)

- 最后一点是正则化，为了避免参考图造成的过拟合

![VICO正则化的具体公式及核心思想](./papers.assets/15.webp)

## 2026.9.17

![DALL-E 3与GPT Image在多个维度上的对比表](./papers.assets/16.webp)

训练数据也非常重要。

DALLE3为了处理长文本描述生成图片的问题，在数据合成上下了大功夫。

它先训练一个很牛逼的图片描述类的工具，让它描述图片，然后反向造text-image pair。

## 2026.09.20

### Flamingo: a Visual Language Model for Few-Shot Learning

![Flamingo架构概览](./papers.assets/17.webp)

![名为GATED XATTN-DENSE的结构](./papers.assets/18.webp)

**Perceiver Resampler**

![多模态学习论文泛读 · 图 19](./papers.assets/19.webp)

这种固定长度编码器现在已经被MLP替代，但是在视频生成方向还是有一定的使用量的，因为它比较节省。

### PaLM-E: An Embodied Multimodal Language Model

目标是把各种具身观察数据比如图片、状态估计、传感器模态传入预训练好的language embedding space中（本质上还是其他模态在追赶语言模态）

![呈现的是PaLM-E模型的核心运作逻辑](./papers.assets/20.webp)

相当于一个超级多模态的语言模型

训练的时候具身数据只占不到10%，其余大多数还是visual-language互联网配对数据。

输出也是high level语言指令，经过和外部的low level接口转化为机器人的实际指令。

## 2026.10.14

### Visual Instruction Tuning

尝试对多模态模型做指令微调。

这篇文章第一个重点就是如何合成多模态的指令监督数据。由于当时的image-text pair数量比较多，但是标注好的q-a的指令微调Pair并不多，而论文作者们就决定leverage chatgpt4 to collect data.

但是事实上当时可用的只有language-only gpt，所以就只能让gpt去根据image-text pairs里面的text去合成问题和对应的答案。

![利用ChatGPT4收集数据时](./papers.assets/21.webp)

看完数据构造，然后再看看架构设计。

![LLaVA网络架构](./papers.assets/22.webp)

这个架构非常的简单轻量啊，encoder都是其它预训练好的，数据是直接拼接的。

训练的时候，每张图片都对应着多轮对话。

![多模态学习论文泛读 · 图 23](./papers.assets/23.webp)

训练分为两个阶段：

![多模态学习论文泛读 · 图 24](./papers.assets/24.webp)

### Emerging Properties in Unified Multimodal Pretraining

代码仓库https://github.com/bytedance-seed/BAGEL

大名鼎鼎的BAGEL。

Unify Multimodal understanding and generation.

这是一篇强大的数据驱动的多模态工作，它收集、清洗、整理了大量的Interleaved data.

**Interleaved data**（交错数据 / 交织多模态数据），简单说就是：把文本、图像、视频等模态按自然顺序混在同一个长序列里，而不是一对一地配成“单图单文”样本。

As BAGEL scales with interleaved multimodal pre-training, we observe a clear emerging pattern: basic multimodal understanding and high-fidelity generation converge first; next, complex editing and free-form visual manipulation abilities surface; finally, long-context reasoning starts to benefit multimodal understanding and generation, suggesting that previously independent atomic skills synergize into compositional reasoning across modalities. 

#### 模型架构

采用MoT架构，有两个encoder，一个是visual understanding，一个是visual generation。

![MoT模型架构](./papers.assets/25.webp)

这篇文章主要就是为了在架构方面解决之前的工作在不同模态之间，总会存在一种压缩的方式，把一个模态处理之后的内容latent转向另外一个模态，这造成了数据上的损失。

作者团队把bottleneck-free的方法称作integrated transformer.

这篇工作里面引用的文章都可以看一下，真心很全面，先把这篇文章写完，然后再去看引用的文章。

![介绍了三种不同的token类型](./papers.assets/26.webp)

使用三种不同的token，在交错序列中进行处理。

![多模态学习中交错序列处理的步骤](./papers.assets/27.webp)

![多模态学习论文泛读 · 图 28](./papers.assets/28.webp)

#### 数据构成

这个工作建立了新的数据集为了更好的多模态学习。

![表格](./papers.assets/29.webp)

这块看似很无聊，但是实际上非常非常非常重要。

##### Vision-Text Paired Data

- VLM Image-Text pairs
- T2I Image-Text pairs

到时候看一下具体数据吧。

##### Vision-Text Interleaved Data

但是Paired data不够用啊。

用video data和web data

- Video data用于图像编辑、导航、3D操控

  - Koala36M 大规模指示、交互
  - MVImgNet2.0 多视角相机拍摄
- Web data 现实中常见的复杂多模态场景

  - OmniCorpus - Common Crawl
  - 一些图片编辑的开源数据集，见原论文引用

**数据过滤**

T2V video processing pipelines

DeepSeekMath：先用LLM去给一小部分数据打标签，然后用打好的标签数据去训练一个轻量的分类器：fastText。用分类器初筛之后，再用VLM大模型进行二次审查。最后人工审查。

**数据构造**

本质上还是得进行一些task-specific模型的微调和蒸馏，然后去给已有的数据进行文字标注来提高interleaved强度。

![包含两个子图](./papers.assets/30.webp)

- 对于过长的文本还用LLM summarizer进行总结。

**Reasoning-Augmented Data**

如何增强多模态理解？推理！

在图像生成之前需要语言的推理。

DeepSeek R1看一下，通过思考模式来看推理轨迹。

- 文本到图像生成 query + 提示词 + 图片
- 给VLM输入源图、目标图、修改指令和推理轨迹
- 概念编辑:主要是得找高质量的前后配对，以及生成推理轨迹

关注一下SigLIP2 ViT encoder,提取图像编码，是很强的backbone

(CLIP基础,DINO细粒度视觉理解,SAM图像视频分割，EVA机器人操纵、语义分割，InternVL多模态大模型常用的视觉编码器)

![多模态学习论文泛读 · 图 31](./papers.assets/31.webp)

注意这个diffusion timestep shift:

![介绍了在扩散模型前向加噪到去噪生成过程中](./papers.assets/32.webp)

![多模态学习论文泛读 · 图 33](./papers.assets/33.webp)

关注一下GEdit-Bench-EN.
