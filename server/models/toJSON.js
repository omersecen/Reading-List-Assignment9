export function toJSON(_document, value) {
  value.id = value._id.toString();
  delete value._id;
  delete value.__v;
  delete value.passwordHash;
  return value;
}
