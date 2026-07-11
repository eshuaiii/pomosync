import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { addToQueue } from "./services/musicSlice";
import { useSpotifyPlayer } from "./hooks/useSpotifyPlayer";
import { useMusicSync } from "./hooks/useMusicSync";
import { searchTracks, type SearchResult } from "./services/SpotifyPlayerApi";
import "./SpotifyPlayer.css";

interface Props {
  roomId: string;
}

export default function SpotifyPlayer({ roomId }: Props) {
  const dispatch = useAppDispatch();
  const { currentTrack, queue, isPlaying, isMuted } = useAppSelector(
    (state) => state.music
  );

  console.log(queue);

  const {
    isLinked,
    isReady,
    error,
    isConnecting,
    isCheckingLink,
    oauthMessage,
    playerRef,
    connectSpotify,
    play,
    pause,
    skip,
    handleToggleMute,
    dismissOauthMessage,
  } = useSpotifyPlayer(roomId);

  useMusicSync(roomId, playerRef);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showQueue, setShowQueue] = useState(false);

  useEffect(() => {
    if (!oauthMessage) return;
    const id = window.setTimeout(dismissOauthMessage, 5000);
    return () => window.clearTimeout(id);
  }, [oauthMessage, dismissOauthMessage]);

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    try {
      const results = await searchTracks(searchQuery);
      setSearchResults(results);
    } catch (err) {
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddToQueue = (track: SearchResult) => {
    dispatch(addToQueue({ roomId, trackId: track.trackId, uri: track.uri }));
    setSearchResults([]);
    setSearchQuery("");
  };

  if (isCheckingLink) {
    return (
      <section className="spotify-player">
        <p className="spotify-player__loading">Checking Spotify status…</p>
      </section>
    );
  }

  return (
    <section className="spotify-player">
      <h2 className="spotify-player__title">Music</h2>

      {oauthMessage && (
        <div className="spotify-player__notice">
          <span>{oauthMessage}</span>
          <button type="button" onClick={dismissOauthMessage}>
            Dismiss
          </button>
        </div>
      )}

      {error && <p className="spotify-player__error">{error}</p>}

      {!isLinked ? (
        <button
          type="button"
          className="spotify-player__connect-button"
          onClick={connectSpotify}
          disabled={isConnecting}
        >
          {isConnecting ? "Connecting…" : "Connect Spotify"}
        </button>
      ) : !isReady ? (
        <p className="spotify-player__loading">Connecting player…</p>
      ) : (
        <div className="spotify-player__body">
          <div className="spotify-player__now-playing">
            {currentTrack?.albumImage ? (
              <img
                className="spotify-player__art"
                src={currentTrack.albumImage}
                alt=""
              />
            ) : (
              <div className="spotify-player__art spotify-player__art--placeholder" />
            )}
            <div className="spotify-player__track-info">
              <p className="spotify-player__track-title">
                {currentTrack?.title ?? "Nothing playing"}
              </p>
              <p className="spotify-player__track-artist">
                {currentTrack?.artist ?? "Add songs to the queue"}
              </p>
            </div>
          </div>

          <div className="spotify-player__controls">
            <button
              type="button"
              className="spotify-player__control-button"
              onClick={isPlaying ? pause : play}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              {isPlaying ? "⏸" : "▶"}
            </button>
            <button
              type="button"
              className="spotify-player__control-button"
              onClick={skip}
              aria-label="Skip"
            >
              ⏭
            </button>
            <button
              type="button"
              className={`spotify-player__control-button ${
                isMuted ? "spotify-player__control-button--muted" : ""
              }`}
              onClick={handleToggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? "🔇" : "🔊"}
            </button>
          </div>

          <div className="spotify-player__search">
            <input
              type="text"
              placeholder="Search for a song…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="spotify-player__search-input"
            />
            <button
              type="button"
              onClick={handleSearch}
              disabled={isSearching}
              className="spotify-player__search-button"
            >
              {isSearching ? "…" : "Search"}
            </button>
          </div>

          {searchResults.length > 0 && (
            <ul className="spotify-player__results">
              {searchResults.map((track) => (
                <li key={track.trackId} className="spotify-player__result">
                  {track.albumImage && (
                    <img
                      src={track.albumImage}
                      alt=""
                      className="spotify-player__result-art"
                    />
                  )}
                  <div className="spotify-player__result-info">
                    <span className="spotify-player__result-title">
                      {track.title}
                    </span>
                    <span className="spotify-player__result-artist">
                      {track.artist}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddToQueue(track)}
                    className="spotify-player__result-add"
                  >
                    +
                  </button>
                </li>
              ))}
            </ul>
          )}

          <button
            type="button"
            className="spotify-player__queue-toggle"
            onClick={() => setShowQueue((v) => !v)}
          >
            {showQueue ? "Hide Queue" : `Queue (${queue.length})`}
          </button>

          {showQueue && queue.length > 0 && (
            <ul className="spotify-player__queue">
              {queue.map((track, i) => (
                <li
                  key={`${track.trackId}-${i}`}
                  className="spotify-player__queue-item"
                >
                  <span className="spotify-player__queue-title">
                    {track.title}
                  </span>
                  <span className="spotify-player__queue-artist">
                    {track.artist}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {showQueue && queue.length === 0 && (
            <p className="spotify-player__queue-empty">Queue is empty</p>
          )}
        </div>
      )}
    </section>
  );
}
