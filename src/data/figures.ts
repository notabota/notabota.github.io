import type { figureNames } from '../content.config';

export type FigureName = (typeof figureNames)[number];

export const figureLabels: Record<FigureName, string> = {
  dial: 'Requests ranked by risk pass through a frozen language model; a low-rank adapter with one control value refuses them in order of risk as the value rises, within a limit set by the adapter\'s weights',
  veract: 'A language model proposes moves on a grid; unchecked, one move enters a restricted area; with a Z3 solver checking each move first, the unsafe move is refused and the agent reaches the goal',
  traffix: 'An IoT device on a city camera detects the vehicles at a junction, then the view widens to 21 cameras across the city with congested and forecast routes',
  s2s: 'Two phones joined by a QR code; speech becomes signing by a 3D character, and signing is recognised and spoken',
  detect: 'A high-mounted camera sees vehicles as a few pixels; super-resolution upscales the frame and a modified Detectron2 detects each vehicle',
  wildfire: 'Eight fire-detection devices report to a backend; the device nearest a fire detects it and an automated alert is sent',
  landslide: 'A landslide risk heatmap on a map, a push alert, and directions from the user to the nearest safe point',
  pdas: 'Spoken screening questions, a read-aloud test whose transcript is compared with the text, eye tracking during reading, and a dashboard record',
};
