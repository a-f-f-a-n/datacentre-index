const FORMULA_PREFIX = /^[=+\-@\t\r]/;
const NUMERIC_LITERAL = /^[+-]?\d+(?:\.\d+)?$/;

function escapeCell(value: string | number | null | undefined): string {
  if (value == null) return '""';
  let text = String(value);
  if (
    typeof value === "string" &&
    FORMULA_PREFIX.test(text) &&
    !(NUMERIC_LITERAL.test(text.trim()) && Number.isFinite(Number(text)))
  ) {
    text = "'" + text;
  }
  return '"' + text.replaceAll('"', '""') + '"';
}

export function toCsv(rows: (string | number | null | undefined)[][]): string {
  return rows.map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

export function csvHref(rows: (string | number | null | undefined)[][]): string {
  return "data:text/csv;charset=utf-8," + encodeURIComponent(toCsv(rows));
}
