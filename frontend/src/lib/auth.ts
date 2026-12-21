export type User = { id: number; username: string; role: "EMPLOYEE" | "MANAGER" };

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}/`, {
      ...options,
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...options.headers },
    });
  } catch {
    throw new ApiError(0, "Unable to connect. Check your connection and try again.");
  }
  if (!response.ok) {
    const messages: Record<number, string> = {
      400: "Enter a valid username and password.",
      401:
        path === "login"
          ? "Invalid username or password."
          : "Your session has ended. Please sign in again.",
      403: "The security check failed. Please try again to refresh it.",
      429: "Too many attempts. Please try again later.",
    };
    throw new ApiError(
      response.status,
      messages[response.status] || "The service is unavailable. Please try again.",
    );
  }
  const data = await response.json().catch(() => null);
  const validUser =
    data?.user &&
    Number.isSafeInteger(data.user.id) &&
    data.user.id > 0 &&
    typeof data.user.username === "string" &&
    ["EMPLOYEE", "MANAGER"].includes(data.user.role);
  if (
    !data ||
    ((path === "me" || path === "login") && !validUser) ||
    ((path === "csrf" || path === "login") &&
      (typeof data.csrfToken !== "string" || !data.csrfToken)) ||
    (path === "logout" && typeof data.detail !== "string")
  )
    throw new ApiError(502, "Unexpected service response. Please try again.");
  return data;
}

// Tokens stay in the request scope. Fetch before each mutation so login rotation
// and another tab's login cannot leave a long-lived cached token behind.
async function post<T>(path: string, body: object): Promise<T> {
  const { csrfToken } = await request<{ csrfToken: string }>("csrf");
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
    headers: { "X-CSRFToken": csrfToken },
  });
}

export const currentUser = () => request<{ user: User }>("me");
export const login = (username: string, password: string) =>
  post<{ user: User; csrfToken: string }>("login", { username, password });
export const logout = () => post<{ detail: string }>("logout", {});
export const homeFor = (user: User) => (user.role === "EMPLOYEE" ? "/employee/" : "/manager/");
