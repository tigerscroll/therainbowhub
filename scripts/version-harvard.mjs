import { createHash } from "node:crypto";
import { copyFile, readFile, writeFile } from "node:fs/promises";

// Some caches reuse exam.js across query strings. Version the path itself.
const script = "out/harvard/exam.js";
const hash = createHash("sha256").update(await readFile(script)).digest("hex").slice(0, 12);
const src = `/harvard/exam.${hash}.js`;
const page = "out/harvard.html";
const html = await readFile(page, "utf8");
await copyFile(script, "out" + src);
await writeFile(page, html.replace('src="/harvard/exam.js"', `src="${src}"`));
