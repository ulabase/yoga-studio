/**
 * Which episode of the video series the app is shown at: `?ep=4` shows the app as episode 4 left
 * it, and the choice is kept for the tab. Without it the app is complete. `?ep=1a` is the starter
 * as it is downloaded, before the agent renames it.
 */
const KEY = 'yoga-episode';

function read(): string {
  if (typeof window === 'undefined') return '';
  const asked = new URLSearchParams(window.location.search).get('ep');
  if (asked) sessionStorage.setItem(KEY, asked);
  return sessionStorage.getItem(KEY) ?? '';
}

const raw = read();

/** The episode number; 99 when none was asked, that is, the finished app. */
export const episode = raw ? parseInt(raw, 10) || 1 : 99;

/** From episode 1 on, after the agent renamed it: the app is the Yoga Studio. */
export const renamed = raw !== '1a';

/** Whether the app has what episode `n` added. */
export const since = (n: number) => episode >= n;
