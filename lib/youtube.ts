// ────────────────────────────────────────────────────────────
// Sermons from Pastor Samuel Kharrat's YouTube channel
// @samuelkharrat5499 (UC2KbwC7Y3UTHxjg6UIpFdSw)
//
// Two sources, merged:
//  • lib/sermon-archive.json — every video on the channel (refresh with
//    `node scripts/update-sermon-archive.mjs`)
//  • the channel's public RSS feed — the 15 newest videos, fetched live
//    (no API key), so new sermons appear within the hour
// ────────────────────────────────────────────────────────────

import { Sermon } from './fallback-data';
import { parseSermonTitle } from './sermon-parse';
import archive from './sermon-archive.json';

export const CHANNEL_ID = 'UC2KbwC7Y3UTHxjg6UIpFdSw';
export const CHANNEL_URL = 'https://www.youtube.com/@samuelkharrat5499';
const FEED_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;

interface ArchiveEntry { id: string; title: string; length: string; date: string }

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&#39;/g, "'").replace(/&quot;/g, '"').trim();
}

function extractTag(xml: string, tag: string): string {
  const re = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = xml.match(re);
  return m ? decode(m[1]) : '';
}

export interface YouTubeVideo {
  videoId: string;
  title: string;
  published: string;
  description: string;
  thumbnailUrl: string;
  watchUrl: string;
  embedUrl: string;
}

export async function fetchYouTubeVideos(): Promise<YouTubeVideo[]> {
  try {
    const res = await fetch(FEED_URL, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const xml = await res.text();
    const entries = xml.match(/<entry>([\s\S]*?)<\/entry>/g) ?? [];
    return entries.map((entry): YouTubeVideo => {
      const videoId = extractTag(entry, 'yt:videoId');
      return {
        videoId,
        title: extractTag(entry, 'title'),
        published: extractTag(entry, 'published').split('T')[0],
        description: decode(entry.match(/<media:description>([\s\S]*?)<\/media:description>/i)?.[1] ?? ''),
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        watchUrl: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
      };
    });
  } catch {
    return [];
  }
}

function minutes(length: string): number {
  const parts = length.split(':').map(Number);
  if (parts.some(Number.isNaN) || parts.length < 2) return 0;
  const secs = parts.length === 3 ? parts[0] * 3600 + parts[1] * 60 + parts[2] : parts[0] * 60 + parts[1];
  return Math.round(secs / 60);
}

function toSermon(id: string, rawTitle: string, date: string, length: string): Sermon {
  const p = parseSermonTitle(rawTitle);
  return {
    _id: id,
    slug: id,
    title: p.title,
    titleAr: p.title,
    speaker: p.speakerEn,
    speakerAr: p.speakerAr,
    date,
    series: 'Sermon',
    seriesAr: 'عظة',
    scripture: p.scriptureEn,
    scriptureAr: p.scriptureAr,
    books: p.books,
    duration: minutes(length),
    youtubeUrl: `https://www.youtube.com/watch?v=${id}`,
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    excerpt: p.scriptureEn,
    excerptAr: p.scriptureAr,
    tags: p.books,
    featured: false,
  };
}

/** Every sermon on the channel, newest first. The newest is marked featured. */
export async function getAllSermons(): Promise<Sermon[]> {
  const live = await fetchYouTubeVideos();
  const byId = new Map<string, Sermon>();
  for (const v of archive as ArchiveEntry[]) byId.set(v.id, toSermon(v.id, v.title, v.date, v.length));
  for (const v of live) {
    const known = (archive as ArchiveEntry[]).find(a => a.id === v.videoId);
    byId.set(v.videoId, toSermon(v.videoId, v.title, v.published, known?.length ?? ''));
  }
  const sermons = Array.from(byId.values()).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  if (sermons[0]) sermons[0].featured = true;
  return sermons;
}

/** @deprecated kept for compatibility — use getAllSermons() */
export function youtubeToSermons(videos: YouTubeVideo[]): Sermon[] {
  return videos.map(v => toSermon(v.videoId, v.title, v.published, ''));
}
