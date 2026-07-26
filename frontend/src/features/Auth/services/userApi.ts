import { BASE_API_URL, handleResponse } from "@/shared/utils/apiUtils";

export type ProfileUpdate = {
  name?: string;
  username?: string;
  email?: string;
  profilePhoto?: string;
};

export type UpdatedProfile = {
  id: string;
  name: string;
  username: string;
  email: string;
  profilePhoto: string;
};

export async function updateProfile(
  userId: string,
  updates: ProfileUpdate
): Promise<UpdatedProfile> {
  const response = await fetch(`${BASE_API_URL}/users/${userId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(updates),
  });

  const data = await handleResponse<{ message: string; user: UpdatedProfile }>(
    response
  );
  return data.user;
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const response = await fetch(`${BASE_API_URL}/users/${userId}/password`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

  await handleResponse<{ message: string }>(response);
}

export async function deleteAccount(userId: string): Promise<void> {
  const response = await fetch(`${BASE_API_URL}/users/${userId}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  });

  await handleResponse<{ message: string }>(response);
}
