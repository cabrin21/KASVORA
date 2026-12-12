/**
 * Catalogue de flux dont tu détiens les droits ou une autorisation de diffusion.
 * Les URL vidéo sont déclarées dans public/streams.json (manifests HLS/DASH).
 * TMDB fournit les métadonnées, pas les films ni leurs doublages.
 */
export const movieStreamingService = {
  getMovieStreamUrl: (tmdbId: number | string) => `licensed://movie/${tmdbId}`,
  getTVStreamUrl: (tmdbId: number | string, season = 1, episode = 1) =>
    `licensed://tv/${tmdbId}/${season}/${episode}`,
};
