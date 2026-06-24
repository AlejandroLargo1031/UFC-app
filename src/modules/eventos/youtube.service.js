import * as eventoModel from './model.js';
import {
  fetchUfcChannelVideos,
  matchEventsToVideos,
} from '../../scrapers/youtube.scraper.js';

export async function syncYoutubeHighlightForLatestEvent() {
  const result = await syncYoutubeHighlightsForRecentEvents(1);
  return result.detalles[0] ?? { evento: null, actualizado: false, sinVideo: true };
}

export async function syncYoutubeHighlightsForRecentEvents(limit = 10) {
  const eventos = await eventoModel.getRecentCompletedEventos(limit);
  if (!eventos.length) {
    return { actualizados: 0, sinVideo: 0, sinCambios: 0, detalles: [], videosRevisados: 0 };
  }

  console.log(`Sincronizando highlights para ${eventos.length} carteleras...`);
  console.log('Obteniendo videos recientes de @UFC...');
  const videos = await fetchUfcChannelVideos(60);
  console.log(`  Videos de cartelera encontrados: ${videos.length}`);

  const matches = matchEventsToVideos(eventos, videos);
  let actualizados = 0;
  let sinVideo = 0;
  let sinCambios = 0;
  const detalles = [];

  for (const evento of eventos) {
    const match = matches.get(evento.id);

    if (!match?.video) {
      sinVideo++;
      console.log(`  Sin video: ${evento.nombre}`);
      detalles.push({ evento: evento.nombre, sinVideo: true });
      continue;
    }

    const { video, matchType } = match;

    if (evento.youtube_video_id === video.videoId) {
      sinCambios++;
      console.log(`  Sin cambios: ${evento.nombre} → ${video.videoId}`);
      detalles.push({
        evento: evento.nombre,
        videoId: video.videoId,
        videoTitle: video.title,
        matchType,
        actualizado: false,
        sinCambios: true,
      });
      continue;
    }

    await eventoModel.updateYoutubeVideoId(evento.id, video.videoId);
    actualizados++;
    console.log(`  [${matchType}] ${evento.nombre}`);
    console.log(`    → ${video.title} (${video.videoId})`);
    detalles.push({
      evento: evento.nombre,
      videoId: video.videoId,
      videoTitle: video.title,
      matchType,
      actualizado: true,
    });
  }

  return {
    actualizados,
    sinVideo,
    sinCambios,
    detalles,
    videosRevisados: videos.length,
  };
}
