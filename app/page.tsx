"use client";
import { useState } from "react";
import {
  Box,
  Button,
  Card,
  Code,
  Container,
  Flex,
  Heading,
  Progress,
  Text,
  TextField,
} from "@radix-ui/themes";

type Lang = "ts" | "go";
interface Result {
  wallMs: number;
  serverMs: number[];
}

interface Run {
  id: number;
  parallel: number;
  n: number;
  ts: Result;
  go: Result;
}

const LANGS = {
  ts: { name: "TypeScript", color: "blue" },
  go: { name: "Go", color: "cyan" },
} as const;

const int = new Intl.NumberFormat("en-US");

async function bench(lang: Lang, parallel: number, n: number): Promise<Result> {
  const t0 = performance.now();
  const results = await Promise.all(
    Array.from({ length: parallel }, () =>
      fetch(`/api/${lang}/primes?n=${n}&r=${Math.random()}`, {
        cache: "no-store",
      }).then((r) => r.json()),
    ),
  );
  return {
    wallMs: performance.now() - t0,
    serverMs: results.map((r) => r.ms as number),
  };
}

function RunCard({ run }: { run: Run }) {
  const max = Math.max(run.ts.wallMs, run.go.wallMs);
  return (
    <Card size="3">
      <Flex justify="between" align="center" mb="4">
        <Text weight="bold">
          {run.parallel === 1 ? "1 request" : `${run.parallel} requests in parallel`}{" "}
          <Text color="gray" weight="regular" size="2">
            · n = {int.format(run.n)}
          </Text>
        </Text>
        <Flex align="baseline" gap="2">
          <Text size="1" color="gray">
            Go speedup
          </Text>
          <Text size="5" weight="bold" color="cyan" style={{ fontVariantNumeric: "tabular-nums" }}>
            {(run.ts.wallMs / run.go.wallMs).toFixed(1)}×
          </Text>
        </Flex>
      </Flex>
      <Flex direction="column" gap="3">
        {(["ts", "go"] as const).map((lang) => (
          <Box key={lang}>
            <Flex align="center" gap="3">
              <Text size="2" weight="medium" color={LANGS[lang].color} style={{ width: 90 }}>
                {LANGS[lang].name}
              </Text>
              <Progress value={(run[lang].wallMs / max) * 100} color={LANGS[lang].color} size="3" />
              <Text
                size="2"
                weight="bold"
                align="right"
                style={{ width: 80, fontVariantNumeric: "tabular-nums" }}
              >
                {int.format(Math.round(run[lang].wallMs))} ms
              </Text>
            </Flex>
            {run.parallel > 1 && (
              <Text as="p" size="1" color="gray" ml="9" mt="1">
                per request: {run[lang].serverMs.map((v) => Math.round(v)).join(" · ")} ms
              </Text>
            )}
          </Box>
        ))}
      </Flex>
    </Card>
  );
}

export default function Page() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState(2_000_000);

  async function run(parallel: number) {
    setBusy(true);
    const ts = await bench("ts", parallel, n);
    const go = await bench("go", parallel, n);
    setRuns((prev) => [{ id: Date.now(), parallel, n, ts, go }, ...prev]);
    setBusy(false);
  }

  return (
    <Container size="2" px="5" py="9">
      <Heading size="8" mb="2">
        <Code size="8" color="blue" variant="ghost">
          route.ts
        </Code>{" "}
        vs{" "}
        <Code size="8" color="cyan" variant="ghost">
          route.go
        </Code>
      </Heading>
      <Text as="p" color="gray" mb="6">
        Both routes count primes below <i>n</i> by trial division. Same algorithm, same Next.js app,
        different language.
      </Text>

      <Card size="2" mb="5">
        <Flex align="center" gap="3" wrap="wrap">
          <Text as="label" size="2" color="gray">
            n
          </Text>
          <TextField.Root
            type="number"
            value={n}
            step={500_000}
            min={1000}
            onChange={(e) => setN(Number(e.target.value))}
            style={{ width: 140 }}
          />
          <Box flexGrow="1" />
          <Button loading={busy} onClick={() => run(1)}>
            Run 1 request
          </Button>
          <Button loading={busy} onClick={() => run(8)}>
            Run 8 in parallel
          </Button>
          <Button
            variant="soft"
            color="gray"
            disabled={busy || !runs.length}
            onClick={() => setRuns([])}
          >
            Clear
          </Button>
        </Flex>
      </Card>

      <Flex direction="column" gap="4">
        {runs.length === 0 && (
          <Card variant="ghost">
            <Text color="gray" align="center" as="p">
              Run a benchmark to compare.
            </Text>
          </Card>
        )}
        {runs.map((r) => (
          <RunCard key={r.id} run={r} />
        ))}
      </Flex>

      <Text as="p" size="2" color="gray" mt="6">
        Watch the parallel run: Node handles each TypeScript request on one thread, so they queue
        up. Go runs them on goroutines across all CPU cores.
      </Text>
    </Container>
  );
}
