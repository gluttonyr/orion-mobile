import { getExampleNumber, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import examples from 'libphonenumber-js/examples.mobile.json';

/** Ne garde que les chiffres du numéro local ; un numéro collé avec son indicatif (+228…, 00228…) en est débarrassé. */
export function cleanLocalNumber(value: string, dialCode: string): string {
  const compact = value.replace(/[^\d+]/g, '').replace(/^00/, '+');
  return (compact.startsWith(dialCode) ? compact.slice(dialCode.length) : compact).replace(/\D/g, '').slice(0, 15);
}

/** « +228 90112233 » si le numéro existe dans le plan de numérotation du pays, sinon null. */
export function normalizePhone(local: string, dialCode: string): string | null {
  const phone = parsePhoneNumberFromString(local, { defaultCallingCode: dialCode.slice(1), extract: false });
  return phone?.isValid() && `+${phone.countryCallingCode}` === dialCode ? `${dialCode} ${phone.nationalNumber}` : null;
}

/** Exemple de numéro mobile du pays, au format local. */
export function phoneExample(iso: string | undefined): string {
  return (iso && getExampleNumber(iso as CountryCode, examples)?.formatNational()) || '';
}
