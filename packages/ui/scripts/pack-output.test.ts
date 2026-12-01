import { describe, expect, it } from "vitest";
import { parsePackOutput } from "./pack-output";

const pack = {
  name: "@expaihq/quality-ui",
  version: "0.1.2",
  size: 51_990,
  unpackedSize: 219_223,
  files: [{ path: "package.json", size: 1_200 }],
};

describe("npm pack --dry-run --json output", () => {
  it("reads the one-element array that npm 11 prints", () => {
    expect(parsePackOutput(JSON.stringify([pack]), "@expaihq/quality-ui")).toEqual(pack);
  });

  // npm 12 prints an object keyed by package name. Destructuring it as an
  // array threw "object is not iterable" and failed the gate on npm 12.
  it("reads the name-keyed object that npm 12 prints", () => {
    expect(
      parsePackOutput(JSON.stringify({ "@expaihq/quality-ui": pack }), "@expaihq/quality-ui"),
    ).toEqual(pack);
  });

  it("rejects output that does not hold exactly this package", () => {
    expect(() => parsePackOutput("[]", "@expaihq/quality-ui")).toThrow(/exactly one package/u);
    expect(() => parsePackOutput(JSON.stringify([pack, pack]), "@expaihq/quality-ui")).toThrow(
      /exactly one package/u,
    );
    expect(() =>
      parsePackOutput(JSON.stringify({ "@expaihq/other": pack }), "@expaihq/quality-ui"),
    ).toThrow(/did not report @expaihq\/quality-ui/u);
    expect(() => parsePackOutput("null", "@expaihq/quality-ui")).toThrow(/not a pack result/u);
  });
});
