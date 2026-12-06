"""Centre-line of the Relay monogram (shared by the 3D scene and favicon.svg)."""
# ----------------------------------------------------------------- geometry
R_TUBE = 0.20                      # stroke radius of the monogram
STEM_X, STEM_Z = -0.60, 0.78       # baton centre-line: x, +-z extent
P0 = (-0.10, 0.78)                 # signal path start (top bar, after the gap)
P1 = (0.22, 0.78)                  # top bar end / arc start
ARC_C, ARC_R = (0.22, 0.36), 0.42  # bowl
P2 = (0.22, -0.06)                 # arc end / return bar start
PJ = (-0.10, -0.06)                # junction: return bar end, leg start
P4 = (0.62, -0.78)                 # leg end
