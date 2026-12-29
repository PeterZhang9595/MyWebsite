---
title: "生成模型基础笔记"
description: "把 encoder 丢掉之后，拿什么东西喂给 decoder？"
tags: ["生成模型","课程笔记"]
order: 3
lang: "zh"
slug: "notes/topic-e2ebc59779/foundations"
draft: false
publishedAtOverride: "2026-12-28T16:35:00+08:00"
updatedAtOverride: "2026-12-28T16:35:00+08:00"
---

## 2026.9.15

Vanilla autoencoder is not a generative model.

但事实上，x-h-x'这个过程，并不能作为生成模型的管线，因为x的分布我们并不知道，或者说我们反而是很想知道x的分布的。

但是如果可以把h约束成一个已知的分布，那么在训练之后，把encoder丢掉，直接从h中采样出来一个东西，丢给一个decoder。

但是问题是，如何把h变成一个distribution?

![生成模型基础笔记 · 图 1](./foundations.assets/01.webp)

先验分布类型，用神经网络预测参数，用重参数化技巧方便反向传播。

为了尽量让h是known的分布，使用KL进行分布的约束。

总结：

![生成模型基础笔记 · 图 2](./foundations.assets/02.webp)

在自动微分反传中处理 离散分布：对重参数化trick的一些推广（看对应论文）

**Gumbel-Softmax distribution**

离散隐变量（很多时候是数据标签信息，是可解释的）是值得用的，但是离散隐变量天然和神经网络反向传播不兼容。在有少量标注数据的semi-supervised learning中这很有用。

我们设想这样的场景：还是一个想要实现图像生成的auto-encoder，不过这次图像的种类本身没有那么复杂，比如说仅仅是0-9这十个数字，所以我们就希望latent-space可以简单一点，只用10个离散的标签作为latent表征变量。

这是一个非常好的想法，但是事实上，这种离散的category分布抽样是完全不可导的，因此这个神经网络难以优化。

而本篇论文本质上就是，把抽样得到one-hot向量这个argmax的离散过程，连续化为一个生成gumbel-softmax的软向量过程。

此处省略大量数学推导，看下面的（2）式即可。其中的g是极值分布作为噪音，它通过增加扰动来避免每次都得到相同的结果（此处不使用高斯噪音是因为给每个 logit 加上独立的标准 Gumbel 噪声再取 argmax，恰好就相当于按 softmax 给出的概率采样）

![生成模型基础笔记 · 图 3](./foundations.assets/03.webp)

![生成模型基础笔记 · 图 4](./foundations.assets/04.webp)

然后就OK了，这个y向量作为编码的latent函数被传入decoder。

只不过这里类似于标准正态分布在连续latent space里面的约束，需要对这个category分布也施加一个和uniform分布的kl-divergence。

由于噪声g和策略 $\pi$以加法的形式成功解耦，所以这里是可以反传的。

![ST-Gumbel-softmax的反向传播流程](./foundations.assets/05.webp)

**利用temperature可以在训练后期逼近argmax，但同时保持可微分。**

但是在一些其它任务中，后面的部分需要唯一离散选择（比如强化学习选往左或者往右），那么本篇研究提出了ST-Gumbel-softmax，这里搞了一个trick，虽然数学上不成立，但是实践中还是可以的，就是前向的时候传One-hot，反向的时候用软向量做反向传播。

流形 vs 正态分布采样？

## 2026.09.22

**Probabilistic view of VAE**

生活中的各种标签，本质上就是一个latent code z

假设数据x的生成受到z的引导，而z本身也服从一个prior distribution

![VAE概率视角下生成模型的核心流程与相关问题](./foundations.assets/06.webp)

![最大似然方法的公式](./foundations.assets/07.webp)

但是由于z本身也属于是高维数据，所以这个积分过程是不可算的。

![生成模型基础笔记 · 图 8](./foundations.assets/08.webp)

相关数学公式证明见PPT。

![生成模型相关的数学公式推导图](./foundations.assets/09.webp)

![生成模型相关的概率不等式推导过程](./foundations.assets/10.webp)

第一项可以理解为重建损失。

### DAE

在输入部分直接加上噪声。

![生成模型基础笔记 · 图 11](./foundations.assets/11.webp)

即使学了identity map，也依然是non-zero loss，说明依然可以train的动。

![生成模型基础笔记 · 图 12](./foundations.assets/12.webp)

最好用的加噪方式：Mask as noise(MAE)

还有相似的DAE:BERT

但总的来说DAE更多是为了训练出一个好的encoder而不是一个好的decoder。

### VQ-VAE

作用：把图片转化为离散token，因此可以用transformer架构（next token prediction）进行多模态联合的训练。

一般用于当语言模型远远强于图片处理任务时，就用VQ-VAE来实现图片的token化来“追赶”语言模型。

主要是image本身可以视作是连续的，那么如何将它转化为有限的、离散的token?

![VQ-VAE模型的结构](./foundations.assets/13.webp)

注意，argmin涉及sort操作，所以无法计算导数。

这里用的是stop-gradient方法，相当于绕开了 $z_e \rightarrow e_{idx}$这个过程，直接把传给 $e_{idx}$的数据传回给 $z_e$。

![使用 ||x - f(z_d)|| 作为损失时](./foundations.assets/14.webp)

encoder的梯度虽然有一些偏差，但是practically work

我们的目标肯定是希望 $z_e,z_d$越接近越好，然而我们最终都不得不面临绕过argmin这个问题。

Stop gradient 前向的时候原样照抄，反向的时候这条路就断了。要是还有别的路，梯度照样可以传回去。

**那codebook怎么练呢？**

由于在reconstruction那条路径上，梯度传不回codebook，所以要单独拿出来进行训练

为了训练稳定性，采取如下的方式，分别只固定一个，然后尽量减少二者间的差距。

![生成模型基础笔记 · 图 15](./foundations.assets/15.webp)

实际应用的时候，每个image需要对应多个token以保证相应的表达能力。

![VQ-VAE的核心损失计算与码本向量更新的相关内容](./foundations.assets/16.webp)

### VQ-VAE-2

![层次化VQ-VAE和多阶段图像生成架构](./foundations.assets/17.webp)

使用两层token，以及一个autoregressive模型去学习什么样的token分布是合理的token分布，以实现和VAE类似的从先验分布中采样的环节。

![VQ-VAE训练的两个阶段算法](./foundations.assets/18.webp)

## 2026.09.29

score后面除以 $\sqrt{d_k}$的目的是？
如果维度太高，方差过大的话，最后经过softmax之后会造成大的值接近1，小的值接近0，这会造成梯度信号直接完蛋。

![Attention计算示例](./foundations.assets/19.webp)

Attention尽管是一个非线性的算子，但是从本质上来说它只是收集和组织信息，而不是加工处理信息。

**Practice 一下 Multihead-attention的代码实现。**

![生成模型基础笔记 · 图 20](./foundations.assets/20.webp)

### Layer Normalization

![生成模型基础笔记 · 图 21](./foundations.assets/21.webp)

对bxs个token，全部进行自己的归一化。

### 两种不同框架

![生成模型基础笔记 · 图 22](./foundations.assets/22.webp)

早期Post-LN的超参数调制非常的困难。

后期发现Pre-LN+warmup学习率的组合可以带来更稳定的训练。

### Position embedding

#### Absolute positional encoding

扩展性比较糟糕，处理长序列也比较糟糕。

![生成模型基础笔记 · 图 23](./foundations.assets/23.webp)

#### Relative position encoding

#### Rotational position encoding

最典型的就是RoPE

绝对位置编码是在token与投影矩阵计算之前就已经与原始token结合了，而RoPE则一般发生在投影之后，进行attention计算之前。

所以这里就相当于对 $q_m,k_n (n \lt m)$进行处理，使其计算结果中既包含二者间相对位置信息，又不含绝对位置信息（意义不大）

这里相当于要在内积上下手。

相当于q,k内积之后的结果要能体现出相对位置关系。

**为啥RoPE高维的时候要先划分成d/2组？**

主要原因是，在高维空间里面不存在单一的旋转角，这会带来极大的复杂性问题。所以为了能够依然沿用二维平面里面旋转编码的良好性质。

这个方法主要的核心动机是：把原始d维表示的向量，拆成d//2个不同频率的子空间。让每个不同的子空间去尝试捕捉不同距离的内容。

<https://www.zhihu.com/search?type=content&q=RoPE>

当 $\theta_i$大的时候，余弦函数频率低，(n-m)动一点，内积就会出现大变化，但是动多了，反而转回来，没啥分辨率了。

反之亦可以明白。

具体可以看一下上面的链接，展示了RoPE的远距离衰减性。

可能会有这样的疑惑：这样岂不是和q,k内部本身的数值分布有很大关系？你说得对，但是由于RoPE以及分组是固定的，所以只需要让Q,K,V大矩阵在训练中不断学习就可以了。

![解释了训练好的模型中q和k各维度的数值分布规律](./foundations.assets/24.webp)

## 2026.10.13

AR model

虽然感受野变小，但是计算量本身没有任何的改变。

去看一下pytorch的设计源码

<https://github.com/pytorch/pytorch/blob/main/torch/nn/modules/activation.py>

<https://github.com/pytorch/pytorch/blob/main/torch/nn/functional.py>

<https://github.com/pytorch/pytorch/tree/main/torch/optim>

### 大模型训练

- Gradient accumulation:GPU容量无法承担想要的batch size能够支持的计算量，因此多次反传gradient积累，最后除以总的gradient step数量
- Small dropout:
- Learning rate warmup

**Evalutation:Perplexity**

Training loss：下降的很快、到很低的水平，也不是好事，也要配合看一下test loss

但是如果忘了加casual mask，test和training的loss都很低

但是推理的时候，就抓瞎了

### 如何推理sampling?

- Stochastic sampling
- 从top-k里面uniform sample
- Greedy search
- Beam search

## 2026.10.16

**GAN**

在生成模型领域存在这样的一种信仰，它源自一条数学原理。

![生成模型基础笔记 · 图 25](./foundations.assets/25.webp)

这个意思是，虽然表达高维空间里面的分布（比如图片的分布）非常难，但是表达高维空间里面一个良定义的简单分布（比如正态分布、均匀分布）却相对简单，那么我们可以从这样的简单分布里面采样出一个高维的向量Z，然后用一个高维映射函数去逆变换Z，这样最后我们就成功拟合了高维空间分布的accumulative function。

所以，用神经网络去逼近这个高位映射函数，就是很多生成模型的底层信仰。

GAN is a kind of implicit generative model

![显式模型和隐式模型的区别](./foundations.assets/26.webp)

后面引入了描述两个分布的方法：f-divergence，关键在于f函数的要求以及divergence的定义方式。

在GAN的训练过程中，我们有一个已知的图片的分布以及一个图片生成器对应的分布，在训练过程中我们就希望这二者的divergence能够尽可能地低。

![生成模型基础笔记 · 图 27](./foundations.assets/27.webp)

注意这里的divergence选的是相对对称的jensen-shannon-divegence

但是这里的两个分布都是很难估计的。

所以要做出一些工程上的妥协。

![生成模型基础笔记 · 图 28](./foundations.assets/28.webp)

所以就需要建立一个二分类判别器预测概率去判断x来自于哪个分布，拟合

$$\frac{p_{*}(x)}{p_{*}(x)+p_{\theta}(x)}$$

然后把 $p_{\theta}$表示出来。

![生成模型基础笔记 · 图 29](./foundations.assets/29.webp)

![生成器Gθ(z)的训练过程](./foundations.assets/30.webp)

![生成对抗网络（GAN）对抗训练对应的核心目标函数](./foundations.assets/31.webp)

这就是f-divergence宇宙下GAN从概率论到最后的神经网络设计的自顶向下的框架。

## 2026.10.23

**WGAN**

![生成模型基础笔记 · 图 32](./foundations.assets/32.webp)

用神经网络表示

![生成模型中WGAN的公式](./foundations.assets/33.webp)

从而

![WGAN的核心目标函数内容](./foundations.assets/34.webp)

但是如何对 $f_{\theta'}$这个神经网络施加对应的L1-Lipchitz约束？

- Weight clipping:直接简单粗暴的截断权重

![WGAN算法的伪代码](./foundations.assets/35.webp)

注意这里没有使用带有动量的优化器如adam等而是直接使用RMSProp

- Gradient penalty

1-lipschtiz 需要它的gradient在各点的norm接近1

![Wasserstein距离的公式及其优化目标](./foundations.assets/36.webp)

### Scaling up GANs for Text-to-Image Synthesis

下图这个动态kernel其实并不算太有新意，不同kernel的权重使用softmax生成。

![GigaGAN高容量文本到图像生成模型的结构示意图](./foundations.assets/37.webp)

![公式（5）描述的第ℓ层特征图更新过程](./foundations.assets/38.webp)

![介绍了GigaGAN的多尺度图像金字塔输出设计](./foundations.assets/39.webp)

![生成模型基础笔记 · 图 40](./foundations.assets/40.webp)

![生成模型基础笔记 · 图 41](./foundations.assets/41.webp)

## 2026.10.28

![生成模型相关的前向加噪的链式法则内容](./foundations.assets/42.webp)

用这一套是可以计算出准确的解的，但是在实际训练过程中我们只能用这个解向量作为一个训练目标，因为它必须带有x0的条件。

![真实反向去噪的链式法则相关内容](./foundations.assets/43.webp)

![以问答形式探讨“神经网络的反向去噪”不能乘出准确结果的原因](./foundations.assets/44.webp)

## 2026.11.6

**RL Framework**

### REINFORCE算法 最朴素的policy gradient

![REINFORCE算法最朴素的policy gradient流程](./foundations.assets/45.webp)

Instruction finetune的时候常常会面临生成的是好token，但不是好句子的问题，因此要用一个奖励函数模型给整段回答打分。我们希望期望奖励越大越好。麻烦的是，中间采样了一个个离散的 token，没法顺着采样这一步直接把梯度传回去，因此要用一些强化学习的方法。（P.S. 我真觉得你得好好整理一下CS285，现在剩下来的东西不是很多）

使用这个数学的log-derivative trick:

![数学中的一个事实](./foundations.assets/46.webp)

![生成模型基础笔记 · 图 47](./foundations.assets/47.webp)

这下就好办了，可以用深度学习中batch的统计量大数定律来逼近梯度了，快哉快哉。

**Importance Sampling**

由于generate 一个rollout很多时候比update参数要贵，所以为了节约成本和提高训练稳定性，我们需要复用数据，这时引入importance sampling。

![利用旧模型θold生成K个响应{sk}](./foundations.assets/48.webp)

![重要性采样公式推导过程](./foundations.assets/49.webp)

![生成模型中利用重要性采样计算损失函数及其梯度的公式](./foundations.assets/50.webp)

反向设计上面的函数，自动求导之后得到我们目标的梯度。

**PPO**

![PPO算法的公式及演变](./foundations.assets/51.webp)

![PPO（近端策略优化）的训练循环步骤](./foundations.assets/52.webp)

## 推理加速

在自回归框架下，训练速度还是蛮快的，但是推理是一件很困难的事情，生成一个T个token的句子意味着需要调用T次自回归前向传播，即使使用了KV Cache，依然是一个糟糕的串行生成过程。

<https://arxiv.org/pdf/2310.15141>

<https://huggingface.co/blog/assisted-generation>

### Speculative decoding

![Speculative decoding投机解码的核心执行流程](./foundations.assets/53.webp)

![生成模型基础笔记 · 图 54](./foundations.assets/54.webp)

这里这个残差分布比较神秘，p是草稿分布，q是大模型目标分布。

注意这里计算的是每个小词x的概率，X是被p生成出来的词。

![Speculative decoding相关的概率规则说明内容](./foundations.assets/55.webp)

![Speculative解码里残差概率分布的归一化计算逻辑](./foundations.assets/56.webp)

这里更多是为了满足概率密度分布数学性质的一种构造设计，这样就实现了无损加速。

现在有的工作不再用两个模型，而是直接把大模型上一层算出来的最高层语义特征喂给一个很轻量的单层解码器。

高负载的时候一般会关闭投机解码。

### 剪枝

**Transformer pruning**

<https://arxiv.org/pdf/1905.10650>

比如多头注意力的推理场景中，尤其是单独Encoder和Decoder场景中把多个注意力直接砍成一个没啥太大损失。

但是在Encoder-Decoder交叉的场景中，可能多头会更重要一些。

注意这里只是说明推理的时候，不代表训练的时候MHA没用。

<https://docs.pytorch.org/tutorials/intermediate/pruning_tutorial.html>

`torch.nn.utils.prune`

GQA,MQA,MLA 结构更规整的“prun"方案。

这个教程最大的收获是提供一个pytorch中的hook机制。

```Python
import torch
import torch.nn as nn

# 1. 定义一个普通的嵌套网络
class SampleNet(nn.Module):

    def __init__(self):
        super().__init__()
        self.block1 = nn.Sequential(
            nn.Linear(4, 8),
            nn.ReLU(),
        )
        self.head = nn.Linear(8, 2)

    def forward(self, x, scale=1.0):
        print("  [Model] 执行 block1...")
        h = self.block1(x)
        print("  [Model] 执行 head...")
        out = self.head(h) * scale
        return out

# 2. 封装一个工程化的钩子管理器（最佳实践：避免内存泄漏）
class HookManager:

    def __init__(self):
        self.handles = []
        self.saved_features = {}  # 用于存放抓取的中间特征

    def register_pre_hook(self, module, name):
        """注册前置钩子：支持捕获 args 和 kwargs"""

        def pre_hook_fn(mod, args, kwargs):
            x = args[0]
            print(
                f"-> [Pre-Hook @ {name}] 捕获输入: shape={x.shape},"
                f" max={x.max().item():.2f}, kwargs={kwargs}"
            )

            # 修改输入：将输入限制在 [-2.0, 2.0] 之间，防止异常值破坏后续计算
            clamped_x = torch.clamp(x, min=-2.0, max=2.0)
            if not torch.equal(x, clamped_x):
                print(
                    f"   [Pre-Hook @ {name}] 检测到越界值，已将输入截断至 [-2, 2]"
                )

            # 返回新的 (args, kwargs) 会直接替换传给 forward 的参数；若返回 None 则不修改
            return (clamped_x,), kwargs

        handle = module.register_forward_pre_hook(pre_hook_fn, with_kwargs=True)
        self.handles.append(handle)

    def register_post_hook(self, module, name, amplify=1.0):
        """注册后置钩子：抓取特征并可选地修改层输出"""

        def post_hook_fn(mod, args, kwargs, output):
            # 1) 抓取特征：必须 detach()，否则计算图会一直被引用导致显存泄漏
            self.saved_features[name] = output.detach().clone()
            print(
                f"<- [Post-Hook @ {name}] 捕获输出: shape={output.shape},"
                f" 均值={output.mean().item():.4f}"
            )

            # 2) 修改输出：如果 amplify != 1.0，则返回一个新张量替换原输出
            if amplify != 1.0:
                print(
                    f"   [Post-Hook @ {name}] 将该层输出放大 {amplify} 倍再传给下一层"
                )
                return output * amplify
            return None

        handle = module.register_forward_hook(post_hook_fn, with_kwargs=True)
        self.handles.append(handle)

    def remove_all(self):
        """统一卸载所有钩子"""
        for h in self.handles:
            h.remove()
        self.handles.clear()
        print("\n[System] 所有钩子已安全卸载。")

# ================= 运行演示 =================
torch.manual_seed(42)
model = SampleNet()
manager = HookManager()

# 在不同层级挂载钩子
manager.register_pre_hook(model, name="SampleNet(顶层)")
manager.register_post_hook(
    model.block1[0], name="block1.Linear", amplify=1.0
)  # 仅观察抓取
manager.register_post_hook(
    model.head, name="head", amplify=0.5
)  # 观察并修改输出

# 检查底层字典：可以看到钩子已经注册进对应的私有 OrderedDict 中
print("head._forward_hooks 内部存储:", model.head._forward_hooks)
print("-" * 60)

# 构造包含异常大值 (10.0) 的输入数据
dummy_input = torch.tensor([[10.0, -0.5, 0.2, 1.5]])

# 执行一次前向传播
final_output = model(dummy_input, scale=2.0)

print("-" * 60)
print("最终模型输出:", final_output)
print(
    "外部获取到的 block1.Linear 中间特征:",
    manager.saved_features["block1.Linear"],
)

# 任务结束，清理钩子
manager.remove_all()
```

![这张表格展示了两种PyTorch前向钩子的核心区别](./foundations.assets/57.webp)

### 量化

<https://arxiv.org/pdf/2203.10705>

**Compression of Generative Pre-trained Language Models via Quantization**

![对应前述生成预训练语言模型量化论文的核心量化技术细节](./foundations.assets/58.webp)

![生成模型基础笔记 · 图 59](./foundations.assets/59.webp)

![基于量化的生成预训练语言模型压缩方法的训练工作流](./foundations.assets/60.webp)

这里用到了基于对比学习的蒸馏训练。

![生成模型推理加速中量化相关的Token级对比蒸馏内容](./foundations.assets/61.webp)

还有一篇，量化涉及到的数学比较复杂，开摆了。

**GPTQ: ACCURATE POST-TRAINING QUANTIZATION**

**FOR GENERATIVE PRE-TRAINED TRANSFORMERS**

<https://arxiv.org/pdf/2210.17323>

hugging-face:<https://huggingface.co/docs/transformers/quantization/concept_guide>

### 蒸！

开山之作是Hinton等人的

Distilling the Knowledge in a Neural Network

基本思想就是让轻量学生模型去学习教师模型的输出的概率分布。

![生成模型推理加速相关内容里](./foundations.assets/62.webp)

![蒸馏相关的模型训练示意图](./foundations.assets/63.webp)

这里实现的时候有一点工程上的细节，就是这个温度T有一个补偿。

![知识蒸馏相关的梯度推导内容](./foundations.assets/64.webp)

反向传播的时候梯度应该乘上 $T^2$与硬标签损失对齐

```Python
import torch
import torch.nn as nn
import torch.nn.functional as F

class KnowledgeDistillationLoss(nn.Module):
    def __init__(self, temperature: float = 4.0, alpha: float = 0.7):
        """
        Args:
            temperature: 蒸馏温度 T (> 1)
            alpha: 软目标损失权重；硬标签损失权重为 (1 - alpha)
        """
        super().__init__()
        self.T = temperature
        self.alpha = alpha

    def forward(
        self,
        student_logits: torch.Tensor,
        teacher_logits: torch.Tensor,
        labels: torch.Tensor,
    ) -> torch.Tensor:
        # 1. 软目标损失：使用 log_target=True 提升数值稳定性
        # 注意：输入分别是学生和教师在温度 T 下的 log-probabilities
        log_q_T = F.log_softmax(student_logits / self.T, dim=-1)
        log_p_T = F.log_softmax(teacher_logits / self.T, dim=-1)

        # KL(p_T || q_T) 对 z_i 的梯度与交叉熵完全一致，乘 T^2 补偿 1/T^2 缩放
        soft_loss = F.kl_div(
            log_q_T,
            log_p_T,
            reduction="batchmean",
            log_target=True,
        ) * (self.T ** 2)

        # 2. 硬标签损失：始终在 T = 1 下计算
        hard_loss = F.cross_entropy(student_logits, labels)

        # 3. 加权总损失
        return self.alpha * soft_loss + (1.0 - self.alpha) * hard_loss
```

pytorch官方教程:在cifar10上面进行蒸馏 <https://docs.pytorch.org/tutorials/beginner/knowledge_distillation_tutorial.html>

Hugging face的小教程：<https://huggingface.co/blog/Kseniase/kd>

这里面关于利用生成式方法进行data-free蒸馏部分的内容还是比较有意思的。

Hugging face 文档（偏实操，先不看了）

<https://huggingface.co/docs/trl/distillation_trainer>

蒸馏图片分类模型：<https://huggingface.co/docs/transformers/tasks/knowledge_distillation_for_image_classification>

#### Diffusion model的蒸馏

**Progressive Distillation for Fast Sampling of Diffusion Models**

让学生一步蒸馏老师两步，DDIM确定性采样，拟合v

这里是一个LCM的教程：

<https://huggingface.co/docs/diffusers/training/lcm_distill>

以及其中Accelerate库的quick tour:<https://huggingface.co/docs/accelerate/quicktour>

或许后续可以去进一步了解一下常见的训练框架：deepspeed，FSDP

#### LLM的蒸馏

<https://meta-pytorch.org/torchtune/0.4/tutorials/llama_kd_tutorial.html>
