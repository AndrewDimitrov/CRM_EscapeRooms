import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

async function logActivity(action, details, ipAddress) {
  try {
    const client = await clientPromise;
    const db = client.db("crmtracker");
    await db.collection("logs").insertOne({
      action,
      details,
      ipAddress,
      timestamp: new Date(),
      userAgent: details.userAgent || "Unknown",
    });
  } catch (error) {
    console.error("Failed to log activity:", error);
  }
}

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
    const contacts = await db.collection("contacts").find({}).toArray();

    // Log the GET request
    const ipAddress =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "Unknown";
    const userAgent = request.headers.get("user-agent") || "Unknown";

    await logActivity(
      "VIEW_CONTACTS",
      {
        contactCount: contacts.length,
        userAgent,
      },
      ipAddress
    );

    return NextResponse.json({ contacts });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch contacts" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  if (!verifyAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const client = await clientPromise;
    const db = client.db("crmtracker");

    // Get IP address and user agent
    const ipAddress =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "Unknown";
    const userAgent = request.headers.get("user-agent") || "Unknown";

    if (body.action === "add") {
      const result = await db.collection("contacts").insertOne(body.contact);
      await logActivity(
        "ADD_CONTACT",
        {
          contactName: body.contact.name,
          userAgent,
        },
        ipAddress
      );
      return NextResponse.json({ success: true, id: result.insertedId });
    }

    if (body.action === "update") {
      await db
        .collection("contacts")
        .updateOne(
          { id: body.contact.id },
          { $set: { stage: body.contact.stage } }
        );
      await logActivity(
        "UPDATE_STAGE",
        {
          contactId: body.contact.id,
          newStage: body.contact.stage,
          userAgent,
        },
        ipAddress
      );
      return NextResponse.json({ success: true });
    }

    if (body.action === "updateFull") {
      await db
        .collection("contacts")
        .updateOne({ id: body.contact.id }, { $set: body.contact });
      await logActivity(
        "UPDATE_CONTACT",
        {
          contactId: body.contact.id,
          contactName: body.contact.name,
          userAgent,
        },
        ipAddress
      );
      return NextResponse.json({ success: true });
    }

    if (body.action === "delete") {
      const contact = await db
        .collection("contacts")
        .findOne({ id: body.contactId });
      await db.collection("contacts").deleteOne({ id: body.contactId });
      await logActivity(
        "DELETE_CONTACT",
        {
          contactId: body.contactId,
          contactName: contact?.name || "Unknown",
          userAgent,
        },
        ipAddress
      );
      return NextResponse.json({ success: true });
    }

    if (body.action === "replace") {
      await db.collection("contacts").deleteMany({});
      await db.collection("contacts").insertMany(body.contacts);
      await logActivity(
        "IMPORT_DATA",
        {
          contactCount: body.contacts.length,
          userAgent,
        },
        ipAddress
      );
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}
