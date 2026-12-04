---
title: "Dyslexia screening and support"
summary: "Screening questions, a read-aloud test and eye tracking help find and support children with dyslexia."
year: "2022 to 2023"
kind: early
role: "Team member"
keywords: [dyslexia screening, eye tracking, assistive technology]
stack: [Python, OpenCV, MediaPipe, Flutter, Node.js]
figure: pdas
links:
  - label: code
    url: "https://github.com/notabota/pdas_server"
note: "High-school science fair project"
order: 1
underReview: false
media:
  - type: image
    src: ../../assets/projects/pdas/gaze-trace.png
    size: full
    alt: "Line plot of gaze position over a 10-second reading, moving left to right and settling to the lower right."
    caption: "Gaze path recorded by webcam eye tracking during a 10-second reading. The child's name is removed."
  - type: image
    src: ../../assets/projects/pdas/gaze-trace-2.png
    size: full
    alt: "Line plot of gaze position over a 12-second reading, with long horizontal sweeps across the passage."
    caption: "Gaze path of a second child over 12 seconds, with long sweeps back across the passage. The name is removed."
---

A Flutter app asks spoken screening questions about common signs of dyslexia, such as reversed letters and difficulty with spelling. A read-aloud test transcribes the child reading a passage and counts the differences from the original text, and webcam eye tracking follows the child's gaze while reading. The records are kept on a web dashboard.
