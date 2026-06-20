import { type UserTask, type Task } from "@/types/Task";
const API_URL = "http://127.0.0.1:3000/tasks"; // TODO: change to environment variable once beyond MVP

export async function getTasks(): Promise<UserTask[]> {
    const response = await fetch(API_URL, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to fetch tasks: ${errorText}`);
    }
    const data = await response.json();
    return data.users as UserTask[];
}

export async function createTask(title: string, description?: string, priority?: string): Promise<Task> {
    const response = await fetch(API_URL, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ title, description, priority }),
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to create task: ${errorText}`);
    }
    const data = await response.json();
    return data.task as Task;
}

export async function updateTask(taskId: string, updates: Partial<{ title: string; description: string; status: string; priority: string; isCurrent: boolean }>): Promise<Task> {
    const response = await fetch(`${API_URL}/${taskId}`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(updates),
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to update task: ${errorText}`);
    }
    const data = await response.json();
    return data.task as Task;
}

export async function deleteTask(taskId: string): Promise<String> {
    const response = await fetch(`${API_URL}/${taskId}`, {
        method: "DELETE",
        headers: {
            "Content-Type": "application/json",
        },
        credentials: "include",
    });
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to delete task: ${errorText}`);
    }
    const data = await response.text(); // return success message from server
    return data;
}