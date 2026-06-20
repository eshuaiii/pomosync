import { type UserProfile } from "@/types/Userprofile";
import { handleResponse } from "@/shared/utils/apiUtils";

const API_URL = "http://127.0.0.1:3000/auth"; // TODO: change to environment variable once beyond MVP

export async function signup(
  name: string,
  email: string,
  username: string,
  password: string
): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ name, email, username, password }),
  });

  const data = await handleResponse<{ user: UserProfile }>(response);
  return data.user;
}

export async function login(
  email: string,
  password: string
): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  });

  const data = await handleResponse<{ user: UserProfile }>(response);
  return data.user;
}

export async function logout(): Promise<void> {
  const response = await fetch(`${API_URL}/logout`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  await handleResponse<void>(response);
}

export async function getMe(): Promise<UserProfile> {
  const response = await fetch(`${API_URL}/me`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });

  return handleResponse<UserProfile>(response);
}
