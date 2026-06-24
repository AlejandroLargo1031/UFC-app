import { describe, it, expect } from 'vitest';
import {
  normalizeName,
  buildAthletesByNameMap,
  findAthleteForPeleador,
} from '../src/scrapers/ufcAthletes.scraper.js';

describe('ufcAthletes.scraper', () => {
  it('normalizeName removes accents and punctuation', () => {
    expect(normalizeName('José Aldo')).toBe('jose aldo');
    expect(normalizeName('Sean O\'Malley')).toBe('sean omalley');
  });

  it('findAthleteForPeleador matches by normalized name', () => {
    const athletes = [
      { nombre: 'José Aldo', slug: 'jose-aldo', imagen_url: 'https://example.com/aldo.jpg' },
      { nombre: 'Charles Oliveira', slug: 'charles-oliveira', imagen_url: null },
    ];
    const map = buildAthletesByNameMap(athletes);
    const peleador = { nombre: 'Jose Aldo', ganadas: 32, perdidas: 8, empates: 0 };

    const match = findAthleteForPeleador(peleador, map);
    expect(match?.slug).toBe('jose-aldo');
    expect(findAthleteForPeleador({ nombre: 'Unknown Fighter' }, map)).toBeNull();
  });
});
