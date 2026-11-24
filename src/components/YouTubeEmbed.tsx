"use client";

import { useState } from "react";
import { ExternalLink, Play, AlertCircle } from "lucide-react";

/**
 * Robust YouTube video ID parser
 * Handles:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://youtube.com/shorts/VIDEO_ID
 * - https://m.youtube.com/watch?v=VIDEO_ID
 * - Raw 11-char ID
 */
export function getYouTubeVideoId(url?: string | null): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/;
  const match = trimmed.match(regExp);
  if (match && match[1]) {
    return match[1];
  }
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }
  return null;
}

export function YouTubeEmbed({
  url,
  title = "YouTube Video Announcement",
  className = "",
}: {
  url?: string | null;
  title?: string;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);
  const videoId = getYouTubeVideoId(url);

  if (!url || !videoId) {
    return null;
  }

  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950 shadow-md">
        {!hasError ? (
          <iframe
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="h-full w-full border-0"
            onError={() => setHasError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-white">
            <AlertCircle className="h-8 w-8 text-amber-400 mb-2" />
            <p className="text-sm">Unable to load player preview.</p>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 transition"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Watch directly on YouTube
            </a>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span className="flex items-center gap-1.5 font-medium text-red-600">
          <Play className="h-3.5 w-3.5 fill-current" /> Embedded YouTube Broadcast
        </span>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 font-medium text-orange-600 hover:text-orange-700 hover:underline"
        >
          Open in YouTube <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
