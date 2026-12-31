/**
 * Episode titles came from subtitle file names, which drop apostrophes and cut
 * long titles at 40 characters. Corrections are applied where episodes are read,
 * so a re-export of the data can't bring the bad ones back.
 */
const FULL: Record<string, string> = {
  '30-rock/3/11': 'St. Valentine’s Day',
  '30-rock/5/3': 'Let’s Stay Together',
  '30-rock/6/1': 'Dance Like Nobody’s Watching',
  '30-rock/6/10': 'Alexis Goodlooking and the Case of the Missing Whisky',
  '30-rock/6/12': 'St. Patrick’s Day',
  '30-rock/6/20': 'Queen of Jordan 2: The Mystery of the Phantom Pooper',
  '30-rock/7/5': 'There’s No I in America',
  'parks-and-recreation/2/14': 'Leslie’s House',
  'parks-and-recreation/3/11': 'Jerry’s Painting',
  'parks-and-recreation/4/1': 'I’m Leslie Knope',
  'parks-and-recreation/5/6': 'Ben’s Parents',
  'parks-and-recreation/5/20': 'Jerry’s Retirement',
  'schitts-creek/1/3': 'Don’t Worry, It’s His Sister',
  'the-office/2/16': 'Valentine’s Day',
  'the-office/2/17': 'Dwight’s Speech',
  'the-office/2/19': 'Michael’s Birthday',
  'the-office/7/3': 'Andy’s Play',
  'the-office/7/20': 'Michael’s Last Dundies',
  'the-office/8/7': 'Pam’s Replacement',
  'the-office/9/3': 'Andy’s Ancestry',
  'the-office/9/21': 'Livin’ the Dream',
  'curb-your-enthusiasm/4/2': 'Ben’s Birthday Party',
  'curb-your-enthusiasm/10/4': 'You’re Not Going to Get Me to Say Anything Bad About Mickey',
  'the-simpsons/1/4': 'There’s No Disgrace Like Home',
  'the-simpsons/2/4': 'Two Cars in Every Garage and Three Eyes on Every Fish',
  'the-simpsons/4/18': 'So It’s Come to This: A Simpsons Clip Show',
  'the-simpsons/5/10': '$pringfield (or, How I Learned to Stop Worrying and Love Legalized Gambling)',
  'the-simpsons/7/14': 'Scenes from the Class Struggle in Springfield',
  'the-simpsons/7/22': 'Raging Abe Simpson and His Grumbling Grandson in “The Curse of the Flying Hellfish”',
  'the-simpsons/8/9': 'El Viaje Misterioso de Nuestro Jomer (The Mysterious Voyage of Homer)',
  'the-simpsons/8/13': 'Simpsoncalifragilisticexpiala(Annoyed Grunt)cious',
  'the-simpsons/10/11': 'Wild Barts Can’t Be Broken',
  'the-simpsons/10/14': 'I’m with Cupid',
  'the-simpsons/10/15': 'Marge Simpson in: “Screaming Yellow Honkers”',
  'the-simpsons/10/21': 'Monty Can’t Buy Me Love',
  'the-simpsons/11/2': 'Brother’s Little Helper',
  'the-simpsons/12/19': 'I’m Goin’ to Praiseland',
  'the-simpsons/14/12': 'I’m Spelling as Fast as I Can',
  'the-simpsons/15/8': 'Marge vs. Singles, Seniors, Childless Couples and Teens, and Gays',
  'the-simpsons/15/12': 'Milhouse Doesn’t Live Here Anymore',
  'the-simpsons/16/10': 'There’s Something About Marrying',
  'the-simpsons/16/11': 'On a Clear Day I Can’t See My Sister',
  'the-simpsons/16/16': 'Don’t Fear the Roofer',
  'the-simpsons/16/21': 'The Father, the Son, and the Holy Guest Star',
  'the-simpsons/18/1': 'The Mook, the Chef, the Wife and Her Homer',
  'the-simpsons/18/3': 'Please Homer, Don’t Hammer ’Em',
  'the-simpsons/18/7': 'Ice Cream of Margie (with the Light Blue Hair)',
  'the-simpsons/18/11': 'Revenge Is a Dish Best Served Three Times',
  'the-simpsons/19/4': 'I Don’t Wanna Know Why the Caged Bird Sings',
  'the-simpsons/19/16': 'Papa Don’t Leech',
  'the-simpsons/22/5': 'Lisa Simpson, This Isn’t Your Life',
  'the-simpsons/22/7': 'How Munched Is That Birdie in the Window?',
  'the-simpsons/22/10': 'Moms I’d Like to Forget',
  'the-simpsons/23/19': 'A Totally Fun Thing That Bart Will Never Do Again',
  'the-simpsons/25/16': 'You Don’t Have to Live Like a Referee',
  'futurama/2/19': 'Mother’s Day',
  'futurama/3/8': 'That’s Lobstertainment!',
  'taxi/1/5': 'Come as You Aren’t',
  'taxi/4/12': 'Bobby Doesn’t Live Here Anymore',
  'the-fresh-prince-of-bel-air/1/4': 'Not with My Pig, You Don’t',
  'the-fresh-prince-of-bel-air/2/15': 'My Brother’s Keeper',
  'the-fresh-prince-of-bel-air/3/3': 'That’s No Lady, That’s My Cousin',
  'the-fresh-prince-of-bel-air/3/11': 'A Funny Thing Happened on the Way to the Forum',
  'the-fresh-prince-of-bel-air/4/1': 'Where There’s a Will, There’s a Way (1)',
  'the-fresh-prince-of-bel-air/4/2': 'Where There’s a Will, There’s a Way (2)',
  'the-fresh-prince-of-bel-air/4/23': 'Mother’s Day',
  'the-fresh-prince-of-bel-air/5/2': 'What’s Will Got to Do with It?',
  'the-fresh-prince-of-bel-air/6/7': 'Not with My Cousin, You Don’t',
  'the-fresh-prince-of-bel-air/6/9': 'There’s the Rub (1)',
  'the-fresh-prince-of-bel-air/6/10': 'There’s the Rub (2)',
  'friends/1/5': 'The One With The East German Laundry Detergent',
  'friends/2/15': 'The One Where Ross And Rachel... You Know',
  'friends/3/11': 'The One Where Chandler Can’t Remember Which Sister',
  'friends/3/13': 'The One Where Monica And Richard Are Just Friends',
  'friends/3/15': 'The One Where Ross And Rachel Take A Break',
  'friends/3/24': 'The One With The Ultimate Fighting Champion',
  'friends/6/22': 'The One Where Paul’s The Man',
};

const NAMES = /\b(Joey|Phoebe|Ross|Rachel|Monica|Chandler|Elizabeth)s(?= )/g;
const WORDS: [RegExp, string][] = [
  [/\bCant\b/g, 'Can’t'], [/\bWont\b/g, 'Won’t'], [/\bDoesnt\b/g, 'Doesn’t'], [/\bDont\b/g, 'Don’t'],
];

export function episodeTitle(slug: string, season: number, episode: number, title: string): string {
  const full = FULL[`${slug}/${season}/${episode}`];
  // Only replace the title the correction was written for: numbering moves when
  // a show is rescored, and a fix must never land on a different episode.
  if (full && same(full, title)) return full;
  if (slug !== 'friends') return title;
  let t = title.replace(NAMES, '$1’s');
  for (const [re, to] of WORDS) t = t.replace(re, to);
  return t;
}

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const same = (full: string, raw: string) => letters(full).slice(0, 13) === letters(raw).slice(0, 13)
  || letters(full).includes(letters(raw).slice(0, 13));
