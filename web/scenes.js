// The drawings of the card. A robot, a person and what happens between them, with the same few strokes.
const INK = '#0a1f5c', SKY = '#bfe3f7', RED = '#e1251b', YELLOW = '#ffd21f', WHITE = '#fff', SKIN = '#f3c6a0', BROWN = '#7a4a2b';
const limb = (d, fill, width = 7) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${width + 5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const line = (d, more = '') => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
const shape = (d, fill = WHITE, more = '') => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" ${more}/>`;
const dot = (x, y, r, fill = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const ring = (x, y, r, fill = WHITE) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
const box = (x, y, w, h, r, fill = WHITE) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;
const cross = (x, y, s, color = INK, w = 3) => `<path d="M${x - s} ${y - s}L${x + s} ${y + s}M${x + s} ${y - s}L${x - s} ${y + s}" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

/** left, right: where each hand goes. face: how it feels. */
function robot({ x = 58, y = 44, face = 'ok', left = [-26, 62], right = [26, 62], legs = true, body = WHITE } = {}) {
  const eyes = { ok: dot(x - 9, y + 12, 3.6) + dot(x + 9, y + 12, 3.6), dead: cross(x - 9, y + 12, 4) + cross(x + 9, y + 12, 4), sleep: line(`M${x - 14} ${y + 12}q5 5 10 0M${x + 4} ${y + 12}q5 5 10 0`), away: dot(x - 12, y + 9, 3.6) + dot(x + 6, y + 9, 3.6), wide: ring(x - 9, y + 12, 5) + ring(x + 9, y + 12, 5) + dot(x - 9, y + 12, 1.8) + dot(x + 9, y + 12, 1.8) }[face] ?? dot(x - 9, y + 12, 3.6) + dot(x + 9, y + 12, 3.6);
  const mouth = { ok: `M${x - 6} ${y + 21}q6 5 12 0`, dead: `M${x - 6} ${y + 23}h12`, sleep: `M${x - 3} ${y + 23}h6`, away: `M${x - 5} ${y + 23}h10`, wide: `M${x - 5} ${y + 24}q5 -5 10 0`, no: `M${x - 7} ${y + 24}q7 -6 14 0` }[face] ?? `M${x - 5} ${y + 22}h10`;
  return `${legs ? limb(`M${x - 8} ${y + 74}v18`, SKY) + limb(`M${x + 8} ${y + 74}v18`, SKY) : ''}${limb(`M${x - 17} ${y + 44}Q${x - 26} ${y + 50} ${x + left[0]} ${y + left[1]}`, SKY)}${box(x - 18, y + 34, 36, 40, 7, body)}${ring(x, y + 52, 6, YELLOW)}${limb(`M${x + 17} ${y + 44}Q${x + 26} ${y + 50} ${x + right[0]} ${y + right[1]}`, SKY)}${line(`M${x} ${y - 4}v-8`)}${dot(x, y - 14, 4, RED)}${box(x - 24, y - 4, 48, 35, 9, SKY)}${eyes}${line(mouth)}`;
}
function person({ x = 184, y = 46, face = 'ok', left = [-24, 66], right = [24, 66], shirt = YELLOW, skin = SKIN, beard = 0, legs = [[-7, 92], [7, 92]] } = {}) {
  const mouth = { ok: `M${x - 7} ${y + 15}q5 5 10 0`, flat: `M${x - 7} ${y + 17}h9`, sad: `M${x - 7} ${y + 19}q5 -5 10 0`, open: '' }[face];
  return `${limb(`M${x - 6} ${y + 68}L${x + legs[0][0]} ${y + legs[0][1]}`, INK, 6)}${limb(`M${x + 6} ${y + 68}L${x + legs[1][0]} ${y + legs[1][1]}`, INK, 6)}${limb(`M${x + 14} ${y + 38}Q${x + 24} ${y + 48} ${x + right[0]} ${y + right[1]}`, shirt)}${shape(`M${x - 14} ${y + 30}h28q6 0 7 8l3 32h-48l3 -32q1 -8 7 -8z`, shirt)}${limb(`M${x - 14} ${y + 38}Q${x - 24} ${y + 48} ${x + left[0]} ${y + left[1]}`, shirt)}${ring(x, y + 10, 17, skin)}${shape(`M${x - 17} ${y + 6}q-2 -20 18 -20q20 0 17 24q-4 -12 -14 -13q-12 2 -21 9z`, BROWN)}${dot(x - 9, y + 9, 2.6)}${dot(x + 3, y + 9, 2.6)}${beard ? shape(`M${x - 16} ${y + 13}q6 5 13 2q9 3 19 -3q4 14 0 ${beard * 0.55}q-3 ${beard * 0.35} -14 ${beard * 0.6}q-15 -${beard * 0.35} -18 -${beard * 0.75}q-2 -12 0 -${beard * 0.4 - 1}z`, WHITE) : face === 'open' ? `<ellipse cx="${x - 3}" cy="${y + 17}" rx="4" ry="5" fill="${INK}"/>` : line(mouth)}`;
}
const say = (x, y, w, h, side = -1) => { const foot = side < 0 ? x + 16 : x + w - 16; return shape(`M${x + 10} ${y}h${w - 20}a10 10 0 0 1 10 10v${h - 20}a10 10 0 0 1 -10 10H${foot + 9}L${foot + side * 7} ${y + h + 13}L${foot - 7} ${y + h}H${x + 10}a10 10 0 0 1 -10 -10v-${h - 20}a10 10 0 0 1 10 -10z`); };
const text = (x, y, widths, gap = 9) => widths.map((w, i) => line(`M${x} ${y + i * gap}h${w}`)).join('');
const clock = (x, y, r = 15) => `${ring(x, y, r)}${line(`M${x} ${y}V${y - r + 6}M${x} ${y}h${r - 8}`)}`;

export const SCENES = {
  // One hand up, and a second on the clock.
  busy: () => `${person({ x: 196, face: 'flat' })}${person({ x: 160, face: 'flat', shirt: WHITE, skin: '#8a5a3c' })}${robot({ right: [40, 22] })}${clock(110, 28)}`,
  // It lies on the floor and smokes.
  overloaded: () => `${person({ x: 196, face: 'open', left: [-32, 48] })}<g transform="translate(12 158) rotate(-90)">${robot({ x: 38, y: 24, face: 'dead', left: [-22, 66], right: [28, 30] })}</g>${line('M40 60q-9 -9 0 -18t0 -18')}${line('M64 52q-9 -9 0 -18t0 -18')}${line('M10 146h132')}`,
  // The pockets inside out.
  money: () => `${person({ face: 'flat' })}${robot({ face: 'wide', left: [-32, 58], right: [32, 58], legs: true })}${shape('M22 108l-10 18l16 2z')}${shape('M94 108l10 18l-16 2z')}${ring(126, 122, 12, YELLOW)}${line('M126 115v14')}${line('M112 136L140 108', `stroke="${RED}" style="stroke:${RED};stroke-width:5"`)}`,
  // A key in two pieces.
  key: () => `${robot({ face: 'no' })}${person({ x: 198, face: 'sad', left: [-34, 48] })}${ring(106, 50, 13, YELLOW)}${ring(106, 50, 4)}${shape('M118 46h12l-4 5l5 4h-13z', YELLOW)}${shape('M136 60l5 -5h18v8h-5v7h-6v-7h-4v5h-6z', YELLOW, 'transform="rotate(24 146 62)"')}`,
  // A page of HTML in place of the answer.
  page: () => `${person({ face: 'flat' })}${robot({ right: [36, 40], left: [-20, 60] })}${box(88, 26, 62, 74, 3)}<text x="119" y="55" text-anchor="middle" font-family="B612 Mono,monospace" font-weight="700" font-size="19" fill="${INK}">502</text>${text(98, 68, [42, 30, 38])}`,
  // The plug is out.
  gone: () => `${person({ x: 196, face: 'open' })}${robot({ face: 'away', right: [38, 36] })}${line('M98 84q12 26 24 10', 'style="stroke-width:5"')}${shape('M116 82l14 7l-7 14l-15 -8z', RED)}${line('M131 92l8 4M127 100l8 4')}${line('M126 74l4 -8M136 78l8 -5M110 74l-2 -8')}`,
  // They got old.
  silent: () => `${person({ x: 190, face: 'flat', beard: 62 })}${robot({ face: 'sleep' })}${clock(122, 42, 21)}${line('M50 8h10l-10 10h10', 'style="stroke-width:2.6"').replace('M50 8','M88 10')}`,
  // Frozen in the middle of a word.
  stalls: () => `${person({ x: 200, face: 'flat' })}${say(92, 12, 70, 48)}${text(104, 26, [46, 20])}${dot(133, 35, 2.4)}${dot(141, 35, 2.4)}${dot(149, 35, 2.4)}${robot({ face: 'ok' })}<path d="M22 28l12 -8l54 2l10 12l-2 98l-8 8l-60 -2l-8 -10z" fill="${SKY}" fill-opacity=".5" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${line('M22 28l64 2l12 4M86 30l2 110', 'style="stroke-width:2;opacity:.7"')}${line('M30 44l12 -8M30 56l8 -5M66 124l14 -9')}`,
  // Scissors.
  cut: () => `${person({ x: 200, face: 'ok' })}${robot()}<path d="M92 12h46l-8 12l9 12l-9 12l5 12h-27l-14 13v-13h-2a10 10 0 0 1 -10 -10v-28a10 10 0 0 1 10 -10z" fill="${WHITE}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${text(94, 26, [32, 36, 28])}<g transform="translate(148 34)">${line('M4 -6L-20 9M4 8L-20 -7')}${ring(9, -9, 6, RED)}${ring(9, 11, 6, RED)}</g>`,
  // The cable breaks, with a spark.
  snaps: () => `${robot({ right: [30, 56] })}${person({ face: 'open', left: [-28, 56] })}${line('M90 100q10 10 18 0', 'style="stroke-width:5"')}${line('M154 102q-10 10 -18 0', 'style="stroke-width:5"')}${shape('M122 66l5 14l13 -6l-6 13l14 5l-14 5l6 13l-13 -6l-5 14l-5 -14l-13 6l6 -13l-14 -5l14 -5l-6 -13l13 6z', YELLOW)}`,
  // A warning in the middle of what it was saying.
  inside: () => `${person({ x: 200, face: 'flat' })}${robot({ face: 'wide' })}${say(86, 10, 74, 58)}${text(98, 22, [50])}${text(98, 57, [50])}${shape('M123 27l13 22h-26z', YELLOW)}${line('M123 34v6M123 45v.5')}`,
  // The paper ends before the sentence.
  limit: () => `${person({ face: 'ok' })}${box(96, 34, 40, 58, 3)}${text(103, 46, [26, 26, 26, 26])}${line('M103 82h40', `style="stroke:${RED}"`)}${robot({ right: [54, 40] })}<g transform="translate(144 82) rotate(-40)">${box(0, -4, 26, 8, 1, YELLOW)}${shape('M0 -4l-8 4l8 4z')}</g>`,
  // Arms crossed.
  refuses: () => `${person({ face: 'sad', left: [-34, 46] })}${robot({ face: 'no', left: [12, 62], right: [-12, 56] })}${ring(118, 44, 21)}<path d="M104 58L132 30" stroke="${RED}" stroke-width="7"/><circle cx="118" cy="44" r="19" fill="none" stroke="${RED}" stroke-width="7"/>`,
  // A big bubble with nothing.
  empty: () => `${person({ x: 202, face: 'flat' })}${robot()}${say(88, 8, 78, 62)}`,
  // A paper longer than the robot.
  long: () => `${robot({ face: 'wide', right: [34, 40] })}${shape('M90 74v-52q0 -9 9 -9h42q9 0 9 9v86q0 9 9 9h22q9 0 9 9q0 9 -9 9h-68q-9 0 -9 -9v-45z')}${text(104, 28, [32, 32, 24, 32, 32, 20, 32, 28])}${person({ x: 200, y: 30, face: 'open', left: [-40, 38] })}`,
  // The door, and a robot that talks alone while the coins go.
  leaves: () => `${box(158, 26, 52, 114, 2, SKY)}${person({ x: 196, face: 'ok', legs: [[-16, 90], [12, 92]] })}${shape('M210 26l16 9v110l-16 -5z')}${dot(215, 88, 2.6)}${robot({ right: [36, 40] })}${say(84, 12, 56, 40)}${text(94, 25, [36, 28])}${ring(112, 84, 9, YELLOW)}${ring(130, 104, 9, YELLOW)}${ring(108, 118, 9, YELLOW)}${line('M112 80v8M130 100v8M108 114v8', 'style="stroke-width:2.4"')}`,
};
export const draw = (key, title) => `<svg viewBox="0 0 240 150" role="img" aria-label="${title}">${SCENES[key]()}</svg>`;
