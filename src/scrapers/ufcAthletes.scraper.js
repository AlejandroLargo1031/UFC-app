import axios from 'axios';

const BASE_URL = 'https://www.ufcespanol.com/jsonapi/node/athlete';
const PAGE_SIZE = 50;
const INCLUDE = 'image.field_media_image';
const REQUEST_TIMEOUT_MS = 30000;
const PAGE_DELAY_MS = 300;

const DEFAULT_HEADERS = {
  Accept: 'application/vnd.api+json',
};

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

const client = axios.create({
  headers: DEFAULT_HEADERS,
  timeout: REQUEST_TIMEOUT_MS,
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, retries = 5) {
  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await client.get(url);
      return response.data;
    } catch (error) {
      lastError = error;
      const status = error.response?.status;
      const retryable =
        RETRYABLE_STATUS.has(status) ||
        error.code === 'ECONNABORTED' ||
        error.code === 'ETIMEDOUT';

      if (!retryable || attempt >= retries) break;

      const waitMs = attempt * 1000;
      console.log(`  Reintento ${attempt}/${retries - 1} en ${waitMs}ms (${status || error.code})...`);
      await sleep(waitMs);
    }
  }

  const status = lastError.response?.status;
  throw new Error(`UFC API error ${status || lastError.code}: ${url}`);
}

function buildUrl(params) {
  const parts = Object.entries(params).map(
    ([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value)}`
  );
  return `${BASE_URL}?${parts.join('&')}`;
}

function buildIncludedMap(included = []) {
  const map = new Map();
  for (const item of included) {
    map.set(`${item.type}:${item.id}`, item);
  }
  return map;
}

function parseSocialLink(field) {
  if (!field) return null;
  if (typeof field === 'string') return field || null;
  return field.uri || null;
}

function getImageFromMetatags(attrs) {
  for (const tag of attrs.metatag || []) {
    const property = tag.attributes?.property || tag.attributes?.name;
    if (property === 'og:image' || property === 'twitter:image') {
      return tag.attributes.content || null;
    }
  }
  return null;
}

function getImageUrl(athlete, includedMap) {
  const imageRef = athlete.relationships?.image?.data;
  if (!imageRef) {
    return getImageFromMetatags(athlete.attributes);
  }

  const media = includedMap.get(`${imageRef.type}:${imageRef.id}`);
  if (!media) {
    return getImageFromMetatags(athlete.attributes);
  }

  const fileRef = media.relationships?.field_media_image?.data;
  if (!fileRef) {
    return getImageFromMetatags(athlete.attributes);
  }

  const file = includedMap.get(`${fileRef.type}:${fileRef.id}`);
  return file?.attributes?.uri?.url || getImageFromMetatags(athlete.attributes);
}

export function parseAthleteNode(athlete, included = []) {
  const includedMap = buildIncludedMap(included);
  const attrs = athlete.attributes;

  return {
    nombre: attrs.title,
    apodo: attrs.nickname || null,
    slug: attrs.path?.alias?.replace('/athlete/', '') || null,
    ufc_athlete_url: attrs.path?.alias
      ? `https://www.ufcespanol.com${attrs.path.alias}`
      : null,
    imagen_url: getImageUrl(athlete, includedMap),
    instagram: parseSocialLink(attrs.instagram),
    twitter: parseSocialLink(attrs.twitter),
    facebook: parseSocialLink(attrs.facebook),
  };
}

export function normalizeName(name) {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function nameToSlug(nombre) {
  return normalizeName(nombre).replace(/\s+/g, '-');
}

export async function fetchAthletesPage(offset = 0, limit = PAGE_SIZE) {
  const url = buildUrl({
    'page[limit]': limit,
    'page[offset]': offset,
    include: INCLUDE,
  });
  const data = await fetchJson(url);

  const athletes = (data.data || []).map((node) =>
    parseAthleteNode(node, data.included)
  );

  return {
    athletes,
    nextOffset: data.links?.next ? offset + limit : null,
  };
}

export async function fetchAllAthletes({ onPage } = {}) {
  const allAthletes = [];
  let offset = 0;

  while (true) {
    if (onPage) {
      onPage({ offset, count: 0, total: allAthletes.length, fetching: true });
    }

    const { athletes, nextOffset } = await fetchAthletesPage(offset);
    allAthletes.push(...athletes);

    if (onPage) {
      onPage({ offset, count: athletes.length, total: allAthletes.length, fetching: false });
    }

    if (nextOffset === null) break;
    offset = nextOffset;
    await sleep(PAGE_DELAY_MS);
  }

  return allAthletes;
}

export async function fetchAthleteByName(nombre) {
  const url = buildUrl({
    'filter[title]': nombre,
    include: INCLUDE,
  });
  const data = await fetchJson(url);

  const nodes = data.data || [];
  if (!nodes.length) return null;

  return nodes.map((node) => parseAthleteNode(node, data.included));
}

export function findAthleteForPeleador(peleador, athletesByName) {
  const candidates = athletesByName.get(normalizeName(peleador.nombre));
  if (!candidates?.length) return null;
  return candidates[0];
}

export function buildAthletesByNameMap(athletes) {
  const map = new Map();
  for (const athlete of athletes) {
    const key = normalizeName(athlete.nombre);
    if (!key) continue;
    if (!map.has(key)) {
      map.set(key, []);
    }
    map.get(key).push(athlete);
  }
  return map;
}
