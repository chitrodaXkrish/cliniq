import PDFDocument from "pdfkit";
import { getSession } from "@/lib/auth";
import { getPrescriptionSheet } from "@/lib/visits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fmtDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.clinicId || !session.userId) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { id } = await params;
  const sheet = await getPrescriptionSheet(
    { clinicId: session.clinicId, userId: session.userId },
    id,
  );
  if (!sheet) return new Response("Not found", { status: 404 });

  const doc = new PDFDocument({ size: "A4", margin: 48, info: { Title: `Prescription — ${sheet.patient.name}` } });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const finished = new Promise<Buffer>((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });

  const left = 48;
  const right = 547;
  const ink = "#15171a";
  const muted = "#59616e";

  doc.font("Helvetica-Bold").fontSize(17).fillColor(ink).text(sheet.clinic.name.toUpperCase(), left, 46);
  let y = doc.y + 3;
  if (sheet.clinic.doctor) {
    doc.font("Helvetica").fontSize(10).fillColor(ink).text(sheet.clinic.doctor, left, y);
    y = doc.y;
  }
  const contact = [sheet.clinic.address, sheet.clinic.phone, sheet.clinic.email].filter(Boolean).join("  ·  ");
  if (contact) {
    doc.font("Helvetica").fontSize(8).fillColor(muted).text(contact, left, y, { width: 320 });
    y = doc.y;
  }
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(ink)
    .text(fmtDate(sheet.visitedAt), right - 120, 48, { width: 120, align: "right" });
  doc.text(`Visit #${sheet.visitNumber}`, right - 120, 61, { width: 120, align: "right" });

  doc.moveTo(left, Math.max(y, 80) + 8).lineTo(right, Math.max(y, 80) + 8).lineWidth(1.2).strokeColor(ink).stroke();
  y = Math.max(y, 80) + 18;

  doc.font("Helvetica-Bold").fontSize(12).fillColor(ink).text(sheet.patient.name, left, y);
  y = doc.y + 1;
  const meta = [sheet.patient.age, sheet.patient.gender, sheet.patient.code, sheet.patient.phone]
    .filter(Boolean)
    .join("  ·  ");
  doc.font("Helvetica").fontSize(9).fillColor(muted).text(meta, left, y);
  doc.text(`Consulted: ${sheet.doctorName}`, right - 200, y, { width: 200, align: "right" });
  y = doc.y + 14;

  if (sheet.diagnosis) {
    doc.font("Helvetica-Bold").fontSize(9).fillColor(ink).text("Diagnosis: ", left, y, { continued: true });
    doc.font("Helvetica").fontSize(9).fillColor(muted).text(sheet.diagnosis, { width: 430 });
    y = doc.y + 10;
  }

  doc.font("Helvetica-Bold").fontSize(15).fillColor(ink).text("Rx", left, y);
  y += 20;

  const cols = [left + 18, left + 42, left + 300, left + 372, left + 452];
  doc.font("Helvetica").fontSize(8).fillColor(muted);
  doc.text("#", cols[0], y);
  doc.text("MEDICINE", cols[1], y);
  doc.text("DOSE", cols[2], y, { width: 64 });
  doc.text("FREQUENCY", cols[3], y, { width: 74 });
  doc.text("DURATION", cols[4], y, { width: 70 });
  y += 14;
  doc.moveTo(left, y).lineTo(right, y).lineWidth(0.6).strokeColor("#d9dee6").stroke();
  y += 7;

  sheet.items.forEach((item, i) => {
    if (y > 700) {
      doc.addPage();
      y = 56;
    }
    doc.font("Helvetica").fontSize(9).fillColor(muted).text(String(i + 1), cols[0], y);
    doc.font("Helvetica-Bold").fontSize(9).fillColor(ink).text(item.name, cols[1], y, { width: 250 });
    doc.font("Helvetica").fontSize(9).fillColor(ink);
    doc.text(item.dose ?? "—", cols[2], y, { width: 64 });
    doc.text(item.frequency ?? "—", cols[3], y, { width: 74 });
    doc.text(item.duration ?? "—", cols[4], y, { width: 70 });
    y += Math.max(16, doc.heightOfString(item.name, { width: 250 }) + 6);
    doc.moveTo(left, y - 4).lineTo(right, y - 4).lineWidth(0.4).strokeColor("#eceff4").stroke();
  });

  y += 8;
  if (sheet.instructions) {
    doc.font("Helvetica-Bold").fontSize(9).fillColor(ink).text("Advice: ", left, y, { continued: true });
    doc.font("Helvetica").fontSize(9).fillColor(muted).text(sheet.instructions, { width: 470 });
    y = doc.y + 6;
  }
  if (sheet.advice) {
    doc.font("Helvetica-Bold").fontSize(9).fillColor(ink).text("General advice: ", left, y, { continued: true });
    doc.font("Helvetica").fontSize(9).fillColor(muted).text(sheet.advice, { width: 450 });
    y = doc.y + 6;
  }
  if (sheet.followUpDate) {
    doc.font("Helvetica-Bold").fontSize(9).fillColor(ink).text(`Follow-up: ${fmtDate(sheet.followUpDate)}`, left, y + 4);
  }

  const footerY = 780;
  doc.moveTo(left, footerY).lineTo(right, footerY).lineWidth(0.6).strokeColor("#d9dee6").stroke();
  doc
    .font("Helvetica")
    .fontSize(7.5)
    .fillColor(muted)
    .text(
      sheet.clinic.footer ?? "This prescription is issued for the named patient only. Do not self-medicate.",
      left,
      footerY + 6,
      { width: 340 },
    );
  doc.font("Helvetica").fontSize(9).fillColor(ink).text(sheet.doctorName, right - 160, footerY - 26, { width: 160, align: "right" });
  doc.moveTo(right - 160, footerY - 6).lineTo(right, footerY - 6).lineWidth(0.6).strokeColor(muted).stroke();
  doc.font("Helvetica").fontSize(7.5).fillColor(muted).text(sheet.clinic.name, right - 160, footerY + 6, { width: 160, align: "right" });

  doc.end();
  const pdf = await finished;
  const safeCode = sheet.patient.code.replace(/[^a-z0-9-]/gi, "");
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="prescription-${safeCode}-${sheet.visitNumber}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
