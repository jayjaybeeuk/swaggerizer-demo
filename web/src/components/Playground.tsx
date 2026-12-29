import { Badge, Button } from "@jayjaybeeuk/shadcn";
import { useState } from "react";
import { API_MODE, type ApiMode, getApiBaseUrl } from "../lib/api-mutator";

interface Experiment {
  title: string;
  shows: string;
  path: string;
  method?: string;
  headers?: Record<string, string>;
  body?: unknown;
  /** Needs the mock server: MSW has no request validation. */
  serverOnly?: boolean;
}

const SCENARIO = "X-Swaggerizer-Scenario";

const EXPERIMENTS: Experiment[] = [
  { title: "Force a 500", shows: "One-request override", path: "/products", headers: { [SCENARIO]: "500" } },
  { title: "Empty order book", shows: "Named example by header", path: "/orders", headers: { [SCENARIO]: "noOrders" } },
  { title: "Sold out", shows: "Scenario added from code", path: "/inventory/AUD-AUR-001", headers: { [SCENARIO]: "soldOut" } },
  { title: "Unknown SKU", shows: "Status the spec never declared", path: "/inventory/NOPE", headers: { [SCENARIO]: "unknownSku" } },
  { title: "Generated data", shows: "Body built from the schema", path: "/inventory/ANY", headers: { [SCENARIO]: "generated" } },
  { title: "Aliased prefix", shows: "aliases", path: "/warehouse/inventory" },
  { title: "Upstream health", shows: "Starts as Real API", path: "/test" },
  {
    title: "Break the contract",
    shows: "Enforced request validation",
    path: "/orders",
    method: "POST",
    body: { productId: 1, quantity: 99 },
    serverOnly: true,
  },
  {
    title: "Strict for one request",
    shows: "Validation header",
    path: "/products?limit=abc",
    headers: { "X-Swaggerizer-Validation": "enforce" },
    serverOnly: true,
  },
];

interface Outcome {
  status: number;
  ms: number;
  headers: [string, string][];
  body: string;
}

function toCurl({ path, method = "GET", headers = {}, body }: Experiment, base: string): string {
  const flags = Object.entries(headers).map(([name, value]) => ` -H '${name}: ${value}'`);
  if (body) flags.push(` -H 'Content-Type: application/json' -d '${JSON.stringify(body)}'`);
  return `curl -i -X ${method}${flags.join("")} '${base}${path}'`;
}

export function Playground({ mode }: { mode: ApiMode }) {
  const [selected, setSelected] = useState<Experiment | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const base = getApiBaseUrl(mode);

  async function run(experiment: Experiment) {
    setSelected(experiment);
    setOutcome(null);
    const startedAt = performance.now();
    try {
      const res = await fetch(`${base}${experiment.path}`, {
        method: experiment.method ?? "GET",
        headers: {
          ...(experiment.body ? { "Content-Type": "application/json" } : {}),
          ...experiment.headers,
        },
        body: experiment.body ? JSON.stringify(experiment.body) : undefined,
      });
      const text = await res.text();
      let body = text;
      try {
        body = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        // Not JSON: show it as it arrived.
      }
      setOutcome({
        status: res.status,
        ms: Math.round(performance.now() - startedAt),
        headers: [...res.headers].filter(([name]) => name.startsWith("x-swaggerizer")),
        body,
      });
    } catch (err) {
      setOutcome({ status: 0, ms: 0, headers: [], body: String(err) });
    }
  }

  if (mode === API_MODE.online) {
    return (
      <p className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        The playground exercises Swaggerizer, so switch to an offline mode.
      </p>
    );
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
      <div className="space-y-2">
        {EXPERIMENTS.map((experiment) => (
          <Button
            key={experiment.title}
            variant={selected === experiment ? "default" : "outline"}
            className="h-auto w-full flex-col items-start py-2"
            disabled={experiment.serverOnly && mode !== API_MODE.offline}
            onClick={() => run(experiment)}
          >
            <span className="text-sm">{experiment.title}</span>
            <span className="text-xs opacity-70">
              {experiment.shows}
              {experiment.serverOnly ? " · server only" : ""}
            </span>
          </Button>
        ))}
      </div>

      <div className="min-w-0 space-y-3 rounded-lg border bg-card p-4">
        {!selected && (
          <p className="text-sm text-muted-foreground">
            Pick an experiment to send one request. Nobody else using the mock is affected.
          </p>
        )}
        {selected && (
          <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">{toCurl(selected, getApiBaseUrl(API_MODE.offline))}</pre>
        )}
        {selected && mode === API_MODE.msw && (
          <p className="text-xs text-muted-foreground">
            The curl command needs the mock server (<code>npm run api:serve</code>); browser mocks
            cannot be reached from a shell.
          </p>
        )}
        {outcome && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={outcome.status >= 200 && outcome.status < 300 ? "default" : "destructive"}>
                HTTP {outcome.status}
              </Badge>
              <span className="text-xs text-muted-foreground">{outcome.ms}ms</span>
              {outcome.headers.map(([name, value]) => (
                <Badge key={name} variant="outline" className="font-mono text-[11px]">
                  {name}: {value}
                </Badge>
              ))}
            </div>
            <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs">{outcome.body}</pre>
          </>
        )}
      </div>
    </div>
  );
}
