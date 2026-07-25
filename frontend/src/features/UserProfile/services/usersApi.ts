import {
  type UpdateUserPayload,
  type UserWithStats,
} from "@/types/UserProfile";
import { BASE_API_URL, handleResponse } from "@/shared/utils/apiUtils";

const API_URL = BASE_API_URL + "/users";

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

type UpdateUserResponse = {
  message: string;
  user: {
    id: string;
    name: string;
    username: string;
    profilePhoto: string | null;
  };
};

// here we normalize id to _id
function normalizeUserWithStats(raw: UserWithStatsResponse): UserWithStats {
  const { id, ...rest } = raw;
  return { _id: id, ...rest };
}

export async function getUser(userId: string): Promise<UserWithStats> {
  const response = await fetch(`${API_URL}/${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  const data = await handleResponse<UserWithStatsResponse>(response);
  return normalizeUserWithStats(data);
}

export async function updateUser(
  userId: string,
  payload: UpdateUserPayload
): Promise<UpdateUserResponse["user"]> {
  const response = await fetch(`${API_URL}/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });

  const data = await handleResponse<UpdateUserResponse>(response);
  return data.user;
}
