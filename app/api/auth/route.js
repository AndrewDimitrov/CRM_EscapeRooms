import { NextResponse } from "next/server";

const CORRECT_PASSWORD = process.env.API_PASSWORD || "CRM_25Andrey";

export async function POST(request) {
  try {
    const body = await request.json();

    if (body.password === CORRECT_PASSWORD) {
      return NextResponse.json({ success: true, token: CORRECT_PASSWORD });
    } else {
      return NextResponse.json(
        { success: false, error: "Invalid password" },
        { status: 401 }
      );
    }
  } catch (error) {
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500 }
    );
  }
}
