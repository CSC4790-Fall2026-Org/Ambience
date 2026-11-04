import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";
import { json, preflight } from "@/lib/cors";
import { getSpotifyUser } from "../../../lib/spotifyAuth";

export const runtime = "nodejs";
export const maxDuration = 60; // image analysis can be slow

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
const MAX_BYTES = 4 * 1024 * 1024; // Vercel rejects request bodies over ~4.5 MB

const VIBE_PROMPT = `
Analyze this image for the purpose of creating a music playlist.

First, identify the overall vibe of the image.

Then recommend exactly 10 songs that would fit that vibe. Choose real songs by real artists that are appropriate for the setting, mood, atmosphere, energy, season, time of day, and visual aesthetic.

Return ONLY valid JSON in this exact format:

{
  "vibe": "short overall description",
  "mood": "description",
  "energy": "low, medium, or high",
  "season": "season",
  "timeOfDay": "time of day",
  "aesthetic": "visual aesthetic",
  "songs": [
    { "title": "Song title", "artist": "Artist name" }
  ]
}
`;

export async function OPTIONS() {
  return preflight();
}

export async function POST(request: NextRequest) {
  // Only signed-in (Spotify-connected) users can spend Gemini quota
  const user = await getSpotifyUser(request);
  if (!user) return json({ error: "Unauthorized" }, 401);

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: "Server is missing GEMINI_API_KEY." }, 500);

  try {
    const formData = await request.formData();
    const image = formData.get("image");

    if (!image || !(image instanceof File)) {
      return json({ error: "No image was provided." }, 400);
    }
    if (image.size > MAX_BYTES) {
      return json({ error: "Image too large. Please use a smaller photo." }, 413);
    }

    const base64Image = Buffer.from(await image.arrayBuffer()).toString("base64");
    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: MODEL,
      contents: [
        { inlineData: { mimeType: image.type || "image/jpeg", data: base64Image } },
        { text: VIBE_PROMPT },
      ],
      config: { responseMimeType: "application/json" },
    });

    const text = response.text;
    if (!text) return json({ error: "Gemini returned no response." }, 502);

    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    try {
      return json(JSON.parse(cleaned));
    } catch {
      return json({ error: "Gemini returned invalid JSON." }, 502);
    }
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return json({ error: "Failed to analyze image." }, 500);
  }
}