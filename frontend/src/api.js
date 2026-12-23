export const TOKEN_KEY = "pocketflow_access_token";

// Retrieve JWT
export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

// Store JWT after successful login
export function saveToken(token) {
  console.log("JWT received:", Boolean(token));

  if (typeof token !== "string" || !token.trim()) {
    throw new Error("Invalid authentication token.");
  }

  localStorage.setItem(TOKEN_KEY, token);

  console.log(
    "JWT saved successfully:",
    Boolean(localStorage.getItem(TOKEN_KEY))
  );
}
// Remove JWT during logout
export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// Public API endpoints
const publicRoutes = new Set([
  "/auth/login",
  "/auth/signup",
  "/health",
]);

// Centralized API request handler
export async function api(
  path,
  {
    method = "GET",
    body,
    signal,
  } = {}
) {
 const headers = {
  Accept:
    path === "/reports/download"
      ? "text/csv, application/json"
      : "application/json",
};

  // Set content type when sending data
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  // Attach JWT to protected requests
  const token = publicRoutes.has(path)
    ? null
    : getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  console.log("API Request:", path);
console.log("JWT available:", Boolean(token));
console.log(
  "Authorization attached:",
  Boolean(headers.Authorization)
);

  // Request timeout
  const timeout = AbortSignal.timeout(
  path === "/reports/download"
    ? 60000
    : 15000
);

  let response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      credentials: "same-origin",

      body:
        body !== undefined
          ? JSON.stringify(body)
          : undefined,

      signal: signal
        ? AbortSignal.any([signal, timeout])
        : timeout,
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    if (error.name === "TimeoutError") {
      throw new Error(
        "Request timed out. Please try again."
      );
    }

    throw new Error(
      "Cannot reach the server. Please try again."
    );
  }

  // Handle successful responses without content
  if (response.status === 204) {
    return null;
  }
  if (
  response.ok &&
  path === "/reports/download"
) {
  const contentType =
    response.headers.get("content-type");

  if (
    !contentType
      ?.toLowerCase()
      .startsWith("text/csv")
  ) {
    throw new Error(
      "Invalid report response."
    );
  }

  return response.blob();
}

  // Read backend response
  const data = await response
    .json()
    .catch(() => null);

  if (
  response.status === 401 &&
  data?.code === "PREMIUM_REQUIRED"
) {
  throw new Error(
    data.message ||
    "Premium membership required."
  );
}

  // Remove expired or invalid JWT
  if (
    response.status === 401 &&
    token &&
    getToken() === token
  ) {
    clearToken();
  }

  // Handle unsuccessful responses
  if (!response.ok) {
    const error = new Error(
      data?.message ||
        "Something went wrong. Please try again."
    );

    error.status = response.status;

    throw error;
  }

  if (!data) {
    throw new Error("Invalid server response.");
  }

  return data;
}