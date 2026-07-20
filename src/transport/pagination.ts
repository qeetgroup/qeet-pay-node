/**
 * Walks offset-paginated pages lazily, yielding one item at a time via an async
 * generator. Errors propagate as normal thrown/rejected exceptions instead of a
 * `(zero, err)` pair, since that's the idiomatic way to signal failure from a
 * generator.
 *
 *   for await (const p of paginate((limit, offset) => client.payments.listPage({ limit, offset }), 50)) { ... }
 *
 * `fetchPage` returns a page's items for a given `(limit, offset)`. Paging stops
 * when a page comes back shorter than `pageSize` — the standard offset-pagination
 * end-of-collection signal. Most Qeet Pay list endpoints return the full
 * collection as a bare array, so this helper is only needed where a resource
 * exposes an explicit limit/offset page.
 */
export async function* paginate<T>(
  fetchPage: (limit: number, offset: number) => Promise<T[]>,
  pageSize: number,
  startOffset = 0,
): AsyncGenerator<T, void, void> {
  const size = pageSize > 0 ? pageSize : 50;
  let offset = startOffset < 0 ? 0 : startOffset;
  for (;;) {
    const page = await fetchPage(size, offset);
    for (const item of page) {
      yield item;
    }
    offset += page.length;
    if (page.length < size) return;
  }
}
