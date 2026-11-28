export const AUTH_COOKIE = "mira_studio";

/** Cookie value derived from the passcode, so the passcode itself never sits in the browser. */
export async function passcodeToken(passcode: string) {
  const data = new TextEncoder().encode(`mira-studio::${passcode}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
