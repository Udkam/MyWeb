/**
 * A cross section of the shelf, measured in game cells. Strata are anchored at
 * the contact line. Raising the shelf reveals more rock below it without
 * stretching, repainting or changing the old layers. One bake for the full well.
 */
export function buildBedrockTexturePixels(width: number, height: number): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(width * height * 4);
  const unit = width / 10;
  let seed = 0x6cf426d;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Scan short runs in texture space, never allocate vector paths on game ticks.
  const paint = (color: number, ...points: number[]) => {
    const ys = points.filter((_, i) => i % 2 === 1);
    const first = Math.max(0, Math.ceil(Math.min(...ys) * unit - .5));
    const last = Math.min(height, Math.ceil(Math.max(...ys) * unit - .5));
    const intersections: number[] = [];
    for (let row = first; row < last; row++) {
      const y = (row + .5) / unit;
      intersections.length = 0;
      for (let a = points.length - 2, b = 0; b < points.length; a = b, b += 2) {
        const ya = points[a + 1]!, yb = points[b + 1]!;
        if ((ya > y) === (yb > y)) continue;
        const x = points[a]! + (points[b]! - points[a]!) * (y - ya) / (yb - ya);
        intersections.push(Math.ceil(x * unit - .5));
      }
      intersections.sort((a, b) => a - b);
      for (let i = 0; i < intersections.length; i += 2) {
        const end = Math.min(width, intersections[i + 1]!);
        for (let col = Math.max(0, intersections[i]!); col < end; col++) {
          const index = (row * width + col) * 4;
          pixels[index] = color >> 16;
          pixels[index + 1] = (color >> 8) & 255;
          pixels[index + 2] = color & 255;
          pixels[index + 3] = 255;
        }
      }
    }
  };
  paint(0x192137, 0, 0, 10, 0, 10, height / unit, 0, height / unit);
  // Broken, slanting beds of blue slate. Offset each joint, keep the very top flat.
  const faces = [0x394869, 0x465678, 0x354360, 0x303f5e, 0x404e6e];
  for (let band = 0, y = 0; y < height / unit + .24; band++) {
    const depth = band === 0 ? .88 : .61 + .48 * random();
    let x = -.15 - random() * .85;
    let tilt = band === 0 ? 0 : random() * .26 - .14;
    while (x < 10.2) {
      const w = .79 + random() * 1.68;
      const change = band === 0 ? 0 : random() * .26 - .14;
      const a = y + tilt;
      const b = y + change;
      const base = y + depth + .24;
      const l = x + .02;
      const r = x + w - .02;
      const shoulder = l + w * (.09 + random() * .13);
      const notch = r - w * (.06 + random() * .13);
      const cut = a + (.17 + random() * .2) * depth;
      const tone = Math.floor(random() * faces.length);
      // An irregular joint underneath, lit upper plane, side fracture and a dark foot.
      paint(0x161f33, x - .09, cut, shoulder - .065, a - .055, notch, b - .07,
        r + .06, b + .1, r - .05, base, x, base + .04);
      paint(band === 0 ? 0x536788 : faces[tone]!, l, cut, shoulder, a, notch, b,
        r, b + .16, r - .14, base - .24, notch - .07, base, l + .06, base);
      paint(band === 0 ? 0x889dbc : 0x5a7094, l, cut, shoulder, a, notch, b,
        notch - .12, b + .095, shoulder + .08, a + .12);
      paint(0x27354f, r, b + .16, r - .14, base - .24, notch - .07, base,
        notch - .21, base, notch, b + .23, notch - .12, b + .095, notch, b);
      const ridge = l + w * (.28 + random() * .38);
      paint(0x25334f, l + .055, base, l + .035, cut + .24, ridge, cut + .25,
        notch, cut + .12, notch - .17, cut + .33, ridge, cut + .39, ridge + .11, base);
      if (band === 0 || random() < .45) {
        // Fine laminations interrupt the broad faces.
        paint(band === 0 ? 0x677d9d : 0x526483, shoulder, a + .23, ridge, a + .22,
          notch - .14, b + .15, ridge + .07, a + .27);
      }
      if (random() < .32) {
        paint(0x1b263e, ridge, a + .025, ridge + .06, a + .02, ridge - .035, a + .24,
          ridge + .05, a + .36, ridge - .14, a + .54, ridge - .02, a + .36, ridge - .11, a + .23);
      }
      // Occasional amber inclusions, deliberately too small to resemble loose cells.
      if ((band === 0 && x > 0 && x < 2.2) || random() < .25) {
        const u = shoulder + .07, v = cut + .03;
        if (tone % 2 === 0) {
          paint(0xaf7456, u - .06, v, u + .16, v + .03, u + .28, v + .17, u + .06, v + .12);
          paint(0xffcc8a, u + .04, v + .03, u + .14, v + .045, u + .21, v + .12);
        } else {
          paint(0x955744, u - .05, v + .16, u + .17, v - .05, u + .36, v - .08,
            u + .18, v + .09, u + .05, v + .19);
          paint(0xf7ac60, u, v + .13, u + .12, v, u + .26, v - .04, u + .14, v + .07);
          paint(0xffdda0, u + .24, v + .11, u + .32, v + .025, u + .38, v + .04, u + .3, v + .11);
        }
      }
      x += w;
      tilt = change;
    }
    y += depth;
  }
  // The shelf has one continuous contact edge, chipped away on the underside.
  seed = 0xffa127;
  let x = 0;
  while (x < 10) {
    const r = x + .46 + random() * 1.41;
    const drop = .14 + random() * .23;
    paint(0x253550, x - .06, 0, r + .04, 0, r - .12, .18, x + .19, drop + .07);
    paint(0x788dab, x, 0, r - .03, 0, r - .19, .15, x + .15, drop);
    paint(0xb1c5d0, x, 0, r - .05, 0, r - .27, .085, x + .08, .13);
    paint(0x475776, x + .1, .13, x + .25, .15, x + .15, drop);
    x = r;
  }
  return pixels;
}
