export type CsvCell =
  | string
  | number
  | boolean
  | null
  | undefined;

function escapeCsvCell(
  value: CsvCell,
): string {
  if (
    value === null ||
    value === undefined
  ) {
    return '""';
  }

  let text = String(value);

  // Prevent spreadsheet formula injection
  // from user-controlled text values.

  if (
    typeof value === 'string' &&
    /^[\s\uFEFF]*[=+\-@]/.test(text)
  ) {
    text = `'${text}`;
  }

  return `"${text.replace(
    /"/g,
    '""',
  )}"`;
}

export function exportCsv(
  filename: string,
  headers: string[],
  rows: CsvCell[][],
): void {
  const csvContent = [
    headers.map(escapeCsvCell).join(','),

    ...rows.map((row) =>
      row.map(escapeCsvCell).join(','),
    ),
  ].join('\r\n');

  const blob = new Blob(
    ['\uFEFF', csvContent],
    {
      type: 'text/csv;charset=utf-8;',
    },
  );

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement('a');

  const safeFilename =
    filename.replace(
      /[^a-zA-Z0-9._-]/g,
      '-',
    );

  link.href = url;

  link.download =
    safeFilename.endsWith('.csv')
      ? safeFilename
      : `${safeFilename}.csv`;

  document.body.appendChild(link);

  link.click();

  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}