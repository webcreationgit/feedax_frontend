"use client";

import { CalendarClock, Clock, Stethoscope, UserCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { PageHeader } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useTranslation } from "@/hooks/use-translation";
import { formatBusinessDate } from "@/lib/i18n/format";

import {
  bookAppointmentAction,
  cancelAppointmentAction,
  rescheduleAppointmentAction,
} from "./feedback-actions";

export interface AppointmentVetOption {
  id: number;
  full_name: string;
  qualification?: string | null;
  specialization: string | null;
  available_days: number[] | null;
  available_from: string | null;
  available_to: string | null;
}

export interface AppointmentRow {
  id: number;
  appointment_code: string;
  appointment_date: string | null;
  appointment_slot: string;
  status: string;
  reason: string;
  notes?: string | null;
  consultation_notes?: string | null;
  clinical_observations?: string | null;
  prescription?: string | null;
  follow_up_date?: string | null;
  cancellation_reason?: string | null;
  veterinarian: {
    full_name: string;
    qualification?: string | null;
    specialization?: string | null;
  } | null;
  farm: { farm_name: string } | null;
  animal: { animal_code: string; animal_name?: string | null } | null;
}

const WEEKDAY_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEKDAY_NE = ["आइत", "सोम", "मंगलबार", "बुध", "बिही", "शुक्र", "शनि"] as const;

function formatAvailableDays(days: number[] | null | undefined, isNe: boolean): string {
  if (!Array.isArray(days) || days.length === 0 || days.length === 7) {
    return isNe ? "सबै दिन" : "Every day";
  }
  const labels = isNe ? WEEKDAY_NE : WEEKDAY_EN;
  return days
    .filter((d) => d >= 0 && d <= 6)
    .map((d) => labels[d])
    .join(", ");
}

function appointmentStatus(status: string, isNe: boolean) {
  switch (status) {
    case "confirmed":
      return { label: isNe ? "स्वीकृत" : "Confirmed", tone: "success" as const };
    case "rescheduled":
      return { label: isNe ? "पुनर्निर्धारित" : "Rescheduled", tone: "warning" as const };
    case "completed":
      return { label: isNe ? "परामर्श सम्पन्न" : "Completed", tone: "success" as const };
    case "cancelled":
      return { label: isNe ? "रद्द गरिएको" : "Cancelled", tone: "danger" as const };
    default:
      return { label: isNe ? "पर्खाइमा (Pending)" : "Pending", tone: "brand" as const };
  }
}

export function AppointmentsView({
  veterinarians,
  farms,
  animals,
  appointments,
}: {
  veterinarians: AppointmentVetOption[];
  farms: Array<{ farm_code: string; farm_name: string }>;
  animals: Array<{ animal_code: string; animal_name: string | null; farm_code?: string }>;
  appointments: AppointmentRow[];
}) {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const toast = useToast();

  const [error, setError] = useState<string | null>(null);
  const [selectedVetId, setSelectedVetId] = useState<string>(
    veterinarians[0] ? String(veterinarians[0].id) : "",
  );
  const [selectedFarmCode, setSelectedFarmCode] = useState<string>(farms[0]?.farm_code ?? "");
  const [rescheduleOpenId, setRescheduleOpenId] = useState<number | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<number | null>(null);
  const [today] = useState(() => new Date().toISOString().slice(0, 10));

  const selectedVet = useMemo(
    () => veterinarians.find((v) => String(v.id) === selectedVetId) ?? null,
    [veterinarians, selectedVetId],
  );

  const farmAnimals = useMemo(() => {
    if (!selectedFarmCode) return animals;
    return animals.filter((a) => !a.farm_code || a.farm_code === selectedFarmCode);
  }, [animals, selectedFarmCode]);

  function submitBook(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fd = new FormData(form);
    startTransition(async () => {
      const result = await bookAppointmentAction(null, fd);
      if (result.success) {
        setError(null);
        toast.success(result.message);
        form.reset();
        router.refresh();
      } else {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  function confirmCancel(id: number) {
    setBusyId(id);
    startTransition(async () => {
      const result = await cancelAppointmentAction(id);
      setBusyId(null);
      setConfirmCancelId(null);
      if (result.success) {
        toast.success(result.message);
        router.refresh();
      } else {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  function reschedule(id: number, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);
    setBusyId(id);
    startTransition(async () => {
      const result = await rescheduleAppointmentAction(id, null, fd);
      setBusyId(null);
      if (result.success) {
        setRescheduleOpenId(null);
        toast.success(result.message);
        router.refresh();
      } else {
        setError(result.message);
        toast.error(result.message);
      }
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isNe ? "पशु चिकित्सक परामर्श र भेटघाट" : "Doctor Consulting & Appointments"}
        description={
          isNe
            ? "योग्य पशु चिकित्सकको उपलब्ध समय हेरी परामर्श बुक गर्नुहोस् र उपचार सिफारिस हेर्नुहोस्।"
            : "View veterinarian qualifications and availability, book an appointment, and review consultation notes."
        }
      />

      {error && <Alert tone="danger">{error}</Alert>}

      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Stethoscope className="size-5 text-brand-700" aria-hidden="true" />
            <h2 className="text-base font-bold text-ink">
              {isNe ? "डाक्टरको समय लिनुहोस्" : "Book a Veterinarian Appointment"}
            </h2>
          </div>
          {farms.length === 1 && <Badge tone="neutral">{farms[0].farm_name}</Badge>}
        </div>

        {veterinarians.length === 0 ? (
          <Alert tone="info">
            {isNe
              ? "हाल कुनै सक्रिय पशु चिकित्सक उपलब्ध छैनन्। कृपया पछि प्रयास गर्नुहोस् वा सहयोग केन्द्रमा सम्पर्क गर्नुहोस्।"
              : "No active veterinarians are listed right now. Please check back soon or contact support."}
          </Alert>
        ) : (
          <form onSubmit={submitBook} className="space-y-4">
            {farms.length === 1 && (
              <input type="hidden" name="farm_code" value={farms[0].farm_code} />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label={isNe ? "पशु चिकित्सक छान्नुहोस्" : "Select Veterinarian"} htmlFor="ap-vet" required>
                <Select
                  id="ap-vet"
                  name="veterinarian_id"
                  required
                  value={selectedVetId}
                  onChange={(e) => setSelectedVetId(e.target.value)}
                >
                  <option value="">{isNe ? "डाक्टर छान्नुहोस्" : "Choose a veterinarian"}</option>
                  {veterinarians.map((vet) => (
                    <option key={vet.id} value={vet.id}>
                      {vet.full_name}
                      {vet.qualification ? ` (${vet.qualification})` : ""}
                      {vet.specialization ? ` · ${vet.specialization}` : ""}
                    </option>
                  ))}
                </Select>
              </FormField>

              {farms.length > 1 && (
                <FormField label={isNe ? "फार्म" : "Farm"} htmlFor="ap-farm" required>
                  <Select
                    id="ap-farm"
                    name="farm_code"
                    required
                    value={selectedFarmCode}
                    onChange={(e) => setSelectedFarmCode(e.target.value)}
                  >
                    {farms.map((farm) => (
                      <option key={farm.farm_code} value={farm.farm_code}>
                        {farm.farm_name} ({farm.farm_code})
                      </option>
                    ))}
                  </Select>
                </FormField>
              )}

              <FormField
                label={isNe ? "कुन पशुको लागि? (वैकल्पिक)" : "Animal (optional)"}
                htmlFor="ap-animal"
              >
                <Select id="ap-animal" name="animal_code" defaultValue="">
                  <option value="">{isNe ? "सम्पूर्ण फार्मको परामर्श" : "Whole farm consultation"}</option>
                  {farmAnimals.map((animal) => (
                    <option key={animal.animal_code} value={animal.animal_code}>
                      {animal.animal_name || animal.animal_code}
                    </option>
                  ))}
                </Select>
              </FormField>

              {selectedVet && (
                <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3 text-xs sm:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-ink">
                      <UserCheck className="mr-1.5 inline size-4 text-brand-700" aria-hidden="true" />
                      {selectedVet.full_name}
                      {selectedVet.qualification ? ` · ${selectedVet.qualification}` : ""}
                    </p>
                    {selectedVet.specialization && (
                      <Badge tone="brand">{selectedVet.specialization}</Badge>
                    )}
                  </div>
                  <p className="mt-1.5 text-muted">
                    <Clock className="mr-1 inline size-3.5 text-brand-700" aria-hidden="true" />
                    <strong>{isNe ? "उपलब्ध दिन:" : "Available days:"}</strong>{" "}
                    {formatAvailableDays(selectedVet.available_days, isNe)}
                    {" · "}
                    <strong>{isNe ? "समय:" : "Hours:"}</strong>{" "}
                    {selectedVet.available_from ?? "09:00"} – {selectedVet.available_to ?? "17:00"}
                  </p>
                </div>
              )}

              <FormField label={isNe ? "भेटघाट मिति" : "Preferred date"} htmlFor="ap-date" required>
                <Input id="ap-date" name="appointment_date" type="date" min={today} defaultValue={today} required />
              </FormField>

              <FormField label={isNe ? "भेटघाट समय" : "Preferred time"} htmlFor="ap-slot" required>
                <Input
                  id="ap-slot"
                  name="appointment_slot"
                  type="time"
                  min={selectedVet?.available_from ?? undefined}
                  max={selectedVet?.available_to ?? undefined}
                  defaultValue={selectedVet?.available_from ?? "10:00"}
                  required
                />
              </FormField>

              <div className="sm:col-span-2">
                <FormField
                  label={isNe ? "समस्या वा परामर्शको कारण" : "Reason for consultation"}
                  htmlFor="ap-reason"
                  required
                >
                  <Textarea
                    id="ap-reason"
                    name="reason"
                    rows={2}
                    placeholder={
                      isNe
                        ? "जस्तै: गाईले खाना कम खाएको र दूध घटेको..."
                        : "Describe symptoms or reason for veterinary consultation..."
                    }
                    required
                  />
                </FormField>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={pending} className="w-full sm:w-auto">
                <CalendarClock className="size-4" aria-hidden="true" />
                {isNe ? "भेटघाट अनुरोध पठाउनुहोस्" : "Request Appointment"}
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Appointment History & Consultation Notes */}
      <Card padded={false} className="overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-base font-bold text-ink">
            {isNe ? "मेरा भेटघाट र परामर्श विवरण" : "My Appointments & Consultations"}
          </h2>
        </div>

        {appointments.length === 0 ? (
          <div className="p-5">
            <EmptyState
              compact
              title={isNe ? "अहिलेसम्म कुनै भेटघाट छैन" : "No appointments booked yet"}
              description={
                isNe
                  ? "तपाईंले पठाउनुभएको भेटघाट अनुरोध र डाक्टरको सल्लाह यहाँ देखिनेछ।"
                  : "Your booked consultations, statuses, and vet prescriptions will appear here."
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-line">
            {appointments.map((appointment) => {
              const badge = appointmentStatus(appointment.status, isNe);
              const isActionable = !["cancelled", "completed"].includes(appointment.status);
              const isRescheduling = rescheduleOpenId === appointment.id;
              const isConfirmingCancel = confirmCancelId === appointment.id;

              return (
                <div key={appointment.id} className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <p className="font-bold text-ink">
                        {appointment.veterinarian?.full_name ?? "—"}
                        {appointment.veterinarian?.qualification
                          ? ` (${appointment.veterinarian.qualification})`
                          : ""}
                      </p>
                      <p className="text-xs font-semibold text-brand-700">
                        {appointment.appointment_date
                          ? formatBusinessDate(appointment.appointment_date.slice(0, 10), locale)
                          : "—"}{" "}
                        · {appointment.appointment_slot}
                      </p>
                      <p className="text-xs text-muted">
                        {appointment.appointment_code}
                        {appointment.farm?.farm_name ? ` · ${appointment.farm.farm_name}` : ""}
                        {appointment.animal
                          ? ` · ${appointment.animal.animal_name || appointment.animal.animal_code}`
                          : ""}
                      </p>
                    </div>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                  </div>

                  <p className="text-sm text-ink">
                    <span className="font-semibold text-muted">
                      {isNe ? "कारण:" : "Reason:"}{" "}
                    </span>
                    {appointment.reason}
                  </p>

                  {(appointment.consultation_notes ||
                    appointment.clinical_observations ||
                    appointment.prescription ||
                    appointment.follow_up_date) && (
                    <div className="space-y-1.5 rounded-xl border border-[#cce9d8] bg-[#f4fbf7] p-3 text-xs text-ink">
                      <p className="font-bold text-[#008755]">
                        {isNe ? "डाक्टरको परामर्श र सिफारिस" : "Veterinarian Consultation Summary"}
                      </p>
                      {appointment.clinical_observations && (
                        <p>
                          <strong>{isNe ? "अवलोकन:" : "Observations:"}</strong>{" "}
                          {appointment.clinical_observations}
                        </p>
                      )}
                      {appointment.consultation_notes && (
                        <p>
                          <strong>{isNe ? "सल्लाह:" : "Advice / Notes:"}</strong>{" "}
                          {appointment.consultation_notes}
                        </p>
                      )}
                      {appointment.prescription && (
                        <p>
                          <strong>{isNe ? "औषधि / सिफारिस:" : "Prescription:"}</strong>{" "}
                          {appointment.prescription}
                        </p>
                      )}
                      {appointment.follow_up_date && (
                        <p>
                          <strong>{isNe ? "अर्को जाँच मिति:" : "Follow-up date:"}</strong>{" "}
                          {formatBusinessDate(appointment.follow_up_date.slice(0, 10), locale)}
                        </p>
                      )}
                    </div>
                  )}

                  {appointment.status === "cancelled" && appointment.cancellation_reason && (
                    <p className="text-xs text-danger-700">
                      {isNe ? "रद्द कारण:" : "Cancellation note:"} {appointment.cancellation_reason}
                    </p>
                  )}

                  {isActionable && (
                    <div className="space-y-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setRescheduleOpenId(isRescheduling ? null : appointment.id);
                            setConfirmCancelId(null);
                          }}
                        >
                          {isRescheduling
                            ? isNe
                              ? "बन्द गर्नुहोस्"
                              : "Close"
                            : isNe
                              ? "मिति / समय सार्नुहोस्"
                              : "Reschedule"}
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setConfirmCancelId(isConfirmingCancel ? null : appointment.id);
                            setRescheduleOpenId(null);
                          }}
                          disabled={pending}
                        >
                          {isNe ? "रद्द गर्नुहोस्" : "Cancel"}
                        </Button>
                      </div>

                      {isRescheduling && (
                        <form
                          onSubmit={(event) => reschedule(appointment.id, event)}
                          className="grid gap-3 rounded-xl border border-line bg-canvas/50 p-3 sm:grid-cols-3"
                        >
                          <FormField label={isNe ? "नयाँ मिति" : "New date"} htmlFor={`rd-${appointment.id}`}>
                            <Input
                              id={`rd-${appointment.id}`}
                              name="appointment_date"
                              type="date"
                              min={today}
                              defaultValue={appointment.appointment_date?.slice(0, 10) ?? today}
                              required
                            />
                          </FormField>
                          <FormField label={isNe ? "नयाँ समय" : "New time"} htmlFor={`rt-${appointment.id}`}>
                            <Input
                              id={`rt-${appointment.id}`}
                              name="appointment_slot"
                              type="time"
                              defaultValue={appointment.appointment_slot}
                              required
                            />
                          </FormField>
                          <div className="flex items-end">
                            <Button
                              type="submit"
                              size="sm"
                              loading={pending && busyId === appointment.id}
                              className="w-full"
                            >
                              {isNe ? "नयाँ समय सुरक्षित" : "Confirm New Time"}
                            </Button>
                          </div>
                        </form>
                      )}

                      {isConfirmingCancel && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger-200 bg-danger-50 p-3 text-xs">
                          <span className="font-semibold text-danger-800">
                            {isNe
                              ? "के तपाईं यो भेटघाट रद्द गर्न निश्चित हुनुहुन्छ?"
                              : "Are you sure you want to cancel this appointment?"}
                          </span>
                          <div className="flex gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={() => setConfirmCancelId(null)}
                            >
                              {isNe ? "होइन" : "Keep"}
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="danger"
                              loading={pending && busyId === appointment.id}
                              onClick={() => confirmCancel(appointment.id)}
                            >
                              {isNe ? "हो, रद्द गर्नुहोस्" : "Yes, Cancel"}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
