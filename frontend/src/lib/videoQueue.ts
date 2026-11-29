function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Hands out videos in random order. Every video is played once before any
 * comes back, and a video already visible in a panel is never handed out.
 */
export function createVideoQueue(videos: string[]) {
  const all = Array.from(new Set(videos));
  let queue = shuffle(all);

  return function next(onScreen: string[]): string | undefined {
    const isFree = (video: string) => !onScreen.includes(video);
    let index = queue.findIndex(isFree);
    if (index === -1) {
      // Start a new round, keeping any videos still waiting at the front
      queue = [...queue, ...shuffle(all.filter((v) => !queue.includes(v)))];
      index = queue.findIndex(isFree);
    }
    return index === -1 ? undefined : queue.splice(index, 1)[0];
  };
}
