
export interface VinylRecord {
  id: string;
  artist: string;
  album: string;
  year?: number;
  genre?: string;
  location: string;
  type?: string;
  discogsId?: string;
  coverUrl?: string;
  itunesAlbumUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LocationData {
  location: string;
  count: number;
}

export interface DiscogsSearchResult {
  id: string;
  title: string;
  artist: string;
  year: number;
  coverUrl: string;
  genre: string;
}
