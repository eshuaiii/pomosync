import { useEffect, useRef, useState } from "react";
import CloseIcon from "@mui/icons-material/Close";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import SkipNextIcon from "@mui/icons-material/SkipNext";
import PauseIcon from "@mui/icons-material/Pause";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import VolumeUpIcon from "@mui/icons-material/VolumeUp";
import VolumeOffIcon from "@mui/icons-material/VolumeOff";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { addToQueue, setMusicPanelOpen } from "./services/musicSlice";
import { useSpotifyPlayer } from "./hooks/useSpotifyPlayer";
import { useMusicSync } from "./hooks/useMusicSync";
import { searchTracks, type SearchResult } from "./services/SpotifyPlayerApi";
import { parseSpotifyTrackId } from "./utils/parseSpotifyTrack";
import SongCard from "./components/SongCard";
import SpotifyQueue from "./components/SpotifyQueue";
import Button from "@/shared/components/buttons/Button";
import IconButton from "@/shared/components/buttons/IconButton";
import "./SpotifyPlayer.css";

type PanelMode = "compact" | "queue" | "search";
type PlayerVariant = "floating" | "docked";

interface Props {
  roomId: string;
  variant?: PlayerVariant;
  isFocusMode?: boolean;
}

export default function SpotifyPlayer({
  roomId,
  variant = "floating",
  isFocusMode = false,
}: Props) {
  const dispatch = useAppDispatch();
  const { currentTrack, isPlaying } = useAppSelector((state) => state.music);

  const {
    isLinked,
    isReady,
    isMuted,
    error,
    isConnecting,
    isCheckingLink,
    oauthMessage,
    playerRef,
    deviceIdRef,
    connectSpotify,
    play,
    pause,
    skip,
    handleToggleMute,
    dismissOauthMessage,
  } = useSpotifyPlayer(roomId);

  useMusicSync(playerRef, deviceIdRef);

  const isOpen = useAppSelector((state) => state.music.isPanelOpen);
  const [panelMode, setPanelMode] = useState<PanelMode>("compact");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const searchDebounceRef = useRef<number | null>(null);

  const isExpanded = panelMode === "queue" || panelMode === "search";

  useEffect(() => {
    if (!oauthMessage) return;
    const id = window.setTimeout(dismissOauthMessage, 5000);
    return () => window.clearTimeout(id);
  }, [oauthMessage, dismissOauthMessage]);

  // Click outside → collapse to compact
  useEffect(() => {
    if (!isOpen || !isExpanded) return;

    const onPointerDown = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setPanelMode("compact");
        setSearchResults([]);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [isOpen, isExpanded]);

  useEffect(() => {
    const q = searchQuery.trim();

    if (!q) {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
        searchDebounceRef.current = null;
      }
      return;
    }

    searchDebounceRef.current = window.setTimeout(() => {
      handleSearch();
    }, 500); // 0.5s

    return () => {
      if (searchDebounceRef.current) {
        window.clearTimeout(searchDebounceRef.current);
      }
    };
  }, [searchQuery]);

  const closePanel = () => {
    dispatch(setMusicPanelOpen(false));
    setPanelMode("compact");
    setSearchResults([]);
    setSearchQuery("");
  };

  const toggleQueue = () => {
    if (panelMode === "compact") {
      setPanelMode("queue");
    } else {
      setPanelMode("compact");
      setSearchResults([]);
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setPanelMode("queue");
  };

  const handleSearch = async () => {
    if (searchDebounceRef.current) {
      window.clearTimeout(searchDebounceRef.current);
      searchDebounceRef.current = null;
    }

    const q = searchQuery.trim();
    if (!q) return;

    // Paste Spotify link → add straight to the queue
    const trackIdFromLink = parseSpotifyTrackId(q);
    if (trackIdFromLink) {
      dispatch(
        addToQueue({
          roomId,
          trackId: trackIdFromLink,
          uri: `spotify:track:${trackIdFromLink}`,
        })
      );
      setSearchQuery("");
      setSearchResults([]);
      setPanelMode("queue");
      return;
    }

    setIsSearching(true);
    try {
      const results = await searchTracks(q);
      setSearchResults(results);
      setPanelMode("search");
    } catch {
      setSearchResults([]);
      setPanelMode("search");
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddToQueue = (track: SearchResult) => {
    dispatch(addToQueue({ roomId, trackId: track.trackId, uri: track.uri }));
    setSearchResults([]);
    setSearchQuery("");
    setPanelMode("queue");
  };

  if (!isOpen) {
    return null;
  }

if (variant === "docked") {
    if (isFocusMode && isMuted) return null;
    if (!isLinked || !isReady) return null;

    return (
      <section
        className="spotify-player spotify-player--docked"
        aria-label="Now playing"
      >
        <div className="spotify-player__now-left">
          {currentTrack?.albumImage ? (
            <img
              className="spotify-player__art"
              src={currentTrack.albumImage}
              alt=""
            />
          ) : (
            <div
              className="spotify-player__art spotify-player__art--placeholder"
              aria-hidden
            />
          )}
          <div className="spotify-player__track-info">
            <p className="spotify-player__eyebrow">Now Playing</p>
            <p className="spotify-player__track-title">
              {currentTrack?.title ?? "Nothing playing"}
            </p>
            <p className="spotify-player__track-artist">
              {currentTrack?.artist ?? ""}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={panelRef}
      className={[
        "spotify-player",
        `spotify-player--${variant}`,
        isExpanded ? "spotify-player--expanded" : "spotify-player--compact",
      ].join(" ")}
      aria-label="Music player"
    >
      <header className="spotify-player__header">
        <h2 className="spotify-player__title">Now Playing</h2>
        <IconButton
          variant="tertiary"
          onClick={closePanel}
          aria-label="Close music panel"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </header>

      {oauthMessage && (
        <div className="spotify-player__notice">
          <span>{oauthMessage}</span>
          <button type="button" onClick={dismissOauthMessage}>
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <p className="spotify-player__error" role="alert">
          {error}
        </p>
      )}

      {isCheckingLink ? (
        <div className="spotify-player__setup">
          <LibraryMusicIcon className="spotify-player__setup-icon" aria-hidden />
          <p className="spotify-player__status">Checking Spotify status…</p>
        </div>
      ) : !isLinked ? (
        <div className="spotify-player__setup spotify-player__connect">
          <LibraryMusicIcon className="spotify-player__setup-icon" aria-hidden />
          <p className="spotify-player__status">
            Link Spotify to play music with your room.
          </p>
          <Button onClick={connectSpotify} disabled={isConnecting} size="sm">
            {isConnecting ? "Connecting…" : "Connect Spotify"}
          </Button>
        </div>
      ) : !isReady ? (
        <div className="spotify-player__setup">
          <LibraryMusicIcon className="spotify-player__setup-icon" aria-hidden />
          <p className="spotify-player__status">Connecting player…</p>
        </div>
      ) : (
        <>
          <div className="spotify-player__now-playing">
            <div className="spotify-player__now-left">
              {currentTrack?.albumImage ? (
                <img
                  className="spotify-player__art"
                  src={currentTrack.albumImage}
                  alt=""
                />
              ) : (
                <div
                  className="spotify-player__art spotify-player__art--placeholder"
                  aria-hidden
                />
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

            <div className="spotify-player__controls spotify-player__controls--transport">
              <button
                type="button"
                className="spotify-player__control spotify-player__control--play"
                onClick={isPlaying ? pause : play}
                aria-label={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? (
                  <PauseIcon fontSize="inherit" />
                ) : (
                  <PlayArrowIcon fontSize="inherit" />
                )}
              </button>
              <button
                type="button"
                className="spotify-player__control"
                onClick={skip}
                aria-label="Skip"
              >
                <SkipNextIcon fontSize="inherit" />
              </button>
            </div>

            <div className="spotify-player__controls spotify-player__controls--secondary">
              <button
                type="button"
                className={[
                  "spotify-player__control",
                  isMuted ? "spotify-player__control--muted" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={handleToggleMute}
                aria-label={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted ? (
                  <VolumeOffIcon fontSize="inherit" />
                ) : (
                  <VolumeUpIcon fontSize="inherit" />
                )}
              </button>
              <button
                type="button"
                className={[
                  "spotify-player__control",
                  "spotify-player__control--queue",
                  isExpanded ? "spotify-player__control--queue-active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={toggleQueue}
                aria-label={isExpanded ? "Hide queue" : "Show queue"}
                aria-expanded={isExpanded}
              >
                <QueueMusicIcon fontSize="inherit" />
              </button>
            </div>
          </div>

          <div
            className={[
              "spotify-player__drawer",
              isExpanded ? "spotify-player__drawer--open" : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className="spotify-player__drawer-inner">
              <div className="spotify-player__search">
                <input
                  type="text"
                  className="spotify-player__search-input"
                  placeholder="Search song or paste Spotify link..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  onFocus={() => {
                    if (panelMode === "compact") setPanelMode("queue");
                  }}
                />
              </div>

              {panelMode === "search" ? (
                <>
                  <div className="spotify-player__section-header">
                    <span>SEARCH RESULTS</span>
                    <button
                      type="button"
                      className="spotify-player__clear-search"
                      onClick={clearSearch}
                    >
                      Clear Search
                    </button>
                  </div>
                  {isSearching ? (
                    <p className="spotify-player__empty">Searching…</p>
                  ) : searchResults.length === 0 ? (
                    <p className="spotify-player__empty">No results</p>
                  ) : (
                    <ul className="spotify-player__list">
                      {searchResults.map((track) => (
                        <SongCard
                          key={track.trackId}
                          variant="search"
                          track={track}
                          onAdd={() => handleAddToQueue(track)}
                        />
                      ))}
                    </ul>
                  )}
                </>
              ) : (
                <>
                  <div className="spotify-player__section-header">
                    <span>UP NEXT</span>
                  </div>
                  <SpotifyQueue roomId={roomId} />
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
