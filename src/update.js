// The page is never kept by the browser, so a visit always brings the last version. This is for a game left open.
export function updates(current, fetcher = (...args) => fetch(...args), clock = Date.now) {
  let asked = -Infinity;
  let found = false;
  return async () => {
    if (found || clock() - asked < 600000) return found;
    asked = clock();
    try {
      const response = await fetcher('./version.json', { cache: 'no-store' });
      const version = response.ok && (await response.json())?.version;
      found = typeof version === 'string' && version !== current;
    } catch { /* Without network the game goes on as it was. */ }
    return found;
  };
}
