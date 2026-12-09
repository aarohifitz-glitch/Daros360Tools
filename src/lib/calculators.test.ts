import { describe, expect, it } from "vitest";
import {
  calculateAge,
  calculateBmi,
  calculateDateDifference,
  calculateDiscount,
  calculateGst,
  calculateLoanEmi,
  calculatePercentageChange,
  calculatePercentOf,
  calculateWhatPercent,
  convertUnit,
} from "./calculators";

describe("calculator functions", () => {
  it("calculates percentage of, change and part-to-whole values", () => {
    expect(calculatePercentOf(15, 200)).toBe(30);
    expect(calculatePercentageChange(80, 100)).toBe(25);
    expect(calculatePercentageChange(100, 80)).toBe(-20);
    expect(calculateWhatPercent(25, 200)).toBe(12.5);
    expect(() => calculatePercentageChange(0, 100)).toThrow(
      /greater than zero/,
    );
    expect(() => calculateWhatPercent(1, 0)).toThrow(/greater than zero/);
    expect(() => calculatePercentOf(1e308, 1e308)).toThrow(/numeric range/);
  });

  it("calculates age in completed calendar years, months, days and total days", () => {
    expect(calculateAge("2000-02-29", "2023-02-28")).toMatchObject({
      years: 23,
      months: 0,
      days: 0,
    });
    expect(() => calculateAge("2024-02-30", "2024-03-01")).toThrow(
      /valid date/,
    );
    expect(() => calculateAge("2025-01-01", "2024-12-31")).toThrow(/future/);
  });

  it("calculates calendar and elapsed date differences in either order", () => {
    expect(calculateDateDifference("2024-01-31", "2024-03-01")).toMatchObject({
      years: 0,
      months: 1,
      days: 1,
      totalDays: 30,
      wasReversed: false,
    });
    expect(calculateDateDifference("2024-03-01", "2024-01-31")).toMatchObject({
      totalDays: 30,
      wasReversed: true,
    });
  });

  it("calculates BMI and validates realistic input ranges", () => {
    expect(calculateBmi(170, 65)).toMatchObject({
      bmi: 65 / 1.7 ** 2,
      category: "Healthy range",
    });
    expect(() => calculateBmi(0, 65)).toThrow(/Height/);
    expect(() => calculateBmi(170, -2)).toThrow(/Weight/);
  });

  it("calculates fixed-rate EMI including zero-interest loans", () => {
    const loan = calculateLoanEmi(100_000, 12, 12);
    expect(loan.monthlyPayment).toBeCloseTo(8_884.8789, 3);
    expect(loan.totalPayment).toBeCloseTo(106_618.55, 2);
    expect(loan.totalInterest).toBeCloseTo(6_618.55, 2);
    expect(calculateLoanEmi(12_000, 0, 12)).toEqual({
      monthlyPayment: 1000,
      totalPayment: 12_000,
      totalInterest: 0,
    });
    expect(() => calculateLoanEmi(10_000, 5, 0)).toThrow(/Tenure/);
  });

  it("adds GST to base prices and extracts it from inclusive totals", () => {
    expect(calculateGst(100, 18, "add")).toEqual({
      baseAmount: 100,
      gstAmount: 18,
      totalAmount: 118,
    });
    expect(calculateGst(118, 18, "remove")).toEqual({
      baseAmount: 100,
      gstAmount: 18,
      totalAmount: 118,
    });
    expect(() => calculateGst(100, 101, "add")).toThrow(/GST rate/);
    expect(() => calculateGst(1e308, 100, "add")).toThrow(/numeric range/);
  });

  it("calculates discount savings and final prices", () => {
    expect(calculateDiscount(100, 25)).toEqual({
      discountAmount: 25,
      finalPrice: 75,
    });
    expect(calculateDiscount(100, 100).finalPrice).toBe(0);
    expect(() => calculateDiscount(100, -1)).toThrow(/Discount/);
  });

  it("converts length, mass and temperature units", () => {
    expect(convertUnit(1, "km", "m", "length")).toBe(1000);
    expect(convertUnit(1, "kg", "lb", "mass")).toBeCloseTo(2.20462, 4);
    expect(convertUnit(32, "f", "c", "temperature")).toBe(0);
    expect(convertUnit(-40, "c", "f", "temperature")).toBe(-40);
    expect(() => convertUnit(-1, "m", "cm", "length")).toThrow(/at least 0/);
    expect(() => convertUnit(-300, "c", "k", "temperature")).toThrow(
      /cannot be below/,
    );
  });
});
