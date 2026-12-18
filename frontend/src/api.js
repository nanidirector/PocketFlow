export async function api(
  path,
  {
    method = "GET",
    body,
    userId,
    signal,
  } = {}
) {
  // Default request headers
  const headers = {
    Accept: "application/json",
  };

  // Set content type when sending data
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  // Detect account changes between browser tabs
  if (userId) {
    headers["X-PocketFlow-User"] = String(userId);
  }

  // Set request timeout to 15 seconds
  const timeout = AbortSignal.timeout(15000);

  let response;

  try {
    response = await fetch("/api" + path, {
      method,
      headers,
      credentials: "same-origin",
      body: JSON.stringify(body),

      signal: signal
        ? AbortSignal.any([signal, timeout])
        : timeout,
    });
  } catch (error) {
    if (signal?.aborted) {
      throw error;
    }

    throw new Error(
      "Cannot reach the server. Please refresh and try again."
    );
  }

  // Handle successful requests with no response body
  if (response.status === 204) {
    return null;
  }

  // Convert JSON response into a JavaScript object
  const data = await response.json().catch(() => null);

  // Handle unsuccessful API responses
  if (!response.ok || !data) {
    const error = new Error(
      data?.message || "Something went wrong. Please try again."
    );

    error.status = response.status;

    throw error;
  }

  // Return successful response
  return data;
}