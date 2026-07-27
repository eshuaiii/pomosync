/**
 * One row from `GET /leaderboard` - one entry in the leaderboard.
 * TODO: `pomodoroSessions` is currently always 0 on the backend (sessions not tracked yet). Add to backend
 */
export type LeaderboardEntry = {
  rank: number;
  userId: string;
  username: string;
  name: string;
  profilePhoto: string | null;
  hoursStudied: number;
  totalSeconds: number;
  tasksCompleted: number;
  pomodoroSessions: number;
  points: number;
};
