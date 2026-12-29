// Programmatic use: mount Swaggerizer inside your own server, and check contract drift from code.
import { createServer } from "node:http";
import {
  checkChanges,
  createSwaggerizerFromConfig,
  formatReport,
  loadConfig,
} from "swaggerizer";

const PORT = Number(process.env.PORT ?? 8090);
const swaggerizer = await createSwaggerizerFromConfig("swaggerizer.config.ts");

// Pass the config so include/exclude and scenarios are compared the way `generate` sees them.
const { config } = await loadConfig();
const { reports } = await checkChanges(undefined, config.output, config);
reports.forEach((report) => console.log(formatReport(report)));

createServer((req, res) => {
  swaggerizer.handler(req, res, () => {
    // Anything Swaggerizer hands back is yours to answer.
    res.writeHead(req.url === "/health" ? 200 : 404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ app: "host server", path: req.url }));
  });
}).listen(PORT, "localhost", () => // the admin API has no authentication
   console.log(`Embedded mock on http://localhost:${PORT}/swaggerizer/`));
