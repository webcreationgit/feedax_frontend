"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Select } from "@/components/ui/select";
import { useTranslation } from "@/hooks/use-translation";

const COOKIE = "feedax_admin_country";

function readCookie(): string {
  if (typeof document === "undefined") return "ALL";
  const match = document.cookie.split("; ").find((row) => row.startsWith(`${COOKIE}=`));
  return match?.split("=")[1]?.toUpperCase() || "ALL";
}

export function AdminCountrySelector() {
  const { locale } = useTranslation();
  const isNe = locale === "ne";
  const router = useRouter();
  const [value, setValue] = useState("ALL");

  useEffect(() => {
    setValue(readCookie());
  }, []);

  return (
    <Select
      aria-label={isNe ? "देश फिल्टर" : "Country filter"}
      value={value}
      className="h-9 w-[8.5rem] text-xs"
      onChange={(event) => {
        const next = event.target.value;
        setValue(next);
        document.cookie = `${COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      <option value="ALL">{isNe ? "सबै देश" : "All countries"}</option>
      <option value="NP">{isNe ? "नेपाल" : "Nepal"}</option>
      <option value="IN">{isNe ? "भारत" : "India"}</option>
    </Select>
  );
}
