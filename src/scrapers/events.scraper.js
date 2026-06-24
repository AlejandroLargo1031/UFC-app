import * as cheerio from 'cheerio';
import { launchBrowser, setupPage, getTotalPages, sleep } from './browser.js';

const COMPLETED_EVENTS_URL = 'http://www.ufcstats.com/statistics/events/completed';
const UPCOMING_EVENTS_URL = 'http://www.ufcstats.com/statistics/events/upcoming';

function buildEventsUrl(baseUrl, page = 1) {
  if (page <= 1) return baseUrl;
  return `${baseUrl}?page=${page}`;
}

function parseDate(dateText) {
  if (!dateText) return null;
  const date = new Date(dateText.trim());
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function cleanText(value) {
  return value?.replace(/\s+/g, ' ').trim() || null;
}

export function parseEventsFromHtml(html, estado = 'completado') {
  const $ = cheerio.load(html);
  const events = [];

  $('tr.b-statistics__table-row').each((_, row) => {
    const cols = $(row).find('td');
    if (cols.length < 2) return;

    const link = $(cols[0]).find('a[href*="event-details"]').first();
    const nombre = cleanText(link.text());
    const profileUrl = link.attr('href') || '';
    const ufcStatsId = profileUrl.split('/').pop();

    if (!nombre || !ufcStatsId) return;

    events.push({
      nombre,
      fecha: parseDate($(cols[0]).find('.b-statistics__date').text()),
      lugar: cleanText($(cols[1]).text()),
      ufc_stats_id: ufcStatsId,
      event_url: profileUrl,
      estado,
    });
  });

  return events;
}

export function parseFightsFromHtml(html) {
  const $ = cheerio.load(html);
  const fights = [];

  $('tr.b-fight-details__table-row').each((_, row) => {
    const cols = $(row).find('td');
    if (cols.length < 10) return;

    const fightLink =
      $(cols[0]).find('a[href*="fight-details"]').attr('href') ||
      $(row).find('a[href*="fight-details"]').attr('href') ||
      '';
    const ufcStatsId = fightLink ? fightLink.split('/').pop() : null;

    const fighterLinks = $(cols[1])
      .find('a[href*="fighter-details"]')
      .map((__, anchor) => ({
        nombre: cleanText($(anchor).text()),
        ufc_stats_id: $(anchor).attr('href')?.split('/').pop(),
      }))
      .get()
      .filter((fighter) => fighter.nombre && fighter.ufc_stats_id);

    if (fighterLinks.length < 2) return;

    const flag = cleanText($(cols[0]).find('.b-flag__text').text())?.toLowerCase();
    let ganadorUfcStatsId = null;

    if (flag === 'win') {
      ganadorUfcStatsId = fighterLinks[0].ufc_stats_id;
    } else if (flag === 'loss') {
      ganadorUfcStatsId = fighterLinks[1].ufc_stats_id;
    }

    const metodoResultado = cleanText($(cols[7]).text());
    const round = cleanText($(cols[8]).text());
    const tiempo = cleanText($(cols[9]).text());
    const categoria = cleanText($(cols[6]).text());

    let metodo = null;
    if (metodoResultado) {
      metodo = [metodoResultado, round && `R${round}`, tiempo].filter(Boolean).join(' ');
    } else if (categoria) {
      metodo = `Pendiente (${categoria})`;
    } else {
      metodo = 'Pendiente';
    }

    fights.push({
      ufc_stats_id: ufcStatsId,
      fight_url: fightLink || null,
      peleador1: fighterLinks[0],
      peleador2: fighterLinks[1],
      ganador_ufc_stats_id: ganadorUfcStatsId,
      metodo,
      es_programada: !ufcStatsId,
    });
  });

  return fights;
}

async function loadPageHtml(page, url, selector) {
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  await page.waitForSelector(selector, { timeout: 30000 });
  return page.content();
}

export async function scrapeEventsPage(page, baseUrl, pageNum = 1, estado = 'completado') {
  const html = await loadPageHtml(
    page,
    buildEventsUrl(baseUrl, pageNum),
    'tr.b-statistics__table-row'
  );
  return parseEventsFromHtml(html, estado);
}

export async function scrapeEventFights(page, eventUrl) {
  const html = await loadPageHtml(page, eventUrl, 'tr.b-fight-details__table-row');
  return parseFightsFromHtml(html);
}

export async function scrapeUpcomingEvents(page) {
  return scrapeEventsPage(page, UPCOMING_EVENTS_URL, 1, 'proximo');
}

export async function* iterateEventsNewestFirst(page) {
  const upcoming = await scrapeEventsPage(page, UPCOMING_EVENTS_URL, 1, 'proximo');
  console.log(`Eventos próximos: ${upcoming.length}`);

  for (const event of upcoming) {
    yield { event, estado: 'proximo' };
  }

  await loadPageHtml(page, buildEventsUrl(COMPLETED_EVENTS_URL, 1), 'tr.b-statistics__table-row');
  const totalPages = await getTotalPages(page);
  console.log(`Eventos completados: ${totalPages} página(s)`);

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    const events =
      pageNum === 1
        ? parseEventsFromHtml(await page.content(), 'completado')
        : await scrapeEventsPage(page, COMPLETED_EVENTS_URL, pageNum, 'completado');

    console.log(`  [completado] Página ${pageNum}/${totalPages}: ${events.length} eventos`);

    for (const event of events) {
      yield { event, estado: 'completado' };
    }

    await sleep(300);
  }
}

export async function scrapeAllEventsWithFights(existingPage = null) {
  const ownBrowser = !existingPage;
  const browser = ownBrowser ? await launchBrowser() : existingPage.browser();
  const page = existingPage ?? (await setupPage(browser));
  const result = [];

  try {
    for await (const item of iterateEventsNewestFirst(page)) {
      const fights = await scrapeEventFights(page, item.event.event_url);
      result.push({ event: { ...item.event, estado: item.estado }, fights });
      await sleep(300);
    }
    return result;
  } finally {
    if (ownBrowser) {
      await browser.close();
    }
  }
}
