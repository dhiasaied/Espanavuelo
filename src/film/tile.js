// The logo (public/logo.webp), as it is laid in the sky or on the screen.
let im;
/** Loads the picture of the logo; to be awaited before logo() draws it. */
export async function loadLogo() { if (!im) { const i = new Image(); i.src = './logo.webp'; await i.decode(); im = i; } return im; }
/** How wide the logo is when it is 100 high. */
export const WIDE = 148.05;
/** Draws the logo, h pixels high, its middle at x, its top at y. */
export function logo(g, x, y, h) { const w = h * WIDE / 100; g.save(); g.shadowColor = 'rgba(4, 7, 20, .55)'; g.shadowBlur = h * .10; g.shadowOffsetY = h * .03; g.drawImage(im, x - w / 2, y, w, h); g.restore(); }
