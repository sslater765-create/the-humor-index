/**
 * Episodes built from older clips. Their jokes were scored when they first
 * aired, so they keep their page and score but are left out of episode
 * rankings and out of the Index vs IMDb comparison. Format: slug/season/episode.
 */
const CLIP_EPISODES = new Set([
  'friends/4/21', // The One With The Invitation
  'friends/6/20', // The One With Mac And C.H.E.E.S.E.
  'friends/7/21', // The One With The Vows
  'friends/8/19', // The One With Joey's Interview
  'friends/9/10', // The One With Christmas In Tulsa
  'friends/10/10', // The One Where Chandler Gets Caught
  'its-always-sunny/13/7', // The Gang Does a Clip Show
]);
export const isClipEpisode = (slug: string, season: number, episode: number) => CLIP_EPISODES.has(`${slug}/${season}/${episode}`);

/** A show's episodes minus its clip shows, for anything that ranks episodes. */
export const withoutClips = <T extends { season: number; episode_number: number }>(slug: string, eps: T[]): T[] =>
  eps.filter(e => !isClipEpisode(slug, e.season, e.episode_number));
