import * as eventoModel from './model.js';
import * as peleaModel from '../peleas/model.js';
import * as peleadorModel from '../peleadores/model.js';
import { launchBrowser, setupPage, sleep } from '../../scrapers/browser.js';
import {
  iterateEventsNewestFirst,
  scrapeEventFights,
  scrapeUpcomingEvents,
} from '../../scrapers/events.scraper.js';
import { syncPeleadoresStats } from '../peleadores/service.js';

async function resolvePeleadorId(fighter) {
  return peleadorModel.ensurePeleadorByUfcStatsId(
    fighter.ufc_stats_id,
    fighter.nombre
  );
}

function buildFightUfcStatsId(event, fight) {
  if (fight.ufc_stats_id) return fight.ufc_stats_id;
  return `${event.ufc_stats_id}_${fight.peleador1.ufc_stats_id}_${fight.peleador2.ufc_stats_id}`;
}

function collectFighterIds(fights) {
  const ids = new Set();
  for (const fight of fights) {
    if (fight.peleador1?.ufc_stats_id) ids.add(fight.peleador1.ufc_stats_id);
    if (fight.peleador2?.ufc_stats_id) ids.add(fight.peleador2.ufc_stats_id);
  }
  return ids;
}

async function saveEventWithFights(event, fights) {
  const savedEvent = await eventoModel.upsertEvento(event);
  let peleasGuardadas = 0;

  for (const fight of fights) {
    const peleador1Id = await resolvePeleadorId(fight.peleador1);
    const peleador2Id = await resolvePeleadorId(fight.peleador2);

    let ganadorId = null;
    if (fight.ganador_ufc_stats_id) {
      ganadorId = await peleadorModel.findIdByUfcStatsId(fight.ganador_ufc_stats_id);
    }

    await peleaModel.upsertPelea({
      evento_id: savedEvent.id,
      peleador1_id: peleador1Id,
      peleador2_id: peleador2Id,
      ganador_id: ganadorId,
      metodo: fight.metodo,
      ufc_stats_id: buildFightUfcStatsId(event, fight),
      fight_url: fight.fight_url,
    });
    peleasGuardadas++;
  }

  return { evento: savedEvent, peleasGuardadas, fighterIds: collectFighterIds(fights) };
}

export async function syncEventosYPeleas(eventsWithFights) {
  let eventosGuardados = 0;
  let peleasGuardadas = 0;

  for (const { event, fights } of eventsWithFights) {
    const result = await saveEventWithFights(event, fights);
    eventosGuardados++;
    peleasGuardadas += result.peleasGuardadas;
  }

  return { eventosGuardados, peleasGuardadas };
}

export async function syncUpcomingEvents(page, options = {}) {
  const { skipExistingFights = false } = options;

  const upcoming = await scrapeUpcomingEvents(page);
  console.log(`Eventos próximos encontrados: ${upcoming.length}`);

  let eventosGuardados = 0;
  let peleasGuardadas = 0;
  const fighterIds = new Set();

  for (const event of upcoming) {
    const exists =
      skipExistingFights && (await eventoModel.existsByUfcStatsId(event.ufc_stats_id));

    if (exists) {
      await eventoModel.upsertEvento({ ...event, estado: 'proximo' });
      console.log(`  Ya existe, omitiendo peleas: ${event.nombre}`);
      continue;
    }

    const fights = await scrapeEventFights(page, event.event_url);
    const result = await saveEventWithFights({ ...event, estado: 'proximo' }, fights);
    eventosGuardados++;
    peleasGuardadas += result.peleasGuardadas;
    result.fighterIds.forEach((id) => fighterIds.add(id));
    console.log(`  Guardado: ${event.nombre} (${fights.length} peleas)`);
    await sleep(300);
  }

  return { eventosGuardados, peleasGuardadas, fighterIds: [...fighterIds] };
}

export async function syncUpcomingEventsFromWeb(options = {}) {
  const browser = await launchBrowser();
  const page = await setupPage(browser);

  try {
    return await syncUpcomingEvents(page, options);
  } finally {
    await browser.close();
  }
}

export async function syncNewEvents(page) {
  let eventosGuardados = 0;
  let peleasGuardadas = 0;
  const fighterIds = new Set();

  for await (const { event, estado } of iterateEventsNewestFirst(page)) {
    const exists = await eventoModel.existsByUfcStatsId(event.ufc_stats_id);

    if (exists) {
      console.log(`Ya existe en BD: ${event.nombre}. Deteniendo scrape.`);
      break;
    }

    const fights = await scrapeEventFights(page, event.event_url);
    const result = await saveEventWithFights({ ...event, estado }, fights);
    eventosGuardados++;
    peleasGuardadas += result.peleasGuardadas;
    result.fighterIds.forEach((id) => fighterIds.add(id));
    console.log(`  Guardado: ${event.nombre} (${fights.length} peleas)`);
    await sleep(300);
  }

  return { eventosGuardados, peleasGuardadas, fighterIds: [...fighterIds] };
}

export async function syncNewEventsFromWeb() {
  const browser = await launchBrowser();
  const page = await setupPage(browser);

  try {
    return await syncNewEvents(page);
  } finally {
    await browser.close();
  }
}

async function runWeeklySyncWithBrowser() {
  const browser = await launchBrowser();
  const page = await setupPage(browser);

  try {
    console.log('--- Sincronización semanal: eventos próximos ---');
    const upcoming = await syncUpcomingEvents(page, { skipExistingFights: true });

    console.log('--- Sincronización semanal: eventos completados (incremental) ---');
    const completed = await syncNewEvents(page);

    const fighterIds = [...new Set([...upcoming.fighterIds, ...completed.fighterIds])];
    const recentFighterIds = await peleaModel.getFighterUfcStatsIdsFromRecentCompletedEvents(2);
    const allFighterIds = [...new Set([...fighterIds, ...recentFighterIds])];
    console.log(`Peleadores a actualizar: ${allFighterIds.length}`);

    let stats = { actualizados: 0, sinCambios: 0, total: 0 };
    if (allFighterIds.length > 0) {
      console.log('--- Actualizando stats de peleadores ---');
      stats = await syncPeleadoresStats(page, allFighterIds);
    }

    return { upcoming, completed, stats };
  } finally {
    await browser.close();
  }
}

export async function runWeeklySyncFromWeb() {
  const syncResult = await runWeeklySyncWithBrowser();
  return syncResult;
}
