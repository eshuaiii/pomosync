// Spotify's own editorial playlists (Deep Focus, lofi beats, …) return 404 for
// third-party apps since the Nov 2024 API changes, so these are popular
// user-created study playlists instead — all verified accessible via the API.
export const SUGGESTED_PLAYLISTS = [
  {
    playlistId: "6zCID88oNjNv9zx6puDHKj",
    name: "Lofi Study 2026",
    owner: "Lofi Girl",
  },
  {
    playlistId: "0QknRAZUpwPtM2dQIzAnAa",
    name: "Classical Study Music for Focus",
    owner: "Prime Feelings",
  },
  {
    playlistId: "4lFMHfo4EC2yAk30Rwz5U7",
    name: "jazz for studying",
    owner: "olive",
  },
  {
    playlistId: "0XmZPUrmpzDrsEfpW7cQc3",
    name: "Ambient Focus & Concentration",
    owner: "fiction",
  },
  {
    playlistId: "4uAjKH707f6tvAp9NqPe5w",
    name: "Piano for studying/reading",
    owner: "Alda",
  },
];
