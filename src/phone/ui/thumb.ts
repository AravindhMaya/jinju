/**
 * A stable, distinct-looking frame per capture.
 *
 * Shared by the Gallery grid and the MEDIA alert's thumbnail stack so the same
 * capture looks like the same capture in both places -- which is the entire
 * point. A grid of identical grey squares labelled 18% / 19% / 21% forces the
 * user to remember which capture is which, and a library whose items are
 * indistinguishable is not a library.
 *
 * Derived from the id, so it never reshuffles between renders. Not an attempt
 * to fake a photograph: it reads as "an image", which is as much as a simulator
 * with no camera can honestly claim.
 */

export function thumbStyle(id: string): React.CSSProperties {
  let h = 0
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0
  const hue = h % 360
  const hue2 = (hue + 38) % 360
  const angle = 110 + (h % 7) * 20
  return {
    backgroundImage: `linear-gradient(${angle}deg,
      hsl(${hue} 32% 62%) 0%,
      hsl(${hue2} 26% 44%) 58%,
      hsl(${hue2} 30% 30%) 100%)`,
  }
}
