import { AgGridUtils } from "@jayjaybeeuk/ag-grid-utils";
import { deepMerge } from "@jayjaybeeuk/deep-merge";
import { formatCurrency, formatNumber } from "@jayjaybeeuk/number";
import { AllCommunityModule, type ColDef, ModuleRegistry } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useMemo } from "react";
import type { Product } from "../api/products/model";

ModuleRegistry.registerModules([AllCommunityModule]);

interface ProductGridProps {
  products: Product[];
  darkMode: boolean;
  onSelect: (product: Product) => void;
}

export function ProductGrid({ products, darkMode, onSelect }: ProductGridProps) {
  const columnDefs = useMemo<ColDef<Product>[]>(
    () => [
      {
        field: "id",
        headerName: "ID",
        width: 72,
        minWidth: 64,
        sortable: true,
      },
      {
        field: "title",
        headerName: "Product",
        flex: 2,
        minWidth: 220,
        sortable: true,
        filter: true,
      },
      {
        field: "brand",
        headerName: "Brand",
        flex: 1,
        minWidth: 130,
        valueFormatter: (p) => p.value || "—",
      },
      {
        field: "category",
        headerName: "Category",
        flex: 1,
        minWidth: 140,
        valueFormatter: (p) =>
          typeof p.value === "string"
            ? p.value.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())
            : "—",
      },
      {
        field: "price",
        headerName: "Price",
        width: 115,
        minWidth: 105,
        sortable: true,
        type: "rightAligned",
        valueFormatter: (p) =>
          typeof p.value === "number" ? formatCurrency(p.value, "USD") : "—",
      },
      {
        field: "discountPercentage",
        headerName: "Discount",
        width: 105,
        minWidth: 95,
        type: "rightAligned",
        valueFormatter: (p) =>
          typeof p.value === "number" && p.value > 0
            ? `-${formatNumber(p.value, "USD", { maximumFractionDigits: 1 })}%`
            : "—",
      },
      {
        field: "rating",
        headerName: "Rating",
        width: 95,
        minWidth: 88,
        sortable: true,
        type: "rightAligned",
        valueFormatter: (p) =>
          typeof p.value === "number"
            ? `${formatNumber(p.value, "USD", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} ★`
            : "—",
      },
      {
        field: "stock",
        headerName: "Stock",
        width: 90,
        minWidth: 82,
        sortable: true,
        type: "rightAligned",
        valueFormatter: (p) =>
          typeof p.value === "number" ? formatNumber(p.value, "USD") : "—",
      },
      {
        field: "availabilityStatus",
        headerName: "Status",
        width: 130,
        minWidth: 115,
        valueFormatter: (p) => p.value || ((p.data?.stock ?? 0) > 0 ? "In Stock" : "Out of Stock"),
      },
    ],
    []
  );

  const gridConfig = useMemo(() => {
    const baseOptions = AgGridUtils.createOptions(
      {
        pagination: true,
        paginationPageSize: 10,
        paginationPageSizeSelector: [10, 20, 50],
        rowSelection: { mode: "singleRow", checkboxes: false },
      },
      darkMode
        ? {
            backgroundColor: "#18181b",
            foregroundColor: "#f4f4f5",
            headerBackgroundColor: "#27272a",
            headerTextColor: "#fafafa",
            borderColor: "#3f3f46",
            oddRowBackgroundColor: "#1f1f23",
          }
        : undefined
    );

    return deepMerge(baseOptions, {
      defaultColDef: {
        resizable: true,
        sortable: true,
      },
    });
  }, [darkMode]);

  return (
    <div className="w-full overflow-hidden rounded-lg border bg-card">
      <div style={{ height: 480, width: "100%" }}>
        <AgGridReact<Product>
          rowData={products}
          columnDefs={columnDefs}
          theme={gridConfig.theme}
          defaultColDef={gridConfig.defaultColDef as ColDef<Product>}
          pagination={gridConfig.pagination}
          paginationPageSize={gridConfig.paginationPageSize}
          paginationPageSizeSelector={gridConfig.paginationPageSizeSelector}
          onRowClicked={(e) => {
            if (e.data) onSelect(e.data);
          }}
        />
      </div>
    </div>
  );
}
