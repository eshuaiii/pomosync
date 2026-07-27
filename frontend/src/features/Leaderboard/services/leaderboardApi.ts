import { type LeaderboardEntry } from "@/types/Leaderboard";
import { BASE_API_URL, handleResponse } from "@/shared/utils/apiUtils";

const API_URL = BASE_API_URL + "/leaderboard";

type LeaderboardResponse = {
  leaderboard: LeaderboardEntry[];
};

export async function getLeaderboard(): Promise<LeaderboardEntry[]> {
  const response = await fetch(API_URL, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await handleResponse<LeaderboardResponse>(response);
  return data.leaderboard;
}
