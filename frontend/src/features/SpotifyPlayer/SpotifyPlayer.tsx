import { useEffect } from "react";

import { useSpotifyPlayer } from "./hooks/useSpotifyPlayer";
import "./SpotifyPlayer.css";

export default function SpotifyPlayer() {
  const {
    isLinked,
    isReady,
    isPaused,
    currentTrack,
    error,
    isConnecting,
    isCheckingLink,
    oauthMessage,
    connectSpotify,
    togglePlay,
    nextTrack,
    previousTrack,
    dismissOauthMessage,
  } = useSpotifyPlayer();

  useEffect(() => {
    if (!oauthMessage) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      dismissOauthMessage();
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [oauthMessage, dismissOauthMessage]);

  if (isCheckingLink) {
    return (
      <section className="spotify-player">
        <p className="spotify-player__loading">Checking Spotify status…</p>
      </section>
    );
  }

  return (
    <section className="spotify-player">
      <h2 className="spotify-player__title">Spotify</h2>

      {oauthMessage && (
        <div className="spotify-player__notice">
          <span>{oauthMessage}</span>
          <button
            type="button"
            className="spotify-player__notice-dismiss"
            onClick={dismissOauthMessage}
          >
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
      ) : (
        <div className="spotify-player__body">
          {!isReady ? (
            <p className="spotify-player__loading">Connecting player…</p>
          ) : (
            <>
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
                    {currentTrack?.artist ?? "Start playback in Spotify"}
                  </p>
                </div>
              </div>

              <div className="spotify-player__controls">
                <button
                  type="button"
                  className="spotify-player__control-button"
                  onClick={previousTrack}
                  aria-label="Previous track"
                >
                  ⏮
                </button>
                <button
                  type="button"
                  className="spotify-player__control-button spotify-player__control-button--primary"
                  onClick={togglePlay}
                  aria-label={isPaused ? "Play" : "Pause"}
                >
                  {isPaused ? "▶" : "⏸"}
                </button>
                <button
                  type="button"
                  className="spotify-player__control-button"
                  onClick={nextTrack}
                  aria-label="Next track"
                >
                  ⏭
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
