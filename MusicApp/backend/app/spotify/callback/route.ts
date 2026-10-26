
import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const oauthError = params.get("error");

  const cookieStore = await cookies();
  const savedState = cookieStore.get("spotify_oauth_state")?.value;

  const clearState = () => {
    cookieStore.delete("spotify_oauth_state");
  };

  const fail = (message: string, status = 400) => {
    clearState();
    return NextResponse.json({ error: message }, { status });
  };

  if (!userId) {
    return fail("Please sign in to MusicVibe first.", 401);
  }

  if (oauthError) {
    return fail("Spotify authorization was cancelled or denied.");
  }

  if (!state || !savedState || state !== savedState) {
    return fail("Invalid OAuth state. Please try connecting again.");
  }

  if (!code) {
    return fail("Spotify did not return an authorization code.");
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return fail("Spotify configuration is incomplete.", 500);
  }

  try {
    const tokenResponse = await fetch(
      "https://accounts.spotify.com/api/token",
      {
        method: "POST",
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(`${clientId}:${clientSecret}`).toString("base64"),
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
        }),
        cache: "no-store",
      }
    );

    const tokens = await tokenResponse.json();

    if (!tokenResponse.ok) {
      console.error("Spotify token exchange failed:", tokens);
      return fail("Could not complete Spotify authorization.", 502);
    }

    const client = await clerkClient();

    await client.users.updateUserMetadata(userId, {
      privateMetadata: {
        spotify: {
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiresAt: Date.now() + tokens.expires_in * 1000,
          scope: tokens.scope,
        },
      },
    });

    clearState();

    return NextResponse.redirect(
      new URL("/?spotify=connected", request.url)
    );
  } catch (error) {
    console.error("Spotify callback failed:", error);
    return fail("Something went wrong connecting Spotify.", 500);
  }
}
