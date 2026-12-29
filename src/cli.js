#!/usr/bin/env node
// Usage: jsst <file.json> [RootName]   |   cat data.json | jsst - [RootName]
import { readFileSync } from "node:fs";
import { toTypeScript } from "./index.js";

const [file, root = "Root"] = process.argv.slice(2);
if (!file) { console.error("Usage: jsst <file.json> [RootName]"); process.exit(1); }
const text = file === "-" ? readFileSync(0, "utf8") : readFileSync(file, "utf8");
process.stdout.write(toTypeScript(JSON.parse(text), root));
