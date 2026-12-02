/**
 * Run `task` on every item, `limit` at a time, reporting progress.
 * Resolves to how many succeeded (a failed item is counted, not thrown).
 */
export async function runAll<T>(
  items: T[],
  task: (item: T) => Promise<unknown>,
  onProgress: (done: number, total: number) => void,
  limit = 6,
): Promise<number> {
  let next = 0
  let done = 0
  let ok = 0
  const worker = async () => {
    while (next < items.length) {
      const item = items[next++]
      try { await task(item); ok++ } catch { /* counted by the caller */ }
      onProgress(++done, items.length)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return ok
}
