// TODO: rename this to User to match model?

export type UserProfile = {
    _id: string; // TODO: clarify with backend whether we can change this from _id to id or userId for consistency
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