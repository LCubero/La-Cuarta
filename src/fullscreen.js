// The game without the browser's bars. Safari on iPhone cannot do it for a page, and on iPad pulling a
// finger down leaves full screen (WebKit bug 264215), the very gesture of a throw: both use the home screen.
const root = document.documentElement;
const apple = navigator.standalone !== undefined;
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;

/** Whether there is anything to offer here. */
export const canFill = !installed && (apple || Boolean(document.fullscreenEnabled));
export const filled = () => Boolean(document.fullscreenElement);

/** Enters or leaves full screen; where a page cannot, `explain` shows how to add the game to the home screen. */
export async function toggleFill(explain) {
  if (apple) return explain();
  try {
    if (filled()) await document.exitFullscreen();
    else await root.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // The browser may refuse, for example inside another page. The game goes on as it was.
  }
}
export const onFill = (action) => document.addEventListener('fullscreenchange', action);
