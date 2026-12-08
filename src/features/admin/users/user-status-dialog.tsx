"use client";

import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useTranslation } from "@/hooks/use-translation";

import { updateUserStatusAction } from "./actions";
import type { AdminUserDetail } from "./types";

interface UserStatusDialogProps {
  user: { id: number; name: string; status: string | null };
  open: boolean;
  onClose: () => void;
  onSuccess?: (updated: AdminUserDetail) => void;
}

export function UserStatusDialog({
  user,
  open,
  onClose,
  onSuccess,
}: UserStatusDialogProps) {
  const { t } = useTranslation();
  const [targetStatus, setTargetStatus] = useState<"active" | "inactive" | "suspended">(
    user.status === "active" ? "inactive" : "active",
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await updateUserStatusAction(user.id, targetStatus);
    setLoading(false);

    if (res.success && res.data) {
      if (onSuccess) onSuccess(res.data);
      onClose();
    } else {
      setError(res.message);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} label={t("admin.users.changeStatus")}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <h3 className="text-base font-semibold text-ink">
            {t("admin.users.changeStatusFor")}: <span className="text-brand-700">{user.name}</span>
          </h3>
          <p className="mt-1 text-sm text-muted">
            {t("admin.users.changeStatusDescription")}
          </p>
        </div>

        {error && (
          <Alert tone="danger" title={t("common.error")}>
            {error}
          </Alert>
        )}

        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-muted">
            {t("admin.filters.status")}
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["active", "inactive", "suspended"] as const).map((status) => (
              <label
                key={status}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-control border p-3 text-center transition-all ${
                  targetStatus === status
                    ? "border-brand-500 bg-brand-50 font-medium text-brand-900 ring-2 ring-brand-500/20"
                    : "border-line bg-surface text-muted hover:bg-canvas hover:text-ink"
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={status}
                  checked={targetStatus === status}
                  onChange={() => setTargetStatus(status)}
                  className="sr-only"
                />
                <span className="capitalize">{status}</span>
              </label>
            ))}
          </div>
        </div>

        {targetStatus === "suspended" && (
          <Alert tone="warning" title={t("admin.users.suspendWarningTitle")}>
            {t("admin.users.suspendWarningText")}
          </Alert>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={onClose} disabled={loading}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" variant={targetStatus === "suspended" ? "danger" : "primary"} disabled={loading}>
            {loading ? t("common.saving") : t("common.confirm")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
