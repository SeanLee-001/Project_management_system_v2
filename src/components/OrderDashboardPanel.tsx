"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";

interface OrderData {
  id: string;
  orderNumber: string;
  orderDate: string | null;
  contractCode: string;
  customerCode: string;
  customerName: string;
  materialCode: string;
  projectName: string;
  specification: string;
  quantity: string;
  deliveryDate: string | null;
  actualDeliveryDate: string | null;
  status: string;
  orderAmount: string | null;
  paymentTerms: string;
  createdAt: string;
}

export default function OrderDashboardPanel() {
  const t = useTranslations();

  const [orders, setOrders] = useState<OrderData[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "completed" | "paused" | "cancelled">("all");
  const [viewMode, setViewMode] = useState<"table" | "card">("table");
  const [showSearch, setShowSearch] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("order-items-per-page");
      if (saved) return parseInt(saved, 10);
    }
    return 10;
  });
  const [searchNumber, setSearchNumber] = useState("");
  const [searchCustomer, setSearchCustomer] = useState("");
  const [searchStatus, setSearchStatus] = useState("");
  const [searchStartDate, setSearchStartDate] = useState("");
  const [searchEndDate, setSearchEndDate] = useState("");

  const normalizeStatus = (status: string) => {
    if (status === "in_progress" || status === "pending") return "active";
    return status;
  };

  useEffect(() => {
    localStorage.setItem("order-items-per-page", itemsPerPage.toString());
  }, [itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterStatus]);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/orders");
      if (response.ok) {
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          const json = await response.json();
          if (json.success) setOrders(json.data || []);
        }
      }
    } catch (err) {
      console.error("获取订单数据失败:", err);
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
    const normalized = normalizeStatus(status);
    switch (normalized) {
      case "active": return t("order.statusActive");
      case "completed": return t("order.statusCompleted");
      case "paused": return t("order.statusPaused");
      case "cancelled": return t("order.statusCancelled");
      default: return status;
    }
  };

  const statusColor = (status: string) => {
    const normalized = normalizeStatus(status);
    switch (normalized) {
      case "active": return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "completed": return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "paused": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "cancelled": return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const filteredOrders = useMemo(() => {
    let result = orders;

    if (filterStatus !== "all") {
      result = result.filter((o) => normalizeStatus(o.status) === filterStatus);
    }
    if (searchNumber) {
      result = result.filter((o) =>
        o.orderNumber.toLowerCase().includes(searchNumber.toLowerCase())
      );
    }
    if (searchCustomer) {
      result = result.filter((o) =>
        o.customerName.toLowerCase().includes(searchCustomer.toLowerCase())
      );
    }
    if (searchStatus) {
      result = result.filter((o) => normalizeStatus(o.status) === searchStatus);
    }
    if (searchStartDate) {
      result = result.filter((o) => {
        if (!o.orderDate) return false;
        return new Date(o.orderDate) >= new Date(searchStartDate);
      });
    }
    if (searchEndDate) {
      result = result.filter((o) => {
        if (!o.orderDate) return false;
        return new Date(o.orderDate) <= new Date(searchEndDate);
      });
    }

    result = [...result].sort((a, b) => {
      const dateA = a.orderDate ? new Date(a.orderDate).getTime() : 0;
      const dateB = b.orderDate ? new Date(b.orderDate).getTime() : 0;
      return dateB - dateA;
    });

    return result;
  }, [orders, filterStatus, searchNumber, searchCustomer, searchStatus, searchStartDate, searchEndDate]);

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage) || 1;
  const paginatedOrders = filteredOrders.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const resetSearch = () => {
    setSearchNumber("");
    setSearchCustomer("");
    setSearchStatus("");
    setSearchStartDate("");
    setSearchEndDate("");
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t("common.loading")}</div>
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
            <span className="text-lg">📦</span>
            <div className="text-xs text-blue-600 dark:text-blue-400">{t("order.totalOrders")}</div>
          </div>
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{orders.length}</div>
        </div>
        <div
          onClick={() => setFilterStatus("active")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "active"
              ? "bg-blue-100 dark:bg-blue-900/40 border-blue-500 dark:border-blue-400 shadow-md"
              : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">🔄</span>
            <div className="text-xs text-blue-600 dark:text-blue-400">{t("order.statusActive")}</div>
          </div>
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">
            {orders.filter((o) => normalizeStatus(o.status) === "active").length}
          </div>
        </div>
        <div
          onClick={() => setFilterStatus("completed")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "completed"
              ? "bg-green-100 dark:bg-green-900/40 border-green-500 dark:border-green-400 shadow-md"
              : "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">✅</span>
            <div className="text-xs text-green-600 dark:text-green-400">{t("order.statusCompleted")}</div>
          </div>
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">
            {orders.filter((o) => normalizeStatus(o.status) === "completed").length}
          </div>
        </div>
        <div
          onClick={() => setFilterStatus("paused")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "paused"
              ? "bg-yellow-100 dark:bg-yellow-900/40 border-yellow-500 dark:border-yellow-400 shadow-md"
              : "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">⏸️</span>
            <div className="text-xs text-yellow-600 dark:text-yellow-400">{t("order.statusPaused")}</div>
          </div>
          <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
            {orders.filter((o) => normalizeStatus(o.status) === "paused").length}
          </div>
        </div>
        <div
          onClick={() => setFilterStatus("cancelled")}
          className={`p-3 rounded-lg border cursor-pointer transition-all ${
            filterStatus === "cancelled"
              ? "bg-red-100 dark:bg-red-900/40 border-red-500 dark:border-red-400 shadow-md"
              : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 hover:shadow-md"
          }`}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="text-lg">❌</span>
            <div className="text-xs text-red-600 dark:text-red-400">{t("order.statusCancelled")}</div>
          </div>
          <div className="text-2xl font-bold text-red-900 dark:text-red-100">
            {orders.filter((o) => normalizeStatus(o.status) === "cancelled").length}
          </div>
        </div>
      </div>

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
            {filteredOrders.length} {t("project.items")}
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
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("order.orderNumber")}</label>
              <input
                type="text"
                value={searchNumber}
                onChange={(e) => setSearchNumber(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
                placeholder={t("order.inputOrderNumber")}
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
                <option value="active">{t("order.statusActive")}</option>
                <option value="completed">{t("order.statusCompleted")}</option>
                <option value="paused">{t("order.statusPaused")}</option>
                <option value="cancelled">{t("order.statusCancelled")}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("order.orderDate")}</label>
              <input
                type="date"
                value={searchStartDate}
                onChange={(e) => setSearchStartDate(e.target.value)}
                className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{t("order.deliveryDate")}</label>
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
              onClick={() => {}}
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

      {/* 订单列表 */}
      {filteredOrders.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">{t("order.noData")}</div>
      ) : viewMode === "table" ? (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("order.orderNumber")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("customer.customerName")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("project.name")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("common.status")}</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("order.amount")}</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">{t("order.orderDate")}</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {paginatedOrders.map((order, index) => (
                <tr key={order.id || `ord-${index}`} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                  <td className="px-4 py-3 text-sm font-mono text-gray-900 dark:text-white">{order.orderNumber}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{order.customerName}</td>
                  <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">{order.projectName || "-"}</td>
                  <td className="px-4 py-3 text-sm">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${statusColor(order.status)}`}>
                      {statusLabel(order.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-right font-medium text-gray-900 dark:text-white">{formatAmount(order.orderAmount)}</td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">{formatDate(order.orderDate)}</td>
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
                {t("project.total")} {filteredOrders.length} {t("project.items")}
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
          {paginatedOrders.map((order, index) => (
            <div
              key={order.id || `ord-${index}`}
              className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
            >
              <div className="mb-3 flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{order.orderNumber}</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{order.customerName}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColor(order.status)}`}>
                  {statusLabel(order.status)}
                </span>
              </div>
              <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                {order.projectName && (
                  <div className="flex items-start gap-2">
                    <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                    </svg>
                    <span>{t("project.name")}: {order.projectName}</span>
                  </div>
                )}
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <span className="font-medium text-gray-900 dark:text-white">{formatAmount(order.orderAmount)}</span>
                </div>
                <div className="flex items-start gap-2">
                  <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{t("order.orderDate")}: {formatDate(order.orderDate)}</span>
                </div>
                {order.specification && (
                  <div className="flex items-start gap-2">
                    <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    <span>{t("order.specification")}: {order.specification}</span>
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
