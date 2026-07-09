"use client";

import { useState, useEffect } from "react";
import { useTranslations, useLocale } from "next-intl";
import { ResizableTable, Column } from "@/components/ResizableTable";

interface SystemLog {
  id: string;
  action: string;
  resource: string | null;
  resourceId: string | null;
  userId: string | null;
  username: string | null;
  fullName: string | null;
  details: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  status: string;
  errorMessage: string | null;
  createdAt: string;
}

// 格式化 JSON 内容为可读文本
function formatJsonDetail(detail: string): string {
  try {
    const parsed = JSON.parse(detail);
    return formatJsonObject(parsed, 0);
  } catch {
    return detail;
  }
}

function formatJsonObject(obj: any, indent: number): string {
  const pad = "  ".repeat(indent);
  if (obj === null || obj === undefined) return String(obj);
  if (typeof obj === "string" || typeof obj === "number" || typeof obj === "boolean") return String(obj);
  if (Array.isArray(obj)) {
    if (obj.length === 0) return "[]";
    const items = obj.map(item => `${pad}  - ${formatJsonObject(item, indent + 1)}`).join("\n");
    return `[${items}\n${pad}]`;
  }
  if (typeof obj === "object") {
    const entries = Object.entries(obj);
    if (entries.length === 0) return "{}";
    const items = entries.map(([key, value]) => {
      const formattedValue = formatJsonObject(value, indent + 1);
      return `${pad}  ${key}: ${formattedValue}`;
    }).join("\n");
    return `{\n${items}\n${pad}}`;
  }
  return String(obj);
}

// 尝试从详情中提取关键信息
function extractKeyInfo(detail: string | null): string {
  if (!detail) return "-";
  
  // 如果是 JSON，尝试解析并提取关键字段
  if (detail.startsWith("{") || detail.startsWith("[")) {
    try {
      const parsed = JSON.parse(detail);
      
      // 提取常见关键字段
      const keyFields = ["message", "error", "errorMsg", "errorMessage", "msg", "description", "reason", "tip"];
      for (const field of keyFields) {
        if (parsed[field] && typeof parsed[field] === "string") {
          return parsed[field];
        }
      }
      
      // 如果没有找到关键字段，返回格式化后的 JSON
      const formatted = formatJsonDetail(detail);
      return formatted.length > 500 ? formatted.substring(0, 500) + "..." : formatted;
    } catch {
      // 解析失败，返回原文
      return detail.length > 200 ? detail.substring(0, 200) + "..." : detail;
    }
  }
  
  return detail;
}

// 详情字段中文标签映射
const DETAIL_FIELD_LABELS_ZH: Record<string, string> = {
  action: "操作",
  error: "错误",
  message: "消息",
  msg: "消息",
  description: "描述",
  reason: "原因",
  tip: "提示",
  username: "用户名",
  userId: "用户ID",
  resource: "资源",
  resourceId: "资源ID",
  status: "状态",
  result: "结果",
  ip: "IP地址",
  oldValue: "原值",
  newValue: "新值",
  changes: "变更",
  target: "目标",
  amount: "金额",
  count: "数量",
  name: "名称",
  type: "类型",
  id: "ID",
  url: "URL",
  method: "方法",
  code: "编码",
  email: "邮箱",
  role: "角色",
  department: "部门",
};

const DETAIL_FIELD_LABELS_EN: Record<string, string> = {
  action: "Action",
  error: "Error",
  message: "Message",
  msg: "Message",
  description: "Description",
  reason: "Reason",
  tip: "Tip",
  username: "Username",
  userId: "User ID",
  resource: "Resource",
  resourceId: "Resource ID",
  status: "Status",
  result: "Result",
  ip: "IP Address",
  oldValue: "Old Value",
  newValue: "New Value",
  changes: "Changes",
  target: "Target",
  amount: "Amount",
  count: "Count",
  name: "Name",
  type: "Type",
  id: "ID",
  url: "URL",
  method: "Method",
  code: "Code",
  email: "Email",
  role: "Role",
  department: "Department",
};

// 将详情内容渲染为可读的键值对
function renderDetailContent(detail: string | null, locale: string): React.ReactNode {
  if (!detail) return <span className="text-gray-400 dark:text-gray-500">-</span>;

  if ((detail.startsWith("{") && detail.endsWith("}")) || (detail.startsWith("[") && detail.endsWith("]"))) {
    try {
      const parsed = JSON.parse(detail);
      const labels = locale === "en" ? DETAIL_FIELD_LABELS_EN : DETAIL_FIELD_LABELS_ZH;

      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        const entries = Object.entries(parsed);
        if (entries.length === 0) return <span className="text-gray-400 dark:text-gray-500">-</span>;
        return (
          <div className="space-y-2">
            {entries.map(([key, value]) => {
              const label = labels[key] || key;
              const displayValue = value === null ? "-" : value === "" ? "-" : typeof value === "object" ? JSON.stringify(value) : String(value);
              return (
                <div key={key} className="flex gap-3">
                  <span className="text-xs font-medium text-gray-500 dark:text-gray-400 min-w-[80px] shrink-0">{label}</span>
                  <span className="text-sm text-gray-900 dark:text-white break-all">{displayValue}</span>
                </div>
              );
            })}
          </div>
        );
      } else if (Array.isArray(parsed)) {
        return (
          <div className="space-y-1">
            {parsed.map((item, idx) => (
              <div key={idx} className="text-sm text-gray-900 dark:text-white">
                {typeof item === "object" ? JSON.stringify(item) : String(item)}
              </div>
            ))}
          </div>
        );
      }
    } catch {
      // fall through to plain text
    }
  }

  return <div className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap break-all">{detail}</div>;
}

const ERROR_DETAIL_KEYS = [
  "Unauthorized",
  "Forbidden",
  "Not Found",
  "Internal Server Error",
  "Bad Request",
  "Invalid credentials",
  "Token expired",
  "Invalid token",
  "Token 已过期",
  "无效的 token",
  "Permission denied",
  "Resource not found",
  "Duplicate entry",
  "Foreign key constraint",
  "Connection refused",
  "Connection timeout",
  "Network error",
  "Rate limit exceeded",
  "File too large",
  "Unsupported file type",
  "Validation error",
  "Create failed",
  "Update failed",
  "Delete failed",
  "Query failed",
  "Login failed",
  "Logout failed",
  "Password change failed",
  "Import failed",
  "Export failed",
  "Upload failed",
  "Download failed",
  "Failed to fetch",
  "Failed to login",
  "Failed to create",
  "Failed to update",
  "Failed to delete",
  "Failed to fetch data",
  "Failed to save",
  "Failed to process",
  "数据库错误",
  "认证失败",
  "验证失败",
  "参数错误",
  "数据不存在",
  "数据已存在",
  "操作失败",
  "系统繁忙",
  "服务不可用",
  "请求超时",
  "ERR_",
  "ECONNREFUSED",
  "ETIMEDOUT",
  "ENOTFOUND",
] as const;

function translateDetail(
  detail: string | null,
  t: (key: string) => string
): string {
  if (!detail) return "-";

  // JSON-like error strings - format them nicely
  if (detail.startsWith("{") || detail.startsWith("[")) {
    return extractKeyInfo(detail);
  }

  // Non-ASCII content (Chinese, Japanese, etc.) - return as-is
  if (/[^\x00-\x7F]/.test(detail)) return detail;

  // 去除前后的空白字符
  detail = detail.trim();

  // 如果详情很短且看起来是错误代码，返回友好的错误提示
  if (
    detail.length < 50 &&
    (detail.startsWith("ERR_") ||
      detail.startsWith("E") ||
      detail.startsWith("Failed"))
  ) {
    // 先尝试精确匹配
    const exactMatch = t(`error_detail.${detail}`);
    if (exactMatch !== `error_detail.${detail}`) {
      return exactMatch;
    }
    // 再尝试部分匹配
    for (const key of ERROR_DETAIL_KEYS) {
      if (detail.includes(key)) {
        const translation = t(`error_detail.${key}`);
        if (translation !== `error_detail.${key}`) {
          return translation;
        }
      }
    }
    // 如果是常见错误代码前缀，返回通用提示
    if (detail.startsWith("ERR_"))
      return t("alert_export_failed") + "，请稍后查看日志详情";
    if (detail.startsWith("ECONN")) return t("error_detail.ECONNREFUSED");
    if (detail.startsWith("ETIM")) return t("error_detail.ETIMEDOUT");
    if (detail.startsWith("Failed to"))
      return t("error_detail.Failed to fetch");
  }

  // 精确匹配
  const exactTranslation = t(`error_detail.${detail}`);
  if (exactTranslation !== `error_detail.${detail}`)
    return exactTranslation;

  // 部分匹配 - 找到最长的匹配键
  let bestMatch = "";
  let bestTranslation = "";
  for (const key of ERROR_DETAIL_KEYS) {
    if (detail.includes(key) && key.length > bestMatch.length) {
      bestMatch = key;
      const tr = t(`error_detail.${key}`);
      if (tr !== `error_detail.${key}`) {
        bestTranslation = tr;
      }
    }
  }
  if (bestTranslation) {
    // 如果有额外信息，附加在后面
    const extraInfo = detail.replace(bestMatch, "").trim();
    if (extraInfo && extraInfo.length < 200) {
      return `${bestTranslation}${extraInfo ? ` - ${extraInfo}` : ""}`;
    }
    return bestTranslation;
  }

  // 如果详情是技术错误信息，尝试提取关键信息并翻译
  if (detail.includes("Error:") || detail.includes("error:")) {
    const errorPart = detail.split(/Error:|error:/)[1]?.trim();
    if (errorPart) {
      const translated = translateDetail(errorPart, t);
      return translated !== "-" ? translated : detail;
    }
  }

  // 其他情况返回原文 (但限制长度)
  if (detail.length > 300) {
    return detail.substring(0, 280) + "...";
  }

  return detail;
}

export default function SystemLogManagement() {
  const t = useTranslations("systemLogManagement");
  const locale = useLocale();
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [selectedLog, setSelectedLog] = useState<SystemLog | null>(null);

  // 过滤条件
  const [filters, setFilters] = useState({
    action: "",
    resource: "",
    status: "",
    search: "",
  });

  // 操作类型选项
  const actionOptions = [
    { value: "", label: t("allActions") },
    { value: "login", label: t("action_login") },
    { value: "logout", label: t("action_logout") },
    { value: "create", label: t("action_create") },
    { value: "update", label: t("action_update") },
    { value: "delete", label: t("action_delete") },
    { value: "approve", label: t("action_approve") },
    { value: "reject", label: t("action_reject") },
    { value: "reset_password", label: t("action_reset_password") },
    { value: "change_password", label: t("action_change_password") },
    { value: "import", label: t("action_import") },
    { value: "export", label: t("action_export") },
  ];

  // 资源类型选项
  const resourceOptions = [
    { value: "", label: t("allResources") },
    { value: "user", label: t("resource_user") },
    { value: "project", label: t("resource_project") },
    { value: "task", label: t("resource_task") },
    { value: "customer", label: t("resource_customer") },
    { value: "contract", label: t("resource_contract") },
    { value: "order", label: t("resource_order") },
    { value: "product", label: t("resource_product") },
    { value: "message", label: t("resource_message") },
    { value: "system", label: t("resource_system") },
  ];

  // 状态选项
  const statusOptions = [
    { value: "", label: t("allStatus") },
    { value: "success", label: t("status_success") },
    { value: "failed", label: t("status_failed") },
  ];

  useEffect(() => {
    fetchLogs();
  }, [page, limit, filters]);

  const fetchLogs = async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        ...(filters.action && { action: filters.action }),
        ...(filters.resource && { resource: filters.resource }),
        ...(filters.status && { status: filters.status }),
        ...(filters.search && { search: filters.search }),
      });

      const res = await fetch(`/api/system-logs?${params}`, { credentials: "include" });
      const json = await res.json();
      if (json.success) {
        setLogs(json.data);
        setTotal(json.total);
        setTotalPages(json.totalPages ?? 0);
      }
    } catch (error) {
      console.error(t("alert_export_failed"), error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteLog = async (logId: string) => {
    if (!confirm(t("confirm_delete_log"))) return;

    try {
      const res = await fetch(`/api/system-logs/${logId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        await fetchLogs();
      }
    } catch (error) {
      console.error(t("alert_delete_failed"), error);
      alert(t("alert_delete_failed"));
    }
  };

  const handleDeleteAllLogs = async () => {
    if (!confirm(t("confirm_clear_all"))) return;

    try {
      const res = await fetch("/api/system-logs", {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json();
      if (json.success) {
        alert(t("alert_cleared_count").replace("{count}", json.count.toString()));
        await fetchLogs();
      } else {
        alert(t("alert_clear_failed"));
      }
    } catch (error) {
      console.error(t("alert_clear_failed"), error);
      alert(t("alert_clear_failed"));
    }
  };

  const handleDeleteOldLogs = async (days: number) => {
    if (!confirm(t("confirm_delete_old").replace("{days}", days.toString())))
      return;

    try {
      const res = await fetch(`/api/system-logs?days=${days}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = await res.json();
      if (json.success) {
        alert(
          t("alert_deleted_count").replace("{count}", json.count.toString())
        );
        await fetchLogs();
      } else {
        alert(t("alert_delete_old_failed"));
      }
    } catch (error) {
      console.error(t("alert_delete_old_failed"), error);
      alert(t("alert_delete_old_failed"));
    }
  };

  const handleExportLogs = async () => {
    if (total === 0) {
      alert(t("alert_no_export"));
      return;
    }

    setIsExporting(true);
    try {
      const params = new URLSearchParams({
        ...(filters.action && { action: filters.action }),
        ...(filters.resource && { resource: filters.resource }),
        ...(filters.status && { status: filters.status }),
        ...(filters.search && { search: filters.search }),
      });

      const res = await fetch(`/api/system-logs/export?${params}`, { credentials: "include" });

      if (!res.ok) {
        throw new Error(t("alert_export_failed"));
      }

      // 下载文件
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download =
        res.headers
          .get("Content-Disposition")
          ?.match(/filename="([^"]+)"/)?.[1] ||
        `${t("download_filename")}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      alert(t("alert_export_success"));
    } catch (error) {
      console.error(t("alert_export_failed"), error);
      alert(t("alert_export_failed"));
    } finally {
      setIsExporting(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  const formatAction = (action: string) => {
    const option = actionOptions.find((opt) => opt.value === action);
    return option?.label || action;
  };

  const formatResource = (resource: string | null) => {
    if (!resource) return "-";
    const option = resourceOptions.find((opt) => opt.value === resource);
    return option?.label || resource;
  };

  const formatStatus = (status: string) => {
    return status === "success"
      ? t("status_success")
      : status === "failed"
        ? t("status_failed")
        : status;
  };

  // 获取操作中文名称
  const getActionLabel = (action: string) => {
    const option = actionOptions.find((opt) => opt.value === action);
    return option?.label || action;
  };

  // 获取资源中文名称
  const getResourceLabel = (resource: string | null) => {
    if (!resource) return "-";
    const option = resourceOptions.find((opt) => opt.value === resource);
    return option?.label || resource;
  };

  const columns: Column<SystemLog>[] = [
    {
      key: "action",
      title: t("label_action"),
      width: 120,
      sortable: true,
      render: (value) => (
        <span className="font-medium text-gray-900 dark:text-white">
          {getActionLabel(value)}
        </span>
      ),
    },
    {
      key: "resource",
      title: t("label_resource"),
      width: 100,
      sortable: true,
      render: (value) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {getResourceLabel(value)}
        </span>
      ),
    },
    {
      key: "user",
      title: t("label_user"),
      width: 150,
      sortable: false,
      render: (_, row) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-white">
            {row.fullName || row.username || "-"}
          </div>
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {row.username ? `@${row.username}` : ""}
          </div>
        </div>
      ),
    },
    {
      key: "details",
      title: t("label_details"),
      width: 250,
      sortable: false,
      render: (value, row) => {
        let detailText = translateDetail(value, t);
        if (row.resourceId) {
          detailText =
            detailText !== "-"
              ? `${detailText} (ID: ${row.resourceId})`
              : row.resourceId || "-";
        }
        return (
          <div className="flex items-center gap-2">
            <div className="flex-1 text-sm text-gray-600 dark:text-gray-400 line-clamp-2 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400" onClick={() => setSelectedLog(row)}>
              {detailText}
            </div>
            <button
              onClick={() => setSelectedLog(row)}
              className="text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
            >
              {t("viewDetail")}
            </button>
          </div>
        );
      },
    },
    {
      key: "status",
      title: t("label_status"),
      width: 100,
      sortable: true,
      render: (value) => (
        <span
          className={`rounded-full px-2 py-1 text-xs font-medium ${
            value === "success"
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
              : value === "failed"
                ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300"
          }`}
        >
          {formatStatus(value)}
        </span>
      ),
    },
    {
      key: "ipAddress",
      title: t("label_ip"),
      width: 140,
      sortable: false,
      render: (value) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {value || "-"}
        </span>
      ),
    },
    {
      key: "createdAt",
      title: t("label_time"),
      width: 180,
      sortable: true,
      render: (value) => (
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {formatDate(value)}
        </span>
      ),
    },
    {
      key: "actions",
      title: t("label_operations"),
      width: 100,
      sortable: false,
      render: (_, row) => (
        <div className="flex gap-2 justify-end">
          <button
            onClick={() => handleDeleteLog(row.id)}
            className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
          >
            {t("column_delete")}
          </button>
        </div>
      ),
    },
  ];

  const perPageLabels = [
    t("perPage_10"),
    t("perPage_20"),
    t("perPage_50"),
    t("perPage_100"),
  ];

  return (
    <div>
      <div className="mb-6 flex justify-between items-center flex-wrap gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t("pageTitle")}
          </h2>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            {t("pageSubtitle")}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={handleExportLogs}
            disabled={isExporting || total === 0}
            className="rounded-md bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed dark:bg-green-500 dark:hover:bg-green-600"
          >
            {isExporting ? t("btn_exporting") : t("btn_export")}
          </button>
          <button
            onClick={() => handleDeleteOldLogs(30)}
            className="rounded-md bg-yellow-600 px-4 py-2 text-white transition-colors hover:bg-yellow-700 dark:bg-yellow-500 dark:hover:bg-yellow-600"
          >
            {t("btn_delete_old_30")}
          </button>
          <button
            onClick={() => handleDeleteOldLogs(90)}
            className="rounded-md bg-orange-600 px-4 py-2 text-white transition-colors hover:bg-orange-700 dark:bg-orange-500 dark:hover:bg-orange-600"
          >
            {t("btn_delete_old_90")}
          </button>
          <button
            onClick={handleDeleteAllLogs}
            className="rounded-md bg-red-600 px-4 py-2 text-white transition-colors hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
          >
            {t("btn_clear_all")}
          </button>
        </div>
      </div>

      {/* 过滤条件 */}
      <div className="mb-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("filter_action")}
            </label>
            <select
              value={filters.action}
              onChange={(e) => setFilters({ ...filters, action: e.target.value })}
              className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              {actionOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("filter_resource")}
            </label>
            <select
              value={filters.resource}
              onChange={(e) =>
                setFilters({ ...filters, resource: e.target.value })
              }
              className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              {resourceOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("filter_status")}
            </label>
            <select
              value={filters.status}
              onChange={(e) =>
                setFilters({ ...filters, status: e.target.value })
              }
              className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("filter_action")}
            </label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) =>
                setFilters({ ...filters, search: e.target.value })
              }
              placeholder={t("filter_search_placeholder")}
              className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          {t("loading")}
        </div>
      ) : logs.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="text-lg font-medium text-gray-900 dark:text-white">
            {t("no_logs_title")}
          </p>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            {t("no_logs_subtitle")}
          </p>
        </div>
      ) : (
        <>
          <div className="overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
            <ResizableTable
              columns={columns}
              data={logs}
              storageKey="system-logs"
            />
          </div>

          {/* 分页 */}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {t("pagination_info", {
                total,
                page: page.toString(),
                totalPages: (totalPages ?? 0).toString(),
              })}
            </div>
            <div className="flex items-center gap-2">
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(parseInt(e.target.value));
                  setPage(1);
                }}
                className="rounded-md border border-gray-300 px-3 py-1.5 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="10">{perPageLabels[0]}</option>
                <option value="20">{perPageLabels[1]}</option>
                <option value="50">{perPageLabels[2]}</option>
                <option value="100">
                  {perPageLabels[3]}
                </option>
              </select>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-md bg-gray-200 px-3 py-1.5 text-gray-700 disabled:opacity-50 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
              >
                {t("btn_prev")}
              </button>
              <button
                onClick={() =>
                  setPage((p) => Math.min(totalPages, p + 1))
                }
                disabled={page === totalPages}
                className="rounded-md bg-gray-200 px-3 py-1.5 text-gray-700 disabled:opacity-50 hover:bg-gray-300 dark:bg-gray-600 dark:text-gray-300 dark:hover:bg-gray-500"
              >
                {t("btn_next")}
              </button>
            </div>
          </div>
        </>
      )}
      
      {/* 详情弹窗 */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={() => setSelectedLog(null)}>
          <div className="w-full max-w-2xl max-h-[80vh] overflow-auto rounded-xl bg-white dark:bg-gray-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 flex items-center justify-between border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 px-6 py-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t("detailTitle")}</h3>
              <button onClick={() => setSelectedLog(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t("detail_action")}</div>
                  <div className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{getActionLabel(selectedLog.action)}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t("detail_resource")}</div>
                  <div className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{getResourceLabel(selectedLog.resource)}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t("detail_user")}</div>
                  <div className="mt-1 text-sm font-medium text-gray-900 dark:text-white">{selectedLog.fullName || selectedLog.username || "-"}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t("detail_status")}</div>
                  <div className="mt-1">
                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${
                      selectedLog.status === "success"
                        ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
                        : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400"
                    }`}>
                      {formatStatus(selectedLog.status)}
                    </span>
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t("detail_ip")}</div>
                  <div className="mt-1 text-sm text-gray-900 dark:text-white">{selectedLog.ipAddress || "-"}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">{t("detail_time")}</div>
                  <div className="mt-1 text-sm text-gray-900 dark:text-white">{formatDate(selectedLog.createdAt)}</div>
                </div>
              </div>
              
              <div>
                <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">{t("detail_details")}</div>
                <div className="rounded-lg bg-gray-50 dark:bg-gray-900 p-4 border border-gray-200 dark:border-gray-700 max-h-64 overflow-auto">
                  {renderDetailContent(selectedLog.details, locale)}
                </div>
              </div>
              
              {selectedLog.errorMessage && (
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">{t("detail_error")}</div>
                  <div className="rounded-lg bg-red-50 dark:bg-red-900/20 p-4 border border-red-200 dark:border-red-800 max-h-40 overflow-auto">
                    {renderDetailContent(selectedLog.errorMessage, locale)}
                  </div>
                </div>
              )}
              
              {selectedLog.userAgent && (
                <div>
                  <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">{t("detail_useragent")}</div>
                  <div className="rounded-lg bg-gray-50 dark:bg-gray-900 p-4 border border-gray-200 dark:border-gray-700">
                    <pre className="text-xs text-gray-600 dark:text-gray-400 whitespace-pre-wrap font-mono max-h-32 overflow-auto">
                      {selectedLog.userAgent}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
