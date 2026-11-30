
const MAX_INTEGER = 2147483647;

export const isNonEmptyString = (value: any) => {
  return typeof value === "string" && value.trim() !== "";
};

export const isPositiveInteger = (value: any) => {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= MAX_INTEGER
  );
};

export const isValidDate = (value: any) => {
  if (typeof value !== "string") {
    return false;
  }
  return !isNaN(Date.parse(value));
};

export const parseId = (value: any) => {
  const num = Number(value);

  if (!Number.isInteger(num) || num <= 0 || num > MAX_INTEGER) {
    return null;
  }

  return num;
};

export const isDatePassed = (date: Date | string) => {
  return new Date(date).getTime() < Date.now();
};
