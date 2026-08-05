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
  hostId: Participant;
  isActive: boolean;
  activeParticipants?: number;
  settings: Settings;
};


export type RoomFullDetails = {
  room: RoomDetails;
  members: Participant[];
  role: Role;
};
