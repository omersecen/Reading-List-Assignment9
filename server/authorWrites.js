// Keep an author check and its write together on this server process.
let pending = Promise.resolve();

export function withAuthorWrites(action) {
  const result = pending.then(action);
  pending = result.catch(() => {});
  return result;
}
