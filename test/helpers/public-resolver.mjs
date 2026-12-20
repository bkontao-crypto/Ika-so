import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve as resolvePath } from "node:path";

const root = fileURLToPath(new URL("../../public/", import.meta.url));

export async function resolve(specifier, context, next) {
  if (specifier.startsWith("/js/")) {
    const filePath = resolvePath(root, `.${specifier}`);
    return next(pathToFileURL(filePath).href, context);
  }

  return next(specifier, context);
}