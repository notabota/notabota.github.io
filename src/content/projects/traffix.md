---
title: "Traffix"
summary: "A platform monitors traffic and forecasts congestion across Da Nang from the city's street cameras."
year: "2020 to 2024"
kind: system
role: "Software System Engineer, BK Engineering and Construction"
keywords: [object detection, traffic monitoring, congestion forecasting]
stack: [PyTorch, YOLOv8, OpenCV, Firebase, Flutter, React]
figure: traffix
links:
  - label: code
    url: "https://github.com/notabota/traffix"
note: "21 city cameras, about 25 million traffic events a day"
order: 2
underReview: false
media:
  - type: image
    src: ../../assets/projects/traffix/detection.jpg
    size: full
    alt: "Street camera frame with cars, motorcycles and a pedestrian, each in a coloured box labelled with a track id, a confidence and a class."
    caption: "Detection and tracking on a Da Nang street camera, 20 June 2022. Each box carries a track id, a confidence and a class."
  - type: image
    src: ../../assets/projects/traffix/route-map.png
    size: full
    alt: "Map of central Da Nang with a route marked in red across the Han River between two markers."
    caption: "Map view of the monitoring dashboard, with a route across the Han River in central Da Nang."
  - type: image
    src: ../../assets/projects/traffix/dashboard.png
    size: full
    alt: "Dashboard with the latest status of nearby major streets, monitored areas and street alerts."
    caption: "Dashboard home: the latest status of major streets, the monitored areas and alerts for each street."
---

IoT devices on 21 of Da Nang's city cameras run real-time vehicle detection with YOLOv8 at 60 frames per second and handle more than 50 vehicles per frame. A monitoring and congestion forecasting platform covers more than 200 city routes, and deployed areas recorded a 27% lower accident rate.

The project began as a 2022 high-school study of automatic traffic control for Da Nang. That study combined YOLOv7 detection, ENet lane segmentation and XGBoost congestion prediction, and its road trials ran in July 2022.
