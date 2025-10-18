import { format } from 'date-fns';

export const payReference = (name: string, role: string) => {
  const nub = Math.floor(Math.random() * 101);
  const code = `flw-${name.substring(0, 3).toUpperCase()}-${role
    .substring(0, 3)
    .toUpperCase()}-${nub}${format(new Date(), 'mmss')}`;

  return code;
};

export const createReference = () => {
  const nub = Math.floor(Math.random() * 1001);
  const char = Math.random().toString(36).slice(2, 7);
  const code = `${nub}${char}${format(new Date(), 'ddhmmss')}`;

  return code;
};

export const formatAmount = (
  num: number,
  withDecimal: boolean = true,
  decimalPlace: number = 2,
  hide: boolean = false,
  hideSymbol = false,
) => {
  if (isNaN(num)) {
    return '____';
  }
  if (hide) {
    return '--,---';
  }

  let newValue = null;
  if (withDecimal) {
    newValue = num.toLocaleString('en-US', {
      minimumFractionDigits: decimalPlace,
      maximumFractionDigits: decimalPlace,
    });
  } else {
    newValue = num.toLocaleString('en-US');
  }

  if (hideSymbol) {
    return newValue;
  }
  return `₦${newValue}`;
};

export const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));
