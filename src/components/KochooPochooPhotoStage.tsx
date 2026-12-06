"use client";

import { useEffect, useRef, useState } from "react";
import {
  PHOTO_GIFS,
  PHOTO_SCENES,
  type PhotoGifKey,
  type PhotoSceneKey,
} from "@/lib/kochoo-pochoo-scenes";
import type { DragWorldOffsets } from "@/components/ClinicDual3DScene";

// What the photo stage is showing right now: either one of the smooth
// animated GIFs (the animated photo itself, moving like a video, both
// doctor and patient in one frame) or one still scene with a slow
// Ken Burns drift so it still feels alive.
export type PhotoDisplay =
  | { type: "gif"; key: PhotoGifKey }
  | { type: "still"; key: PhotoSceneKey };

function displaySrc(d: PhotoDisplay): string {
  return d.type === "gif" ? PHOTO_GIFS[d.key].src : PHOTO_SCENES[d.key].src;
}

function displayLabel(d: PhotoDisplay): string {
  return d.type === "gif" ? PHOTO_GIFS[d.key].label : PHOTO_SCENES[d.key].label;
}

// The photo stage: the animated photo, NOT 3D figures. The doctor and
// the patient are the real illustrated people from the approved animated
// photo, both in one frame. Scenes crossfade smoothly (~700 ms) and the
// visible image drifts slowly (Ken Burns) so the stage keeps moving
// like a video. Dragging pans the photo; tapping the left half taps the
// staff member, tapping the right half taps Pochoo — the same
// drag / tap / double-tap behaviour as the 3D stage.
export default function KochooPochooPhotoStage({
  display,
  dragOffsets,
  animated,
  onStartDragKochoo,
  onStartDragPochoo,
  onDoubleTapDuo,
}: {
  display: PhotoDisplay;
  dragOffsets: DragWorldOffsets;
  animated: boolean;
  onStartDragKochoo: (e: React.PointerEvent) => void;
  onStartDragPochoo: (e: React.PointerEvent) => void;
  onDoubleTapDuo: () => void;
}) {
  const [visible, setVisible] = useState<PhotoDisplay>(display);
  const [previous, setPrevious] = useState<PhotoDisplay | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Crossfade: keep the outgoing image mounted for the fade, then drop it.
  useEffect(() => {
    if (displaySrc(display) === displaySrc(visible)) return;
    setPrevious(visible);
    setVisible(display);
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    fadeTimerRef.current = setTimeout(() => setPrevious(null), 800);
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [display]);

  // Dragging pans the photo a little (Return to Stage re-centres it).
  const panX = Math.max(-28, Math.min(28, ((dragOffsets.kx + dragOffsets.px) / 2) * 12));
  const panY = Math.max(-16, Math.min(16, ((dragOffsets.ky + dragOffsets.py) / 2) * 12));

  return (
    <div className="relative w-full h-full overflow-hidden rounded-xl bg-emerald-50/60">
      <style>{`@keyframes kp-kenburns { from { transform: scale(1) translate(0, 0); } to { transform: scale(1.09) translate(-1.2%, -1%); } } @keyframes kp-fadein { from { opacity: 0; } to { opacity: 1; } }`}</style>

      {/* Preload the default animated GIF so the first switch to it is instant. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={PHOTO_GIFS.story.src} alt="" aria-hidden="true" className="hidden" />

      {previous && (
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displaySrc(previous)}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="w-full h-full object-cover object-center select-none"
            style={{ transform: `translate(${panX}px, ${panY}px)` }}
          />
        </div>
      )}
      <div className="absolute inset-0" style={{ animation: "kp-fadein 0.7s ease-in-out" }}>
        <div
          className="w-full h-full"
          style={
            animated
              ? { animation: "kp-kenburns 14s ease-in-out infinite alternate" }
              : undefined
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displaySrc(visible)}
            alt={displayLabel(visible)}
            draggable={false}
            className="w-full h-full object-cover object-center select-none"
            style={{ transform: `translate(${panX}px, ${panY}px)` }}
          />
        </div>
      </div>

      {/* Tap zones: left half = staff member (Kochoo), right half = Pochoo.
          Same handlers as the 3D stage: drag to pan, tap for a reaction,
          double-tap for a special animation. */}
      <button
        type="button"
        aria-label="Tap the staff member"
        onPointerDown={onStartDragKochoo}
        className="absolute inset-y-0 left-0 w-1/2 touch-none select-none cursor-grab active:cursor-grabbing bg-transparent"
      />
      <button
        type="button"
        aria-label="Tap Pochoo"
        onPointerDown={onStartDragPochoo}
        className="absolute inset-y-0 right-0 w-1/2 touch-none select-none cursor-grab active:cursor-grabbing bg-transparent"
      />
      <div
        className="absolute bottom-1.5 left-2 z-10 pointer-events-none"
        onDoubleClick={onDoubleTapDuo}
      >
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/85 text-amc-navy shadow-sm">
          {displayLabel(visible)}
        </span>
      </div>
    </div>
  );
}
