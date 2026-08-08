import { type LeaderboardEntry } from "@/types/Leaderboard";
import { apiFetch } from "@/shared/utils/apiFetch";

type LeaderboardResponse = {
  leaderboard: LeaderboardEntry[];
};

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const data = await apiFetch<LeaderboardResponse>("/leaderboard");
  return data.leaderboard;
}
