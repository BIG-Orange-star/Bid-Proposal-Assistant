import http from "node:http";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");

const port = Number(process.env.PORT ?? 5178);

const contentType = (p) => {
  const ext = path.extname(p).toLowerCase();
  if (ext === ".html") return "text/html; charset=utf-8";
  if (ext === ".css") return "text/css; charset=utf-8";
  if (ext === ".js" || ext === ".mjs") return "text/javascript; charset=utf-8";
  if (ext === ".json") return "application/json; charset=utf-8";
  if (ext === ".png") return "image/png";
  if (ext === ".jpg" || ext === ".jpeg") return "image/jpeg";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
};

const safeJoin = (base, requestPath) => {
  const decoded = decodeURIComponent(requestPath.split("?")[0]);
  const rel = decoded.replaceAll("\\", "/").replaceAll("../", "");
  const abs = path.join(base, rel);
  if (!abs.startsWith(base)) return null;
  return abs;
};

const server = http.createServer(async (req, res) => {
  try {
    const url = req.url ?? "/";
    const reqPath = url === "/" ? "/index.html" : url;
    const abs = safeJoin(distDir, reqPath);
    if (!abs) {
      res.writeHead(403);
      res.end("Forbidden");
      return;
    }
    const stat = await fs.stat(abs).catch(() => null);
    if (!stat || !stat.isFile()) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    const buf = await fs.readFile(abs);
    res.writeHead(200, { "Content-Type": contentType(abs), "Cache-Control": "no-store" });
    res.end(buf);
  } catch (e) {
    res.writeHead(500);
    res.end("Server Error");
  }
});

server.listen(port, "127.0.0.1", async () => {
  process.stdout.write(`Server: http://127.0.0.1:${port}/\n`);
  process.stdout.write(`Root:   ${distDir}\n`);
});

