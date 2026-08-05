import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/app/store/hooks";
import { fetchUserStats } from "@/features/UserProfile/services/userProfileSlice";
import Skeleton from "@/shared/components/skeleton/Skeleton";
import "./UserStatsCard.css";

export default function UserStatsCard() {
  const dispatch = useAppDispatch();
  const userId = useAppSelector((state) => state.auth.userProfile?._id);
  const profile = useAppSelector((state) => state.userProfile.profile);
  const status = useAppSelector((state) => state.userProfile.status);
  const leaderboard = useAppSelector((state) => state.leaderboard.entries);

  useEffect(() => {
    if (userId) {
      dispatch(fetchUserStats(userId));
    }
  }, [dispatch, userId]);

  const rank = userId
    ? leaderboard.find((entry) => String(entry.userId) === String(userId))
        ?.rank
    : undefined;

  return (
    <section className="user-stats-card">
      <h2 className="user-stats-card__title">Your Stats</h2>

      {status === "loading" && !profile && (
        <div className="user-stats-card__grid">
          {[0, 1, 2, 3].map((i) => (
            <div className="user-stats-card__stat" key={i}>
              <Skeleton width="60%" height="0.8rem" />
              <Skeleton width="2.5rem" height="1.5rem" className="user-stats-card__skeleton-value" />
            </div>
          ))}
        </div>
      )}

      {status === "failed" && !profile && (
        <p className="user-stats-card__hint">Couldn’t load stats.</p>
      )}

      {profile && (
        <dl className="user-stats-card__grid">
          <div className="user-stats-card__stat">
            <dt>Hours studied</dt>
            <dd>{profile.hoursStudied}</dd>
          </div>
          <div className="user-stats-card__stat">
            <dt>Tasks completed</dt>
            <dd>{profile.tasksCompleted}</dd>
          </div>
          <div className="user-stats-card__stat">
            <dt>Rooms joined</dt>
            <dd>{profile.roomsJoined}</dd>
          </div>
          <div className="user-stats-card__stat">
            <dt>Points</dt>
            <dd>{profile.points}</dd>
          </div>
          {rank != null && (
            <div className="user-stats-card__stat">
              <dt>Rank</dt>
              <dd>#{rank}</dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
