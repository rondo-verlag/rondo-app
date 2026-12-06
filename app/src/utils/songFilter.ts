import ISong from "@/interfaces/ISong";

/**
 * Checks whether a song matches the search query of the song list.
 * Matches the title (case-insensitive) and, for main songs only,
 * the interpret and the page numbers of the printed Rondo editions.
 */
export const songFilter = (song: ISong, query: string): boolean => {
  if (query === '') {
    return true;
  }

  const lowerQuery = query.toLowerCase();
  const page = parseInt(query);

  return (song.title.toLowerCase().includes(lowerQuery) ||
    !song.alternative && (song.interpret.toLowerCase().includes(lowerQuery)) ||
    !song.alternative && song.pageRondo2017 == page ||
    !song.alternative && song.pageRondo2021 == page ||
    !song.alternative && song.pageRondoRed == page ||
    !song.alternative && song.pageRondoBlue == page ||
    !song.alternative && song.pageRondoGreen == page);
};

export default songFilter;
