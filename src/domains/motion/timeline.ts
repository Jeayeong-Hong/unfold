export const linear = (value: number) => value;
export const ease = (value: number) => value * value * (3 - 2 * value);
export const clamp = (value: number) => Math.max(0, Math.min(1, value));

export const animate = (
  duration: number,
  frame: (progress: number) => void,
  signal: AbortSignal,
): Promise<void> =>
  new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(signal.reason);
      return;
    }
    let handle = 0;
    const start = performance.now();
    const abort = () => {
      cancelAnimationFrame(handle);
      reject(signal.reason);
    };
    signal.addEventListener("abort", abort, { once: true });

    const tick = (time: number) => {
      const progress = clamp((time - start) / duration);
      try {
        frame(progress);
        if (progress < 1) {
          handle = requestAnimationFrame(tick);
          return;
        }
        signal.removeEventListener("abort", abort);
        resolve();
      } catch (error) {
        signal.removeEventListener("abort", abort);
        reject(error);
      }
    };

    handle = requestAnimationFrame(tick);
  });

export const paint = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
