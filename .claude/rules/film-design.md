# Film design system

The project films are technical drawings on white paper, in the same language as the site around them (square
corners, corner registration marks, thin rules, IBM Plex Mono labels). A film shows how a system works through
drawn mechanisms and motion, never through decoration.

- Colour: only the palette `C` in `src/scripts/films/runtime.js`, plus white and `none`. Each hue keeps its meaning
  across films (cobalt for the system and its control, teal for an accepted or safe result, orange and rose for risk,
  refusal or failure, violet for a language model, grey and rule for context). No other hex value.
- Fill of a region or an object: white, `C.pale`, or one palette hue at a single flat low opacity for a highlight. Hatching patterns
  mark restricted or high-risk areas. No gradients, no shading tiers that fake volume, no texture.
- Symbols: an object or icon that stands for a thing (a flame, a device, a person, a phone, a building) is drawn as an
  outline at the house stroke widths, never as a solid or two-tone filled pictogram. A state such as fire or danger is
  shown by the outline's hue, a flat low-opacity region or hatching, or a drawn mechanism (a heat front, a range ring).
  A mark that is solid by nature keeps its solid fill: QR modules, waveform and score bars, pixels, a ticked rule or
  chosen option, and point markers such as nodes and landmarks.
- Depth: none. No drop shadows or offset copies of a shape, no thickness plates, bevels, knurling or 3D surfaces, no
  SVG filters (blur, glow). Objects are outlines at the house stroke widths.
- Detail: crafted, detailed drawing is welcome when it tells a technical viewer something about the system (a layer,
  a wire, a node, a track, a range, a stage, how a part works). An element that is only there to look rich and says
  nothing is left out.
- Motion: eased tweens that land and settle; one idea per beat.
- Frames depend only on time: drawing derived from a tweened value is registered with `redraw`, never put in a
  tween's `onUpdate`, and an `svgOrigin` is set once at scale 1 with `smoothOrigin: false`, so a loop or a step jump
  shows the same frame as playing through.

`tools/film-checks/style.js` checks the rendered films against the colour, gradient, filter and shadow rules, and
`tools/film-checks/label_clearance.js` checks that every label sits clear of every stroke, rings and curves included. `tools/film-checks/seek_purity.js`
checks that a jump to every step, from every other step, shows the frame that playing through shows.
