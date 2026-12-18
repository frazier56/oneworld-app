// Compile the two JSX sources into chunk-style JS (jsx runtime names mapped to the chunks' own: a / e).
import { transformSync } from "esbuild"; import fs from "node:fs";
const one = (src, jsx) => { const o = transformSync(fs.readFileSync(src, "utf8"), { loader: "jsx", jsx: "automatic", minifyWhitespace: true, charset: "utf8", target: "es2020" }).code;
  return o.replace(/^import\{[^}]*\}from"react\/jsx-runtime";/, "").replace(/\b_jsxs\(/g, jsx + ".jsxs(").replace(/\b_jsx\(/g, jsx + ".jsx(").replace(/\n+$/, ""); };
const d = new URL(".", import.meta.url).pathname;
fs.mkdirSync(d + "../parts", { recursive: true });
fs.writeFileSync(d + "../parts/owx2.js", one(d + "owx2.jsx", "a")); fs.writeFileSync(d + "../parts/adm_proofs.js", one(d + "adm_proofs.jsx", "e"));
console.log("ok");
