import { type UserProfile } from "@/types/UserProfile";

const API_URL = "http://localhost:3000/auth"; // TODO: change to environment variable once beyond MVP

export async function signup(name: string, email: string, username: string, password: string): Promise<UserProfile> {
    const response = await fetch(`${API_URL}/signup`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ name, email, username, password }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to sign up: ${errorText}`);
    }
    
    const data = await response.json();
    return data.user as UserProfile;
}

export async function login(email: string, password: string): Promise<UserProfile> {
    const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to log in: ${errorText}`);
    }

    const data = await response.json();
    return data.user as UserProfile;
}

export async function logout(): Promise<void> {
    const response = await fetch(`${API_URL}/logout`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to log out: ${errorText}`);
    }
}

export async function getMe(): Promise<UserProfile> {
    const response = await fetch(`${API_URL}/me`, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Not logged in: ${errorText}`);
    }
    
    const data = await response.json();
    console.log("Fetched user profile:", data); // TODO: remove
    return data as UserProfile;
}