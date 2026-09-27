import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const VIBE_PROMPT = `
Analyze this image for the purpose of creating a music playlist.

First, identify the overall vibe of the image.

Then recommend 10 songs that would fit that vibe. Choose real songs by real artists that are appropriate for the setting, mood, atmosphere, energy, season, time of day, and visual aesthetic.

Return ONLY valid JSON in this exact format:

{
  "vibe": "short overall description",
  "setting": "description",
  "mood": "description",
  "atmosphere": "description",
  "energy": "low, medium, or high",
  "season": "season",
  "timeOfDay": "time of day",
  "aesthetic": "visual aesthetic",
  "songs": [
    {
      "title": "Song title",
      "artist": "Artist name"
    },
    {
      "title": "Song title",
      "artist": "Artist name"
    }
  ]
}

Include exactly 10 songs.
`;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const image = formData.get("image");

    if (!image || !(image instanceof File)) {
      return NextResponse.json(
        { error: "No image was provided." },
        { status: 400 }
      );
    }

    const imageBuffer = await image.arrayBuffer();
    const base64Image = Buffer.from(imageBuffer).toString("base64");
    const mimeType = image.type || "image/jpeg";

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: [
        {
          inlineData: {
            mimeType,
            data: base64Image,
          },
        },
        {
          text: VIBE_PROMPT,
        },
      ],
    });

    const text = response.text;

    if (!text) {
      return NextResponse.json(
        { error: "Gemini returned no response." },
        { status: 500 }
      );
    }

    const cleanedText = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    let vibeData;

    try {
      vibeData = JSON.parse(cleanedText);
    } catch {
      return NextResponse.json(
        {
          error: "Gemini returned invalid JSON.",
          rawResponse: text,
        },
        { status: 500 }
      );
    }

    return NextResponse.json(vibeData);
  } catch (error) {
    console.error("Gemini analysis error:", error);

    return NextResponse.json(
      {
        error: "Failed to analyze image.",
      },
      { status: 500 }
    );
  }
}