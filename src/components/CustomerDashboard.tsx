"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import {
  BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import {
  Users, UserCheck, UserX, Building2, Truck, Search,
} from "lucide-react";

interface CustomerItem {
  id: string; customerCode: string; customerName: string;
  customerType: string; phone: string; address: string; status: string;
  createdAt: string; orderCount: number; totalAmount: number;
  collectedAmount: number; pendingAmount: number; collectionRate: string;
}

interface CustomerStatsData {
  stats: { total: number; active: number; inactive: number; terminal: number; agent: number };
  total: number; activeCount: number; inactiveCount: number; terminalCount: number; agentCount: number;
  customers: CustomerItem[];
  topByAmount: { customerName: string; totalAmount: number; orderCount: number; collectionRate: string; status: string }[];
  topByOrders: { customerName: string; orderCount: number; totalAmount: number; collectionRate: string; status: string }[];
  monthlyNew: { month: string; count: number }[];
}

const PIE_COLORS = ["#3b82f6", "#ef4444", "#10b981", "#f59e0b", "#8b5cf6"];
const STATUS_COLORS: Record<string, string> = { active: "#10b981", inactive: "#ef4444" };

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("zh-CN", { style: "currency", currency: "CNY", minimumFractionDigits: 0 }).format(amount);
}

export default function CustomerDashboard() {
  const [data, setData] = useState<CustomerStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerItem | null>(null);
  const [searchCustomer, setSearchCustomer] = useState("");
  const t = useTranslations("customer");

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/customers/stats");
      const result = await res.json();
      if (result.success) setData(result.data);
    } catch (error) {
      console.error("获取客户统计失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    if (!data?.customers) return [];
    if (!searchCustomer) return data.customers;
    const kw = searchCustomer.toLowerCase();
    return data.customers.filter((c) =>
      c.customerName.toLowerCase().includes(kw) ||
      c.customerCode.toLowerCase().includes(kw)
    );
  }, [data, searchCustomer]);

  const statusPieData = useMemo(() => {
    if (!data) return [];
    return [
      { name: t("cooperating"), value: data.activeCount, color: STATUS_COLORS.active },
      { name: t("stopped"), value: data.inactiveCount, color: STATUS_COLORS.inactive },
    ].filter((i) => i.value > 0);
  }, [data, t]);

  const typePieData = useMemo(() => {
    if (!data) return [];
    return [
      { name: t("terminalCustomer"), value: data.terminalCount, color: "#3b82f6" },
      { name: t("agentCustomer"), value: data.agentCount, color: "#f59e0b" },
    ].filter((i) => i.value > 0);
  }, [data, t]);

  const topAmountChartData = useMemo(() => {
    if (!data?.topByAmount) return [];
    return data.topByAmount.slice(0, 8).map((t) => ({
      name: t.customerName.length > 4 ? t.customerName.slice(0, 4) + "…" : t.customerName,
      fullName: t.customerName,
      orderAmount: t.totalAmount,
    }));
  }, [data]);

  if (loading || !data) {
    return <div className="flex items-center justify-center h-96"><div className="text-gray-500">{t("loadingCustomerData")}</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">{t("customerProfile")}</h2>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard title={t("totalCustomers")} value={data.total} icon={<Users className="w-6 h-6" />} color="from-blue-500 to-blue-600" />
        <StatCard title={t("cooperating")} value={data.activeCount} icon={<UserCheck className="w-6 h-6" />} color="from-green-500 to-emerald-600" />
        <StatCard title={t("stopped")} value={data.inactiveCount} icon={<UserX className="w-6 h-6" />} color="from-red-500 to-rose-600" />
        <StatCard title={t("terminalCustomer")} value={data.terminalCount} icon={<Building2 className="w-6 h-6" />} color="from-cyan-500 to-blue-600" />
        <StatCard title={t("agentCustomer")} value={data.agentCount} icon={<Truck className="w-6 h-6" />} color="from-amber-500 to-orange-600" />
      </div>

      {/* 图表行 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 客户状态分布 */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">{t("customerStatusDistribution")}</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={statusPieData} cx="50%" cy="50%" labelLine={false}
                label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                outerRadius={90} dataKey="value">
                {statusPieData.map((_entry, i) => <Cell key={`s-${i}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip /><Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* 客户类型分布 */}
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-base font-semibold text-gray-900 mb-4">{t("customerTypeDistribution")}</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={typePieData} cx="50%" cy="50%" labelLine={false}
                label={({ name, percent }) => `${name}: ${((percent ?? 0) * 100).toFixed(0)}%`}
                outerRadius={90} dataKey="value">
                {typePieData.map((_entry, i) => <Cell key={`t-${i}`} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
              </Pie>
              <Tooltip /><Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 交易分析 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">{t("customerTransactionRanking")}</h3>
        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={topAmountChartData} layout="vertical" margin={{ left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis type="number" tick={{ fontSize: 12 }} tickFormatter={(v) => `${(v / 10000).toFixed(0)}${t("wan")}`} />
            <YAxis dataKey="name" type="category" width={60} tick={{ fontSize: 12 }} />
            <Tooltip formatter={(value) => [formatCurrency(Number(value)), t("orderAmount")] as [string, string]}
              labelFormatter={(label) => {
                const item = topAmountChartData.find((t) => t.name === label);
                return item?.fullName || label;
              }} />
            <Bar dataKey="orderAmount" fill="#3b82f6" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 月度新增客户趋势 */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="text-base font-semibold text-gray-900 mb-4">{t("monthlyNewTrend")}</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={data.monthlyNew}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="month" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name={t("newCustomerCount")} fill="#8b5cf6" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* 客户质量分析表格 */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-base font-semibold text-gray-900">{t("customerQualityAnalysis")}</h3>
          <div className="relative w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text" value={searchCustomer} onChange={(e) => setSearchCustomer(e.target.value)}
              placeholder={t("searchCustomerPlaceholder")}
              className="w-full h-8 pl-9 pr-3 rounded-lg border border-gray-200 text-sm outline-none focus:border-blue-500"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full" style={{ tableLayout: "fixed" }}>
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <Th>{t("customerNameCol")}</Th>
                <Th align="center">{t("typeCol")}</Th>
                <Th align="center">{t("statusCol")}</Th>
                <Th align="center">{t("orderCountCol")}</Th>
                <Th align="right">{t("totalAmountCol")}</Th>
                <Th align="right">{t("collectedAmountCol")}</Th>
                <Th align="right">{t("pendingAmountCol")}</Th>
                <Th align="center">{t("collectionRateCol")}</Th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((c) => (
                <tr key={c.id}
                  onClick={() => setSelectedCustomer(c)}
                  className={`border-b border-gray-100 hover:bg-blue-50 transition-colors cursor-pointer ${selectedCustomer?.id === c.id ? "bg-blue-50" : ""}`}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{c.customerName}</td>
                  <Td align="center">
                    <span className={`px-2 py-0.5 rounded text-xs ${c.customerType === "terminal" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                      {c.customerType === "terminal" ? t("terminalCustomer") : t("agentCustomer")}
                    </span>
                  </Td>
                  <Td align="center">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${c.status === "active" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${c.status === "active" ? "bg-emerald-500" : "bg-red-500"}`} />
                      {c.status === "active" ? t("cooperating") : t("stopped")}
                    </span>
                  </Td>
                  <Td align="center">{c.orderCount}</Td>
                  <Td align="right" className="font-mono">{formatCurrency(c.totalAmount)}</Td>
                  <Td align="right" className="text-emerald-600 font-mono">{formatCurrency(c.collectedAmount)}</Td>
                  <Td align="right" className="text-orange-600 font-mono">{formatCurrency(c.pendingAmount)}</Td>
                  <Td align="center">
                    <span className={`font-semibold ${parseFloat(c.collectionRate) >= 80 ? "text-emerald-600" : parseFloat(c.collectionRate) >= 50 ? "text-amber-600" : "text-red-600"}`}>
                      {c.collectionRate}%
                    </span>
                  </Td>
                </tr>
              ))}
              {filteredCustomers.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">{t("noMatchedCustomer")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 客户详情弹窗 */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setSelectedCustomer(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full mx-4 max-h-[80vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">{t("customerDetail")}</h3>
              <button onClick={() => setSelectedCustomer(null)} className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xl font-bold">
                  {selectedCustomer.customerName.charAt(0)}
                </div>
                <div>
                  <h4 className="text-xl font-bold text-gray-900">{selectedCustomer.customerName}</h4>
                  <p className="text-sm text-gray-500">{selectedCustomer.customerCode}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <InfoRow label={t("customerTypeLabel")} value={selectedCustomer.customerType === "terminal" ? t("terminalCustomer") : t("agentCustomer")} />
                <InfoRow label={t("cooperationStatus")} value={selectedCustomer.status === "active" ? t("cooperating") : t("stopped")} />
                <InfoRow label={t("phoneLabel")} value={selectedCustomer.phone || "-"} />
                <InfoRow label={t("addressLabel")} value={selectedCustomer.address || "-"} />
              </div>
              <div className="border-t border-gray-100 pt-4">
                <h5 className="text-sm font-semibold text-gray-700 mb-3">{t("transactionOverview")}</h5>
                <div className="grid grid-cols-2 gap-3">
                  <InfoRow label={t("orderCount")} value={String(selectedCustomer.orderCount)} />
                  <InfoRow label={t("collectionRate")} value={`${selectedCustomer.collectionRate}%`} />
                  <InfoRow label={t("totalTransactionAmount")} value={formatCurrency(selectedCustomer.totalAmount)} />
                  <InfoRow label={t("collectedAmount")} value={formatCurrency(selectedCustomer.collectedAmount)} />
                  <InfoRow label={t("pendingAmount")} value={formatCurrency(selectedCustomer.pendingAmount)} />
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color }: { title: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500 mb-1">{title}</p>
          <p className="text-3xl font-bold text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-xl bg-gradient-to-br ${color} text-white`}>{icon}</div>
      </div>
    </div>
  );
}

function Th({ children, align }: { children: React.ReactNode; align?: "left" | "center" | "right" }) {
  return <th className={`px-4 py-3 text-sm font-semibold text-gray-600 text-${align || "left"}`}>{children}</th>;
}

function Td({ children, align, className }: { children: React.ReactNode; align?: "left" | "center" | "right"; className?: string }) {
  return <td className={`px-4 py-3 text-sm text-gray-700 text-${align || "left"} ${className || ""}`}>{children}</td>;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-0.5">{label}</p>
      <p className="text-sm font-medium text-gray-900">{value}</p>
    </div>
  );
}
