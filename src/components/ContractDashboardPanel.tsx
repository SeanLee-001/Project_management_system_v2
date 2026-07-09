"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";

interface ContractData {
  id: string;
  contractCode: string;
  contractName: string;
  contractDate: string | null;
  customerCode: string;
  customerId: string;
  customerName: string;
  contractAmount: string | null;
  technicalManager: string | null;
  technicalPhone: string | null;
  procurementManager: string | null;
  procurementPhone: string | null;
  attachment1Url: string | null;
  attachment2Url: string | null;
  attachment3Url: string | null;
  status: "active" | "expired" | "terminated" | "draft";
  approvalStatus: string;
  createdAt: string;
  updatedAt: string | null;
}

interface StatsData {
  total: number;
  active: number;
  expired: number;
  terminated: number;
  draft: number;
  totalAmount: number;
  activeAmount: number;
  expiredAmount: number;
  terminatedAmount: number;
  newContracts: number;
  monthlyStats: Array<{ month: string; count: number; amount: number }>;
}

export default function ContractDashboardPanel() {
  const t = useTranslations();
  const ct = useTranslations("contractDashboard");

  const [contracts, setContracts] = useState<ContractData[]>([]);
  const [stats, setStats] = useState<StatsData | null>(null);
  const [loading, setLoading] = useState(true);

  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "expired" | "terminated" | "draft">("all");
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [showSearch, setShowSearch] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("contract-items-per-page");
      if (saved) return parseInt(saved, 10);
    }
    return 10;
  });
  const [searchName, setSearchName] = useState("");
  const [searchCode, setSearchCode] = useState("");
  const [searchCustomer, setSearchCustomer] = useState("");
  const [searchStatus, setSearchStatus] = useState("");
  const [searchStartDate, setSearchStartDate] = useState("");
  const [searchEndDate, setSearchEndDate] = useState("");

  useEffect(() => {
    localStorage.setItem("contract-items-per-page", itemsPerPage.toString());
  }, [itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [contractsRes, statsRes] = await Promise.all([
        fetch("/api/contracts"),
        fetch("/api/contracts/stats"),
      ]);

      if (contractsRes.ok) {
        const ct1 = contractsRes.headers.get("content-type") || "";
        if (ct1.includes("application/json")) {
          const json = await contractsRes.json();
          if (json.success) setContracts(json.data || []);
        }
      }
      if (statsRes.ok) {
        const ct2 = statsRes.headers.get("content-type") || "";
        if (ct2.includes("application/json")) {
          const json = await statsRes.json();
          if (json.success) setStats(json.data);
        }
      }
    } catch (err) {
      console.error("获取合同数据失败:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: string | null) => {
    if (!amount) return "-";
    const num = parseFloat(amount);
    if (isNaN(num)) return "-";
    return `¥${num.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatDate = (dateStr: string | null) => {
    if (!dateStr) return "-";
    const d = new Date(dateStr);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case "active": return ct("activeLabel");
      case "expired": return ct("expiredLabel");
      case "terminated": return ct("terminatedLabel");
      case "draft": return ct("draftLabel");
      default: return status;
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "expired": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "terminated": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      case "draft": return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const filteredContracts = useMemo(() => {
    let result = contracts;

    if (filterStatus !== "all") {
      result = result.filter((c) => c.status === filterStatus);
    }
    if (searchName) {
      result = result.filter((c) =>
        c.contractName.toLowerCase().includes(searchName.toLowerCase())
      );
    }
    if (searchCode) {
      result = result.filter((c) =>
        c.contractCode.toLowerCase().includes(searchCode.toLowerCase())
      );
    }
    if (searchCustomer) {
      result = result.filter((c) =>
        c.customerName.toLowerCase().includes(searchCustomer.toLowerCase())
      );
    }
    if (searchStatus) {
      result = result.filter((c) => c.status === searchStatus);
    }
    if (searchStartDate) {
      result = result.filter((c) => {
        if (!c.contractDate) return false;
        return new Date(c.contractDate) >= new Date(searchStartDate);
      });
    }
    if (searchEndDate) {
      result = result.filter((c) => {
        if (!c.contractDate) return false;
        return new Date(c.contractDate) <= new Date(searchEndDate);
      });
    }

    result = [...result].sort((a, b) => {
      const dateA = a.contractDate ? new Date(a.contractDate).getTime() : 0;
      const dateB = b.contractDate ? new Date(b.contractDate).getTime() : 0;
      return dateB - dateA;
    });

    return result;
  }, [contracts, filterStatus, searchName, searchCode, searchCustomer, searchStatus, searchStartDate, searchEndDate]);

  const totalPages = Math.ceil(filteredContracts.length / itemsPerPage) || 1;
  const paginatedContracts = filteredContracts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const resetSearch = () => {
    setSearchName("");
    setSearchCode("");
    setSearchCustomer("");
    setSearchStatus("");
    setSearchStartDate("");
    setSearchEndDate("");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{ct("loading")}</div>
      </div>
    );
  }

  return (
    <div>
      {/* 统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
        <div
          onClick={() => setFilterStatus("all")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "all"
              ? "bg-blue-100 dark:bg-blue-900/40 border-blue-500 dark:border-blue-400 shadow-md"
              : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">📋</span>
            <div className="text-xs text-blue-600 dark:text-blue-400">{ct("totalContractsCount")}</div>
          </div>
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{contracts.length}</div>
        </div>
        <div
          onClick={() => setFilterStatus("active")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "active"
              ? "bg-green-100 dark:bg-green-900/40 border-green-500 dark:border-green-400 shadow-md"
              : "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">✅</span>
            <div className="text-xs text-green-600 dark:text-green-400">{ct("activeLabel")}</div>
          </div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">{stats?.active ?? 0}</div>
        </div>
        <div
          onClick={() => setFilterStatus("expired")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "expired"
              ? "bg-yellow-100 dark:bg-yellow-900/40 border-yellow-500 dark:border-yellow-400 shadow-md"
              : "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">⚠️</span>
            <div className="text-xs text-yellow-600 dark:text-yellow-400">{ct("expiredLabel")}</div>
          </div>
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">{stats?.expired ?? 0}</div>
        </div>
        <div
          onClick={() => setFilterStatus("terminated")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "terminated"
              ? "bg-red-100 dark:bg-red-900/40 border-red-500 dark:border-red-400 shadow-md"
              : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">❌</span>
            <div className="text-xs text-red-600 dark:text-red-400">{ct("terminatedLabel")}</div>
          </div>
          <div className="text-2xl font-bold text-red-900 dark:text-red-100">{stats?.terminated ?? 0}</div>
        </div>
        <div
          onClick={() => setFilterStatus("draft")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "draft"
              ? "bg-gray-100 dark:bg-gray-600/40 border-gray-500 dark:border-gray-400 shadow-md"
              : "bg-gray-50 dark:bg-gray-700/30 border-gray-200 dark:border-gray-700 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">📝</span>
            <div className="text-xs text-gray-600 dark:text-gray-400">{ct("draftLabel")}</div>
          </div>
          <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">{stats?.draft ?? 0}</div>
        </div>
      </div>

      {/* 总金额概览 */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
          <div className="p-3 rounded-lg border bg-indigo-50 dark:bg-indigo-900/20 border-indigo-200 dark:border-indigo-800">
            <div className="text-xs text-indigo-600 dark:text-indigo-400 mb-1">{ct("totalContractAmount")}</div>
            <div className="text-lg font-bold text-indigo-900 dark:text-indigo-100">
              ¥{(stats.totalAmount / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="p-3 rounded-lg border bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
            <div className="text-xs text-emerald-600 dark:text-emerald-400 mb-1">{ct("activeContractAmount")}</div>
            <div className="text-lg font-bold text-emerald-900 dark:text-emerald-100">
              ¥{(stats.activeAmount / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="p-3 rounded-lg border bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
            <div className="text-xs text-amber-600 dark:text-amber-400 mb-1">{ct("expiredContractAmount")}</div>
            <div className="text-lg font-bold text-amber-900 dark:text-amber-100">
              ¥{(stats.expiredAmount / 10000).toFixed(1)}万
            </div>
          </div>
          <div className="p-3 rounded-lg border bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800">
            <div className="text-xs text-rose-600 dark:text-rose-400 mb-1">{ct("terminatedContractAmount")}</div>
            <div className="text-lg font-bold text-rose-900 dark:text-rose-100">
              ¥{(stats.terminatedAmount / 10000).toFixed(1)}万
            </div>
          </div>
        </div>
      )}

      {/* 视图切换和搜索按钮 */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
          >
            {showSearch ? t("project.collapseQuery") : t("project.advancedQuery")}
          </button>
          <span className="text-sm text-gray-500 dark:text-gray-400">
            {filteredContracts.length} {t("project.items")}
          </span>
        </div>
        <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1 dark:bg-gray-700">
          <button
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === "table"
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            {t("project.table")}
          </button>
          <button
            onClick={() => setViewMode("card")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              viewMode === "card"
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
            {t("dashboard.cardView")}
          </button>
        </div>
      </div>

      {/* 高级查询 */}
      {showSearch && (
        <div className="mb-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("project.name")}</label>
              <input
                type="text"
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
                placeholder={t("project.inputName")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("project.code")}</label>
              <input
                type="text"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
                placeholder={t("project.inputProjectCode")}
              />
            </div>
            <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("customer.customerName")}</label>
            <input
              type="text"
              value={searchCustomer}
              onChange={(e) => setSearchCustomer(e.target.value)}
              className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
              placeholder={t("customerSearch.placeholder")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("project.status")}</label>
              <select
                value={searchStatus}
                onChange={(e) => setSearchStatus(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
              >
                <option value="">{t("common.all")}</option>
                <option value="active">{ct("activeLabel")}</option>
                <option value="expired">{ct("expiredLabel")}</option>
                <option value="terminated">{ct("terminatedLabel")}</option>
                <option value="draft">{ct("draftLabel")}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("project.startDate")}</label>
              <input
                type="date"
                value={searchStartDate}
                onChange={(e) => setSearchStartDate(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("project.endDate")}</label>
              <input
                type="date"
                value={searchEndDate}
                onChange={(e) => setSearchEndDate(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
              />
            </div>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={resetSearch}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
            >
              {t("project.search")}
            </button>
            <button
              onClick={resetSearch}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
            >
              {t("common.reset")}
            </button>
          </div>
        </div>
      )}

      {/* 合同列表 */}
      {filteredContracts.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">{ct("noData")}</div>
      ) : viewMode === "table" ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("project.code")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("project.name")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("customer.name")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("common.status")}</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{ct("contractAmount")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("contractDashboard.contractDate")}</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {paginatedContracts.map((contract, index) => (
                <tr key={contract.id || `ct-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3 text-sm font-mono text-gray-900 dark:text-white">{contract.contractCode}</td>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">{contract.contractName}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{contract.customerName}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(contract.status)}`}>
                      {statusLabel(contract.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-gray-900 dark:text-white">{formatAmount(contract.contractAmount)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{formatDate(contract.contractDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* 分页 */}
          <div className="mt-4 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">{t("project.perPage")}{t("common.colon")}</span>
              <select
                value={itemsPerPage}
                onChange={(e) => {
                  setItemsPerPage(parseInt(e.target.value, 10));
                  setCurrentPage(1);
                }}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
              >
                <option value="10">10 {t("project.items")}</option>
                <option value="20">20 {t("project.items")}</option>
                <option value="50">50 {t("project.items")}</option>
                <option value="100">100 {t("project.items")}</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {t("project.total")} {filteredContracts.length} {t("project.items")}
              </span>
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
              >
                {t("project.firstPage")}
              </button>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
              >
                {t("project.previous")}
              </button>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {t("project.page")} {currentPage} / {totalPages} {t("project.page")}
              </span>
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage >= totalPages}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
              >
                {t("project.next")}
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage >= totalPages}
                className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
              >
                {t("project.lastPage")}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {paginatedContracts.map((contract, index) => (
            <div
              key={contract.id || `ct-${index}`}
              className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{contract.contractName}</h3>
                  <p className="mt-1 text-sm font-mono text-gray-500 dark:text-gray-400">{contract.contractCode}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(contract.status)}`}>
                  {statusLabel(contract.status)}
                </span>
              </div>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  <span>{t("customer.customerName")}: {contract.customerName}</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-medium text-gray-900 dark:text-white">{formatAmount(contract.contractAmount)}</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{formatDate(contract.contractDate)}</span>
                </div>
                {contract.technicalManager && (
                  <div className="flex items-start gap-2">
                    <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                    <span>{t("contractDashboard.technicalManager")}: {contract.technicalManager}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
