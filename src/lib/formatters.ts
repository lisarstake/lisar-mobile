export const formatNumber = (
  value: number | string,
  decimals = 2
): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (!Number.isFinite(num)) return '0.00';
  return num.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
};

export const parseFormattedNumber = (value: string): string => {
  return value.replace(/,/g, '');
};

/** Format earnings (LPT) - matches web formatEarnings */
export const formatEarnings = (value: number): string => {
  if (value >= 100000) return `${Math.round(value / 1000)}k`;
  if (value >= 10000) return `${(value / 1000).toFixed(1)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  if (value >= 100) return value.toFixed(2);
  if (value >= 10) return value.toFixed(3);
  if (value >= 1) return value.toFixed(3);
  const fourDecimals = value.toFixed(4);
  const decimalPart = fourDecimals.split('.')[1] || '';
  const third = decimalPart[2] || '0';
  const fourth = decimalPart[3] || '0';
  if (third === '0' && fourth === '0') return value.toFixed(2);
  const result = parseFloat(fourDecimals).toString();
  return result.includes('.') ? result : value.toFixed(2);
};

/** Format stables (USD) - matches web formatStables */
export const formatStables = (value: number): string => {
  if (value >= 100000) return `${(value / 1000).toFixed(1)}k`;
  if (value >= 10000) return `${(value / 1000).toFixed(1)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return value.toFixed(1);
};

/** Format lifetime values - matches web formatLifetime */
export const formatLifetime = (value: number): string => {
  if (value >= 100000) return `${(value / 1000).toFixed(2)}k`;
  if (value >= 10000) return `${(value / 1000).toFixed(2)}k`;
  if (value >= 1000) return `${(value / 1000).toFixed(2)}k`;
  if (value >= 100) return value.toFixed(2);
  if (value >= 10) return value.toFixed(3);
  if (value >= 1) return value.toFixed(3);
  const fourDecimals = value.toFixed(4);
  const decimalPart = fourDecimals.split('.')[1] || '';
  const third = decimalPart[2] || '0';
  const fourth = decimalPart[3] || '0';
  if (third === '0' && fourth === '0') return value.toFixed(2);
  return parseFloat(fourDecimals).toString();
};
