import axios from 'axios';

const INNERTUBE_URL = 'https://www.youtube.com/youtubei/v1/search?prettyPrint=false';
const CLIENT_VERSION = '2.20240101.00.00';

const OFFICIAL_CHANNEL_PATTERN = /^(UFC(\s|$| on | Brasil)|ufcespanol)/i;

const HIGHLIGHT_TITLE_SUFFIX = /\|\s*UFC\s+Highlights\s*$/i;

const LOCATION_VIDEO_RULES = [
  { key: 'las vegas', patterns: [/ufc\s+vegas\s*\d+/i, /\bvegas\b/i, /las vegas/i] },
  { key: 'washington', patterns: [/freedom\s*\d+/i, /\bdc\b/i, /washington/i] },
  { key: 'macau', patterns: [/macau/i] },
  { key: 'perth', patterns: [/perth/i] },
  { key: 'mexico', patterns: [/mexico/i, /mexico city/i] },
  { key: 'rio de janeiro', patterns: [/rio de janeiro/i, /\brio\b/i] },
  { key: 'abu dhabi', patterns: [/abu dhabi/i] },
  { key: 'london', patterns: [/london/i] },
  { key: 'paris', patterns: [/paris/i] },
  { key: 'baku', patterns: [/baku/, /azerbaijan/i] },
  { key: 'Oklahoma City', patterns: [/oklahoma city/i] },
  { key: 'Belgrade', patterns: [/belgrade/i] },
  { key: 'serbia', patterns: [/serbia/i] },
  { key: 'Philadelphia', patterns: [/philadelphia/i, /PA/, /United States/i] }, 
  { key: 'San Francisco', patterns: [/san francisco/i, /CA/, /United States/i] },
  { key: 'Newark', patterns: [/newark/i, /NJ/, /United States/i] },
  { key: 'Miami', patterns: [/miami/i, /FL/, /United States/i] },
  { key: 'Winnipeg', patterns: [/winnipeg/i, /MB/, /Canada/i] },
  { key: 'Seattle', patterns: [/seattle/i, /WA/, /United States/i] },
  { key: 'London', patterns: [/center/i, /London/i] },
  { key: 'Houston', patterns: [/houston/i, /TX/, /United States/i] },
  { key: 'Sydney', patterns: [/sydney/i, /NSW/, /Australia/i] },
  { key: 'Doha', patterns: [/doha/i, /Qatar/i] },
  { key: 'New York', patterns: [/new york/i, /NY/, /United States/i] },
  { key: 'Vancouver', patterns: [/vancouver/i, /BC/, /Canada/i] },
  { key: 'San Antonio', patterns: [/san antonio/i, /TX/, /United States/i] },
  { key: 'Montreal', patterns: [/montreal/i, /QC/, /Canada/i] },
  { key: 'Calgary', patterns: [/calgary/i, /AB/, /Canada/i] },
  { key: 'Edmonton', patterns: [/edmonton/i, /AB/, /Canada/i] },
  { key: 'Winnipeg', patterns: [/winnipeg/i, /MB/, /Canada/i] },
  { key: 'Santiago', patterns: [/santiago/i, /Chile/i] },
  { key: 'Buenos Aires', patterns: [/buenos aires/i, /Argentina/i] },
  { key: 'Sao Paulo', patterns: [/sao paulo/i, /Brazil/i] },
  { key: 'Rio de Janeiro', patterns: [/rio de janeiro/i, /Brazil/i] },
  { key: 'Sao Paulo', patterns: [/sao paulo/i, /Brazil/i] },
  { key: 'Chicago', patterns: [/chicago/i, /IL/, /United States/i] },
  { key: 'New Orleans', patterns: [/new orleans/i, /LA/, /United States/i] },
  { key: 'Xuhui', patterns: [/xuhui/i, /Shanghai/, /China/i] },
  { key: 'Nashville', patterns: [/nashville/i, /TN/, /United States/i] },
  { key: 'Atlanta', patterns: [/atlanta/i, /GA/, /United States/i] },
  { key: 'Kansas City', patterns: [/kansas city/i, /IA/, /United States/i] },
  { key: 'Des Moines', patterns: [/des moines/i, /IA/, /United States/i] },
  { key: 'Riyadh', patterns: [/riyadh/i, /Saudi Arabia/i] },
  { key: 'Inglewood', patterns: [/inglewood/i, /CA/, /United States/i] },
  { key: 'Tampa', patterns: [/tampa/i, /FL/, /United States/i] },
  { key: 'Salt Lake City', patterns: [/salt lake city/i, /UT/, /United States/i] },
  { key: 'Denver', patterns: [/denver/i, /CO/, /United States/i] },
  { key: 'Louisville', patterns: [/louisville/i, /KY/, /United States/i] },
  { key: 'St. Louis', patterns: [/st. louis/i, /MO/, /United States/i] },
  { key: 'Atlantic City', patterns: [/atlantic city/i, /NJ/, /United States/i] },
  { key: 'Anaheim', patterns: [/anaheim/i, /CA/, /United States/i] },
]; 

function walkVideos(node, videos) {
  if (!node) return;
  if (Array.isArray(node)) {
    for (const item of node) walkVideos(item, videos);
    return;
  }
  if (typeof node !== 'object') return;

  if (node.videoRenderer) {
    const video = parseVideoRenderer(node.videoRenderer);
    if (video) videos.push(video);
  }

  for (const value of Object.values(node)) {
    walkVideos(value, videos);
  }
}

function parseVideoRenderer(renderer) {
  const videoId = renderer.videoId;
  if (!videoId) return null;

  const title =
    renderer.title?.runs?.map((r) => r.text).join('') ||
    renderer.title?.simpleText ||
    '';

  const channel =
    renderer.ownerText?.runs?.map((r) => r.text).join('') ||
    renderer.longBylineText?.runs?.map((r) => r.text).join('') ||
    '';

  const publishedText = renderer.publishedTimeText?.simpleText || '';

  return { videoId, title, channel, publishedText };
}

export function normalizeText(text) {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isOfficialUfcChannel(channel) {
  return OFFICIAL_CHANNEL_PATTERN.test(channel || '');
}

export function hasHighlightTitlePattern(title) {
  return HIGHLIGHT_TITLE_SUFFIX.test(title.trim());
}

export function isEventCompilationVideo(title) {
  const lower = title.toLowerCase();
  const isCompilation =
    hasHighlightTitlePattern(title) ||
    lower.includes('highlight') ||
    lower.includes('finish') ||
    lower.includes('knockout') ||
    lower.includes('compilation') ||
    lower.includes('best of') ||
    lower.includes('full card') ||
    lower.includes('relive');

  const isSingleFight =
    lower.includes('mini fight highlight') ||
    (lower.includes(' vs ') && lower.includes('full fight') && !lower.includes('compilation'));

  return isCompilation && !isSingleFight;
}

export function parseVideoEventTag(title) {
  const freedom = title.match(/ufc\s+freedom\s*(\d+)/i);
  if (freedom) return { kind: 'freedom', number: parseInt(freedom[1], 10) };

  const vegas = title.match(/ufc\s+vegas\s*(\d+)/i);
  if (vegas) return { kind: 'vegas', number: parseInt(vegas[1], 10) };

  const ufcNumber = title.match(/\bufc\s+(\d{3})\b/i);
  if (ufcNumber) return { kind: 'ufc', number: parseInt(ufcNumber[1], 10) };

  return null;
}

export function parseEventTag(evento) {
  const name = evento.nombre || '';

  const freedom = name.match(/freedom\s*(\d+)/i);
  if (freedom) return { kind: 'freedom', number: parseInt(freedom[1], 10) };

  const ufcNumber = name.match(/\bUFC\s+(\d{3})\b/i);
  if (ufcNumber) return { kind: 'ufc', number: parseInt(ufcNumber[1], 10) };

  const locationKey = extractLocationKey(evento.lugar);
  if (locationKey === 'las vegas') {
    return { kind: 'vegas', eventId: evento.id, fecha: evento.fecha };
  }

  if (locationKey) {
    return { kind: 'location', key: locationKey, eventId: evento.id };
  }

  return null;
}

export function extractMainEventFighters(eventName) {
  const match = eventName.match(/([^:]+?)\s+vs\.?\s+(.+)$/i);
  if (!match) return [];

  const clean = (value) =>
    value
      .replace(/^UFC\s+\d*:?\s*/i, '')
      .replace(/^Fight Night:\s*/i, '')
      .trim();

  const fighter1 = clean(match[1]);
  const fighter2 = clean(match[2].replace(/\.$/, '').trim());

  return [fighter1, fighter2].filter(Boolean);
}

export function extractLocationKey(lugar) {
  if (!lugar) return null;
  const city = lugar.split(',')[0].trim().toLowerCase();
  const normalized = normalizeText(city);

  const rule = LOCATION_VIDEO_RULES.find(
    (r) => normalized.includes(r.key) || r.key.includes(normalized)
  );
  return rule?.key ?? normalized;
}

export function videoMatchesLocation(title, locationKey) {
  if (!locationKey) return false;

  const rule = LOCATION_VIDEO_RULES.find((r) => r.key === locationKey);
  const patterns = rule?.patterns ?? [new RegExp(locationKey.replace(/\s+/g, '\\s+'), 'i')];

  return patterns.some((pattern) => pattern.test(title));
}

export function videoMatchesEventTitle(eventName, title) {
  const fighters = extractMainEventFighters(eventName);
  if (fighters.length < 2) return false;

  const normalizedTitle = normalizeText(title);

  return fighters.every((fighter) => {
    const parts = normalizeText(fighter).split(' ').filter(Boolean);
    const lastName = parts[parts.length - 1];
    return normalizedTitle.includes(normalizeText(fighter)) || normalizedTitle.includes(lastName);
  });
}

export function extractVegasNumber(title) {
  const match = title.match(/ufc\s+vegas\s*(\d+)/i);
  return match ? parseInt(match[1], 10) : 0;
}

export async function searchVideos(query) {
  const response = await axios.post(
    INNERTUBE_URL,
    {
      context: {
        client: {
          clientName: 'WEB',
          clientVersion: CLIENT_VERSION,
          hl: 'en',
        },
      },
      query,
    },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: 20000,
    }
  );

  const videos = [];
  walkVideos(response.data, videos);
  return videos;
}

export async function fetchUfcChannelVideos(limit = 60) {
  const queries = [
    'UFC Highlights',
    'UFC Fight Night Highlights',
    'UFC Vegas Highlights',
    'UFC Freedom Highlights',
    'UFC full card highlights',
  ];

  const merged = [];

  for (const query of queries) {
    const videos = await searchVideos(query);
    const official = videos.filter(
      (v) => isOfficialUfcChannel(v.channel) && isEventCompilationVideo(v.title)
    );
    merged.push(...official);
  }

  const seen = new Set();
  const unique = [];

  for (const video of merged) {
    if (seen.has(video.videoId)) continue;
    seen.add(video.videoId);
    unique.push(video);
    if (unique.length >= limit) break;
  }

  return unique;
}

export function matchEventToVideo(evento, videos, { usedVideoIds = new Set() } = {}) {
  const available = videos.filter((v) => !usedVideoIds.has(v.videoId));
  const matches = matchEventsToVideos([evento], available);
  return matches.get(evento.id) ?? { video: null, matchType: null };
}

export function matchEventsToVideos(eventos, videos) {
  const usedVideoIds = new Set();
  const results = new Map();

  const sortedEvents = [...eventos].sort(
    (a, b) => new Date(b.fecha) - new Date(a.fecha)
  );

  for (const evento of sortedEvents) {
    const tag = parseEventTag(evento);
    if (!tag || tag.kind === 'vegas' || tag.kind === 'location') continue;

    const video = videos.find((v) => {
      if (usedVideoIds.has(v.videoId)) return false;
      const videoTag = parseVideoEventTag(v.title);
      return videoTag?.kind === tag.kind && videoTag.number === tag.number;
    });

    if (video) {
      usedVideoIds.add(video.videoId);
      results.set(evento.id, { video, matchType: `${tag.kind}-${tag.number}` });
    }
  }

  const vegasEvents = sortedEvents.filter((e) => parseEventTag(e)?.kind === 'vegas');
  const vegasVideos = videos
    .map((v) => ({ video: v, number: extractVegasNumber(v.title) }))
    .filter((entry) => entry.number > 0 && !usedVideoIds.has(entry.video.videoId))
    .sort((a, b) => b.number - a.number);

  vegasEvents.forEach((evento) => {
    if (results.has(evento.id)) return;
    const candidate = vegasVideos.find((entry) => !usedVideoIds.has(entry.video.videoId));
    if (!candidate) return;

    usedVideoIds.add(candidate.video.videoId);
    results.set(evento.id, {
      video: candidate.video,
      matchType: `vegas-${candidate.number}`,
    });
  });

  for (const evento of sortedEvents) {
    if (results.has(evento.id)) continue;
    const tag = parseEventTag(evento);
    if (tag?.kind !== 'location') continue;

    const locationVideos = videos.filter(
      (v) => !usedVideoIds.has(v.videoId) && videoMatchesLocation(v.title, tag.key)
    );

    if (locationVideos[0]) {
      usedVideoIds.add(locationVideos[0].videoId);
      results.set(evento.id, {
        video: locationVideos[0],
        matchType: `ubicacion-${tag.key}`,
      });
    }
  }

  for (const evento of sortedEvents) {
    if (results.has(evento.id)) continue;

    const video = videos.find(
      (v) => !usedVideoIds.has(v.videoId) && videoMatchesEventTitle(evento.nombre, v.title)
    );

    if (video) {
      usedVideoIds.add(video.videoId);
      results.set(evento.id, { video, matchType: 'titulo-peleadores' });
    }
  }

  return results;
}
