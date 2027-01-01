// Small text helpers shared by pages.

/**
 * A show or film name in the possessive. Names that are plural in form take a
 * bare apostrophe ("Friends’ jokes", "The Simpsons’ season 4"); everything else
 * takes ’s, including titles that end in a double s ("Clueless’s"). A trailing year in brackets is dropped first ("Clue (1985)" gives
 * "Clue’s"). For titles only: a person's name keeps ’s ("Chris’s").
 */
export function possessive(title: string): string {
  const t = title.replace(/ \(\d{4}\)$/, '');
  return /[^s]s$/i.test(t) ? `${t}’` : `${t}’s`;
}

/** Cut text at a word boundary so it fits a meta description. */
export function clip(text: string, max = 158): string {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('? '));
  return stop > max * 0.6 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '')}…`;
}
