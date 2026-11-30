"use client";

import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { useDemoStore } from "@/lib/demo-store";
import { Card, Field } from "@/components/ui";

export default function OnboardingForm({ defaultDoctorName }: { defaultDoctorName: string }) {
  const { updateClinic } = useDemoStore();
  const router = useRouter();
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const required = ["name", "doctorDisplayName", "qualifications", "registrationNumber", "phone", "addressLine1", "city", "state", "pincode"];
    if (required.some((key) => !String(data.get(key) ?? "").trim())) return;
    updateClinic({
      name: String(data.get("name")).trim(),
      doctorDisplayName: String(data.get("doctorDisplayName")).trim(),
      qualifications: String(data.get("qualifications")).trim(),
      registrationNumber: String(data.get("registrationNumber")).trim(),
      phone: String(data.get("phone")).trim(),
      email: String(data.get("email") ?? "").trim(),
      addressLine1: String(data.get("addressLine1")).trim(),
      city: String(data.get("city")).trim(),
      state: String(data.get("state")).trim(),
      pincode: String(data.get("pincode")).trim(),
      consultationFee: Number(data.get("consultationFee") || 0),
      languages: String(data.get("languages") ?? "English, Hindi").split(",").map((v) => v.trim()).filter(Boolean),
    });
    router.replace("/dashboard");
  }

  return <form onSubmit={submit} className="space-y-6">
    <Card className="p-5 sm:p-6"><h2 className="text-sm font-semibold text-navy">Clinic</h2><div className="mt-4 grid gap-4 sm:grid-cols-2">
      <Field label="Clinic name" htmlFor="name" className="sm:col-span-2"><input id="name" name="name" className="input" placeholder="Rao Family Clinic" required /></Field>
      <Field label="Phone" htmlFor="phone"><input id="phone" name="phone" className="input" placeholder="+91 98400 12345" inputMode="tel" required /></Field>
      <Field label="Clinic email (optional)" htmlFor="email"><input id="email" name="email" type="email" className="input" placeholder="front.desk@clinic.in" /></Field>
      <Field label="Address" htmlFor="addressLine1" className="sm:col-span-2"><input id="addressLine1" name="addressLine1" className="input" placeholder="Shop 3, 12th Main Road" required /></Field>
      <Field label="City" htmlFor="city"><input id="city" name="city" className="input" placeholder="Bengaluru" required /></Field>
      <Field label="State" htmlFor="state"><input id="state" name="state" className="input" placeholder="Karnataka" required /></Field>
      <Field label="PIN code" htmlFor="pincode"><input id="pincode" name="pincode" className="input" placeholder="560034" inputMode="numeric" maxLength={6} required /></Field>
      <Field label="Consultation fee (₹)" htmlFor="consultationFee"><input id="consultationFee" name="consultationFee" className="input" defaultValue="500" inputMode="decimal" required /></Field>
    </div></Card>
    <Card className="p-5 sm:p-6"><h2 className="text-sm font-semibold text-navy">Doctor details</h2><p className="mt-1 text-xs text-muted">Printed on the prescription header.</p><div className="mt-4 grid gap-4 sm:grid-cols-2">
      <Field label="Name as printed" htmlFor="doctorDisplayName"><input id="doctorDisplayName" name="doctorDisplayName" className="input" defaultValue={`Dr. ${defaultDoctorName}`} required /></Field>
      <Field label="Qualifications" htmlFor="qualifications"><input id="qualifications" name="qualifications" className="input" placeholder="MBBS, MD (General Medicine)" required /></Field>
      <Field label="Medical registration number" htmlFor="registrationNumber"><input id="registrationNumber" name="registrationNumber" className="input" placeholder="KMC 123456" required /></Field>
      <Field label="Languages spoken" htmlFor="languages" hint="Comma separated"><input id="languages" name="languages" className="input" defaultValue="English, Hindi, Kannada" /></Field>
    </div></Card>
    <div className="flex items-center justify-between gap-4"><p className="text-xs text-muted">This prototype saves the clinic profile in this browser.</p><button type="submit" className="btn-primary">Create clinic workspace</button></div>
  </form>;
}
