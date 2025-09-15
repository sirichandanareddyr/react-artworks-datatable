import type { ApiPage, Artwork } from '../types';

const BASE = 'https://api.artic.edu/api/v1';

export async function fetchArtworks(page: number, limit = 12): Promise<ApiPage<Artwork>> {
  const url = `${BASE}/artworks?page=${page}&limit=${limit}&fields=id,title,place_of_origin,artist_display,inscriptions,date_start,date_end`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Fetch failed with status ${res.status}`);
  }
  return res.json() as Promise<ApiPage<Artwork>>;
}
