import { type Task } from "@/types/Task";
import { type UserProfile } from "@/types/UserProfile";
import testProfile from "../../assets/test.png";

export const mockUsers: UserProfile[] = [
    {
        id: "user-1",
        username: "tester1",
        name: "Tester 1",
        email: "tester1@example.com",
        profilePhoto: testProfile,
        // points: 1800,
        // roomsJoined: 7,
        // hoursStudied: 62,
        // tasksCompleted: 95
    },
    {
        id: "user-2",
        username: "alisonc",
        name: "Alison Co",
        email: "alison@example.com",
        profilePhoto: testProfile,
        // points: 2500,
        // roomsJoined: 12,
        // hoursStudied: 110,
        // tasksCompleted: 170
    },
    {
        id: "user-3",
        username: "erics",
        name: "Eric Shuai",
        email: "eric@example.com",
        profilePhoto: testProfile,
        // points: 2000,
        // roomsJoined: 9,
        // hoursStudied: 80,
        // tasksCompleted: 120
    },
    {
        id: "user-4",
        username: "helenz",
        name: "Helen Zhou",
        email: "helen@example.com",
        profilePhoto: testProfile,
        // points: 2200,
        // roomsJoined: 10,
        // hoursStudied: 85,
        // tasksCompleted: 140
    }
];

export const mockTasks: Task[] = [
    // Tester 1
    {
        taskId: "1",
        userId: "user-1",
        title: "To-do",
        status: "todo"
    },

    // Alison Co
    {
        taskId: "2",
        userId: "user-2",
        title: "API designs",
        status: "todo"
    },
    {
        taskId: "3",
        userId: "user-2",
        title: "Dataflow diagrams",
        status: "todo"
    },
    {
        taskId: "4",
        userId: "user-2",
        title: "Feedback",
        status: "todo"
    },
    {
        taskId: "5",
        userId: "user-2",
        title: "Backend design",
        status: "todo"
    },

    // Eric Shuai
    {
        taskId: "6",
        userId: "user-3",
        title: "UI Mockups",
        status: "todo"
    },
    {
        taskId: "7",
        userId: "user-3",
        title: "Test coverage design",
        status: "todo"
    },
    {
        taskId: "8",
        userId: "user-3",
        title: "Feedback",
        status: "todo"
    },

    // Helen Zhou
    {
        taskId: "9",
        userId: "user-4",
        title: "Backend design",
        status: "todo"
    },
    {
        taskId: "10",
        userId: "user-4",
        title: "Dataflow diagrams",
        status: "todo"
    },
    {
        taskId: "11",
        userId: "user-4",
        title: "Feedback",
        status: "todo"
    },
    {
        taskId: "12",
        userId: "user-4",
        title: "API designs",
        status: "todo"
    }
];