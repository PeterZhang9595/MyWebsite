---
title: "生成模型基础论文泛读"
description: "AE、VQ-GAN、DALL·E，以及下一尺度预测。"
tags: ["生成模型","论文泛读"]
order: 4
lang: "zh"
slug: "notes/topic-e2ebc59779/foundations-papers"
draft: false
publishedAtOverride: "2026-12-28T16:35:00+08:00"
updatedAtOverride: "2026-12-28T16:35:00+08:00"
---

## 2026.09.23

<https://lilianweng.github.io/posts/2018-08-12-vae/>

### From Autoencoder to Beta-VAE

AE

DAE：把输入弄脏，让它去重建干净的图，不然直接照抄就好了。

**Sparse AutoEncoder**

希望每个神经元在样本上的平均激活值靠近一个很小的 $\rho$。

![Sparse AutoEncoder中激活函数的计算公式](./foundations-papers.assets/01.webp)

![Sparse AutoEncoder（SAE）的损失函数公式](./foundations-papers.assets/02.webp)

**K-sparse autoencoder**

![生成模型基础论文泛读 · 图 3](./foundations-papers.assets/03.webp)

前向之后生成latent vector z，然后保留z中数值最大的k个维度作为code传入解码器

看下面这几组数字，k 取小一点反而清楚一些。当然也不能一路小下去。

**Contractive AutoEncoder**

损失加入一个收缩正则项，希望encoder对微小的扰动不敏感，学习更加鲁棒的特征。
这个正则项可以迁移到其它的任务中作为约束。

![VAE相关的约束损失计算内容](./foundations-papers.assets/04.webp)

#### VAE

![生成模型基础论文泛读 · 图 5](./foundations-papers.assets/05.webp)

![生成模型基础论文泛读 · 图 6](./foundations-papers.assets/06.webp)

#### Beta VAE

方法的基本动机是找到解耦的latent factors.

![生成模型基础论文泛读 · 图 7](./foundations-papers.assets/07.webp)

超参数 $\beta$的选择很重要。

### Taming Transformers for High-Resolution Image Synthesis（2020）

简称VQ-GAN

基本动机是能否协调Transformer的表达力和CNN的inductive bias，以达到性能和计算量的平衡？

第一阶段先用CNN作为编码器，把高分辨率图像压缩成低维、离散的visual tokens；第二阶段是学习词汇组合，用Transformer来自回归地学习这些词汇的排列组合规律。

![VQ-GAN的核心工作流程](./foundations-papers.assets/08.webp)

![VQ - GAN中量化操作的数学公式](./foundations-papers.assets/09.webp)

![VQ-GAN模型中生成器G的损失函数公式](./foundations-papers.assets/10.webp)

### Zero-Shot Text-to-Image Generation（2021）

DALL-E对应的论文。把图片和文本token整合到一个数据流里。

首先对图片进行tokenization，这篇工作使用的是dVAE,在离散latent层使用的是Gumbel-softmax来进行token采样和梯度反传。随后就是经典的聚合token然后用transformer学习token分布来实现生成。

值得一提的是训练过程中使用了混合精度训练和分布式训练，可谓介绍的很贴心了

**mixed-precision**训练中：用fp16训练，主要面临着下溢的问题。尤其是网络比较深，需要注意。如下图所示，有以下要点，极具参考价值。
- 首先是在不同的位置使用不同的数据存储格式
- 然后是为了预防数值下溢，不再使用全局的loss scaling,而是给每个resblock都维护一个独立的动态缩放因子，会根据残差块的梯度情况进行动态的调整

![生成模型基础论文泛读 · 图 11](./foundations-papers.assets/11.webp)

**分布式训练**中：使用参数分片（parameter sharding)的方法。

在1024张GPU上进行数据并行训练，梯度同步会产生巨大通信开销，因此论文使用PowerSGD算法进行梯度压缩。它是将庞大的参数梯度矩阵分解为两个低秩的矩阵，通信时只传输这两个小矩阵

### Visual Autoregressive Modeling: Scalable Image Generation via Next-Scale Prediction

传统的视觉自回归模型的主要问题在于：

- 把图片拉回一维向量，其空间结构丧失
- 逐token的生成方式还是计算量很大的，毕竟涉及到attention平方

所以这篇论文就从传统的下一token预测变成了下一尺度预测，把逐像素或者patch的token变成了不同尺度的token。

![三种不同的自回归生成模型](./foundations-papers.assets/12.webp)

![VAR模型的训练流程](./foundations-papers.assets/13.webp)

 本篇工作对图片进行tokenization，使用的是多尺度的量化。

这里自回归的是尺度。同一个尺度里面的 token 可以一口气预测出来，等这一整张 token map 出来了，再去预测下一张更大的。

这篇论文后会有期。
