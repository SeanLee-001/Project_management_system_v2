"use client";

import React, { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

interface ContractDashboardData {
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
  monthlyStats: Array<{
    month: string;
    count: number;
    amount: number;
  }>;
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#6b7280"];
const STATUS_COLORS: Record<string, string> = {
  active: "#10b981",
  expired: "#f59e0b",
  terminated: "#ef4444",
  draft: "#8b5cf6",
};

function StatCard({
  title,
  value,
  icon,
  subtitle,
  highlight,
  highlightText,
}: {
  title: string;
  value: number | string;
  icon: string;
  subtitle?: string;
  highlight?: boolean;
  highlightText?: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
          <p className="text-3xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
          {subtitle && <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">{subtitle}</p>}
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

function ChartCard({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">{title}</h3>
      {children}
    </div>
  );
}

export default function ContractDashboard() {
  const [data, setData] = useState<ContractDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const t = useTranslations("contractDashboard");
  const root = useTranslations();

  const handleBackToContractManagement = () => {
    window.dispatchEvent(new CustomEvent("navigateToContractManagement"));
  };

  useEffect(() => {
    fetchStats();
  }, [days]);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch(`/api/contracts/stats?days=${days}`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) throw new Error("Invalid response format");
      const result = await response.json();
      if (result.success) setData(result.data);
      else setError(result.error || t("loading"));
    } catch (err) {
      setError(t("loading"));
      console.error("获取合同统计数据失败:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatAmount = (amount: number) => {
    return `¥${amount.toLocaleString("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const formatShortAmount = (amount: number) => {
    if (amount >= 100000000) return `${(amount / 100000000).toFixed(2)}亿`;
    if (amount >= 10000) return `${(amount / 10000).toFixed(1)}万`;
    return `¥${amount.toFixed(0)}`;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">{t("loading")}</div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-500">{error || t("loading")}</div>
      </div>
    );
  }

  const pieData = [
    { name: t("activeLabel"), value: data.active },
    { name: t("expiredLabel"), value: data.expired },
    { name: t("terminatedLabel"), value: data.terminated },
    { name: t("draftLabel"), value: data.draft },
  ].filter((item) => item.value > 0);

  const statusAmountData = [
    { name: t("activeLabel"), amount: data.activeAmount },
    { name: t("expiredLabel"), amount: data.expiredAmount },
    { name: t("terminatedLabel"), amount: data.terminatedAmount },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
          >
            <option value={7}>{t("last7Days")}</option>
            <option value={30}>{t("last30Days")}</option>
            <option value={90}>{t("last90Days")}</option>
            <option value={180}>{t("last180Days")}</option>
            <option value={365}>{t("lastYear")}</option>
          </select>
          <button
            onClick={handleBackToContractManagement}
            className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 px-4 py-2 text-sm font-medium text-white shadow-md hover:shadow-lg hover:from-blue-600 hover:to-blue-700 transition-all"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            {t("backToContractManagement")}
          </button>
        </div>
      </div>

      {/* 第一行统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title={t("totalContractsCount")} value={data.total} icon="📋" subtitle={`${t("new")}: ${data.newContracts}`} />
        <StatCard title={t("totalContractAmount")} value={formatShortAmount(data.totalAmount)} icon="💰" subtitle={`${t("activeRate")}: ${data.total > 0 ? Math.round((data.active / data.total) * 100) : 0}%`} />
        <StatCard title={t("avgContractAmount")} value={formatShortAmount(data.total > 0 ? data.totalAmount / data.total : 0)} icon="📊" subtitle={t("percentOfTotal")} />
        <StatCard title={t("activeLabel")} value={data.active} icon="✅" subtitle={formatShortAmount(data.activeAmount)} highlight={data.expired > 0} highlightText={`${t("expiredLabel")}: ${data.expired}`} />
      </div>

      {/* 第二行金额统计卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3 rounded-lg border bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800">
          <div className="text-xs text-emerald-600 dark:text-emerald-400">{t("activeLabel")}</div>
          <div className="text-lg font-bold text-emerald-900 dark:text-emerald-100 mt-1">
            {formatShortAmount(data.activeAmount)} <span className="text-xs font-normal">{data.active}{t("units")}</span>
          </div>
        </div>
        <div className="p-3 rounded-lg border bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800">
          <div className="text-xs text-amber-600 dark:text-amber-400">{t("expiredLabel")}</div>
          <div className="text-lg font-bold text-amber-900 dark:text-amber-100 mt-1">
            {formatShortAmount(data.expiredAmount)} <span className="text-xs font-normal">{data.expired}{t("units")}</span>
          </div>
        </div>
        <div className="p-3 rounded-lg border bg-rose-50 dark:bg-rose-900/20 border-rose-200 dark:border-rose-800">
          <div className="text-xs text-rose-600 dark:text-rose-400">{t("terminatedLabel")}</div>
          <div className="text-lg font-bold text-rose-900 dark:text-rose-100 mt-1">
            {formatShortAmount(data.terminatedAmount)} <span className="text-xs font-normal">{data.terminated}{t("units")}</span>
          </div>
        </div>
        <div className="p-3 rounded-lg border bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800">
          <div className="text-xs text-purple-600 dark:text-purple-400">{t("draftLabel")}</div>
          <div className="text-lg font-bold text-purple-900 dark:text-purple-100 mt-1">
            <span className="text-xs font-normal">{data.draft}{t("units")}</span>
          </div>
        </div>
      </div>

      {/* 图表区域 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 合同状态分布 */}
        <ChartCard title={t("contractStatusDistribution")}>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">{t("noData")}</div>
          )}
        </ChartCard>

        {/* 各状态合同金额 */}
        <ChartCard title={t("statusAmountDistribution")}>
          {statusAmountData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={statusAmountData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(v) => formatShortAmount(v)} />
                <Tooltip formatter={(value, name) => [formatAmount(value as number), name as string]} />
                <Bar dataKey="amount" name={t("contractAmount")} radius={[6, 6, 0, 0]}>
                  {statusAmountData.map((entry) => (
                    <Cell key={`cell-${entry.name}`} fill={STATUS_COLORS[entry.name === t("activeLabel") ? "active" : entry.name === t("expiredLabel") ? "expired" : "terminated"] || "#3b82f6"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">{t("noData")}</div>
          )}
        </ChartCard>

        {/* 月度合同数量趋势 */}
        <ChartCard title={t("monthlyContractCount")}>
          {data.monthlyStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.monthlyStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip formatter={(value, name) => [value as number, name as string]} />
                <Bar dataKey="count" fill="#3b82f6" name={t("contractCount")} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">{t("noData")}</div>
          )}
        </ChartCard>

        {/* 月度合同金额趋势 */}
        <ChartCard title={t("monthlyAmountTrend")}>
          {data.monthlyStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={data.monthlyStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(v) => formatShortAmount(v)} />
                <Tooltip formatter={(value, name) => [formatAmount(value as number), name as string]} />
                <Legend />
                <Area type="monotone" dataKey="amount" stroke="#10b981" fill="#10b981" fillOpacity={0.2} name={t("contractAmount")} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">{t("noData")}</div>
          )}
        </ChartCard>

        {/* 月度数量+金额组合图 */}
        <ChartCard title={t("monthlyOverview")} className="lg:col-span-2">
          {data.monthlyStats.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.monthlyStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis yAxisId="left" orientation="left" />
                <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => formatShortAmount(v)} />
                <Tooltip formatter={(value, name) => [name === "amount" ? formatAmount(value as number) : value as number, name as string]} />
                <Legend />
                <Bar yAxisId="left" dataKey="count" fill="#3b82f6" name={t("contractCount")} radius={[6, 6, 0, 0]} />
                <Line yAxisId="right" type="monotone" dataKey="amount" stroke="#ef4444" name={t("contractAmount")} strokeWidth={2} dot={{ r: 4 }} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-64 text-gray-500">{t("noData")}</div>
          )}
        </ChartCard>
      </div>

      {/* 汇总数据表 */}
      <ChartCard title={t("summaryStats")}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-2 px-3 font-medium text-gray-600 dark:text-gray-400">{root("project.status")}</th>
                <th className="text-right py-2 px-3 font-medium text-gray-600 dark:text-gray-400">{t("contractCount")}</th>
                <th className="text-right py-2 px-3 font-medium text-gray-600 dark:text-gray-400">{t("contractAmount")}</th>
                <th className="text-right py-2 px-3 font-medium text-gray-600 dark:text-gray-400">{t("avgContractAmount")}</th>
                <th className="text-right py-2 px-3 font-medium text-gray-600 dark:text-gray-400">{t("percentOfTotal")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              <tr>
                <td className="py-2 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    {t("activeLabel")}
                  </span>
                </td>
                <td className="text-right py-2 px-3 font-medium">{data.active}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.activeAmount)}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.active > 0 ? data.activeAmount / data.active : 0)}</td>
                <td className="text-right py-2 px-3">{data.total > 0 ? ((data.active / data.total) * 100).toFixed(1) : 0}%</td>
              </tr>
              <tr>
                <td className="py-2 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                    {t("expiredLabel")}
                  </span>
                </td>
                <td className="text-right py-2 px-3 font-medium">{data.expired}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.expiredAmount)}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.expired > 0 ? data.expiredAmount / data.expired : 0)}</td>
                <td className="text-right py-2 px-3">{data.total > 0 ? ((data.expired / data.total) * 100).toFixed(1) : 0}%</td>
              </tr>
              <tr>
                <td className="py-2 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    {t("terminatedLabel")}
                  </span>
                </td>
                <td className="text-right py-2 px-3 font-medium">{data.terminated}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.terminatedAmount)}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.terminated > 0 ? data.terminatedAmount / data.terminated : 0)}</td>
                <td className="text-right py-2 px-3">{data.total > 0 ? ((data.terminated / data.total) * 100).toFixed(1) : 0}%</td>
              </tr>
              <tr>
                <td className="py-2 px-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-purple-500" />
                    {t("draftLabel")}
                  </span>
                </td>
                <td className="text-right py-2 px-3 font-medium">{data.draft}</td>
                <td className="text-right py-2 px-3 font-mono">-</td>
                <td className="text-right py-2 px-3 font-mono">-</td>
                <td className="text-right py-2 px-3">{data.total > 0 ? ((data.draft / data.total) * 100).toFixed(1) : 0}%</td>
              </tr>
            </tbody>
            <tfoot className="border-t-2 border-gray-200 dark:border-gray-600">
              <tr className="font-bold">
                <td className="py-2 px-3">{t("totalContractsCount")}</td>
                <td className="text-right py-2 px-3">{data.total}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.totalAmount)}</td>
                <td className="text-right py-2 px-3 font-mono">{formatAmount(data.total > 0 ? data.totalAmount / data.total : 0)}</td>
                <td className="text-right py-2 px-3">100%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ChartCard>
    </div>
  );
}
