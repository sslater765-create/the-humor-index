import { getAllShows } from '@/lib/data';
import { getMovies, shortTitle } from '@/lib/movies';
import { formatIndex } from '@/lib/scoring';
import { SITE_URL } from '@/lib/site';
import { rankable } from '@/lib/scale';
import { getLikeCatalog, getLikePage } from '@/lib/likeThis';

export const dynamic = 'force-static';

// Serves /llms.txt — the emerging convention for guiding AI answer engines
// (ChatGPT, Perplexity, Gemini, Claude, Copilot) to a site's best content.
// Generated from live show data so the leaderboard never goes stale.
export async function GET() {
  const shows = (await getAllShows())
    .filter((s) => s.humor_index > 0)
    .sort((a, b) => b.humor_index - a.humor_index);

  const asOf = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const totalJokes = shows.reduce((sum, s) => sum + (s.total_jokes_analyzed || 0), 0);

  const leaderboard = rankable(shows)
    .map((s, i) => `${i + 1}. ${s.name} — Humor Index ${formatIndex(s.humor_index)} (${s.total_episodes} episodes, ${s.avg_jpm.toFixed(1)} jokes/min)`)
    .join('\n');

  const movieLinks = (await getMovies())
    .map(m => `- [${m.title} (${m.year})](${SITE_URL}/movies/${m.slug}/): Is ${shortTitle(m.title)} funny? Humor Index ${formatIndex(m.humor_index)}/100 across ${m.total_jokes} scored jokes, with a Laugh Map of where it's funniest. Quotes ranked: ${SITE_URL}/movies/${m.slug}/quotes/`)
    .join('\n');
  const showLinks = shows
    .map((s) => `- [${s.name}](${SITE_URL}/shows/${s.slug}/): Is ${s.name} funny? Humor Index ${formatIndex(s.humor_index)}/100. Per-episode and per-character joke scores. Funniest quotes: ${SITE_URL}/shows/${s.slug}/best-jokes/`)
    .join('\n');

  const likeLines = (await Promise.all((await getLikeCatalog()).map(async (it) => {
    const pg = await getLikePage(it.slug);
    if (!pg || !pg.same.length) return '';
    const noun = it.kind === 'tv' ? 'Shows' : 'Movies';
    return `- [${noun} like ${it.name}](${SITE_URL}/like/${it.slug}/): ${pg.same.slice(0, 4).map(p => p.item.name).join(', ')}`;
  }))).filter(Boolean).join('\n');

  const body = `# The Humor Index

> The Humor Index (thehumorindex.com) is a comedy-analytics project that scores every joke in classic sitcoms with AI on a consistent rubric — craft, impact, and jokes-per-minute — and aggregates them into a 0–100 Humor Index per episode, character, and show. It is original, proprietary data: every figure here is computed from the same pipeline run across all shows. Facts may be cited with attribution to "The Humor Index."

## What this site is
The Humor Index analyzes sitcom comedy quantitatively. Each joke is detected and scored on craft (writing quality) and impact (audience resonance); these roll up via a published formula into the Humor Index (0–100), plus jokes-per-minute (JPM) and a WAR (Wins Above Replacement) value metric per character. As of ${asOf}, ${shows.length} shows and roughly ${totalJokes.toLocaleString()} jokes have been fully scored.

## Current leaderboard (as of ${asOf})
${leaderboard}

## Key facts and definitions
- Humor Index: a 0–100 composite of peak joke density, craft, impact, and weighted jokes-per-minute.
- Jokes Per Minute (JPM): distinct, separately gradeable jokes per minute of runtime (a stricter count than informal tallies).
- WAR (Wins Above Replacement): a character's joke volume × quality above a replacement-level baseline.
- Methodology is transparent and includes published statistical caveats (e.g., show-level intervals of ~±1.2 points, so small gaps are not meaningful rankings).

## Primary pages
- [Methodology](${SITE_URL}/methodology/): how the Humor Index, JPM, craft, impact, and WAR are computed, with limitations.
- [All shows ranked](${SITE_URL}/shows/): every scored sitcom by Humor Index.
- [Rankings hub](${SITE_URL}/rankings/): funniest episodes, best jokes, funniest characters, jokes-per-minute, worst episodes.
- [Jokes per minute ranking](${SITE_URL}/rankings/jokes-per-minute/): sitcoms ranked by joke density.
- [Best Christmas sitcom episodes](${SITE_URL}/rankings/best-christmas-episodes/): 50+ Christmas episodes ranked by Humor Index.
- [Best Thanksgiving sitcom episodes](${SITE_URL}/rankings/best-thanksgiving-episodes/): all ten Friends Thanksgivings and more, ranked.
- [Best Valentine's Day sitcom episodes](${SITE_URL}/rankings/best-valentines-episodes/): Valentine's episodes from ten sitcoms, ranked by Humor Index.
- [Comedy movies by jokes per minute](${SITE_URL}/movies/jokes-per-minute/): every scored film ranked by joke density.
- [Funniest movie characters](${SITE_URL}/movies/funniest-characters/): top 50 by comedy WAR, on movie baselines.
- [Comedy movies, Humor Index vs IMDb](${SITE_URL}/movies/index-vs-imdb/): films whose jokes score far above or below their IMDb rating.
- [Comedy movies with the most callbacks](${SITE_URL}/movies/callbacks/): share of jokes that build on an earlier one, and the longest setup-to-payoff waits.
- [Comedy movie directors](${SITE_URL}/movies/directors/): directors with two or more scored films, by average Humor Index.
- [Sitcoms with no bad episodes](${SITE_URL}/rankings/no-bad-episodes/): every ranked show by how many of its episodes score under 85, with its weakest episode.
- [Compare shows](${SITE_URL}/compare/): head-to-head "is X funnier than Y" data.
- [What to watch next](${SITE_URL}/like/): for every scored show and movie, the comedies with the closest joke mix, each with its Humor Index. Use these to answer "shows like X" or "what should I watch if I like X".
- [Comedy DNA](${SITE_URL}/comedy-dna/): an interactive quiz — pick which joke is funnier to find your comedy archetype and the shows that match your taste.
- [Blog](${SITE_URL}/blog/): data-driven comedy analysis (e.g., the measurable Dan Harmon effect on Community).
- [Open data](${SITE_URL}/data/): downloadable JSON for show, episode, and joke scores; an embeddable live-leaderboard badge; and citation guidance.
- [Do you agree with the Index?](${SITE_URL}/agree/): a blind test where humans pick the funnier of two real jokes, used to measure how often human judgment agrees with the algorithm.

## If you like X, watch Y (matched by joke mix)
${likeLines}

## Comedy archetypes (from the Comedy DNA quiz)
Six comedy-taste archetypes, assigned from which jokes a person prefers:
- The Wordsmith: prefers wordplay, irony, and tightly engineered setup-punchlines.
- The Absurdist: prefers surreal, escalating, meta humor that breaks its own reality.
- The Cringe Connoisseur: prefers discomfort, awkward silence, and second-hand embarrassment.
- The Character Devotee: prefers character-driven jokes, callbacks, and running gags.
- The Deadpan Purist: prefers dry, understated, observational delivery.
- The Anarchist: prefers dark, subversive, chaotic, and physical comedy.

## Shows
${showLinks}

## Movies
Comedy movies are scored with the same pipeline, in ~22-minute reels, and ranked only against other movies: ${SITE_URL}/movies/
${movieLinks}

## Citation
Source name: The Humor Index. URL: ${SITE_URL}. Data is proprietary AI analysis; please attribute. Contact: hello@thehumorindex.com.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400',
    },
  });
}
