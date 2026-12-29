// Scenario overlays: named responses added from code to a spec that has no examples.
import type { ScenarioOverlays } from "swaggerizer/config";

export const inventoryScenarios: ScenarioOverlays = {
  getStockLevel: {
    inStock: { status: 200, body: { sku: "AUD-AUR-001", warehouse: "north", onHand: 42, reserved: 4 } },
    soldOut: {
      status: 200,
      body: { sku: "AUD-AUR-001", warehouse: "north", onHand: 0, reserved: 0 },
      summary: "Nothing left on the shelf",
    },
    // A status the spec doesn't declare is added as a new response.
    unknownSku: { status: 404, body: { message: "Unknown SKU." } },
  },
};
