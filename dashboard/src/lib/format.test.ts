import { describe, expect, it } from "vitest";
import { ago, dateParam, kes, kesShort, nairobiToday, percent, qty, toCents } from "./format";

describe("money", () => {
  it("formats cents as shillings", () => {
    expect(kes(123_450)).toBe("KES 1,234.50");
    expect(kes(-5_000)).toBe("−KES 50.00");
    expect(kesShort(1_260_000)).toBe("KES 12,600");
    expect(kesShort(35_050)).toBe("KES 350.50");
  });

  it("parses what people type", () => {
    expect(toCents("350")).toBe(35_000);
    expect(toCents("1,200.5")).toBe(120_050);
    expect(toCents("KES 99.99")).toBe(9_999);
    expect(toCents("-3")).toBeNull();
    expect(toCents("1.234")).toBeNull();
    expect(toCents("abc")).toBeNull();
  });
});

describe("dates", () => {
  it("uses Nairobi's day, not UTC's", () => {
    // 22:30 UTC on 30 Nov is 01:30 on 1 Dec in Nairobi.
    expect(nairobiToday(new Date("2026-11-30T22:30:00Z"))).toBe("2026-12-01");
  });

  it("falls back to today for bad date params", () => {
    const now = new Date("2026-11-30T09:00:00Z");
    expect(dateParam("2026-11-29", now)).toBe("2026-11-29");
    expect(dateParam("29/11/2026", now)).toBe("2026-11-30");
    expect(dateParam(undefined, now)).toBe("2026-11-30");
  });

  it("says how long ago", () => {
    const now = new Date("2026-11-30T12:00:00Z");
    expect(ago("2026-11-30T11:59:40Z", now)).toBe("just now");
    expect(ago("2026-11-30T11:48:00Z", now)).toBe("12 min ago");
    expect(ago("2026-11-30T09:00:00Z", now)).toBe("3 h ago");
  });
});

describe("numbers", () => {
  it("trims quantities and rounds percentages", () => {
    expect(qty("17.000")).toBe("17");
    expect(qty("1.500")).toBe("1.5");
    expect(percent(1, 3)).toBe(33);
    expect(percent(5, 0)).toBe(0);
  });
});
