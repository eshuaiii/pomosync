import type { ChatMessage } from "@/types/ChatMessage";
import { apiFetch } from "@/shared/utils/apiFetch";
import { roomBasePath } from "@/shared/utils/apiUtils";

export async function getMessages(roomId: string): Promise<ChatMessage[]> {
  const data = await apiFetch<{ messages: ChatMessage[] }>(
    `${roomBasePath(roomId)}/messages`
  );
  return data.messages;
}

export async function sendMessage(
  roomId: string,
  body: string
): Promise<ChatMessage> {
  const data = await apiFetch<{ message: ChatMessage }>(
    `${roomBasePath(roomId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    }
  );
  return data.message;
}
