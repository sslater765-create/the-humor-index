/**
 * Our TikToks, one per film or show, played on the site through TikTok's own
 * player (components/ui/WatchClip.tsx). No footage is hosted here.
 *
 * A clip shows the numbers of the day it was posted, so `posted` is always
 * printed beside it. Before adding one, check that its claim still holds on
 * today's board: a clip that says "4th" is fine once the title is 3rd, a clip
 * that says "beats Friends" is not once it doesn't. `line` is page text and
 * must not repeat a rank that can move.
 */
export interface Clip { id: string; posted: string; line: string }

export const MOVIE_CLIPS: Record<string, Clip> = {
  'young-frankenstein': { id: '7715966728404061470', posted: '2026-12-05', line: 'One of the slowest joke paces on the board, and it still ranks near the top.' },
  'the-big-lebowski': { id: '7720419584515378445', posted: '2026-12-17', line: 'Lebowski, Anchorman, Talladega Nights and The Producers all score 93.8.' },
  'the-producers': { id: '7720048506467011871', posted: '2026-12-16', line: 'A 1967 film in a tie with Anchorman, Talladega Nights and Lebowski.' },
  'talladega-nights': { id: '7712255968339315998', posted: '2026-11-25', line: '“If you ain’t first, you’re last.”' },
  'zoolander': { id: '7711513725966093599', posted: '2026-11-23', line: 'The Derek Zoolander Center for Kids Who Can’t Read Good.' },
  'monty-python-and-the-holy-grail': { id: '7718193263861140766', posted: '2026-12-11', line: 'Fewer jokes than plenty of films below it. Still No. 1.' },
  'blazing-saddles': { id: '7717079911562759455', posted: '2026-12-08', line: 'The closest anything gets to Holy Grail.' },
  'south-park-bigger-longer-uncut': { id: '7717822131148508447', posted: '2026-12-10', line: 'Only Holy Grail and Blazing Saddles score higher.' },
  'this-is-spinal-tap': { id: '7721161817489280286', posted: '2026-12-19', line: '“These go to eleven.” Its best joke, by our scoring.' },
  'the-princess-bride': { id: '7716353316975889695', posted: '2026-12-07', line: '“You keep using that word.”' },
  'shaun-of-the-dead': { id: '7714497866365947150', posted: '2026-12-02', line: 'Shaun of the Dead or Hot Fuzz? We have a gap. IMDb doesn’t.' },
  'hot-fuzz': { id: '7722646070328593695', posted: '2026-12-23', line: 'Same director, same star. Shaun of the Dead beats Hot Fuzz.' },
  'the-naked-gun': { id: '7714126767362968845', posted: '2026-12-01', line: 'The Naked Gun outscores Airplane!. IMDb has it the other way.' },
  'airplane': { id: '7718935455244291358', posted: '2026-12-13', line: 'The slowest joke pace on the board. It still beats Hot Fuzz.' },
  'a-fish-called-wanda': { id: '7722275248485272862', posted: '2026-12-22', line: 'Same John Cleese. Holy Grail beats it.' },
  'team-america-world-police': { id: '7724501584398388494', posted: '2026-12-28', line: 'Parker and Stone twice over. The South Park film wins.' },
  'walk-hard': { id: '7723017383488605471', posted: '2026-12-24', line: 'Same John C. Reilly. Step Brothers beats Walk Hard.' },
  'groundhog-day': { id: '7721903967436934430', posted: '2026-12-21', line: 'Same Murray, same Ramis. Ghostbusters beats Groundhog Day.' },
  'clueless': { id: '7717095373591956767', posted: '2026-12-09', line: 'Almost as many jokes as Mean Girls. Mean Girls ranks well above it.' },
  'clue': { id: '7723759528218479903', posted: '2026-12-26', line: 'Clue vs. Clueless. Clueless wins.' },
  'spaceballs': { id: '7718564354169343263', posted: '2026-12-12', line: 'Mel Brooks made this and Blazing Saddles. One ranks a lot higher.' },
  'theres-something-about-mary': { id: '7723666727476677919', posted: '2026-12-26', line: 'Two Farrelly films. Mary edges Dumb and Dumber.' },
  'forgetting-sarah-marshall': { id: '7725151126873558303', posted: '2026-12-30', line: 'More jokes than Holy Grail, Zoolander or Spinal Tap. It ranks near the bottom.' },
  'elf': { id: '7714853301421886751', posted: '2026-12-02', line: '“World’s best cup of coffee! Great job, everybody!”' },
};

export const SHOW_CLIPS: Record<string, Clip> = {
  'arrested-development': { id: '7720659982361971998', posted: '2026-12-18', line: 'It was 8th. We rescored every joke and it passed Seinfeld.' },
  'flight-of-the-conchords': { id: '7712642010330451230', posted: '2026-11-27', line: '22 episodes. It outscores The Office.' },
  'community': { id: '7717691747249163534', posted: '2026-12-10', line: 'It was 18th. We rescored every joke and it passed The Office.' },
  '30-rock': { id: '7725113179763641630', posted: '2026-12-30', line: 'Is 30 Rock the funniest sitcom ever made? The numbers say yes.' },
  'broad-city': { id: '7724370900384107806', posted: '2026-12-28', line: 'More jokes a minute than The Office, and still just behind it.' },
  'veep': { id: '7716948980587891998', posted: '2026-12-08', line: 'Veep outscores Seinfeld. Here is Selina at her most Selina.' },
  'seinfeld': { id: '7719175823688781086', posted: '2026-12-14', line: 'It was 18th. We rescored every joke and it passed The Office and Friends.' },
  'its-always-sunny': { id: '7719917955806530846', posted: '2026-12-16', line: 'We rescored every joke and Sunny climbed past Friends.' },
  'parks-and-recreation': { id: '7718433418454895903', posted: '2026-12-12', line: 'Parks and Rec outscores The Office. Ron Swanson is a big reason.' },
  'schitts-creek': { id: '7723628575613521182', posted: '2026-12-26', line: 'Schitt’s Creek outscores Friends. Moira is doing a lot of the work.' },
  'the-office': { id: '7712867164897791262', posted: '2026-11-27', line: '“I state my regret.”' },
  'fleabag': { id: '7706930043242433822', posted: '2026-11-11', line: '“Oh God, I fancy a priest.”' },
  'friends': { id: '7712125204327075102', posted: '2026-11-25', line: 'Meet Princess Consuela Banana Hammock.' },
  'curb-your-enthusiasm': { id: '7713238071273114894', posted: '2026-11-28', line: 'Larry David has been accused of a lot. This one is new.' },
  'the-larry-sanders-show': { id: '7708414037628849438', posted: '2026-11-15', line: 'Garry Shandling builds a whole episode on one catchphrase.' },
};
