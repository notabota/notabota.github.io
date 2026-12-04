import type { figureNames } from '../content.config';

export type FigureName = (typeof figureNames)[number];

export const figureLabels: Record<FigureName, string> = {
  dial: 'Requests ranked by risk pass through a frozen language model; a low-rank adapter scaled by one control value adds its output to the model\'s hidden state and refuses the requests in order of risk as the value rises, while the change it makes stays within a bound computed from its weights',
  veract: 'A language model proposes moves on a grid; unchecked, one move enters a restricted area; with a Z3 solver checking each move first, the unsafe move is refused and the agent reaches the goal',
  traffix: 'An IoT device on a city camera detects and tracks the vehicles at a junction and counts those that pass, then the view widens to 21 cameras across the city with monitored, congested and forecast routes',
  s2s: 'Two phones joined by a QR code; speech passes through speech recognition, American Sign Language grammar, sign script and inverse kinematics retargeting to a signing 3D character, and signing passes through body tracking, sign segmentation, sign recognition and speech synthesis to be spoken aloud; then a message crosses in each direction at once through the eight stages between the two phones, with the settings face-to-face, class and call named beneath',
  detect: 'A high-mounted camera sees vehicles as a few pixels; super-resolution upscales the frame and a modified Detectron2 detects each vehicle',
  wildfire: 'Eight fire-detection devices, each with a sensing range, report to a backend; a fire spreads into the range of the nearest device, which detects it, and an automated alert is sent',
  landslide: 'A landslide risk heatmap on a map, a push alert, and directions from the user to the nearest safe point',
  telepath: 'A camera image of a hand joined by a wireless link to a robot arm inside a circular workspace; 21 landmarks are tracked on the hand, the hand sets a target that the joints of the arm follow and a pinch closes the gripper, the arm stops at the workspace boundary when the target leaves it, joint angles and sensor readings are drawn as traces on a dashboard, a gesture selects one of three devices on a lab bench, a raised palm stops all three, and a taught motion is recorded and replayed',
  gts: 'A camera image of a child\'s head and shoulders beside one signal row for each of four tic types; 68 landmarks are tracked on the face with the shoulders, an enlarged eye with six landmarks gives the eye aspect ratio, which falls below a threshold at each of three blinks and is marked, a grimace, head jerks, a shoulder jerk and blinks each mark their own signal, the detections of a session are logged as ticks and counted as bars, a pointer on a likelihood scale moves into its high range, and a dashboard shows the count of each tic type across six sessions',
};
