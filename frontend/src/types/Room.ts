export type Role = "host" | "participant";

export type Settings = {
  hostControlsTimer: boolean;
  musicSyncEnabled: boolean;
};


export type Participant = {
  userId: string;
  name: string;
  username: string;
  profilePhoto: string | null;
};

export type RoomDetails = {
  _id: string;
  name: string;
  code: string;
  codeExpiresAt?: string;
  hostId: string | { _id: string; name?: string; username?: string };
  isActive: boolean;
  activeParticipants?: number;
  settings: Settings;
};


export type RoomFullDetails = {
  room: RoomDetails;
  members: Participant[];
  role: Role;
  maxMembers?: number;
};
