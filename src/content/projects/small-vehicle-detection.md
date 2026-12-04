---
title: "Small-vehicle detection for high cameras"
summary: "Tiled super-resolution and a modified Detectron2 find small vehicles in footage from high-mounted and aerial traffic cameras."
year: "2023"
kind: system
role: "Author"
keywords: [small object detection, super-resolution, tiled inference]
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

Traffic cameras mounted high above junctions, and aerial cameras, see vehicles as a few pixels each. The system splits each large frame into overlapping tiles and upscales every tile with Real-ESRGAN super-resolution. A Detectron2 detector, modified and with its hyperparameters tuned for small objects, detects and classifies the vehicles in each tile. The detections from all tiles are merged back into full-frame boxes that feed the vehicle counts of the traffic platform. Small vehicles in high-altitude, low-resolution footage are detected reliably.
