"use client";

import { useState } from "react";
import { Plus, Pill, Trash2 } from "lucide-react";
import { Card, Field } from "@/components/ui";

type Row = { name: string; dose: string; frequency: string; duration: string };

const emptyRow = (): Row => ({ name: "", dose: "", frequency: "", duration: "" });

function parseInitial(raw?: string): { rows: Row[]; instructions: string } {
  if (!raw) return { rows: [emptyRow()], instructions: "" };
  try {
    const data = JSON.parse(raw) as { items?: Partial<Row>[]; instructions?: string };
    const rows = (data.items ?? [])
      .filter((r) => r && typeof r.name === "string")
      .map((r) => ({
        name: r.name ?? "",
        dose: r.dose ?? "",
        frequency: r.frequency ?? "",
        duration: r.duration ?? "",
      }));
    return { rows: rows.length > 0 ? rows : [emptyRow()], instructions: data.instructions ?? "" };
  } catch {
    return { rows: [emptyRow()], instructions: "" };
  }
}

export default function PrescriptionEditor({ initial }: { initial?: string }) {
  const start = parseInitial(initial);
  const [rows, setRows] = useState<Row[]>(start.rows);
  const [instructions, setInstructions] = useState(start.instructions);

  function update(index: number, key: keyof Row, value: string) {
    setRows((prev) => prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  }

  const payload = JSON.stringify({
    items: rows
      .filter((r) => r.name.trim())
      .map((r) => ({
        name: r.name.trim(),
        dose: r.dose.trim() || undefined,
        frequency: r.frequency.trim() || undefined,
        duration: r.duration.trim() || undefined,
      })),
    instructions: instructions.trim() || undefined,
  });

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-ink">
            <Pill size={15} />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-navy">Prescription</h2>
            <p className="text-[11px] text-muted">Optional — printed on the clinic letterhead.</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, emptyRow()])}
          className="btn-secondary text-xs"
        >
          <Plus size={14} /> Add medicine
        </button>
      </div>

      <input type="hidden" name="prescription" value={payload} />

      <div className="mt-4 space-y-3">
        {rows.map((row, index) => (
          <div key={index} className="rounded-2xl border border-line/70 bg-canvas/60 p-3">
            <div className="grid gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,0.8fr)_minmax(0,1fr)_minmax(0,0.8fr)_auto]">
              <Field label="Medicine" htmlFor={`rxName-${index}`}>
                <input
                  id={`rxName-${index}`}
                  value={row.name}
                  onChange={(e) => update(index, "name", e.target.value)}
                  className="input"
                  placeholder="Tab. Paracetamol 650 mg"
                  autoComplete="off"
                />
              </Field>
              <Field label="Dose" htmlFor={`rxDose-${index}`}>
                <input
                  id={`rxDose-${index}`}
                  value={row.dose}
                  onChange={(e) => update(index, "dose", e.target.value)}
                  className="input"
                  placeholder="1 tablet"
                />
              </Field>
              <Field label="Frequency" htmlFor={`rxFrequency-${index}`}>
                <input
                  id={`rxFrequency-${index}`}
                  value={row.frequency}
                  onChange={(e) => update(index, "frequency", e.target.value)}
                  className="input"
                  placeholder="1-0-1 after food"
                />
              </Field>
              <Field label="Duration" htmlFor={`rxDuration-${index}`}>
                <input
                  id={`rxDuration-${index}`}
                  value={row.duration}
                  onChange={(e) => update(index, "duration", e.target.value)}
                  className="input"
                  placeholder="5 days"
                />
              </Field>
              <div className="flex items-end">
                <button
                  type="button"
                  aria-label={`Remove medicine ${index + 1}`}
                  onClick={() =>
                    setRows((prev) => (prev.length === 1 ? [emptyRow()] : prev.filter((_, i) => i !== index)))
                  }
                  className="icon-btn mb-0.5"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4">
        <Field label="Prescription notes" htmlFor="rxInstructions">
          <textarea
            id="rxInstructions"
            rows={2}
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            className="input"
            placeholder="Plenty of fluids, steam inhalation twice a day"
          />
        </Field>
      </div>
    </Card>
  );
}
