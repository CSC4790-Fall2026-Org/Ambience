
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { randomUUID } from "crypto";

import * as WebBrowser from "expo-web-browser";

const API_URL = "http://YOUR-MAC-IP:3000";

export default function ConnectSpotify() {
  const connectSpotify = async () => {
    const result = await WebBrowser.openBrowserAsync(
      `${API_URL}/api/spotify/connect`
    );
  };

  return (
    <button onPress={connectSpotify}>
      Connect Spotify
    </button>
  );
}


export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json(
      { error: "Please sign in first" },
      { status: 401 }
    );
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return NextResponse.json(
      { error: "Spotify environment variables are missing" },
      { status: 500 }
    );
  }

  const state = randomUUID();
  const cookieStore = await cookies();

  cookieStore.set("spotify_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    scope: [
      "user-read-private",
      "user-read-email",
      "playlist-modify-public",
      "playlist-modify-private",
    ].join(" "),
    state,
  });

  return NextResponse.redirect(
    `https://accounts.spotify.com/authorize?${params}`
  );
}
