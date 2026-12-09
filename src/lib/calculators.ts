export type Age = {
  years: number;
  months: number;
  days: number;
  totalDays: number;
};
export type DateDifference = Age & { wasReversed: boolean };
export type UnitCategory = "length" | "mass" | "temperature";
export type UnitDefinition = { id: string; label: string; factor?: number };

export const unitDefinitions: Record<UnitCategory, UnitDefinition[]> = {
  length: [
    { id: "mm", label: "Millimeters (mm)", factor: 0.001 },
    { id: "cm", label: "Centimeters (cm)", factor: 0.01 },
    { id: "m", label: "Meters (m)", factor: 1 },
    { id: "km", label: "Kilometers (km)", factor: 1000 },
    { id: "in", label: "Inches (in)", factor: 0.0254 },
    { id: "ft", label: "Feet (ft)", factor: 0.3048 },
    { id: "yd", label: "Yards (yd)", factor: 0.9144 },
    { id: "mi", label: "Miles (mi)", factor: 1609.344 },
  ],
  mass: [
    { id: "mg", label: "Milligrams (mg)", factor: 0.001 },
    { id: "g", label: "Grams (g)", factor: 1 },
    { id: "kg", label: "Kilograms (kg)", factor: 1000 },
    { id: "oz", label: "Ounces (oz)", factor: 28.349523125 },
    { id: "lb", label: "Pounds (lb)", factor: 453.59237 },
  ],
  temperature: [
    { id: "c", label: "Celsius (°C)" },
    { id: "f", label: "Fahrenheit (°F)" },
    { id: "k", label: "Kelvin (K)" },
  ],
};

function assertFinite(value: number, label: string): void {
  if (!Number.isFinite(value))
    throw new Error(`${label} must be a valid number.`);
}

function assertAtLeast(value: number, minimum: number, label: string): void {
  assertFinite(value, label);
  if (value < minimum) throw new Error(`${label} must be at least ${minimum}.`);
}

function assertBetween(
  value: number,
  minimum: number,
  maximum: number,
  label: string,
): void {
  assertFinite(value, label);
  if (value < minimum || value > maximum) {
    throw new Error(`${label} must be between ${minimum} and ${maximum}.`);
  }
}

function assertResultFinite(value: number, label: string): number {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} is outside the supported numeric range.`);
  }
  return value;
}

export function calculatePercentOf(percent: number, amount: number): number {
  assertAtLeast(percent, 0, "Percentage");
  assertAtLeast(amount, 0, "Amount");
  return assertResultFinite((percent / 100) * amount, "Calculated value");
}

export function calculatePercentageChange(
  initial: number,
  final: number,
): number {
  assertAtLeast(initial, 0, "Initial value");
  assertAtLeast(final, 0, "Final value");
  if (initial === 0)
    throw new Error("Initial value must be greater than zero.");
  return assertResultFinite(
    ((final - initial) / initial) * 100,
    "Percentage change",
  );
}

export function calculateWhatPercent(part: number, total: number): number {
  assertAtLeast(part, 0, "Part");
  assertAtLeast(total, 0, "Total");
  if (total === 0) throw new Error("Total must be greater than zero.");
  return assertResultFinite((part / total) * 100, "Calculated percentage");
}

export function calculateAge(birthDate: string, asOfDate: string): Age {
  const birth = parseDateInput(birthDate, "Birth date");
  const asOf = parseDateInput(asOfDate, "As-of date");
  if (birth.getTime() > asOf.getTime()) {
    throw new Error("Birth date cannot be in the future.");
  }

  let years = asOf.getUTCFullYear() - birth.getUTCFullYear();
  let cursor = addYearsClamped(birth, years);
  if (cursor > asOf) {
    years -= 1;
    cursor = addYearsClamped(birth, years);
  }

  let months =
    (asOf.getUTCFullYear() - cursor.getUTCFullYear()) * 12 +
    (asOf.getUTCMonth() - cursor.getUTCMonth());
  let monthCursor = addMonthsClamped(cursor, months);
  if (monthCursor > asOf) {
    months -= 1;
    monthCursor = addMonthsClamped(cursor, months);
  }

  const days = Math.floor((asOf.getTime() - monthCursor.getTime()) / DAY_MS);
  return {
    years,
    months,
    days,
    totalDays: Math.floor((asOf.getTime() - birth.getTime()) / DAY_MS),
  };
}

export function calculateDateDifference(
  firstDate: string,
  secondDate: string,
): DateDifference {
  let start = parseDateInput(firstDate, "Start date");
  let end = parseDateInput(secondDate, "End date");
  const wasReversed = start > end;
  if (wasReversed) [start, end] = [end, start];

  let years = end.getUTCFullYear() - start.getUTCFullYear();
  let cursor = addYearsClamped(start, years);
  if (cursor > end) {
    years -= 1;
    cursor = addYearsClamped(start, years);
  }

  let months =
    (end.getUTCFullYear() - cursor.getUTCFullYear()) * 12 +
    (end.getUTCMonth() - cursor.getUTCMonth());
  let monthCursor = addMonthsClamped(cursor, months);
  if (monthCursor > end) {
    months -= 1;
    monthCursor = addMonthsClamped(cursor, months);
  }

  return {
    years,
    months,
    days: Math.floor((end.getTime() - monthCursor.getTime()) / DAY_MS),
    totalDays: Math.floor((end.getTime() - start.getTime()) / DAY_MS),
    wasReversed,
  };
}

export function calculateBmi(heightCm: number, weightKg: number) {
  assertBetween(heightCm, 30, 300, "Height");
  assertBetween(weightKg, 1, 600, "Weight");
  const bmi = weightKg / (heightCm / 100) ** 2;
  const category =
    bmi < 18.5
      ? "Underweight"
      : bmi < 25
        ? "Healthy range"
        : bmi < 30
          ? "Overweight"
          : "Obesity";
  return {
    bmi,
    category,
    healthyWeightMinKg: 18.5 * (heightCm / 100) ** 2,
    healthyWeightMaxKg: 24.9 * (heightCm / 100) ** 2,
  };
}

export function calculateLoanEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
) {
  assertAtLeast(principal, 0.01, "Loan amount");
  assertBetween(annualRatePercent, 0, 1000, "Annual interest rate");
  assertBetween(tenureMonths, 1, 1200, "Tenure in months");
  if (!Number.isInteger(tenureMonths)) {
    throw new Error("Tenure must be a whole number of months.");
  }

  const monthlyRate = annualRatePercent / 1200;
  const monthlyPayment =
    monthlyRate === 0
      ? principal / tenureMonths
      : (principal * monthlyRate) / (1 - (1 + monthlyRate) ** -tenureMonths);
  const totalPayment = monthlyPayment * tenureMonths;
  if (!Number.isFinite(totalPayment)) {
    throw new Error("The loan payment is outside the supported numeric range.");
  }
  return {
    monthlyPayment,
    totalPayment,
    totalInterest: totalPayment - principal,
  };
}

export function calculateGst(
  amount: number,
  ratePercent: number,
  mode: "add" | "remove",
) {
  assertAtLeast(amount, 0.01, "Amount");
  assertBetween(ratePercent, 0, 100, "GST rate");
  if (mode === "add") {
    const gstAmount = amount * (ratePercent / 100);
    const totalAmount = amount + gstAmount;
    if (!Number.isFinite(gstAmount) || !Number.isFinite(totalAmount)) {
      throw new Error("The GST result is outside the supported numeric range.");
    }
    return { baseAmount: amount, gstAmount, totalAmount };
  }
  const baseAmount = amount / (1 + ratePercent / 100);
  const gstAmount = amount - baseAmount;
  if (!Number.isFinite(baseAmount) || !Number.isFinite(gstAmount)) {
    throw new Error("The GST result is outside the supported numeric range.");
  }
  return { baseAmount, gstAmount, totalAmount: amount };
}

export function calculateDiscount(price: number, discountPercent: number) {
  assertAtLeast(price, 0.01, "Original price");
  assertBetween(discountPercent, 0, 100, "Discount");
  const discountAmount = price * (discountPercent / 100);
  return { discountAmount, finalPrice: price - discountAmount };
}

export function convertUnit(
  value: number,
  from: string,
  to: string,
  category: UnitCategory,
): number {
  const units = unitDefinitions[category];
  const fromUnit = units.find((unit) => unit.id === from);
  const toUnit = units.find((unit) => unit.id === to);
  if (!fromUnit || !toUnit) throw new Error("Select valid units to convert.");
  assertFinite(value, "Value");
  if (category === "temperature") {
    const absoluteMinimum = from === "f" ? -459.67 : from === "c" ? -273.15 : 0;
    if (value < absoluteMinimum) {
      const unitName = from === "k" ? "K" : `°${from.toUpperCase()}`;
      throw new Error(
        `Temperature cannot be below ${absoluteMinimum}${unitName}.`,
      );
    }
  } else {
    assertAtLeast(value, 0, "Value");
  }

  let converted: number;
  if (category === "temperature") {
    const celsius =
      from === "c"
        ? value
        : from === "f"
          ? ((value - 32) * 5) / 9
          : value - 273.15;
    converted =
      to === "c"
        ? celsius
        : to === "f"
          ? (celsius * 9) / 5 + 32
          : celsius + 273.15;
  } else {
    converted = (value * (fromUnit.factor ?? 1)) / (toUnit.factor ?? 1);
  }
  if (!Number.isFinite(converted))
    throw new Error("The converted value is out of range.");
  return converted;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function parseDateInput(value: string, label: string): Date {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error(`${label} must be a valid date.`);
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new Error(`${label} must be a valid date.`);
  }
  return date;
}

function addYearsClamped(date: Date, years: number): Date {
  return addMonthsClamped(date, years * 12);
}

function addMonthsClamped(date: Date, months: number): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const day = date.getUTCDate();
  const target = new Date(0);
  target.setUTCHours(0, 0, 0, 0);
  target.setUTCFullYear(year, month, 1);
  const lastDay = new Date(0);
  lastDay.setUTCHours(0, 0, 0, 0);
  lastDay.setUTCFullYear(target.getUTCFullYear(), target.getUTCMonth() + 1, 0);
  target.setUTCDate(Math.min(day, lastDay.getUTCDate()));
  return target;
}
