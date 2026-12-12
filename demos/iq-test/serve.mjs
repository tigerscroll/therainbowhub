import {createServer} from "node:http";
import {readFile} from "node:fs/promises";

const routes = new Map([
  ["/", ["index.html", "text/html"]],
  ["/rc/iq-test", ["index.html", "text/html"]],
  ["/quiz-iq-test", ["index.html", "text/html"]],
  ["/quiz.css", ["quiz.css", "text/css"]],
  ["/quiz.js", ["quiz.js", "text/javascript"]],
]);
const port = Number(process.argv[2] ?? 3231);

createServer(async (req, res) => {
  const path = new URL(req.url, "http://localhost").pathname.replace(/\/$/, "") || "/";
  const file = routes.get(path);
  if (!file || !["GET", "HEAD"].includes(req.method)) {
    res.writeHead(404).end("Not found");
    return;
  }
  const [name, type] = file;
  try {
    const bytes = await readFile(new URL(name, import.meta.url));
    res.writeHead(200, {
      "Content-Type": `${type}; charset=utf-8`,
      "Cache-Control": "no-store",
      "Content-Security-Policy": "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self'; img-src 'self' data:; connect-src 'none'; frame-src 'none'; base-uri 'none'",
    });
    res.end(req.method === "HEAD" ? undefined : bytes);
  } catch {
    res.writeHead(500).end("Preview file unavailable.");
  }
}).listen(port, "127.0.0.1", () => console.log(`Demo: http://127.0.0.1:${port}/rc/iq-test/?utm`));
