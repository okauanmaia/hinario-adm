import hymnsData from "@/data/hymns.json";

export type Hymn = {
  number: number;
  title: string;
  lyrics: string;
};

export const hymns: Hymn[] = hymnsData as Hymn[];

const byNumber = new Map(hymns.map((h) => [h.number, h]));

export function getHymn(number: number): Hymn | undefined {
  return byNumber.get(number);
}

export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

export function searchHymns(query: string, limit = 50): Hymn[] {
  const q = query.trim();
  if (!q) return hymns.slice(0, limit);

  const asNumber = Number(q);
  if (Number.isInteger(asNumber) && asNumber > 0) {
    const exact = byNumber.get(asNumber);
    if (exact) return [exact];
  }

  const needle = normalize(q);
  const titleHits: Hymn[] = [];
  const lyricsHits: Hymn[] = [];
  for (const h of hymns) {
    if (normalize(h.title).includes(needle)) titleHits.push(h);
    else if (normalize(h.lyrics).includes(needle)) lyricsHits.push(h);
    if (titleHits.length + lyricsHits.length >= limit) break;
  }
  return [...titleHits, ...lyricsHits].slice(0, limit);
}
