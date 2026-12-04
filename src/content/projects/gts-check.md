---
title: "GTS Check"
summary: "GTS Check screens children for motor tics from an ordinary camera, turning 68 facial landmarks and head and shoulder movement into per-tic signals, counts and a likelihood score for a clinician."
year: "2021"
kind: system
keywords: [tic detection, facial landmarks, movement analysis, health screening]
stack: [Python, OpenCV, dlib, PHP, HTML]
figure: gts
links: []
order: 7
underReview: false
media:
  - type: image
    src: ../../assets/projects/gts-check/movement-log.png
    size: half
    alt: "A column of log lines, one per second from 14:29:55 to 14:30:22, each a time followed by a count that rises from 0 to 4."
    caption: "The movement log of a session: one line per second, holding the time and the number of blinks counted so far."
  - type: image
    src: ../../assets/projects/gts-check/conclusion.png
    size: half
    alt: "Result text in Vietnamese: you may have mild tics, followed by the advice that effective treatment includes behavioural techniques such as exposure and response prevention (ERP)."
    caption: "The result of a session. The text gives the likelihood, here of mild tics, and then the advice: effective treatment includes behavioural techniques such as exposure and response prevention (ERP)."
---

GTS Check screens children for tic disorders such as Tourette syndrome with an ordinary camera. A clinician or a parent records a session, and the system reports which tics occurred, how often each one repeated, and how the session compares with the earlier ones.

In every frame the system locates 68 landmarks on the face, together with the head and the shoulders, and reduces them to one signal for each movement: the eye aspect ratio for a blink, the shape of the mouth and brows for a grimace, and the displacement of the head and of each shoulder for a jerk. A motor tic appears as a sudden, brief change in one of these signals from one frame to the next, and the detector marks every change that crosses the threshold of its movement.

Each detection is logged with its time and its tic type. The log gives the frequency of every tic type over the session, and the likelihood of a tic disorder is scored from those frequencies and from how the movements repeat over time.

The clinician's dashboard shows each child's tic timeline, the frequency of each tic type and the change from one session to the next. GTS Check screens and informs, and the diagnosis stays with the clinician.
