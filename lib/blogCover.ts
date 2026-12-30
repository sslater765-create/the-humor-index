import type { ShowScore } from './types';

type FilmLike = { slug: string; title: string; backdrop_path?: string | null };

// Which show or film a blog post is about, for its cover image. Most posts name
// the show or film in the title; the rest are listed by hand. "movie:<slug>"
// points at a film. Methodology posts borrow a show that fits the topic, so no
// card on the blog index is left blank.
const BY_SLUG: Record<string, string> = {
  'brooklyn-nine-nine-most-jokes-per-minute': 'brooklyn-nine-nine',
  'friends-was-never-the-fastest-show': 'friends',
  'chappelles-show-sketch-advantage': 'chappelles-show',
  'most-quotable-show': '30-rock',
  'most-consistent-show': 'parks-and-recreation',
  'pilots-score-below-their-show': 'seinfeld',
  'callbacks-score-higher': 'arrested-development',
  'which-joke-types-score-highest': 'its-always-sunny',
  'after-the-creator-left': 'veep',
  'the-office-after-michael': 'the-office',
  'what-the-rescore-changed': 'the-office',
  'first-season-is-the-worst': 'parks-and-recreation',
  'parks-improved-every-season': 'parks-and-recreation',
  'arrested-development-netflix-seasons': 'arrested-development',
  'is-the-office-actually-funny': 'the-office',
  'index-is-wrong-about-the-banana-stand': 'arrested-development',
  'index-is-wrong-about-festivus': 'seinfeld',
  'does-the-index-reward-famous-lines': 'seinfeld',
  // Films
  'five-more-movies-my-cousin-vinny-austin-powers': 'movie:my-cousin-vinny',
  'five-more-movies-knocked-up-ace-ventura': 'movie:knocked-up',
  'four-more-movies-dodgeball-home-alone': 'movie:dodgeball',
  'five-more-movies-animal-house-major-league': 'movie:animal-house',
  'six-more-movies-south-park-stripes': 'movie:south-park-bigger-longer-uncut',
  'five-more-movies-team-america-fish-called-wanda': 'movie:team-america-world-police',
  'mel-brooks-five-films-blazing-saddles': 'movie:blazing-saddles',
  'five-more-movies-princess-bride-christmas-vacation': 'movie:the-princess-bride',
  'five-more-movies-naked-gun-shaun-young-frankenstein': 'movie:the-naked-gun',
  'monty-python-check': 'movie:monty-python-and-the-holy-grail',
  // Methodology
  'how-we-score-comedy': '30-rock',
  'how-much-do-the-weights-matter': 'veep',
  'scorer-noise-floor': 'community',
  'bayesian-credible-intervals': 'the-simpsons',
  'imdb-vs-humor-index': 'the-office',
  'laugh-track-penalty': 'friends',
};

export function coverFor(slug: string, title: string, shows: ShowScore[], films: FilmLike[] = []): { slug: string; name: string; backdrop: string } | null {
  let key = BY_SLUG[slug];
  if (!key) {
    const t = title.toLowerCase();
    const hit = [...shows].sort((a, b) => b.name.length - a.name.length).find(s => t.includes(s.name.toLowerCase()));
    if (hit) key = hit.slug;
    else {
      const film = [...films].sort((a, b) => b.title.length - a.title.length).find(f => t.includes(f.title.toLowerCase()));
      key = film ? `movie:${film.slug}` : '';
    }
  }
  if (key.startsWith('movie:')) {
    const f = films.find(x => x.slug === key.slice(6));
    return f?.backdrop_path ? { slug: f.slug, name: f.title, backdrop: f.backdrop_path } : null;
  }
  const s = shows.find(x => x.slug === key);
  return s?.backdrop_path ? { slug: s.slug, name: s.name, backdrop: s.backdrop_path } : null;
}
