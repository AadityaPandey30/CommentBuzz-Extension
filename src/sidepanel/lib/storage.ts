const TOKEN_KEY = "cb_token";
const EMAIL_KEY = "cb_email";

export async function getToken(): Promise<string | null> {
  const result = await chrome.storage.local.get(TOKEN_KEY);
  return result[TOKEN_KEY] ?? null;
}

export async function setSession(token: string, email: string): Promise<void> {
  await chrome.storage.local.set({ [TOKEN_KEY]: token, [EMAIL_KEY]: email });
}

export async function getEmail(): Promise<string | null> {
  const result = await chrome.storage.local.get(EMAIL_KEY);
  return result[EMAIL_KEY] ?? null;
}

export async function clearSession(): Promise<void> {
  await chrome.storage.local.remove([TOKEN_KEY, EMAIL_KEY]);
}
