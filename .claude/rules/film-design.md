# Film design system

The project films are technical drawings on white paper, in the same language as the site around them (square
corners, corner registration marks, thin rules, IBM Plex Mono labels). A film shows how a system works through
drawn mechanisms and motion, never through decoration.

- Colour: only the palette `C` in `src/scripts/films/runtime.js`, plus white and `none`. Each hue keeps its meaning
  across films (cobalt for the system and its control, teal for an accepted or safe result, orange and rose for risk,
  refusal or failure, violet for a language model, grey and rule for context). No other hex value.
- Fill: white, `C.pale`, or one palette hue at a single flat low opacity for a highlighted region. Hatching patterns
  mark restricted or high-risk areas. No gradients, no shading tiers that fake volume, no texture.
- Depth: none. No drop shadows or offset copies of a shape, no thickness plates, bevels, knurling or 3D surfaces, no
  SVG filters (blur, glow). Objects are outlines at the house stroke widths.
- Detail: an element is drawn only when it explains the mechanism the caption names (a layer, a wire, a node, a
  track, a range, a stage). Ornament that explains nothing (skylines, wireframe contours on a body, device buttons)
  is left out.
- Motion: eased tweens that land and settle; one idea per beat.

`tools/film-checks/style.js` checks the rendered films against the colour, gradient, filter and shadow rules.
