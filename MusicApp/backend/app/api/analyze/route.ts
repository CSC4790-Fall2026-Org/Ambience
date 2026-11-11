import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";

function buildPrompt(hasImage: boolean, description: string) {
  let source: string;
  if (hasImage && description) {
    source = `the attached image, along with this description from the user: "${description}"`;
  } else if (hasImage) {
    source = "the attached image";
  } else {
    source = `this description of a vibe: "${description}"`;
  }

  return `
Create a music playlist based on ${source}.

First, identify the overall vibe. Then recommend exactly 10 real songs by real artists
that fit the setting, mood, atmosphere, energy, season, time of day, and aesthetic.

Return ONLY valid JSON in this exact format:
{
  "vibe": "short overall description",
  "mood": "description",
  "energy": "low, medium, or high",
  "season": "season",
  "timeOfDay": "time of day",
  "aesthetic": "visual aesthetic",
  "songs": [ { "title": "Song title", "artist": "Artist name" } ]
}
`;
}

export async function GET() {
  return NextResponse.json({ ok: true });
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "Missing GEMINI_API_KEY on the server." }, { status: 500 });
  }

  try {
    const formData = await request.formData();
    const image = formData.getAll("image")[0];
    const rawDescription = formData.getAll("description")[0];

    const description =
      typeof rawDescription === "string" ? rawDescription.trim().slice(0, 500) : "";
    const hasImage = image instanceof File && image.size > 0;

    if (!hasImage && !description) {
      return NextResponse.json(
        { error: "Add a photo or describe the vibe first." },
        { status: 400 }
      );
    }

    const parts: any[] = [];
    if (hasImage) {
      const base64 = Buffer.from(await (image as File).arrayBuffer()).toString("base64");
      parts.push({
        inlineData: { mimeType: (image as File).type || "image/jpeg", data: base64 },
      });
    }
    parts.push({ text: buildPrompt(hasImage, description) });

    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: parts,
    });

    const text = response.text;
    if (!text) {
      return NextResponse.json({ error: "Gemini returned no response." }, { status: 502 });
    }

    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    try {
      return NextResponse.json(JSON.parse(cleaned));
    } catch {
      return NextResponse.json({ error: "Gemini returned invalid JSON." }, { status: 502 });
    }
  } catch (error: any) {
    console.error("Gemini analysis error:", error);
    return NextResponse.json(
      { error: `Failed to analyze: ${error?.message ?? error}` },
      { status: 500 }
    );
  }
}