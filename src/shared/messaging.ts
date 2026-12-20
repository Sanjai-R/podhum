import type { Message, MessageType, ResponseMap, Result } from './schema';

/**
 * Typed request/response to the service worker. The worker validates every
 * message with MessageSchema before acting on it.
 */
export async function send<T extends MessageType>(
  message: Extract<Message, { type: T }>,
): Promise<ResponseMap[T]> {
  const response = (await chrome.runtime.sendMessage(message)) as
    Result<ResponseMap[T]> | undefined;
  if (!response) throw new Error('The background service did not respond.');
  if (!response.ok) throw new Error(response.error);
  return response.data;
}
