import type {
  SalesInvoiceDocument,
} from "./salesInvoiceDocument.types";

function escapePdfText(
  value: string,
): string {
  return value
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)")
    .replace(/[^\x20-\x7E]/g, "?");
}

function textWidth(
  value: string,
  fontSize: number,
): number {
  return value.length *
    fontSize *
    0.52;
}

function wrap(
  value: string,
  maxCharacters: number,
): string[] {
  const words =
    value.trim().split(/\s+/);

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next =
      current
        ? `${current} ${word}`
        : word;

    if (
      next.length > maxCharacters &&
      current
    ) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines.length
    ? lines
    : [""];
}

function jsonText(
  value: Record<string, unknown> | null,
): string {
  if (!value) {
    return "";
  }

  return Object.values(value)
    .filter(
      (item) =>
        typeof item === "string" &&
        item.trim(),
    )
    .join(", ");
}

function money(
  value: number,
  currencyCode: string,
): string {
  return `${currencyCode} ${Number(value || 0).toFixed(2)}`;
}

class PdfPage {
  private readonly commands: string[] = [];

  public text(
    value: string,
    x: number,
    y: number,
    size = 10,
    bold = false,
  ): void {
    this.commands.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf ${x} ${y} Td (${escapePdfText(value)}) Tj ET`,
    );
  }

  public rightText(
    value: string,
    right: number,
    y: number,
    size = 10,
    bold = false,
  ): void {
    this.text(
      value,
      Math.max(
        36,
        right - textWidth(value, size),
      ),
      y,
      size,
      bold,
    );
  }

  public line(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): void {
    this.commands.push(
      `${x1} ${y1} m ${x2} ${y2} l S`,
    );
  }

  public rectangle(
    x: number,
    y: number,
    width: number,
    height: number,
  ): void {
    this.commands.push(
      `${x} ${y} ${width} ${height} re S`,
    );
  }

  public stream(): string {
    return this.commands.join("\n");
  }
}

export class SalesInvoicePdfService {
  public render(
    document: SalesInvoiceDocument,
  ): Uint8Array {
    const pages: PdfPage[] = [];
    let page = new PdfPage();
    pages.push(page);

    const left = 40;
    const right = 555;
    let y = 800;

    const newPage = (): void => {
      page = new PdfPage();
      pages.push(page);
      y = 800;
      page.text(
        document.seller.legalName ??
        document.seller.organizationName,
        left,
        y,
        11,
        true,
      );
      page.rightText(
        document.invoiceNumber,
        right,
        y,
        10,
        true,
      );
      y -= 24;
    };

    const ensureSpace = (
      required: number,
    ): void => {
      if (y - required < 55) {
        newPage();
      }
    };

    page.text(
      document.seller.legalName ??
      document.seller.organizationName,
      left,
      y,
      18,
      true,
    );

    page.rightText(
      "TAX INVOICE",
      right,
      y,
      18,
      true,
    );

    y -= 22;

    if (document.seller.tradeName) {
      page.text(
        document.seller.tradeName,
        left,
        y,
        10,
      );
    }

    page.rightText(
      document.invoiceNumber,
      right,
      y,
      11,
      true,
    );

    y -= 15;

    const sellerAddress =
      jsonText(document.seller.address);

    for (
      const line of wrap(
        sellerAddress,
        72,
      ).slice(0, 3)
    ) {
      page.text(
        line,
        left,
        y,
        9,
      );
      y -= 12;
    }

    page.rightText(
      `Date: ${document.invoiceDate}`,
      right,
      y + 24,
      9,
    );

    if (document.referenceNumber) {
      page.rightText(
        `Reference: ${document.referenceNumber}`,
        right,
        y + 10,
        9,
      );
    }

    const taxRegistration =
      jsonText(
        document.seller.taxRegistration,
      );

    if (taxRegistration) {
      page.text(
        `Tax registration: ${taxRegistration}`,
        left,
        y,
        9,
      );
      y -= 13;
    }

    if (document.seller.pan) {
      page.text(
        `PAN: ${document.seller.pan}`,
        left,
        y,
        9,
      );
      y -= 13;
    }

    y -= 8;
    page.line(left, y, right, y);
    y -= 22;

    page.text(
      "Bill To",
      left,
      y,
      10,
      true,
    );

    y -= 16;

    page.text(
      document.customer.legalName ??
      document.customer.displayName,
      left,
      y,
      12,
      true,
    );

    y -= 14;

    if (document.customer.code) {
      page.text(
        `Party code: ${document.customer.code}`,
        left,
        y,
        9,
      );
      y -= 12;
    }

    y -= 10;

    const col = {
      no: left,
      description: 70,
      hsn: 285,
      quantity: 350,
      rate: 410,
      tax: 470,
      total: right,
    };

    page.line(left, y, right, y);
    y -= 16;

    page.text("#", col.no, y, 9, true);
    page.text(
      "Description",
      col.description,
      y,
      9,
      true,
    );
    page.text(
      "HSN/SAC",
      col.hsn,
      y,
      9,
      true,
    );
    page.rightText(
      "Qty",
      col.quantity + 24,
      y,
      9,
      true,
    );
    page.rightText(
      "Rate",
      col.rate + 38,
      y,
      9,
      true,
    );
    page.rightText(
      "Tax",
      col.tax + 30,
      y,
      9,
      true,
    );
    page.rightText(
      "Total",
      col.total,
      y,
      9,
      true,
    );

    y -= 10;
    page.line(left, y, right, y);
    y -= 18;

    for (const line of document.lines) {
      const descriptionLines =
        wrap(
          line.description,
          34,
        );

      const rowHeight =
        Math.max(
          28,
          descriptionLines.length * 12 + 8,
        );

      ensureSpace(rowHeight + 10);

      page.text(
        String(line.lineNumber),
        col.no,
        y,
        9,
      );

      descriptionLines.forEach(
        (description, index) => {
          page.text(
            description,
            col.description,
            y - index * 12,
            9,
          );
        },
      );

      page.text(
        line.hsnSacCode ?? "-",
        col.hsn,
        y,
        8,
      );

      page.rightText(
        line.quantity.toFixed(2),
        col.quantity + 24,
        y,
        8,
      );

      page.rightText(
        line.rate.toFixed(2),
        col.rate + 38,
        y,
        8,
      );

      page.rightText(
        line.taxAmount.toFixed(2),
        col.tax + 30,
        y,
        8,
      );

      page.rightText(
        line.grossAmount.toFixed(2),
        col.total,
        y,
        8,
        true,
      );

      y -= rowHeight;
      page.line(left, y + 6, right, y + 6);
      y -= 4;
    }

    ensureSpace(145);

    y -= 4;

    page.rightText(
      `Taxable amount: ${money(document.totals.taxableAmount, document.totals.currencyCode)}`,
      right,
      y,
      10,
    );

    y -= 16;

    page.rightText(
      `Tax amount: ${money(document.totals.taxAmount, document.totals.currencyCode)}`,
      right,
      y,
      10,
    );

    y -= 18;

    page.rightText(
      `Invoice total: ${money(document.totals.invoiceAmount, document.totals.currencyCode)}`,
      right,
      y,
      12,
      true,
    );

    y -= 28;

    page.text(
      "Amount in words",
      left,
      y,
      9,
      true,
    );

    y -= 14;

    for (
      const line of wrap(
        document.totals.amountInWords,
        76,
      )
    ) {
      page.text(
        line,
        left,
        y,
        9,
      );
      y -= 12;
    }

    const bank =
      jsonText(
        document.seller.remittanceBank,
      );

    if (bank) {
      y -= 8;
      page.text(
        "Remittance details",
        left,
        y,
        9,
        true,
      );
      y -= 14;

      for (
        const line of wrap(bank, 76)
      ) {
        page.text(
          line,
          left,
          y,
          9,
        );
        y -= 12;
      }
    }

    if (document.narration) {
      y -= 8;
      page.text(
        "Notes",
        left,
        y,
        9,
        true,
      );
      y -= 14;

      for (
        const line of wrap(
          document.narration,
          76,
        )
      ) {
        page.text(
          line,
          left,
          y,
          9,
        );
        y -= 12;
      }
    }

    ensureSpace(75);

    y -= 10;
    page.line(left, y, right, y);
    y -= 18;

    if (document.seller.invoiceFooter) {
      for (
        const line of wrap(
          document.seller.invoiceFooter,
          80,
        ).slice(0, 3)
      ) {
        page.text(
          line,
          left,
          y,
          8,
        );
        y -= 11;
      }
    }

    page.rightText(
      `For ${document.seller.legalName ?? document.seller.organizationName}`,
      right,
      y,
      9,
      true,
    );

    y -= 38;

    page.rightText(
      "Authorised Signatory",
      right,
      y,
      9,
      true,
    );

    return this.buildPdf(
      pages.map(
        (item) => item.stream(),
      ),
    );
  }

  private buildPdf(
    streams: string[],
  ): Uint8Array {
    const objects: string[] = [];
    const pageIds: number[] = [];

    objects.push("");
    objects.push("");

    const fontRegularId =
      objects.push(
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      );

    const fontBoldId =
      objects.push(
        "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
      );

    for (const stream of streams) {
      const contentId =
        objects.push(
          `<< /Length ${new TextEncoder().encode(stream).length} >>\nstream\n${stream}\nendstream`,
        );

      const pageId =
        objects.push(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
        );

      pageIds.push(pageId);
    }

    objects[1] =
      `<< /Type /Catalog /Pages 2 0 R >>`;

    objects[2] =
      `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];

    for (
      let index = 1;
      index < objects.length;
      index += 1
    ) {
      offsets[index] =
        new TextEncoder().encode(pdf).length;

      pdf +=
        `${index} 0 obj\n${objects[index]}\nendobj\n`;
    }

    const xrefOffset =
      new TextEncoder().encode(pdf).length;

    pdf +=
      `xref\n0 ${objects.length}\n`;

    pdf +=
      "0000000000 65535 f \n";

    for (
      let index = 1;
      index < objects.length;
      index += 1
    ) {
      pdf +=
        `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
    }

    pdf +=
      `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

    return new TextEncoder().encode(pdf);
  }
}
