// TODO: rename this to User to match model?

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

export type UpdateUserPayload = {
  name?: string;
  username?: string;
  profilePhoto?: string | null;
};
