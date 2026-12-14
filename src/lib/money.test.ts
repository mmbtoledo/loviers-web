import { describe, expect, it } from "vitest";
import {
  addKg, changeDue, cmp, formatKg, formatPHP, formatPHPShort, isKg, isMoney,
  lineTotal, subtractKg, subtractMoney, sumMoney,
} from "./money";

describe("exact money arithmetic", () => {
  it("matches the worked example in the documentation (2.500 kg x 285.00)", () => {
    expect(lineTotal("2.500", "285.00")).toBe("712.50");
    expect(changeDue("712.50", "1000")).toBe("287.50");
  });

  it("rounds half-up to the centavo", () => {
    expect(lineTotal("0.001", "5.00")).toBe("0.01"); // 0.005 -> 0.01
    expect(lineTotal("0.001", "4.99")).toBe("0.00"); // 0.00499 -> 0.00
  });

  it("does not suffer from the binary floating point trap", () => {
    // In plain JavaScript, (1.005).toFixed(2) is "1.00" (wrong for money).
    expect((1.005).toFixed(2)).toBe("1.00");
    expect(lineTotal("1.005", "1.00")).toBe("1.01");
    expect(sumMoney(["0.10", "0.20"])).toBe("0.30"); // 0.1 + 0.2 !== 0.3 in floats
  });

  it("computes the Figma POS example exactly", () => {
    const liempo = lineTotal("2.50", "340.00");
    const chicken = lineTotal("1.00", "180.00");
    const standard = sumMoney([lineTotal("2.50", "350.00"), chicken]);
    const total = sumMoney([liempo, chicken]);
    expect([liempo, chicken, standard, total]).toEqual(["850.00", "180.00", "1055.00", "1030.00"]);
    expect(subtractMoney(total, standard)).toBe("-25.00");
    expect(changeDue(total, "1500.00")).toBe("470.00");
  });

  it("agrees with an exact integer reference on 1,000 random pairs (documentation test A1)", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const ref = (kg: string, price: string) => {
      const [ki, kf = ""] = kg.split(".");
      const [pi, pf = ""] = price.split(".");
      const prod = BigInt(ki + kf.padEnd(3, "0")) * BigInt(pi + pf.padEnd(2, "0")); // 1e-5 pesos
      const cents = ((prod + 500n) / 1000n).toString().padStart(3, "0");
      return `${cents.slice(0, -2)}.${cents.slice(-2)}`;
    };
    let mismatches = 0;
    for (let i = 0; i < 1000; i++) {
      const kg = (1 + Math.floor(rand() * 9999)) / 1000;
      const price = (100 + Math.floor(rand() * 59900)) / 100;
      const k = kg.toFixed(3);
      const p = price.toFixed(2);
      if (lineTotal(k, p) !== ref(k, p)) mismatches++;
    }
    expect(mismatches).toBe(0);
  });
});

describe("weights", () => {
  it("adds and subtracts kilos exactly", () => {
    expect(addKg("47.500", "0.100")).toBe("47.600");
    expect(subtractKg("21.000", "3.500")).toBe("17.500");
  });
  it("validates input shapes", () => {
    expect(isKg("2.5")).toBe(true);
    expect(isKg("2.5555")).toBe(false);
    expect(isKg("-1")).toBe(false);
    expect(isMoney("340.00")).toBe(true);
    expect(isMoney("340.005")).toBe(false);
    expect(isMoney("abc")).toBe(false);
    expect(cmp("21.00", "4.2")).toBe(1);
  });
});

describe("formatting", () => {
  it("formats pesos and kilos", () => {
    expect(formatPHP("1030")).toBe("₱1,030.00");
    expect(formatPHP("1234567.5")).toBe("₱1,234,567.50");
    expect(formatPHP("-25")).toBe("−₱25.00");
    expect(formatPHP("0")).toBe("₱0.00");
    expect(formatPHPShort("350.00")).toBe("₱350");
    expect(formatPHPShort("350.50")).toBe("₱350.50");
    expect(formatKg("21")).toBe("21.00 kg");
    expect(formatKg("2.505")).toBe("2.505 kg");
  });
});
