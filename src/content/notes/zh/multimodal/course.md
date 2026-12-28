---
title: "多模态学习笔记"
description: "从为什么神经网络可以逼近连续函数开始，讲了好久才讲到多模态。"
tags: ["多模态学习","课程笔记"]
order: 1
lang: "zh"
slug: "notes/multimodal/course"
draft: false
publishedAtOverride: "2026-12-28T16:35:00+08:00"
updatedAtOverride: "2026-12-28T16:35:00+08:00"
---

## 2026.9.14

- 为什么神经网络可以逼近任意的连续函数？

  - 直觉上的解释：线性+sigmoid，把线性斜率调大一些就可以实现阶跃函数的拟合，用多个阶跃函数就可以拟合多个“折”，两个反向的“折”可以拟合一个框，多个“框”理解成为黎曼积分得到的曲线。

![神经网络中一个隐藏层的计算过程及对应的函数图像](./course.assets/01.webp)

![四组由条形图形与光滑曲线组合构成的可视化内容](./course.assets/02.webp)

这里涉及一些深奥的数学，在工程上有其指示意义。这对网络架构以及数据处理、数据先验等都具有相应的要求。

![多模态学习笔记 · 图 3](./course.assets/03.webp)

![架构先验如何降低有效维数的流程](./course.assets/04.webp)

![多模态学习中三个关键概念的工程含义](./course.assets/05.webp)

![多模态学习笔记 · 图 6](./course.assets/06.webp)

总结起来是这样的：

![一张三列表格](./course.assets/07.webp)

注意上面的任务天然分层，指的是任务本身是一种模块化、金字塔的组织架构。深度可以带来指数化的收益。

## 2026.09.21

### Activation functions

**为什么sigmoid不是一个好的选择？**

![神经元的激活函数计算公式及更新方向](./course.assets/08.webp)

但是这里 $x_i$本身是经过sigmoid之后生成的结果，它是非负的，所以就这一个样本、同一个神经元而言，所有的 $\omega_i$都只能往相同的方向进行更新，这大大降低了更新的速度，在高维空间中更容易带来大问题。

**而Leaky ReLU本身相比于ReLU,就是为了让负半轴也有一点梯度。**

但即使是Leaky ReLU，本身也还是有一些问题的。

其中比较关键的问题是在0点不可导，尽管这不是太大的问题。毕竟恰好落在0点的概率不是很高。

为了解决这个问题，可以用**GELUs , Swish**

![多模态学习笔记 · 图 9](./course.assets/09.webp)

![Swish激活函数的公式及曲线图](./course.assets/10.webp)

**SwiGLU** 这里有两路 linear，一路过一下 Swish，和另一路逐元素相乘。相当于给另一路加了个门。

![SwiGLU激活函数及其结构](./course.assets/11.webp)

这个激活函数尤其在各种国产大模型里面非常的常用。

### 防止网络过拟合

![防止网络过拟合的两种方法](./course.assets/12.webp)

![多模态学习的训练策略相关内容](./course.assets/13.webp)

这里主要来介绍一下不同种类的Normalization

![Batch Normalization层的公式及作用](./course.assets/14.webp)

![以PyTorch的BatchNorm2d为例](./course.assets/15.webp)

但是batch normalization有个比较大的问题是，这个均值和方差和mini-batch中其他数据的具体数值是高相关的，在不同的mini-batch上，同一个数据最终生成的结果很可能不同，这不是我们希望看到的效果

因此这就引入了**Layer Norm, 这在大模型里面现在是个标配了**

![多模态学习笔记 · 图 16](./course.assets/16.webp)

还有其它的方法。。。

![四种归一化方法的可视化示意图](./course.assets/17.webp)

![多模态学习笔记 · 图 18](./course.assets/18.webp)

RMS Norm更关注的还是scale而不是bias

RMS Norm是线性变化还是非线性变化？非线性，RMS这一步是非线性的，也是最精妙的一步，类似于投影到空间单位圆上。

因此，现在LLM里面，RMS Norm也是非常常见的一个

还有一些新方法，比如**AdalN和AdalN-Zero**

相当于condition on一个其它的条件（时间步 t、类别标签、文本嵌入、风格向量），自适应地调整scale和bias参数

![多模态学习笔记 · 图 19](./course.assets/19.webp)

训练过程初期试验：
当训练曲线变平，说明学习率可能比较大，需要调小（可能）
当训练曲线一直很平，说明初始化可能很糟糕？
当训练loss停滞在一个较高位置，可以尝试learning rate decay，但是一定要注意，不能过早进行learning rate decay，否则反而可能适得其反

![在训练过程中检查和调整学习率的步骤](./course.assets/20.webp)

## 2026.09.26

![多模态学习笔记 · 图 21](./course.assets/21.webp)

这看似不错，但其实原理上train本身是可以记到几乎完美的，所以这种曲线甚至还是欠拟合，所以现在还是可以扩大一下模型的参数量。

**1x1 conv的功能是？**

帮助控制之后输出channel的个数。通过a个卷积核（1x1xC)把特征的通道数搞到a

![多模态学习笔记 · 图 22](./course.assets/22.webp)

![多模态学习笔记 · 图 23](./course.assets/23.webp)

![深度神经网络中conv1层的输入输出信息及浮点运算量计算](./course.assets/24.webp)

![深度神经网络中不同层的内存使用、参数量及浮点运算量情况](./course.assets/25.webp)

减少使用参数量巨大的FNN来减小特征图长宽，使用global average pooling或者max pooling等无参数方法。

**ResNet:residual network**

这个东西非常非常重要好吧。

![多模态学习笔记 · 图 26](./course.assets/26.webp)

在resnet之后，然后最后一个作品，就是这个网络架构。

### Small Deep Neural Network

![Small Deep Neural Network的一些关键理念](./course.assets/27.webp)

#### Depthwise conv + pointwise conv

![多模态学习笔记 · 图 28](./course.assets/28.webp)

![深度可分离卷积中不同类型的卷积核](./course.assets/29.webp)

相当于是把原来融合的过程拆分成先单层内跨像素交流信息，再单像素跨层交流信息。

![深度可分离卷积的计算成本及减少计算量的相关内容](./course.assets/30.webp)

#### Re-parameterizing

主要是参数量大，数据量较小的时候使用。

![Re-parameterizing原理](./course.assets/31.webp)

用小核配合大核，然后最后把小核合并到大核上。

可作为借鉴。

## 2026.09.30

卷积核参数能否自适应？

模仿人类：

- Overview first
- Then look closely

![OverLock方法的整体架构示意图](./course.assets/32.webp)

![多模态学习笔记 · 图 33](./course.assets/33.webp)

关注gated:使用SiLU作门控记录。

![介绍了深度卷积（DWConv）的原理、优势及应用](./course.assets/34.webp)

![多模态学习笔记 · 图 35](./course.assets/35.webp)

![多模态学习笔记 · 图 36](./course.assets/36.webp)

![介绍了ConvFFN（卷积前馈网络）的原理和优势](./course.assets/37.webp)

上面这些是现代CV任务中常用的模块，他们之间的顺序和组合方式都很有讲究。

- DWConv是轻量局部特征提取器
- Dilated RepConv是大感受野多尺度特征提取器
- ConvFFN主要是进行通道间的混合
- SE通过pooling来学习每个通道的重要性权重

而论文最重要的是GDSA板块的Contmix，实现了base-net提取的全局信息动态地指挥focus-net

![论文中提出的动态卷积（ContMix）的结构图](./course.assets/38.webp)

似乎比较诡异，到时候看一下原论文和源代码。

![多模态学习笔记 · 图 39](./course.assets/39.webp)

![多模态学习笔记 · 图 40](./course.assets/40.webp)

![多模态学习中contmix操作的数学公式及操作流程](./course.assets/41.webp)

**论文阅读：**

主要动机是模仿人类的top-down attention机制

设计contmix的主要动机： Our key idea is to represent the relation between a token and its context using the set of affinity values between this individual token and all the tokens at a set of region centers in a feature map. 

其实很像attention,但是为了节省算力，同时为了更体现出全局的guidance，因此对上游特征图先池化出一系列中心之后再进行affinity（亲和力）的计算。

为了计算这个动态卷积核，把过程解耦成很多步骤，避免直接MLP回归的效果过差。

**代码：**

首先是train脚本，草草地看了一遍，干货还是很丰富的。、

- DDP分布式训练，直接pytorch建，然后pytorch内部会自己控制不同gpu间的通信
- AMP：automatic mixed precision，自动的混合精度训练，一般会使用torch.cuda.amp.autocast
- drop_path:类似于dropout的正则化方式，用于含有residual(虽然这个现在几乎都有）的深层网络，在训练时随机丢弃某个样本在某个block的残差分支，主要在深层丢弃，先前向然后乘上01掩码；保留下来的分支为了保证均值一定会被scaling，就像dropout一样
- Layer scale:网络自己学习应该给分支保留多少的信息，给主干保留多少信息，也是为了提高residual network稳定性而设置；相当于给每个通道一个仿射变换的可学习参数，用1x1卷积实现
- 分类问题：不要只用naive-cross-entropy，很多优化版本比如label-smoothing版本的也很不错呢
- EMA：checkpoint一共存两套，一套是主训练模型的，一套是EMA模型参数的。在现代优化理论中，EMA的模型是更平稳、泛化性更强的，所以参数更新在主模型上，然后评估、推理、部署的时候使用最好的EMA版本模型
- 这里就引出下一个话题：保存checkpoint应该成为一个非常重要的好习惯，也要注意保存好best-metric和best model以便于后续的使用，把resume training的相关函数也应该写好
- 训练过程中也应该实时监测iteration运行时间，GPU显存占用
- 使用detect_anomaly检验上/下溢问题，辅助使用clip_grad进行梯度的裁剪缩放
- 训练脚本采用bash+argparse的方式，真的真的一定要尽可能避免hard-code，维护起来非常难受

然后是overlock部分的代码，也同样很有意思。

![多模态学习中数据流的两条平行支路](./course.assets/42.webp)

主要的要点有：

- Dilation convolution
- GRN(拉大不同通道之间的响应值的差距）
- RPB：位置偏置编码
- Patch embedding用于下采样，图像处理下采样使用conv操作。

但是一言以蔽之就是成功的使用的一个动态的（涉及整张图的参数）kernel对前一层的feature map进行卷积。

## 2026.10.01

### Object detection

**Selective search**

基本思想是先使用selective search从一张图里面选出比较可能存在物体的候选框，然后在这些候选框上进行regression classification 问题，判断对应的物体类别。

进行一个金字塔式的候选框分区合并。

这就是初期RCNN的想法。

在训练时只选和真实框IoU较高的候选框作为正样本，认为那些和真实目标框匹配很差的候选框里面是负样本背景。IoU 的阈值是人定的，SVM 用来做分类。

但是这样搞的话，太dirty了，而且推理速度过慢了，还是希望能有尽量端到端的方式。

所以后面就来了**FAST R-CNN**

主要的思想就是先对整个图做一次特征提取，然后用候选框直接下采样到第一次特征图的维度，框住指定位置，然后对每个候选框进行划分pooling得到等长的特征向量。

但是这个过程中最大的问题在于两次下采样划分的量化取整会带来很大的误差。

为了改进，后人提出了ROI Align**（MASK R-CNN)，使用双线性插值进行采样，用整数位置的数值估算小数位置的数值。**

但是这样的话，问题还是在region proposal上面，占的时间太长了。

能不能把提proposal过程放到整个网络中。

这里就是Faster R-CNN:<https://zhuanlan.zhihu.com/p/31426458>

## 2026.10.8

目标检测的算法很多了，但是loss function的设计，仍然有说法。

首先发现自己还是不了解cross entropy loss，真的很可悲啊。

<https://zhuanlan.zhihu.com/p/638725320>

定性地说，比如我们有一个想要去通过训练逼近的gt分布p，以及一个目前已经训练出来的分布q，

![交叉熵的数学表达式](./course.assets/43.webp)

但是在判别分类问题中，我们并不知道P的具体表达方式，而是有一个庞大的数据集，这个数据集代表着我们已知的p的分布。

所以一般来说在单case预测中，对应的p分布都只能表示为一个one-hot分布，但是q一般是含有具体的概率数值的。只不过由于p是one-hot分布，所以q里面很多数值也都被乘上0坠机了。

这里就需要区分多项分布和类别分布的交叉熵表示形式了。

**Focal loss**

处理二分类问题时，我们希望希望，不要在那些已经分类对的地方（大于0.5）精益求精，而是要尽量让分类错的地方能分类对。

![多模态学习笔记 · 图 44](./course.assets/44.webp)

**Regression Loss Improvement**

但更重要的提升在于框选的回归Loss function的训练。

原先的主要是为了提高IoU,看看重合的情况怎么样 $loss=1-IoU$

但是在预测的比较不靠谱，有两个框完全都和gt不沾边，这样的话IoU loss就没办法去帮助优化了。

所以就又出现了各种各样的进一步帮助评价预测框质量的loss公式。

GIoU,DIoU,CIoU

设计很巧妙，很细节。

### Segmentation

naive方法特别低效。你总不能每个patch反复跑分类器吧。

如何reuse computation？

最简单粗暴的方式就是整个网络直接用conv处理后每个像素回归出一个predict label。

但是在原分辨率上卷积，计算量依然很爆炸。

那么就通过下采样和上采样降低到bottle neck呗。

那么怎么做upsampling和downsampling？

**pooling：pooling和unpooling最好可以对应上。**

![池化与反池化的对应关系](./course.assets/45.webp)

但是还是差点意思，用卷积试试？

**Transpose convolution**

在下采样的时候都好说，主要是上采样的时候，你不能凭空把信息变多啊！

<https://www.zhihu.com/search?type=content&q=transpose%20convolution>

<https://www.zhihu.com/search?type=content&q=transpose%20convolution>

最后提了一嘴u-net，主要是为了处理和原图相同分辨率的细粒度图像处理的时候。其中用到了残差连接。

## 2026.10.10

下面开始NLP部分的内容。

RNN就先不赘述了。

LSTM你一直不咋在意，所以我觉得有必要再记一下。

![LSTM（长短期记忆网络）的计算公式](./course.assets/46.webp)

![LSTM的基本结构](./course.assets/47.webp)

其实看起来和RNN的区别并不是太大。

F: forget gate,whether to erase cell

I: input gate,whether to write to cell

G: gate gate?,how much to write to cell

O: output,how much to reveal cell

设计这么复杂，好处是啥？能解决RNN在训练过程中梯度的问题吗？

主要得看ct这条线的梯度，这个求导比较复杂，需要详细考虑整条线路。

![多模态学习笔记 · 图 48](./course.assets/48.webp)

所以LSTM成功通过一系列复杂的设计让长梯度中有了一个自己可以决定的ft，这样至少定性上保证了训练过程中梯度的数值相对稳定，不至于变成0。

## 2026.10.14

下面开始正儿八经的多模态学习部分内容。

那么非常重要的一点就是用什么方式表示各个模态的特征。

![多模态学习中模态融合、协调和分裂三种方式](./course.assets/49.webp)

**Fusion**

需要考虑两个模态的差异。

差异小 homogeneous: 轻量、简单的融合方式

差异大 heterogeneous: 复杂、可学习的融合方式

Unimodal encoders can be jointly learned with fusion network or pre-trained.

- 加法
- 乘法：内积、外积（可以模拟两个模态两两dimension之间的关系）、矩阵乘法、tensor fusion（见PPT，后续模态融合可用）

但是！tensor fusion之后，相当于把维度搞成模态指数倍了，这很要命，后续如果需要的矩阵乘法，矩阵一般都比较大怎么办？

使用Low rank fusion: 把一个大矩阵拆成多个行向量和列向量的乘积,参考 [知乎讲解](https://zhuanlan.zhihu.com/p/337833731)

- Gated fusion / Attention module
- Dynamic fusion
- Learning fusion representations

## 2026.10.21

如何衡量两个representation的相近性？

- Cosine similarity
- Pearson correlation 衡量线性相关性
- Kernel similarity function 先把两个representation用一个函数映射到一个更高维的空间，然后求向量内积

**CCA：Canonical Correlation Analysis**

![多模态学习笔记 · 图 50](./course.assets/50.webp)

利用CCA来对pair representation提高其表征的相关性。

**Contrastive learning**

老朋友了，用于representation对齐

最后还有一种Fission的方式，modalities < representations

比如对两个representation练三个encoder，分别编码 representation1, representation2和mixed representation

同时尽可能通过更多的discriminative和generative任务进行约束，以及约束不同representation之间的耦合程度，避免信息量冗余

其它的pretext tasks

- 学习图片相比于原图经过什么样的变换

## 2026.10.24

**Multimodal alignment**

建立两种模态之间的细粒度的对齐关联。

- Discrete alignment
- Continuous alignment
- Contextualized representation

attention的self attention 和cross attention主要的区别就是query用的到底是谁？

decoder模态提供query，encoder模态提供key和value

Position encoding同时使用sin和cos，也是考虑到不仅要绝对位置编码、相对位置也得编码

原始transformer里面提出的位置编码之间的点积仅仅取决于偏移量

![位置编码PE的点积计算公式](./course.assets/51.webp)

## 2026.10.28

ViT

**Improving ViT:Distillation**

为什么蒸馏一个大模型，往往比相同参数直接from scratch训练效果会好？

一方面去预测一个分类来对齐gt，另一方面用distillation token去对齐teacher model的输出结果分布

GPT1的finetune非常复杂，需要自己再设计对应的token

GPT2直接使用text去描述任务

GPT3 直接开始Zero-Shot和Few-shot时代；可以重复采样高质量数据提高其贡献；但是shot能力需要模型有足够的参数量来支持。

GPT4 正式开始close-ai时代，主要用的是RLHF来对齐人类的偏好。

LLaMA:用相对大的数据量，去训练相对小参数的模型，以为了让更多人可以用上，实现一种群体智能

LLaMA 2 的 70B 版本用了 GQA（grouped-query attention），几个 query head 共用一组 K、V。

![多模态学习中三种注意力机制的对比](./course.assets/52.webp)

K,V 不会改变，KV-Cache，也不太够，然后就继续进行group共享等

**LoRA**

- 把 BA 合并进原来的权重之后，inference 不额外增加延迟
- 非常广泛的应用
- 初始化 $\Delta W = BA$, $B=0,A=N(0,\sigma ^2)$,一方面保证初始输出的稳定，另一方面保证初期梯度能被反传回去。
