"use client";

import { useState, useEffect, useCallback } from "react";
import { Check, X, Undo2, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";

interface GeneralApproval {
  id: string;
  requestNumber: string;
  requestType: string;
  requestId: string;
  title: string;
  content: string;
  status: string;
  applicantId: string;
  applicantName: string;
  currentApproverId: string;
  currentApproverName: string;
  currentStep: string;
  totalSteps: string;
  approvalDate: string | null;
  approvalNote: string | null;
  relatedData: string | null;
  createdAt: string;
  updatedAt: string | null;
}

interface GeneralApprovalViewProps {
  userId?: string;
  userRole?: string;
  targetApprovalId?: string | null;
  onApprovalViewed?: () => void;
  onApprovalCompleted?: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  order: "order",
  contract: "contract",
  purchase_order: "type_purchase_order_label",
  contract_approval: "type_contract_approval_label",
};
const STATUS_LABELS: Record<string, string> = {
  pending: "pending",
  approved: "approved",
  rejected: "rejected",
  cancelled: "cancelled",
};
const STEP_LABELS: Record<string, string> = {
  level1: "level1",
  level2: "level2",
  level3: "level3",
};

export default function GeneralApprovalView({
  userId,
  userRole,
  targetApprovalId: initialTargetApprovalId,
  onApprovalCompleted,
}: GeneralApprovalViewProps) {
  const t = useTranslations("generalApproval");
  const [approvals, setApprovals] = useState<GeneralApproval[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // 保存 pageSize 到localStorage
  useEffect(() => {
    const saved = localStorage.getItem("general-approvals-page-size");
    if (saved) setPageSize(parseInt(saved, 10));
  }, []);
  useEffect(() => {
    localStorage.setItem("general-approvals-page-size", pageSize.toString());
  }, [pageSize]);

  // 翻页时重置高亮
  useEffect(() => {
    const totalPages = Math.ceil(approvals.length / pageSize);
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    } else if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages);
    }
  }, [approvals.length, pageSize, currentPage]);

  const fetchApprovals = useCallback(async () => {
    try {
      const res = await fetch("/api/approvals");
      const json = await res.json();
      if (json.success) {
        const sorted = (json.data || []).sort((a: GeneralApproval, b: GeneralApproval) => {
          if (a.status === "pending" && b.status !== "pending") return -1;
          if (a.status !== "pending" && b.status === "pending") return 1;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        });
        setApprovals(sorted);
      }
    } catch (error) {
      console.error("Error fetching general approvals:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchApprovals();
  }, [fetchApprovals]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (initialTargetApprovalId && !isLoading) {
      setHighlightId(initialTargetApprovalId);
      timer = setTimeout(() => {
        setHighlightId(null);
      }, 4000);
    }
    return () => { if (timer) clearTimeout(timer); };
  }, [initialTargetApprovalId, isLoading]);

  const isAdmin = (() => {
    const roleStr = String(userRole || "");
    return roleStr === "system_admin" || roleStr === "admin" || roleStr.includes("管理员");
  })();

  const handleApprove = async (approval: GeneralApproval) => {
    setActionLoading(approval.id);
    try {
      const endpoint = isAdmin && approval.currentApproverId !== userId
        ? `/api/approvals/${approval.id}/force-approve`
        : `/api/approvals/${approval.id}/approve`;
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approverId: userId,
          approverName: userRole === "system_admin" ? t("generalApproval.systemAdmin") : (approval.applicantName || t("generalApproval.admin")),
          note: isAdmin && approval.currentApproverId !== userId ? t("generalApproval.adminForceApprove") : "",
        }),
      });
      const json = await res.json();
      if (json.success) {
        alert(t("generalApproval.approved"));
        fetchApprovals();
        if (onApprovalCompleted) onApprovalCompleted();
      } else {
        alert(json.error || t("generalApproval.approvalFailed"));
      }
    } catch (error) {
      console.error("Error approving:", error);
      alert(t("generalApproval.approvalFailed"));
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!rejectingId) return;
    setActionLoading(rejectingId);
    try {
      const res = await fetch(`/api/approvals/${rejectingId}/reject`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          approverId: userId,
          approverName: t("generalApproval.admin"),
          note: rejectNote,
        }),
      });
      const json = await res.json();
      if (json.success) {
        alert(t("generalApproval.rejected"));
        setShowRejectDialog(false);
        setRejectingId(null);
        setRejectNote("");
        fetchApprovals();
        if (onApprovalCompleted) onApprovalCompleted();
      } else {
        alert(json.error || t("generalApproval.operationFailed"));
      }
    } catch (error) {
      console.error("Error rejecting:", error);
      alert(t("generalApproval.operationFailed"));
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancel = async (approval: GeneralApproval) => {
    if (!confirm(t("generalApproval.confirmCancel"))) return;
    setActionLoading(approval.id);
    try {
      const res = await fetch(`/api/approvals/${approval.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const json = await res.json();
      if (json.success) {
        alert(t("generalApproval.cancelled"));
        fetchApprovals();
        if (onApprovalCompleted) onApprovalCompleted();
      } else {
        alert(json.error || t("generalApproval.cancelFailed"));
      }
    } catch (error) {
      console.error("Error cancelling:", error);
      alert(t("generalApproval.cancelFailed"));
    } finally {
      setActionLoading(null);
    }
  };

  const canApprove = (approval: GeneralApproval) => {
    if (approval.status !== "pending") return false;
    if (isAdmin) return true;
    return approval.currentApproverId === userId;
  };

  const canCancel = (approval: GeneralApproval) => {
    if (approval.status !== "pending") return false;
    return approval.applicantId === userId || isAdmin;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-5 h-5 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">{t("generalApproval.loading")}</span>
      </div>
    );
  }

  if (approvals.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        {t("generalApproval.noData")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* All approvals table */}
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-semibold text-gray-900">{t("generalApproval.title")}</h3>
            <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-xs font-medium">
              {approvals.length} {t("generalApproval.countUnit")}
            </span>
          </div>
          <button
            onClick={fetchApprovals}
            className="h-8 w-8 flex items-center justify-center rounded-md hover:bg-gray-100"
          >
            <RefreshCw className="w-4 h-4 text-gray-400" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thRequestNumber")}</th>
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thTitle")}</th>
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thType")}</th>
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thApplicant")}</th>
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thProgress")}</th>
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thStatus")}</th>
                <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thTime")}</th>
                <th className="text-center text-sm font-semibold text-gray-900 px-4 py-3">{t("generalApproval.thActions")}</th>
              </tr>
            </thead>
            <tbody>
              {approvals.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((approval) => (
                <tr
                  key={approval.id}
                  className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                    highlightId === approval.id ? "bg-blue-50 ring-2 ring-blue-500" : ""
                  }`}
                >
                  <td className="px-4 py-3 text-sm font-mono text-gray-600">{approval.requestNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 max-w-[200px] truncate">
                    {approval.title}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {TYPE_LABELS[approval.requestType] ? t(TYPE_LABELS[approval.requestType]) : approval.requestType}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">{approval.applicantName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {t(STEP_LABELS[approval.currentStep] || approval.currentStep)}
                    {approval.totalSteps && ` / ${t(STEP_LABELS[approval.totalSteps] || approval.totalSteps)}`}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      approval.status === "pending"
                        ? "bg-orange-100 text-orange-700"
                        : approval.status === "approved"
                        ? "bg-emerald-100 text-emerald-700"
                        : approval.status === "rejected"
                        ? "bg-red-100 text-red-700"
                        : "bg-gray-100 text-gray-700"
                    }`}>
                      {t(STATUS_LABELS[approval.status] || approval.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500">
                    {new Date(approval.createdAt).toLocaleString("zh-CN")}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      {approval.status === "pending" && canApprove(approval) && (
                        <>
                          <button
                            onClick={() => handleApprove(approval)}
                            disabled={actionLoading === approval.id}
                            className="h-7 px-2 rounded text-xs bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                            title={t("generalApproval.approve")}
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => { setRejectingId(approval.id); setShowRejectDialog(true); }}
                            disabled={actionLoading === approval.id}
                            className="h-7 px-2 rounded text-xs border border-red-300 text-red-600 hover:bg-red-50 disabled:opacity-50"
                            title={t("generalApproval.reject")}
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </>
                      )}
                      {approval.status === "pending" && canCancel(approval) && (
                        <button
                          onClick={() => handleCancel(approval)}
                          disabled={actionLoading === approval.id}
                          className="h-7 px-2 rounded text-xs border border-gray-300 text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                          title={t("generalApproval.undo")}
                        >
                          <Undo2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between gap-4 border-t border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium text-gray-700">{t("generalApproval.perPage")} </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(parseInt(e.target.value, 10));
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-red-500 focus:border-red-500 cursor-pointer"
            >
              <option value="10">{t("generalApproval.items10")}</option>
              <option value="20">{t("generalApproval.items20")}</option>
              <option value="50">{t("generalApproval.items50")}</option>
              <option value="100">{t("generalApproval.items100")}</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">{t("generalApproval.totalRecords", { total: approvals.length })}</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("generalApproval.firstPage")}
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("generalApproval.prevPage")}
              </button>
              <span className="text-sm text-gray-600 px-2">
                {t("generalApproval.pageInfo", { current: currentPage, total: Math.ceil(approvals.length / pageSize) || 1 })}
              </span>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(Math.ceil(approvals.length / pageSize) || 1, prev + 1))}
                disabled={currentPage >= Math.ceil(approvals.length / pageSize)}
                className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("generalApproval.nextPage")}
              </button>
              <button
                onClick={() => setCurrentPage(Math.ceil(approvals.length / pageSize) || 1)}
                disabled={currentPage >= Math.ceil(approvals.length / pageSize)}
                className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {t("generalApproval.lastPage")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Dialog */}
      {showRejectDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-xl">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">{t("generalApproval.rejectTitle")}</h3>
            <textarea
              value={rejectNote}
              onChange={(e) => setRejectNote(e.target.value)}
              placeholder={t("generalApproval.rejectPlaceholder")}
              className="w-full h-24 rounded-lg border border-gray-200 p-3 text-sm resize-none focus:outline-none focus:border-red-400"
            />
            <div className="flex justify-end gap-3 mt-4">
              <button
                onClick={() => { setShowRejectDialog(false); setRejectingId(null); setRejectNote(""); }}
                className="h-9 px-4 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50"
              >
                {t("common.cancel")}
              </button>
              <button
                onClick={handleReject}
                className="h-9 px-4 rounded-lg bg-red-600 text-white text-sm hover:bg-red-700"
              >
                {t("generalApproval.confirmReject")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
