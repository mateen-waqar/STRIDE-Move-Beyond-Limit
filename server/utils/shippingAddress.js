import { cleanText } from './dbCheck.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Mobiles such as 0300 1234567, or landlines with an area code, with 0 or +92 in front
const PHONE_PATTERN = /^(?:\+92|0092|92|0)(?:3\d{9}|[24-9]\d{8,9})$/;
const TWO_LETTERS = /\p{L}.*\p{L}/u;

const FIELDS = [
  ['fullName', 'Full name', 80],
  ['email', 'Email', 254],
  ['phone', 'Phone number', 30],
  ['address', 'Street address', 300],
  ['city', 'City', 60],
  ['province', 'Province', 60],
];

/** Reads the delivery details of an order. Returns { address }, or { error } with what to fix. */
export function readShippingAddress(raw) {
  if (!raw || typeof raw !== 'object') return { error: 'Shipping address is required.' };

  const address = {};
  for (const [key, label, maxLength] of FIELDS) {
    address[key] = cleanText(raw[key]);
    if (!address[key]) return { error: `${label} is required.` };
    if (address[key].length > maxLength) {
      return { error: `${label} can be at most ${maxLength} characters.` };
    }
  }
  address.email = address.email.toLowerCase();
  address.postalCode = cleanText(raw.postalCode);

  if (!TWO_LETTERS.test(address.fullName)) return { error: 'Enter your full name.' };
  if (!EMAIL_PATTERN.test(address.email)) {
    return { error: 'Please provide a valid email address.' };
  }
  if (!PHONE_PATTERN.test(address.phone.replace(/[\s().-]/g, ''))) {
    return { error: 'Enter a phone number in Pakistan, such as 0300 1234567.' };
  }
  if (address.address.length < 5) return { error: 'Enter your full street address.' };
  if (!TWO_LETTERS.test(address.city)) return { error: 'Enter the name of your city.' };
  if (address.postalCode.length > 10) return { error: 'Check your postal code.' };
  return { address };
}
