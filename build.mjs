import { build } from "esbuild";
await build({
  entryPoints: ["src/app.jsx"],
  outfile: "dist/app.js",
  bundle: true,
  minify: true,
  jsx: "automatic",
});
