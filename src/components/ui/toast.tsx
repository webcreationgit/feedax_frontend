"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
} from "lucide-react";
import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/utils/cn";

export type ToastTone = "success" | "error" | "warning" | "info";

export interface ToastOptions {
  tone?: ToastTone;
  title?: string;
  message: string;
  durationMs?: number;
}

interface ToastItem extends Required<Pick<ToastOptions, "tone" | "message">> {
  id: string;
  title?: string;
  durationMs: number;
}

interface ToastContextValue {
  show: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
  success: (message: string, title?: string) => string;
  error: (message: string, title?: string) => string;
  warning: (message: string, title?: string) => string;
  info: (message: string, title?: string) => string;
  queueSuccess: (message: string, title?: string) => void;
}

const MAX_TOASTS = 4;

const noopToast: ToastContextValue = {
  show: () => "",
  dismiss: () => {},
  success: () => "",
  error: () => "",
  warning: () => "",
  info: () => "",
  queueSuccess: () => {},
};

const ToastContext = createContext<ToastContextValue>(noopToast);

const toneConfig: Record<
  ToastTone,
  {
    border: string;
    accent: string;
    iconBg: string;
    iconColor: string;
    Icon: typeof Info;
  }
> = {
  success: {
    border: "border-brand-600/25",
    accent: "bg-brand-600",
    iconBg: "bg-brand-50",
    iconColor: "text-brand-600",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-danger-200",
    accent: "bg-danger-600",
    iconBg: "bg-danger-50",
    iconColor: "text-danger-600",
    Icon: AlertCircle,
  },
  warning: {
    border: "border-warning-200",
    accent: "bg-warning-600",
    iconBg: "bg-warning-50",
    iconColor: "text-warning-600",
    Icon: AlertTriangle,
  },
  info: {
    border: "border-info-200",
    accent: "bg-info-600",
    iconBg: "bg-info-50",
    iconColor: "text-info-600",
    Icon: Info,
  },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const counterRef = useRef(0);
  const pendingNavToastRef = useRef<{
    options: ToastOptions;
    fromPath: string | null;
  } | null>(null);

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers.values()) {
        clearTimeout(timer);
      }
      timers.clear();
    };
  }, []);

  const show = useCallback(
    ({ tone = "info", title, message, durationMs }: ToastOptions): string => {
      const cleanMessage = message.trim();
      if (!cleanMessage) return "";

      const id = `toast-${Date.now()}-${++counterRef.current}`;
      const resolvedDuration = durationMs ?? (tone === "error" ? 5500 : 3800);

      setToasts((prev) => {
        const next = [
          ...prev.filter(
            (existing) =>
              !(existing.tone === tone && existing.message === cleanMessage),
          ),
          {
            id,
            tone,
            title,
            message: cleanMessage,
            durationMs: resolvedDuration,
          },
        ];
        return next.slice(-MAX_TOASTS);
      });

      if (resolvedDuration > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, resolvedDuration);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss],
  );

  const queueSuccess = useCallback(
    (message: string, title?: string) => {
      pendingNavToastRef.current = {
        options: { tone: "success", message, title },
        fromPath: pathname,
      };
    },
    [pathname],
  );

  useEffect(() => {
    const pending = pendingNavToastRef.current;
    if (!pending || pathname === pending.fromPath) return;
    pendingNavToastRef.current = null;
    const timer = setTimeout(() => {
      show(pending.options);
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname, show]);

  const value = useMemo<ToastContextValue>(
    () => ({
      show,
      dismiss,
      success: (message, title) => show({ tone: "success", message, title }),
      error: (message, title) => show({ tone: "error", message, title }),
      warning: (message, title) => show({ tone: "warning", message, title }),
      info: (message, title) => show({ tone: "info", message, title }),
      queueSuccess,
    }),
    [dismiss, queueSuccess, show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 top-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:right-5 sm:top-5"
      >
        {toasts.map((item) => {
          const style = toneConfig[item.tone];
          const Icon = style.Icon;
          return (
            <div
              key={item.id}
              role={item.tone === "error" ? "alert" : "status"}
              className={cn(
                "pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-[6px] border bg-surface px-3.5 py-3 shadow-elevated transition-all",
                style.border,
              )}
            >
              <span
                aria-hidden="true"
                className={cn("absolute inset-y-0 left-0 w-1", style.accent)}
              />
              <span
                className={cn(
                  "mt-0.5 grid size-7 shrink-0 place-items-center rounded-full",
                  style.iconBg,
                  style.iconColor,
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 font-['Nunito',sans-serif]">
                {item.title && (
                  <p className="text-[13px] font-bold leading-snug text-ink">
                    {item.title}
                  </p>
                )}
                <p className="text-[13px] leading-snug text-ink/90 break-words">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="grid size-6 shrink-0 cursor-pointer place-items-center rounded text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
