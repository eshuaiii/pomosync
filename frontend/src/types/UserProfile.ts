// TODO: rename this to User to match model?

/**
 * UserProfile - basic user profile information
 * Will be used in main user profile page, and can be used in other pages with user information (like for user picker)
 * Match Mongoose _id
 * For leaderboard stats, use UserWithStats
 */
export type UserProfile = {
  _id: string;
  username: string;
  name: string;
  email: string;
  profilePhoto: string | null;
};

/**
 * UserWithStats = UserProfile + stats from `GET /users/:userId`.
 * Note that backend sends id instead of _id like UserProfile. usersApi will cover this.
 */
export type UserWithStats = UserProfile & {
  roomsJoined: number;
  tasksCompleted: number;
  hoursStudied: number;
  points: number;
};

/** UpdateUserPayload - all fields that are editable for a profile */
export type UpdateUserPayload = {
  name?: string;
  username?: string;
  profilePhoto?: string | null;
};
