import { getIlluminatedMoonPath, getMoonPhaseInfo } from "@/lib/moon-phase";

describe("moon phase helpers", () => {
  it("reports the expected named phases", () => {
    expect(getMoonPhaseInfo(0, 0).phaseName).toBe("New Moon");
    expect(getMoonPhaseInfo(0, 90).phaseName).toBe("First Quarter");
    expect(getMoonPhaseInfo(0, 180).phaseName).toBe("Full Moon");
  });

  it("returns an empty illuminated path for new moon and a path for quarter moon", () => {
    expect(getIlluminatedMoonPath(20, 0)).toBe("");
    expect(getIlluminatedMoonPath(20, 90)).toContain("A");
  });
});
