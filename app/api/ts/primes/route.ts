// Counts primes below n by trial division: deliberately CPU-bound.
export function GET(req: Request) {
  const n = Number(new URL(req.url).searchParams.get("n") ?? 2_000_000);
  const start = performance.now();
  let count = 0;
  for (let i = 2; i < n; i++) {
    let prime = true;
    for (let d = 2; d * d <= i; d++) {
      if (i % d === 0) {
        prime = false;
        break;
      }
    }
    if (prime) count++;
  }
  return Response.json({
    lang: "typescript",
    n,
    count,
    ms: performance.now() - start,
  });
}
