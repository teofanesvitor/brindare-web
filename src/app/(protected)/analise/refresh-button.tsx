"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

export function RefreshAnalyticsButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button type="button" onClick={() => startTransition(() => router.refresh())} disabled={pending}>
      <RefreshCw size={16} aria-hidden="true" />
      {pending ? "Atualizando..." : "Atualizar análise"}
    </button>
  );
}
