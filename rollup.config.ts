import { nodeResolve } from "@rollup/plugin-node-resolve";
import { createFilter } from "@rollup/pluginutils";
import * as swcCore from "@swc/core";
import { defineConfig, type RollupOptions } from "rollup";

let generatedDTS = "";

export default defineConfig([
  {
    external: ["node:path", "node:process", "node:util", "node:fs"],
    input: "src/index.ts",
    plugins: [
      nodeResolve({ extensions: [".mts", ".ts", ".mjs", ".js"] }),
      {
        name: "swc4",
        buildStart() { generatedDTS = ""; },
        async transform(code, _, options) {
          if (!createFilter("**/*.ts")(options.rawId)) { return; }
          const out = await swcCore.transform(code, {
            caller: { name: "rollup" }, filename: options.rawId, minify: true,
            jsc: { target: "es2022", experimental: { emitIsolatedDts: true }, parser: { syntax: "typescript" }, minify: { compress: true, mangle: true }, },
          });
          if ((out as any).output) { generatedDTS += `${JSON.parse((out as any).output).__swc_isolated_declarations__}\n`; }
          return out;
        },
        renderStart() {
          this.emitFile({
            type: "asset", needsCodeReference: false, fileName: `index.d.ts`,
            source: generatedDTS.replaceAll(/^\s*(im|ex)port\s+.+?\s+from\s+('|")\.+\/.+?\2\s*;?\s*$\n?/mg, "").replaceAll(/^\s*\/\*\*\s*@internal\s*\*\/.+$\n?/mg, ""),
          });
        }
      },
    ],
    preserveEntrySignatures: "strict",
    output: { dir: "dist", format: "es", generatedCode: "es2015", compact: true, sourcemapScopes: true, },
  },
]) as RollupOptions[];
