// Written with the help of Claude

// "+380 67 123 45 67", "067 123 45 67" or "380671234567" → "+380671234567"; undefined for anything else.
export function toApiPhone(input: string): string | undefined {
  const digits = input.replace(/\D/g, '');
  const full = digits.length === 10 && digits.startsWith('0') ? `38${digits}` : digits;
  return /^380\d{9}$/.test(full) ? `+${full}` : undefined;
}

export const PHONE_PREFIX = '+380';

// What a phone field shows as it is typed: "+380" stays in front, and the 9 digits after it are grouped as
// "+380 67 123 45 67". A pasted "+380…", "380…" or "0…" number loses its own prefix.
export function formatPhoneInput(input: string): string {
  let digits = input.replace(/\D/g, '');
  if (digits.startsWith('380')) digits = digits.slice(3);
  // Backspace into the prefix leaves part of it.
  else if ('380'.startsWith(digits)) digits = '';
  if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 9);
  const groups = [digits.slice(0, 2), digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return [PHONE_PREFIX, ...groups].join(' ');
}

// "+380671234567" → "+380 •• ••• •• 67", as on В6.
export function maskPhone(phone: string): string {
  return `+380 •• ••• •• ${phone.slice(-2)}`;
}
