import { type UserTask, type Task } from "@/types/Task";
import { parseError, roomBaseUrl } from "@/shared/utils/apiUtils";

function toTask(raw: Record<string, unknown>): Task {
  return {
    taskId: String(raw.taskId ?? raw._id),
    userId: String(raw.userId),
    title: String(raw.title),
    status: raw.status as Task["status"],
    isCurrent: Boolean(raw.isCurrent),
  };
}

export async function getTasks(roomId: string): Promise<UserTask[]> {
  const response = await fetch(`${roomBaseUrl(roomId)}/tasks`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = await response.json();
  return data.users as UserTask[];
}

export async function createTask(
  roomId: string,
  title: string,
  description?: string,
  priority?: string
): Promise<Task> {
  const response = await fetch(`${roomBaseUrl(roomId)}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ title, description, priority }),
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = await response.json();
  return toTask(data.task as Record<string, unknown>);
}

export async function updateTask(
  roomId: string,
  taskId: string,
  updates: Partial<{
    title: string;
    description: string;
    status: string;
    priority: string;
    isCurrent: boolean;
  }>
): Promise<Task> {
  const response = await fetch(`${roomBaseUrl(roomId)}/tasks/${taskId}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify(updates),
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = await response.json();
  return toTask(data.task as Record<string, unknown>);
}

export async function deleteTask(roomId: string, taskId: string): Promise<String> {
  const response = await fetch(`${roomBaseUrl(roomId)}/tasks/${taskId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = await response.text();
  return data;
}
