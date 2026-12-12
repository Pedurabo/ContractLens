import { createRequire } from "node:module";
import { pathToFileURL, fileURLToPath } from "node:url";
import { existsSync } from "node:fs";
import { resolve as resolvePath, dirname } from "node:path";

const require = createRequire(import.meta.url);
const { createMatchPath } = require("tsconfig-paths");
const ts = require("typescript");
const tsconfig = ts.readConfigFile(resolvePath(process.cwd(), "tsconfig.json"), ts.sys.readFile);
if (tsconfig.error) throw new Error("Unable to read project tsconfig for tests");
const parsed = ts.parseJsonConfigFileContent(tsconfig.config, ts.sys, process.cwd());
const matchPath = createMatchPath(parsed.options.baseUrl ?? process.cwd(), parsed.options.paths);
const extensions = [".ts", ".tsx", ".mjs", ".js", ".json"];

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { url: "data:text/javascript,export%20%7B%7D", shortCircuit: true };
  if (specifier.startsWith("@/")) {
    const matched = matchPath(specifier, undefined, undefined, extensions);
    if (matched) {
      const candidates = [matched, ...extensions.map((extension) => `${matched}${extension}`), ...extensions.map((extension) => resolvePath(matched, `index${extension}`))];
      const file = candidates.find((candidate) => existsSync(candidate));
      if (file) return nextResolve(pathToFileURL(file).href, context);
    }
    throw new Error(`Unable to resolve TypeScript path alias: ${specifier}`);
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.[a-z]+$/i.test(specifier)) {
    const base = resolvePath(dirname(fileURLToPath(context.parentURL)), specifier);
    const file = extensions.map((extension) => `${base}${extension}`).find((candidate) => existsSync(candidate));
    if (file) return nextResolve(pathToFileURL(file).href, context);
  }
  return nextResolve(specifier, context);
}
