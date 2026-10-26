import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

export async function GET() {
  try {
    //Verify user is authenticated with Clerk
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    //Fetch the Spotify OAuth token stored by Clerk
    const client = await clerkClient();
    const user = await client.users.getUser(userId);

    const spotify = user.privateMetadata.spotify as
      | {
          accessToken?: string;
          refreshToken?: string;
          expiresAt?: number;
        }
      | undefined;

    const spotifyToken = spotify?.accessToken;

    if (!spotifyToken) {
      return NextResponse.json(
        { error: "Spotify account not connected" },
        { status: 403 }
      );
    }

    //Query Spotify's /me endpoint using the user's token
    const response = await fetch("https://api.spotify.com/v1/me", {
      headers: {
        Authorization: `Bearer ${spotifyToken}`,
      },
      cache: "no-store",
    });

    if (!response.ok) {
      const errorData = await response.json();
      return NextResponse.json(
        { error: errorData.error?.message || "Failed to fetch Spotify profile" },
        { status: response.status }
      );
    }

    const profileData = await response.json();

    //Return clean user details
    return NextResponse.json({
      id: profileData.id,
      displayName: profileData.display_name,
      email: profileData.email,
      product: profileData.product, // 'premium' or 'free'
      profileUrl: profileData.external_urls?.spotify,
      avatarUrl: profileData.images?.[0]?.url || null,
      followers: profileData.followers?.total || 0,
    });
  } catch (error: any) {
    console.error("Spotify Profile Error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}