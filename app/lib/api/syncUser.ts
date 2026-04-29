/**
 * Syncs user to backend API
 * Called after successful Google OAuth login
 * @param email - User's email from Google profile
 * @param name - User's name from Google profile
 * @param accessToken - Google's access token
 * @param refreshToken - Google's refresh token (only on first login)
 * @returns User ID from backend API
 */
export async function syncUserToBackend(
  email: string,
  name: string,
  accessToken: string,
  refreshToken?: string
): Promise<number> {
  const backendUrl = process.env.BACKEND_API_URL || "http://localhost:5000";
  
  const requestBody: {
    email: string;
    name: string;
    access_token: string;
    refresh_token?: string;
  } = {
    email,
    name,
    access_token: accessToken,
  };

  // Only include refresh_token if provided (first login only)
  if (refreshToken) {
    requestBody.refresh_token = refreshToken;
  }

  try {
    const response = await fetch(`${backendUrl}/api/auth/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        `Backend sync failed: ${response.status} - ${errorData.message || "Unknown error"}`
      );
    }

    const data = await response.json();

    if (!data.user_id) {
      throw new Error("Backend sync response missing user_id");
    }

    console.log(`[Auth Sync] User synced successfully: ${email} (ID: ${data.user_id})`);
    return data.user_id;
  } catch (error) {
    console.error("[Auth Sync] Error syncing user to backend:", error);
    throw error;
  }
}
