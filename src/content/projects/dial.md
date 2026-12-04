---
title: "DIAL"
summary: "A parameter-efficient adapter sets how often a language model refuses through one scalar input; its change to the hidden state is monotone in that input and bounded by a closed form computed from its weights, a bound reached exactly on all five evaluated models."
year: "2026"
kind: research
role: "Sole author"
keywords: [LLM safety, refusal control, parameter-efficient fine-tuning]
stack: [PyTorch, Transformers, LoRA]
figure: dial
links:
  - label: paper
    url: /media/dial/paper.pdf
  - label: poster session
    url: "https://neurips.cc/virtual/2026/loc/sydney/poster/150583"
  - label: code
    url: "https://github.com/notabota/DIAL"
note: "NeurIPS 2026, main track"
order: 1
underReview: false
media:
  - type: video
    src: /media/dial/poster-video.mp4
    poster: /media/dial/poster-video.jpg
    alt: "Narrated walk through the DIAL poster: the volume-knob idea, a control value with no ceiling, building the formula, the theorem that the change has a ceiling, and the ceiling measured in practice."
    caption: "The NeurIPS 2026 poster video, narrated: the idea, the problem with an unbounded control value, how the formula is built, the ceiling theorem and the measurements."
  - type: image
    src: ../../assets/projects/dial/architecture.png
    size: half
    alt: "Pipeline from the prompt s through the base model with LoRA to the hidden state h(s), the sum h plus delta, the unembedding W_U and the logits; the dial c feeds delta = sigma(g) times tanh(c/T) times tanh(u)."
    caption: "Architecture. The hidden state from the base model and LoRA receives the DIAL residual δ; the dial c enters through tanh(c/T), which bounds δ."
  - type: image
    src: ../../assets/projects/dial/residual-bound.png
    size: half
    alt: "Log-log plot of the residual L-infinity norm against control magnitude: DIAL flattens near 0.5 while two FiLM seeds rise linearly to about 270."
    caption: "Residual L∞ norm against the control magnitude |c| on Llama-3.1-8B. DIAL saturates at σ(g_max) ≈ 0.504; FiLM grows linearly to about 269 at |c| = 10⁴, 534 times DIAL."
  - type: image
    src: ../../assets/projects/dial/poster.png
    size: full
    alt: "The DIAL poster in six numbered panels: residual norm against the control value, the architecture with two theorems and a lemma, the bound on five base models, matched FiLM variants, the refusal trade-off and the scope of the bound."
    caption: "The NeurIPS 2026 poster."
  - type: file
    href: /media/dial/poster.pdf
    label: "NeurIPS 2026 poster"
    caption: "Poster, one page"
  - type: slides
    pages:
      - ../../assets/projects/dial/talk/01.jpg
      - ../../assets/projects/dial/talk/02.jpg
      - ../../assets/projects/dial/talk/03.jpg
      - ../../assets/projects/dial/talk/04.jpg
      - ../../assets/projects/dial/talk/05.jpg
      - ../../assets/projects/dial/talk/06.jpg
      - ../../assets/projects/dial/talk/07.jpg
      - ../../assets/projects/dial/talk/08.jpg
      - ../../assets/projects/dial/talk/09.jpg
      - ../../assets/projects/dial/talk/10.jpg
      - ../../assets/projects/dial/talk/11.jpg
      - ../../assets/projects/dial/talk/12.jpg
      - ../../assets/projects/dial/talk/13.jpg
      - ../../assets/projects/dial/talk/14.jpg
      - ../../assets/projects/dial/talk/15.jpg
      - ../../assets/projects/dial/talk/16.jpg
      - ../../assets/projects/dial/talk/17.jpg
      - ../../assets/projects/dial/talk/18.jpg
      - ../../assets/projects/dial/talk/19.jpg
      - ../../assets/projects/dial/talk/20.jpg
    deck: /media/dial/lab-talk.pdf
    alt: "DIAL lab talk: the idea, how a language model writes a reply, ways to steer a model, the requirements for a dial, the formula and adapter, the theorems, the evidence and the summary."
    caption: "Lab presentation, from how a language model writes a reply to the theorems and the refusal results."
---

DIAL is a parameter-efficient adapter that controls, through a single scalar input, how often a language model refuses. Its change to the model's hidden state is monotone in that input and bounded for every input and every control value, and the bound is computed in closed form from the adapter's weights. In experiments the refusal rate also changes monotonically with the input.

It is trained jointly with LoRA and evaluated on five base models from four architecture families, against steering, conditioning and fine-tuning baselines. The bound is tight in practice: at a large control value the realised change reaches it exactly, with a ratio of 1.000 on all five models. DIAL also gives a wider range of refusal control than a feature-wise linear modulation (FiLM) baseline trained with the same objective, +0.52 against +0.44 on HarmBench and +0.63 against +0.46 on AdvBench, averaged over three paired seeds.
