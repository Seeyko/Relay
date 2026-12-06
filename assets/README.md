# Relay visual assets

The mark is a monogram **R** made of two objects: a brushed-aluminium **baton** (the stem)
and one continuous luminous resin tube, the **signal** (bowl and leg), which leaves the
baton and is relayed outward. In the scenes the signal runs across the floor and fans out
into several lines: one post, many networks.

Everything is procedural (no external models, textures or HDRIs) and rendered with
Blender's Cycles on CPU. The only outside input is the set of small SVG glyphs in
`src/icons/`, extruded into the platform badges of the fan-out illustration.

## Files

| File | Size | Use |
| --- | --- | --- |
| `logo.png`, `logo-512.png`, `logo-256.png` | 1024 / 512 / 256, transparent | The 3D mark |
| `banner-dark.png`, `banner-light.png` | 1600x800, rounded corners | README hero (each carries its own background) |
| `social-preview.png` | 1280x640, opaque | GitHub Settings > Social preview |
| `fanout-dark.png`, `fanout-light.png` | 1600x720, rounded corners | "One post, many networks": the signal reaches a badge for each integrated platform (YouTube, Instagram, X, LinkedIn, Facebook, Threads, TikTok, any website) |
| `logo-pulse.webp` | 360x360, 40 frames, 2 s loop, transparent | Animated mark (a pulse travels along the signal) |
| `favicon.svg` | vector | Flat simplification of the mark |
| `favicon.ico`, `favicon-32.png` | 16/32/48, 32 | Flat mark, raster |
| `apple-touch-icon.png`, `icon-512.png` | 180 (opaque), 512 (rounded tile) | 3D mark on an ink tile |

README snippet that follows the reader's GitHub theme:

```html
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
  <img src="assets/banner-light.png" alt="relay, the agent-first social media scheduler" width="100%">
</picture>
```

## Palette

| Name | Hex | Where |
| --- | --- | --- |
| Signal | `#FF5A1F` | Brand orange, middle of the signal gradient |
| Amber | `#FF9A1A` | Start of the signal (near the baton) |
| Ember | `#FF2E3D` | End of the signal (tip of the leg) |
| Aluminium | `#A9AEB6` (3D base colour), `#8E949E` (flat) | The baton |
| Ink | `#111110` | Dark background, same as the dashboard |
| Paper | `#FAFAF9` | Light background, same as the dashboard |

The rendered orange is slightly softer than the hex values because of the AgX view
transform and the lighting; use the hex values for flat UI work.

## Fonts

- **Inter** and **Inter Display** (wordmark: Inter Display SemiBold, tagline: Inter Medium),
  by Rasmus Andersson, SIL Open Font License 1.1.

The fonts are only rasterised into the PNGs; no font file is shipped here. `compose.py`
looks for them in the Debian/Ubuntu location (`fonts-inter`) or in
`assets/src/fonts/`.

## Regenerate

```sh
pip install bpy numpy pillow scikit-image      # bpy 5.x = Blender as a Python module
sh assets/src/build.sh                         # about 20 minutes on 4 CPU cores
```

- `src/relay_scene_geom.py`: the centre-line of the monogram (shared by 3D and SVG).
- `src/relay_scene.py`: meshes (signed-distance field + marching cubes for the signal,
  a lathe profile for the baton), materials, lights, render settings.
- `src/relay_icons.py`: the platform badges (rounded tile + glyph extruded from
  `src/icons/*.svg`). `src/icons/README.md` lists the source and license of each glyph.
- `src/render.py`: the shots (`mark`, `hero`, `fanout`, `anim`). Raw renders go to a
  scratch folder (default `/tmp/relay-art/raw`).
- `src/compose.py`: grading, bloom, typography, rounded corners, icons, favicon.svg and
  the animated WebP.

The platform logos in the fan-out illustration are trademarks of their respective owners.
They are used only to show which networks Relay connects to; Relay is not affiliated with
or endorsed by them. The eighth badge (a globe) is not a brand: it stands for any website
reached through an open protocol.

## License

Made for this repository and covered by its MIT license, like the code. The third-party
glyphs and logos mentioned above are excluded: see `src/icons/README.md`.
