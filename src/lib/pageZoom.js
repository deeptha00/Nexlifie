/**
 * The large-screen page zoom set in index.html (1 below 1440px wide).
 *
 * Under CSS zoom, pointer coordinates and getBoundingClientRect() are in
 * on-screen pixels, but px values written back into the page (CSS variables,
 * transforms, canvas sizes) are page pixels that get zoomed again. Divide
 * on-screen distances by this before writing them into the page.
 */
export const pageZoom = () => {
  if (typeof document === 'undefined') return 1;
  const z = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--page-zoom'));
  return z > 0 ? z : 1;
};
