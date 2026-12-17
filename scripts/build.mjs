import { build } from "esbuild";
import { mkdirSync } from "node:fs";

mkdirSync("www", { recursive: true });

await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  format: "iife",
  minify: true,
  sourcemap: false,
  target: ["es2019"],
  outfile: "www/game.js",
});

console.log("Built www/game.js");
