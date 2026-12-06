# Platform glyphs

Outlines used by `../relay_icons.py` to build the 3D badges of the fan-out illustration
(`fanout-dark.png`, `fanout-light.png`). The brand files are copied unmodified from the
[Simple Icons](https://simpleicons.org) npm package: 24x24 viewBox, one path each. The
render only scales and extrudes them; the shapes are not redrawn.

| File | Stands for | Source | License of the file |
| --- | --- | --- | --- |
| `x.svg` | X | `simple-icons@16.39.0`, `icons/x.svg` | CC0 1.0 |
| `facebook.svg` | Facebook | `simple-icons@16.39.0`, `icons/facebook.svg` | CC0 1.0 |
| `instagram.svg` | Instagram | `simple-icons@16.39.0`, `icons/instagram.svg` | CC0 1.0 |
| `threads.svg` | Threads | `simple-icons@16.39.0`, `icons/threads.svg` | CC0 1.0 |
| `youtube.svg` | YouTube | `simple-icons@16.39.0`, `icons/youtube.svg` | CC0 1.0 |
| `tiktok.svg` | TikTok | `simple-icons@16.39.0`, `icons/tiktok.svg` | CC0 1.0 |
| `linkedin.svg` | LinkedIn | `simple-icons@13.21.0`, `icons/linkedin.svg` (the icon is no longer in the current package) | CC0 1.0 |
| `website.svg` | Any website | Drawn for Relay by `make_website_glyph.py`: a plain globe, not a brand | MIT, like this repository |

CC0 covers the SVG files as published by Simple Icons, not the marks they depict. The
names and logos are trademarks of their respective owners (X Corp., Meta Platforms,
Google, ByteDance, LinkedIn/Microsoft). Relay uses them only to show which networks it
connects to, and is not affiliated with or endorsed by any of them. Keep the shapes as
they are: no redrawing, stretching or recombining.

To add a platform: drop its single-path 24x24 SVG here, add it to `PLATFORMS` and `ORDER`
in `relay_icons.py`, add a row to this table.
