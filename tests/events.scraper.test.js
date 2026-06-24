import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { describe, it, expect } from 'vitest';
import { parseEventsFromHtml, parseFightsFromHtml } from '../src/scrapers/events.scraper.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const eventsHtml = readFileSync(join(__dirname, 'fixtures/events.html'), 'utf8');
const fightsHtml = readFileSync(join(__dirname, 'fixtures/fights.html'), 'utf8');

describe('events.scraper', () => {
  it('parseEventsFromHtml extracts event metadata', () => {
    const events = parseEventsFromHtml(eventsHtml, 'completado');
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      nombre: 'UFC 328: Chimaev vs. Strickland',
      ufc_stats_id: 'abc123',
      lugar: 'Newark, New Jersey, USA',
      estado: 'completado',
    });
    expect(events[0].fecha).toMatch(/^2026-03-0[78]$/);
  });

  it('parseFightsFromHtml extracts fighters and result', () => {
    const fights = parseFightsFromHtml(fightsHtml);
    expect(fights).toHaveLength(1);
    expect(fights[0].peleador1.nombre).toBe('Khamzat Chimaev');
    expect(fights[0].peleador2.nombre).toBe('Sean Strickland');
    expect(fights[0].ganador_ufc_stats_id).toBe('f1');
    expect(fights[0].metodo).toContain('KO/TKO');
  });
});
