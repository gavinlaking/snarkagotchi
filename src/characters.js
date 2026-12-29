// Bodies only. Faces are drawn on top: eyes at (46,58) and (74,58), mouth at (60,80).
const INK = '#2b2b33';
const oval = (cx, cy, rx, ry, fill, more = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const rect = (x, y, w, h, r, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const stroke = (d, colour, width) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${width}" stroke-linecap="round"/>`;
const STYLES = {
  blob: path('M20 100Q5 30 60 25T100 100Z', '#7fd8b4') + oval(40, 40, 9, 6, '#b9efd9'),
  cat: path('M25 50L28 12L50 32H70L92 12L95 50Q112 105 60 105T25 50Z', '#f6b05c') + path('M32 36L33 22L43 32ZM88 36L87 22L77 32Z', '#f98f8f')
    + stroke('M14 72l18 3M14 84l18-3M106 72l-18 3M106 84l-18-3', '#b9722d', 2),
  ghost: path('M25 105V55Q25 18 60 18T95 55V105L83 94L71 105L60 94L48 105L37 94Z', '#d8d2ff') + oval(34, 72, 6, 4, '#ffb3cf') + oval(86, 72, 6, 4, '#ffb3cf'),
  robot: stroke('M60 24V10', '#8b97ad', 4) + oval(60, 9, 6, 6, '#ff6b6b') + rect(10, 52, 14, 24, 4, '#8b97ad') + rect(96, 52, 14, 24, 4, '#8b97ad')
    + rect(20, 24, 80, 82, 16, '#aeb9cc') + rect(29, 40, 62, 56, 10, '#c8f4ff'),
  dog: oval(60, 66, 40, 42, '#d9a066') + oval(20, 56, 13, 28, '#8d5a34', 'transform="rotate(18 20 56)"') + oval(100, 56, 13, 28, '#8d5a34', 'transform="rotate(-18 100 56)"')
    + oval(60, 82, 25, 20, '#f3dcc0') + oval(60, 70, 7, 5, INK),
  owl: path('M22 50L27 13L52 27ZM98 50L93 13L68 27Z', '#8a6647') + oval(60, 66, 42, 44, '#a67c58') + oval(46, 58, 16, 16, '#fff3dc')
    + oval(74, 58, 16, 16, '#fff3dc') + oval(60, 96, 24, 13, '#d9bd96') + path('M54 66H66L60 74Z', '#f2a93b'),
  snake: oval(60, 104, 46, 12, '#5fae4e') + oval(60, 94, 36, 11, '#78c563') + oval(60, 62, 36, 36, '#8ed673')
    + stroke('M60 90v11l-6 7M60 101l6 7', '#e5484d', 3) + oval(40, 34, 5, 3, '#5fae4e') + oval(74, 30, 6, 4, '#5fae4e'),
  bear: oval(28, 32, 15, 15, '#96633f') + oval(92, 32, 15, 15, '#96633f') + oval(28, 32, 7, 7, '#d7a57c') + oval(92, 32, 7, 7, '#d7a57c')
    + oval(60, 66, 43, 42, '#a9734c') + oval(60, 81, 23, 18, '#e8c7a4') + oval(60, 70, 7, 5, INK),
  hotdog: rect(14, 34, 40, 80, 20, '#e8ae5c') + rect(66, 34, 40, 80, 20, '#e8ae5c') + rect(31, 8, 58, 106, 29, '#d9604c')
    + stroke('M60 20q-13 7 0 14t0 14t0 14t0 14t0 14t0 14', '#e2a01b', 13),
  burger: rect(20, 90, 80, 22, 11, '#d98f45') + rect(16, 84, 88, 14, 7, '#6b3f2a') + path('M20 82H100L84 94L72 84Z', '#ffc93c')
    + stroke('M18 82q7 8 14 0t14 0t14 0t14 0t14 0t14 0', '#79c24f', 7) + path('M16 80Q12 16 60 16T104 80Q104 84 98 84H22Q16 84 16 80Z', '#eba95a')
    + [[40, 34, -30], [58, 26, 0], [78, 32, 30], [28, 46, -40], [92, 46, 40]].map(([x, y, a]) => oval(x, y, 2, 3.5, '#fff0cf', `transform="rotate(${a} ${x} ${y})"`)).join(''),
  mug: stroke('M44 18q-5-5 0-9M60 18q-5-5 0-9M76 18q-5-5 0-9', '#a9b4c4', 3) + stroke('M92 52q20-2 20 17t-22 19', '#3f8fc4', 9)
    + path('M22 32H98V94Q98 110 82 110H38Q22 110 22 94Z', '#56a9de') + oval(60, 32, 38, 9, '#8cc9ee') + oval(60, 33, 32, 6, '#5b3a29'),
  lemon: path('M60 24Q66 6 88 10Q84 28 60 24Z', '#6fb84a') + oval(60, 66, 42, 40, '#ffdf3f') + path('M22 52Q14 62 6 62Q4 66 6 70Q14 70 22 80ZM98 52Q106 62 114 62Q116 66 114 70Q106 70 98 80Z', '#ffdf3f')
    + oval(36, 42, 8, 5, '#fff2a0', 'transform="rotate(-35 36 42)"') + [[84, 40], [90, 82], [30, 84], [76, 98], [46, 98]].map(([x, y]) => oval(x, y, 1.8, 1.8, '#e6bd1f')).join('')
};
