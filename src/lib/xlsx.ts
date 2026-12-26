import "server-only";
import writeXlsxFile, { type Row } from "write-excel-file/node";

export const MONEY = "#,##0.00";
export const bold = (value: string) => ({ value, fontWeight: "bold" as const });

// Sends sheet rows as an .xlsx download.
export async function xlsxResponse(rows: Row[], sheet: string, fileName: string, widths: number[]) {
  const buf = await writeXlsxFile(rows, { sheet, columns: widths.map((width) => ({ width })), stickyRowsCount: 1 }).toBuffer();
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
