/**
 * Runs async tasks one at a time, in call order. A failed task does not block later ones.
 * Used so storage writes and DNR updates never interleave.
 */
export function createSerialQueue() {
  let tail: Promise<unknown> = Promise.resolve();

  return function enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = tail.then(task, task);
    tail = run.catch(() => undefined);
    return run;
  };
}
