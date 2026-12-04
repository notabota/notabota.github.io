---
title: "Small-vehicle detection for high cameras"
summary: "A modified Detectron2 finds small vehicles in low-resolution footage from high-mounted traffic cameras."
year: "2023"
kind: system
role: "Author"
keywords: [small object detection, super-resolution]
stack: [Detectron2, PyTorch, Real-ESRGAN]
figure: detect
links:
  - label: code
    url: "https://github.com/notabota/Optimized-Detectron2-for-high-altitude-traffic-monitoring-camera"
order: 3
underReview: false
media:
  - type: image
    src: ../../assets/projects/small-vehicle-detection/camera-frame.jpg
    size: full
    alt: "Hazy view from a camera high above a large junction, with cars a few pixels across."
    caption: "Frame from a high-mounted traffic camera in Da Nang, 2 December 2022. At this height each vehicle covers a few pixels."
---

Traffic cameras mounted high above junctions see vehicles as a few pixels each. This project modifies Detectron2 and its hyperparameters, with super-resolution preprocessing, so that small vehicles in high-altitude, low-resolution footage are detected reliably.
