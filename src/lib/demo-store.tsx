"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

export type DemoAccountId = "admin" | "karan";
export type VisitStatus = "in_consultation" | "completed" | "cancelled";
export type PaymentStatus = "pending" | "paid";

export type ClinicProfile = {
  id: string;
  name: string;
  doctorDisplayName: string;
  qualifications: string;
  registrationNumber: string;
  phone: string;
  email: string;
  addressLine1: string;
  city: string;
  state: string;
  pincode: string;
  consultationFee: number;
  languages: string[];
};

export type LocalPatient = {
  id: string;
  patient_code: string;
  full_name: string;
  phone: string;
  gender: string;
  date_of_birth: string;
  email: string;
  address: string;
  blood_group: string;
  allergies: string;
  chronic_conditions: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type PrescriptionItem = {
  name: string;
  dose: string;
  frequency: string;
  duration: string;
  instructions: string;
};

export type LocalVisit = {
  id: string;
  visit_number: number;
  patient_id: string;
  status: VisitStatus;
  visited_at: string;
  chief_complaint: string;
  history: string;
  examination: string;
  diagnosis: string;
  advice: string;
  follow_up_date: string;
  consultation_fee: number;
  payment_status: PaymentStatus;
  payment_method: string;
  notes: string;
  vitals: Record<string, string>;
  prescription: { items: PrescriptionItem[]; instructions: string };
};

export type LocalStaffMember = { id: string; fullName: string; email: string };
export type DemoWorkspace = {
  clinic: ClinicProfile | null;
  patients: LocalPatient[];
  visits: LocalVisit[];
  staff: LocalStaffMember[];
};
type PersistedState = { session: DemoAccountId | null; workspaces: Record<DemoAccountId, DemoWorkspace> };

export const DEMO_ACCOUNTS = {
  admin: {
    id: "admin" as const,
    email: "admin@cliniq.com",
    password: "Admin@1234",
    fullName: "CLINIQ Admin",
    role: "doctor" as const,
  },
  karan: {
    id: "karan" as const,
    email: "karan@cliniq.com",
    password: "Admin@1234",
    fullName: "Karan",
    role: "doctor" as const,
  },
};

const STORAGE_KEY = "cliniq-demo-workspace-v1";
const adminClinic: ClinicProfile = {
  id: "demo-clinic-admin",
  name: "CLINIQ Demo Clinic",
  doctorDisplayName: "Dr. CLINIQ Admin",
  qualifications: "MBBS, MD (General Medicine)",
  registrationNumber: "DEMO-0001",
  phone: "080 4000 1234",
  email: "admin@cliniq.com",
  addressLine1: "12 MG Road",
  city: "Bengaluru",
  state: "Karnataka",
  pincode: "560001",
  consultationFee: 500,
  languages: ["English", "Kannada", "Hindi"],
};

function emptyWorkspace(clinic: ClinicProfile | null = null): DemoWorkspace {
  return { clinic, patients: [], visits: [], staff: [] };
}

function initialState(): PersistedState {
  return {
    session: null,
    workspaces: { admin: emptyWorkspace(adminClinic), karan: emptyWorkspace() },
  };
}

type StoragePort = Pick<Storage, "getItem" | "setItem">;

export function restoreDemoState(storage: StoragePort): PersistedState {
  const fallback = initialState();
  try {
    const parsed = JSON.parse(storage.getItem(STORAGE_KEY) ?? "null") as Partial<PersistedState> | null;
    if (!parsed || !parsed.workspaces) return fallback;
    return {
      session: parsed.session === "admin" || parsed.session === "karan" ? parsed.session : null,
      workspaces: {
        admin: { ...fallback.workspaces.admin, ...parsed.workspaces.admin },
        karan: { ...fallback.workspaces.karan, ...parsed.workspaces.karan },
      },
    };
  } catch {
    return fallback;
  }
}

export function saveDemoState(storage: StoragePort, state: PersistedState) {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function matchDemoCredentials(email: string, password: string): DemoAccountId | null {
  const normalized = email.trim().toLowerCase();
  return Object.values(DEMO_ACCOUNTS).find((account) => account.email === normalized && account.password === password)?.id ?? null;
}

export function demoLandingPath(accountId: DemoAccountId, workspaces: PersistedState["workspaces"]) {
  return workspaces[accountId].clinic ? "/dashboard" : "/onboarding";
}

export function withDemoSession(state: PersistedState, session: DemoAccountId | null): PersistedState {
  return { ...state, session };
}

export function withClinicProfile(state: PersistedState, accountId: DemoAccountId, profile: Omit<ClinicProfile, "id">): PersistedState {
  const workspace = state.workspaces[accountId];
  return {
    ...state,
    workspaces: {
      ...state.workspaces,
      [accountId]: {
        ...workspace,
        clinic: { ...profile, id: workspace.clinic?.id ?? `clinic-${crypto.randomUUID()}` },
      },
    },
  };
}

type Store = {
  ready: boolean;
  account: (typeof DEMO_ACCOUNTS)[DemoAccountId] | null;
  workspace: DemoWorkspace;
  login(email: string, password: string): "/dashboard" | "/onboarding" | null;
  logout(): void;
  updateClinic(profile: Omit<ClinicProfile, "id">): void;
  addPatient(input: Omit<LocalPatient, "id" | "patient_code" | "created_at" | "updated_at">): LocalPatient;
  addVisit(input: Omit<LocalVisit, "id" | "visit_number" | "visited_at" | "status">): LocalVisit;
  updateVisit(id: string, update: Partial<Pick<LocalVisit, "status" | "payment_status" | "payment_method">>): void;
  addStaff(input: Omit<LocalStaffMember, "id">): void;
  updateClinicSettings(input: Omit<ClinicProfile, "id">): void;
};

const DemoStoreContext = createContext<Store | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => initialState());
  const [ready, setReady] = useState(false);
  const stateRef = useRef(state);

  useEffect(() => {
    const restored = restoreDemoState(window.localStorage);
    stateRef.current = restored;
    setState(restored);
    setReady(true);
    const sync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY) return;
      const next = restoreDemoState(window.localStorage);
      stateRef.current = next;
      setState(next);
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const commit = (next: PersistedState) => {
    stateRef.current = next;
    setState(next);
    try {
      saveDemoState(window.localStorage, next);
    } catch {
      // Keep the current tab usable if browser storage is disabled or full.
    }
  };

  const store = useMemo<Store>(() => {
    const current = () => stateRef.current;
    const currentWorkspace = () => {
      const snapshot = current();
      return snapshot.session ? snapshot.workspaces[snapshot.session] : emptyWorkspace();
    };
    const updateWorkspace = (update: (workspace: DemoWorkspace) => DemoWorkspace) => {
      const snapshot = current();
      if (!snapshot.session) return;
      commit({
        ...snapshot,
        workspaces: { ...snapshot.workspaces, [snapshot.session]: update(snapshot.workspaces[snapshot.session]) },
      });
    };

    return {
      ready,
      account: state.session ? DEMO_ACCOUNTS[state.session] : null,
      workspace: state.session ? state.workspaces[state.session] : emptyWorkspace(),
      login(email, password) {
        const accountId = matchDemoCredentials(email, password);
        if (!accountId) return null;
        const next = withDemoSession(current(), accountId);
        commit(next);
        return demoLandingPath(accountId, next.workspaces);
      },
      logout() {
        commit(withDemoSession(current(), null));
      },
      updateClinic(profile) {
        const snapshot = current();
        if (snapshot.session) commit(withClinicProfile(snapshot, snapshot.session, profile));
      },
      addPatient(input) {
        let created!: LocalPatient;
        updateWorkspace((workspace) => {
          created = {
            ...input,
            id: crypto.randomUUID(),
            patient_code: `P-${String(workspace.patients.length + 1).padStart(4, "0")}`,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          };
          return { ...workspace, patients: [created, ...workspace.patients] };
        });
        return created;
      },
      addVisit(input) {
        let created!: LocalVisit;
        updateWorkspace((workspace) => {
          created = {
            ...input,
            id: crypto.randomUUID(),
            visit_number: workspace.visits.length + 1,
            visited_at: new Date().toISOString(),
            status: "in_consultation",
          };
          return { ...workspace, visits: [created, ...workspace.visits] };
        });
        return created;
      },
      updateVisit(id, update) {
        updateWorkspace((workspace) => ({
          ...workspace,
          visits: workspace.visits.map((visit) => visit.id === id ? { ...visit, ...update } : visit),
        }));
      },
      addStaff(input) {
        updateWorkspace((workspace) => ({
          ...workspace,
          staff: [...workspace.staff, { ...input, id: crypto.randomUUID() }],
        }));
      },
      updateClinicSettings(input) {
        updateWorkspace((workspace) => ({
          ...workspace,
          clinic: { ...input, id: workspace.clinic?.id ?? `clinic-${crypto.randomUUID()}` },
        }));
      },
    };
    // stateRef keeps methods stable while exposed values refresh with state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, state]);

  return <DemoStoreContext.Provider value={store}>{children}</DemoStoreContext.Provider>;
}

export function useDemoStore() {
  const value = useContext(DemoStoreContext);
  if (!value) throw new Error("useDemoStore must be used inside DemoStoreProvider");
  return value;
}

export function requireDemoAccount(accountId: DemoAccountId | null) {
  return accountId ? DEMO_ACCOUNTS[accountId] : null;
}
