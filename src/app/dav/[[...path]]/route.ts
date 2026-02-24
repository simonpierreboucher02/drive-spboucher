import { NextRequest, NextResponse } from "next/server";
import {
  verifyBasicAuth,
  resolveWebDAVPath,
  listChildren,
  generatePropfindXML,
  davPut,
  davMkcol,
  davDelete,
  davMove,
  davCopy,
} from "@/lib/webdav";
import { readFile } from "@/lib/storage";

function requireAuth(): NextResponse {
  return new NextResponse("Unauthorized", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="Drive WebDAV"',
    },
  });
}

function getDavPath(request: NextRequest): string {
  const url = new URL(request.url);
  return decodeURIComponent(url.pathname);
}

// OPTIONS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      Allow: "OPTIONS, GET, HEAD, PUT, DELETE, POST, PROPFIND, MKCOL, MOVE, COPY, LOCK, UNLOCK",
      DAV: "1, 2",
      "MS-Author-Via": "DAV",
    },
  });
}

// GET - Download file or PROPFIND via query param
export async function GET(request: NextRequest) {
  const auth = await verifyBasicAuth(request.headers.get("authorization"));
  if (!auth) return requireAuth();

  const davPath = getDavPath(request);
  const { node, found } = await resolveWebDAVPath(davPath);

  if (!found || !node) {
    // If root, list
    if (davPath === "/dav" || davPath === "/dav/") {
      return handlePropfind(request, "1");
    }
    return new NextResponse("Not Found", { status: 404 });
  }

  if (node.type === "folder") {
    return handlePropfind(request, "1");
  }

  if (!node.storagePath) {
    return new NextResponse("File not found", { status: 404 });
  }

  const buffer = await readFile(node.storagePath);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": node.mimeType || "application/octet-stream",
      "Content-Length": buffer.length.toString(),
      ETag: `"${node.updatedAt.getTime()}"`,
      "Last-Modified": node.updatedAt.toUTCString(),
    },
  });
}

// HEAD
export async function HEAD(request: NextRequest) {
  const auth = await verifyBasicAuth(request.headers.get("authorization"));
  if (!auth) return requireAuth();

  const davPath = getDavPath(request);
  const { node, found } = await resolveWebDAVPath(davPath);

  if (!found) {
    return new NextResponse(null, { status: 404 });
  }

  if (!node) {
    // Root
    return new NextResponse(null, {
      headers: { "Content-Type": "httpd/unix-directory" },
    });
  }

  return new NextResponse(null, {
    headers: {
      "Content-Type":
        node.type === "folder"
          ? "httpd/unix-directory"
          : node.mimeType || "application/octet-stream",
      "Content-Length": node.size.toString(),
      ETag: `"${node.updatedAt.getTime()}"`,
      "Last-Modified": node.updatedAt.toUTCString(),
    },
  });
}

// PUT - Upload file
export async function PUT(request: NextRequest) {
  const auth = await verifyBasicAuth(request.headers.get("authorization"));
  if (!auth) return requireAuth();

  const davPath = getDavPath(request);
  const contentType = request.headers.get("content-type");
  const arrayBuffer = await request.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const result = await davPut(davPath, buffer, contentType);

  return new NextResponse(null, { status: result.status });
}

// DELETE
export async function DELETE(request: NextRequest) {
  const auth = await verifyBasicAuth(request.headers.get("authorization"));
  if (!auth) return requireAuth();

  const davPath = getDavPath(request);
  const result = await davDelete(davPath);

  return new NextResponse(null, { status: result.status });
}

// POST - Multiplexer for WebDAV methods not supported by Next.js
// Use X-WebDAV-Method header to specify: PROPFIND, MKCOL, MOVE, COPY
export async function POST(request: NextRequest) {
  const auth = await verifyBasicAuth(request.headers.get("authorization"));
  if (!auth) return requireAuth();

  const method = request.headers.get("x-webdav-method")?.toUpperCase();

  switch (method) {
    case "PROPFIND":
      return handlePropfind(
        request,
        request.headers.get("depth") || "1"
      );

    case "MKCOL": {
      const davPath = getDavPath(request);
      const result = await davMkcol(davPath);
      return new NextResponse(null, { status: result.status });
    }

    case "MOVE": {
      const davPath = getDavPath(request);
      const destination = request.headers.get("destination");
      if (!destination) {
        return new NextResponse("Destination required", { status: 400 });
      }
      let destPath: string;
      try {
        const destUrl = new URL(destination);
        destPath = decodeURIComponent(destUrl.pathname);
      } catch {
        destPath = decodeURIComponent(destination);
      }
      const overwrite = request.headers.get("overwrite") !== "F";
      const result = await davMove(davPath, destPath, overwrite);
      return new NextResponse(null, { status: result.status });
    }

    case "COPY": {
      const davPath = getDavPath(request);
      const destination = request.headers.get("destination");
      if (!destination) {
        return new NextResponse("Destination required", { status: 400 });
      }
      let destPath: string;
      try {
        const destUrl = new URL(destination);
        destPath = decodeURIComponent(destUrl.pathname);
      } catch {
        destPath = decodeURIComponent(destination);
      }
      const overwrite = request.headers.get("overwrite") !== "F";
      const result = await davCopy(davPath, destPath, overwrite);
      return new NextResponse(null, { status: result.status });
    }

    case "LOCK": {
      // Finder requires LOCK support to write files
      const davPath = getDavPath(request);
      const lockToken = `urn:uuid:${crypto.randomUUID()}`;
      const timeout = request.headers.get("timeout") || "Second-3600";

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<D:prop xmlns:D="DAV:">
  <D:lockdiscovery>
    <D:activelock>
      <D:locktype><D:write/></D:locktype>
      <D:lockscope><D:exclusive/></D:lockscope>
      <D:depth>0</D:depth>
      <D:owner><D:href>admin</D:href></D:owner>
      <D:timeout>${timeout}</D:timeout>
      <D:locktoken><D:href>${lockToken}</D:href></D:locktoken>
      <D:lockroot><D:href>${davPath}</D:href></D:lockroot>
    </D:activelock>
  </D:lockdiscovery>
</D:prop>`;

      return new NextResponse(xml, {
        status: 200,
        headers: {
          "Content-Type": "application/xml; charset=utf-8",
          "Lock-Token": `<${lockToken}>`,
        },
      });
    }

    case "UNLOCK": {
      return new NextResponse(null, { status: 204 });
    }

    default:
      return new NextResponse("Method not supported", { status: 405 });
  }
}

// PROPFIND handler
async function handlePropfind(
  request: NextRequest,
  depth: string
): Promise<NextResponse> {
  const davPath = getDavPath(request);
  const { node, found } = await resolveWebDAVPath(davPath);

  if (!found) {
    return new NextResponse("Not Found", { status: 404 });
  }

  const entries: Array<{
    href: string;
    isCollection: boolean;
    size: number;
    mimeType: string | null;
    createdAt: Date;
    updatedAt: Date;
    displayName: string;
  }> = [];

  if (node === null) {
    entries.push({
      href: "/dav/",
      isCollection: true,
      size: 0,
      mimeType: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      displayName: "Drive",
    });
  } else {
    const href =
      davPath.endsWith("/")
        ? davPath
        : davPath + (node.type === "folder" ? "/" : "");
    entries.push({
      href,
      isCollection: node.type === "folder",
      size: node.size,
      mimeType: node.mimeType,
      createdAt: node.createdAt,
      updatedAt: node.updatedAt,
      displayName: node.name,
    });
  }

  if (depth !== "0") {
    const parentId = node?.id || null;
    const isFolder = node === null || node.type === "folder";

    if (isFolder) {
      const children = await listChildren(parentId);
      for (const child of children) {
        const basePath = davPath.endsWith("/") ? davPath : davPath + "/";
        const childHref =
          basePath + child.name + (child.type === "folder" ? "/" : "");
        entries.push({
          href: childHref,
          isCollection: child.type === "folder",
          size: child.size,
          mimeType: child.mimeType,
          createdAt: child.createdAt,
          updatedAt: child.updatedAt,
          displayName: child.name,
        });
      }
    }
  }

  const xml = generatePropfindXML(davPath, entries);

  return new NextResponse(xml, {
    status: 207,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
