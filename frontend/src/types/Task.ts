export type Task = {
  taskId: string;
  userId: string;
  title: string;
  status: "todo" | "in_progress" | "completed";
  isCurrent: boolean;
};

export type UserTask = {
  userId: string;
  name: string;
  username: string;
  profilePhoto: string | null;
  tasks: Task[];
};
