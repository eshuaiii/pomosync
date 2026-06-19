// TODO: rename this to User to match model?

export type UserProfile = {
    id: string;
    username: string;
    name: string;
    email: string;
    profilePhoto: string;
    // TODO: Deactivating the below until model is updated beyond MVP:
    // points: number;
    // roomsJoined: number;
    // hoursStudied: number;
    // tasksCompleted: number;
};