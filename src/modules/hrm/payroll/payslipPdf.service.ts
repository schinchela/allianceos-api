import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

export class PayslipPdfService {
  async generatePayslipPdf(payslip: any): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();

    const page = pdf.addPage([595, 842]);

    const { width, height } = page.getSize();

    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

    page.drawText("PAYSLIP", {
      x: 50,
      y: height - 60,
      size: 22,
      font: bold,
      color: rgb(0, 0, 0),
    });

    page.drawText(`Employee: ${payslip.employee_name || ""}`, {
      x: 50,
      y: height - 110,
      size: 12,
      font,
    });

    page.drawText(`Payroll Period: ${payslip.period_name || ""}`, {
      x: 50,
      y: height - 130,
      size: 12,
      font,
    });

    page.drawText(`Gross Salary: ₹${payslip.gross_salary || 0}`, {
      x: 50,
      y: height - 170,
      size: 12,
      font,
    });

    page.drawText(`Total Deductions: ₹${payslip.total_deductions || 0}`, {
      x: 50,
      y: height - 190,
      size: 12,
      font,
    });

    page.drawText(`Net Salary: ₹${payslip.net_salary || 0}`, {
      x: 50,
      y: height - 210,
      size: 14,
      font: bold,
    });

    page.drawText(
      "This is a system generated payslip.",
      {
        x: 50,
        y: 60,
        size: 10,
        font,
      }
    );

    return await pdf.save();
  }
}