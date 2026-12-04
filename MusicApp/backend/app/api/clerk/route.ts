import { NextRequest, NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { supabase } from "@/lib/supabase";
import { requireUser } from "@/lib/social-auth";

export const dynamic = "force-dynamic";

//links the signed-in Clerk user to their Spotify id (supabase users table)
export async function POST(request: NextRequest) {
  try {
    //step 1: authenticate the Clerk user (Clerk session token is in the Authorization header)
    const client = await clerkClient();
    const state = await client.authenticateRequest(request);
    if (!state.isAuthenticated) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { userId } = state.toAuth();

    //step 2: identify the Spotify user from the token (in the request body)
    const { spotifyToken } = await request.json();
    if (typeof spotifyToken !== "string" || !spotifyToken) {
      return NextResponse.json({ error: "Missing spotifyToken" }, { status: 400 });
    }
    //reuses the existing check for a valid Spotify token from social-auth.ts
    const spotifyUser = await requireUser(
      new Request(request.url, { headers: { authorization: `Bearer ${spotifyToken}` } })
    );
    if (!spotifyUser) {
      return NextResponse.json({ error: "Invalid Spotify token" }, { status: 401 });
    }

    //step 3: get the email from Clerk (users.email is required)
    const clerkUser = await client.users.getUser(userId);
    const email =
      clerkUser.primaryEmailAddress?.emailAddress ??
      clerkUser.emailAddresses[0]?.emailAddress;
    if (!email) {
      return NextResponse.json({ error: "Clerk user has no email" }, { status: 400 });
    }

    //step 4: save the link btwn clerk_id and spotify_id in the supabase users table
    const { error } = await supabase
      .from("users")
      .upsert(
        { clerk_id: userId, email, spotify_id: spotifyUser.id },
        { onConflict: "clerk_id" }
      );
    if (error) throw error;

    return NextResponse.json({ linked: true });
  } catch (e: any) {
    console.error("link-clerk:", e);
    return NextResponse.json({ error: e?.message ?? "Server error" }, { status: 500 });
  }
}