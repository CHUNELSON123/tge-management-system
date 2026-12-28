"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { adminMembersService, AdminMembersRequestError } from "../services/admin-members.service";
import type { AdminMembershipApplicationDetail } from "../types/admin-members.types";

export function useAdminMembershipApplication(applicationId: string) {
  const router = useRouter();
  const [application, setApplication] = useState<AdminMembershipApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem("tge.accessToken") ?? sessionStorage.getItem("tge.accessToken");
    if (!token) { router.replace("/admin/login"); return; }
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset state for the active application request.
    setLoading(true); setFailed(false); setErrorMessage("");
    adminMembersService.getApplication(token, applicationId, controller.signal)
      .then((result) => { if (!controller.signal.aborted) setApplication(result); })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = error instanceof AdminMembersRequestError ? error.status : 0;
        if (status === 401) { localStorage.removeItem("tge.accessToken"); sessionStorage.removeItem("tge.accessToken"); router.replace("/admin/login"); }
        else if (status === 403) router.replace("/portal");
        else { setErrorMessage(error instanceof Error ? error.message : "Unknown request error"); setFailed(true); }
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [applicationId, router, version]);

  async function decide(decision: "approve" | "reject", reason?: string) {
    const token = localStorage.getItem("tge.accessToken") ?? sessionStorage.getItem("tge.accessToken");
    if (!token) { router.replace("/admin/login"); return false; }
    setBusy(true); setMessage("");
    try {
      if (decision === "approve") {
        const result = await adminMembersService.approveApplication(token, applicationId);
        setMessage(result.invitationSent ? "approved" : "approved-email-failed");
      } else {
        const result = await adminMembersService.rejectApplication(token, applicationId, reason ?? "");
        setMessage(result.notificationSent ? "rejected" : "rejected-email-failed");
      }
      setVersion((value) => value + 1);
      return true;
    } catch (error) {
      const status = error instanceof AdminMembersRequestError ? error.status : 0;
      if (status === 401) { localStorage.removeItem("tge.accessToken"); sessionStorage.removeItem("tge.accessToken"); router.replace("/admin/login"); }
      else setMessage(status === 409 ? "already-reviewed" : "decision-failed");
      return false;
    } finally { setBusy(false); }
  }

  return { application, loading, failed, errorMessage, busy, message, decide, retry: () => setVersion((value) => value + 1) };
}
