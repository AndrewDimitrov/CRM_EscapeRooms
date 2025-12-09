import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const API_PASSWORD = process.env.API_PASSWORD || "CRM_25Andrey";

function verifyAuth(request) {
  const authHeader = request.headers.get("authorization");
  return authHeader === `Bearer ${API_PASSWORD}`;
}

export async function GET(request) {
  if (!verifyAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const client = await clientPromise;
    const db = client.db("crmtracker");
    const logs = await db
      .collection("logs")
      .find({})
      .sort({ timestamp: -1 })
      .limit(100)
      .toArray();

    return NextResponse.json({ logs });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch logs" },
      { status: 500 }
    );
  }
}
