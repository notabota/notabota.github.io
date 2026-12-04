---
title: "Landslide risk map"
summary: "Slope sensors and rainfall forecasts drive a risk model that updates a live risk map, alerts residents in zones of rising risk and routes them to the nearest safe point on roads that avoid high-risk slopes."
year: "2025"
kind: system
role: "Developer"
keywords: [landslide risk, early warning, ground sensors, risk mapping, evacuation routing]
stack: [Flutter, Firebase, Google Maps]
figure: landslide
links: []
order: 5
underReview: false
media:
  - type: image
    src: ../../assets/projects/landslide/route-and-alerts.png
    size: full
    alt: "Two phone screens of the app in Vietnamese. Left: a satellite map of Da Nang with a red route from the user to a shelter at the Hai Chau District Police. Right: three alerts, Son Tra Mountain at 15.7 km marked dangerous, Ban Co Peak at 23.4 km marked warning and Nguyen Khuyen school at 0 km marked safe, with the distance to the nearest danger zone and a button to move to a safe point."
    caption: "The app in Vietnamese. Left: the route from the user's position to the nearest shelter. Right: the latest alerts, each with its distance and risk level (dangerous, warning, safe), and the distance to the nearest danger zone."
---

Ground sensors along slopes measure soil moisture, tilt and rainfall. A risk model combines their readings with rainfall forecasts, projects soil moisture and slope movement from the forecast rain, and updates a live risk map. Residents inside a zone where the risk is rising receive an alert as a push notification, and the Flutter app routes them from their current location to the nearest safe point along roads that avoid high-risk slopes. Authorities see the same map with every active alert.
