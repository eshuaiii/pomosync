import { type UserWithStats } from "@/types/UserProfile";
import { apiFetch } from "@/shared/utils/apiFetch";

/** UserWithStatsResponse is made to normalize the id to _id so we can use the same type for UserWithStats and UserProfile */
type UserWithStatsResponse = {
  id: string;
  username: string;
  name: string;
  email: string;
  profilePhoto: string | null;
  roomsJoined: number;
  tasksCompleted: number;
  hoursStudied: number;
  points: number;
};

// here we normalize id to _id
function normalizeUserWithStats(raw: UserWithStatsResponse): UserWithStats {
  const { id, ...rest } = raw;
  return { _id: id, ...rest };
}

export async function getUser(userId: string): Promise<UserWithStats> {
  const data = await apiFetch<UserWithStatsResponse>(`/users/${userId}`);
  return normalizeUserWithStats(data);
}
