import { type UserTask, type Task } from "@/types/Task";
import { apiFetch } from "@/shared/utils/apiFetch";
import { roomBasePath } from "@/shared/utils/apiUtils";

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
  const data = await apiFetch<{ users: UserTask[] }>(
    `${roomBasePath(roomId)}/tasks`
  );
  return data.users;
}

export async function createTask(
  roomId: string,
  title: string,
  description?: string,
  priority?: string
): Promise<Task> {
  const data = await apiFetch<{ task: Record<string, unknown> }>(
    `${roomBasePath(roomId)}/tasks`,
    {
      method: "POST",
      body: JSON.stringify({ title, description, priority }),
    }
  );
  return toTask(data.task);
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
  const data = await apiFetch<{ task: Record<string, unknown> }>(
    `${roomBasePath(roomId)}/tasks/${taskId}`,
    {
      method: "PATCH",
      body: JSON.stringify(updates),
    }
  );
  return toTask(data.task);
}

export async function deleteTask(roomId: string, taskId: string): Promise<void> {
  await apiFetch<void>(`${roomBasePath(roomId)}/tasks/${taskId}`, {
    method: "DELETE",
  });
}
