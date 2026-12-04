---
title: "Telepath"
summary: "Telepath drives laboratory robot arms and instruments over ESP8266 wireless nodes from MediaPipe hand tracking, with gesture commands, workspace boundaries and record-and-replay of taught motions."
year: "2021"
kind: system
keywords: [gesture control, hand tracking, laboratory robotics, wireless control, telemetry]
stack: [Python, MediaPipe, TensorFlow Lite, OpenCV, Django, ESP8266, Flutter, Firebase]
figure: telepath
links:
  - label: code
    url: "https://github.com/notabota/telepath"
order: 6
underReview: false
media:
  - type: gallery
    images:
      - src: ../../assets/projects/telepath/arm-wiring.jpg
        alt: "The base of the robot arm seen from above, with a bundle of coloured jumper wires running from its motors to a development board."
      - src: ../../assets/projects/telepath/arm-side.jpg
        alt: "A small wooden robot arm on a wooden floor, wired through jumper cables to a development board with a blue light, with a lit red LED and a sensor module beside it."
    caption: "A robot arm and its wireless control board. Jumper wires run from the arm to the ESP8266 board that receives its commands."
  - type: gallery
    images:
      - src: ../../assets/projects/telepath/app-home.png
        alt: "Phone app home screen in Vietnamese: the last activation, a temperature sensor card reading 37.25 °C, action buttons for power, control panel and search, and an activity timeline."
      - src: ../../assets/projects/telepath/app-control-panel.png
        alt: "Phone app control panel in Vietnamese with cards grouped as environment, image and interaction: smoke, light, humidity, camera, image and livestream."
      - src: ../../assets/projects/telepath/app-readings.png
        alt: "Phone app environment screen in Vietnamese with a card of readings each for voltage, sound and temperature."
    caption: "The phone app: the home screen with the latest sensor reading and the activity timeline, the control panel for the devices, and the environment readings for voltage, sound and temperature."
  - type: image
    src: ../../assets/projects/telepath/control-panel.png
    size: full
    alt: "Desktop control panel in Vietnamese with one card per sensor: light, temperature, humidity, location, distance, smoke, sound and image, each marked active or off."
    caption: "The desktop control panel. Each sensor has a card that shows whether it is active: light, temperature, humidity, location, distance, smoke, sound and image."
  - type: image
    src: ../../assets/projects/telepath/dashboard-charts.png
    size: full
    alt: "Two dashboard charts in Vietnamese: a line chart of rainfall by month and a bar chart of temperature by month."
    caption: "Overview charts on the desktop dashboard: rainfall as a line chart and temperature as a bar chart, by month."
---

Telepath is a wireless control system for laboratory robots and instruments, driven by hand. The operator moves a hand in front of a camera, and the robot arms and instruments on the bench follow over a wireless link.

MediaPipe tracks 21 landmarks on the hand in every camera frame. The pose of the hand sets a target for each joint of the arm continuously, so the arm follows the hand as it moves, and a set of gestures changes the mode: a pinch closes the gripper, opening the hand releases it, a pointing gesture selects a device, and a raised palm stops.

Each robot arm and instrument on the bench is a wireless node built on an ESP8266 board, and the operator selects which one to drive. Commands stream out to the selected node while its joint angles and sensor readings stream back, and a phone app and a desktop app show them as live charts beside a control panel for every device.

Each arm has a workspace boundary that it does not leave, however far the hand reaches, and the stop gesture halts every node at once. A motion taught by hand can be recorded and replayed as a procedure, so an experiment step is shown once and then repeated by the arm.

The hand tracker is based on hand-gesture-recognition-using-mediapipe by Kazuhito00, which is released under the Apache 2.0 licence.
