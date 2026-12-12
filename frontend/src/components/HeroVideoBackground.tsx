'use client';

import { useEffect, useRef, useState } from 'react';
import { HERO_VIDEOS } from '@/lib/heroVideos';
import { createVideoQueue } from '@/lib/videoQueue';
import { getMediaUrl } from '@/lib/media';
import api from '@/lib/api';

const PANELS = 4;
// Longer videos are cut off after this time so every panel keeps changing
const MAX_SECONDS = 12;

export default function HeroVideoBackground() {
  const [panels, setPanels] = useState<string[]>([]);
  const [videos, setVideos] = useState<string[]>(HERO_VIDEOS);
  const nextRef = useRef<ReturnType<typeof createVideoQueue> | null>(null);

  // Videos uploaded by the engineer in the admin area
  useEffect(() => {
    api.get('/hero-videos')
      .then((res) => {
        const uploaded: string[] = (res.data || []).map((v: { url: string }) => getMediaUrl(v.url));
        if (uploaded.length > 0) setVideos(uploaded);
      })
      .catch(() => {
        // Keep the built-in list (if any) when the server cannot be reached
      });
  }, []);

  useEffect(() => {
    // Respect visitors who ask their device to reduce motion
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const next = createVideoQueue(videos);
    nextRef.current = next;
    const first: string[] = [];
    for (let i = 0; i < PANELS; i++) {
      const video = next(first);
      if (video) first.push(video);
    }
    setPanels(first);
  }, [videos]);

  const advance = (panel: number, finished: string) => {
    setPanels((current) => {
      // Ignore a second event from a video that was already replaced
      if (current[panel] !== finished) return current;
      const video = nextRef.current?.(current);
      if (!video) return current;
      return current.map((v, i) => (i === panel ? video : v));
    });
  };

  // With fewer than 5 videos there is no spare one, so panels simply loop
  const canRotate = new Set(videos).size > PANELS;

  return (
    <div aria-hidden="true" className="absolute inset-0 grid grid-cols-2 md:grid-cols-4 gap-1 pointer-events-none">
      {panels.map((src, panel) => (
        <video
          key={`${panel}-${src}`}
          src={src}
          autoPlay
          muted
          playsInline
          preload="auto"
          loop={!canRotate}
          onEnded={() => advance(panel, src)}
          onError={() => advance(panel, src)}
          onTimeUpdate={(e) => {
            if (canRotate && e.currentTarget.currentTime >= MAX_SECONDS + panel * 2) {
              advance(panel, src);
            }
          }}
          className="h-full w-full object-cover"
        />
      ))}
    </div>
  );
}
