export const BASE_API_URL = import.meta.env.VITE_API_URL || "127.0.0.1:3000";

export async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = "Something went wrong";
    try {
      const data = await response.json();
      if (data.error?.message) {
        message = data.error.message;
      }
    } catch {
      // keep default message
    }
    throw new Error(message);
  }
  return response.json();
}
