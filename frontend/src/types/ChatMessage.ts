export type ChatMessageUser = {
  userId: string;
  name: string | null;
  username: string | null;
  profilePhoto: string | null;
};

export type ChatMessage = {
  messageId: string;
  roomId: string;
  user: ChatMessageUser;
  body: string;
  createdAt: string;
};
