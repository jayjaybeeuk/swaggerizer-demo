import {
  Badge,
  Button,
  IndicatorCard,
  IndicatorStatus,
} from "@jayjaybeeuk/shadcn";
import {
  Cloud,
  ExternalLink,
  FlaskConical,
  RotateCcw,
  Server,
  SlidersHorizontal,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  API_MODE,
  type ApiMode,
  getApiBaseUrl,
  getLastResponseMeta,
  SWAGGERIZER_ADMIN_URL,
  subscribeResponseMeta,
} from "../lib/api-mutator";
import {
  getDebugMenu,
  getMswMocks,
  isAdminSyncEnabled,
  setAdminSync,
} from "../lib/msw-runtime";

interface ModeBannerProps {
  mode: ApiMode;
  onModeChange: (mode: ApiMode) => void;
  onRefresh: () => void;
}

const QUICK_SCENARIOS = [
  { id: "catalog", label: "Default Catalog", code: "200", example: "catalog", mode: "mock" as const, delay: 0 },
  { id: "flashSale", label: "Flash Sale", code: "200", example: "flashSale", mode: "mock" as const, delay: 0 },
  { id: "lowStockAlert", label: "Low Stock", code: "200", example: "lowStockAlert", mode: "mock" as const, delay: 0 },
  { id: "emptyCatalog", label: "Empty (0 items)", code: "200", example: "emptyCatalog", mode: "mock" as const, delay: 0 },
  { id: "500", label: "500 Error", code: "500", example: undefined, mode: "mock" as const, delay: 0 },
  { id: "slow", label: "Slow (2s)", code: "200", example: "catalog", mode: "mock" as const, delay: 2000 },
  { id: "proxy", label: "Proxy → Real API", code: undefined, example: undefined, mode: "proxy" as const, delay: 0 },
];

export function ModeBanner({ mode, onModeChange, onRefresh }: ModeBannerProps) {
  const [meta, setMeta] = useState(() => getLastResponseMeta());
  const [switchingScenario, setSwitchingScenario] = useState<string | null>(null);

  useEffect(() => {
    return subscribeResponseMeta(() => {
      setMeta(getLastResponseMeta());
    });
  }, []);

  async function applyScenario(scenario: (typeof QUICK_SCENARIOS)[number]) {
    setSwitchingScenario(scenario.id);
    try {
      if (mode === API_MODE.msw) {
        const mocks = getMswMocks();
        if (!mocks) {
          toast.error("MSW runtime is not active.");
          return;
        }
        if (scenario.id === "catalog") {
          await mocks.reset({ method: "get", route: "/products" });
        } else {
          await mocks.select({
            method: "get",
            route: "/products",
            mode: scenario.mode,
            code: scenario.code,
            example: scenario.example,
            delay: scenario.delay,
          });
        }
        toast.success(`MSW scenario switched → ${scenario.label}`);
        onRefresh();
      } else if (mode === API_MODE.offline) {
        const url =
          scenario.id === "catalog"
            ? `${SWAGGERIZER_ADMIN_URL}/api/reset`
            : `${SWAGGERIZER_ADMIN_URL}/api/select`;
        const payload =
          scenario.id === "catalog"
            ? { method: "get", route: "/products" }
            : {
                method: "get",
                route: "/products",
                mode: scenario.mode,
                delay: scenario.delay,
                ...(scenario.code ? { code: scenario.code } : {}),
                ...(scenario.example ? { example: scenario.example } : {}),
              };
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          throw new Error(`Admin API returned HTTP ${res.status}`);
        }
        toast.success(`Swaggerizer server switched → ${scenario.label}`);
        onRefresh();
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Could not switch scenario. Is `npm run api:serve` running on port 8080?"
      );
    } finally {
      setSwitchingScenario(null);
    }
  }

  const modeDescription =
    mode === API_MODE.online
      ? `Live online requests sent directly to ${getApiBaseUrl(API_MODE.online)} (no local server or MSW required).`
      : mode === API_MODE.offline
        ? `Offline mode pointing to separate local Swaggerizer API server at ${getApiBaseUrl(API_MODE.offline)}.`
        : "100% offline in-browser mode using Swaggerizer-generated MSW handlers & the floating Debug Menu.";

  return (
    <IndicatorCard
      title="Swaggerizer API Connection"
      description={modeDescription}
      indicator={
        mode === API_MODE.online
          ? "Online API"
          : mode === API_MODE.offline
            ? "Offline · localhost:8080"
            : "Offline · Browser MSW"
      }
      indicatorVariant={mode === API_MODE.online ? "default" : "secondary"}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={mode === API_MODE.offline ? "default" : "outline"}
              onClick={() => onModeChange(API_MODE.offline)}
            >
              <Server className="mr-1.5 size-3.5" />
              Offline (localhost:8080)
            </Button>
            <Button
              size="sm"
              variant={mode === API_MODE.msw ? "default" : "outline"}
              onClick={() => onModeChange(API_MODE.msw)}
            >
              <FlaskConical className="mr-1.5 size-3.5" />
              Offline (Browser MSW)
            </Button>
            <Button
              size="sm"
              variant={mode === API_MODE.online ? "default" : "outline"}
              onClick={() => onModeChange(API_MODE.online)}
            >
              <Cloud className="mr-1.5 size-3.5" />
              Online (DummyJSON)
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === API_MODE.offline && (
              <Button size="sm" variant="secondary" asChild>
                <a
                  href={`${SWAGGERIZER_ADMIN_URL}/`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Swaggerizer Admin UI
                  <ExternalLink className="ml-1.5 size-3.5" />
                </a>
              </Button>
            )}
            {mode === API_MODE.msw && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => getDebugMenu()?.toggle()}
              >
                <SlidersHorizontal className="mr-1.5 size-3.5" />
                Toggle Debug Menu (Alt+Shift+S)
              </Button>
            )}
            {mode === API_MODE.msw && (
              <Button size="sm" variant="outline" onClick={() => setAdminSync(!isAdminSyncEnabled())}>
                {isAdminSyncEnabled() ? "Stop following Admin page" : "Follow Admin page"}
              </Button>
            )}
          </div>
        </div>

        {mode !== API_MODE.online && (
          <div className="flex flex-wrap items-center gap-2 rounded-md border bg-muted/30 px-3 py-2.5">
            <span className="mr-1 text-xs font-medium text-muted-foreground">
              Switch <code>GET /products</code> scenario:
            </span>
            {QUICK_SCENARIOS.map((sc) => (
              <Button
                key={sc.id}
                size="sm"
                variant="outline"
                disabled={switchingScenario !== null}
                onClick={() => applyScenario(sc)}
                className="h-7 text-xs"
              >
                {sc.id === "catalog" && <RotateCcw className="mr-1 size-3" />}
                {sc.label}
              </Button>
            ))}
          </div>
        )}

        {meta && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
            <IndicatorStatus
              status={meta.status >= 200 && meta.status < 300 ? "success" : "error"}
              label={`Last response: HTTP ${meta.status} (${meta.durationMs}ms)`}
            />
            <span className="truncate font-mono">{meta.url}</span>
            {meta.scenarioHeader && (
              <Badge variant="outline" className="font-mono text-[11px]">
                X-Swaggerizer-Scenario: {meta.scenarioHeader}
              </Badge>
            )}
            {meta.proxiedHeader && (
              <Badge variant="secondary" className="font-mono text-[11px]">
                Proxied → {meta.proxiedHeader}
              </Badge>
            )}
            {meta.validationHeader && (
              <Badge variant="destructive" className="font-mono text-[11px]">
                Validation: {meta.validationHeader}
              </Badge>
            )}
          </div>
        )}
      </div>
    </IndicatorCard>
  );
}
