import { type UserProfile } from "@/types/UserProfile";
import { apiFetch } from "@/shared/utils/apiFetch";

export async function signup(
  name: string,
  email: string,
  username: string,
  password: string
): Promise<UserProfile> {
  const data = await apiFetch<{ user: UserProfile }>("/auth/signup", {
    method: "POST",
    body: JSON.stringify({ name, email, username, password }),
  });
  return data.user;
}

export async function login(
  email: string,
  password: string
): Promise<UserProfile> {
  const data = await apiFetch<{ user: UserProfile }>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  return data.user;
}

export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST" });
}

export async function getMe(): Promise<UserProfile> {
  return apiFetch<UserProfile>("/auth/me");
}
