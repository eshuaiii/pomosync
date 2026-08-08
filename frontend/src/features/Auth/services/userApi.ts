import { apiFetch } from "@/shared/utils/apiFetch";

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
  profilePhoto: string | null;
};

export async function updateProfile(
  userId: string,
  updates: ProfileUpdate
): Promise<UpdatedProfile> {
  const data = await apiFetch<{ message: string; user: UpdatedProfile }>(
    `/users/${userId}`,
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    }
  );
  return data.user;
}

export async function uploadPhoto(
  userId: string,
  file: File
): Promise<UpdatedProfile> {
  const formData = new FormData();
  formData.append("photo", file);
  const data = await apiFetch<{ message: string; user: UpdatedProfile }>(
    `/users/${userId}/photo`,
    {
      method: "POST",
      body: formData,
    }
  );
  return data.user;
}

export async function deletePhoto(userId: string): Promise<UpdatedProfile> {
  const data = await apiFetch<{ message: string; user: UpdatedProfile }>(
    `/users/${userId}/photo`,
    {
      method: "DELETE",
    }
  );
  return data.user;
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await apiFetch<{ message: string }>(`/users/${userId}/password`, {
    method: "PATCH",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function deleteAccount(userId: string): Promise<void> {
  await apiFetch<{ message: string }>(`/users/${userId}`, {
    method: "DELETE",
  });
}
