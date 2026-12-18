"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useI18n } from "@/i18n/client";
import { apiError, http } from "@/lib/http";

export function useAdminFetch<T>(url: string, version = 0) {
  const { d } = useI18n();
  const key = `${url}#${version}`;
  const [state, setState] = useState<{ key: string; data: T | null }>({ key: "", data: null });

  useEffect(() => {
    let alive = true;
    http
      .get<T>(url)
      .then(({ data }) => alive && setState({ key, data }))
      .catch((e) => {
        if (!alive) return;
        toast.error(apiError(e, d.errors.NETWORK).message);
        setState((s) => ({ ...s, key }));
      });
    return () => {
      alive = false;
    };
  }, [url, key, d.errors.NETWORK]);

  return { data: state.data, loading: state.key !== key };
}
