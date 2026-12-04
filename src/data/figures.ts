import type { figureNames } from '../content.config';

export type FigureName = (typeof figureNames)[number];

export const figureLabels: Record<FigureName, string> = {
  dial: 'Six numbered panels trace DIAL: requests cross a frozen language model, an adapter multiplies a learned gate, tanh(c/T) of the control value c and a direction read from the last hidden state, the product is zero at c = 0 and is added before the output layer, requests ranked by risk are refused highest risk first as c rises, and a log-log plot shows the hidden-state change staying under 0.504 while FiLM reaches 534 times that at |c| = 10,000',
  veract: 'Eight panels in two rows show the neural and symbolic layers of VerAct: a language model proposes a transfer, a Z3 solver checks it against a daily limit encoded as a formula, a satisfiable transfer is executed and an unsatisfiable one is returned to the model with its unsat core, and bar charts compare task success and violations with and without the solver',
  traffix: 'An IoT device on a city camera detects, tracks, counts and times vehicles in four stages, and a platform receives events from 21 cameras, stores them, monitors and forecasts congestion on city routes, and shows a 27% lower accident rate',
  s2s: 'Two phones joined by a QR code; speech becomes signing by a 3D character, and signing is recognised and spoken',
  detect: 'A high-mounted camera sees vehicles as a few pixels; Real-ESRGAN upscales the frame, and six Detectron2 stages show the modified settings (input up to 1080 by 1920, 1024 pyramid channels, anchor sizes 12 to 68 with six aspect ratios, a focal objectness loss, semantic stride 2, score threshold 0.5) before each vehicle is detected',
  wildfire: 'Eight numbered fire-detection devices cover a 1 km area; when a fire starts the nearest device detects it and reports to a Django backend, which sends an automated alert, and controlled trials show 98% accuracy within 5 seconds',
  landslide: 'A map of Da Nang with three risk zones, then panels showing a zone record, a heatmap built from weighted points, the alert list, a warning dialog and a ten-step route, which is drawn on the map from the user to a shelter 5.9 km away',
  pdas: 'Seven stages: an app asks 25 timed screening questions, a read-aloud test transcribes a passage and counts the lines that differ from the original, eye tracking finds the face and eyes in the webcam frame, locates the pupil centre in each frame and joins the centres into a gaze path, and a web dashboard stores each record',
};
