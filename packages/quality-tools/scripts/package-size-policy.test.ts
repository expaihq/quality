import { describe, expect, it } from "vitest";
import { evaluatePackageSize, parseRegistryView } from "./package-size-policy.mjs";

describe("npm view output for the published baseline", () => {
  const release = {
    version: "0.3.4",
    "dist.tarball": "https://registry.npmjs.org/@expaihq/quality-tools/-/quality-tools-0.3.4.tgz",
    "dist.unpackedSize": 167_398,
    "dist.integrity": "sha512-abc=",
    versions: ["0.3.3", "0.3.4"]
  };

  it("reads the plain object that npm 11 prints", () => {
    expect(parseRegistryView(JSON.stringify(release))).toEqual(release);
  });

  // npm 12 wraps `npm view <pkg>@latest <fields> --json` in an array even when
  // one version matches. Reading that array as an object found no version and
  // failed the gate with "npm did not return the current published release".
  it("reads the one-element array that npm 12 prints", () => {
    expect(parseRegistryView(JSON.stringify([release]))).toEqual(release);
  });

  it("rejects an array that does not hold exactly one release", () => {
    expect(() => parseRegistryView(JSON.stringify([]))).toThrow(/exactly one release/u);
    expect(() => parseRegistryView(JSON.stringify([release, release]))).toThrow(
      /exactly one release/u
    );
  });

  it("rejects output that is not a release object", () => {
    expect(() => parseRegistryView("null")).toThrow(/not a release object/u);
    expect(() => parseRegistryView('"0.3.4"')).toThrow(/not a release object/u);
  });
});

const baseline = {
  version: "0.3.2",
  packedBytes: 10_000,
  unpackedBytes: 100_000
};

describe("quality-tools package-size policy", () => {
  it("allows growth up to one percent over the published release", () => {
    const result = evaluatePackageSize({
      packageVersion: "0.3.3",
      currentPackedBytes: 10_100,
      currentUnpackedBytes: 101_000,
      baseline,
      maxIncreasePercent: 1,
      approvedIncrease: null
    });
    expect(result.usedApproval).toBe(false);
  });

  it("rejects growth above one percent without explicit human approval", () => {
    expect(() =>
      evaluatePackageSize({
        packageVersion: "0.3.3",
        currentPackedBytes: 10_101,
        currentUnpackedBytes: 100_000,
        baseline,
        maxIncreasePercent: 1,
        approvedIncrease: null
      })
    ).toThrow(/explicit human approval/u);
  });

  it("accepts a human approval for the exact release and measured bounds", () => {
    const result = evaluatePackageSize({
      packageVersion: "0.3.3",
      currentPackedBytes: 10_200,
      currentUnpackedBytes: 102_000,
      baseline,
      maxIncreasePercent: 1,
      approvedIncrease: {
        version: "0.3.3",
        packedBytes: 10_200,
        unpackedBytes: 102_000,
        approvedBy: "Jane Maintainer",
        reason: "Reviewed dependency required for the new command."
      }
    });
    expect(result.usedApproval).toBe(true);
  });

  it("rejects approval for another version or a smaller artifact", () => {
    const common = {
      packageVersion: "0.3.3",
      currentPackedBytes: 10_200,
      currentUnpackedBytes: 102_000,
      baseline,
      maxIncreasePercent: 1
    };
    expect(() =>
      evaluatePackageSize({
        ...common,
        approvedIncrease: {
          version: "0.3.4",
          packedBytes: 10_200,
          unpackedBytes: 102_000,
          approvedBy: "Jane Maintainer",
          reason: "Reviewed."
        }
      })
    ).toThrow(/does not apply to 0\.3\.3/u);
    expect(() =>
      evaluatePackageSize({
        ...common,
        approvedIncrease: {
          version: "0.3.3",
          packedBytes: 10_199,
          unpackedBytes: 102_000,
          approvedBy: "Jane Maintainer",
          reason: "Reviewed."
        }
      })
    ).toThrow(/does not cover the measured artifact/u);
    expect(() =>
      evaluatePackageSize({
        ...common,
        approvedIncrease: {
          version: "0.3.3",
          packedBytes: 10_200,
          unpackedBytes: 101_999,
          approvedBy: "Jane Maintainer",
          reason: "Reviewed."
        }
      })
    ).toThrow(/does not cover the measured artifact/u);
  });

  it("requires the human approver and reason to be explicit", () => {
    const common = {
      packageVersion: "0.3.3",
      currentPackedBytes: 10_200,
      currentUnpackedBytes: 102_000,
      baseline,
      maxIncreasePercent: 1
    };
    expect(() =>
      evaluatePackageSize({
        ...common,
        approvedIncrease: {
          version: "0.3.3",
          packedBytes: 10_200,
          unpackedBytes: 102_000,
          approvedBy: "   ",
          reason: "Reviewed."
        }
      })
    ).toThrow(/does not identify its human approver/u);
    expect(() =>
      evaluatePackageSize({
        ...common,
        approvedIncrease: {
          version: "0.3.3",
          packedBytes: 10_200,
          unpackedBytes: 102_000,
          approvedBy: "Jane Maintainer",
          reason: "   "
        }
      })
    ).toThrow(/does not explain why/u);
  });

  it("rejects a non-positive published baseline", () => {
    expect(() =>
      evaluatePackageSize({
        packageVersion: "0.3.3",
        currentPackedBytes: 10_000,
        currentUnpackedBytes: 100_000,
        baseline: { ...baseline, packedBytes: 0 },
        maxIncreasePercent: 1,
        approvedIncrease: null
      })
    ).toThrow(/baseline packedBytes must be a positive integer/u);
  });
});
