import { getSpotifyLoginUrl } from "./services/SpotifyPlayerApi";

export default function SpotifyPlayer() {
  async function handleConnect() {
    const url = await getSpotifyLoginUrl();
    window.location.href = url;
  }

  return <button onClick={handleConnect}>Connect Spotify</button>;
}
