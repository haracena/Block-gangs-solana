/** Decode a JWT stored in localStorage and pull out the subject (user id). */
export function getUserIdFromToken(token: string): string | undefined {
  if (!token) return undefined;
  try {
    const payload = token.split(".")[1] ?? "";
    const decoded = JSON.parse(atob(payload)) as { sub?: string; id?: string };
    return decoded.sub || decoded.id;
  } catch {
    return undefined;
  }
}

export const getUserId = () => {
  if (typeof window === "undefined") return undefined;
  const token = localStorage.getItem("blockGangsToken") ?? "";
  return getUserIdFromToken(token);
};
