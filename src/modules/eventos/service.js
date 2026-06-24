import * as eventoModel from './model.js';
export {
  syncEventosYPeleas,
  syncUpcomingEvents,
  syncUpcomingEventsFromWeb,
  syncNewEvents,
  syncNewEventsFromWeb,
} from './sync.service.js';
export {
  syncYoutubeHighlightForLatestEvent,
  syncYoutubeHighlightsForRecentEvents,
} from './youtube.service.js';

export async function getEventos(query = {}) {
  return eventoModel.getAllEventos(eventoModel.parsePagination(query));
}

export async function getEventosUpcoming() {
  return eventoModel.getUpcomingEventosWithFights();
}

export async function getEventosCompleted(query = {}) {
  return eventoModel.getCompletedEventos(eventoModel.parsePagination(query));
}

export async function getEventoById(id) {
  return eventoModel.getEventoByIdWithFights(id);
}

export async function runWeeklySyncFromWeb() {
  const { runWeeklySyncFromWeb: syncEvents } = await import('./sync.service.js');
  const { syncYoutubeHighlightsForRecentEvents } = await import('./youtube.service.js');

  const syncResult = await syncEvents();

  console.log('--- Highlights de YouTube (@UFC) ---');
  const youtube = await syncYoutubeHighlightsForRecentEvents(10);

  return { ...syncResult, youtube };
}
