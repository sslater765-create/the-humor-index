import Link from 'next/link';
import PageHeader from '@/components/layout/PageHeader';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-static';

export const metadata = {
  title: 'Changelog: Every Change to the Humor Index Scores',
  description: 'Dated record of rescores, method changes and corrections to the Humor Index, so a number you saw last month can be traced to today’s.',
  alternates: { canonical: `${SITE_URL}/changelog/` },
};

// Newest first. Add a line whenever a published score moves.
const LOG: Array<{ date: string; what: string; detail: string; link?: string }> = [
  { date: '2027-01-01', what: 'Futurama rescored', detail: 'All 164 episodes rescored on the current model, 27 of them for the first time, including the 2026 season. Futurama enters the ranking at 92.1 (it was 75.6, unranked), 10th of 19, just ahead of Community. Jokes found: 8,900 to 14,483. At 4.01 a minute it passes Brooklyn Nine-Nine for the most of any show. \u201c31st Century Fox\u201d had been scored from another episode\u2019s transcript and is corrected. Six late episodes, from \u201cCold Warriors\u201d to \u201cMeanwhile\u201d, have new episode numbers. The earlier-model estimate now uses five rescores, so the average gain goes from 10.9 to 12.0.', link: '/shows/futurama/' },
  { date: '2026-12-31', what: 'Clip shows no longer ranked', detail: 'Seven episodes built from older clips, six of Friends and one of Always Sunny, are out of the episode rankings, because their jokes were already scored where they first aired. They keep their pages and scores, and no show\u2019s Humor Index changed. Index vs IMDb is redrawn for movies and TV, and show pages now list every episode\u2019s score, with IMDb a tap away.', link: '/rankings/index-vs-imdb/' },
  { date: '2026-12-30', what: 'Five more movies', detail: "My Cousin Vinny, Austin Powers: The Spy Who Shagged Me, Pineapple Express, Legally Blonde and Mrs. Doubtfire are scored, 70 films in all. My Cousin Vinny is the highest of the five at No. 43. No existing score changed; Stripes and Meet the Parents move down a tier, to the Minors.", link: '/blog/five-more-movies-my-cousin-vinny-austin-powers/' },
  { date: '2026-12-29', what: 'More data on every movie', detail: 'Movie pages now show IMDb standing, elite joke rate, callbacks from setup to payoff, Comedy DNA against the average movie, character WAR, and each film\u2019s tier and 95% interval. New lists: movie characters, Index vs IMDb, callbacks and directors. Movie characters are now ranked by WAR on movie baselines instead of total joke score. No Humor Index changed.', link: '/movies/' },
  { date: '2026-12-27', what: 'Brooklyn Nine-Nine', detail: 'All 152 episodes and 13,212 jokes are scored. It enters at 93.1, 7th of 18, and leads every show in jokes per minute at 3.96.', link: '/blog/brooklyn-nine-nine-most-jokes-per-minute/' },
  { date: '2026-12-27', what: 'Real running times', detail: 'Jokes per minute now uses each TV episode\u2019s listed running time instead of an estimate from its word count. Veep moves up to 2nd (97.0) and Fleabag down to 4th (94.0); Friends goes from 14th to 17th (85.4) and no longer leads jokes per minute. No show moved more than 1.9 points. Movies already used real running times.', link: '/blog/friends-was-never-the-fastest-show/' },
  { date: '2026-12-27', what: '29 episodes corrected', detail: 'Twenty-nine episodes across eight shows, most of them Seinfeld, had been scored from the wrong transcript. They have been rescored from the right one, and 11 more were moved to the right title.', link: '/shows/seinfeld/' },
  { date: '2026-12-26', what: 'Seasons in ranked order', detail: 'Every show\u2019s season page now lists its seasons best to worst and says which one wins. New lists: Valentine\u2019s Day episodes, and movies by jokes per minute. No score changed.', link: '/rankings/best-seasons/' },
  { date: '2026-12-20', what: 'Five more movies', detail: "Knocked Up, There's Something About Mary, Meet the Parents, Forgetting Sarah Marshall and Ace Ventura are scored, 65 films in all. Knocked Up sets the joke record (421) at No. 46; Ace Ventura is last.", link: '/blog/five-more-movies-knocked-up-ace-ventura/' },
  { date: '2026-12-14', what: 'Four more movies', detail: "DodgeBall, Best in Show, The 40-Year-Old Virgin and Home Alone are scored, 60 films in all. DodgeBall leads them at No. 32; Home Alone is 58th.", link: '/blog/four-more-movies-dodgeball-home-alone/' },
  { date: '2026-12-11', what: 'Five more movies', detail: "Animal House, National Lampoon's Vacation, Planes, Trains and Automobiles, Coming to America and Major League are scored, 56 films in all. None reaches the top 35; Animal House leads them at No. 37.", link: '/blog/five-more-movies-animal-house-major-league/' },
  { date: '2026-12-06', what: 'Six more movies', detail: 'South Park: Bigger, Longer & Uncut, Tommy Boy, Fletch, Trading Places, Old School and Stripes are scored, 51 films in all. South Park enters at No. 3; Stripes is last, below Happy Gilmore, and starts a new tier, the Minors.', link: '/blog/six-more-movies-south-park-stripes/' },
  { date: '2026-12-06', what: 'Five more movies', detail: 'Team America: World Police, A Fish Called Wanda, Ghostbusters, Walk Hard and Clue are scored, 45 films in all. Team America enters at No. 14 and Wanda at No. 20; Clue is 41st.', link: '/blog/five-more-movies-team-america-fish-called-wanda/' },
  { date: '2026-12-04', what: 'Five Mel Brooks movies', detail: 'Blazing Saddles, The Producers, History of the World, Part I, Spaceballs and Robin Hood: Men in Tights are scored, 40 films in all. Blazing Saddles enters at No. 2; Young Frankenstein moves from 9th to 11th.', link: '/blog/mel-brooks-five-films-blazing-saddles/' },
  { date: '2026-12-04', what: 'Curb Your Enthusiasm rescored', detail: 'All 120 episodes rescored on the current model. Curb enters the ranking at 88.9 (it was 81.5, unranked), 10th of 17, ahead of The Office. Jokes found: 6,538 to 9,110. The earlier-model estimate now uses four rescores, so the average gain falls from 12.1 to 10.9.', link: '/blog/curb-rescored-fewest-jokes-tenth/' },
  { date: '2026-12-03', what: 'Five more movies', detail: 'The Princess Bride, Christmas Vacation, Clueless, Game Night and Wayne\u2019s World are scored, 35 films in all. The Princess Bride enters at No. 8; Christmas Vacation beats Elf by 6.9 points.', link: '/blog/five-more-movies-princess-bride-christmas-vacation/' },
  { date: '2026-11-27', what: 'Five more movies', detail: 'The Naked Gun, Shaun of the Dead, Young Frankenstein, What We Do in the Shadows and Happy Gilmore are scored, 30 films in all. Young Frankenstein enters at No. 8; Happy Gilmore is last.', link: '/blog/five-more-movies-naked-gun-shaun-young-frankenstein/' },
  { date: '2026-11-22', what: 'Earlier-model shows on the board, adjusted', detail: 'Curb, The Simpsons, Futurama, Taxi and Fresh Prince appear on the TV leaderboard at their old score plus the average rescore gain (12.1 points), marked ≈ with the 8.3 to 14.0 range. They take no rank and no tier.', link: '/methodology#house-effect' },
  { date: '2026-11-22', what: 'Weight sensitivity', detail: 'Every show recomputed under six other weightings of the formula. 30 Rock is first in all seven; Friends moves the most (10th to 15th). No published score changed.', link: '/blog/how-much-do-the-weights-matter/' },
  { date: '2026-11-22', what: 'The Holy Grail check', detail: 'Forty Holy Grail jokes and forty controls rescored with the title and names hidden. Both fell by the same amount; the Holy Grail still leads blind.', link: '/blog/monty-python-check/' },
  { date: '2026-11-22', what: 'Movie tiers and a TV / Movies switch', detail: 'The homepage leaderboard flips between TV and movies, kept on separate boards. Movies get 95% intervals from the spread of each film\u2019s jokes, tiers by the same rule as TV, and a Best reel peak view. Monty Python and the Holy Grail sits alone at the top.', link: '/?board=movies#leaderboard' },
  { date: '2026-11-22', what: 'Fifteen more movies', detail: 'Borat, Napoleon Dynamite, Hot Fuzz, Bridesmaids, 21 Jump Street, Office Space, The Big Lebowski, Dumb and Dumber, Groundhog Day, Austin Powers, Ferris Bueller\u2019s Day Off, This Is Spinal Tap, Caddyshack, Airplane! and Monty Python and the Holy Grail are scored, 25 films in all.', link: '/movies/' },
  { date: '2026-11-21', what: 'The fame test', detail: 'We tested whether the scorer rewards famous lines: 99 famous lines and equal-scored deep cuts, rescored alone with and without names. Names make no difference; judged alone, famous lines do slightly better. Impact descriptions corrected: the scorer never rated \u201ccultural footprint.\u201d', link: '/blog/does-the-index-reward-famous-lines/' },
  { date: '2026-11-21', what: 'Show pages lead with rank and tier', detail: 'Each show page opens with its best lines, then its rank and tier. The \u201cIs it funny? Yes\u201d boilerplate is gone, and the scale is explained: every ranked show scores between 80 and 97.5.', link: '/shows/the-office/' },
  { date: '2026-11-21', what: 'Best seasons and a Play page', detail: 'A cross-show list of the best seasons, and one page for every game: the bracket, the draft, Comedy DNA, the blind test and the study.', link: '/play/' },
  { date: '2026-11-21', what: 'Fan favorites: matching fix', detail: 'A famous line now counts only when the joke it is attached to is about it. "A Festivus for the rest of us" had been ranked by the bagel joke it was attached to; it is now marked as not scored on its own. A handful of other ranks moved.', link: '/blog/index-is-wrong-about-festivus/' },
  { date: '2026-11-21', what: 'Named tiers and Best 22', detail: 'Leaderboard tiers are named, from the Pantheon down, and a Best 22 view ranks each show by its 22 best episodes. Runs under 22 episodes are marked.', link: '/methodology#peak' },
  { date: '2026-11-21', what: 'The bracket is a tournament', detail: 'An editor picked one gag per show; LAR still sets the seeds. One round a week, decided by votes, champion crowned December 20. Earlier test votes were cleared.', link: '/rankings/running-gags/bracket/' },
  { date: '2026-11-21', what: 'Draft with friends, by season', detail: 'The ensemble draft takes two to four players on one phone and can score by WAR per 22 episodes instead of career WAR.', link: '/draft/' },
  { date: '2026-11-21', what: 'Most rewatchable episodes', detail: 'A new list ranks episodes by how many lines earn the Rewatch star.', link: '/rankings/most-rewatchable/' },
  { date: '2026-11-21', what: 'Writers: intervals and a 10-episode minimum', detail: 'Writers and directors now need 10 credited episodes to be ranked, and each carries a 95% interval on points above their show.', link: '/people/' },
  { date: '2026-11-21', what: 'Study: show hidden until you rate', detail: 'The rating study hides the show and character until after each rating and serves the least-rated jokes first.', link: '/study/' },
  { date: '2026-11-21', what: 'Intervals on the leaderboard', detail: 'Each show now carries a 95% interval from the spread of its episode scores. Shows whose intervals reach the tier leader\u2019s are grouped as a statistical tie.', link: '/' },
  { date: '2026-11-21', what: 'Running gag bracket and ensemble draft', detail: 'Two ways to argue with the data: a 16-gag bracket seeded by LAR, and a snake draft against the Index using Comedy WAR. Neither changes any score.', link: '/rankings/running-gags/bracket/' },
  { date: '2026-11-21', what: 'Data fix: George Sr.', detail: 'Arrested Development\u2019s George Sr. was credited to Taran Killam, who played him only in flashbacks. Now Jeffrey Tambor.', link: '/shows/arrested-development/' },
  { date: '2026-11-21', what: 'Reliability of the 3-run average measured', detail: 'Measured from the three stored runs of 701 episodes, with no re-scoring: ICC 0.76 to 0.84 within a show. Two single runs of the same episode differ by 3.2 points on average.', link: '/methodology#model-card' },
  { date: '2026-11-21', what: 'Blind test made blind; tally restarted', detail: 'The blind test showed each joke\u2019s score before the pick, which anchored answers. Scores now stay hidden until after you choose, and the agreement tally restarted from zero.', link: '/agree/' },
  { date: '2026-11-21', what: 'Writers ranked against their own show', detail: 'Writers and directors are now ranked by points above their show\u2019s average episode, not by raw average, which mostly measured which show someone wrote for.', link: '/people/' },
  { date: '2026-11-21', what: 'Earlier-model shows get estimated ranges', detail: 'Curb, The Simpsons, Futurama, Taxi and Fresh Prince stay unranked. Each now shows an estimated current-model range from the gains of the three shows rescored so far (8.3 to 14.0 points).', link: '/shows/' },
  { date: '2026-11-21', what: 'Running gags scored', detail: 'A new stat line for running gags, including Laughs Above Replacement. It does not change any Humor Index.', link: '/rankings/running-gags/' },
  { date: '2026-11-21', what: 'Fan favorites checked', detail: 'Each show page now lists the lines fans quote and where the scorer ranked them, or that it missed them.', link: '/shows/seinfeld/' },
  { date: '2026-11-21', what: 'Diary, lists and public profiles', detail: 'Signed-in readers can log episodes and movies, rate them, make lists and share a public profile. No scores changed.', link: '/my/' },
  { date: '2026-11-21', what: 'No more ties at 100', detail: 'The display scale used to clamp at 100, which tied 49 episodes at a perfect score. Above 98 it now bends toward 100 without reaching it. Episode scores above 98 moved down slightly; no show score changed.', link: '/methodology#model-card' },
  { date: '2026-11-21', what: 'Community rescored', detail: 'All 110 episodes rescored on the current model. Community enters the ranking at 91.9 (it was 77.9 on the earlier model).', link: '/shows/community/' },
  { date: '2026-11-20', what: 'Movies added', detail: 'The first ten comedy films scored reel by reel, with their own leaderboard. Fifteen more are being scored.', link: '/movies/' },
  { date: '2026-11-20', what: "It's Always Sunny rescored", detail: 'All 177 episodes rescored. Sunny moves from 79.2 to 87.5.', link: '/shows/its-always-sunny/' },
  { date: '2026-11-12', what: 'Friends rescored', detail: 'All 231 scored episodes rescored. Friends moves from 73.2 to 87.1 and off the bottom of the board.', link: '/shows/friends/' },
  { date: '2026-09-09', what: 'The Office rescored; data fixes', detail: 'The Office rescored on the current model (88.0) after a full transcript audit. Three 30 Rock episodes that held another show’s jokes were rescored, and five hour-long episodes scored twice were collapsed.', link: '/shows/the-office/' },
  { date: '2026-08-28', what: 'Database rebuilt', detail: 'The scoring database was rebuilt from published data after a loss. Some episode-level detail at the top of the scale was capped; recovered on 2026-11-21.' },
  { date: '2026-06-15', what: 'Scoring model changed', detail: 'Moved from Claude Sonnet 4 to Claude Sonnet 4.6 with three-run consensus. Rescored shows rose 8 to 15 points; shows not yet rescored are listed separately.', link: '/blog/what-the-rescore-changed' },
  { date: '2026-04-16', what: 'Format penalty removed', detail: 'The 15 to 25% impact penalty on multi-camera and laugh-track shows was removed after an audit found no real format effect.', link: '/blog/laugh-track-penalty' },
];

export default function ChangelogPage() {
  return (
    <div>
      <PageHeader width="max-w-3xl" label="Changelog" title="What changed, and when"
        subtitle="Scores on this site move when a show is rescored, when the method changes, or when we find a data error. Every change that moved a published number is listed here." />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <ol className="divide-y divide-brand-border border border-brand-border rounded-xl overflow-hidden">
          {LOG.map(e => (
            <li key={e.date + e.what} className="grid sm:grid-cols-[120px_1fr] gap-1 sm:gap-5 p-4 bg-brand-card">
              <p className="font-mono text-xs text-brand-text-muted pt-0.5">{e.date}</p>
              <div>
                <p className="text-brand-text-primary">{e.link ? <Link href={e.link} className="hover:text-brand-gold">{e.what}</Link> : e.what}</p>
                <p className="text-sm text-brand-text-secondary leading-relaxed mt-1">{e.detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
