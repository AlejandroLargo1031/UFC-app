import * as peleadorModel from './model.js';
import { parsePagination } from '../eventos/model.js';

export function mapScrapedFighter(fighter) {
  function emptyToNull(value) {
    if (!value || value === '--') return null;
    return value;
  }

  return {
    nombre: fighter.nombre,
    apodo: emptyToNull(fighter.apodo),
    categoria: emptyToNull(fighter.peso),
    ganadas: fighter.victorias ?? 0,
    perdidas: fighter.derrotas ?? 0,
    empates: fighter.empates ?? 0,
    altura: emptyToNull(fighter.altura),
    alcance: emptyToNull(fighter.alcance),
    estilo: emptyToNull(fighter.estilo),
    ufc_stats_id: fighter.ufc_stats_id,
    profile_url: fighter.profile_url,
  };
}

export async function syncPeleadores(fighters) {
  let guardados = 0;
  for (const fighter of fighters) {
    if (!fighter.ufc_stats_id) continue;
    await peleadorModel.upsertPeleador(mapScrapedFighter(fighter));
    guardados++;
  }
  return guardados;
}

export async function getPeleadores(query = {}) {
  return peleadorModel.getAllPeleadores(parsePagination(query));
}

export async function getPeleadorById(id) {
  return peleadorModel.getPeleadorById(id);
}

function statsChanged(existing, scraped) {
  if (!existing) return true;
  return (
    existing.ganadas !== scraped.victorias ||
    existing.perdidas !== scraped.derrotas ||
    existing.empates !== scraped.empates
  );
}

export async function syncPeleadoresStats(page, ufcStatsIds) {
  const uniqueIds = [...new Set(ufcStatsIds.filter(Boolean))];
  let actualizados = 0;
  let sinCambios = 0;

  for (const ufcStatsId of uniqueIds) {
    const existing = await peleadorModel.getByUfcStatsId(ufcStatsId);
    const { scrapeFighterProfile } = await import('../../scrapers/ufcStats.scraper.js');
    const scraped = await scrapeFighterProfile(page, ufcStatsId);

    if (!statsChanged(existing, scraped)) {
      sinCambios++;
      continue;
    }

    await peleadorModel.upsertPeleador(mapScrapedFighter(scraped));
    actualizados++;
    console.log(
      `  Stats actualizados: ${scraped.nombre} (${scraped.victorias}-${scraped.derrotas}-${scraped.empates})`
    );
    const { sleep } = await import('../../scrapers/browser.js');
    await sleep(200);
  }

  return { actualizados, sinCambios, total: uniqueIds.length };
}

export async function syncPeleadoresStatsFromWeb(ufcStatsIds) {
  if (!ufcStatsIds.length) {
    return { actualizados: 0, sinCambios: 0, total: 0 };
  }

  const { launchBrowser, setupPage } = await import('../../scrapers/browser.js');
  const browser = await launchBrowser();
  const page = await setupPage(browser);

  try {
    return await syncPeleadoresStats(page, ufcStatsIds);
  } finally {
    await browser.close();
  }
}

function mediaChanged(existing, scraped) {
  return (
    existing.imagen_url !== scraped.imagen_url ||
    existing.instagram !== scraped.instagram ||
    existing.twitter !== scraped.twitter ||
    existing.facebook !== scraped.facebook
  );
}

function mapMediaFields(scraped) {
  return {
    imagen_url: scraped.imagen_url,
    instagram: scraped.instagram,
    twitter: scraped.twitter,
    facebook: scraped.facebook,
    ufc_slug: scraped.slug,
    ufc_athlete_url: scraped.ufc_athlete_url,
    apodo: scraped.apodo,
  };
}

export async function syncPeleadoresMediaForNames(nombres) {
  const {
    fetchAthleteByName,
    buildAthletesByNameMap,
    findAthleteForPeleador,
    normalizeName,
  } = await import('../../scrapers/ufcAthletes.scraper.js');
  const { sleep } = await import('../../scrapers/browser.js');

  const uniqueNames = [...new Set(nombres.filter(Boolean))];
  const peleadores = await peleadorModel.getAllPeleadores({ page: 1, limit: 10000, offset: 0 });
  const allPeleadores = peleadores.data ?? peleadores;
  const peleadoresByName = new Map(
    allPeleadores.map((p) => [normalizeName(p.nombre), p])
  );

  let actualizados = 0;
  let sinCoincidencia = 0;
  let sinCambios = 0;

  for (let i = 0; i < uniqueNames.length; i++) {
    const nombre = uniqueNames[i];

    if (i === 0 || (i + 1) % 25 === 0 || i === uniqueNames.length - 1) {
      console.log(`  Progreso: ${i + 1}/${uniqueNames.length} — ${nombre}`);
    }

    const peleador = peleadoresByName.get(normalizeName(nombre));
    if (!peleador) {
      sinCoincidencia++;
      continue;
    }

    const candidates = await fetchAthleteByName(nombre);
    if (!candidates?.length) {
      sinCoincidencia++;
      continue;
    }

    const athletesByName = buildAthletesByNameMap(candidates);
    const scraped = findAthleteForPeleador(peleador, athletesByName);
    if (!scraped) {
      sinCoincidencia++;
      continue;
    }

    if (!mediaChanged(peleador, scraped)) {
      sinCambios++;
      continue;
    }

    await peleadorModel.updatePeleadorMedia(peleador.id, mapMediaFields(scraped));
    actualizados++;
    console.log(`  Media actualizada: ${nombre} → ${scraped.slug}`);
    await sleep(200);
  }

  return { revisados: uniqueNames.length, actualizados, sinCoincidencia, sinCambios };
}

export async function syncPeleadoresMedia({ onlyMissing = true } = {}) {
  const peleadores = onlyMissing
    ? await peleadorModel.getPeleadoresSinMedia()
    : (await peleadorModel.getAllPeleadores({ page: 1, limit: 10000, offset: 0 })).data;

  console.log(
    `Buscando imágenes y redes para ${peleadores.length} peleadores (consulta individual, sin catálogo completo)...`
  );

  const nombres = peleadores.map((p) => p.nombre);
  const result = await syncPeleadoresMediaForNames(nombres);

  return {
    revisados: result.revisados,
    actualizados: result.actualizados,
    sinCoincidencia: result.sinCoincidencia,
    sinCambios: result.sinCambios,
  };
}
