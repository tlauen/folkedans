import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const realRequire = createRequire(import.meta.url);
const swc = realRequire("next/dist/build/swc");
// Run actual request/action code with explicit identity and database doubles.
export function compileModule(file: URL, deps: Record<string, unknown>) {
  const source = swc.transformSync(readFileSync(file, "utf8"), {
    filename: file.pathname,
    jsc: {
      parser: { syntax: "typescript", tsx: file.pathname.endsWith(".tsx") },
      target: "es2022",
      transform: { react: { runtime: "automatic" } },
    },
    module: { type: "commonjs" },
  }).code;
  const module = { exports: {} as any };
  const resolve = (name: string) => {
    if (Object.hasOwn(deps, name)) return deps[name];
    if (
      ["react", "react/jsx-runtime", "next/server", "next/link"].includes(name)
    )
      return realRequire(name);
    throw Error("Unexpected test dependency: " + name);
  };
  new Function("require", "module", "exports", source)(
    resolve,
    module,
    module.exports,
  );
  return module.exports;
}
