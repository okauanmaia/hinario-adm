import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { scores } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { readUpload } from "@/lib/storage";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id: idRaw } = await params;
  const id = Number(idRaw);
  if (!Number.isInteger(id)) return new NextResponse("Invalid id", { status: 400 });

  const rows = await db.select().from(scores).where(eq(scores.id, id)).limit(1);
  if (!rows.length) return new NextResponse("Not found", { status: 404 });
  const score = rows[0];

  // Access control: approved scores are public; pending/rejected only for
  // the uploader and admins.
  if (score.status !== "approved") {
    const user = await getCurrentUser();
    if (!user || (user.id !== score.uploadedByUserId && user.role !== "admin")) {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }

  let data: Buffer;
  try {
    data = await readUpload(score.fileName);
  } catch {
    return new NextResponse("File missing", { status: 410 });
  }

  const download = req.nextUrl.searchParams.get("download") === "1";
  // Use RFC 5987 filename* parameter to safely handle non-ASCII characters
  // (Portuguese accents, etc.).
  const encodedName = `UTF-8''${encodeURIComponent(score.originalFilename)}`;
  const disposition = download
    ? `attachment; filename*=${encodedName}`
    : `inline; filename*=${encodedName}`;

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      "Content-Type": score.mimeType || "application/octet-stream",
      "Content-Length": String(data.length),
      "Content-Disposition": disposition,
      "Cache-Control": "private, max-age=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
