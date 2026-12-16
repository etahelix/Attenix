import { describe, expect, it } from "vitest";
import { detectColumnMapping, parsePastedText, validateImportRows } from "../src/lib/importParser";
describe("importParser", () => {
  it("detects canonical student columns from varied headers", () => {
    const mapping = detectColumnMapping(["S.No", "Student Name", "Reg No", "Department", "Section", "Email Address"]);
    expect(mapping[0]).toBe("serialNumber");
    expect(mapping[1]).toBe("name");
    expect(mapping[2]).toBe("registerNumber");
    expect(mapping[3]).toBe("department");
    expect(mapping[4]).toBe("section");
    expect(mapping[5]).toBe("email");
  });
  it("parses pasted CSV and TSV grids and flags duplicates & validation errors", () => {
    const parsed = parsePastedText(
      "Name	Register Number	Email\nAarav K	24CSE001	aarav@uni.edu\nAnanya S	24CSE001	bad-email\n		"
    );
    expect(parsed.rows.length).toBe(2);
    const validated = validateImportRows(
      parsed.rows,
      parsed.suggestedMapping,
      /* @__PURE__ */ new Set(["24CSE999"]),
      false,
      "24CSE"
    );
    expect(validated[0].errors).toHaveLength(0);
    expect(validated[0].isDuplicate).toBe(false);
    expect(validated[1].isDuplicate).toBe(true);
    expect(validated[1].errors).toContain("Invalid email address");
    expect(validated[1].errors).toContain("Duplicate register number");
  });
  it("auto-assigns sequential register numbers when enabled", () => {
    const parsed = parsePastedText("Student Name\nMeera S\nRohan D");
    const validated = validateImportRows(
      parsed.rows,
      parsed.suggestedMapping,
      /* @__PURE__ */ new Set(),
      true,
      "24CSE"
    );
    expect(validated[0].registerNumber).toBe("24CSE001");
    expect(validated[1].registerNumber).toBe("24CSE002");
    expect(validated.every((r) => r.errors.length === 0)).toBe(true);
  });
});
