/** The icon: a Coaster going round a loop at sunset. Everything is on a 512 by 512 square. */

const LOOP = 'M-30 408C150 408 404 388 404 226A148 148 0 0 0 108 226C108 388 362 408 542 408';
const CENTRE = { x: 256, y: 226 };
const RADIUS = 148;

const defs = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123a63"/><stop offset=".55" stop-color="#2b7f9e"/><stop offset="1" stop-color="#ffb765"/></linearGradient>
<linearGradient id="rail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ffb02e"/></linearGradient>
<linearGradient id="car" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a5c"/><stop offset="1" stop-color="#d8362f"/></linearGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff3cf"/><stop offset="1" stop-color="#ffcf70"/></radialGradient>
</defs>`;

/** Points inwards, with its wheels on the inside of the rail. */
function car(degrees: number, isFirst: boolean): string {
  const nose = isFirst ? 'M-34 -4Q-34 -34 -6 -34H34V6H-34Z' : 'M-32 -30H32V6H-32Z';
  const riders = [-13, 15]
    .map(
      (x) =>
        `<circle cx="${x}" cy="-43" r="11.5" fill="#ffe3c2" stroke="#0f2c49" stroke-width="5"/>`,
    )
    .join('');
  return (
    `<g transform="translate(${CENTRE.x} ${CENTRE.y}) rotate(${degrees}) translate(0 ${-RADIUS}) scale(1 -1) translate(0 -20)">` +
    `${riders}<path d="${nose}" fill="url(#car)" stroke="#0f2c49" stroke-width="8" stroke-linejoin="round"/>` +
    `<path d="M-24 -14H26" stroke="#ffe08a" stroke-width="7" stroke-linecap="round"/></g>`
  );
}

function scene(): string {
  return `<circle cx="256" cy="330" r="118" fill="url(#sun)"/>
<path d="M-10 420Q90 350 200 392T420 376T522 398V522H-10Z" fill="#1d6a5c"/>
<path d="M-10 452Q140 410 280 440T522 432V522H-10Z" fill="#124a45"/>
<g fill="none" stroke-linecap="butt">
<path d="${LOOP}" stroke="#0f2c49" stroke-width="58"/>
<path d="${LOOP}" stroke="url(#rail)" stroke-width="42"/>
<path d="${LOOP}" stroke="#1b4c70" stroke-width="20"/>
<path d="${LOOP}" stroke="#ffd36b" stroke-width="22" stroke-dasharray="8 20"/>
</g>
${car(-29, true)}${car(0, false)}${car(29, false)}`;
}

/**
 * The detailed icon. `rounded` has corners of its own, and `square` fills the square, for devices
 * that cut it to shape. `maskable` also keeps everything that matters inside the middle 80%.
 */
export function fullIcon(shape: 'rounded' | 'square' | 'maskable'): string {
  const inner =
    shape === 'maskable'
      ? `<g transform="translate(256 262) scale(.8) translate(-256 -256)">${scene().replace(
          /M-10 (420|452)/g,
          'M-90 $1',
        )}</g><path d="M0 440H512V512H0Z" fill="#124a45"/>`
      : scene();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">${defs}
<clipPath id="shape"><rect width="512" height="512" rx="${shape === 'rounded' ? 114 : 0}"/></clipPath>
<g clip-path="url(#shape)"><rect width="512" height="512" fill="url(#sky)"/>${inner}</g></svg>`;
}

/** The same loop with nothing small in it, so that it is clear at 16 pixels. */
export const smallIcon = (): string =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <defs>
    <linearGradient id="s" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#123a63" />
      <stop offset="1" stop-color="#1f7391" />
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="7" fill="url(#s)" />
  <path d="M2.5 26C12 26 25 24.5 25 14A9 9 0 0 0 7 14C7 24.5 20 26 29.5 26" fill="none" stroke="#ffc24a" stroke-width="3.6" stroke-linecap="round" />
  <path d="M11.5 6.300A9 9 0 0 1 20.5 6.3" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" />
  <path d="M11.5 6.300A9 9 0 0 1 20.5 6.3" fill="none" stroke="#ef4a3c" stroke-width="5.2" stroke-linecap="round" />
</svg>`;
