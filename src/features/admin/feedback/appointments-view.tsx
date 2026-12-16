"use client";

import { useRouter } from "next/navigation";
import { useActionState, useState, useTransition } from "react";

import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useTranslation } from "@/hooks/use-translation";

import { updateAppointmentAction } from "./actions";

export interface AdminAppointmentRow {
  id: number;
  appointment_code: string;
  appointment_date: string | null;
  appointment_slot: string;
  status: string;
  reason: string;
  consultation_notes: string | null;
  clinical_observations: string | null;
  prescription: string | null;
  follow_up_date: string | null;
  farmer?: { farmer_code?: string; full_name?: string; mobile?: string } | null;
  farm?: { farm_name?: string } | null;
  animal?: { animal_code?: string; animal_name?: string | null } | null;
  veterinarian?: { full_name?: string } | null;
}

const statuses = ["requested", "confirmed", "rescheduled", "completed", "cancelled"];

export function AdminAppointmentsView({ appointments }: { appointments: AdminAppointmentRow[] }) {
  const { locale } = useTranslation();
  const router = useRouter();
  const isNe = locale === "ne";
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [, startTransition] = useTransition();

  function updateStatus(id: number, status: string) {
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", String(id));
      fd.set("status", status);
      const res = await updateAppointmentAction(null, fd);
      if (res.success) { setMessage(res.message); setError(null); router.refresh(); }
      else setError(res.message);
    });
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-ink">{isNe ? "पशु चिकित्सक भेटघाटहरू" : "Veterinary appointments"}</h1>
        <p className="mt-1 text-sm text-muted">
          {isNe ? "अनुरोध स्वीकृत, पुनर्निर्धारण, रद्द, परामर्श नोट र पूर्ण भेटघाट व्यवस्थापन।" : "Confirm, reschedule, cancel, complete and record consultation notes."}
        </p>
      </div>
      {error && <Alert tone="danger">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <Card padded={false} className="overflow-hidden">
        {appointments.length === 0 ? (
          <div className="p-5"><EmptyState compact title={isNe ? "कुनै भेटघाट छैन।" : "No appointments yet."} /></div>
        ) : (
          <div className="divide-y divide-line">
            {appointments.map((appointment) => (
              <div key={appointment.id} className="space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ink">
                      {appointment.appointment_date} {appointment.appointment_slot} · {appointment.veterinarian?.full_name ?? "—"}
                    </p>
                    <p className="text-xs text-muted">
                      {appointment.appointment_code} · {appointment.farmer?.full_name ?? "—"} ({appointment.farmer?.farmer_code ?? ""}) ·{" "}
                      {appointment.farm?.farm_name ?? "—"}{appointment.animal ? ` · ${appointment.animal.animal_name ?? appointment.animal.animal_code}` : ""}
                    </p>
                    <p className="mt-1 text-sm text-ink">{appointment.reason}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={appointment.status === "completed" ? "success" : appointment.status === "cancelled" ? "danger" : "brand"}>
                      {appointment.status === "requested" ? (isNe ? "पर्खाइमा (Pending)" : "Pending") : appointment.status}
                    </Badge>
                    <Button type="button" size="sm" variant="secondary" onClick={() => setOpenId(openId === appointment.id ? null : appointment.id)}>
                      {openId === appointment.id ? (isNe ? "बन्द" : "Close") : (isNe ? "व्यवस्थापन" : "Manage")}
                    </Button>
                  </div>
                </div>

                {openId === appointment.id && (
                  <div className="grid gap-3 rounded-xl border border-line bg-canvas/40 p-3 md:grid-cols-2">
                    <div className="flex flex-wrap items-end gap-2">
                      <FormField label={isNe ? "स्थिति" : "Status"} htmlFor={`st-${appointment.id}`}>
                        <Select id={`st-${appointment.id}`} value={appointment.status} onChange={(e) => updateStatus(appointment.id, e.target.value)} className="h-9">
                          {statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                        </Select>
                      </FormField>
                      {appointment.status === "requested" && (
                        <Button type="button" size="sm" onClick={() => updateStatus(appointment.id, "confirmed")}>
                          {isNe ? "स्वीकृत" : "Confirm"}
                        </Button>
                      )}
                      {!["completed", "cancelled"].includes(appointment.status) && (
                        <Button type="button" size="sm" variant="ghost" onClick={() => updateStatus(appointment.id, "cancelled")}>
                          {isNe ? "रद्द" : "Cancel"}
                        </Button>
                      )}
                    </div>
                    <div />
                    <AppointmentConsultationForm appointment={appointment} onError={setError} onSuccess={(msg) => { setMessage(msg); setError(null); router.refresh(); }} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function AppointmentConsultationForm({
  appointment,
  onError,
  onSuccess,
}: {
  appointment: AdminAppointmentRow;
  onError: (message: string) => void;
  onSuccess: (message: string) => void;
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const [state, action, pending] = useActionState(async (prev: { success: boolean; message: string } | null, fd: FormData) => {
    const res = await updateAppointmentAction(prev, fd);
    if (res.success) onSuccess(res.message);
    else onError(res.message);
    return res;
  }, null);

  return (
    <form action={action} className="space-y-3 md:col-span-2">
      <input type="hidden" name="id" value={appointment.id} />
      {state && !state.success && <Alert tone="danger">{state.message}</Alert>}
      <div className="grid gap-3 md:grid-cols-2">
        <FormField label={isNe ? "परामर्श नोट" : "Consultation notes"} htmlFor={`cn-${appointment.id}`}>
          <Textarea id={`cn-${appointment.id}`} name="consultation_notes" rows={2} defaultValue={appointment.consultation_notes ?? ""} />
        </FormField>
        <FormField label={isNe ? "क्लिनिकल अवलोकन" : "Clinical observations"} htmlFor={`co-${appointment.id}`}>
          <Textarea id={`co-${appointment.id}`} name="clinical_observations" rows={2} defaultValue={appointment.clinical_observations ?? ""} />
        </FormField>
        <FormField label={isNe ? "सिफारिस (Prescription)" : "Prescription"} htmlFor={`rx-${appointment.id}`}>
          <Textarea id={`rx-${appointment.id}`} name="prescription" rows={2} defaultValue={appointment.prescription ?? ""} />
        </FormField>
        <FormField label={isNe ? "फलोअप मिति" : "Follow-up date"} htmlFor={`fu-${appointment.id}`}>
          <Input id={`fu-${appointment.id}`} name="follow_up_date" type="date" defaultValue={appointment.follow_up_date?.slice(0, 10) ?? ""} />
        </FormField>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" name="status" value="completed" size="sm" loading={pending}>
          {isNe ? "पूर्ण भेटघाट सुरक्षित" : "Save & complete"}
        </Button>
        <Button type="submit" name="status" value={appointment.status} size="sm" variant="secondary" loading={pending}>
          {isNe ? "नोट मात्र सुरक्षित" : "Save notes only"}
        </Button>
      </div>
    </form>
  );
}
