import { column } from "@jayjaybeeuk/highcharts-utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@jayjaybeeuk/shadcn";
import Highcharts from "highcharts";
import HighchartsReact from "highcharts-react-official";
import { useMemo } from "react";
import type { Product } from "../api/products/model";

interface CategoryAnalyticsChartProps {
  products: Product[];
  darkMode: boolean;
}

export function CategoryAnalyticsChart({ products, darkMode }: CategoryAnalyticsChartProps) {
  const summary = useMemo(() => {
    const byCategory = new Map<
      string,
      { count: number; totalPrice: number; totalStock: number; inventoryValue: number }
    >();

    for (const p of products) {
      const key = p.category || "uncategorized";
      const existing = byCategory.get(key) ?? {
        count: 0,
        totalPrice: 0,
        totalStock: 0,
        inventoryValue: 0,
      };
      existing.count += 1;
      existing.totalPrice += p.price;
      existing.totalStock += p.stock ?? 0;
      existing.inventoryValue += p.price * (p.stock ?? 0);
      byCategory.set(key, existing);
    }

    const categories = Array.from(byCategory.keys()).sort();
    return {
      labels: categories.map((c) =>
        c.replace(/-/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase())
      ),
      avgPrices: categories.map((c) => {
        const entry = byCategory.get(c)!;
        return Math.round((entry.totalPrice / entry.count) * 100) / 100;
      }),
      stockCounts: categories.map((c) => byCategory.get(c)!.totalStock),
    };
  }, [products]);

  const textColor = darkMode ? "#e4e4e7" : "#27272a";
  const gridColor = darkMode ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)";

  const avgPriceOptions = useMemo(
    () =>
      column.default.createOptions(
        {
          chart: {
            backgroundColor: "transparent",
            height: 300,
            marginLeft: 78,
          },
          title: { text: undefined },
          xAxis: {
            categories: summary.labels,
            labels: { style: { color: textColor } },
          },
          yAxis: {
            title: { text: "Avg Price ($)", margin: 14, style: { color: textColor } },
            labels: { style: { color: textColor } },
            gridLineColor: gridColor,
          },
          series: [
            {
              type: "column",
              name: "Average Price",
              data: summary.avgPrices,
              color: "#2563eb",
            },
          ],
          credits: { enabled: false },
        },
        { formatType: "currency-0dp", axis: "y", currencySymbol: "$" }
      ),
    [summary, textColor, gridColor]
  );

  const stockOptions = useMemo(
    () =>
      column.default.createOptions(
        {
          chart: {
            backgroundColor: "transparent",
            height: 300,
            marginLeft: 68,
          },
          title: { text: undefined },
          xAxis: {
            categories: summary.labels,
            labels: { style: { color: textColor } },
          },
          yAxis: {
            title: { text: "Units in Stock", margin: 14, style: { color: textColor } },
            labels: { style: { color: textColor } },
            gridLineColor: gridColor,
          },
          series: [
            {
              type: "column",
              name: "Units in Stock",
              data: summary.stockCounts,
              color: "#16a34a",
            },
          ],
          credits: { enabled: false },
        },
        { formatType: "number-0dp", axis: "y" }
      ),
    [summary, textColor, gridColor]
  );

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Average Price by Category</CardTitle>
          <CardDescription>
            Built with <code>@jayjaybeeuk/highcharts-utils</code> from live API results
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HighchartsReact highcharts={Highcharts} options={avgPriceOptions} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Inventory Units by Category</CardTitle>
          <CardDescription>
            Switch Swaggerizer scenarios (e.g. Low Stock / Flash Sale) to watch charts react live
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HighchartsReact highcharts={Highcharts} options={stockOptions} />
        </CardContent>
      </Card>
    </div>
  );
}
