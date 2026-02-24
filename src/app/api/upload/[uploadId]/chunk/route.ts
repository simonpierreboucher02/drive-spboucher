import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { writeChunk } from "@/lib/storage";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ uploadId: string }> }
) {
  const { uploadId } = await params;
  const { searchParams } = new URL(request.url);
  const indexStr = searchParams.get("index");

  if (indexStr === null) {
    return NextResponse.json(
      { error: "index requis." },
      { status: 400 }
    );
  }

  const index = parseInt(indexStr, 10);

  const session = await prisma.uploadSession.findUnique({
    where: { id: uploadId },
  });

  if (!session) {
    return NextResponse.json(
      { error: "Session d'upload non trouvée." },
      { status: 404 }
    );
  }

  if (session.status !== "pending") {
    return NextResponse.json(
      { error: "Upload déjà terminé ou annulé." },
      { status: 400 }
    );
  }

  if (index < 0 || index >= session.totalChunks) {
    return NextResponse.json(
      { error: "Index de chunk invalide." },
      { status: 400 }
    );
  }

  const arrayBuffer = await request.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  await writeChunk(uploadId, index, buffer);

  return NextResponse.json({ success: true, index });
}
