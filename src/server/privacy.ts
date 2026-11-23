// FR-015 (T016): emails and phone numbers are removed from vacancy text before it goes to the model.
// The placeholders reach only the model, never the UI.

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
// 10-15 digits with spaces, dashes, dots or brackets, starting with +, 0, (0 or 380 (Ukrainian and
// international formats). The required start keeps salaries like «25 000 - 35 000» intact.
// shortcut: local numbers without a leading 0 or + are kept, extend when a real vacancy has one.
const PHONE = /(?<![\w+])(?:\+|\(?0|380)(?:[\s\-().]*\d){9,14}(?!\d)/g;

export function redactContacts(text: string) {
  return text
    .replace(EMAIL, '[email приховано]')
    .replace(PHONE, '[телефон приховано]');
}
