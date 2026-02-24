import { NextRequest, NextResponse } from "next/server";
import { changePassword } from "@/lib/auth";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { currentPassword, newPassword } = body;

  if (!currentPassword || !newPassword) {
    return NextResponse.json(
      { error: "Les deux mots de passe sont requis." },
      { status: 400 }
    );
  }

  const result = await changePassword(currentPassword, newPassword);

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
