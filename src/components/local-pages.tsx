"use client";

import Link from "@/components/nav-link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  Check, ChevronRight, ClipboardList,
  Plus, Printer, Search, UserPlus, Users,
} from "lucide-react";
import { Badge, Card, EmptyState, Field, PageHeader, formatAge, formatDate, titleCase } from "@/components/ui";
import { useDemoStore, type LocalVisit } from "@/lib/demo-store";

const text = (data: FormData, key: string) => String(data.get(key) ?? "").trim();
const today = () => new Date().toISOString().slice(0, 10);
const asMoney = (value: number) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const statusLabel = (status: string) => status === "in_consultation" ? "In consultation" : titleCase(status);
const statusTone = (status: string): "teal" | "amber" | "neutral" => status === "completed" ? "teal" : status === "cancelled" ? "neutral" : "amber";

export default function LocalPages() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);
  const id = segments.length > 1 && !["new"].includes(segments[1]) ? segments[1] : "";
  if (pathname === "/dashboard") return <Dashboard />;
  if (pathname === "/patients") return <Patients />;
  if (pathname === "/patients/new") return <NewPatient />;
  if (pathname.startsWith("/patients/") && id) return <PatientDetail id={id} />;
  if (pathname === "/visits") return <Visits />;
  if (pathname === "/visits/new") return <NewVisit />;
  if (pathname.startsWith("/visits/") && id) return <VisitDetail id={id} />;
  if (pathname === "/settings") return <Settings />;
  if (pathname === "/staff") return <Staff />;
  if (pathname.startsWith("/print/visits/")) return <PrintVisit id={segments[2] ?? ""} />;
  return <Dashboard />;
}

function Dashboard() {
  const { workspace } = useDemoStore();
  const router = useRouter();
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const todayVisits = workspace.visits.filter((v) => new Date(v.visited_at) >= start);
  const pending = todayVisits.filter((v) => v.payment_status === "pending").reduce((sum, v) => sum + v.consultation_fee, 0);
  const paid = todayVisits.filter((v) => v.payment_status === "paid").reduce((sum, v) => sum + v.consultation_fee, 0);
  const latest = todayVisits.slice(0, 4);
  const selected = latest[0];
  const patientFor = (visit: LocalVisit) => workspace.patients.find((p) => p.id === visit.patient_id);

  return <>
    <div className="flex flex-wrap items-center gap-3 pt-2">
      <h1 className="text-[36px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[46px]">Overview</h1>
      <div className="ml-auto"><button onClick={() => router.push("/visits/new")} className="btn-cta"><Plus size={16} /> Record a Visit</button></div>
    </div>
    <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <section className="card px-6 py-6">
        <div className="grid grid-cols-3 gap-4 sm:gap-6">
          <Metric label="Visits today" value={String(todayVisits.length)} />
          <Metric label="Fees pending" value={asMoney(pending)} divided />
          <Metric label="Registered patients" value={`${workspace.patients.length} total`} divided />
        </div>
        <div className="mt-8 flex justify-between text-[11px] text-muted">{["Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"].map((day) => <span key={day}>{day}</span>)}</div>
        <div className="mt-3 h-2 rounded-full bg-[#eef1f6]" />
        <p className="mt-6 text-xs text-muted">{todayVisits.length ? `${todayVisits.length} visits recorded today` : "No visits recorded today"}</p>
      </section>
      <section className="card flex flex-col px-6 py-6">
        <p className="text-[12px] text-muted">Collected in fees</p>
        <p className="tnum mt-3 text-[30px] font-semibold leading-none text-ink">{asMoney(paid)}</p>
        <div className="mt-6 grid grid-cols-3 gap-2">
          <MiniMetric value={String(todayVisits.length)} label="Today" />
          <MiniMetric value={String(todayVisits.filter((v) => v.status === "in_consultation").length)} label="In consultation" accent />
          <MiniMetric value={String(workspace.patients.filter((p) => p.created_at.slice(0, 10) === today()).length)} label="New patients" />
        </div>
        <div className="mt-auto flex justify-end pt-6"><Link href="/visits" className="btn bg-charcoal-deep text-white">Open visits</Link></div>
      </section>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="px-1 text-[13px] font-medium text-ink">Active filters</span>
      <Link href="/patients" className="rounded-full bg-white px-4 py-2 text-xs text-muted shadow-tile">All patients <ChevronRight size={13} className="inline" /></Link>
      <Link href="/visits" className="rounded-full bg-white px-4 py-2 text-xs text-muted shadow-tile">All visits <ClipboardList size={13} className="ml-1 inline" /></Link>
      <Link href="/patients/new" className="ml-auto rounded-full bg-white px-4 py-2 text-xs text-muted shadow-tile"><Users size={14} className="mr-1 inline" />Register patient</Link>
    </div>
    <section className="mt-3 grid gap-4 rounded-[28px] bg-[#102e32] p-4 text-white lg:grid-cols-[0.82fr_1.18fr] sm:p-6">
      <div>
        <div className="mb-3 flex items-center justify-between text-xs text-white/60"><span>Today’s visits</span><Link href="/visits" className="hover:text-white">View all</Link></div>
        {latest.length ? <ul className="space-y-2">{latest.map((visit) => {
          const patient = patientFor(visit);
          return <li key={visit.id}><Link href={`/visits/${visit.id}`} className="flex items-center gap-3 rounded-2xl bg-white/5 p-3 hover:bg-white/10">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#b7d8d5] text-xs font-semibold text-[#16494c]">{patient?.full_name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("") ?? "P"}</span>
            <span className="min-w-0 flex-1"><b className="block text-sm">#{visit.visit_number} · {patient?.full_name ?? "Patient"}</b><small className="text-white/55">{formatDate(visit.visited_at)}</small></span>
            <span className="text-sm">{asMoney(visit.consultation_fee)}</span><ChevronRight size={15} />
          </Link></li>;
        })}</ul> : <div className="rounded-2xl bg-white/5 p-6 text-sm text-white/65">No visits yet. Record a visit to see it here.</div>}
      </div>
      <div className="rounded-[22px] bg-[#89acad] p-5 text-white sm:p-6">
        {selected ? <>
          <div className="flex items-start justify-between"><div><p className="text-xs text-white/70">Visit details</p><h2 className="mt-2 text-3xl font-semibold"># {selected.visit_number}</h2></div><div className="text-right text-sm">{patientFor(selected)?.full_name ?? "Patient"}<p className="text-xs text-white/65">{patientFor(selected)?.patient_code}</p></div></div>
          <div className="mt-5 grid grid-cols-3 gap-2"><MiniMetric value={asMoney(selected.consultation_fee)} label="Consultation fee" /><MiniMetric value={titleCase(selected.payment_status)} label="Payment" /><MiniMetric value={selected.chief_complaint || "—"} label="Chief complaint" /></div>
          <div className="mt-5 flex items-center justify-between"><div className="text-xs text-white/70">Due<br /><b className="text-base text-white">{asMoney(selected.payment_status === "paid" ? 0 : selected.consultation_fee)}</b></div><Link href={`/visits/${selected.id}`} className="btn-cta">Open visit</Link></div>
        </> : <div className="flex h-full min-h-48 items-center justify-center text-center"><div><p className="font-semibold">Your clinic workspace is ready</p><p className="mt-2 text-sm text-white/80">Register a patient and record a visit to begin.</p></div></div>}
      </div>
    </section>
  </>;
}

function Metric({ label, value, divided = false }: { label: string; value: string; divided?: boolean }) {
  return <div className={divided ? "border-l border-line/80 pl-4 sm:pl-6" : ""}><p className="text-[12px] text-muted">{label}</p><p className="tnum mt-2 text-[25px] font-semibold leading-tight text-ink sm:text-[30px]">{value}</p></div>;
}
function MiniMetric({ value, label, accent = false }: { value: string; label: string; accent?: boolean }) {
  return <div className={`rounded-2xl px-3 py-3 ${accent ? "bg-teal text-white" : "bg-canvas text-ink"}`}><p className="tnum min-h-5 text-sm font-semibold">{value}</p><p className={`mt-5 text-[11px] ${accent ? "text-white/80" : "text-muted"}`}>{label}</p></div>;
}

function Patients() {
  const { workspace } = useDemoStore();
  const [query, setQuery] = useState("");
  const patients = workspace.patients.filter((p) => `${p.full_name} ${p.phone} ${p.patient_code}`.toLowerCase().includes(query.toLowerCase()));
  return <>
    <PageHeader title="Patients" subtitle="Search by name, mobile number or clinic patient ID." action={<Link href="/patients/new" className="btn-primary"><UserPlus size={16} /> Register patient</Link>} />
    <Card className="mb-4 p-3"><div className="relative"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={(e) => setQuery(e.target.value)} className="input pl-9" placeholder="e.g. Meera, 98400…, P-0001" aria-label="Search patients" /></div></Card>
    <Card className="overflow-hidden">{patients.length === 0 ? <EmptyState title={query ? `No patients match “${query}”` : "The clinic register is empty"} body={query ? "Try a shorter search, or register this patient as new." : "Register the first patient to create a lifelong clinic record."} action={<Link href="/patients/new" className="btn-secondary">Register a patient</Link>} /> : <div className="divide-y divide-line">{patients.map((patient) => <Link key={patient.id} href={`/patients/${patient.id}`} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-canvas"><span><b className="block text-sm text-ink">{patient.full_name}</b><small className="text-muted">{patient.patient_code} · {patient.phone || "No phone"} · {formatDate(patient.created_at)}</small></span><ChevronRight size={17} className="text-muted" /></Link>)}</div>}</Card>
    <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><Users size={13} /> {patients.length} {patients.length === 1 ? "record" : "records"} shown</p>
  </>;
}

function NewPatient() {
  const { addPatient, workspace } = useDemoStore();
  const router = useRouter();
  const [error, setError] = useState("");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    const data = new FormData(event.currentTarget);
    const name = text(data, "fullName"); const phone = text(data, "phone");
    if (!name || !phone) { setError("Enter the patient’s name and mobile number."); return; }
    const duplicate = workspace.patients.find((p) => p.phone === phone || p.full_name.toLowerCase() === name.toLowerCase());
    if (duplicate && !window.confirm(`${duplicate.full_name} (${duplicate.patient_code}) looks similar. Create a separate patient record?`)) return;
    const patient = addPatient({
      full_name: name, phone, gender: text(data, "gender"), date_of_birth: text(data, "dateOfBirth"),
      email: text(data, "email"), address: text(data, "address"), blood_group: text(data, "bloodGroup"),
      allergies: text(data, "allergies"), chronic_conditions: text(data, "chronicConditions"),
      emergency_contact_name: text(data, "emergencyContactName"), emergency_contact_phone: text(data, "emergencyContactPhone"), notes: text(data, "notes"),
    });
    router.push(`/patients/${patient.id}`);
  }
  return <>
    <PageHeader title="Register patient" subtitle="Create a lifelong record for your clinic." />
    <form onSubmit={submit} className="space-y-5">
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Card className="p-5 sm:p-6"><h2 className="text-sm font-semibold text-navy">Patient details</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="fullName"><input id="fullName" name="fullName" className="input" required /></Field>
        <Field label="Mobile number" htmlFor="phone"><input id="phone" name="phone" className="input" inputMode="tel" required /></Field>
        <Field label="Date of birth" htmlFor="dateOfBirth"><input id="dateOfBirth" name="dateOfBirth" type="date" max={today()} className="input" /></Field>
        <Field label="Gender" htmlFor="gender"><select id="gender" name="gender" className="input"><option value="">Not specified</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option></select></Field>
        <Field label="Email" htmlFor="email"><input id="email" name="email" type="email" className="input" /></Field>
        <Field label="Blood group" htmlFor="bloodGroup"><input id="bloodGroup" name="bloodGroup" className="input" /></Field>
        <Field label="Address" htmlFor="address" className="sm:col-span-2"><input id="address" name="address" className="input" /></Field>
      </div></Card>
      <Card className="p-5 sm:p-6"><h2 className="text-sm font-semibold text-navy">Medical notes</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Known allergies" htmlFor="allergies"><input id="allergies" name="allergies" className="input" /></Field>
        <Field label="Chronic conditions" htmlFor="chronicConditions"><input id="chronicConditions" name="chronicConditions" className="input" /></Field>
        <Field label="Emergency contact name" htmlFor="emergencyContactName"><input id="emergencyContactName" name="emergencyContactName" className="input" /></Field>
        <Field label="Emergency contact phone" htmlFor="emergencyContactPhone"><input id="emergencyContactPhone" name="emergencyContactPhone" className="input" /></Field>
        <Field label="Front-desk notes" htmlFor="notes" className="sm:col-span-2"><textarea id="notes" name="notes" rows={3} className="input" /></Field>
      </div></Card>
      <div className="flex justify-end gap-3"><Link href="/patients" className="btn-ghost">Cancel</Link><button className="btn-primary">Save patient</button></div>
    </form>
  </>;
}

function PatientDetail({ id }: { id: string }) {
  const { workspace } = useDemoStore(); const router = useRouter();
  const patient = workspace.patients.find((p) => p.id === id);
  const visits = workspace.visits.filter((v) => v.patient_id === id);
  if (!patient) return <NotFoundRecord label="Patient" back="/patients" />;
  return <>
    <PageHeader title={patient.full_name} subtitle={`${patient.patient_code} · ${patient.phone || "No phone recorded"}`} action={<button onClick={() => router.push(`/visits/new?patientId=${patient.id}`)} className="btn-cta"><Plus size={16} /> Record a Visit</button>} />
    <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr]">
      <Card className="p-5"><h2 className="text-sm font-semibold text-navy">Patient details</h2><dl className="mt-4 space-y-3 text-sm">{[["Patient ID", patient.patient_code], ["Phone", patient.phone], ["Email", patient.email], ["Date of birth", patient.date_of_birth], ["Gender", titleCase(patient.gender)], ["Blood group", patient.blood_group], ["Address", patient.address], ["Allergies", patient.allergies], ["Chronic conditions", patient.chronic_conditions], ["Notes", patient.notes]].map(([label, value]) => value ? <div key={label}><dt className="text-xs text-muted">{label}</dt><dd className="text-ink">{label === "Date of birth" ? formatAge(value) ?? value : value}</dd></div> : null)}</dl></Card>
      <Card className="overflow-hidden"><div className="flex items-center justify-between border-b border-line p-5"><h2 className="text-sm font-semibold text-navy">Visit history</h2><span className="text-xs text-muted">{visits.length} visits</span></div>{visits.length ? <div className="divide-y divide-line">{visits.map((visit) => <Link key={visit.id} href={`/visits/${visit.id}`} className="flex items-center justify-between gap-3 p-4 hover:bg-canvas"><span><b className="block text-sm">Visit #{visit.visit_number} · {formatDate(visit.visited_at)}</b><small className="text-muted">{visit.chief_complaint || "No complaint"} · {titleCase(visit.status)}</small></span><ChevronRight size={16} /></Link>)}</div> : <EmptyState title="No visits yet" body="Visits recorded for this patient will appear here." action={<button onClick={() => router.push(`/visits/new?patientId=${patient.id}`)} className="btn-secondary">Record a visit</button>} />}</Card>
    </div>
  </>;
}

function Visits() {
  const { workspace } = useDemoStore(); const [scope, setScope] = useState<"today" | "all">("today"); const [filter, setFilter] = useState("all");
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const scoped = workspace.visits.filter((v) => scope === "all" || new Date(v.visited_at) >= start);
  const visits = scoped.filter((v) => filter === "all" || v.status === filter);
  const paidToday = workspace.visits.filter((v) => new Date(v.visited_at) >= start && v.payment_status === "paid").reduce((s, v) => s + v.consultation_fee, 0);
  const pending = workspace.visits.filter((v) => v.payment_status === "pending" && v.status !== "cancelled").length;
  return <>
    <PageHeader title="Visits" subtitle="Every consultation recorded against the patient’s clinic record." action={<Link href="/visits/new" className="btn-cta"><Plus size={16} /> Record a Visit</Link>} />
    <div className="mb-4 grid gap-3 sm:grid-cols-3"><Stat label="Visits today" value={String(workspace.visits.filter((v) => new Date(v.visited_at) >= start).length)} /><Stat label="Collected today" value={asMoney(paidToday)} /><Stat label="Fees pending" value={String(pending)} /></div>
    <div className="mb-4 flex flex-wrap gap-2"><select className="input w-auto" value={scope} onChange={(e) => setScope(e.target.value as "today" | "all")}><option value="today">Today</option><option value="all">All visits</option></select><select className="input w-auto" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="all">All statuses</option><option value="in_consultation">In consultation</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div>
    <Card className="overflow-hidden">{visits.length ? <div className="divide-y divide-line">{visits.map((visit) => { const patient = workspace.patients.find((p) => p.id === visit.patient_id); return <Link key={visit.id} href={`/visits/${visit.id}`} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-canvas"><span><b className="block text-sm">{patient?.full_name ?? "Patient"} <small className="font-mono text-muted">{patient?.patient_code}</small></b><small className="text-muted">Visit #{visit.visit_number} · {formatDate(visit.visited_at)} · {visit.chief_complaint}</small></span><span className="flex items-center gap-2"><Badge tone={statusTone(visit.status)}>{statusLabel(visit.status)}</Badge><Badge tone={visit.payment_status === "paid" ? "teal" : "amber"}>{visit.payment_status === "paid" ? asMoney(visit.consultation_fee) : "Unpaid"}</Badge></span></Link>; })}</div> : <EmptyState title={scope === "today" ? "No visits recorded today" : "No visits yet"} body="Record a visit when a patient arrives; notes and fees stay in this browser." action={<Link href="/visits/new" className="btn-secondary"><ClipboardList size={15} /> Record a visit</Link>} />}</Card>
  </>;
}

function NewVisit() {
  const { workspace, addVisit } = useDemoStore(); const router = useRouter();
  const [patientId, setPatientId] = useState(""); const [error, setError] = useState("");
  const [medicines, setMedicines] = useState([{ name: "", dose: "", frequency: "", duration: "", instructions: "" }]);
  const selectedPatient = workspace.patients.find((p) => p.id === patientId);
  const patientVisits = workspace.visits.filter((v) => v.patient_id === patientId).slice(0, 3);
  useEffect(() => { const value = new URLSearchParams(window.location.search).get("patientId"); if (value) setPatientId(value); }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const data = new FormData(event.currentTarget);
    if (!patientId || !text(data, "chiefComplaint")) { setError("Select a patient and enter the chief complaint."); return; }
    const items = medicines.filter((medicine) => medicine.name.trim()).map((medicine) => ({ ...medicine, name: medicine.name.trim() }));
    const visit = addVisit({
      patient_id: patientId, chief_complaint: text(data, "chiefComplaint"), history: text(data, "history"),
      examination: text(data, "examination"), diagnosis: text(data, "diagnosis"), advice: text(data, "advice"),
      follow_up_date: text(data, "followUpDate"), consultation_fee: Number(text(data, "consultationFee") || workspace.clinic?.consultationFee || 0),
      payment_status: text(data, "paymentStatus") === "paid" ? "paid" : "pending", payment_method: text(data, "paymentMethod"), notes: text(data, "notes"),
      vitals: Object.fromEntries(["temperatureC", "systolic", "diastolic", "pulseBpm", "spo2", "respiratoryRate", "weightKg", "heightCm", "bloodSugar"].map((key) => [key, text(data, key)]).filter(([, value]) => value)),
      prescription: { items, instructions: text(data, "prescriptionInstructions") },
    });
    router.push(`/visits/${visit.id}`);
  }
  return <>
    <PageHeader title="Record a visit" subtitle="Capture the consultation, vitals and fee." />
    {!workspace.patients.length ? <EmptyState title="Register a patient first" body="A visit is always attached to a patient record." action={<Link className="btn-primary" href="/patients/new">Register patient</Link>} /> : <form onSubmit={submit} className="space-y-5">{error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <Card className="p-5"><Field label="Patient" htmlFor="patientId"><select id="patientId" className="input" value={patientId} onChange={(e) => setPatientId(e.target.value)} required><option value="">Select a patient</option>{workspace.patients.map((p) => <option key={p.id} value={p.id}>{p.full_name} · {p.patient_code}</option>)}</select></Field></Card>
      {selectedPatient && <Card className="p-5"><h2 className="text-sm font-semibold">Patient history</h2><p className="mt-2 text-sm text-muted">{selectedPatient.allergies ? `Allergies: ${selectedPatient.allergies}` : "No known allergies recorded."}{selectedPatient.chronic_conditions ? ` · ${selectedPatient.chronic_conditions}` : ""}</p>{patientVisits.length > 0 && <ul className="mt-3 space-y-1 text-xs text-muted">{patientVisits.map((v) => <li key={v.id}>{formatDate(v.visited_at)} · {v.diagnosis || v.chief_complaint}</li>)}</ul>}</Card>}
      <Card className="p-5"><h2 className="text-sm font-semibold">Vitals at arrival</h2><div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">{[["Temperature °C", "temperatureC"], ["Systolic mmHg", "systolic"], ["Diastolic mmHg", "diastolic"], ["Pulse bpm", "pulseBpm"], ["SpO₂ %", "spo2"], ["Respiratory rate", "respiratoryRate"], ["Weight kg", "weightKg"], ["Height cm", "heightCm"], ["Blood sugar mg/dL", "bloodSugar"]].map(([label, key]) => <Field key={key} label={label} htmlFor={key}><input id={key} name={key} className="input" inputMode="decimal" /></Field>)}</div></Card>
      <Card className="p-5"><h2 className="text-sm font-semibold">Consultation notes</h2><div className="mt-4 grid gap-4">{[["Chief complaint", "chiefComplaint"], ["History", "history"], ["Examination findings", "examination"], ["Diagnosis", "diagnosis"], ["Advice", "advice"]].map(([label, key]) => <Field key={key} label={label} htmlFor={key}><textarea id={key} name={key} rows={2} className="input" required={key === "chiefComplaint"} /></Field>)}<div className="grid gap-4 sm:grid-cols-2"><Field label="Follow-up date" htmlFor="followUpDate"><input id="followUpDate" name="followUpDate" type="date" className="input" /></Field><Field label="Internal notes" htmlFor="notes"><input id="notes" name="notes" className="input" /></Field></div></div></Card>
      <Card className="p-5"><div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Prescription</h2><button type="button" onClick={() => setMedicines((items) => [...items, { name: "", dose: "", frequency: "", duration: "", instructions: "" }])} className="btn-ghost text-xs">Add medicine</button></div><div className="mt-4 space-y-3">{medicines.map((medicine, index) => <div key={index} className="grid gap-3 rounded-xl bg-canvas/60 p-3 sm:grid-cols-2"><Field label="Medicine" htmlFor={`medicine-${index}`}><input id={`medicine-${index}`} className="input" value={medicine.name} onChange={(e) => setMedicines((items) => items.map((item, i) => i === index ? { ...item, name: e.target.value } : item))} /></Field><Field label="Dose" htmlFor={`dose-${index}`}><input id={`dose-${index}`} className="input" placeholder="1 tablet" value={medicine.dose} onChange={(e) => setMedicines((items) => items.map((item, i) => i === index ? { ...item, dose: e.target.value } : item))} /></Field><Field label="Frequency" htmlFor={`frequency-${index}`}><input id={`frequency-${index}`} className="input" placeholder="Twice daily" value={medicine.frequency} onChange={(e) => setMedicines((items) => items.map((item, i) => i === index ? { ...item, frequency: e.target.value } : item))} /></Field><Field label="Duration" htmlFor={`duration-${index}`}><input id={`duration-${index}`} className="input" placeholder="5 days" value={medicine.duration} onChange={(e) => setMedicines((items) => items.map((item, i) => i === index ? { ...item, duration: e.target.value } : item))} /></Field>{medicines.length > 1 && <button type="button" className="text-left text-xs text-red-700" onClick={() => setMedicines((items) => items.filter((_, i) => i !== index))}>Remove medicine</button>}</div>)}</div><Field className="mt-3" label="Prescription instructions" htmlFor="prescriptionInstructions"><textarea id="prescriptionInstructions" name="prescriptionInstructions" rows={2} className="input" /></Field></Card>
      <Card className="p-5"><h2 className="text-sm font-semibold">Fee</h2><div className="mt-4 grid gap-4 sm:grid-cols-3"><Field label="Consultation fee (₹)" htmlFor="consultationFee"><input id="consultationFee" name="consultationFee" className="input" defaultValue={workspace.clinic?.consultationFee ?? 500} inputMode="decimal" /></Field><Field label="Payment" htmlFor="paymentStatus"><select id="paymentStatus" name="paymentStatus" className="input"><option value="pending">Pending</option><option value="paid">Paid</option></select></Field><Field label="Method" htmlFor="paymentMethod"><select id="paymentMethod" name="paymentMethod" className="input"><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option><option value="bank">Bank transfer</option><option value="other">Other</option></select></Field></div></Card>
      <div className="flex justify-end gap-3"><Link href="/visits" className="btn-ghost">Cancel</Link><button className="btn-primary">Save visit</button></div>
    </form>}
  </>;
}

function VisitDetail({ id }: { id: string }) {
  const { workspace, updateVisit } = useDemoStore(); const visit = workspace.visits.find((v) => v.id === id); const patient = visit && workspace.patients.find((p) => p.id === visit.patient_id);
  if (!visit) return <NotFoundRecord label="Visit" back="/visits" />;
  const update = (value: Partial<Pick<LocalVisit, "status" | "payment_status" | "payment_method">>) => updateVisit(id, value);
  return <>
    <PageHeader title={`Visit #${visit.visit_number}`} subtitle={`${patient?.full_name ?? "Patient"} · ${formatDate(visit.visited_at)}`} action={<Link href={`/print/visits/${id}`} className="btn-secondary"><Printer size={15} /> Print</Link>} />
    <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]"><Card className="p-5"><div className="flex items-center justify-between"><h2 className="font-semibold">Consultation</h2><Badge tone={statusTone(visit.status)}>{statusLabel(visit.status)}</Badge></div><div className="mt-4 space-y-4">{[["Chief complaint", visit.chief_complaint], ["History", visit.history], ["Examination", visit.examination], ["Diagnosis", visit.diagnosis], ["Advice", visit.advice], ["Internal notes", visit.notes]].map(([label, value]) => value && <div key={label}><p className="text-xs text-muted">{label}</p><p className="text-sm text-ink">{value}</p></div>)}</div>{Object.values(visit.vitals).some(Boolean) && <div className="mt-5 border-t border-line pt-4"><h3 className="text-sm font-semibold">Vitals</h3><div className="mt-2 grid grid-cols-2 gap-2 text-sm">{Object.entries(visit.vitals).filter(([, value]) => value).map(([key, value]) => <p key={key}><span className="text-muted">{titleCase(key)}:</span> {value}</p>)}</div></div>}{visit.prescription.items.length > 0 && <div className="mt-5 border-t border-line pt-4"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Prescription</h3><Link href={`/print/visits/${visit.id}`} target="_blank" className="btn-secondary text-xs"><Printer size={14} /> Print / save PDF</Link></div><ul className="mt-3 space-y-2 text-sm">{visit.prescription.items.map((item, index) => <li key={index} className="rounded-lg bg-canvas p-3"><b>{index + 1}. {item.name}</b><p className="text-xs text-muted">{[item.dose, item.frequency, item.duration].filter(Boolean).join(" · ")}</p></li>)}</ul>{visit.prescription.instructions && <p className="mt-2 text-sm">{visit.prescription.instructions}</p>}</div>}</Card>
      <div className="space-y-4"><Card className="p-5"><h2 className="text-sm font-semibold">Patient</h2><p className="mt-3 text-sm">{patient?.patient_code} · {titleCase(patient?.gender)} · {patient?.date_of_birth ? formatAge(patient.date_of_birth) : "Age not recorded"}</p><p className="mt-1 text-sm text-muted">{patient?.phone || "No phone recorded"}</p></Card><Card className="p-5"><h2 className="text-sm font-semibold">Fee</h2><p className="mt-3 text-2xl font-semibold">{asMoney(visit.consultation_fee)}</p><Badge tone={visit.payment_status === "paid" ? "teal" : "amber"}>{visit.payment_status === "paid" ? `Paid · ${titleCase(visit.payment_method)}` : "Pending"}</Badge>{visit.payment_status === "pending" && <button onClick={() => update({ payment_status: "paid", payment_method: "cash" })} className="btn-secondary mt-4 w-full">Mark as paid</button>}</Card>
      {visit.status === "in_consultation" && <Card className="flex gap-2 p-4"><button onClick={() => update({ status: "completed" })} className="btn-primary flex-1">Complete visit</button><button onClick={() => update({ status: "cancelled" })} className="btn-ghost flex-1">Cancel visit</button></Card>}</div>
    </div>
  </>;
}

function Settings() {
  const { workspace, updateClinicSettings } = useDemoStore(); const [saved, setSaved] = useState(false); const clinic = workspace.clinic;
  if (!clinic) return null;
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const d = new FormData(event.currentTarget); updateClinicSettings({ name: text(d, "name"), doctorDisplayName: text(d, "doctorDisplayName"), qualifications: text(d, "qualifications"), registrationNumber: text(d, "registrationNumber"), phone: text(d, "phone"), email: text(d, "email"), addressLine1: text(d, "addressLine1"), city: text(d, "city"), state: text(d, "state"), pincode: text(d, "pincode"), consultationFee: Number(text(d, "consultationFee") || 0), languages: text(d, "languages").split(",").map((v) => v.trim()).filter(Boolean) }); setSaved(true); }
  return <><PageHeader title="Clinic settings" subtitle="Manage clinic details used throughout your workspace." />{saved && <p className="mb-4 flex items-center gap-2 text-sm text-teal-ink"><Check size={16} /> Changes saved on this device</p>}<form onSubmit={submit} className="space-y-5"><Card className="p-5 sm:p-6"><div className="grid gap-4 sm:grid-cols-2">{[["Clinic name", "name", clinic.name], ["Doctor display name", "doctorDisplayName", clinic.doctorDisplayName], ["Qualifications", "qualifications", clinic.qualifications], ["Registration number", "registrationNumber", clinic.registrationNumber], ["Phone", "phone", clinic.phone], ["Email", "email", clinic.email], ["Address", "addressLine1", clinic.addressLine1], ["City", "city", clinic.city], ["State", "state", clinic.state], ["PIN code", "pincode", clinic.pincode], ["Consultation fee", "consultationFee", String(clinic.consultationFee)], ["Languages", "languages", clinic.languages.join(", ")]].map(([label, name, value]) => <Field key={name} label={label} htmlFor={name}><input id={name} name={name} defaultValue={value} className="input" required={name !== "email"} /></Field>)}</div></Card><div className="flex justify-end"><button className="btn-primary">Save changes</button></div></form></>;
}

function Staff() {
  const { workspace, addStaff } = useDemoStore(); const [error, setError] = useState(""); const [saved, setSaved] = useState(false);
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const d = new FormData(event.currentTarget); const fullName = text(d, "fullName"); const email = text(d, "email").toLowerCase(); if (!fullName || !email) { setError("Enter a name and email."); return; } if (workspace.staff.some((s) => s.email === email)) { setError("This staff member is already listed."); return; } addStaff({ fullName, email }); event.currentTarget.reset(); setError(""); setSaved(true); }
  return <><PageHeader title="Staff" subtitle="Manage people who help run your clinic." /><Card className="p-5"><h2 className="text-sm font-semibold">Add staff member</h2><form onSubmit={submit} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]"><input name="fullName" className="input" placeholder="Full name" required /><input name="email" className="input" type="email" placeholder="Email address" required /><button className="btn-primary">Add staff</button></form>{error && <p className="mt-3 text-sm text-red-700">{error}</p>}{saved && <p className="mt-3 text-sm text-teal-ink">Staff member saved on this device.</p>}</Card><Card className="mt-4 overflow-hidden">{workspace.staff.length ? <ul className="divide-y divide-line">{workspace.staff.map((member) => <li key={member.id} className="px-5 py-4"><b className="text-sm">{member.fullName}</b><p className="text-xs text-muted">{member.email} · Receptionist</p></li>)}</ul> : <EmptyState title="No staff members yet" body="Add a receptionist to keep a local record of your clinic team." />}</Card></>;
}

function PrintVisit({ id }: { id: string }) {
  const { workspace } = useDemoStore(); const visit = workspace.visits.find((v) => v.id === id); const patient = visit && workspace.patients.find((p) => p.id === visit.patient_id);
  if (!visit || !patient) return <NotFoundRecord label="Visit" back="/visits" />;
  return <div className="mx-auto max-w-3xl bg-white p-8 print:max-w-none"><div className="flex justify-between"><div><h1 className="text-2xl font-bold">{workspace.clinic?.name}</h1><p className="text-sm text-muted">{workspace.clinic?.doctorDisplayName} · {workspace.clinic?.phone}</p><p className="text-xs text-muted">{workspace.clinic?.addressLine1}, {workspace.clinic?.city}</p></div><button onClick={() => window.print()} className="btn-secondary print:hidden"><Printer size={15} /> Print</button></div><hr className="my-5" /><h2 className="text-lg font-semibold">Prescription</h2><p className="mt-2 text-sm">{patient.full_name} · {patient.patient_code} · {patient.phone}</p><p className="text-sm">Date: {formatDate(visit.visited_at)}</p><p className="mt-5 text-sm"><b>Diagnosis:</b> {visit.diagnosis}</p><ol className="mt-5 list-inside list-decimal space-y-2">{visit.prescription.items.map((item, i) => <li key={i}>{item.name} {item.dose} {item.frequency} {item.duration}</li>)}</ol><p className="mt-5 text-sm">{visit.prescription.instructions}</p><div className="mt-16 border-t pt-3 text-xs text-muted">This demonstration stores this record in this browser only.</div></div>;
}

function NotFoundRecord({ label, back }: { label: string; back: string }) { return <div className="py-16 text-center"><h1 className="text-xl font-semibold">{label} not found</h1><Link className="btn-secondary mt-4 inline-flex" href={back}>Back</Link></div>; }
function Stat({ label, value }: { label: string; value: string }) { return <Card className="p-5"><p className="text-xs text-muted">{label}</p><p className="tnum mt-2 text-2xl font-semibold">{value}</p></Card>; }
