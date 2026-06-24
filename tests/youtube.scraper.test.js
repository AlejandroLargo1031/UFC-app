import { describe, it, expect } from 'vitest';
import {
  parseVideoEventTag,
  isEventCompilationVideo,
  matchEventsToVideos,
  hasHighlightTitlePattern,
} from '../src/scrapers/youtube.scraper.js';

describe('youtube.scraper', () => {
  it('parseVideoEventTag extracts freedom, vegas and numbered UFC events', () => {
    expect(parseVideoEventTag('Every KNOCKOUT From UFC Freedom 250 🔥 | UFC Highlights')).toEqual({
      kind: 'freedom',
      number: 250,
    });
    expect(parseVideoEventTag('ALL 7 FINISHES From UFC Vegas 119 🔥 | UFC Highlights')).toEqual({
      kind: 'vegas',
      number: 119,
    });
    expect(parseVideoEventTag('UFC 328 Compilation: Best of Highlights')).toEqual({
      kind: 'ufc',
      number: 328,
    });
  });

  it('hasHighlightTitlePattern matches official suffix', () => {
    expect(hasHighlightTitlePattern('ALL 7 FINISHES From UFC Vegas 119 🔥 | UFC Highlights')).toBe(true);
    expect(hasHighlightTitlePattern('Random fight clip')).toBe(false);
  });

  it('isEventCompilationVideo distinguishes compilations from single fights', () => {
    expect(isEventCompilationVideo('ALL 7 FINISHES From UFC Vegas 119 🔥 | UFC Highlights')).toBe(true);
    expect(
      isEventCompilationVideo('Fighter A vs Fighter B | Full Fight Highlights | UFC')
    ).toBe(false);
  });

  it('matchEventsToVideos assigns freedom and vegas tags', () => {
    const eventos = [
      { id: 1, nombre: 'UFC Freedom 250', lugar: 'Washington, DC, USA', fecha: '2026-02-01' },
      { id: 2, nombre: 'UFC Fight Night: Muhammad vs. Bonfim', lugar: 'Las Vegas, Nevada, USA', fecha: '2026-01-25' },
    ];
    const videos = [
      { videoId: 'a', title: 'Every KNOCKOUT From UFC Freedom 250 🔥 | UFC Highlights', channel: 'UFC' },
      { videoId: 'b', title: 'ALL 7 FINISHES From UFC Vegas 118 🔥 | UFC Highlights', channel: 'UFC' },
    ];

    const matches = matchEventsToVideos(eventos, videos);
    expect(matches.get(1)?.video.videoId).toBe('a');
    expect(matches.get(1)?.matchType).toBe('freedom-250');
    expect(matches.get(2)?.video.videoId).toBe('b');
    expect(matches.get(2)?.matchType).toBe('vegas-118');
  });
});
