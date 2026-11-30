import { z } from "zod";

const optionalNumber = (min: number, max: number, label: string) =>
  z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : Number(v)),
    z
      .number({ invalid_type_error: `${label} must be a number` })
      .min(min, `${label} looks too low`)
      .max(max, `${label} looks too high`)
      .optional(),
  );

const optionalText = (max: number) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), z.string().trim().max(max).optional());

export const visitSchema = z.object({
  patientId: z.string().uuid("Choose a patient"),
  chiefComplaint: z.string().trim().min(3, "Record the presenting complaint").max(1000),
  history: optionalText(4000),
  examination: optionalText(4000),
  diagnosis: optionalText(2000),
  advice: optionalText(2000),
  followUpDate: z
    .preprocess((v) => (v === "" || v === null ? undefined : v), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  consultationFee: z.coerce.number().min(0, "Fee cannot be negative").max(1_000_000),
  paymentStatus: z.enum(["pending", "paid"]),
  paymentMethod: z
    .preprocess((v) => (v === "" || v === null ? undefined : v), z.enum(["cash", "upi", "card", "bank", "other"]).optional()),
  notes: optionalText(2000),
  temperatureC: optionalNumber(25, 45, "Temperature"),
  systolic: optionalNumber(50, 300, "Systolic"),
  diastolic: optionalNumber(30, 200, "Diastolic"),
  pulseBpm: optionalNumber(20, 250, "Pulse"),
  spo2: optionalNumber(40, 100, "SpO2"),
  respiratoryRate: optionalNumber(4, 80, "Respiratory rate"),
  weightKg: optionalNumber(1, 400, "Weight"),
  heightCm: optionalNumber(20, 300, "Height"),
  bloodSugar: optionalNumber(20, 800, "Blood sugar"),
  prescription: optionalText(20000),
});

export const rxItemSchema = z.object({
  name: z.string().trim().min(1, "Medicine name is required").max(120),
  dose: optionalText(60),
  frequency: optionalText(60),
  duration: optionalText(60),
  instructions: optionalText(200),
});

export const prescriptionSchema = z.object({
  items: z.array(rxItemSchema).max(20).default([]),
  instructions: optionalText(2000),
});

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(200);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const clinicSchema = z.object({
  name: z.string().trim().min(2, "Clinic name is required").max(160),
  doctorDisplayName: z.string().trim().min(2, "Name shown on the prescription is required").max(160),
  qualifications: z.string().trim().min(2, "Qualifications are required (e.g. MBBS, MD)").max(120),
  registrationNumber: z.string().trim().min(1, "Medical registration number is required").max(80),
  phone: z.string().trim().min(6, "Enter a contact phone").max(20),
  email: emailSchema.optional().or(z.literal("")),
  addressLine1: z.string().trim().min(3, "Address is required").max(200),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  pincode: z.string().trim().regex(/^\d{6}$/, "PIN code must be 6 digits"),
  consultationFee: z.coerce.number().min(0, "Fee cannot be negative").max(1_000_000),
  languages: z.string().trim().max(200).optional(),
});

export const patientSchema = z.object({
  fullName: z.string().trim().min(2, "Patient name is required").max(160),
  phone: z.string().trim().min(6, "A contact number is required").max(20),
  gender: z.preprocess(
    (v) => (v === "" || v === null ? undefined : v),
    z.enum(["male", "female", "other"]).optional(),
  ),
  dateOfBirth: z.string().trim().optional(),
  email: z.string().trim().optional(),
  address: z.string().trim().max(400).optional(),
  bloodGroup: z.string().trim().max(8).optional(),
  allergies: z.string().trim().max(400).optional(),
  chronicConditions: z.string().trim().max(400).optional(),
  emergencyContactName: z.string().trim().max(120).optional(),
  emergencyContactPhone: z.string().trim().max(20).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export const staffSchema = z.object({
  fullName: z.string().trim().min(2, "Staff name is required").max(120),
  email: emailSchema,
  password: passwordSchema,
});

export type FieldErrors = Record<string, string>;

export function zodErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "_");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}
