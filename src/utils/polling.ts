const INTERVAL = 100;
const TIMEOUT = 3000;

export class PollingTimeoutError extends Error {
  constructor() {
    super("Polling timed out");
    this.name = "PollingTimeoutError";
  }
}

/**
 * condition이 값을 반환할 때까지 100ms 간격으로 폴링. 첫 확인은 즉시 실행
 *
 * @throws {PollingTimeoutError} 3초 안에 값이 나오지 않을 때
 */
export async function pollUntil<T>(
  condition: () => T | null | undefined
): Promise<NonNullable<T>> {
  const deadline = Date.now() + TIMEOUT;

  while (Date.now() < deadline) {
    const value = condition();
    if (value != null) return value;

    await new Promise((resolve) => setTimeout(resolve, INTERVAL));
  }

  throw new PollingTimeoutError();
}
