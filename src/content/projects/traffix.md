---
title: "Traffix"
summary: "YOLOv8 edge devices on 21 of Da Nang's city cameras count vehicles and flag incidents, and a city platform forecasts congestion on more than 200 routes and recommends signal timing."
year: "2020 to 2024"
kind: system
role: "Software System Engineer, BK Engineering and Construction"
keywords: [object detection, multi-object tracking, incident detection, congestion forecasting, signal timing]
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

Traffix is a traffic intelligence system for the city of Da Nang. Edge devices on 21 of the city's cameras run real-time vehicle detection with YOLOv8 at 60 frames per second and handle more than 50 vehicles per frame. Each device tracks every vehicle, classifies its type, counts the flow of each lane and each turn, and flags incidents such as a stopped vehicle, a collision or a vehicle travelling the wrong way. ENet lane segmentation gives each camera the lanes its counts refer to.

A platform fuses the cameras into one live map of the city. It monitors and forecasts congestion across more than 200 city routes with an XGBoost model, and it recommends signal timing changes to traffic operators. Deployed areas recorded a 27% lower accident rate.
