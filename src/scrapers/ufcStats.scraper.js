import puppeteer from 'puppeteer';
import * as cheerio from 'cheerio';
import { getLaunchOptions, setupPage, getTotalPages, sleep } from './browser.js';

const BASE_URL = 'http://www.ufcstats.com/statistics/fighters';
const FIGHTER_DETAILS_URL = 'http://www.ufcstats.com/fighter-details';

function buildFightersUrl(char, page = 1) {
  if (page <= 1) {
    return `${BASE_URL}?char=${char}`;
  }
  return `${BASE_URL}?char=${char}&page=${page}`;
}

function parseFightersFromHtml(html) {
  const $ = cheerio.load(html);
  const fighters = [];

  $('table.b-statistics__table tbody tr').each((_, row) => {
    const cols = $(row).find('td');
    if (cols.length < 10) return;

    const firstName = $(cols[0]).text().trim();
    const lastNameLink = $(cols[1]).find('a');
    const lastName = lastNameLink.text().trim();
    const profileUrl = lastNameLink.attr('href') || '';
    const ufcStatsId = profileUrl.split('/').pop();

    if (!ufcStatsId) return;

    fighters.push({
      nombre: `${firstName} ${lastName}`.trim(),
      apodo: $(cols[2]).text().trim() || null,
      altura: $(cols[3]).text().trim() || null,
      peso: $(cols[4]).text().trim() || null,
      alcance: $(cols[5]).text().trim() || null,
      estilo: $(cols[6]).text().trim() || null,
      victorias: parseInt($(cols[7]).text().trim(), 10) || 0,
      derrotas: parseInt($(cols[8]).text().trim(), 10) || 0,
      empates: parseInt($(cols[9]).text().trim(), 10) || 0,
      ufc_stats_id: ufcStatsId,
      profile_url: profileUrl,
    });
  });

  return fighters;
}

async function scrapeFightersPage(page, char, pageNum) {
  await page.goto(buildFightersUrl(char, pageNum), {
    waitUntil: 'networkidle2',
    timeout: 60000,
  });
  await page.waitForSelector('table.b-statistics__table tbody tr', { timeout: 30000 });
  const html = await page.content();
  return parseFightersFromHtml(html);
}

export async function scrapeFightersByLetter(char, existingPage = null) {
  const ownBrowser = !existingPage;
  const browser = ownBrowser ? await puppeteer.launch(getLaunchOptions()) : existingPage.browser();
  const page = existingPage ?? (await setupPage(browser));

  try {
    const fighters = [];
    const firstPageFighters = await scrapeFightersPage(page, char, 1);
    fighters.push(...firstPageFighters);

    const totalPages = await getTotalPages(page);
    console.log(`  Letra ${char}: ${totalPages} página(s), ${firstPageFighters.length} en página 1`);

    for (let pageNum = 2; pageNum <= totalPages; pageNum++) {
      const pageFighters = await scrapeFightersPage(page, char, pageNum);
      fighters.push(...pageFighters);
      console.log(`  Letra ${char}: página ${pageNum}/${totalPages}, ${pageFighters.length} peleadores`);
      await sleep(300);
    }

    return fighters;
  } finally {
    if (ownBrowser) {
      await browser.close();
    }
  }
}

function parseFighterProfileFromHtml(html, ufcStatsId) {
  const $ = cheerio.load(html);
  const nombre = $('.b-content__title-highlight').text().trim();
  const recordText = $('.b-content__title-record').text().trim();
  const recordMatch = recordText.match(/(\d+)-(\d+)-(\d+)/);

  const details = {};
  $('.b-list__box-list-item').each((_, el) => {
    const text = $(el).text().replace(/\s+/g, ' ').trim();
    if (text.startsWith('Height:')) details.altura = text.replace('Height:', '').trim();
    if (text.startsWith('Weight:')) details.peso = text.replace('Weight:', '').trim();
    if (text.startsWith('Reach:')) details.alcance = text.replace('Reach:', '').trim();
    if (text.startsWith('STANCE:')) details.estilo = text.replace('STANCE:', '').trim();
  });

  return {
    nombre,
    apodo: null,
    victorias: recordMatch ? parseInt(recordMatch[1], 10) : 0,
    derrotas: recordMatch ? parseInt(recordMatch[2], 10) : 0,
    empates: recordMatch ? parseInt(recordMatch[3], 10) : 0,
    altura: details.altura || null,
    peso: details.peso || null,
    alcance: details.alcance || null,
    estilo: details.estilo || null,
    ufc_stats_id: ufcStatsId,
    profile_url: `${FIGHTER_DETAILS_URL}/${ufcStatsId}`,
  };
}

export async function scrapeFighterProfile(page, ufcStatsId) {
  const url = `${FIGHTER_DETAILS_URL}/${ufcStatsId}`;
  await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });
  const html = await page.content();
  return parseFighterProfileFromHtml(html, ufcStatsId);
}

export async function scrapeAllFighters() {
  const browser = await puppeteer.launch(getLaunchOptions());
  const page = await setupPage(browser);
  const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
  const allFighters = [];

  try {
    for (const char of letters) {
      console.log(`Scrapeando letra: ${char}`);
      const fighters = await scrapeFightersByLetter(char, page);
      allFighters.push(...fighters);
      console.log(`  Total letra ${char}: ${fighters.length} peleadores`);
      await sleep(500);
    }

    return allFighters;
  } finally {
    await browser.close();
  }
}
