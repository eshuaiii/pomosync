import type { ChatMessage } from "@/types/ChatMessage";
import { parseError, roomBaseUrl } from "@/shared/utils/apiUtils";

export async function getMessages(roomId: string): Promise<ChatMessage[]> {
  const response = await fetch(`${roomBaseUrl(roomId)}/messages`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = await response.json();
  return data.messages as ChatMessage[];
}

export async function sendMessage(
  roomId: string,
  body: string
): Promise<ChatMessage> {
  const response = await fetch(`${roomBaseUrl(roomId)}/messages`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({ body }),
  });
  if (!response.ok) {
    throw new Error(await parseError(response));
  }
  const data = await response.json();
  return data.message as ChatMessage;
}
