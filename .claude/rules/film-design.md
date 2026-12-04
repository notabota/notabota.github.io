# Film design system

The project films are technical drawings on white paper, in the same language as the site around them (square
corners, corner registration marks, thin rules, IBM Plex Mono labels). A film shows how a system works through
drawn mechanisms and motion, never through decoration.

- Colour: only the palette `C` in `src/scripts/films/runtime.js`, plus white and `none`. Each hue keeps its meaning
  across films (cobalt for the system and its control, teal for an accepted or safe result, orange and rose for risk,
  refusal or failure, violet for a language model, grey and rule for context). No other hex value.
- Fill: white, `C.pale`, or one palette hue at a single flat low opacity for a highlighted region. Hatching patterns
  mark restricted or high-risk areas. No gradients, no shading tiers that fake volume, no texture.
- Symbols: objects and icons (a flame, a device, a person, a phone) are drawn as outlines at the house stroke widths, never as solid or two-tone filled pictograms. A state such as fire or danger is shown by the outline's hue, a flat low-opacity region or hatching, or a drawn mechanism (a heat front, a range ring); only point markers such as nodes and landmarks are small solid dots.
- Depth: none. No drop shadows or offset copies of a shape, no thickness plates, bevels, knurling or 3D surfaces, no
  SVG filters (blur, glow). Objects are outlines at the house stroke widths.
- Detail: crafted, detailed drawing is welcome when it tells a technical viewer something about the system (a layer,
  a wire, a node, a track, a range, a stage, how a part works). An element that is only there to look rich and says
  nothing is left out.
- Motion: eased tweens that land and settle; one idea per beat.

`tools/film-checks/style.js` checks the rendered films against the colour, gradient, filter and shadow rules.
