---
title: "VerAct"
summary: "A language model proposes each action and a Z3 solver checks it against the rules before it runs. Across 1,080 episodes on four language models VerAct reaches 80.1% task success, 7.2 points above ReAct, with zero constraint violations."
year: "2026"
kind: research
role: "Sole author"
keywords: [LLM agents, formal verification, neuro-symbolic AI]
stack: [Python, Z3]
figure: veract
links:
  - label: paper
    url: "https://www.researchgate.net/publication/414529534_VerAct_A_Two-Layer_Architecture_for_Provably_Safe_LLM_Agent_Planning"
  - label: code
    url: "https://github.com/notabota/VerAct"
note: "CITA 2026, Springer LNCS"
order: 2
underReview: false
media:
  - type: image
    src: ../../assets/projects/veract/architecture.png
    size: full
    alt: "Flow from state and constraints to the LLM proposer, its candidate actions, and the Z3 verifier; a satisfiable candidate executes, an unsatisfiable one returns feedback to the proposer."
    caption: "Architecture. The language model proposes candidate actions; Z3 executes the first candidate that satisfies the constraints and otherwise returns the unsatisfiable core as feedback."
  - type: table
    columns: [Method, Success, Violations, Guarantee]
    rows:
      - [Oracle, "100.0%", "0.0%", Ground truth]
      - [VerAct, "80.1%", "0.0%", SMT-sound]
      - [ReAct, "72.9%", "14.9%", None]
      - [ReAct-CoT, "68.4%", "6.5%", None]
      - [ReAct-Conservative, "61.6%", "3.4%", None]
      - [Random-Safe, "51.9%", "0.0%", SMT-sound]
      - [LLM-Check, "42.7%", "0.0%", Best-effort]
      - [Code-Check, "15.4%", "2.2%", None]
    emphasis: 1
    caption: "Results averaged across four LLMs. VerAct has no violations and the highest success of the safe methods; the oracle row is the ground truth."
  - type: slides
    pages:
      - ../../assets/projects/veract/slides/01.jpg
      - ../../assets/projects/veract/slides/02.jpg
      - ../../assets/projects/veract/slides/03.jpg
      - ../../assets/projects/veract/slides/04.jpg
      - ../../assets/projects/veract/slides/05.jpg
      - ../../assets/projects/veract/slides/06.jpg
      - ../../assets/projects/veract/slides/07.jpg
      - ../../assets/projects/veract/slides/08.jpg
      - ../../assets/projects/veract/slides/09.jpg
      - ../../assets/projects/veract/slides/10.jpg
      - ../../assets/projects/veract/slides/11.jpg
      - ../../assets/projects/veract/slides/12.jpg
      - ../../assets/projects/veract/slides/13.jpg
      - ../../assets/projects/veract/slides/14.jpg
      - ../../assets/projects/veract/slides/15.jpg
      - ../../assets/projects/veract/slides/16.jpg
      - ../../assets/projects/veract/slides/17.jpg
      - ../../assets/projects/veract/slides/18.jpg
      - ../../assets/projects/veract/slides/19.jpg
      - ../../assets/projects/veract/slides/20.jpg
      - ../../assets/projects/veract/slides/21.jpg
      - ../../assets/projects/veract/slides/22.jpg
      - ../../assets/projects/veract/slides/23.jpg
    deck: /media/veract/slides.pdf
    alt: "VerAct conference talk at CITA 2026: problem, architecture, soundness, experiments, results, limitations and appendix."
    caption: "Conference talk, CITA 2026, Ha Long Bay."
---

Adding a large language model (LLM) verification step to a ReAct agent lowers its task success from 72.9% to 42.7%, a 41% relative drop. VerAct separates neural action proposal from symbolic safety verification: an LLM proposes each action and a Z3 satisfiability modulo theories (SMT) solver checks it before execution.

Across 1,080 episodes and four frontier models it reaches 80.1% task success with zero constraint violations, 7.2 percentage points above ReAct (p < 0.001). The solver takes 45 ms per action on average against about 1.5 s for the language model, an overhead under 3%.
