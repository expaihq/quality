export interface PackFile {
  readonly path?: string;
  readonly size?: number;
}

export interface PackResult {
  readonly size?: number;
  readonly unpackedSize?: number;
  readonly files?: readonly PackFile[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Reads `npm pack --dry-run --json` for a single package.
 *
 * npm 11 prints a one-element array. npm 12 prints an object keyed by package
 * name. Anything other than exactly this package is an error, so the size gate
 * fails closed instead of measuring the wrong thing.
 */
export function parsePackOutput(output: string, packageName: string): PackResult {
  const parsed: unknown = JSON.parse(output);
  let entry: unknown;
  if (Array.isArray(parsed)) {
    if (parsed.length !== 1) {
      throw new Error(`npm pack returned ${parsed.length} entries; expected exactly one package.`);
    }
    entry = parsed[0];
  } else if (isRecord(parsed)) {
    if (!Object.hasOwn(parsed, packageName)) {
      throw new Error(`npm pack did not report ${packageName}.`);
    }
    entry = parsed[packageName];
  }
  if (!isRecord(entry)) {
    throw new Error("npm pack output is not a pack result.");
  }
  return entry as PackResult;
}
