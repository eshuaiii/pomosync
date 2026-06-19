export type Task = {
    taskId: string;
    userId: string,
    title: string;
    // description: string;
    // status: "todo" | "in_progress" | "completed";
    isCurrent: boolean;
    // priority: "low" | "medium" | "high";
    // createdAt: string;
    // updatedAt: string;
}

export type UserTask = {
    userId: string,
    name: string,
    username: string,
    // profilePhoto: string, // TODO: this is returned but I don't think we need it?
    tasks: Task[]
}