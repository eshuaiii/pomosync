import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchLeaderboard } from "@/features/Leaderboard/services/leaderboardSlice";
import testAvatar from "@/assets/test.png";
import "./LeaderboardCard.css";

/** How many rows to show on the home card — easy to change later. */
export const LEADERBOARD_TOP_N = 5;

export default function LeaderboardCard() {
  const dispatch = useAppDispatch();
  const entries = useAppSelector((state) => state.leaderboard.entries);
  const status = useAppSelector((state) => state.leaderboard.status);

  useEffect(() => {
    dispatch(fetchLeaderboard());
  }, [dispatch]);

  const top = entries.slice(0, LEADERBOARD_TOP_N);

  return (
    <section className="leaderboard-card">
      <h2 className="leaderboard-card__title">Leaderboard</h2>

      {status === "loading" && top.length === 0 && (
        <p className="leaderboard-card__hint">Loading…</p>
      )}

      {status === "failed" && top.length === 0 && (
        <p className="leaderboard-card__hint">Couldn’t load leaderboard.</p>
      )}

      {top.length > 0 && (
        <ol className="leaderboard-card__list">
          {top.map((entry) => (
            <li key={String(entry.userId)} className="leaderboard-card__row">
              <span className="leaderboard-card__rank">{entry.rank}</span>
              <img
                className="leaderboard-card__avatar"
                src={entry.profilePhoto || testAvatar}
                alt=""
              />
              <div className="leaderboard-card__identity">
                <span className="leaderboard-card__name">{entry.name}</span>
                <span className="leaderboard-card__username">
                  @{entry.username}
                </span>
              </div>
              <span className="leaderboard-card__hours">
                {entry.hoursStudied}h
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
