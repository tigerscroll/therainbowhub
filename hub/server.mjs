import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const port = Number(
  process.env.PORT || process.argv.at(-1).match(/^\d+$/)?.[0] || 4280,
);
const root = fs.realpathSync("out");
const redirects = new Map(fs.readFileSync(path.join(root, "_redirects"), "utf8")
  .split("\n").filter(line => line.endsWith(" 302") && !line.includes("*")).map(line => line.split(" ")));
const retiredSections = fs.readFileSync(path.join(root, "_redirects"), "utf8").split("\n")
  .filter(line => line.endsWith("/* /engineer 302") && !line.includes(":"))
  .map(line => line.split("*")[0]);
const mime = {
  ".css": "text/css",
  ".js": "application/javascript",
  ".html": "text/html; charset=utf-8",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
};
http
  .createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const key = url.pathname.replace(/\/$/, "");
    const to = redirects.get(key || "/") || (retiredSections.some(prefix =>
      key.startsWith(prefix) || key.replace(/^\/[^/]+\//, "/").startsWith(prefix)) && "/engineer");
    if (to) {
      res.writeHead(302, { Location: to + url.search });
      return res.end();
    }
    const file = path.join(
      root,
      !key ? "index.html" : path.extname(key) ? key : key + ".html",
    );
    const ok =
      file.startsWith(root + "/") &&
      fs.statSync(file, { throwIfNoEntry: false })?.isFile();
    res.writeHead(ok ? 200 : 404, {
      "Content-Type": ok
        ? mime[path.extname(file)] || "text/plain"
        : "text/html",
      "Cache-Control": "no-store",
    });
    const bytes = fs.readFileSync(ok ? file : root + "/404.html");
    // Preview without sending impressions, conversion events or visitor data.
    if (file.endsWith(".html"))
      res.end(
        bytes
          .toString()
          .replace(/<!-- publisher tags -->[\s\S]*?<!-- \/publisher tags -->/g, "")
          .replace(
            /<!-- Meta Pixel -->[\s\S]*?(?=<script defer (?:blocking="render" )?src="\/assets\/(?:test|engineer)\.)/,
            "",
          ),
      );
    else res.end(bytes);
  })
  .listen(port, "0.0.0.0", () => console.log("http://localhost:" + port));
