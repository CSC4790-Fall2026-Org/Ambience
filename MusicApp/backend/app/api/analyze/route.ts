
import { GoogleGenAI } from "@google/genai";
import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 60;

const MODEL = process.env.GEMINI_MODEL ?? "gemini-3.8-flash";
//added fallback model for when 3.8 is experiencing high volume of requests
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

const VIBE_PROMPT = `
Analyze this image for the purpose of creating a music playlist.

Identify the overall vibe, then recommend exactly 10 real songs by real artists
that fit the setting, mood, energy, season, time of day, and visual aesthetic.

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

export async function GET() {
  return NextResponse.json({ ok: true });
}

function getErrorStatus(error: any) {
  return error?.status ??
    error?.code ??
    error?.cause?.status ??
    error?.cause?.code;
}

function isTemporaryError(error: any) {
  const status = getErrorStatus(error);

  return (
    [429, 500, 502, 503, 504].includes(Number(status)) ||
    status === "UND_ERR_HEADERS_TIMEOUT" ||
    error?.cause?.code === "UND_ERR_HEADERS_TIMEOUT" ||
    error?.name === "TimeoutError" ||
    error?.name === "HeadersTimeoutError"
  );
}


async function generateWithRetry(
  ai: GoogleGenAI,
  model: string,
  contents: any
) {
  const models = [
    { name: model, attempts: 1 },
    { name: FALLBACK_MODEL, attempts: 2 },
  ];

  let lastError: any;

  for (const current of models) {
    for (let attempt = 1; attempt <= current.attempts; attempt++) {
      try {
        console.log(
          `Trying Gemini model: ${current.name} (attempt ${attempt})`
        );

        return await ai.models.generateContent({
          model: current.name,
          contents,
        });

      } catch (error: any) {
        lastError = error;

        console.error(
          `Gemini ${current.name} failed:`,
          error
        );

        if (!isTemporaryError(error)) {
          throw error;
        }

        if (attempt < current.attempts) {
          console.log("Retrying fallback model in 2 seconds...");
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }
    }

    console.warn(
      `${current.name} unavailable. Moving to next model.`
    );
  }

  throw lastError || new Error("All Gemini models failed.");
}

export async function POST(request: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GEMINI_API_KEY on the server." },
      { status: 500 }
    );
  }

  try {
    const formData = await request.formData();
    const image = formData.getAll("image")[0];

    if (!image || !(image instanceof File)) {
      return NextResponse.json(
        { error: "No image was provided." },
        { status: 400 }
      );
    }

    if (!image.type.startsWith("image/")) {
      return NextResponse.json(
        { error: "The uploaded file must be an image." },
        { status: 400 }
      );
    }

    if (image.size === 0 || image.size > 15 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image must be between 1 byte and 15 MB." },
        { status: 400 }
      );
    }

    const base64 = Buffer
      .from(await image.arrayBuffer())
      .toString("base64");

    const ai = new GoogleGenAI({ apiKey });

    // Send BOTH the image and the playlist-analysis instructions.
    const contents = [
      {
        role: "user",
        parts: [
          {
            text: VIBE_PROMPT,
          },
          {
            inlineData: {
              mimeType: image.type,
              data: base64,
            },
          },
        ],
      },
    ];

    const response = await generateWithRetry(
      ai,
      MODEL,
      contents
    );

    const text = response.text;

    if (!text) {
      return NextResponse.json(
        { error: "Gemini returned no response." },
        { status: 502 }
      );
    }

    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    try {
      const result = JSON.parse(cleaned);

      if (
        !result.vibe ||
        !result.mood ||
        !result.songs ||
        !Array.isArray(result.songs)
      ) {
        throw new Error("Incomplete Gemini response.");
      }

      return NextResponse.json(result);

    } catch (error) {
      console.error("Invalid Gemini JSON:", text);

      return NextResponse.json(
        { error: "Gemini returned invalid playlist data." },
        { status: 502 }
      );
    }

  } catch (error: any) {
    console.error("Gemini analysis error:", error);

    if (isTemporaryError(error)) {
      const status = Number(getErrorStatus(error));

      return NextResponse.json(
        {
          error: "Gemini is temporarily busy. Please try again in a moment.",
          retryable: true,
        },
        {
          status: status === 429 ? 429 : 503,
        }
      );
    }

    return NextResponse.json(
      {
        error: "Failed to analyze image. Please try again.",
        retryable: false,
      },
      { status: 500 }
    );
  }
}
