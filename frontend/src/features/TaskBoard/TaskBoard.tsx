import { mockUsers, mockTasks} from "./mockData";
import UserTaskList from "./components/UserTaskList";
import "./TaskBoard.css"

export default function TaskBoard() {
    return (
        <div className="task-board">
            {mockUsers.map((user) => (
                <UserTaskList
                    key={user.id}
                    userName={user.name}
                    isCurrentUser={true} // Add utility function to check current session userId matches
                    tasks={mockTasks.filter(
                        (task) => task.userId === user.id
                    )}
                />
            ))}
        </div>
    );
}