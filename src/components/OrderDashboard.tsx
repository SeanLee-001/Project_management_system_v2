"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useTranslations, useLocale } from "next-intl";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

interface OrderStatsData {
  status: { total: number; active: number; completed: number; paused: number; cancelled: number };
  delivery: { delivered: number; pending: number };
  payment: {
    prepayReceived: number; prepayCount: number;
    arrivalReceived: number; arrivalCount: number;
    acceptanceReceived: number; acceptanceCount: number;
    warrantyReceived: number; warrantyCount: number;
  };
  amount: { totalOrderAmount: number; totalCollected: number; totalPending: number };
  total: number;
  monthlyTrends: { month: string; count: number; amount: number }[];
}

interface OrderDashboardProps {
  year?: string;
  month?: string;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444"];

// 统计卡片组件 - 与 Dashboard.tsx 保持一致
function StatCard({
  title,
  value,
  icon,
  subtitle,
  highlight,
  highlightText,
}: {
  title: string;
  value: number;
  icon: string;
  subtitle?: string;
  highlight?: boolean;
  highlightText?: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">
            {title}
          </p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">
            {value}
          </p>
          {subtitle && (
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
              {subtitle}
            </p>
          )}
        </div>
        <div className="text-4xl">{icon}</div>
      </div>
      {highlight && highlightText && (
        <div className="mt-3">
          <span className="text-xs font-medium text-red-600 bg-red-100 dark:text-red-400 dark:bg-red-900/30 px-2 py-1 rounded-full">
            {highlightText}
          </span>
        </div>
      )}
    </div>
  );
}

// 图表卡片组件 - 与 Dashboard.tsx 保持一致
function ChartCard({
  title,
  children,
  className = "",
}: {
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        {title}
      </h3>
      {children}
    </div>
  );
}

export default function OrderDashboard({ year: initialYear, month: initialMonth }: OrderDashboardProps = {}) {
  const t = useTranslations();
  const locale = useLocale();
  const [data, setData] = useState<OrderStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [year, setYear] = useState(initialYear || String(new Date().getFullYear()));
  const [month, setMonth] = useState(initialMonth || "");

  // 返回订单管理的处理函数
  const handleBackToOrderManagement = () => {
    window.dispatchEvent(new CustomEvent('navigateToOrderManagement'));
  };

  useEffect(() => {
    fetchStats();
  }, [year, month]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (year) params.set("year", year);
      if (month) params.set("month", month);
      const res = await fetch(`/api/orders/stats?${params.toString()}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error("Invalid response format");
      }
      const result = await res.json();
      if (result.success) {
        setData(result.data);
      } else {
        setError(result.error || t("dashboard.fetchDataFailed"));
      }
    } catch (err) {
      setError(t("dashboard.networkRequestFailed"));
      console.error(t("order.fetchStatsFailed"), err);
    } finally {
      setLoading(false);
    }
  };

  const statusPieData = useMemo(() => {
    if (!data) return [];
    return [
      { name: t("order.statusActive"), value: data.status.active },
      { name: t("order.statusCompleted"), value: data.status.completed },
      { name: t("order.statusPaused"), value: data.status.paused },
      { name: t("order.statusCancelled"), value: data.status.cancelled },
    ].filter((item) => item.value > 0);
  }, [data]);

  const paymentStageData = useMemo(() => {
    if (!data) return [];
    return [
      { name: t("order.prepayment"), received: data.payment.prepayReceived, total: data.payment.prepayCount },
      { name: t("order.progressPayment"), received: data.payment.arrivalReceived, total: data.payment.arrivalCount },
      { name: t("order.finalPayment"), received: data.payment.acceptanceReceived, total: data.payment.acceptanceCount },
      { name: t("order.warranty"), received: data.payment.warrantyReceived, total: data.payment.warrantyCount },
    ];
  }, [data]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t("common.loading")}</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">{error || t("common.error")}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 顶部操作栏 */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-end gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          {/* 年份选择 */}
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            {Array.from({ length: 5 }, (_, i) => {
              const y = new Date().getFullYear() - i;
              return <option key={y} value={y}>{y}{t("project.year")}</option>;
            })}
          </select>
          {/* 月份选择 */}
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            <option value="">{t("order.allYear")}</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{i + 1}{t("project.month")}</option>
            ))}
          </select>
          {/* 返回订单管理按钮 */}
          <button
            onClick={handleBackToOrderManagement}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-2 text-sm font-medium text-white shadow-md hover:shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            {t("order.backToOrderManagement")}
          </button>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 订单总数 */}
        <StatCard
          title={t("order.totalOrders")}
          value={data.total}
          icon="📦"
          subtitle={`${t("order.deliveredOrders")}: ${data.delivery.delivered}`}
        />
        {/* 进行中 */}
        <StatCard
          title={t("order.statusActive")}
          value={data.status.active}
          icon="🔄"
          subtitle={`¥${(data.amount.totalOrderAmount / (data.total || 1)).toFixed(0)}`}
        />
        {/* 已完成 */}
        <StatCard
          title={t("order.statusCompleted")}
          value={data.status.completed}
          icon="✅"
        />
        {/* 已暂停 */}
        <StatCard
          title={t("order.statusPaused")}
          value={data.status.paused}
          icon="⏸️"
        />
        {/* 已取消 */}
        <StatCard
          title={t("order.statusCancelled")}
          value={data.status.cancelled}
          icon="❌"
        />
        {/* 订单总金额 */}
        <StatCard
          title={t("order.totalAmount")}
          value={Math.round(data.amount.totalOrderAmount)}
          icon="💰"
          subtitle={t("order.currency")}
        />
        {/* 已收款 */}
        <StatCard
          title={t("order.received")}
          value={Math.round(data.amount.totalCollected)}
          icon="💵"
          subtitle={t("order.currency")}
        />
        {/* 未收款 */}
        <StatCard
          title={t("order.unreceived")}
          value={Math.round(data.amount.totalPending)}
          icon="⏳"
          subtitle={t("order.currency")}
          highlight={data.amount.totalPending > 0}
          highlightText={`${t("order.unreceived")}: ¥${data.amount.totalPending.toFixed(2)}`}
        />
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 订单状态分布 */}
        <ChartCard title={t("order.status")}>
          {statusPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusPieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {statusPieData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              {t("order.noData")}
            </div>
          )}
        </ChartCard>

        {/* 月度接单数量趋势 */}
        <ChartCard title={t("order.monthlyTrend")}>
          {data.monthlyTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#3b82f6" name={t("order.totalOrders")} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              {t("order.noData")}
            </div>
          )}
        </ChartCard>

        {/* 月度订单金额趋势 */}
        <ChartCard title={t("order.amountTrend")} className="lg:col-span-2">
          {data.monthlyTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => `${(v / 10000).toFixed(0)}万`} />
                <Tooltip formatter={(value) => [`¥${Number(value).toLocaleString()}`, t("order.amount")] as [string, string]} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="amount"
                  name={t("order.amount")}
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              {t("order.noData")}
            </div>
          )}
        </ChartCard>

        {/* 各阶段收款执行状况 */}
        <ChartCard title={t("order.paymentDetails")} className="lg:col-span-2">
          {paymentStageData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={paymentStageData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="total" name={t("order.unreceived")} fill="#e5e7eb" radius={[4, 4, 0, 0]} />
                <Bar dataKey="received" name={t("order.received")} fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500 dark:text-gray-400">
              {t("order.noData")}
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
