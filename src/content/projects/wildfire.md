---
title: "Wildfire alert system"
summary: "A mesh of solar-powered sensor nodes locates a forest fire from the order in which nodes trigger and maps the zones at risk; in controlled trials it detected fires with 98% accuracy within 5 seconds."
year: "2022 to 2023"
kind: system
role: "Project lead, Da Nang Department of Science and Technology"
keywords: [wildfire detection, early warning, wireless sensor network, mesh networking, sensor fusion, fire localisation]
stack: [C++, IoT, Django]
figure: wildfire
links: []
note: "98% detection accuracy within 5 seconds in controlled trials"
order: 4
underReview: false
media: []
---

Solar-powered sensor nodes spread through a forest each measure smoke, temperature, humidity and flame, and relay their readings from node to node across a mesh to a gateway. The node firmware is written in C++. A Django backend fuses the readings of neighbouring nodes, locates the fire from which nodes trigger and in what order, and estimates the direction of spread from the wind. Rangers and nearby residents receive an alert with a map of the fire front and the zones at risk.

In controlled trials with eight devices over a 1 km area, the system detected fires with 98% accuracy within 5 seconds.
