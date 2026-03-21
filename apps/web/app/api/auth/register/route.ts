import { NextResponse } from "next/server";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const { email } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required" }, { status: 400 });
    }

    const apiKey = process.env.GAMESHIFT_API_KEY;
    if (!apiKey) {
      console.error("Missing GAMESHIFT_API_KEY environment variable");
      return NextResponse.json(
        { error: "Server configuration error" },
        { status: 500 },
      );
    }

    // Generate a deterministic reference ID based on the email.
    // In a real app with a DB, you'd look up the user by email and use their DB UUID.
    // Para esta hackathon, hacer un hash del email nos permite que el usuario "vuelva a entrar".
    const referenceId = crypto.createHash('sha256').update(email.toLowerCase().trim()).digest('hex');

    const response = await fetch("https://api.gameshift.dev/nx/users", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        "x-api-key": apiKey,
      },
      body: JSON.stringify({
        referenceId,
        email,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("GameShift API error:", data);
      return NextResponse.json(
        { error: data.message || "Failed to register with GameShift" },
        { status: response.status },
      );
    }

    return NextResponse.json({
      message: "User registered successfully",
      user: data,
    });
  } catch (error) {
    console.error("Registration API route error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
