import { createServer, IncomingMessage, ServerResponse } from "http";
import { parse } from "url";
import next from "next";
import { startIndexWorker } from "./src/lib/worker";

const dev = process.env.NODE_ENV !== "production";
const hostname = "0.0.0.0";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
  createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const parsedUrl = parse(req.url || "/", true);
    let pathname = parsedUrl.pathname || "/";

    // Normalize WebDAV paths: remove trailing slashes to prevent 308 redirects
    // (Finder sends /dav/ which Next.js redirects to /dav with 308, breaking WebDAV)
    if (pathname.startsWith("/dav") && pathname !== "/dav" && pathname.endsWith("/")) {
      pathname = pathname.replace(/\/+$/, "");
      parsedUrl.pathname = pathname;
      req.url = pathname + (parsedUrl.search || "");
    }

    // Handle WebDAV methods by proxying them through POST with a header
    if (
      pathname.startsWith("/dav") &&
      ["PROPFIND", "MKCOL", "MOVE", "COPY", "LOCK", "UNLOCK"].includes(
        req.method || ""
      )
    ) {
      // Rewrite the request method to POST and add a header
      const originalMethod = req.method;
      req.method = "POST";

      // We need to set the header on the request
      req.headers["x-webdav-method"] = originalMethod;

      await handle(req, res, parsedUrl);
      return;
    }

    await handle(req, res, parsedUrl);
  }).listen(port, () => {
    console.log(`> Drive Personnel ready on http://${hostname}:${port}`);
    console.log(`> WebDAV available at http://${hostname}:${port}/dav`);
    startIndexWorker();
  });
});
