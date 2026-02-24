import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  const prefs = await prisma.userPreferences.upsert({
    where: { username: "admin" },
    update: {},
    create: { username: "admin" },
  });
  return NextResponse.json(prefs);
}

const VALID_THEMES = ["light", "dark", "system"];
const VALID_DENSITIES = ["compact", "comfortable"];
const VALID_VIEWS = ["list", "grid"];
const VALID_SORT_FIELDS = ["name", "size", "date", "type"];
const VALID_SORT_ORDERS = ["asc", "desc"];
const VALID_THUMB_SIZES = ["small", "medium", "large"];

export async function PATCH(request: NextRequest) {
  const body = await request.json();
  const data: Record<string, unknown> = {};

  if (body.theme !== undefined && VALID_THEMES.includes(body.theme))
    data.theme = body.theme;
  if (body.accentColor !== undefined && /^#[0-9a-fA-F]{6}$/.test(body.accentColor))
    data.accentColor = body.accentColor;
  if (body.density !== undefined && VALID_DENSITIES.includes(body.density))
    data.density = body.density;
  if (body.defaultView !== undefined && VALID_VIEWS.includes(body.defaultView))
    data.defaultView = body.defaultView;
  if (body.defaultSortField !== undefined && VALID_SORT_FIELDS.includes(body.defaultSortField))
    data.defaultSortField = body.defaultSortField;
  if (body.defaultSortOrder !== undefined && VALID_SORT_ORDERS.includes(body.defaultSortOrder))
    data.defaultSortOrder = body.defaultSortOrder;
  if (body.lastFolderId !== undefined)
    data.lastFolderId = body.lastFolderId || null;
  if (body.expandedNodes !== undefined)
    data.expandedNodes = typeof body.expandedNodes === "string"
      ? body.expandedNodes
      : JSON.stringify(body.expandedNodes);
  if (body.thumbnailSize !== undefined && VALID_THUMB_SIZES.includes(body.thumbnailSize))
    data.thumbnailSize = body.thumbnailSize;
  if (body.visibleColumns !== undefined)
    data.visibleColumns = typeof body.visibleColumns === "string"
      ? body.visibleColumns
      : JSON.stringify(body.visibleColumns);

  const prefs = await prisma.userPreferences.upsert({
    where: { username: "admin" },
    update: data,
    create: { username: "admin", ...data },
  });

  return NextResponse.json(prefs);
}
