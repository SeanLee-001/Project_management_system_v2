"use client";

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useTranslations } from "next-intl";
// @ts-ignore - jsbarcode 没有类型声明
let JsBarcode: typeof import("jsbarcode").default;
async function loadJsBarcode() {
  if (!JsBarcode) {
    const mod = await import("jsbarcode");
    JsBarcode = mod.default;
  }
  return JsBarcode;
}
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area,
} from "recharts";
import { UserRole } from "@/storage/database/shared/schema";

// ========== 类型定义 ==========
interface Supplier {
  id: string;
  name: string;
  englishName?: string;
  shortName?: string;
  contact?: string;
  phone?: string;
  logo?: string;
  createTime?: string;
}

interface Company {
  id: string;
  name: string;
  customerCode?: string;
  customerName?: string;
  address?: string;
  contact?: string;
  phone?: string;
  createTime?: string;
  updateTime?: string;
}

interface Product {
  id: string;
  materialCode: string; // 物料编码
  projectName: string; // 项目名称
  specification?: string; // 规格型号
  description?: string; // 产品描述
  status?: string;
  unit?: string;
}

interface DeliveryNote {
  id: string;
  noteNumber: string;
  supplierId: string;
  supplierName?: string;
  supplierEnglishName?: string;
  supplierLogo?: string;
  companyId: string;
  companyName?: string;
  receiver?: string;
  contactPhone?: string;
  deliveryAddress?: string;
  deliveryDate: string;
  items: DeliveryNoteItem[];
  status: "pending" | "in_transit" | "delivered" | "completed" | "cancelled";
  remarks?: string;
  receipt?: { name: string; url: string; type: string; uploadedAt: string }[];
  createTime?: string;
}

interface DeliveryNoteItem {
  productId: string;
  productName: string;
  productCode: string;
  specification?: string;
  quantity: number;
  unit?: string;
  remarks?: string;
}

interface MaterialLabel {
  id: string;
  labelCode: string;
  productId: string;
  productCode: string;
  productName: string;
  supplierId: string;
  supplierName: string;
  purchaseOrder?: string;
  quantity?: string;
  unit?: string;
  receiveDate?: string;
  companyName?: string;
  createTime?: string;
  updateTime?: string;
}

// ========== 发货/配送数据模型 ==========
interface ShipmentOrder {
  id: string;
  shipmentNumber: string;       // 发货单号（= 送货单号，用于扫码查询）
  deliveryNoteId: string;       // 关联送货单ID
  deliveryNoteNumber: string;   // 送货单号
  supplierName?: string;
  companyName?: string;
  status: "pending_ship" | "shipped" | "in_distribution" | "delivered" | "completed" | "cancelled";
  shipTime?: string;            // 发货时间
  shipOperator?: string;        // 发货员
  receipt?: { name: string; url: string; type: string; uploadedAt: string }[];  // 回单
  cancelReason?: string;        // 取消原因
  failureHistory?: { time: string; reason: string; type: string }[];  // 失败记录
  createTime?: string;
}

interface DistributionOrder {
  id: string;
  distributionNumber: string;   // 配送单号
  shipmentId: string;           // 关联发货单ID
  shipmentNumber: string;       // 发货单号（= 送货单号，用于扫码查询）
  deliveryNoteId: string;       // 关联送货单ID
  supplierName?: string;
  companyName?: string;
  deliveryAddress?: string;
  receiver?: string;
  receiverPhone?: string;
  distributionType: "logistics" | "express" | "company";  // 物流/快递/公司配送
  // 物流配送字段
  logisticsCompany?: string;    // 物流公司名称
  logisticsNumber?: string;     // 物流单号
  logisticsDriverName?: string; // 司机姓名
  logisticsDriverId?: string;   // 司机身份证号
  logisticsDriverPhone?: string;// 司机手机号
  // 快递字段
  expressCompany?: string;      // 快递公司名称
  expressNumber?: string;       // 快递单号
  // 公司配送字段
  companyDriverName?: string;   // 司机姓名
  companyDriverId?: string;     // 司机身份证号
  companyDriverPhone?: string;  // 司机手机号
  status: "pending_distribute" | "in_distribution" | "delivered" | "failed";
  distributeTime?: string;      // 开始配送时间
  completeTime?: string;        // 完成时间
  distributor?: string;         // 配送员
  failReason?: string;          // 失败原因
  receipt?: { name: string; url: string; type: string; uploadedAt: string }[];  // 回单
  cancelReason?: string;        // 取消原因
  failureHistory?: { time: string; reason: string; type: string }[];  // 失败记录
  createTime?: string;
}

function DeliveryNoteContent({ note, suppliers: suppliersProp, companies: companiesProp }: { note: DeliveryNote | null; suppliers?: Supplier[]; companies?: Company[] }) {
  const t = useTranslations("delivery");
  const barcodeRef = useRef<SVGSVGElement>(null);
  
  useEffect(() => {
    if (barcodeRef.current && note?.noteNumber) {
      loadJsBarcode().then(JB => {
        if (barcodeRef.current) {
          JB(barcodeRef.current, note.noteNumber, {
            width: 1.5,
            height: 50,
            displayValue: true,
            fontSize: 12,
            margin: 5,
          });
        }
      });
    }
  }, [note?.noteNumber]);
  
  if (!note) return null;

  const statusMap: Record<string, string> = {
    pending: t("statusLabelPending"),
    in_transit: t("statusLabelInTransit"),
    delivered: t("statusLabelDelivered"),
    completed: t("statusLabelCompleted"),
    cancelled: t("statusLabelCancelled"),
  };

  const supplier = suppliersProp?.find((s) => s.id === note.supplierId);
  const supplierName = supplier?.name || note.supplierName || "";
  const supplierEnglishName = supplier?.englishName || "";
  const supplierInitial = supplierName ? supplierName.charAt(0) : "W";
  const supplierLogo = supplier?.logo || "";
  const company = companiesProp?.find((c) => c.id === note.companyId);
  const companyName = note.companyName || company?.name || company?.customerName || "";
  
  return (
    <div style={{ border: "2px solid #333", padding: "20px", fontFamily: "'Microsoft YaHei', sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "2px solid #333", paddingBottom: "15px", marginBottom: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {supplierLogo ? (
            <img src={supplierLogo} alt="Logo" style={{ width: "50px", height: "50px", objectFit: "contain", borderRadius: "6px" }} />
          ) : (
            <div style={{ width: "50px", height: "50px", background: "linear-gradient(135deg, #1a3a5c, #2d5a8e)", borderRadius: "6px", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: "bold", fontSize: "14px" }}>{supplierInitial}</div>
          )}
          <div>
            <div style={{ fontSize: "18px", fontWeight: "bold", color: "#1a3a5c" }}>{supplierName}</div>
            <div style={{ fontSize: "12px", color: "#666", marginTop: "2px" }}>{supplierEnglishName}</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <svg ref={barcodeRef} className="delivery-barcode"></svg>
        </div>
      </div>
      <div style={{ textAlign: "center", fontSize: "24px", fontWeight: "bold", margin: "15px 0", letterSpacing: "10px" }}>{t("printDeliveryNoteTitle")}</div>
      <table style={{ width: "100%", borderCollapse: "collapse", margin: "10px 0" }}>
        <tbody>
          <tr>
            <td style={{ border: "1px solid #333", padding: "8px", background: "#f5f5f5", width: "90px", fontWeight: "bold" }}>{t("printReceiverCompany")}</td>
            <td style={{ border: "1px solid #333", padding: "8px" }}>{companyName}</td>
            <td style={{ border: "1px solid #333", padding: "8px", background: "#f5f5f5", width: "90px", fontWeight: "bold" }}>{t("printDeliveryAddress")}</td>
            <td style={{ border: "1px solid #333", padding: "8px" }}>{note.deliveryAddress || "-"}</td>
          </tr>
          <tr>
            <td style={{ border: "1px solid #333", padding: "8px", background: "#f5f5f5", fontWeight: "bold" }}>{t("printReceiver")}</td>
            <td style={{ border: "1px solid #333", padding: "8px" }}>{note.receiver || "-"}</td>
            <td style={{ border: "1px solid #333", padding: "8px", background: "#f5f5f5", fontWeight: "bold" }}>{t("printContactPhone")}</td>
            <td style={{ border: "1px solid #333", padding: "8px" }}>{note.contactPhone || "-"}</td>
          </tr>
          <tr>
            <td style={{ border: "1px solid #333", padding: "8px", background: "#f5f5f5", fontWeight: "bold" }}>{t("printDeliveryDate")}</td>
            <td style={{ border: "1px solid #333", padding: "8px" }}>{note.deliveryDate}</td>
            <td style={{ border: "1px solid #333", padding: "8px", background: "#f5f5f5", fontWeight: "bold" }}>{t("printRemarks")}</td>
            <td style={{ border: "1px solid #333", padding: "8px" }}>&nbsp;</td>
          </tr>
        </tbody>
      </table>
      <table style={{ width: "100%", borderCollapse: "collapse", margin: "10px 0" }}>
        <thead>
          <tr>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "center", width: "50px" }}>{t("printSequence")}</th>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "left" }}>{t("printProductCode")}</th>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "left" }}>{t("printProductName")}</th>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "left" }}>{t("printSpecification")}</th>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "center", width: "60px" }}>{t("printQuantity")}</th>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "center", width: "50px" }}>{t("printUnit")}</th>
            <th style={{ border: "1px solid #333", padding: "8px", background: "#f0f0f0", textAlign: "left" }}>{t("printRemarks")}</th>
          </tr>
        </thead>
        <tbody>
          {note.items.map((item, index) => (
            <tr key={note.id ? `delivery-${note.id}` : `delivery-fallback-${index}`}>
              <td style={{ border: "1px solid #333", padding: "8px", textAlign: "center" }}>{index + 1}</td>
              <td style={{ border: "1px solid #333", padding: "8px", fontFamily: "monospace" }}>{item.productCode}</td>
              <td style={{ border: "1px solid #333", padding: "8px" }}>{item.productName}</td>
              <td style={{ border: "1px solid #333", padding: "8px" }}>{item.specification || ""}</td>
              <td style={{ border: "1px solid #333", padding: "8px", textAlign: "center" }}>{item.quantity}</td>
              <td style={{ border: "1px solid #333", padding: "8px", textAlign: "center" }}>{item.unit || t("operatorUnit")}</td>
              <td style={{ border: "1px solid #333", padding: "8px" }}>{item.remarks || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {note.remarks && (
        <div style={{ marginTop: "20px" }}>
          <strong>{t("deliveryNoteSignatureRemarks")}</strong> {note.remarks}
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "40px" }}>
        <div style={{ textAlign: "center", width: "150px" }}>
          <div style={{ marginBottom: "60px" }}>{t("printSenderSignature")}</div>
          <div style={{ borderTop: "1px solid #333", paddingTop: "5px" }}></div>
        </div>
        <div style={{ textAlign: "center", width: "150px" }}>
          <div style={{ marginBottom: "60px" }}>{t("printReceiverSignature")}</div>
          <div style={{ borderTop: "1px solid #333", paddingTop: "5px" }}></div>
        </div>
        <div style={{ textAlign: "center", width: "150px" }}>
          <div style={{ marginBottom: "60px" }}>{t("printWarehouseSignature")}</div>
          <div style={{ borderTop: "1px solid #333", paddingTop: "5px" }}></div>
        </div>
      </div>
    </div>
  );
}

type ActiveTab = "dashboard" | "delivery" | "shipment" | "distribution" | "label" | "basic";
type BasicSubTab = "supplier" | "company";

const STORAGE_KEYS = {
  suppliers: "delivery_suppliers",
  companies: "delivery_companies",
  deliveryNotes: "delivery_notes",
  materialLabels: "delivery_labels",
  shipmentOrders: "delivery_shipment_orders",
  distributionOrders: "delivery_distribution_orders",
};

let idCounter = 0;
function generateId(prefix: string): string {
  idCounter++;
  return `${prefix}${Date.now()}${idCounter}`;
}

function formatDate(timestamp?: number): string {
  return timestamp ? new Date(timestamp).toLocaleString() : new Date().toLocaleString();
}

function escapeHtml(str?: string): string {
  if (!str) return "";
  return str.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m] || m));
}

// ========== 送货看板组件 ==========

const STATUS_COLORS: Record<string, string> = {
  pending: "#f59e0b",
  in_transit: "#3b82f6",
  delivered: "#8b5cf6",
  completed: "#10b981",
  cancelled: "#6b7280",
};

function getStatusLabel(status: string, t: (key: string) => string): string {
  const map: Record<string, string> = {
    pending: t("statusLabelPending"),
    in_transit: t("statusLabelInTransit"),
    delivered: t("statusLabelDelivered"),
    completed: t("statusLabelCompleted"),
    cancelled: t("statusLabelCancelled"),
  };
  return map[status] || status;
}

const CHART_COLORS = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4", "#f97316", "#ec4899"];

interface DashboardProps {
  deliveryNotes: DeliveryNote[];
  materialLabels: MaterialLabel[];
  suppliers: Supplier[];
  companies: Company[];
  shipments: ShipmentOrder[];
  distributions: DistributionOrder[];
}

function DeliveryDashboard({ deliveryNotes, materialLabels, suppliers, companies, shipments, distributions }: DashboardProps) {
  const t = useTranslations("delivery");
  // ========== 统计指标 ==========
  const stats = useMemo(() => {
    const total = deliveryNotes.length;
    const totalItems = deliveryNotes.reduce((sum, n) => sum + n.items.length, 0);
    const totalQuantity = deliveryNotes.reduce(
      (sum, n) => sum + n.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0), 0
    );
    const byStatus: Record<string, number> = {};
    deliveryNotes.forEach((n) => {
      byStatus[n.status] = (byStatus[n.status] || 0) + 1;
    });
    const pendingCount = byStatus["pending"] || 0;
    const inTransitCount = byStatus["in_transit"] || 0;
    const deliveredCount = byStatus["delivered"] || 0;
    const completedCount = byStatus["completed"] || 0;
    const cancelledCount = byStatus["cancelled"] || 0;
    return { total, totalItems, totalQuantity, byStatus, pendingCount, inTransitCount, deliveredCount, completedCount, cancelledCount };
  }, [deliveryNotes]);

  // ========== 状态分布（饼图） ==========
  const statusPieData = useMemo(() => {
    const statusMap: Record<string, string> = {
      pending: t("statusLabelPending"),
      in_transit: t("statusLabelInTransit"),
      delivered: t("statusLabelDelivered"),
      completed: t("statusLabelCompleted"),
      cancelled: t("statusLabelCancelled"),
    };
    return Object.entries(stats.byStatus).map(([key, value]) => ({
      name: statusMap[key] || key,
      value,
      color: STATUS_COLORS[key] || "#6b7280",
    }));
  }, [stats.byStatus, t]);

  // ========== 近7天送货趋势 ==========
  const recentTrend = useMemo(() => {
    const days: { date: string; label: string; count: number; items: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
       const dateStr = d.toISOString().split("T")[0] || '';
       const label = `${d.getMonth() + 1}/${d.getDate()}`;
       const dayNotes = deliveryNotes.filter((n) => n.deliveryDate === dateStr);
      days.push({
        date: dateStr,
        label,
        count: dayNotes.length,
        items: dayNotes.reduce((s, n) => s + n.items.length, 0),
      });
    }
    return days;
  }, [deliveryNotes]);

  // ========== 近30天送货趋势 ==========
  const monthlyTrend = useMemo(() => {
    const days: { date: string; label: string; count: number; quantity: number }[] = [];
    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
       const dateStr = d.toISOString().split("T")[0] || '';
       const label = `${d.getMonth() + 1}/${d.getDate()}`;
       const dayNotes = deliveryNotes.filter((n) => n.deliveryDate === dateStr);
      days.push({
        date: dateStr,
        label,
        count: dayNotes.length,
        quantity: dayNotes.reduce((s, n) => s + n.items.reduce((si, it) => si + (Number(it.quantity) || 0), 0), 0),
      });
    }
    return days;
  }, [deliveryNotes]);

  // ========== 供应商送货排行 ==========
  const supplierRank = useMemo(() => {
    const map: Record<string, { name: string; count: number; quantity: number }> = {};
    deliveryNotes.forEach((n) => {
      const sName = n.supplierName || t("operatorUnknown");
       if (!map[n.supplierId]) {
         map[n.supplierId] = { name: sName, count: 0, quantity: 0 };
       }
       map[n.supplierId]!.count += 1;
       map[n.supplierId]!.quantity += n.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
    });
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [deliveryNotes]);

  // ========== 收货公司送货排行 ==========
  const companyRank = useMemo(() => {
    const map: Record<string, { name: string; count: number; quantity: number }> = {};
    deliveryNotes.forEach((n) => {
      const cName = n.companyName || t("operatorUnknown");
       if (!map[n.companyId]) {
         map[n.companyId] = { name: cName, count: 0, quantity: 0 };
       }
       map[n.companyId]!.count += 1;
       map[n.companyId]!.quantity += n.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0);
    });
    return Object.values(map).sort((a, b) => b.count - a.count).slice(0, 8);
  }, [deliveryNotes]);

  // ========== 物料标签统计 ==========
  const labelStats = useMemo(() => {
    const total = materialLabels.length;
    const bySupplier: Record<string, { name: string; count: number }> = {};
    materialLabels.forEach((l) => {
       if (!bySupplier[l.supplierId]) {
         bySupplier[l.supplierId] = { name: l.supplierName || t("operatorUnknown"), count: 0 };
       }
       bySupplier[l.supplierId]!.count += 1;
    });
    const supplierData = Object.values(bySupplier).sort((a, b) => b.count - a.count).slice(0, 6);
    return { total, supplierData };
  }, [materialLabels]);

  // ========== 本月 vs 上月 ==========
  const monthCompare = useMemo(() => {
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const lastMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastMonth = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, "0")}`;
    
    const thisMonthNotes = deliveryNotes.filter((n) => n.deliveryDate.startsWith(thisMonth));
    const lastMonthNotes = deliveryNotes.filter((n) => n.deliveryDate.startsWith(lastMonth));

    const thisCount = thisMonthNotes.length;
    const lastCount = lastMonthNotes.length;
    const thisQty = thisMonthNotes.reduce((s, n) => s + n.items.reduce((si, i) => si + (Number(i.quantity) || 0), 0), 0);
    const lastQty = lastMonthNotes.reduce((s, n) => s + n.items.reduce((si, i) => si + (Number(i.quantity) || 0), 0), 0);

    return {
      thisMonth: { count: thisCount, quantity: thisQty },
      lastMonth: { count: lastCount, quantity: lastQty },
      countChange: lastCount > 0 ? (((thisCount - lastCount) / lastCount) * 100).toFixed(1) : thisCount > 0 ? "100" : "0",
      quantityChange: lastQty > 0 ? (((thisQty - lastQty) / lastQty) * 100).toFixed(1) : thisQty > 0 ? "100" : "0",
    };
  }, [deliveryNotes]);

  return (
    <div className="space-y-6">
      {/* 概览卡片 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="rounded-xl p-5 bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-lg">
          <div className="text-sm opacity-90 mb-1">{t("statDeliveryNotesTotal")}</div>
          <div className="text-3xl font-bold">{stats.total}</div>
          <div className="text-xs opacity-80 mt-2">{t("statThisMonth")} {monthCompare.thisMonth.count} {t("statOrders")}</div>
        </div>
        <div className="rounded-xl p-5 bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg">
          <div className="text-sm opacity-90 mb-1">{t("statDeliveryItems")}</div>
          <div className="text-3xl font-bold">{stats.totalItems}</div>
          <div className="text-xs opacity-80 mt-2">{t("statLabels")} {labelStats.total} {t("statZhang")}</div>
        </div>
        <div className="rounded-xl p-5 bg-gradient-to-br from-violet-500 to-violet-600 text-white shadow-lg">
          <div className="text-sm opacity-90 mb-1">{t("statDeliveryQuantity")}</div>
          <div className="text-3xl font-bold">{stats.totalQuantity}</div>
          <div className="text-xs opacity-80 mt-2">{t("statRingRatio")} {Number(monthCompare.quantityChange) >= 0 ? "+" : ""}{monthCompare.quantityChange}%</div>
        </div>
        <div className="rounded-xl p-5 bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg">
          <div className="text-sm opacity-90 mb-1">{t("statToProcess")}</div>
          <div className="text-3xl font-bold">{stats.pendingCount + stats.inTransitCount}</div>
          <div className="text-xs opacity-80 mt-2">{t("statusLabelPending")}{stats.pendingCount} / {t("statusLabelInTransit")}{stats.inTransitCount}</div>
        </div>
      </div>

      {/* 月度对比 */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">{t("statMonthlyNotes")}</div>
          <div className="flex items-end gap-3">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{monthCompare.thisMonth.count}</span>
            <span className={`text-sm font-medium pb-1 ${Number(monthCompare.countChange) >= 0 ? "text-green-600" : "text-red-600"}`}>
              {Number(monthCompare.countChange) >= 0 ? "up" : "down"} {Math.abs(Number(monthCompare.countChange))}%
            </span>
          </div>
          <div className="text-xs text-gray-400 mt-2">{t("statLastMonth")} {monthCompare.lastMonth.count} {t("statOrders")}</div>
        </div>
        <div className="rounded-xl p-5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-1">{t("statMonthlyQty")}</div>
          <div className="flex items-end gap-3">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{monthCompare.thisMonth.quantity}</span>
            <span className={`text-sm font-medium pb-1 ${Number(monthCompare.quantityChange) >= 0 ? "text-green-600" : "text-red-600"}`}>
              {Number(monthCompare.quantityChange) >= 0 ? "up" : "down"} {Math.abs(Number(monthCompare.quantityChange))}%
            </span>
          </div>
          <div className="text-xs text-gray-400 mt-2">{t("statLastMonth")} {monthCompare.lastMonth.quantity}</div>
        </div>
      </div>

      {/* 图表区域 - 第一行 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 状态分布饼图 */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm p-5">
          <h3 className="text-base font-semibold mb-4 text-gray-900 dark:text-white">{t("chartStatusDistribution")}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusPieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name} ${value}`}>
                  {statusPieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 mt-3 justify-center">
            {statusPieData.map((s) => (
              <span key={s.name} className="flex items-center gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: s.color }} />
                {s.name} ({s.value})
              </span>
            ))}
          </div>
        </div>

        {/* 近7天趋势 */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm p-5">
          <h3 className="text-base font-semibold mb-4 text-gray-900 dark:text-white">{t("chart7DayTrend")}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={recentTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="left" tick={{ fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Bar yAxisId="left" dataKey="count" name={t("chartDeliveryNotes")} fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="items" name={t("chartItemCount")} fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 图表区域 - 第二行 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 近30天送货数量趋势 */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm p-5">
          <h3 className="text-base font-semibold mb-4 text-gray-900 dark:text-white">{t("chart30DayTrend")}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={4} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area type="monotone" dataKey="quantity" name={t("chartDeliveryQuantity")} stroke="#6366f1" fill="#6366f1" fillOpacity={0.15} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 物料标签按供应商分布 */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm p-5">
          <h3 className="text-base font-semibold mb-4 text-gray-900 dark:text-white">{t("chartLabelBySupplier")}</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={labelStats.supplierData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="count" label={({ name, value }: { name?: string; value?: number }) => `${name || ""} ${value || ""}`}>
                  {labelStats.supplierData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 排行榜 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 供应商排行 */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm p-5">
          <h3 className="text-base font-semibold mb-4 text-gray-900 dark:text-white">{t("chartSupplierRank")}</h3>
          {supplierRank.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">{t("chartNoData")}</p>
          ) : (
            <div className="space-y-3">
              {supplierRank.map((s, i) => {
                const maxCount = supplierRank[0]?.count || 1;
                return (
                  <div key={s.name} className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold ${i < 3 ? "bg-indigo-500 text-white" : "bg-gray-100 text-gray-500"}`}>
                      {i + 1}
                    </span>
                    <span className="text-sm w-28 truncate text-gray-700 dark:text-gray-300" title={s.name}>{s.name}</span>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-5 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all" style={{ width: `${(s.count / maxCount) * 100}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white w-20 text-right">{s.count} {t("operatorOrders")}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 收货公司排行 */}
        <div className="rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 shadow-sm p-5">
          <h3 className="text-base font-semibold mb-4 text-gray-900 dark:text-white">{t("chartCompanyRank")}</h3>
          {companyRank.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-8">{t("chartNoData")}</p>
          ) : (
            <div className="space-y-3">
              {companyRank.map((c, i) => {
                const maxCount = companyRank[0]?.count || 1;
                return (
                  <div key={c.name} className="flex items-center gap-3">
                    <span className={`w-6 h-6 rounded-full text-xs flex items-center justify-center font-bold ${i < 3 ? "bg-amber-500 text-white" : "bg-gray-100 text-gray-500"}`}>
                      {i + 1}
                    </span>
                    <span className="text-sm w-28 truncate text-gray-700 dark:text-gray-300" title={c.name}>{c.name}</span>
                    <div className="flex-1 bg-gray-100 dark:bg-gray-700 rounded-full h-5 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-600 transition-all" style={{ width: `${(c.count / maxCount) * 100}%` }} />
                    </div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white w-20 text-right">{c.count} {t("operatorOrders")}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 最近送货单列表 */}
      <div className="border rounded-lg p-4">
      {/* 延期预警 */}
      {(() => {
        const delayedNotes = deliveryNotes.filter(n => {
          if (n.status === "pending" || n.status === "cancelled") return false;
          const ship = shipments.find(s => s.deliveryNoteId === n.id);
          const dist = distributions.find(d => d.deliveryNoteId === n.id);
          let maxDelay = 0;
          let delayType = "";
          if (ship && ship.shipTime) {
            const deliveryDeadline = new Date(n.deliveryDate + "T24:00:00");
            const shipTime = new Date(ship.shipTime);
            const diff = (shipTime.getTime() - deliveryDeadline.getTime()) / (1000 * 60 * 60);
            if (diff > 12 && diff - 12 > maxDelay) { maxDelay = diff - 12; delayType = t("delayShip"); }
          }
          if (dist && dist.distributeTime) {
            const deliveryDeadline = new Date(n.deliveryDate + "T24:00:00");
            const distTime = new Date(dist.distributeTime);
            const diff = (distTime.getTime() - deliveryDeadline.getTime()) / (1000 * 60 * 60);
            if (diff > 24 && diff - 24 > maxDelay) { maxDelay = diff - 24; delayType = t("delayDist"); }
          }
          return maxDelay > 0;
        });
        if (delayedNotes.length === 0) return null;
        return (
          <div className="border rounded-lg p-4 border-red-200 bg-red-50/30">
            <h3 className="text-sm font-semibold mb-3 text-red-700">{t("chartDelayWarning")} ({delayedNotes.length} {t("operatorSingle")})</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {delayedNotes.map(n => {
                const ship = shipments.find(s => s.deliveryNoteId === n.id);
                const dist = distributions.find(d => d.deliveryNoteId === n.id);
                const statusLabels: Record<string, string> = {
                  pending: t("statusLabelPending"),
                  processing: t("statusLabelProcessing"),
                  in_progress: t("statusLabelInProgress"),
                  in_transit: t("statusLabelInTransit"),
                  delivered: t("statusLabelDelivered"),
                  completed: t("statusLabelCompleted"),
                  cancelled: t("statusLabelCancelled"),
                };
                let shipDelay = 0; let distDelay = 0;
                if (ship?.shipTime) {
                  const dl = new Date(n.deliveryDate + "T24:00:00");
                  const diff = (new Date(ship.shipTime).getTime() - dl.getTime()) / (1000*60*60);
                  if (diff > 12) shipDelay = diff - 12;
                }
                if (dist?.distributeTime) {
                  const dl = new Date(n.deliveryDate + "T24:00:00");
                  const diff = (new Date(dist.distributeTime).getTime() - dl.getTime()) / (1000*60*60);
                  if (diff > 24) distDelay = diff - 24;
                }
                return (
                  <div key={n.id} className="flex items-center gap-3 text-sm bg-white rounded px-3 py-2 border">
                    <span className="font-mono text-xs font-medium">{n.noteNumber}</span>
                    <span className="text-muted-foreground">{n.supplierName || "-"} → {n.companyName || "-"}</span>
                    {shipDelay > 0 && <span className="text-amber-600 text-xs">{t("delayTypeShippingLate")} {shipDelay.toFixed(1)}{t("delayH")}</span>}
                    {distDelay > 0 && <span className="text-red-600 text-xs">{t("delayTypeDistributionLate")} {distDelay.toFixed(1)}{t("delayH")}</span>}
                    <span className="inline-block px-2 py-0.5 rounded-full text-xs" style={{ background: STATUS_COLORS[n.status] + "20", color: STATUS_COLORS[n.status] }}>{statusLabels[n.status] || n.status}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* 配送方式统计 + 延期统计图表 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border rounded-lg p-4">
          <h3 className="text-sm font-semibold mb-3">{t("chartDeliveryModeStats")}</h3>
          {distributions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">{t("chartNoDeliveryData")}</p>
          ) : (() => {
            const modeMap: Record<string, number> = {};
            distributions.forEach(d => { modeMap[d.distributionType] = (modeMap[d.distributionType] || 0) + 1; });
            const modeLabels: Record<string, string> = { logistics: t("chartLogistics"), express: t("chartExpress"), company: t("chartCompany") };
            const pieData = Object.entries(modeMap).map(([k, v]) => ({ name: modeLabels[k] || k, value: v, fill: k === "logistics" ? "#3b82f6" : k === "express" ? "#10b981" : "#f59e0b" }));
            return (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={50} outerRadius={90} paddingAngle={3} dataKey="value" label={({ name, value }) => `${name} ${value}`}>
                      {pieData.map((entry, index) => (<Cell key={`cm-${index}`} fill={entry.fill} />))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            );
          })()}
        </div>
        <div className="border rounded-lg p-4">
          <h3 className="text-sm font-semibold mb-3">{t("chartDelayStats")}</h3>
          {(() => {
            const shipDelayed = deliveryNotes.filter(n => {
              const ship = shipments.find(s => s.deliveryNoteId === n.id);
              if (!ship?.shipTime) return false;
              const dl = new Date(n.deliveryDate + "T24:00:00");
              return (new Date(ship.shipTime).getTime() - dl.getTime()) / (1000*60*60) > 12;
            }).length;
            const distDelayed = deliveryNotes.filter(n => {
              const dist = distributions.find(d => d.deliveryNoteId === n.id);
              if (!dist?.distributeTime) return false;
              const dl = new Date(n.deliveryDate + "T24:00:00");
              return (new Date(dist.distributeTime).getTime() - dl.getTime()) / (1000*60*60) > 24;
            }).length;
            const barData = [
              { name: t("chartOnTimeShip"), value: deliveryNotes.length - shipDelayed, fill: "#10b981" },
              { name: t("chartShipDelay"), value: shipDelayed, fill: "#f59e0b" },
              { name: t("chartOnTimeDist"), value: deliveryNotes.length - distDelayed, fill: "#3b82f6" },
              { name: t("chartDistDelay"), value: distDelayed, fill: "#ef4444" },
            ];
            return (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" />
                    <YAxis type="category" dataKey="name" width={80} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="value">
                      {barData.map((entry, index) => (<Cell key={`dbar-${index}`} fill={entry.fill} />))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            );
          })()}
        </div>
      </div>

        <h3 className="text-sm font-semibold mb-3">{t("chartRecentRecords")}</h3>
        {deliveryNotes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">{t("chartNoDeliveryRecords")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3 font-medium">{t("deliveryNoteHeaderNumber")}</th>
                  <th className="text-left py-2 px-3 font-medium">{t("deliveryNoteHeaderSupplier")}</th>
                  <th className="text-left py-2 px-3 font-medium">{t("deliveryNoteHeaderCompany")}</th>
                  <th className="text-center py-2 px-3 font-medium">{t("deliveryNoteHeaderItems")}</th>
                  <th className="text-center py-2 px-3 font-medium">{t("deliveryNoteHeaderQty")}</th>
                  <th className="text-center py-2 px-3 font-medium">{t("deliveryNoteHeaderStatus")}</th>
                  <th className="text-left py-2 px-3 font-medium">{t("deliveryNoteHeaderDate")}</th>
                </tr>
              </thead>
              <tbody>
                {deliveryNotes
                  .slice()
                  .sort((a, b) => (b.createTime || "").localeCompare(a.createTime || ""))
                  .slice(0, 10)
                  .map((note, index) => (
                    <tr key={note.id ? `delivery-${note.id}` : `delivery-fallback-${index}`} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="py-2 px-3 font-mono text-xs">{note.noteNumber}</td>
                      <td className="py-2 px-3">{note.supplierName || "-"}</td>
                      <td className="py-2 px-3">{note.companyName || "-"}</td>
                      <td className="py-2 px-3 text-center">{note.items.length}</td>
                      <td className="py-2 px-3 text-center">{note.items.reduce((s, i) => s + (Number(i.quantity) || 0), 0)}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="inline-block px-2 py-0.5 rounded-full text-xs font-medium" style={{ background: STATUS_COLORS[note.status] + "20", color: STATUS_COLORS[note.status] }}>
                          {getStatusLabel(note.status, t)}
                        </span>
                      </td>
                      <td className="py-2 px-3">{note.deliveryDate}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// 统计卡片组件
function StatCard({ title, value, icon, sub, highlight }: { title: string; value: number; icon: string; sub?: string; highlight?: boolean }) {
  return (
    <div className={`border rounded-lg p-4 ${highlight ? "border-amber-300 bg-amber-50/50" : ""}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm text-muted-foreground">{title}</span>
        <span className="text-lg">{icon}</span>
      </div>
      <div className="text-2xl font-bold">{value}</div>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

// ========== 主组件 ==========
interface DeliveryManagementProps {
  currentUserName?: string;
  currentUserRole?: string;
}

export default function DeliveryManagement({ currentUserName = "", currentUserRole = "" }: DeliveryManagementProps) {
  const t = useTranslations("delivery");
  const [activeTab, setActiveTab] = useState<ActiveTab>("delivery");
  const [basicSubTab, setBasicSubTab] = useState<BasicSubTab>("supplier");
  
  // 子模块权限检查 - admin拥有所有权限，其他用户需要配置
  const isAdmin = currentUserRole === UserRole.SYSTEM_ADMIN;
  const hasSubPermission = (subModule: string): boolean => {
    if (isAdmin) return true;
    // 非admin用户默认只能查看，后台权限管理可细粒度控制
    return true; // 目前先开放所有子模块，后续可通过权限API细控
  };
  
  // 基础数据 - 供应商和收货公司（送货管理内部维护）
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  // 收货公司数据从客户管理API获取
  const [customers, setCustomers] = useState<Company[]>([]);
  // 基础资料编辑模态框
  const [basicEditModal, setBasicEditModal] = useState<{ type: "supplier" | "company"; item?: Supplier | Company } | null>(null);
  const [selectedLabels, setSelectedLabels] = useState<Set<string>>(new Set());
  const [labelPreview, setLabelPreview] = useState<MaterialLabel | null>(null);
  const [deliveryPreview, setDeliveryPreview] = useState<DeliveryNote | null>(null);
  // 产品数据从产品管理API获取
  const [externalProducts, setExternalProducts] = useState<Product[]>([]);
  const [deliveryNotes, setDeliveryNotes] = useState<DeliveryNote[]>([]);
  const [materialLabels, setMaterialLabels] = useState<MaterialLabel[]>([]);
  // 物料标签编辑状态
  const [labelEditModal, setLabelEditModal] = useState<MaterialLabel | null>(null);
  // 新增物料标签状态
  const [newLabelModal, setNewLabelModal] = useState(false);
  const [newLabelForm, setNewLabelForm] = useState({ labelCode: "", supplierId: "", supplierName: "", productCode: "", productName: "", quantity: "1", unit: "个", purchaseOrder: "", receiveDate: new Date().toISOString().split("T")[0], companyName: "" });
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [productSearchResults, setProductSearchResults] = useState<Array<{ id: string; materialCode: string; projectName: string; specification?: string; unit?: string }>>([]);
  // 标签生成下拉菜单状态
  const [showLabelDropdown, setShowLabelDropdown] = useState(false);
  // 从订单生成标签状态
  const [showOrderDropdown, setShowOrderDropdown] = useState(false);
  const [orderList, setOrderList] = useState<any[]>([]);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderSearch, setOrderSearch] = useState("");
  // 新增标签 - 产品搜索关键字
  const [labelProductSearch, setLabelProductSearch] = useState("");
  // 预览模态框
  const [previewModal, setPreviewModal] = useState<{ type: "label" | "delivery"; data?: MaterialLabel | DeliveryNote } | null>(null);

  // ========== 发货/配送状态 ==========
  const [shipmentOrders, setShipmentOrders] = useState<ShipmentOrder[]>([]);
  const [distributionOrders, setDistributionOrders] = useState<DistributionOrder[]>([]);

  // ========== 分页状态 ==========
  const [deliveryPageSize, setDeliveryPageSize] = useState(() => { try { const s = localStorage.getItem("delivery-page-size"); return s ? parseInt(s) : 20; } catch { return 20; } });
  const [deliveryPage, setDeliveryPage] = useState(1);
  const [shipmentPageSize, setShipmentPageSize] = useState(() => { try { const s = localStorage.getItem("shipment-page-size"); return s ? parseInt(s) : 20; } catch { return 20; } });
  const [shipmentPage, setShipmentPage] = useState(1);
  const [distributionPageSize, setDistributionPageSize] = useState(() => { try { const s = localStorage.getItem("distribution-page-size"); return s ? parseInt(s) : 20; } catch { return 20; } });
  const [distributionPage, setDistributionPage] = useState(1);
  const [labelPageSize, setLabelPageSize] = useState(() => { try { const s = localStorage.getItem("label-page-size"); return s ? parseInt(s) : 20; } catch { return 20; } });
  const [labelPage, setLabelPage] = useState(1);
  const [basicPageSize, setBasicPageSize] = useState(() => { try { const s = localStorage.getItem("basic-page-size"); return s ? parseInt(s) : 20; } catch { return 20; } });
  const [basicPage, setBasicPage] = useState(1);

  // ========== 基础资料分页数据 ==========
  const paginatedSuppliers = useMemo(() => ({
    items: suppliers.slice((basicPage - 1) * basicPageSize, basicPage * basicPageSize),
    total: suppliers.length,
    totalPages: Math.ceil(suppliers.length / basicPageSize) || 1,
  }), [suppliers, basicPage, basicPageSize]);

  const paginatedCompanies = useMemo(() => ({
    items: customers.slice((basicPage - 1) * basicPageSize, basicPage * basicPageSize),
    total: customers.length,
    totalPages: Math.ceil(customers.length / basicPageSize) || 1,
  }), [customers, basicPage, basicPageSize]);
  // 发货模块 - 搜索与操作
  const [shipmentSearch, setShipmentSearch] = useState("");
  const [shipmentConfirmId, setShipmentConfirmId] = useState<string | null>(null);
  const [showShipmentAdvSearch, setShowShipmentAdvSearch] = useState(false);
  const [shipmentAdvSearch, setShipmentAdvSearch] = useState({ shipmentNumber: "", deliveryNoteNumber: "", supplierName: "", companyName: "", status: "", shipDate: "" });
  const [cancelShipmentId, setCancelShipmentId] = useState<string | null>(null);
  const [cancelShipmentReason, setCancelShipmentReason] = useState("");
  const [uploadReceiptShipmentId, setUploadReceiptShipmentId] = useState<string | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [expandedShipmentId, setExpandedShipmentId] = useState<string | null>(null);
  // 配送模块 - 搜索与操作
  const [distributionSearch, setDistributionSearch] = useState("");
  const [showDistAdvSearch, setShowDistAdvSearch] = useState(false);
  const [distAdvSearch, setDistAdvSearch] = useState({ distributionNumber: "", shipmentNumber: "", companyName: "", status: "", distributionType: "", supplierName: "", distributeDate: "" });
  const [cancelDistId, setCancelDistId] = useState<string | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<{ id: string; title: string; reason: string } | null>(null);
  const [cancelDistReason, setCancelDistReason] = useState("");
  const [expandedDistId, setExpandedDistId] = useState<string | null>(null);
  const [showDistModeForId, setShowDistModeForId] = useState<string | null>(null); // 配送操作步骤控制
  const [viewReceiptId, setViewReceiptId] = useState<string | null>(null);
  const [distributeModal, setDistributeModal] = useState<{ shipmentNumber: string; type: "logistics" | "express" | "company" } | null>(null);
  const [distributeForm, setDistributeForm] = useState({
    logisticsCompany: "", logisticsNumber: "", logisticsDriverName: "", logisticsDriverId: "", logisticsDriverPhone: "",
    expressCompany: "", expressNumber: "",
    companyDriverName: "", companyDriverId: "", companyDriverPhone: "",
  });
  const [completeConfirmId, setCompleteConfirmId] = useState<string | null>(null);
  const [failConfirmId, setFailConfirmId] = useState<string | null>(null);
  const [failReason, setFailReason] = useState("");
  // 收货公司本地编辑数据（收货人、收货电话、收货地址用于送货单，不同步到客户管理）
  const [companyLocalData, setCompanyLocalData] = useState<Record<string, { contact?: string; phone?: string; address?: string }>>(() => {
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("companyLocalData");
        return saved ? JSON.parse(saved) : {};
      } catch { return {}; }
    }
    return {};
  });

  // 保存companyLocalData到localStorage
  const updateCompanyLocalData = (updater: (prev: Record<string, { contact?: string; phone?: string; address?: string }>) => Record<string, { contact?: string; phone?: string; address?: string }>) => {
    setCompanyLocalData((prev) => {
      const newData = updater(prev);
      try { localStorage.setItem("companyLocalData", JSON.stringify(newData)); } catch {}
      return newData;
    });
  };
  
  // 编辑状态 - 送货单t("actionEdit")
  const [deliveryEditModal, setDeliveryEditModal] = useState<DeliveryNote | null>(null);
  const [message, setMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);
  
  // 送货单筛选
  const [deliveryFilter, setDeliveryFilter] = useState("");
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState<string>("all");
  useEffect(() => { localStorage.setItem("delivery-page-size", String(deliveryPageSize)); }, [deliveryPageSize]);
  useEffect(() => { localStorage.setItem("shipment-page-size", String(shipmentPageSize)); }, [shipmentPageSize]);
  useEffect(() => { localStorage.setItem("distribution-page-size", String(distributionPageSize)); }, [distributionPageSize]);
  useEffect(() => { localStorage.setItem("label-page-size", String(labelPageSize)); }, [labelPageSize]);
  useEffect(() => { localStorage.setItem("basic-page-size", String(basicPageSize)); }, [basicPageSize]);

  // ========== 过滤器变更时重置页码 ==========
  useEffect(() => { setDeliveryPage(1); }, [deliveryFilter, deliveryStatusFilter]);
  useEffect(() => { setShipmentPage(1); }, [shipmentSearch, shipmentAdvSearch]);
  useEffect(() => { setDistributionPage(1); }, [distributionSearch, distAdvSearch]);
  useEffect(() => { setLabelPage(1); }, []);
  useEffect(() => { setBasicPage(1); }, [basicSubTab]);

  // ========== 筛选后的发货/配送数据（用于分页计数） ==========
  const filteredShipments = useMemo(() => shipmentOrders.filter(s => {
    if (!shipmentSearch.trim() && !Object.values(shipmentAdvSearch).some(v => v)) return true;
    const q = shipmentSearch.toLowerCase();
    let match = true;
    if (shipmentSearch.trim()) {
      match = s.shipmentNumber.toLowerCase().includes(q) || s.deliveryNoteNumber.toLowerCase().includes(q) || (s.supplierName || "").toLowerCase().includes(q) || (s.companyName || "").toLowerCase().includes(q);
    }
    if (shipmentAdvSearch.shipmentNumber && !s.shipmentNumber.toLowerCase().includes(shipmentAdvSearch.shipmentNumber.toLowerCase())) match = false;
    if (shipmentAdvSearch.deliveryNoteNumber && !s.deliveryNoteNumber.toLowerCase().includes(shipmentAdvSearch.deliveryNoteNumber.toLowerCase())) match = false;
    if (shipmentAdvSearch.supplierName && !(s.supplierName || "").toLowerCase().includes(shipmentAdvSearch.supplierName.toLowerCase())) match = false;
    if (shipmentAdvSearch.companyName && !(s.companyName || "").toLowerCase().includes(shipmentAdvSearch.companyName.toLowerCase())) match = false;
    if (shipmentAdvSearch.status && s.status !== shipmentAdvSearch.status) match = false;
    if (shipmentAdvSearch.shipDate && s.shipTime && !s.shipTime.startsWith(shipmentAdvSearch.shipDate)) match = false;
    return match;
  }).sort((a, b) => (b.createTime || "").localeCompare(a.createTime || "")), [shipmentOrders, shipmentSearch, shipmentAdvSearch]);

  const filteredDistributions = useMemo(() => distributionOrders.filter(d => {
    if (!distributionSearch.trim() && !Object.values(distAdvSearch).some(v => v)) return true;
    const q = distributionSearch.toLowerCase();
    let match = true;
    if (distributionSearch.trim()) {
      match = d.distributionNumber.toLowerCase().includes(q) || d.shipmentNumber.toLowerCase().includes(q) || (d.supplierName || "").toLowerCase().includes(q) || (d.companyName || "").toLowerCase().includes(q);
    }
    if (distAdvSearch.distributionNumber && !d.distributionNumber.toLowerCase().includes(distAdvSearch.distributionNumber.toLowerCase())) match = false;
    if (distAdvSearch.shipmentNumber && !d.shipmentNumber.toLowerCase().includes(distAdvSearch.shipmentNumber.toLowerCase())) match = false;
    if (distAdvSearch.supplierName && !(d.supplierName || "").toLowerCase().includes(distAdvSearch.supplierName.toLowerCase())) match = false;
    if (distAdvSearch.companyName && !(d.companyName || "").toLowerCase().includes(distAdvSearch.companyName.toLowerCase())) match = false;
    if (distAdvSearch.status && d.status !== distAdvSearch.status) match = false;
    if (distAdvSearch.distributeDate && d.distributeTime && !d.distributeTime.startsWith(distAdvSearch.distributeDate)) match = false;
    return match;
  }).sort((a, b) => (b.createTime || "").localeCompare(a.createTime || "")), [distributionOrders, distributionSearch, distAdvSearch]);

  const [showDeliveryAdvSearch, setShowDeliveryAdvSearch] = useState(false);
  const [deliveryAdvSearch, setDeliveryAdvSearch] = useState({ noteNumber: "", supplierName: "", companyName: "", deliveryDate: "", status: "all" });
  
  // 打印相关
  const printRef = useRef<HTMLDivElement>(null);

  // 加载数据
  useEffect(() => {
    const loadData = async () => {
      try {
        const s = localStorage.getItem(STORAGE_KEYS.suppliers);
        const c = localStorage.getItem(STORAGE_KEYS.companies);
        const d = localStorage.getItem(STORAGE_KEYS.deliveryNotes);
        const l = localStorage.getItem(STORAGE_KEYS.materialLabels);
        const sh = localStorage.getItem(STORAGE_KEYS.shipmentOrders);
        const di = localStorage.getItem(STORAGE_KEYS.distributionOrders);

        // 自动从 seed JSON 加载缺失的测试数据
        const loadSeed = async () => {
          try {
            const seedRes = await fetch('/delivery-seed-data.json');
            if (!seedRes.ok) return;
            const seed = await seedRes.json();

            // 4 个主表全部为空 → 加载全部
            let seedNeeded = false;
            try {
              const dn = d ? JSON.parse(d) : [];
              const shp = sh ? JSON.parse(sh) : [];
              const dist = di ? JSON.parse(di) : [];
              const lbl = l ? JSON.parse(l) : [];
              if (dn.length === 0 && shp.length === 0 && dist.length === 0 && lbl.length === 0) {
                seedNeeded = true;
              }
            } catch { seedNeeded = true; }

            if (seedNeeded) {
              if (seed.deliveryNotes) localStorage.setItem(STORAGE_KEYS.deliveryNotes, JSON.stringify(seed.deliveryNotes));
              if (seed.shipmentOrders) localStorage.setItem(STORAGE_KEYS.shipmentOrders, JSON.stringify(seed.shipmentOrders));
              if (seed.distributionOrders) localStorage.setItem(STORAGE_KEYS.distributionOrders, JSON.stringify(seed.distributionOrders));
              if (seed.materialLabels) localStorage.setItem(STORAGE_KEYS.materialLabels, JSON.stringify(seed.materialLabels));
              if (seed.suppliers) localStorage.setItem(STORAGE_KEYS.suppliers, JSON.stringify(seed.suppliers));
              if (seed.companies) localStorage.setItem(STORAGE_KEYS.companies, JSON.stringify(seed.companies));
              console.log(t("logSeedInjected"));
              return;
            }

            // 主表已存在，但供应商/客户缺失 → 只补全供应商和客户
            let partialSeed = false;
            try {
              const sup = s ? JSON.parse(s) : [];
              const comp = c ? JSON.parse(c) : [];
              if (sup.length === 0 && seed.suppliers) {
                localStorage.setItem(STORAGE_KEYS.suppliers, JSON.stringify(seed.suppliers));
                partialSeed = true;
              }
              if (comp.length === 0 && seed.companies) {
                localStorage.setItem(STORAGE_KEYS.companies, JSON.stringify(seed.companies));
                partialSeed = true;
              }
            } catch { /* ignore */ }
            if (partialSeed) console.log("Partial seed: suppliers/companies restored");
          } catch (e) {
            console.error(t("logSeedLoadFailed"), e);
          }
        };
        await loadSeed();

        // 重新读取（可能已由种子数据填充）
        const dd = localStorage.getItem(STORAGE_KEYS.deliveryNotes);
        const ll = localStorage.getItem(STORAGE_KEYS.materialLabels);
        
        setSuppliers(s ? JSON.parse(s) : []);
        setCompanies(c ? JSON.parse(c) : []);
        setDeliveryNotes(dd ? JSON.parse(dd) : []);
        // 加载物料标签时去重（防止历史重复ID）
        const loadedLabels: MaterialLabel[] = ll ? JSON.parse(ll) : [];
        const seenIds = new Set<string>();
        const uniqueLabels = loadedLabels.filter((label: MaterialLabel) => {
          if (seenIds.has(label.id)) return false;
          seenIds.add(label.id);
          return true;
        });
        setMaterialLabels(uniqueLabels);
        // 加载发货单和配送单
        const ssh = localStorage.getItem(STORAGE_KEYS.shipmentOrders);
        const ddi = localStorage.getItem(STORAGE_KEYS.distributionOrders);
        setShipmentOrders(ssh ? JSON.parse(ssh) : []);
        setDistributionOrders(ddi ? JSON.parse(ddi) : []);

        // 从产品管理API获取产品数据
        try {
          const response = await fetch("/api/products");
          if (response.ok) {
            const result = await response.json();
            if (result.success && result.data) {
              // 将API产品数据转换为送货管理需要的格式
              const apiProducts: Product[] = result.data.map((p: Record<string, unknown>) => ({
                id: p.id as string,
                materialCode: (p.materialCode as string) || "",
                projectName: (p.projectName as string) || "",
                specification: (p.specification as string) || "",
                description: (p.description as string) || "",
                unit: (p.unit as string) || t("operatorUnit"),
                status: (p.status as string) || "active",
              }));
              setExternalProducts(apiProducts);
            }
          }
        } catch (err) {
          console.error("Failed to load products from API", err);
        }

        // 从客户管理API获取收货公司数据
        try {
          const custResponse = await fetch("/api/customers?status=active");
          if (custResponse.ok) {
            const custResult = await custResponse.json();
            if (custResult.success && custResult.data) {
              const custData: Company[] = custResult.data.map((c: Record<string, unknown>) => ({
                id: c.id as string,
                name: (c.customerName as string) || "",
                customerName: (c.customerName as string) || "",
                customerCode: (c.customerCode as string) || "",
                address: (c.address as string) || "",
                contact: (c.contact as string) || "",
                phone: (c.phone as string) || "",
                createTime: (c.createdAt as string) || "",
              }));
              setCustomers(custData);
              // 同步更新companies状态，确保送货单等模块可以获取收货公司数据
              setCompanies(custData);
            }
          }
        } catch (err) {
          console.error("Failed to load customers from API", err);
        }
      } catch (e) {
        console.error("Failed to load data", e);
      }
    };
    loadData();
  }, []);

  // 保存数据
  const saveData = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.suppliers, JSON.stringify(suppliers));
      localStorage.setItem(STORAGE_KEYS.companies, JSON.stringify(companies));
      localStorage.setItem(STORAGE_KEYS.deliveryNotes, JSON.stringify(deliveryNotes));
      localStorage.setItem(STORAGE_KEYS.materialLabels, JSON.stringify(materialLabels));
      localStorage.setItem(STORAGE_KEYS.shipmentOrders, JSON.stringify(shipmentOrders));
      localStorage.setItem(STORAGE_KEYS.distributionOrders, JSON.stringify(distributionOrders));
    } catch (e) {
      console.error("Failed to save data", e);
    }
  }, [suppliers, companies, deliveryNotes, materialLabels, shipmentOrders, distributionOrders]);

  useEffect(() => {
    if (suppliers.length > 0 || companies.length > 0 || deliveryNotes.length > 0 || materialLabels.length > 0) {
      saveData();
    }
  }, [suppliers, companies, deliveryNotes, materialLabels, saveData]);

  // 显示消息
  const showMessage = (text: string, type: "success" | "error") => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 3000);
  };

  // ========== 基础资料管理 ==========
  // 供应商管理
  const handleAddSupplier = () => {
    const newSupplier: Supplier = {
      id: generateId("SUP"),
      name: "",
      englishName: "",
      shortName: "",
      contact: "",
      phone: "",
      createTime: formatDate(),
    };
    setSuppliers((prev) => [...prev, newSupplier]);
  };

  const handleEditSupplier = (supplier: Supplier) => {
    const name = prompt(t("promptSupplierName"), supplier.name);
    if (!name) return;
    setSuppliers(prev => prev.map(s => s.id === supplier.id ? { ...s, name, englishName: supplier.englishName, shortName: supplier.shortName, contact: supplier.contact, phone: supplier.phone, updateTime: new Date().toISOString().slice(0, 10) } : s));
    setBasicEditModal(null);
    showMessage(t("msgSupplierUpdated"), "success");
  };

  const handleDeleteSupplier = (id: string) => {
    if (confirm(t("msgConfirmDeleteSupplier"))) {
      setSuppliers(prev => prev.filter(s => s.id !== id));
      showMessage(t("msgDeleted"), "success");
    }
  };

  const handleEditCompany = (company: Company) => {
    setBasicEditModal({ type: "company", item: company });
  };

  const handleSaveCompany = (company: Company) => {
    const name = prompt(t("promptCompanyName"), company.name);
    if (!name) return;
    setCompanies(prev => prev.map(c => c.id === company.id ? { ...c, name, customerName: name, customerCode: company.customerCode, address: company.address, contact: company.contact, phone: company.phone, createTime: company.createTime } : c));
    setBasicEditModal(null);
    showMessage(t("msgCompanyUpdated"), "success");
  };

  const handleDeleteCompany = (id: string) => {
    if (confirm(t("msgConfirmDeleteCompany"))) {
      setCompanies(prev => prev.filter(c => c.id !== id));
      showMessage(t("msgDeleted"), "success");
    }
  };

  // 收货公司管理
  const handleAddCompany = () => {
    const newCompany: Company = {
      id: generateId("COM"),
      name: "",
      address: "",
      contact: "",
      phone: "",
      createTime: formatDate(),
    };
    setCompanies((prev) => [...prev, newCompany]);
  };

  // ========== 送货单管理 ==========
  const handleAddDeliveryNote = () => {
    if (suppliers.length === 0) {
      showMessage(t("msgAddSupplierFirst"), "error");
      return;
    }
    if (companies.length === 0) {
      showMessage(t("msgAddCompanyFirst"), "error");
      return;
    }
    if (externalProducts.length === 0) {
      showMessage(t("msgNoProducts"), "error");
      return;
    }
    
    const firstSupplier = suppliers[0];
    const firstCompany = companies[0];
    const firstCompanyLocal = companyLocalData[firstCompany?.id || ""];
    const newNote: DeliveryNote = {
      id: generateId("DN"),
      noteNumber: `DN${Date.now()}`,
      supplierId: firstSupplier?.id || "",
      supplierName: firstSupplier?.name || "",
      companyId: firstCompany?.id || "",
      companyName: firstCompany?.name || firstCompany?.customerName || "",
      deliveryDate: new Date().toISOString().split("T")[0] || '',
      items: [],
      status: "pending",
      createTime: formatDate(),
      receiver: firstCompanyLocal?.contact || firstCompany?.contact || "",
      contactPhone: firstCompanyLocal?.phone || firstCompany?.phone || "",
      deliveryAddress: firstCompanyLocal?.address || firstCompany?.address || "",
    };
    setDeliveryEditModal(newNote);
  };

  const handleEditDeliveryNote = (note: DeliveryNote) => {
    if (note.status === "completed") {
      showMessage(t("msgCompletedCannotEdit"), "error");
      return;
    }
    const shipment = shipmentOrders.find(s => s.deliveryNoteId === note.id);
    if (shipment && ["shipped", "in_distribution"].includes(shipment.status)) {
      showMessage(t("msgInTransitCannotEdit"), "error");
      return;
    }
    if (note.status === "in_transit") {
      showMessage(t("msgInTransitCannotEdit"), "error");
      return;
    }
    setDeliveryEditModal({ ...note });
  };

  const handleSaveDeliveryNote = (note: DeliveryNote) => {
    const existingIndex = deliveryNotes.findIndex((n) => n.id === note.id);
    if (existingIndex >= 0) {
      setDeliveryNotes((prev) =>
        prev.map((n, i) => (i === existingIndex ? note : n))
      );
    } else {
      setDeliveryNotes((prev) => [...prev, note]);
      // 新建送货单时自动生成发货单
      autoCreateShipmentOrder(note);
    }
    setDeliveryEditModal(null);
    showMessage(t("msgSaveSuccess"), "success");
  };

  const handleDeleteDeliveryNote = (id: string) => {
    const note = deliveryNotes.find(n => n.id === id);
    if (!note) return;
    if (note.status === "completed") {
      setDeleteWarning({ id, title: t("msgCannotDelete"), reason: t("msgCompletedCannotDelete") });
      return;
    }
    const shipment = shipmentOrders.find(s => s.deliveryNoteId === id);
    if (shipment && ["shipped", "in_distribution"].includes(shipment.status)) {
      const statusText = shipment.status === "shipped" ? t("statusLabelShipped") : t("statusLabelInTransit");
      setDeleteWarning({ id, title: t("msgCannotDelete"), reason: t("msgInProcessCannotDelete") });
      return;
    }
    if (note.status === "in_transit") {
      setDeleteWarning({ id, title: t("msgCannotDelete"), reason: t("msgInTransitCannotDelete") });
      return;
    }
    if (confirm(t("msgConfirmDeleteNote"))) {
      setDeliveryNotes((prev) => prev.filter((n) => n.id !== id));
      showMessage(t("msgDeleteSuccess"), "success");
    }
  };

  // ========== 发货/配送业务逻辑 ==========

  // 送货单保存时，自动生成发货单
  const autoCreateShipmentOrder = (note: DeliveryNote) => {
    const existing = shipmentOrders.find(s => s.deliveryNoteId === note.id);
    if (!existing) {
      const newShipment: ShipmentOrder = {
        id: generateId("SH"),
        shipmentNumber: note.noteNumber,
        deliveryNoteId: note.id,
        deliveryNoteNumber: note.noteNumber,
        supplierName: note.supplierName,
        companyName: note.companyName,
        status: "pending_ship",
        createTime: new Date().toISOString(),
      };
      setShipmentOrders(prev => [...prev, newShipment]);
    }
  };

  // 发货确认
  const handleConfirmShipment = (shipmentId: string) => {
    // 校验送货日期：如果送货日期 > 当前日期+24小时，不允许发货
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (shipment) {
      const note = deliveryNotes.find(n => n.id === shipment.deliveryNoteId);
      if (note) {
        const deliveryDateEnd = new Date(note.deliveryDate + "T24:00:00");
        const nowPlus24h = new Date(Date.now() + 24 * 60 * 60 * 1000);
        if (deliveryDateEnd > nowPlus24h) {
          showMessage(t("msgDeliveryDateTooLate"), "error");
          return;
        }
      }
    }
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        return { ...s, status: "shipped" as const, shipTime: new Date().toISOString(), shipOperator: currentUserName || t("operatorUnknown") };
      }
      return s;
    }));
    // 更新送货单状态
    if (shipment) {
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === shipment.deliveryNoteId) {
          return { ...n, status: "in_transit" as const };
        }
        return n;
      }));
    }
    setShipmentConfirmId(null);
    showMessage(t("msgShipmentConfirmed"), "success");
  };

  // 发货完成后自动创建配送单
  const handleShippedAndCreateDistribution = (shipmentId: string) => {
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (!shipment) return;
    // 更新发货单状态
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        return { ...s, status: "shipped" as const, shipTime: new Date().toISOString(), shipOperator: currentUserName || t("operatorUnknown") };
      }
      return s;
    }));
    // 更新送货单状态
    setDeliveryNotes(prev => prev.map(n => {
      if (n.id === shipment.deliveryNoteId) {
        return { ...n, status: "in_transit" as const };
      }
      return n;
    }));
    // 创建配送单
    const note = deliveryNotes.find(n => n.id === shipment.deliveryNoteId);
    const existingDist = distributionOrders.find(d => d.shipmentId === shipmentId);
    if (!existingDist) {
      const newDist: DistributionOrder = {
        id: generateId("DS"),
        distributionNumber: `DS${Date.now()}${Math.floor(Math.random() * 1000)}`,
        shipmentId: shipmentId,
        shipmentNumber: shipment.shipmentNumber,
        deliveryNoteId: shipment.deliveryNoteId,
        supplierName: shipment.supplierName,
        companyName: shipment.companyName,
        deliveryAddress: note?.deliveryAddress,
        receiver: note?.receiver,
        receiverPhone: note?.contactPhone,
        distributionType: "logistics",
        status: "pending_distribute",
        createTime: new Date().toISOString(),
      };
      setDistributionOrders(prev => [...prev, newDist]);
    }
    setShipmentConfirmId(null);
    showMessage(t("msgShipmentCreatedDist"), "success");
  };

  // 配送确认（选择配送方式并填写信息）
  const handleConfirmDistribution = () => {
    if (!distributeModal) return;
    const { shipmentNumber, type } = distributeModal;
    const dist = distributionOrders.find(d => d.shipmentNumber === shipmentNumber && d.status === "pending_distribute");
    if (!dist) return;

    setDistributionOrders(prev => prev.map(d => {
      if (d.id === dist.id) {
        const base = {
          ...d,
          distributionType: type,
          status: "in_distribution" as const,
          distributeTime: new Date().toISOString(),
          distributor: currentUserName || t("operatorUnknown"),
        };
        if (type === "logistics") {
          return { ...base, logisticsCompany: distributeForm.logisticsCompany, logisticsNumber: distributeForm.logisticsNumber, logisticsDriverName: distributeForm.logisticsDriverName, logisticsDriverId: distributeForm.logisticsDriverId, logisticsDriverPhone: distributeForm.logisticsDriverPhone };
        } else if (type === "express") {
          return { ...base, expressCompany: distributeForm.expressCompany, expressNumber: distributeForm.expressNumber };
        } else {
          return { ...base, companyDriverName: distributeForm.companyDriverName, companyDriverId: distributeForm.companyDriverId, companyDriverPhone: distributeForm.companyDriverPhone };
        }
      }
      return d;
    }));

    // 更新发货单状态
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === dist.shipmentId) {
        return { ...s, status: "in_distribution" as const };
      }
      return s;
    }));
    // 更新送货单状态
    setDeliveryNotes(prev => prev.map(n => {
      if (n.id === dist.deliveryNoteId) {
        return { ...n, status: "in_transit" as const };
      }
      return n;
    }));

    setDistributeModal(null);
    setDistributeForm({ logisticsCompany: "", logisticsNumber: "", logisticsDriverName: "", logisticsDriverId: "", logisticsDriverPhone: "", expressCompany: "", expressNumber: "", companyDriverName: "", companyDriverId: "", companyDriverPhone: "" });
    showMessage(t("msgDistConfirmed"), "success");
  };

  // 配送完成
  const handleDistributionComplete = (distId: string) => {
    setDistributionOrders(prev => prev.map(d => {
      if (d.id === distId) {
        return { ...d, status: "delivered" as const, completeTime: new Date().toISOString() };
      }
      return d;
    }));
    // 更新发货单状态
    const dist = distributionOrders.find(d => d.id === distId);
    if (dist) {
      setShipmentOrders(prev => prev.map(s => {
        if (s.id === dist.shipmentId) {
          return { ...s, status: "delivered" as const };
        }
        return s;
      }));
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === dist.deliveryNoteId) {
          return { ...n, status: "delivered" as const };
        }
        return n;
      }));
    }
    setCompleteConfirmId(null);
    showMessage(t("msgDistCompleted"), "success");
  };

  // 配送失败
  const handleDistributionFailed = (distId: string) => {
    setDistributionOrders(prev => prev.map(d => {
      if (d.id === distId) {
        const failureRecord = { time: new Date().toISOString(), reason: failReason || t("statusLabelFailed"), type: t("statusLabelFailed") };
        return { ...d, status: "failed" as const, failReason: failReason || t("statusLabelFailed"), completeTime: new Date().toISOString(), failureHistory: [...(d.failureHistory || []), failureRecord] };
      }
      return d;
    }));
    const dist = distributionOrders.find(d => d.id === distId);
    if (dist) {
      setShipmentOrders(prev => prev.map(s => {
        if (s.id === dist.shipmentId) {
          const failureRecord = { time: new Date().toISOString(), reason: failReason || t("statusLabelFailed"), type: t("statusLabelFailed") };
          return { ...s, status: "cancelled" as const, failureHistory: [...(s.failureHistory || []), failureRecord] };
        }
        return s;
      }));
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === dist.deliveryNoteId) {
          return { ...n, status: "cancelled" as const };
        }
        return n;
      }));
    }
    setFailConfirmId(null);
    setFailReason("");
    showMessage(t("msgMarkedFailed"), "success");
  };

  // 发货员确认"已送达" → 标记"已完成"
  const handleMarkCompleted = (shipmentId: string) => {
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        return { ...s, status: "completed" as const };
      }
      return s;
    }));
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (shipment) {
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === shipment.deliveryNoteId) {
          return { ...n, status: "completed" as const };
        }
        return n;
      }));
    }
    showMessage(t("msgMarkedCompleted"), "success");
  };

  // 发货员确认"配送失败" → 标记"取消"
  const handleMarkCancelled = (shipmentId: string) => {
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        return { ...s, status: "cancelled" as const };
      }
      return s;
    }));
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (shipment) {
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === shipment.deliveryNoteId) {
          return { ...n, status: "cancelled" as const };
        }
        return n;
      }));
    }
    showMessage(t("msgMarkedCancelled"), "success");
  };

  // "取消"后重新发起配送
  const handleRedistribute = (shipmentId: string) => {
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (!shipment) return;
    // 更新发货单状态为已发货
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        return { ...s, status: "shipped" as const };
      }
      return s;
    }));
    // 更新送货单状态
    setDeliveryNotes(prev => prev.map(n => {
      if (n.id === shipment.deliveryNoteId) {
        return { ...n, status: "in_transit" as const };
      }
      return n;
    }));
    // 创建新配送单
    const note = deliveryNotes.find(n => n.id === shipment.deliveryNoteId);
    const newDist: DistributionOrder = {
      id: generateId("DS"),
      distributionNumber: `DS${Date.now()}${Math.floor(Math.random() * 1000)}`,
      shipmentId: shipmentId,
      shipmentNumber: shipment.shipmentNumber,
      deliveryNoteId: shipment.deliveryNoteId,
      supplierName: shipment.supplierName,
      companyName: shipment.companyName,
      deliveryAddress: note?.deliveryAddress,
      receiver: note?.receiver,
      receiverPhone: note?.contactPhone,
      distributionType: "logistics",
      status: "pending_distribute",
      createTime: new Date().toISOString(),
    };
    setDistributionOrders(prev => [...prev, newDist]);
    showMessage(t("msgRedistributed"), "success");
  };

  // ========== 取消发货（13） ==========

  const handleCancelShipment = (shipmentId: string) => {
    if (!cancelShipmentReason.trim()) {
      showMessage(t("msgPleaseInputCancelReason"), "error");
      return;
    }
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        const failureRecord = { time: new Date().toISOString(), reason: cancelShipmentReason, type: t("failureTypeCancelShipment") };
        return { ...s, status: "pending_ship" as const, cancelReason: cancelShipmentReason, shipTime: undefined, failureHistory: [...(s.failureHistory || []), failureRecord] };
      }
      return s;
    }));
    // 删除关联的配送单
    setDistributionOrders(prev => prev.filter(d => d.shipmentId !== shipmentId));
    // 恢复送货单状态
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (shipment) {
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === shipment.deliveryNoteId) {
          return { ...n, status: "pending" as const };
        }
        return n;
      }));
    }
    setCancelShipmentId(null);
    setCancelShipmentReason("");
    showMessage(t("msgShipmentCancelled"), "success");
  };

  // ========== 取消配送（14） ==========

  const handleCancelDistribution = (distId: string) => {
    if (!cancelDistReason.trim()) {
      showMessage(t("msgPleaseInputCancelReason"), "error");
      return;
    }
    const dist = distributionOrders.find(d => d.id === distId);
    if (!dist) return;
    // 更新配送单状态
    setDistributionOrders(prev => prev.map(d => {
      if (d.id === distId) {
        const failureRecord = { time: new Date().toISOString(), reason: cancelDistReason, type: t("failureTypeCancelDist") };
        return { ...d, status: "failed" as const, cancelReason: cancelDistReason, completeTime: new Date().toISOString(), failureHistory: [...(d.failureHistory || []), failureRecord] };
      }
      return d;
    }));
    // 发货单退回到已发货状态，并记录失败
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === dist.shipmentId) {
        const failureRecord = { time: new Date().toISOString(), reason: cancelDistReason, type: t("failureTypeDistCancel") };
        return { ...s, status: "shipped" as const, failureHistory: [...(s.failureHistory || []), failureRecord] };
      }
      return s;
    }));
    // 送货单退回到发货中
    if (dist) {
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === dist.deliveryNoteId) {
          return { ...n, status: "in_transit" as const };
        }
        return n;
      }));
    }
    setCancelDistId(null);
    setCancelDistReason("");
    showMessage(t("msgDistCancelled"), "success");
  };

  // ========== 上传回单（5） ==========

  const handleUploadReceipt = () => {
    if (!receiptFile || !uploadReceiptShipmentId) return;
    // 将文件转为 base64 存储（实际生产应上传到对象存储）
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      const newReceipt = { name: receiptFile.name, url: base64, type: receiptFile.type, uploadedAt: new Date().toISOString() };
      setShipmentOrders(prev => prev.map(s => {
        if (s.id === uploadReceiptShipmentId) {
          return { ...s, receipt: [...(s.receipt || []), newReceipt] };
        }
        return s;
      }));
      setUploadReceiptShipmentId(null);
      setReceiptFile(null);
      showMessage(t("msgReceiptUploaded"), "success");
    };
    reader.readAsDataURL(receiptFile);
  };

  // 发货员确认"已送达"时自动弹出回单上传（5）
  const handleMarkCompletedWithReceipt = (shipmentId: string) => {
    setUploadReceiptShipmentId(shipmentId);
  };

  const handleMarkCompletedConfirm = (shipmentId: string) => {
    // 标记已完成
    setShipmentOrders(prev => prev.map(s => {
      if (s.id === shipmentId) {
        return { ...s, status: "completed" as const };
      }
      return s;
    }));
    const shipment = shipmentOrders.find(s => s.id === shipmentId);
    if (shipment) {
      setDeliveryNotes(prev => prev.map(n => {
        if (n.id === shipment.deliveryNoteId) {
          return { ...n, status: "completed" as const };
        }
        return n;
      }));
    }
    // 如果有回单文件则上传
    if (receiptFile) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const base64 = e.target?.result as string;
        const newReceipt = { name: receiptFile.name, url: base64, type: receiptFile.type, uploadedAt: new Date().toISOString() };
        setShipmentOrders(prev => prev.map(s => {
          if (s.id === shipmentId) {
            return { ...s, receipt: [...(s.receipt || []), newReceipt] };
          }
          return s;
        }));
      };
      reader.readAsDataURL(receiptFile);
    }
    setUploadReceiptShipmentId(null);
    setReceiptFile(null);
    showMessage(t("msgMarkedCompleted"), "success");
  };

  // ========== 导出Excel（7,9） ==========
  const handleExportShipments = () => {
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet(t("worksheetShipment"));
    ws.columns = [
      { header: t("shipmentHeaderShipmentNumber"), key: "shipmentNumber", width: 20 },
      { header: t("shipmentHeaderDeliveryNumber"), key: "deliveryNoteNumber", width: 20 },
      { header: t("shipmentHeaderSupplier"), key: "supplierName", width: 15 },
      { header: t("shipmentHeaderCompany"), key: "companyName", width: 15 },
      { header: t("shipmentHeaderStatus"), key: "status", width: 12 },
      { header: t("shipmentHeaderShipTime"), key: "shipTime", width: 20 },
      { header: t("shipmentHeaderReceipt"), key: "receipt", width: 10 },
      { header: t("shipmentHeaderCancelReason"), key: "cancelReason", width: 20 },
    ];
    const statusLabels: Record<string, string> = { pending_ship: t("statusLabelPending"), shipped: t("statusLabelShipped"), in_distribution: t("statusLabelInTransit"), delivered: t("statusLabelDelivered"), completed: t("statusLabelCompleted"), cancelled: t("statusLabelCancelled") };
    shipmentOrders.forEach(s => {
      ws.addRow({ ...s, status: statusLabels[s.status] || s.status, receipt: s.receipt ? t("labelPrint") : "-", shipTime: s.shipTime ? new Date(s.shipTime).toLocaleString() : "-" });
    });
    workbook.xlsx.writeBuffer().then((buffer: ArrayBuffer) => {
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${t("exportShipmentFilename")}${new Date().toISOString().slice(0,10)}.xlsx`; a.click();
      URL.revokeObjectURL(url);
    });
  };

  const handleExportDistributions = () => {
    const ExcelJS = require("exceljs");
    const workbook = new ExcelJS.Workbook();
    const ws = workbook.addWorksheet(t("worksheetDistribution"));
    ws.columns = [
      { header: t("distributionHeaderDistNumber"), key: "distributionNumber", width: 20 },
      { header: t("distributionHeaderShipmentNumber"), key: "shipmentNumber", width: 20 },
      { header: t("distributionHeaderSupplier"), key: "supplierName", width: 15 },
      { header: t("distributionHeaderCompany"), key: "companyName", width: 15 },
      { header: t("distributionHeaderMode"), key: "distributionType", width: 12 },
      { header: t("distributionHeaderStatus"), key: "status", width: 12 },
      { header: t("distributionHeaderDistTime"), key: "distributeTime", width: 20 },
      { header: t("distributionHeaderCancelReason"), key: "cancelReason", width: 20 },
    ];
    const statusLabels: Record<string, string> = { pending_distribute: t("statusLabelPendingDistribute"), in_distribution: t("statusLabelInTransit"), delivered: t("statusLabelDelivered"), failed: t("statusLabelFailed") };
    const typeLabels: Record<string, string> = { logistics: t("chartLogistics"), express: t("chartExpress"), company: t("chartCompany") };
    distributionOrders.forEach(d => {
      ws.addRow({ ...d, status: statusLabels[d.status] || d.status, distributionType: typeLabels[d.distributionType] || "-", distributeTime: d.distributeTime ? new Date(d.distributeTime).toLocaleString() : "-" });
    });
    workbook.xlsx.writeBuffer().then((buffer: ArrayBuffer) => {
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${t("exportDistFilename")}${new Date().toISOString().slice(0,10)}.xlsx`; a.click();
      URL.revokeObjectURL(url);
    });
  };

  const handleSearchProducts = (query: string) => {
    setProductSearchQuery(query);
    if (query.trim().length === 0) {
      setProductSearchResults([]);
      return;
    }
    const q = query.toLowerCase();
    const results = externalProducts.filter(
      (p: { materialCode?: string; projectName?: string; specification?: string }) =>
        (p.materialCode || "").toLowerCase().includes(q) ||
        (p.projectName || "").toLowerCase().includes(q) ||
        (p.specification || "").toLowerCase().includes(q)
    ).slice(0, 10);
    setProductSearchResults(results);
  };

  const handleSelectProductForLabel = (product: { id: string; materialCode: string; projectName: string; specification?: string; unit: string }) => {
    setNewLabelForm(prev => ({
      ...prev,
      productCode: product.materialCode || "",
      productName: product.projectName || "",
      unit: product.unit || t("operatorUnit"),
    }));
    setProductSearchQuery("");
    setProductSearchResults([]);
  };

  const handleSaveNewLabel = () => {
    if (!newLabelForm.supplierId || !newLabelForm.productCode) {
      showMessage(t("msgPleaseFillSupplierCode"), "error");
      return;
    }
    const supplier = suppliers.find(s => s.id === newLabelForm.supplierId);
    const company = companies.length > 0 ? companies[0] : null;
    const labelId = `LBL${Date.now()}`;
    const newLabel: MaterialLabel = {
      id: labelId,
      labelCode: labelId,
      supplierId: newLabelForm.supplierId,
      supplierName: supplier?.name || "",
      companyName: company?.name || company?.customerName || "",
      productId: newLabelForm.productCode,
      productCode: newLabelForm.productCode,
      productName: newLabelForm.productName,
      purchaseOrder: newLabelForm.purchaseOrder,
      quantity: newLabelForm.quantity,
      unit: newLabelForm.unit,
      receiveDate: newLabelForm.receiveDate,
      createTime: new Date().toISOString().split("T")[0],
    };
    setMaterialLabels(prev => [...prev, newLabel]);
    setNewLabelModal(false);
    setNewLabelForm({ labelCode: "", supplierId: "", supplierName: "", productCode: "", productName: "", quantity: "1", unit: t("operatorUnit"), purchaseOrder: "", receiveDate: new Date().toISOString().split("T")[0], companyName: "" });
    showMessage(t("msgLabelsCreated"), "success");
  };

  // ========== 物料标签管理 ==========
  // 为单个送货单生成标签
  const handleGenerateLabelsForNote = (noteId: string) => {
    const note = deliveryNotes.find((n) => n.id === noteId);
    if (!note) {
      showMessage(t("msgDeliveryNotFound"), "error");
      return;
    }

    const newLabels: MaterialLabel[] = [];
    note.items.forEach((item) => {
      const supplier = suppliers.find((s) => s.id === note.supplierId);
      const customer = customers.find((c) => c.id === note.companyId);
      newLabels.push({
        id: generateId("LB"),
        labelCode: `LB${Date.now()}${Math.random().toString(36).substr(2, 4)}`,
        productId: item.productId,
        productCode: item.productCode,
        productName: item.productName,
        supplierId: note.supplierId,
        supplierName: supplier?.name || "",
        purchaseOrder: note.noteNumber,
        quantity: String(item.quantity),
        unit: item.unit || t("operatorUnit"),
        receiveDate: note.deliveryDate,
        companyName: customer?.customerName || note.companyName || "",
        createTime: formatDate(),
      });
    });

    if (newLabels.length === 0) {
      showMessage(t("msgNoProductsInNote"), "error");
      return;
    }

    setMaterialLabels((prev) => [...prev, ...newLabels]);
    showMessage(`${t("msgLabelsGenerated")}${note.noteNumber}${t("operatorSingle")}${newLabels.length}${t("operatorUnit")}`, "success");
    setActiveTab("label");
  };

  // 获取未生成标签的送货单
  const getDeliveryNotesWithoutLabels = () => {
    // 显示所有送货单，已生成全部标签的除外
    return deliveryNotes.filter((note) => {
      // 检查该送货单是否所有产品都已有标签
      const allItemsHaveLabels = note.items.every((item) => {
        return materialLabels.some(
          (label) => label.productId === item.productId && label.supplierId === note.supplierId && label.purchaseOrder === note.noteNumber
        );
      });
      return !allItemsHaveLabels && note.items.length > 0;
    });
  };

  const handleGenerateLabelsFromSelectedNote = (noteId: string) => {
    const note = deliveryNotes.find((n) => n.id === noteId);
    if (!note) return;

    const newLabels: MaterialLabel[] = [];
    note.items.forEach((item) => {
      // 检查该产品是否已经有标签（同一送货单+同一供应商+同一产品）
      const alreadyExists = materialLabels.some(
        (label) => label.productId === item.productId && label.supplierId === note.supplierId && label.purchaseOrder === note.noteNumber
      );
      if (alreadyExists) return;

      const supplier = suppliers.find((s) => s.id === note.supplierId);
      const customer = customers.find((c) => c.id === note.companyId);
      newLabels.push({
        id: generateId("LB"),
        labelCode: `LB${Date.now()}${Math.random().toString(36).substr(2, 4)}`,
        productId: item.productId,
        productCode: item.productCode,
        productName: item.productName,
        supplierId: note.supplierId,
        supplierName: supplier?.name || "",
        purchaseOrder: note.noteNumber,
        quantity: String(item.quantity),
        unit: item.unit || t("operatorUnit"),
        receiveDate: note.deliveryDate,
        companyName: customer?.customerName || note.companyName || "",
        createTime: formatDate(),
      });
    });

    if (newLabels.length === 0) {
      showMessage(t("msgAllLabelsGenerated"), "error");
      return;
    }

    setMaterialLabels((prev) => [...prev, ...newLabels]);
    showMessage(`${t("msgLabelsGenerated")}${newLabels.length}${t("operatorUnit")}`, "success");
    setActiveTab("label");
  };

  // 获取订单列表
  const fetchOrders = async () => {
    setOrderLoading(true);
    try {
      const res = await fetch("/api/orders");
      const json = await res.json();
      if (json.success && json.data) {
        setOrderList(json.data);
      }
    } catch (e) {
      console.error("获取订单列表失败:", e);
    } finally {
      setOrderLoading(false);
    }
  };

  // 从订单生成标签
  const handleGenerateLabelsFromOrder = (orderId: string) => {
    const order = orderList.find((o: any) => o.id === orderId);
    if (!order) return;

    const alreadyExists = materialLabels.some(
      (label) => label.purchaseOrder === order.orderNumber
    );
    if (alreadyExists) {
      showMessage(t("msgAllLabelsGenerated"), "error");
      return;
    }

    const newLabel: MaterialLabel = {
      id: generateId("LB"),
      labelCode: `LB${Date.now()}${Math.random().toString(36).substr(2, 4)}`,
      productId: order.materialCode || "",
      productCode: order.materialCode || "",
      productName: order.projectName || order.specification || "",
      supplierId: "",
      supplierName: "",
      purchaseOrder: order.orderNumber,
      quantity: String(order.quantity || "1"),
      unit: t("operatorUnit"),
      receiveDate: order.deliveryDate || order.orderDate || "",
      companyName: order.customerName || "",
      createTime: formatDate(),
    };

    setMaterialLabels((prev) => [...prev, newLabel]);
    showMessage(`${t("msgLabelsGenerated")}1${t("operatorUnit")}`, "success");
    setActiveTab("label");
  };

  // 为所有送货单生成标签
  const handleGenerateLabels = () => {
    if (deliveryNotes.length === 0) {
      showMessage(t("msgNoNotesForLabels"), "error");
      return;
    }

    const newLabels: MaterialLabel[] = [];
    deliveryNotes.forEach((note) => {
      const customer = customers.find((c) => c.id === note.companyId);
      note.items.forEach((item) => {
        const supplier = suppliers.find((s) => s.id === note.supplierId);
        newLabels.push({
          id: generateId("LB"),
          labelCode: `LB${Date.now()}${Math.random().toString(36).substr(2, 4)}`,
          productId: item.productId,
          productCode: item.productCode,
          productName: item.productName,
          supplierId: note.supplierId,
          supplierName: supplier?.name || "",
          purchaseOrder: note.noteNumber,
          quantity: String(item.quantity),
          unit: item.unit || t("operatorUnit"),
          receiveDate: note.deliveryDate,
          companyName: customer?.customerName || note.companyName || "",
          createTime: formatDate(),
        });
      });
    });

    setMaterialLabels((prev) => [...prev, ...newLabels]);
    showMessage(`${t("msgLabelsGenerated")}${newLabels.length}${t("operatorUnit")}`, "success");
  };

  // 基础资料保存函数
  const handleSaveBasic = (data: Record<string, string>) => {
    if (basicEditModal?.type === "supplier") {
      if (basicEditModal.item) {
        // 编辑t("tabSupplier")
        setSuppliers((prev) =>
          prev.map((s) => (s.id === basicEditModal.item!.id ? { ...s, ...data, updateTime: new Date().toISOString().slice(0, 10) } : s))
        );
        showMessage(t("msgSupplierUpdated"), "success");
      } else {
        const newSupplier: Supplier = {
          id: `sup_${Date.now()}`,
          ...data,
          createTime: new Date().toISOString().slice(0, 10),
        } as Supplier;
        setSuppliers((prev) => [...prev, newSupplier]);
        showMessage(t("msgSupplierAdded"), "success");
      }
    } else if (basicEditModal?.type === "company") {
      if (basicEditModal.item) {
        setCustomers((prev) =>
          prev.map((c) => (c.id === basicEditModal.item!.id ? { ...c, ...data, updateTime: new Date().toISOString().slice(0, 10) } : c))
        );
        updateCompanyLocalData((prev) => ({
          ...prev,
          [basicEditModal.item!.id]: {
            contact: data.contact ?? prev[basicEditModal.item!.id]?.contact ?? "",
            phone: data.phone ?? prev[basicEditModal.item!.id]?.phone ?? "",
            address: data.address ?? prev[basicEditModal.item!.id]?.address ?? "",
          }
        }));
        showMessage(t("msgCompanyUpdated"), "success");
      } else {
        const newCompany: Company = {
          id: `comp_${Date.now()}`,
          ...data,
          createTime: new Date().toISOString().slice(0, 10),
        } as Company;
        setCompanies((prev) => [...prev, newCompany]);
        setCustomers((prev) => [...prev, newCompany]);
        showMessage(t("msgCompanyAdded"), "success");
      }
    }
    setBasicEditModal(null);
  };

  // ========== 物料标签打印 (6个标签/A4) ==========
  const handlePrintLabels = (labelIds?: string[]) => {
    const idsToPrint = labelIds || Array.from(selectedLabels);
    const labelsToPrint = materialLabels.filter((l) => idsToPrint.includes(l.id));
    if (labelsToPrint.length === 0) {
      showMessage(t("msgPleaseSelectLabels"), "error");
      return;
    }

    // 分页: 每页6个标签 (2行x3列)
    const LABELS_PER_PAGE = 6;
    const pages: typeof labelsToPrint[] = [];
    for (let i = 0; i < labelsToPrint.length; i += LABELS_PER_PAGE) {
      pages.push(labelsToPrint.slice(i, i + LABELS_PER_PAGE));
    }

    const pagesHtml = pages
      .map((pageLabels) => {
        const labelsHtml = pageLabels
          .map(
            (label) => `
        <div class="label-card" style="border: 2px solid #333; break-inside: avoid; overflow: hidden;">
          <div class="label-company" style="background: #f0f0f0; border-bottom: 2px solid #333; padding: 4px 8px; text-align: center; font-weight: bold; font-size: 13px;">
            ${escapeHtml(label.companyName || t("labelDefaultCompany"))}
          </div>
          <div style="padding: 6px 8px;">
            <table style="width: 100%; border-collapse: collapse; font-size: 11px;">
              <tr><td style="padding: 2px 4px 2px 0; font-weight: bold; white-space: nowrap; width: 70px;">${t("labelSupplier")}：</td><td style="padding: 2px 0;">${escapeHtml(label.supplierName)}</td></tr>
              <tr><td style="padding: 2px 4px 2px 0; font-weight: bold; white-space: nowrap;">${t("labelPurchaseOrder")}：</td><td style="padding: 2px 0;">${escapeHtml(label.purchaseOrder || '-')}</td></tr>
              <tr><td style="padding: 2px 4px 2px 0; font-weight: bold; white-space: nowrap;">${t("labelProductCode")}：</td><td style="padding: 2px 0; font-family: monospace;">${escapeHtml(label.productCode)}</td></tr>
              <tr><td style="padding: 2px 4px 2px 0; font-weight: bold; white-space: nowrap;">${t("labelProductName")}：</td><td style="padding: 2px 0;">${escapeHtml(label.productName)}</td></tr>
              <tr><td style="padding: 2px 4px 2px 0; font-weight: bold; white-space: nowrap;">${t("labelQuantity")}：</td><td style="padding: 2px 0;">${escapeHtml(String(label.quantity || '-'))}${label.unit ? ' / ' + escapeHtml(label.unit) : ''}</td></tr>
              <tr><td style="padding: 2px 4px 2px 0; font-weight: bold; white-space: nowrap;">${t("labelReceiveDate")}：</td><td style="padding: 2px 0;">${escapeHtml(label.receiveDate || '-')}</td></tr>
            </table>
          </div>
          <div style="border-top: 1px solid #333; padding: 4px 8px; text-align: center;">
            <svg id="barcode-${label.productCode}"></svg>
            <div style="font-size: 10px; font-family: monospace; margin-top: 2px;">${escapeHtml(label.productCode)}</div>
          </div>
        </div>
      `
          )
          .join("");
        return `<div class="page" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 10px; page-break-inside: avoid;">${labelsHtml}</div>`;
      })
      .join("");

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${t("printTitleLabels")}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Microsoft YaHei', sans-serif; }
          .page { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10mm; padding: 10mm; page-break-inside: avoid; }
          .label-card { border: 2px solid #333; break-inside: avoid; overflow: hidden; }
          .label-company { background: #f0f0f0; border-bottom: 2px solid #333; padding: 4px 8px; text-align: center; font-weight: bold; font-size: 13px; }
          @media print {
            @page { size: A4 portrait; margin: 5mm; }
            body { padding: 0; }
            .page { page-break-inside: avoid; break-inside: avoid; }
            .label-card { page-break-inside: avoid; break-inside: avoid; }
          }
        </style>
        <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
      </head>
      <body>
        ${pagesHtml}
        <script>window.onload = function() {
          try {
            document.querySelectorAll('svg[id^="barcode-"]').forEach(function(svg) {
              var code = svg.id.replace('barcode-', '');
              if (code) JsBarcode(svg, code, { format: "CODE128", width: 1.2, height: 35, displayValue: false, margin: 2 });
            });
          } catch(e) {}
          window.print();
        }<\/script>
      </body>
      </html>
    `);
      printWindow.document.close();
    }
  };

  const handleDeleteLabel = (id: string) => {
    if (confirm(t("confirmDeleteLabel"))) {
      setMaterialLabels((prev) => prev.filter((l) => l.id !== id));
      showMessage(t("msgDeleted"), "success");
    }
  };

  const handleDeleteAllLabels = () => {
    if (confirm(t("confirmDeleteAllLabels"))) {
      setMaterialLabels([]);
      showMessage(t("msgDeleted"), "success");
    }
  };

  // ========== 送货单打印 ==========
  const handlePrintDeliveryNote = (note: DeliveryNote) => {
    const statusMap: Record<string, string> = {
      pending: t("statusLabelPending"),
      in_transit: t("statusLabelInTransit"),
      delivered: t("statusLabelDelivered"),
      completed: t("statusLabelCompleted"),
      cancelled: t("statusLabelCancelled"),
    };

    const itemsHtml = note.items
      .map(
        (item, idx) => `
      <tr>
        <td style="text-align: center;">${idx + 1}</td>
        <td style="font-family: monospace;">${escapeHtml(item.productCode)}</td>
        <td>${escapeHtml(item.productName)}</td>
        <td>${escapeHtml(item.specification || "")}</td>
        <td style="text-align: center;">${item.quantity}</td>
        <td style="text-align: center;">${item.unit || t("operatorUnit")}</td>
        <td>${escapeHtml(item.remarks || "")}</td>
      </tr>
    `
      )
      .join("");

    const supplier = suppliers.find((s) => s.id === note.supplierId);
    const supplierName = note.supplierName || supplier?.name || "";
    const supplierEnglishName = supplier?.englishName || "";
    const supplierLogo = supplier?.logo || "";
    const supplierInitial = supplierName ? supplierName.charAt(0) : "W";

    const company = companies.find((c) => c.id === note.companyId);
    const companyName = note.companyName || company?.name || company?.customerName || "";

    const logoHtml = supplierLogo
      ? `<img src="${supplierLogo}" style="width:50px;height:50px;object-fit:contain;border-radius:4px;" />`
      : `<div class="company-logo">${supplierInitial}</div>`;

    const printContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <title>${t("printTitleDeliveryNote")} - ${note.noteNumber}</title>
      <style>
        body { font-family: 'Microsoft YaHei', sans-serif; padding: 20px; max-width: 1100px; margin: 0 auto; }
        .delivery-note { border: 2px solid #333; padding: 20px; }
        .delivery-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #333; padding-bottom: 15px; margin-bottom: 10px; }
        .header-left { display: flex; align-items: center; gap: 10px; }
        .company-logo { width: 50px; height: 50px; background: linear-gradient(135deg, #1a3a5c, #2d5a8e); border-radius: 6px; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 14px; }
        .company-name { font-size: 18px; font-weight: bold; color: #1a3a5c; }
        .company-english { font-size: 12px; color: #666; margin-top: 2px; }
        .delivery-title { text-align: center; font-size: 24px; font-weight: bold; margin: 15px 0; letter-spacing: 10px; }
        .info-table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        .info-table td { border: 1px solid #333; padding: 8px; }
        .info-table td:first-child, .info-table td:nth-child(3) { background: #f5f5f5; width: 90px; font-weight: bold; }
        .detail-table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        .detail-table th, .detail-table td { border: 1px solid #333; padding: 8px; }
        .detail-table th { background: #f0f0f0; text-align: center; }
        .signature-area { display: flex; justify-content: space-between; margin-top: 40px; }
        .signature-box { text-align: center; width: 150px; }
        .signature-box .label { margin-bottom: 60px; }
        @media print {
          body { padding: 0; }
          @page { size: A4 portrait; margin: 1.5cm; }
          .delivery-note { page-break-after: avoid; }
        }
      </style>
      <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
    </head>
    <body>
      <div class="delivery-note">
        <div class="delivery-header">
          <div class="header-left">
            ${logoHtml}
            <div>
              <div class="company-name">${escapeHtml(supplierName)}</div>
              <div class="company-english">${escapeHtml(supplierEnglishName)}</div>
            </div>
          </div>
          <div>
            <svg id="barcode-note"></svg>
          </div>
        </div>
        
        <div class="delivery-title">${t("printDeliveryNoteTitle")}</div>

        <table class="info-table">
          <tr>
            <td>${t("printReceiverCompany")}</td>
            <td>${escapeHtml(companyName)}</td>
            <td>${t("printDeliveryAddress")}</td>
            <td>${escapeHtml(note.deliveryAddress || "-")}</td>
          </tr>
          <tr>
            <td>${t("printReceiver")}</td>
            <td>${escapeHtml(note.receiver || "-")}</td>
            <td>${t("printContactPhone")}</td>
            <td>${escapeHtml(note.contactPhone || "-")}</td>
          </tr>
          <tr>
            <td>${t("printDeliveryDate")}</td>
            <td>${escapeHtml(note.deliveryDate)}</td>
            <td>${t("printRemarks")}</td>
            <td></td>
          </tr>
        </table>

        <table class="detail-table">
          <thead>
            <tr>
              <th style="width: 50px;">${t("printSequence")}</th>
              <th>${t("printProductCode")}</th>
              <th>${t("printProductName")}</th>
              <th>${t("printSpecification")}</th>
              <th style="width: 60px;">${t("printQuantity")}</th>
              <th style="width: 50px;">${t("printUnit")}</th>
              <th>${t("printRemarks")}</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>

        <div style="margin-top: 20px;">
          <strong>${t("printRemarks")}:</strong> ${escapeHtml(note.remarks || "")}
        </div>

        <div class="signature-area">
          <div class="signature-box">
            <div class="label">${t("printSenderSignature")}:</div>
            <div style="border-top: 1px solid #333; padding-top: 5px;"></div>
          </div>
          <div class="signature-box">
            <div class="label">${t("printReceiverSignature")}:</div>
            <div style="border-top: 1px solid #333; padding-top: 5px;"></div>
          </div>
          <div class="signature-box">
            <div class="label">${t("printWarehouseSignature")}:</div>
            <div style="border-top: 1px solid #333; padding-top: 5px;"></div>
          </div>
        </div>
      </div>
      <script>window.onload = function() {
        try {
          JsBarcode("#barcode-note", "${note.noteNumber}", { format: "CODE128", width: 1.5, height: 50, displayValue: true, fontSize: 12, margin: 5 });
        } catch(e) {}
        window.print();
      }<\/script>
    </body>
    </html>
    `;

    const printWindow = window.open("", "_blank");
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
    }
  };

  // 筛选送货单
  const filteredDeliveryNotes = deliveryNotes.filter((note) => {
    const matchesSearch =
      deliveryFilter === "" ||
      note.noteNumber.toLowerCase().includes(deliveryFilter.toLowerCase()) ||
      suppliers.find((s) => s.id === note.supplierId)?.name.toLowerCase().includes(deliveryFilter.toLowerCase()) ||
      companies.find((c) => c.id === note.companyId)?.name.toLowerCase().includes(deliveryFilter.toLowerCase());
    
    const matchesStatus = deliveryStatusFilter === "all" || note.status === deliveryStatusFilter;

    // t("btnAdvancedSearch")
    const adv = deliveryAdvSearch;
    const advNoteNumber = adv.noteNumber === "" || note.noteNumber.toLowerCase().includes(adv.noteNumber.toLowerCase());
    const advSupplier = adv.supplierName === "" || (suppliers.find((s) => s.id === note.supplierId)?.name || "").toLowerCase().includes(adv.supplierName.toLowerCase()) || (note.supplierName || "").toLowerCase().includes(adv.supplierName.toLowerCase());
    const advCompany = adv.companyName === "" || (companies.find((c) => c.id === note.companyId)?.name || "").toLowerCase().includes(adv.companyName.toLowerCase()) || (note.companyName || "").toLowerCase().includes(adv.companyName.toLowerCase());
    const advDate = adv.deliveryDate === "" || note.deliveryDate === adv.deliveryDate;
    const advStatus = adv.status === "all" || note.status === adv.status;
    const matchesAdv = advNoteNumber && advSupplier && advCompany && advDate && advStatus;
    
    return matchesSearch && matchesStatus && matchesAdv;
  });

  // 导出送货单Excel
  const handleExportDeliveryNotes = async () => {
    try {
      const ExcelJS = (await import("exceljs")).default;
      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet(t("worksheetDeliveryNote"));
      worksheet.columns = [
        { header: t("deliveryNoteHeaderNumber"), key: "noteNumber", width: 18 },
        { header: t("deliveryNoteHeaderSupplier"), key: "supplierName", width: 16 },
        { header: t("deliveryNoteHeaderCompany"), key: "companyName", width: 16 },
        { header: t("deliveryNoteHeaderDate"), key: "deliveryDate", width: 12 },
        { header: t("deliveryNoteHeaderItems"), key: "itemCount", width: 10 },
        { header: t("deliveryNoteHeaderTotalQty"), key: "totalQty", width: 10 },
        { header: t("deliveryNoteHeaderStatus"), key: "status", width: 10 },
        { header: t("deliveryNoteHeaderCreated"), key: "createdAt", width: 18 },
      ];
      filteredDeliveryNotes.forEach(note => {
        worksheet.addRow({
          noteNumber: note.noteNumber,
          supplierName: note.supplierName || suppliers.find(s => s.id === note.supplierId)?.name || "-",
          companyName: note.companyName || companies.find(c => c.id === note.companyId)?.name || "-",
          deliveryDate: note.deliveryDate,
          itemCount: note.items.length,
          totalQty: note.items.reduce((sum, item) => sum + item.quantity, 0),
          status: getStatusLabel(note.status, t),
          createdAt: note.createTime ? new Date(note.createTime).toLocaleString() : note.deliveryDate,
        });
      });
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${t("exportDeliveryNoteFilename")}_${new Date().toISOString().slice(0, 10)}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showMessage(t("msgExportFailed") + ": " + (err instanceof Error ? err.message : String(err)), "error");
    }
  };

  // ========== 渲染 ==========
  return (
    <div className="min-h-screen bg-gray-100 p-4">
      {/* 头部统计 */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 text-white p-5 rounded-lg mb-4">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <h1 className="text-xl font-bold">{t("pageTitle")}</h1>
          <div className="flex gap-4 flex-wrap">
            <div className="bg-white/20 px-4 py-2 rounded-lg text-center">
              <div className="text-2xl font-bold">{suppliers.length}</div>
              <div className="text-sm">{t("statSuppliers")}</div>
            </div>
            <div className="bg-white/20 px-4 py-2 rounded-lg text-center">
              <div className="text-2xl font-bold">{companies.length}</div>
              <div className="text-sm">{t("statCompanies")}</div>
            </div>
            <div className="bg-white/20 px-4 py-2 rounded-lg text-center">
              <div className="text-2xl font-bold">{deliveryNotes.length}</div>
              <div className="text-sm">{t("statDeliveryNotes")}</div>
            </div>
            <div className="bg-white/20 px-4 py-2 rounded-lg text-center">
              <div className="text-2xl font-bold">{materialLabels.length}</div>
              <div className="text-sm">{t("statLabels")}</div>
            </div>
          </div>
        </div>
      </div>

      {/* 消息提示 */}
      {message && (
        <div
          className={`p-3 rounded-lg mb-4 ${
            message.type === "success"
              ? "bg-green-100 text-green-800"
              : "bg-red-100 text-red-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* 标签页 */}
      <div className="flex border-b-2 border-gray-200 mb-4">
        <button
          onClick={() => setActiveTab("dashboard")}
          className={`px-6 py-3 text-base font-medium rounded-t-lg transition-all ${
            activeTab === "dashboard"
              ? "bg-indigo-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t("tabDashboard")}
        </button>
        <button
          onClick={() => setActiveTab("delivery")}
          className={`px-6 py-3 text-base font-medium rounded-t-lg transition-all ${
            activeTab === "delivery"
              ? "bg-indigo-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t("tabDeliveryNotes")}
        </button>
        <button
          onClick={() => setActiveTab("shipment")}
          className={`px-6 py-3 text-base font-medium rounded-t-lg transition-all ${
            activeTab === "shipment"
              ? "bg-indigo-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t("tabShipments")}
        </button>
        <button
          onClick={() => setActiveTab("distribution")}
          className={`px-6 py-3 text-base font-medium rounded-t-lg transition-all ${
            activeTab === "distribution"
              ? "bg-indigo-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t("tabDistributions")}
        </button>
        <button
          onClick={() => setActiveTab("label")}
          className={`px-6 py-3 text-base font-medium rounded-t-lg transition-all ${
            activeTab === "label"
              ? "bg-indigo-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t("tabLabels")}
        </button>
        <button
          onClick={() => setActiveTab("basic")}
          className={`px-6 py-3 text-base font-medium rounded-t-lg transition-all ${
            activeTab === "basic"
              ? "bg-indigo-500 text-white"
              : "text-gray-600 hover:bg-gray-100"
          }`}
        >
          {t("tabBasicData")}
        </button>
      </div>

      {/* 加载测试数据按钮 */}
      {deliveryNotes.length === 0 && shipmentOrders.length === 0 && distributionOrders.length === 0 && materialLabels.length === 0 && (
        <div className="flex justify-end mb-2">
          <button
            onClick={async () => {
              try {
                const res = await fetch('/delivery-seed-data.json');
                if (res.ok) {
                  const seed = await res.json();
                  if (seed.deliveryNotes) localStorage.setItem(STORAGE_KEYS.deliveryNotes, JSON.stringify(seed.deliveryNotes));
                  if (seed.shipmentOrders) localStorage.setItem(STORAGE_KEYS.shipmentOrders, JSON.stringify(seed.shipmentOrders));
                  if (seed.distributionOrders) localStorage.setItem(STORAGE_KEYS.distributionOrders, JSON.stringify(seed.distributionOrders));
                  if (seed.materialLabels) localStorage.setItem(STORAGE_KEYS.materialLabels, JSON.stringify(seed.materialLabels));
                  window.location.reload();
                }
              } catch (e) {
                console.error(e);
              }
            }}
            className="px-4 py-2 bg-blue-500 text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
          >
            {t("loadingTestData")}
          </button>
        </div>
      )}

      {/* 内容区域 */}
      <div className="bg-white rounded-lg p-5 shadow-sm">
        {/* 送货看板 */}
        {activeTab === "dashboard" && <DeliveryDashboard deliveryNotes={deliveryNotes} materialLabels={materialLabels} suppliers={suppliers} companies={companies} shipments={shipmentOrders} distributions={distributionOrders} />}

        {/* 送货单 */}
        {activeTab === "delivery" && (
          <div>
            <div className="flex gap-4 mb-4 flex-wrap">
              <button
                onClick={handleAddDeliveryNote}
                className="bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition-colors"
              >
                + {t("msgAddDeliveryNote")}
              </button>
              <input
                type="text"
                placeholder={t("placeholderSearchDelivery")}
                value={deliveryFilter}
                onChange={(e) => setDeliveryFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2 flex-1 min-w-[200px]"
              />
              <select
                value={deliveryStatusFilter}
                onChange={(e) => setDeliveryStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-lg px-4 py-2"
              >
                <option value="all">{t("placeholderAllStatus")}</option>
                <option value="pending">{t("statusLabelPending")}</option>
                <option value="in_transit">{t("statusLabelInTransit")}</option>
                <option value="delivered">{t("statusLabelDelivered")}</option>
                <option value="completed">{t("statusLabelCompleted")}</option>
                <option value="cancelled">{t("statusLabelCancelled")}</option>
              </select>
              <button onClick={() => setShowDeliveryAdvSearch(!showDeliveryAdvSearch)} className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 text-sm flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                {t("btnAdvancedSearch")}
              </button>
              <button onClick={handleExportDeliveryNotes} className="px-3 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 text-sm flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                {t("btnExportExcel")}
              </button>
            </div>
            {showDeliveryAdvSearch && (
              <div className="border rounded-lg p-4 mb-4 bg-gray-50">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div><label className="block text-xs text-gray-500 mb-1">{t("deliveryAdvSearchNoteNumber")}</label><input value={deliveryAdvSearch.noteNumber} onChange={e => setDeliveryAdvSearch(prev => ({...prev, noteNumber: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("deliveryAdvSearchNoteNumber")} /></div>
                  <div><label className="block text-xs text-gray-500 mb-1">{t("deliveryAdvSearchSupplier")}</label><input value={deliveryAdvSearch.supplierName} onChange={e => setDeliveryAdvSearch(prev => ({...prev, supplierName: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("deliveryAdvSearchSupplierPlaceholder")} /></div>
                  <div><label className="block text-xs text-gray-500 mb-1">{t("deliveryAdvSearchCompany")}</label><input value={deliveryAdvSearch.companyName} onChange={e => setDeliveryAdvSearch(prev => ({...prev, companyName: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("deliveryAdvSearchCompanyPlaceholder")} /></div>
                  <div><label className="block text-xs text-gray-500 mb-1">{t("placeholderDeliveryDate")}</label><input type="date" value={deliveryAdvSearch.deliveryDate} onChange={e => setDeliveryAdvSearch(prev => ({...prev, deliveryDate: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" /></div>
                  <div><label className="block text-xs text-gray-500 mb-1">{t("status")}</label><select value={deliveryAdvSearch.status} onChange={e => setDeliveryAdvSearch(prev => ({...prev, status: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded"><option value="all">{t("placeholderAll")}</option><option value="pending">{t("statusLabelPending")}</option><option value="in_transit">{t("statusLabelInTransit")}</option><option value="delivered">{t("statusLabelDelivered")}</option><option value="completed">{t("statusLabelCompleted")}</option><option value="cancelled">{t("statusLabelCancelled")}</option></select></div>
                </div>
                <div className="flex justify-end gap-2 mt-3">
                  <button onClick={() => setDeliveryAdvSearch({ noteNumber: "", supplierName: "", companyName: "", deliveryDate: "", status: "all" })} className="px-3 py-1.5 text-sm border rounded hover:bg-gray-100">{t("btnReset")}</button>
                </div>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-3 py-2 text-center w-12">{t("labelHeaderSeq")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("shipmentHeaderDeliveryNumber")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("shipmentHeaderSupplier")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("shipmentHeaderCompany")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("deliveryDate")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">{t("printQuantity")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">{t("shipmentHeaderReceipt")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">{t("shipmentHeaderStatus")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-center">{t("shipmentHeaderActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDeliveryNotes.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                        {t("deliveryNoteNoData")}
                      </td>
                    </tr>
                  ) : (
                    filteredDeliveryNotes.slice((deliveryPage - 1) * deliveryPageSize, deliveryPage * deliveryPageSize).map((note, idx) => {
                      const supplier = suppliers.find((s) => s.id === note.supplierId);
                      const company = companies.find((c) => c.id === note.companyId);
                      const statusMap: Record<string, { label: string; color: string }> = {
                        pending: { label: t("statusLabelPending"), color: "bg-yellow-100 text-yellow-800" },
                        in_transit: { label: t("statusLabelInTransit"), color: "bg-blue-100 text-blue-800" },
                        delivered: { label: t("statusLabelDelivered"), color: "bg-purple-100 text-purple-800" },
                        completed: { label: t("statusLabelCompleted"), color: "bg-green-100 text-green-800" },
                        cancelled: { label: t("statusLabelCancelled"), color: "bg-gray-100 text-gray-800" },
                      };
                      const status = statusMap[note.status] || statusMap.pending!;
                      return (
                        <tr key={note.id} className="hover:bg-gray-50">
                          <td className="border border-gray-300 px-3 py-2 text-center text-xs text-gray-400">{idx + 1}</td>
                          <td className="border border-gray-300 px-4 py-2 font-mono text-sm">
                            {note.noteNumber}
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            {supplier?.name || "-"}
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            {company?.name || "-"}
                          </td>
                          <td className="border border-gray-300 px-4 py-2">
                            {note.deliveryDate}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            {note.items.reduce((sum, item) => sum + item.quantity, 0)}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            {(() => {
                              const ship = shipmentOrders.find(s => s.deliveryNoteId === note.id);
                              const receipt = ship?.receipt;
                              return (receipt && Array.isArray(receipt) && receipt.length > 0) ? (
                                <button onClick={() => setViewReceiptId(note.id)} className="text-xs px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100">{t("viewReceipt")} ({receipt.length})</button>
                              ) : (
                                <span className="text-xs text-gray-400">-</span>
                              );
                            })()}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            <span className={`px-2 py-1 rounded text-xs ${status.color}`}>
                              {status.label}
                            </span>
                            {(() => {
                              const ship = shipmentOrders.find(s => s.deliveryNoteId === note.id);
                              const dist = distributionOrders.find(d => d.deliveryNoteId === note.id);
                              let delays: string[] = [];
                              if (ship?.shipTime) {
                                const dl = new Date(note.deliveryDate + "T24:00:00");
                                const diff = (new Date(ship.shipTime).getTime() - dl.getTime()) / (1000*60*60);
                                if (diff > 12) delays.push(`${t("chartShipDelay")}${(diff - 12).toFixed(1)}h`);
                              }
                              if (dist?.distributeTime) {
                                const dl = new Date(note.deliveryDate + "T24:00:00");
                                const diff = (new Date(dist.distributeTime).getTime() - dl.getTime()) / (1000*60*60);
                                if (diff > 24) delays.push(`${t("chartDistDelay")}${(diff - 24).toFixed(1)}h`);
                              }
                              return delays.length > 0 ? (
                                <div className="text-red-600 text-xs mt-1">{delays.map((d, i) => <div key={i}>{d}</div>)}</div>
                              ) : null;
                            })()}
                          </td>
                          <td className="border border-gray-300 px-4 py-2 text-center">
                            <div className="flex gap-1 justify-center flex-wrap">
                              <button
                                onClick={() => setDeliveryPreview(note)}
                                className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                title={t("actionPreview")}
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handlePrintDeliveryNote(note)}
                                className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
                                title={t("actionPrint")}
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleEditDeliveryNote(note)}
                                className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                                title={t("actionEdit")}
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleGenerateLabelsForNote(note.id)}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded transition-colors"
                                title={t("actionGenerateLabels")}
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A2 2 0 013 12V7a4 4 0 014-4z" />
                                </svg>
                              </button>
                              <button
                                onClick={() => handleDeleteDeliveryNote(note.id)}
                                className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                                title={t("actionDelete")}
                              >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePerPage")}</span>
                  <select value={deliveryPageSize} onChange={(e) => { setDeliveryPageSize(parseInt(e.target.value)); setDeliveryPage(1); }} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <option value="10">{`10 ${t("paginationEntries")}`}</option><option value="20">{`20 ${t("paginationEntries")}`}</option><option value="50">{`50 ${t("paginationEntries")}`}</option><option value="100">{`100 ${t("paginationEntries")}`}</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePagination").replace("TOTAL_COUNT", String(filteredDeliveryNotes.length))}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setDeliveryPage(1)} disabled={deliveryPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteFirstPage")}</button>
                    <button onClick={() => setDeliveryPage(p => Math.max(1, p - 1))} disabled={deliveryPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNotePrevPage")}</button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{`${t("deliveryNotePage")} ${deliveryPage} / ${Math.ceil(filteredDeliveryNotes.length / deliveryPageSize) || 1}`}</span>
                    <button onClick={() => setDeliveryPage(p => Math.min(Math.ceil(filteredDeliveryNotes.length / deliveryPageSize) || 1, p + 1))} disabled={deliveryPage >= Math.ceil(filteredDeliveryNotes.length / deliveryPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteNextPage")}</button>
                    <button onClick={() => setDeliveryPage(Math.ceil(filteredDeliveryNotes.length / deliveryPageSize) || 1)} disabled={deliveryPage >= Math.ceil(filteredDeliveryNotes.length / deliveryPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteLastPage")}</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 发货模块 */}
        {activeTab === "shipment" && (
          <div>
            <div className="mb-4">
              <div className="flex items-center gap-4 mb-4 flex-wrap">
                <div className="relative flex-1 max-w-md">
                  <input
                    type="text"
                    placeholder={t("placeholderSearchShipment")}
                    value={shipmentSearch}
                    onChange={e => setShipmentSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
                <button onClick={() => setShowShipmentAdvSearch(!showShipmentAdvSearch)} className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                  {t("btnAdvancedSearch")}
                </button>
                <button onClick={handleExportShipments} className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  {t("btnExportExcel")}
                </button>
              </div>
              {/* 高级查询面板 */}
              {showShipmentAdvSearch && (
                <div className="bg-gray-50 rounded-lg p-4 mb-4 border">
                  <div className="grid grid-cols-3 gap-3">
                    <div><label className="block text-xs text-gray-500 mb-1">{t("shipmentAdvSearchShipmentNumber")}</label><input value={shipmentAdvSearch.shipmentNumber} onChange={e => setShipmentAdvSearch(prev => ({...prev, shipmentNumber: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("shipmentAdvSearchShipmentNumber")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("shipmentAdvSearchDeliveryNote")}</label><input value={shipmentAdvSearch.deliveryNoteNumber} onChange={e => setShipmentAdvSearch(prev => ({...prev, deliveryNoteNumber: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("shipmentAdvSearchDeliveryNote")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("shipmentAdvSearchSupplier")}</label><input value={shipmentAdvSearch.supplierName} onChange={e => setShipmentAdvSearch(prev => ({...prev, supplierName: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("shipmentAdvSearchSupplierPlaceholder")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("shipmentAdvSearchCompany")}</label><input value={shipmentAdvSearch.companyName} onChange={e => setShipmentAdvSearch(prev => ({...prev, companyName: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("shipmentAdvSearchCompanyPlaceholder")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("status")}</label><select value={shipmentAdvSearch.status} onChange={e => setShipmentAdvSearch(prev => ({...prev, status: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded"><option value="">{t("placeholderAll")}</option><option value="pending_ship">{t("statusLabelPending")}</option><option value="shipped">{t("statusLabelShipped")}</option><option value="in_distribution">{t("statusLabelInTransit")}</option><option value="delivered">{t("statusLabelDelivered")}</option><option value="completed">{t("statusLabelCompleted")}</option><option value="cancelled">{t("statusLabelCancelled")}</option></select></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("placeholderShipDate")}</label><input type="date" value={shipmentAdvSearch.shipDate} onChange={e => setShipmentAdvSearch(prev => ({...prev, shipDate: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" /></div>
                  </div>
                  <div className="flex justify-end gap-2 mt-3">
                    <button onClick={() => setShipmentAdvSearch({shipmentNumber: "", deliveryNoteNumber: "", supplierName: "", companyName: "", status: "", shipDate: ""})} className="px-3 py-1.5 text-sm border rounded hover:bg-white">{t("btnReset")}</button>
                  </div>
                </div>
              )}
            </div>

            {/* 发货统计卡片 */}
            <div className="grid grid-cols-5 gap-4 mb-6">
              {[
                { label: t("statusLabelPending"), count: shipmentOrders.filter(s => s.status === "pending_ship").length, color: "bg-amber-50 text-amber-700" },
                { label: t("statusLabelShipped"), count: shipmentOrders.filter(s => s.status === "shipped").length, color: "bg-blue-50 text-blue-700" },
                { label: t("statusLabelInTransit"), count: shipmentOrders.filter(s => s.status === "in_distribution").length, color: "bg-purple-50 text-purple-700" },
                { label: t("statusLabelDelivered"), count: shipmentOrders.filter(s => s.status === "delivered").length, color: "bg-green-50 text-green-700" },
                { label: t("statusLabelCompleted") + "/" + t("statusLabelCancelled"), count: shipmentOrders.filter(s => s.status === "completed" || s.status === "cancelled").length, color: "bg-gray-50 text-gray-700" },
              ].map((card, i) => (
                <div key={i} className={`rounded-lg p-4 ${card.color}`}>
                  <div className="text-2xl font-bold">{card.count}</div>
                  <div className="text-sm mt-1">{card.label}</div>
                </div>
              ))}
            </div>

            {/* 发货单列表 */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="py-3 px-3 text-center font-medium w-12">{t("labelHeaderSeq")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderShipmentNumber")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderDeliveryNumber")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderSupplier")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderCompany")}</th>
                    <th className="py-3 px-4 text-center font-medium">{t("shipmentHeaderReceipt")}</th>
                    <th className="py-3 px-4 text-center font-medium">{t("shipmentHeaderStatus")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderShipTime")}</th>
                    <th className="py-3 px-4 text-center font-medium">{t("shipmentHeaderActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShipments
                    .slice((shipmentPage - 1) * shipmentPageSize, shipmentPage * shipmentPageSize)
                    .map((s, idx) => {
                      const statusMap: Record<string, { label: string; color: string }> = {
                        pending_ship: { label: t("statusLabelPending"), color: "bg-amber-100 text-amber-700" },
                        shipped: { label: t("statusLabelShipped"), color: "bg-blue-100 text-blue-700" },
                        in_distribution: { label: t("statusLabelInTransit"), color: "bg-purple-100 text-purple-700" },
                        delivered: { label: t("statusLabelDelivered"), color: "bg-green-100 text-green-700" },
                        completed: { label: t("statusLabelCompleted"), color: "bg-emerald-100 text-emerald-700" },
                        cancelled: { label: t("statusLabelCancelled"), color: "bg-red-100 text-red-700" },
                      };
                      const st = statusMap[s.status] || { label: s.status, color: "bg-gray-100 text-gray-700" };
                      const isExpanded = expandedShipmentId === s.id;
                      return (
                        <React.Fragment key={s.id}>
                          <tr className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setExpandedShipmentId(isExpanded ? null : s.id)}>
                            <td className="py-3 px-3 text-center text-xs text-gray-400">{idx + 1}</td>
                            <td className="py-3 px-4 font-mono text-xs flex items-center gap-1">
                              <svg className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 20 20"><path d="M6 4l8 6-8 6V4z"/></svg>
                              {s.shipmentNumber}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs">{s.deliveryNoteNumber}</td>
                            <td className="py-3 px-4">{s.supplierName || "-"}</td>
                            <td className="py-3 px-4">{s.companyName || "-"}</td>
                            <td className="py-3 px-4 text-center">
                              {s.receipt && (Array.isArray(s.receipt) ? s.receipt.length > 0 : true) ? (
                                <span className="text-xs text-green-600 cursor-pointer" onClick={(e) => { e.stopPropagation(); setViewReceiptId(s.id); }}>{t("viewReceipt")}</span>
                              ) : (
                                <span className="text-xs text-gray-400">-</span>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${st.color}`}>{st.label}</span>
                            </td>
                            <td className="py-3 px-4 text-xs">{s.shipTime ? new Date(s.shipTime).toLocaleString("zh-CN") : "-"}</td>
                            <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1 flex-wrap">
                                {s.status === "pending_ship" && (
                                  <>
                                    {shipmentConfirmId === s.id ? (
                                      <div className="flex items-center gap-1">
                                        <span className="text-xs text-gray-500">{t("confirmShipmentQuestion")}</span>
                                        <button onClick={() => handleShippedAndCreateDistribution(s.id)} className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600">{t("operatorConfirm")}</button>
                                        <button onClick={() => setShipmentConfirmId(null)} className="px-2 py-1 text-xs bg-gray-300 text-gray-700 rounded hover:bg-gray-400">{t("btnCancel")}</button>
                                      </div>
                                    ) : (
                                      <button onClick={() => setShipmentConfirmId(s.id)} className="px-3 py-1.5 text-xs bg-indigo-500 text-white rounded hover:bg-indigo-600">{t("btnConfirmShipment")}</button>
                                    )}
                                  </>
                                )}
                                {s.status === "shipped" && (
                                  <button onClick={() => setCancelShipmentId(s.id)} className="px-2 py-1 text-xs bg-orange-500 text-white rounded hover:bg-orange-600">{t("btnCancelShipment")}</button>
                                )}
                                {s.status === "delivered" && (
                                  <button onClick={() => handleMarkCompletedWithReceipt(s.id)} className="px-3 py-1.5 text-xs bg-emerald-500 text-white rounded hover:bg-emerald-600">{t("btnDelivered")}</button>
                                )}
                                {s.status === "cancelled" && (
                                  <button onClick={() => handleRedistribute(s.id)} className="px-3 py-1.5 text-xs bg-orange-500 text-white rounded hover:bg-orange-600">{t("btnRedistribute")}</button>
                                )}
                              </div>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr><td colSpan={8} className="bg-gray-50 px-8 py-4 border-b">
                              <div className="grid grid-cols-3 gap-4 text-sm">
                                <div><span className="text-gray-500">{t("shipmentShipOperator")}</span> {s.shipOperator || "-"}</div>
                                <div><span className="text-gray-500">{t("shipmentCancelReason")}</span> {s.cancelReason || "-"}</div>
                                <div><span className="text-gray-500">{t("shipmentCreateTime")}</span> {s.createTime ? new Date(s.createTime).toLocaleString("zh-CN") : "-"}</div>
                              </div>
                              {/* 失败记录 */}
                              {s.failureHistory && s.failureHistory.length > 0 && (
                                <div className="mt-3 p-2 bg-red-50 border border-red-200 rounded">
                                  <div className="text-xs font-medium text-red-700 mb-1">{t("shipmentFailureRecords")}:</div>
                                  {s.failureHistory.map((f, i) => (
                                    <div key={i} className="text-xs text-red-600 flex items-center gap-2 mb-0.5">
                                      <span className="font-medium">[{f.type}]</span>
                                      <span>{new Date(f.time).toLocaleString("zh-CN")}</span>
                                      <span>- {f.reason}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                              {/* 送货单明细 */}
                              {(() => {
                                const note = deliveryNotes.find(n => n.id === s.deliveryNoteId);
                                if (!note) return null;
                                return (
                                  <div className="mt-3">
                                    <div className="text-xs font-medium text-gray-600 mb-1">{t("shipmentDeliveryDetail")}:</div>
                                    <table className="w-full text-xs border">
                                      <thead><tr className="bg-gray-100"><th className="border px-2 py-1">{t("labelHeaderMaterialCode")}</th><th className="border px-2 py-1">{t("labelHeaderMaterialName")}</th><th className="border px-2 py-1">{t("printSpecification")}</th><th className="border px-2 py-1">{t("printQuantity")}</th><th className="border px-2 py-1">{t("printUnit")}</th></tr></thead>
                                      <tbody>{note.items.map((item, i) => <tr key={i}><td className="border px-2 py-1">{item.productCode}</td><td className="border px-2 py-1">{item.productName}</td><td className="border px-2 py-1">{item.specification || "-"}</td><td className="border px-2 py-1 text-center">{item.quantity}</td><td className="border px-2 py-1 text-center">{item.unit || "-"}</td></tr>)}</tbody>
                                    </table>
                                  </div>
                                );
                              })()}
                            </td></tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  {filteredShipments.length === 0 && (
                    <tr><td colSpan={8} className="py-8 text-center text-gray-400">{t("shipmentNoData")}</td></tr>
                  )}
                </tbody>
              </table>
              <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePerPage")}</span>
                  <select value={shipmentPageSize} onChange={(e) => { setShipmentPageSize(parseInt(e.target.value)); setShipmentPage(1); }} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <option value="10">{`10 ${t("paginationEntries")}`}</option><option value="20">{`20 ${t("paginationEntries")}`}</option><option value="50">{`50 ${t("paginationEntries")}`}</option><option value="100">{`100 ${t("paginationEntries")}`}</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePagination").replace("TOTAL_COUNT", String(filteredShipments.length))}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setShipmentPage(1)} disabled={shipmentPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteFirstPage")}</button>
                    <button onClick={() => setShipmentPage(p => Math.max(1, p - 1))} disabled={shipmentPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNotePrevPage")}</button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{`${t("deliveryNotePage")} ${shipmentPage} / ${Math.ceil(filteredShipments.length / shipmentPageSize) || 1}`}</span>
                    <button onClick={() => setShipmentPage(p => Math.min(Math.ceil(filteredShipments.length / shipmentPageSize) || 1, p + 1))} disabled={shipmentPage >= Math.ceil(filteredShipments.length / shipmentPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteNextPage")}</button>
                    <button onClick={() => setShipmentPage(Math.ceil(filteredShipments.length / shipmentPageSize) || 1)} disabled={shipmentPage >= Math.ceil(filteredShipments.length / shipmentPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteLastPage")}</button>
                  </div>
                </div>
              </div>
            </div>

            {/* 取消发货模态框 */}
            {cancelShipmentId && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
                  <h3 className="text-lg font-semibold mb-4">{t("cancelTitle")}</h3>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">{t("cancelReason")} <span className="text-red-500">*</span></label><textarea value={cancelShipmentReason} onChange={e => setCancelShipmentReason(e.target.value)} className="w-full px-3 py-2 border rounded-lg" rows={3} placeholder={t("cancelShipmentPlaceholder")} /></div>
                  <div className="flex justify-end gap-3 mt-4">
                    <button onClick={() => { setCancelShipmentId(null); setCancelShipmentReason(""); }} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">{t("distributorReturn")}</button>
                    <button onClick={() => handleCancelShipment(cancelShipmentId)} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">{t("btnConfirm")}</button>
                  </div>
                </div>
              </div>
            )}

            {/* 上传回单模态框 */}
            {uploadReceiptShipmentId && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
                  <h3 className="text-lg font-semibold mb-4">{t("receiptConfirmTitle")}</h3>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">{t("receiptSelectFile")}</label><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={e => setReceiptFile(e.target.files?.[0] || null)} className="w-full px-3 py-2 border rounded-lg" /></div>
                  {receiptFile && <div className="mt-2 text-xs text-green-600">{t("receiptSelected")}:  {receiptFile.name}</div>}
                  <div className="flex justify-end gap-3 mt-4">
                    <button onClick={() => { setUploadReceiptShipmentId(null); setReceiptFile(null); }} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">{t("btnCancel")}</button>
                    <button onClick={() => handleMarkCompletedConfirm(uploadReceiptShipmentId)} className="px-4 py-2 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600">{t("btnConfirmComplete")}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 配送模块 */}
        {activeTab === "distribution" && (
          <div>
            <div className="mb-4">
              <div className="flex items-center gap-4 mb-4 flex-wrap">
                <div className="relative flex-1 max-w-md">
                  <input
                    type="text"
                    placeholder={t("placeholderSearchDistribution")}
                    value={distributionSearch}
                    onChange={e => setDistributionSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  />
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                </div>
                <button onClick={() => setShowDistAdvSearch(!showDistAdvSearch)} className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
                  {t("btnAdvancedSearch")}
                </button>
                <button onClick={handleExportDistributions} className="px-3 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  {t("btnExportExcel")}
                </button>
              </div>
              {/* 高级查询面板 */}
              {showDistAdvSearch && (
                <div className="bg-gray-50 rounded-lg p-4 mb-4 border">
                  <div className="grid grid-cols-3 gap-3">
                    <div><label className="block text-xs text-gray-500 mb-1">{t("distAdvSearchNumber")}</label><input value={distAdvSearch.distributionNumber} onChange={e => setDistAdvSearch(prev => ({...prev, distributionNumber: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("distAdvSearchNumber")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("distAdvSearchShipment")}</label><input value={distAdvSearch.shipmentNumber} onChange={e => setDistAdvSearch(prev => ({...prev, shipmentNumber: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("distAdvSearchShipmentPlaceholder")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("distAdvSearchCompany")}</label><input value={distAdvSearch.companyName} onChange={e => setDistAdvSearch(prev => ({...prev, companyName: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("distAdvSearchCompanyPlaceholder")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("distAdvSearchSupplier")}</label><input value={distAdvSearch.supplierName} onChange={e => setDistAdvSearch(prev => ({...prev, supplierName: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" placeholder={t("distAdvSearchSupplierPlaceholder")} /></div>
                    <div><label className="block text-xs text-gray-500 mb-1">{t("placeholderDistDate")}</label><input type="date" value={distAdvSearch.distributeDate} onChange={e => setDistAdvSearch(prev => ({...prev, distributeDate: e.target.value}))} className="w-full px-2 py-1.5 text-sm border rounded" /></div>
                  </div>
                  <div className="flex justify-end gap-2 mt-3">
                    <button onClick={() => setDistAdvSearch({distributionNumber: "", shipmentNumber: "", companyName: "", status: "", distributionType: "", supplierName: "", distributeDate: ""})} className="px-3 py-1.5 text-sm border rounded hover:bg-white">{t("btnReset")}</button>
                  </div>
                </div>
              )}
            </div>

            {/* 配送统计卡片 */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              {[
                { label: t("statusLabelPendingDistribute"), count: distributionOrders.filter(d => d.status === "pending_distribute").length, color: "bg-amber-50 text-amber-700" },
                { label: t("statusLabelInTransit"), count: distributionOrders.filter(d => d.status === "in_distribution").length, color: "bg-blue-50 text-blue-700" },
                { label: t("statusLabelDelivered"), count: distributionOrders.filter(d => d.status === "delivered").length, color: "bg-green-50 text-green-700" },
                { label: t("statusLabelFailed"), count: distributionOrders.filter(d => d.status === "failed").length, color: "bg-red-50 text-red-700" },
              ].map((card, i) => (
                <div key={i} className={`rounded-lg p-4 ${card.color}`}>
                  <div className="text-2xl font-bold">{card.count}</div>
                  <div className="text-sm mt-1">{card.label}</div>
                </div>
              ))}
            </div>

            {/* 配送单列表 */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b">
                    <th className="py-3 px-3 text-center font-medium w-12">{t("labelHeaderSeq")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("distributionHeaderDistNumber")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderShipmentNumber")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderSupplier")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("shipmentHeaderCompany")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("distributionHeaderMode")}</th>
                    <th className="py-3 px-4 text-center font-medium">{t("shipmentHeaderReceipt")}</th>
                    <th className="py-3 px-4 text-center font-medium">{t("shipmentHeaderStatus")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("distributionHeaderDistTime")}</th>
                    <th className="py-3 px-4 text-left font-medium">{t("distributionHeaderDistInfo")}</th>
                    <th className="py-3 px-4 text-center font-medium">{t("shipmentHeaderActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDistributions
                    .slice((distributionPage - 1) * distributionPageSize, distributionPage * distributionPageSize)
                    .map((d, idx) => {
                      const statusMap: Record<string, { label: string; color: string }> = {
                        pending_distribute: { label: t("statusLabelPendingDistribute"), color: "bg-amber-100 text-amber-700" },
                        in_distribution: { label: t("statusLabelInTransit"), color: "bg-blue-100 text-blue-700" },
                        delivered: { label: t("statusLabelDelivered"), color: "bg-green-100 text-green-700" },
                        failed: { label: t("statusLabelFailed"), color: "bg-red-100 text-red-700" },
                      };
                      const typeMap: Record<string, string> = { logistics: t("chartLogistics"), express: t("chartExpress"), company: t("chartCompany") };
                      let distInfo = "-";
                      if (d.distributionType === "logistics" && d.logisticsCompany) {
                        distInfo = `${d.logisticsCompany} / ${d.logisticsNumber || "-"} / ${d.logisticsDriverName || "-"}`;
                      } else if (d.distributionType === "express" && d.expressCompany) {
                        distInfo = `${d.expressCompany} / ${d.expressNumber || "-"}`;
                      } else if (d.distributionType === "company" && d.companyDriverName) {
                        distInfo = `${d.companyDriverName} / ${d.companyDriverPhone || "-"}`;
                      }
                       const isExpanded = expandedDistId === d.id;
                       const st = statusMap[d.status] || { label: d.status, color: "bg-gray-100 text-gray-700" };
                       return (
                        <React.Fragment key={d.id}>
                          <tr className="border-b hover:bg-gray-50 cursor-pointer" onClick={() => setExpandedDistId(isExpanded ? null : d.id)}>
                            <td className="py-3 px-3 text-center text-xs text-gray-400">{idx + 1}</td>
                            <td className="py-3 px-4 font-mono text-xs flex items-center gap-1">
                              <svg className={`w-3 h-3 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="currentColor" viewBox="0 0 20 20"><path d="M6 4l8 6-8 6V4z"/></svg>
                              {d.distributionNumber}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs">{d.shipmentNumber}</td>
                            <td className="py-3 px-4">{d.supplierName || "-"}</td>
                            <td className="py-3 px-4">{d.companyName || "-"}</td>
                            <td className="py-3 px-4"><span className="inline-block px-2 py-0.5 rounded text-xs bg-gray-100 text-gray-600">{typeMap[d.distributionType] || "-"}</span></td>
                            <td className="py-3 px-4 text-center">
                              {(() => {
                                const ship = shipmentOrders.find(s => s.id === d.shipmentId);
                                const receipt = ship?.receipt;
                                return (receipt && Array.isArray(receipt) && receipt.length > 0) ? (
                                  <span className="text-xs text-green-600 cursor-pointer" onClick={(e) => { e.stopPropagation(); setViewReceiptId(ship.id); }}>{t("viewReceipt")}</span>
                                ) : (
                                  <span className="text-xs text-gray-400">-</span>
                                );
                              })()}
                            </td>
                            <td className="py-3 px-4 text-center"><span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${st.color}`}>{st.label}</span></td>
                            <td className="py-3 px-4 text-xs">{d.distributeTime ? new Date(d.distributeTime).toLocaleString("zh-CN") : "-"}</td>
                            <td className="py-3 px-4 text-xs max-w-[200px] truncate" title={distInfo}>{distInfo}</td>
                            <td className="py-3 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-center gap-1 flex-wrap">
                                {d.status === "pending_distribute" && (
                                  <div className="flex items-center gap-1">
                                    {showDistModeForId === d.id ? (
                                      <>
                                        <button onClick={() => { setDistributeModal({ shipmentNumber: d.shipmentNumber, type: "logistics" }); setDistributeForm({ logisticsCompany: "", logisticsNumber: "", logisticsDriverName: "", logisticsDriverId: "", logisticsDriverPhone: "", expressCompany: "", expressNumber: "", companyDriverName: "", companyDriverId: "", companyDriverPhone: "" }); }} className="px-2 py-1 text-xs bg-blue-500 text-white rounded hover:bg-blue-600">{t("distributorLogistics")}</button>
                                        <button onClick={() => { setDistributeModal({ shipmentNumber: d.shipmentNumber, type: "express" }); setDistributeForm({ logisticsCompany: "", logisticsNumber: "", logisticsDriverName: "", logisticsDriverId: "", logisticsDriverPhone: "", expressCompany: "", expressNumber: "", companyDriverName: "", companyDriverId: "", companyDriverPhone: "" }); }} className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600">{t("distributorExpress")}</button>
                                        <button onClick={() => { setDistributeModal({ shipmentNumber: d.shipmentNumber, type: "company" }); setDistributeForm({ logisticsCompany: "", logisticsNumber: "", logisticsDriverName: "", logisticsDriverId: "", logisticsDriverPhone: "", expressCompany: "", expressNumber: "", companyDriverName: "", companyDriverId: "", companyDriverPhone: "" }); }} className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600">{t("distributorCompany")}</button>
                                        <button onClick={() => setShowDistModeForId(null)} className="px-2 py-1 text-xs bg-gray-300 text-gray-700 rounded hover:bg-gray-400">{t("distributorReturn")}</button>
                                      </>
                                    ) : (
                                      <>
                                        <button onClick={() => setShowDistModeForId(d.id)} className="px-2 py-1.5 text-xs bg-indigo-500 text-white rounded hover:bg-indigo-600">{t("btnDistribution")}</button>
                                        <button onClick={() => setCancelDistId(d.id)} className="px-2 py-1.5 text-xs bg-orange-500 text-white rounded hover:bg-orange-600">{t("btnCancelDistribution")}</button>
                                      </>
                                    )}
                                  </div>
                                )}
                                {d.status === "in_distribution" && (
                                  <>
                                    {completeConfirmId === d.id ? (
                                      <div className="flex items-center gap-1">
                                        <span className="text-xs text-gray-500">{t("confirmDistQuestion")}</span>
                                        <button onClick={() => handleDistributionComplete(d.id)} className="px-2 py-1 text-xs bg-green-500 text-white rounded hover:bg-green-600">{t("operatorConfirm")}</button>
                                        <button onClick={() => setCompleteConfirmId(null)} className="px-2 py-1 text-xs bg-gray-300 text-gray-700 rounded hover:bg-gray-400">{t("btnCancel")}</button>
                                      </div>
                                    ) : failConfirmId === d.id ? (
                                      <div className="flex items-center gap-1">
                                        <input value={failReason} onChange={e => setFailReason(e.target.value)} placeholder={t("failReasonPlaceholder")} className="px-2 py-1 text-xs border rounded w-24" />
                                        <button onClick={() => handleDistributionFailed(d.id)} className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600">{t("operatorConfirm")}</button>
                                        <button onClick={() => { setFailConfirmId(null); setFailReason(""); }} className="px-2 py-1 text-xs bg-gray-300 text-gray-700 rounded hover:bg-gray-400">{t("btnCancel")}</button>
                                      </div>
                                    ) : (
                                      <div className="flex items-center gap-1">
                                        <button onClick={() => setCompleteConfirmId(d.id)} className="px-2 py-1.5 text-xs bg-green-500 text-white rounded hover:bg-green-600">{t("btnDistributionComplete")}</button>
                                        <button onClick={() => setFailConfirmId(d.id)} className="px-2 py-1.5 text-xs bg-red-500 text-white rounded hover:bg-red-600">{t("btnDistributionFailed")}</button>
                                        <button onClick={() => setCancelDistId(d.id)} className="px-2 py-1.5 text-xs bg-orange-500 text-white rounded hover:bg-orange-600">{t("btnCancelDistribution")}</button>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>
                            </td>
                          </tr>
                          {isExpanded && (
                            <tr><td colSpan={10} className="bg-gray-50 px-8 py-4 border-b">
                              <div className="grid grid-cols-3 gap-4 text-sm">
                                <div><span className="text-gray-500">{t("distributionDistMode")}</span> {typeMap[d.distributionType] || "-"}</div>
                                <div><span className="text-gray-500">{t("shipmentCreateTime")}</span> {d.createTime ? new Date(d.createTime).toLocaleString("zh-CN") : "-"}</div>
                                <div><span className="text-gray-500">{t("shipmentCancelReason")}</span> {d.cancelReason || "-"}</div>
                              </div>
                              {d.distributionType === "logistics" && (
                                <div className="grid grid-cols-3 gap-4 text-sm mt-2">
                                  <div><span className="text-gray-500">{t("distributionLogisticsCompany")}</span> {d.logisticsCompany || "-"}</div>
                                  <div><span className="text-gray-500">{t("distributionLogisticsNumber")}</span> {d.logisticsNumber || "-"}</div>
                                  <div><span className="text-gray-500">{t("distributionDriver")}</span> {d.logisticsDriverName || "-"} {d.logisticsDriverPhone || "-"}</div>
                                </div>
                              )}
                              {d.distributionType === "express" && (
                                <div className="grid grid-cols-2 gap-4 text-sm mt-2">
                                  <div><span className="text-gray-500">{t("distributionExpressCompany")}</span> {d.expressCompany || "-"}</div>
                                  <div><span className="text-gray-500">{t("distributionExpressNumber")}</span> {d.expressNumber || "-"}</div>
                                </div>
                              )}
                              {d.distributionType === "company" && (
                                <div className="grid grid-cols-3 gap-4 text-sm mt-2">
                                  <div><span className="text-gray-500">{t("distributionDriver")}</span> {d.companyDriverName || "-"}</div>
                                  <div><span className="text-gray-500">{t("distributionIdCard")}</span> {d.companyDriverId || "-"}</div>
                                  <div><span className="text-gray-500">{t("distributionMobile")}</span> {d.companyDriverPhone || "-"}</div>
                                </div>
                              )}
                            </td></tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  {filteredDistributions.length === 0 && (
                    <tr><td colSpan={10} className="py-8 text-center text-gray-400">{t("distributionNoData")}</td></tr>
                  )}
                </tbody>
              </table>
              <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePerPage")}</span>
                  <select value={distributionPageSize} onChange={(e) => { setDistributionPageSize(parseInt(e.target.value)); setDistributionPage(1); }} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <option value="10">{`10 ${t("paginationEntries")}`}</option><option value="20">{`20 ${t("paginationEntries")}`}</option><option value="50">{`50 ${t("paginationEntries")}`}</option><option value="100">{`100 ${t("paginationEntries")}`}</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePagination").replace("TOTAL_COUNT", String(filteredDistributions.length))}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setDistributionPage(1)} disabled={distributionPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteFirstPage")}</button>
                    <button onClick={() => setDistributionPage(p => Math.max(1, p - 1))} disabled={distributionPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNotePrevPage")}</button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{`${t("deliveryNotePage")} ${distributionPage} / ${Math.ceil(filteredDistributions.length / distributionPageSize) || 1}`}</span>
                    <button onClick={() => setDistributionPage(p => Math.min(Math.ceil(filteredDistributions.length / distributionPageSize) || 1, p + 1))} disabled={distributionPage >= Math.ceil(filteredDistributions.length / distributionPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteNextPage")}</button>
                    <button onClick={() => setDistributionPage(Math.ceil(filteredDistributions.length / distributionPageSize) || 1)} disabled={distributionPage >= Math.ceil(filteredDistributions.length / distributionPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteLastPage")}</button>
                  </div>
                </div>
              </div>
            </div>

            {/* 取消配送模态框 */}
            {cancelDistId && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
                  <h3 className="text-lg font-semibold mb-4">{t("cancelDistTitle")}</h3>
                  <div><label className="block text-sm font-medium text-gray-700 mb-1">{t("cancelReason")} <span className="text-red-500">*</span></label><textarea value={cancelDistReason} onChange={e => setCancelDistReason(e.target.value)} className="w-full px-3 py-2 border rounded-lg" rows={3} placeholder={t("cancelDistPlaceholder")} /></div>
                  <div className="flex justify-end gap-3 mt-4">
                    <button onClick={() => { setCancelDistId(null); setCancelDistReason(""); }} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">{t("distributorReturn")}</button>
                    <button onClick={() => handleCancelDistribution(cancelDistId)} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600">{t("btnConfirm")}</button>
                  </div>
                </div>
              </div>
            )}

            {/* 配送确认模态框 */}
            {distributeModal && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">
                    {distributeModal.type === "logistics" ? t("chartLogistics") : distributeModal.type === "express" ? t("chartExpress") : t("chartCompany")} - {distributeModal.shipmentNumber}
                  </h3>

                  {distributeModal.type === "logistics" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributionLogisticsCompany")} <span className="text-red-500">*</span></label>
                        <input value={distributeForm.logisticsCompany} onChange={e => setDistributeForm(prev => ({ ...prev, logisticsCompany: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeLogisticsCompanyPlaceholder")} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributionLogisticsNumber")} <span className="text-red-500">*</span></label>
                        <input value={distributeForm.logisticsNumber} onChange={e => setDistributeForm(prev => ({ ...prev, logisticsNumber: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeLogisticsNumberPlaceholder")} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributeLogisticsDriverNamePlaceholder")}</label>
                        <input value={distributeForm.logisticsDriverName} onChange={e => setDistributeForm(prev => ({ ...prev, logisticsDriverName: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeLogisticsDriverNamePlaceholder")} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributeDriverIdPlaceholder")}</label>
                          <input value={distributeForm.logisticsDriverId} onChange={e => setDistributeForm(prev => ({ ...prev, logisticsDriverId: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeDriverIdPlaceholder")} />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributeDriverPhonePlaceholder")}</label>
                          <input value={distributeForm.logisticsDriverPhone} onChange={e => setDistributeForm(prev => ({ ...prev, logisticsDriverPhone: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeDriverPhonePlaceholder")} />
                        </div>
                      </div>
                    </div>
                  )}

                  {distributeModal.type === "express" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributionExpressCompany")} <span className="text-red-500">*</span></label>
                        <input value={distributeForm.expressCompany} onChange={e => setDistributeForm(prev => ({ ...prev, expressCompany: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeExpressCompanyPlaceholder")} />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributionExpressNumber")} <span className="text-red-500">*</span></label>
                        <input value={distributeForm.expressNumber} onChange={e => setDistributeForm(prev => ({ ...prev, expressNumber: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeExpressNumberPlaceholder")} />
                      </div>
                    </div>
                  )}

                  {distributeModal.type === "company" && (
                    <div className="space-y-3">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributeLogisticsDriverNamePlaceholder")} <span className="text-red-500">*</span></label>
                        <input value={distributeForm.companyDriverName} onChange={e => setDistributeForm(prev => ({ ...prev, companyDriverName: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeCompanyDriverNamePlaceholder")} />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributeDriverIdPlaceholder")}</label>
                          <input value={distributeForm.companyDriverId} onChange={e => setDistributeForm(prev => ({ ...prev, companyDriverId: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeDriverIdPlaceholder")} />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-1">{t("distributeDriverPhonePlaceholder")}</label>
                          <input value={distributeForm.companyDriverPhone} onChange={e => setDistributeForm(prev => ({ ...prev, companyDriverPhone: e.target.value }))} className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500" placeholder={t("distributeDriverPhonePlaceholder")} />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end gap-3 mt-6">
                    <button onClick={() => setDistributeModal(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">{t("btnCancel")}</button>
                    <button onClick={handleConfirmDistribution} className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600">{t("btnConfirmDistribution")}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

            {/* 删除警告弹窗 */}
            {deleteWarning && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-md p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-xl">!</div>
                    <h3 className="text-lg font-semibold text-amber-700">{t("deleteWarningTitle")}</h3>
                  </div>
                  <p className="text-sm text-gray-700 mb-1">{deleteWarning.title}</p>
                  <p className="text-sm text-amber-600 font-medium">{deleteWarning.reason}</p>
                  <div className="flex justify-end mt-4">
                    <button onClick={() => setDeleteWarning(null)} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200">{t("deleteWarningISee")}</button>
                  </div>
                </div>
              </div>
            )}

            {/* 回单查看弹窗 */}
            {viewReceiptId && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
                  <h3 className="text-lg font-semibold mb-4">{t("receiptTitle")}</h3>
                  {(() => {
                    const shipment = shipmentOrders.find(s => s.id === viewReceiptId || s.deliveryNoteId === viewReceiptId);
                    const note = deliveryNotes.find(n => n.id === viewReceiptId);
                    const rawReceipt = shipment?.receipt || note?.receipt;
                    const receiptData = Array.isArray(rawReceipt) ? rawReceipt : (rawReceipt ? [{ name: t("receiptFileName"), url: String(rawReceipt), type: "image/png", uploadedAt: new Date().toISOString() }] : []);
                    if (receiptData.length === 0) {
                      return <p className="text-sm text-gray-500 text-center py-8">{t("receiptEmpty")}</p>;
                    }
                    return (
                      <div className="space-y-3 max-h-96 overflow-y-auto">
                        {receiptData.map((r: { name: string; url: string; type: string; uploadedAt: string }, idx: number) => {
                          const isImage = r.type && r.type.startsWith("image/");
                          const isPdf = r.type === "application/pdf";
                          return (
                            <div key={idx} className="flex items-center gap-3 p-3 border rounded-lg">
                              <div className="w-8 h-8 rounded bg-blue-100 flex items-center justify-center text-blue-600 text-xs font-bold">
                                {isPdf ? "PDF" : "IMG"}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{r.name}</p>
                                <p className="text-xs text-gray-400">{new Date(r.uploadedAt).toLocaleString()}</p>
                              </div>
                              <div className="flex gap-2">
                                {isImage ? (
                                  <button onClick={() => {
                                    const w = window.open("", "_blank");
                                    if (w) {
                                      w.document.write(`<html><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f0f0f0"><img src="${r.url}" style="max-width:100%;max-height:100vh;object-fit:contain" alt="receipt"/></body></html>`);
                                    }
                                  }} className="text-xs px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600">{t("receiptOpen")}</button>
                                ) : (
                                  <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-xs px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600">{t("receiptOpen")}</a>
                                )}
                                {isImage ? (
                                  <button onClick={() => {
                                    const link = document.createElement("a");
                                    link.href = r.url;
                                    link.download = r.name;
                                    link.click();
                                  }} className="text-xs px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600">{t("receiptDownload")}</button>
                                ) : (
                                  <a href={r.url} download={r.name} className="text-xs px-3 py-1 bg-green-500 text-white rounded hover:bg-green-600">{t("receiptDownload")}</a>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                  <div className="flex justify-end mt-4">
                    <button onClick={() => setViewReceiptId(null)} className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">{t("btnClose")}</button>
                  </div>
                </div>
              </div>
            )}

                {/* 物料标签 */}
        {activeTab === "label" && (
          <div>
            <div className="flex gap-3 mb-4 flex-wrap items-center">
              <div className="relative inline-block">
                <button
                  onClick={() => setShowLabelDropdown(!showLabelDropdown)}
                  className="bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  {t("btnFromDeliveryNote")}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showLabelDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowLabelDropdown(false)} />
                    <div className="absolute left-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-80 overflow-y-auto">
                      {getDeliveryNotesWithoutLabels().length === 0 ? (
                        <div className="px-4 py-3 text-sm text-gray-500 text-center">
                          {t("labelAllGenerated")}
                        </div>
                      ) : (
                        getDeliveryNotesWithoutLabels().map((note) => {
                          const supplier = suppliers.find((s) => s.id === note.supplierId);
                          return (
                            <button
                              key={note.id}
                              onClick={() => {
                                handleGenerateLabelsFromSelectedNote(note.id);
                                setShowLabelDropdown(false);
                              }}
                              className="w-full text-left px-4 py-3 hover:bg-indigo-50 border-b border-gray-100 last:border-b-0 transition-colors"
                            >
                              <div className="font-medium text-gray-800 text-sm">{note.noteNumber}</div>
                              <div className="text-xs text-gray-500 mt-1">
                                {supplier?.name || "-"} | {note.items.length}{t("operatorSingle")}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </>
                )}
              </div>
              <div className="relative inline-block">
                <button
                  onClick={() => {
                    if (!showOrderDropdown) {
                      fetchOrders();
                    }
                    setShowOrderDropdown(!showOrderDropdown);
                  }}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                  {t("btnFromOrder")}
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {showOrderDropdown && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setShowOrderDropdown(false)} />
                    <div className="absolute left-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50 max-h-96 overflow-y-auto">
                      <div className="sticky top-0 bg-white p-2 border-b border-gray-100">
                        <input
                          type="text"
                          placeholder={t("common.search")}
                          value={orderSearch}
                          onChange={(e) => setOrderSearch(e.target.value)}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                        />
                      </div>
                      {orderLoading ? (
                        <div className="px-4 py-3 text-sm text-gray-500 text-center">{t("common.loading")}</div>
                      ) : orderList.length === 0 ? (
                        <div className="px-4 py-3 text-sm text-gray-500 text-center">{t("labelAllGenerated")}</div>
                      ) : (
                        orderList
                          .filter((o) => {
                            if (!orderSearch) return true;
                            const s = orderSearch.toLowerCase();
                            return (o.orderNumber || "").toLowerCase().includes(s) || (o.customerName || "").toLowerCase().includes(s) || (o.projectName || "").toLowerCase().includes(s);
                          })
                          .map((order) => (
                            <button
                              key={order.id}
                              onClick={() => {
                                handleGenerateLabelsFromOrder(order.id);
                                setShowOrderDropdown(false);
                                setOrderSearch("");
                              }}
                              className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-b-0 transition-colors"
                            >
                              <div className="font-medium text-gray-800 text-sm">{order.orderNumber}</div>
                              <div className="text-xs text-gray-500 mt-1">
                                {order.customerName || "-"} | {order.projectName || "-"}
                              </div>
                            </button>
                          ))
                      )}
                    </div>
                  </>
                )}
              </div>
              <button
                onClick={() => setNewLabelModal(true)}
                className="bg-cyan-500 text-white px-4 py-2 rounded-lg hover:bg-cyan-600 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                {t("btnNewLabel")}
              </button>
              <button
                onClick={() => {
                  if (selectedLabels.size === 0) {
                    alert(t("alertSelectLabels"));
                    return;
                  }
                  handlePrintLabels();
                }}
                className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                </svg>
                {t("btnPrintSelected")} ({selectedLabels.size})
              </button>
              <button
                onClick={handleDeleteAllLabels}
                className="bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition-colors flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                {t("btnClearAll")}
              </button>
              {selectedLabels.size > 0 && (
                <span className="text-gray-600 text-sm ml-2">
                  {t("labelSelected")} {selectedLabels.size}
                </span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="border border-gray-300 px-3 py-2 text-center w-10">{t("labelHeaderSeq")}</th>
                    <th className="border border-gray-300 px-3 py-2 text-center w-10">
                      <input
                        type="checkbox"
                        checked={selectedLabels.size === materialLabels.length && materialLabels.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedLabels(new Set(materialLabels.map((l) => l.id)));
                          } else {
                            setSelectedLabels(new Set());
                          }
                        }}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("labelHeaderLabelCode")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("shipmentHeaderSupplier")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("labelHeaderMaterialCode")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("labelHeaderMaterialName")}</th>
                    <th className="border border-gray-300 px-4 py-2 text-left">{t("labelHeaderCreateTime")}</th>
                    <th className="border border-gray-300 px-3 py-2 text-center w-28">{t("shipmentHeaderActions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {materialLabels.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="border border-gray-300 px-4 py-8 text-center text-gray-500">
                        {t("labelNoData")}
                      </td>
                    </tr>
                  ) : (
                    materialLabels.slice((labelPage - 1) * labelPageSize, labelPage * labelPageSize).map((label, idx) => (
                      <tr key={label.id} className={`hover:bg-gray-50 ${selectedLabels.has(label.id) ? "bg-indigo-50" : ""}`}>
                        <td className="border border-gray-300 px-3 py-2 text-center text-xs text-gray-400">{idx + 1}</td>
                        <td className="border border-gray-300 px-3 py-2 text-center">
                          <input
                            type="checkbox"
                            checked={selectedLabels.has(label.id)}
                            onChange={(e) => {
                              const newSet = new Set(selectedLabels);
                              if (e.target.checked) {
                                newSet.add(label.id);
                              } else {
                                newSet.delete(label.id);
                              }
                              setSelectedLabels(newSet);
                            }}
                            className="w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="border border-gray-300 px-4 py-2 font-mono text-sm">
                          {label.labelCode}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          {label.supplierName}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          {label.productCode}
                        </td>
                        <td className="border border-gray-300 px-4 py-2">
                          {label.productName}
                        </td>
                        <td className="border border-gray-300 px-4 py-2 text-sm text-gray-600">
                          {label.createTime}
                        </td>
                        <td className="border border-gray-300 px-3 py-2 text-center">
                          <div className="flex gap-1 justify-center">
                            <button
                              onClick={() => setLabelEditModal(label)}
                              className="p-1.5 text-indigo-600 hover:bg-indigo-100 rounded transition-colors"
                              title={t("actionEdit")}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => setLabelPreview(label)}
                              className="p-1.5 text-blue-600 hover:bg-blue-100 rounded transition-colors"
                              title={t("actionPreview")}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => handlePrintLabels([label.id])}
                              className="p-1.5 text-green-600 hover:bg-green-100 rounded transition-colors"
                              title={t("actionPrint")}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                              </svg>
                            </button>
                            <button
                              onClick={() => {
                                if (confirm(`${t("confirmDeleteLabel")} ${label.labelCode}?`)) {
                                  setMaterialLabels((prev) => prev.filter((l) => l.id !== label.id));
                                  setSelectedLabels((prev) => {
                                    const newSet = new Set(prev);
                                    newSet.delete(label.id);
                                    return newSet;
                                  });
                                }
                              }}
                              className="p-1.5 text-red-600 hover:bg-red-100 rounded transition-colors"
                              title={t("actionDelete")}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
              <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePerPage")}</span>
                  <select value={labelPageSize} onChange={(e) => { setLabelPageSize(parseInt(e.target.value)); setLabelPage(1); }} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                    <option value="10">{`10 ${t("paginationEntries")}`}</option><option value="20">{`20 ${t("paginationEntries")}`}</option><option value="50">{`50 ${t("paginationEntries")}`}</option><option value="100">{`100 ${t("paginationEntries")}`}</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePagination").replace("TOTAL_COUNT", String(materialLabels.length))}</span>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setLabelPage(1)} disabled={labelPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteFirstPage")}</button>
                    <button onClick={() => setLabelPage(p => Math.max(1, p - 1))} disabled={labelPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNotePrevPage")}</button>
                    <span className="text-sm text-gray-600 dark:text-gray-400">{`${t("deliveryNotePage")} ${labelPage} / ${Math.ceil(materialLabels.length / labelPageSize) || 1}`}</span>
                    <button onClick={() => setLabelPage(p => Math.min(Math.ceil(materialLabels.length / labelPageSize) || 1, p + 1))} disabled={labelPage >= Math.ceil(materialLabels.length / labelPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteNextPage")}</button>
                    <button onClick={() => setLabelPage(Math.ceil(materialLabels.length / labelPageSize) || 1)} disabled={labelPage >= Math.ceil(materialLabels.length / labelPageSize)} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteLastPage")}</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "basic" && (
          <div>
            {/* 子标签页 */}
            <div className="flex gap-2 mb-4 border-b pb-2">
              <button
                onClick={() => setBasicSubTab("supplier")}
                className={`px-4 py-2 rounded-t-lg transition-all ${
                  basicSubTab === "supplier"
                    ? "bg-indigo-100 text-indigo-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {t("tabSupplier")}
              </button>
              <button
                onClick={() => setBasicSubTab("company")}
                className={`px-4 py-2 rounded-t-lg transition-all ${
                  basicSubTab === "company"
                    ? "bg-indigo-100 text-indigo-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                {t("tabCompany")}
              </button>
            </div>

            {/* 供应商 */}
            {basicSubTab === "supplier" && (
              <div>
                <div className="flex gap-4 mb-4">
                  <button
                    onClick={() => setBasicEditModal({ type: "supplier" })}
                    className="bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition-colors"
                  >
                    {t("btnAddSupplier")}
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="border px-4 py-2 text-left">{t("labelHeaderSeq")}</th>
                        <th className="border px-4 py-2 text-left">Logo</th>
                        <th className="border px-4 py-2 text-left">{t("basicName")}</th>
                        <th className="border px-4 py-2 text-left">{t("basicEnglishName")}</th>
                        <th className="border px-4 py-2 text-left">{t("basicShortName")}</th>
                        <th className="border px-4 py-2 text-left">{t("basicContact")}</th>
                        <th className="border px-4 py-2 text-left">{t("basicPhone")}</th>
                        <th className="border px-4 py-2 text-center">{t("shipmentHeaderActions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {suppliers.length === 0 ? (
                        <tr>
                          <td colSpan={9} className="border px-4 py-8 text-center text-gray-500">
                            {t("basicNoSuppliers")}
                          </td>
                        </tr>
                      ) : (
                        paginatedSuppliers.items.map((s, i) => (
                          <tr key={s.id} className="hover:bg-gray-50">
                            <td className="border px-4 py-2">{i + 1}</td>
                            <td className="border px-4 py-2">
                              {s.logo ? (
                                <img src={s.logo} alt={s.name} className="w-10 h-10 object-contain rounded" />
                              ) : (
                                <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-gray-500 text-xs font-bold">
                                  {s.name?.charAt(0) || "?"}
                                </div>
                              )}
                            </td>
                            <td className="border px-4 py-2">{s.name}</td>
                            <td className="border px-4 py-2">{s.englishName || "-"}</td>
                            <td className="border px-4 py-2">{s.shortName || "-"}</td>
                            <td className="border px-4 py-2">{s.contact || "-"}</td>
                            <td className="border px-4 py-2">{s.phone || "-"}</td>
                            <td className="border px-4 py-2 text-center">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => setBasicEditModal({ type: "supplier", item: s })}
                                  className="text-indigo-600 hover:text-indigo-800 text-sm"
                                >
                                  {t("actionEdit")}
                                </button>
                                <button
                                  onClick={() => handleDeleteSupplier(s.id)}
                                  className="text-red-600 hover:text-red-800 text-sm"
                                >
                                  {t("actionDelete")}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePerPage")}</span>
                      <select value={basicPageSize} onChange={(e) => { setBasicPageSize(parseInt(e.target.value)); setBasicPage(1); }} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                        <option value="10">{`10 ${t("paginationEntries")}`}</option><option value="20">{`20 ${t("paginationEntries")}`}</option><option value="50">{`50 ${t("paginationEntries")}`}</option><option value="100">{`100 ${t("paginationEntries")}`}</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePagination").replace("TOTAL_COUNT", String(suppliers.length))}</span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => setBasicPage(1)} disabled={basicPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteFirstPage")}</button>
                        <button onClick={() => setBasicPage(p => Math.max(1, p - 1))} disabled={basicPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNotePrevPage")}</button>
                        <span className="text-sm text-gray-600 dark:text-gray-400">{`${t("deliveryNotePage")} ${basicPage} / ${paginatedSuppliers.totalPages}`}</span>
                        <button onClick={() => setBasicPage(p => Math.min(paginatedSuppliers.totalPages, p + 1))} disabled={basicPage >= paginatedSuppliers.totalPages} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteNextPage")}</button>
                        <button onClick={() => setBasicPage(paginatedSuppliers.totalPages)} disabled={basicPage >= paginatedSuppliers.totalPages} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteLastPage")}</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 收货公司 - 来自客户管理 */}
            {basicSubTab === "company" && (
              <div>
                <p className="text-sm text-gray-600 mb-4">
                  {t("placeholderMatchCustomer")}
                </p>
                <div className="flex gap-4 mb-4">
                  <button
                    onClick={() => setBasicEditModal({ type: "company" })}
                    className="bg-indigo-500 text-white px-4 py-2 rounded-lg hover:bg-indigo-600 transition-colors"
                  >
                    {t("btnAddCompany")}
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-gray-50">
                        <th className="border px-4 py-2 text-left">{t("labelHeaderSeq")}</th>
                        <th className="border px-4 py-2 text-left">{t("basicCustomerCode")}</th>
                        <th className="border px-4 py-2 text-left">{t("basicCustomerName")}</th>
                        <th className="border px-4 py-2 text-left">{t("formReceiver")}</th>
                        <th className="border px-4 py-2 text-left">{t("formContactPhone")}</th>
                        <th className="border px-4 py-2 text-left">{t("placeholderAddress")}</th>
                        <th className="border px-4 py-2 text-center">{t("shipmentHeaderActions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {customers.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="border px-4 py-8 text-center text-gray-500">
                            {t("basicNoCompanies")}
                          </td>
                        </tr>
                      ) : (
                        paginatedCompanies.items.map((c: Company, i: number) => (
                          <tr key={c.id} className="hover:bg-gray-50">
                            <td className="border px-4 py-2">{i + 1}</td>
                            <td className="border px-4 py-2">{c.customerCode || "-"}</td>
                            <td className="border px-4 py-2">{c.customerName || c.name}</td>
                            <td className="border px-4 py-2">
                              <input
                                type="text"
                                value={companyLocalData[c.id]?.contact || c.contact || ""}
                                onChange={(e) => updateCompanyLocalData((prev) => ({
                                  ...prev,
                                  [c.id]: { ...prev[c.id], contact: e.target.value }
                                }))}
                                placeholder={t("formReceiver")}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              />
                            </td>
                            <td className="border px-4 py-2">
                              <input
                                type="text"
                                value={companyLocalData[c.id]?.phone || c.phone || ""}
                                onChange={(e) => updateCompanyLocalData((prev) => ({
                                  ...prev,
                                  [c.id]: { ...prev[c.id], phone: e.target.value }
                                }))}
                                placeholder={t("formContactPhone")}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              />
                            </td>
                            <td className="border px-4 py-2">
                              <input
                                type="text"
                                value={companyLocalData[c.id]?.address || c.address || ""}
                                onChange={(e) => updateCompanyLocalData((prev) => ({
                                  ...prev,
                                  [c.id]: { ...prev[c.id], address: e.target.value }
                                }))}
                                placeholder={t("placeholderAddress")}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                              />
                            </td>
                            <td className="border px-4 py-2 text-center">
                              <div className="flex gap-2 justify-center">
                                <button
                                  onClick={() => setBasicEditModal({ type: "company", item: c })}
                                  className="text-indigo-600 hover:text-indigo-800 text-sm"
                                >
                                  {t("actionEdit")}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                  <div className="mt-3 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePerPage")}</span>
                      <select value={basicPageSize} onChange={(e) => { setBasicPageSize(parseInt(e.target.value)); setBasicPage(1); }} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                        <option value="10">{`10 ${t("paginationEntries")}`}</option><option value="20">{`20 ${t("paginationEntries")}`}</option><option value="50">{`50 ${t("paginationEntries")}`}</option><option value="100">{`100 ${t("paginationEntries")}`}</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{t("deliveryNotePagination").replace("TOTAL_COUNT", String(customers.length))}</span>
                      <div className="flex items-center gap-1">
                        <button onClick={() => setBasicPage(1)} disabled={basicPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteFirstPage")}</button>
                        <button onClick={() => setBasicPage(p => Math.max(1, p - 1))} disabled={basicPage === 1} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNotePrevPage")}</button>
                        <span className="text-sm text-gray-600 dark:text-gray-400">{`${t("deliveryNotePage")} ${basicPage} / ${paginatedCompanies.totalPages}`}</span>
                        <button onClick={() => setBasicPage(p => Math.min(paginatedCompanies.totalPages, p + 1))} disabled={basicPage >= paginatedCompanies.totalPages} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteNextPage")}</button>
                        <button onClick={() => setBasicPage(paginatedCompanies.totalPages)} disabled={basicPage >= paginatedCompanies.totalPages} className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white">{t("deliveryNoteLastPage")}</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* 编辑模态框 - 送货单 */}
      {deliveryEditModal && (
        <DeliveryEditModal
          note={deliveryEditModal}
          suppliers={suppliers}
          companies={companies}
          products={externalProducts}
          companyLocalData={companyLocalData}
          onSave={handleSaveDeliveryNote}
          onClose={() => setDeliveryEditModal(null)}
        />
      )}

      {/* 编辑模态框 - 基础资料 */}
      {basicEditModal && (
        <BasicEditModal
          type={basicEditModal.type}
          item={basicEditModal.item}
          localData={basicEditModal.type === "company" && basicEditModal.item ? companyLocalData[basicEditModal.item.id] : undefined}
          onSave={handleSaveBasic}
          onClose={() => setBasicEditModal(null)}
        />
      )}

      {/* 预览模态框 - 送货单 */}
      {deliveryPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">{t("printTitleDeliveryNote")}</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => window.print()}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600"
                >
                  {t("btnPrint")}
                </button>
                <button
                  onClick={() => setDeliveryPreview(null)}
                  className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                >
                  {t("btnClose")}
                </button>
              </div>
            </div>
            <div className="border-2 border-gray-800 p-4 bg-white print:p-2">
              <DeliveryNoteContent note={deliveryPreview} suppliers={suppliers} companies={companies} />
            </div>
          </div>
        </div>
      )}

      {/* 预览模态框 - 物料标签 */}
      {labelPreview && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-4 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold">{t("printTitleLabels")}</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    // 初始化所有条形码
                    setTimeout(async () => {
                      const JB = await loadJsBarcode();
                      document.querySelectorAll('svg.barcode').forEach((svg) => {
                        const value = svg.getAttribute('data-value') || '';
                        if (value && !svg.getAttribute('data-initialized')) {
                          JB(svg, value, {
                            format: "CODE128",
                            width: 1.5,
                            height: 40,
                            displayValue: false,
                            margin: 0,
                          });
                          svg.setAttribute('data-initialized', 'true');
                        }
                      });
                      window.print();
                    }, 100);
                  }}
                  className="bg-green-500 text-white px-4 py-2 rounded-lg hover:bg-green-600"
                >
                  {t("btnPrint")}
                </button>
                <button
                  onClick={() => setLabelPreview(null)}
                  className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600"
                >
                  {t("btnClose")}
                </button>
              </div>
            </div>
            <div className="print:p-4">
              {/* 标签卡片 - A6尺寸 148x105mm */}
              <div className="inline-block border-2 border-gray-800 bg-white" style={{ width: '148mm', minHeight: '105mm' }}>
                {/* 顶部收货公司 */}
                <div className="bg-gray-100 border-b border-gray-800 p-1 text-center font-bold text-sm">
                  {labelPreview.companyName || t("labelDefaultCompany")}
                </div>
                
                {/* 信息表格 */}
                <div className="p-1 text-xs">
                  <table className="w-full">
                    <tbody>
                      <tr>
                        <td className="py-0.5 pr-2 font-medium whitespace-nowrap">{t("labelSupplier")}</td>
                        <td className="py-0.5">{labelPreview.supplierName}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 pr-2 font-medium whitespace-nowrap">{t("labelPurchaseOrder")}</td>
                        <td className="py-0.5">{labelPreview.purchaseOrder || '-'}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 pr-2 font-medium whitespace-nowrap">{t("labelProductCode")}</td>
                        <td className="py-0.5 font-mono">{labelPreview.productCode}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 pr-2 font-medium whitespace-nowrap">{t("labelProductName")}</td>
                        <td className="py-0.5">{labelPreview.productName}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 pr-2 font-medium whitespace-nowrap">{t("labelQuantity")}</td>
                        <td className="py-0.5">{labelPreview.quantity || '-'}{labelPreview.unit ? ` / ${labelPreview.unit}` : ''}</td>
                      </tr>
                      <tr>
                        <td className="py-0.5 pr-2 font-medium whitespace-nowrap">{t("labelReceiveDate")}</td>
                        <td className="py-0.5">{labelPreview.receiveDate || '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                
                {/* 底部条形码 */}
                <div className="border-t border-gray-800 p-1 text-center">
                  <svg data-value={labelPreview.productCode} className="barcode mx-auto"></svg>
                  <div className="text-xs font-mono mt-0.5">{labelPreview.productCode}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 编辑模态框 - 物料标签 */}
      {labelEditModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h3 className="text-lg font-bold mb-4">{t("labelEdit")}</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const formData = new FormData(form);
                const updatedLabel: MaterialLabel = {
                  ...labelEditModal,
                  supplierName: formData.get("supplierName") as string,
                  productCode: formData.get("productCode") as string,
                  productName: formData.get("productName") as string,
                  labelCode: formData.get("labelCode") as string,
                  updateTime: new Date().toISOString().slice(0, 10),
                };
                setMaterialLabels((prev) =>
                  prev.map((l) => (l.id === labelEditModal.id ? updatedLabel : l))
                );
                showMessage(t("msgLabelUpdated"), "success");
                setLabelEditModal(null);
              }}
            >
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("labelHeaderLabelCode")}</label>
                <input
                  type="text"
                  name="labelCode"
                  defaultValue={labelEditModal.labelCode}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-100"
                  required
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("tabSupplier")}</label>
                <input
                  type="text"
                  name="supplierName"
                  defaultValue={labelEditModal.supplierName}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  required
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("labelProductCode")}</label>
                <input
                  type="text"
                  name="productCode"
                  defaultValue={labelEditModal.productCode}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  required
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("labelProductName")}</label>
                <input
                  type="text"
                  name="productName"
                  defaultValue={labelEditModal.productName}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  required
                />
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setLabelEditModal(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {t("btnCancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
                >
                  {t("btnSave")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 新增物料标签模态框 */}
      {newLabelModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold">{t("btnNewLabel")}</h3>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const newLabel: MaterialLabel = {
                  id: `label_${Date.now()}`,
                  labelCode: newLabelForm.labelCode,
                  supplierId: newLabelForm.supplierId,
                  supplierName: newLabelForm.supplierName,
                  productId: newLabelForm.productCode,
                  productCode: newLabelForm.productCode,
                  productName: newLabelForm.productName,
                  companyName: newLabelForm.companyName,
                  purchaseOrder: newLabelForm.purchaseOrder || "",
                  quantity: newLabelForm.quantity,
                  unit: newLabelForm.unit,
                  receiveDate: newLabelForm.receiveDate || new Date().toISOString().slice(0, 10),
                  createTime: new Date().toISOString().slice(0, 10),
                  updateTime: new Date().toISOString().slice(0, 10),
                };
                setMaterialLabels((prev) => [...prev, newLabel]);
                setNewLabelModal(false);
                setNewLabelForm({ labelCode: "", supplierId: "", supplierName: "", productCode: "", productName: "", companyName: "", purchaseOrder: "", quantity: "1", unit: "", receiveDate: "" });
                setLabelProductSearch("");
                showMessage(t("msgLabelsCreated"), "success");
              }}
            >
              <div className="p-6 space-y-4">
                {/* 标签编号 - 自动生成 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("labelHeaderLabelCode")}</label>
                  <input
                    type="text"
                    value={newLabelForm.labelCode}
                    readOnly
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-100 text-gray-600"
                  />
                  <p className="text-xs text-gray-400 mt-1">{t("labelAllGenerated")}</p>
                </div>
                {/* 供应商 - 下拉选择 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("tabSupplier")} <span className="text-red-500">*</span></label>
                  <select
                    value={newLabelForm.supplierName}
                    onChange={(e) => setNewLabelForm({ ...newLabelForm, supplierName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    required
                  >
                    <option value="">{t("labelSupplier")}</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                {/* 收货公司 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("tabCompany")}</label>
                  <select
                    value={newLabelForm.companyName}
                    onChange={(e) => setNewLabelForm({ ...newLabelForm, companyName: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="">{t("labelDefaultCompany")}</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.customerName || c.name}>{c.customerName || c.name}</option>
                    ))}
                  </select>
                </div>
                {/* 物料编码 - 搜索选择 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("labelProductCode")} <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input
                      type="text"
                      value={labelProductSearch}
                      onChange={(e) => setLabelProductSearch(e.target.value)}
                      placeholder={t("placeholderSearchDelivery")}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                    {labelProductSearch && (
                      <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                        {externalProducts
                          .filter((p) => {
                            const kw = labelProductSearch.toLowerCase();
                            return (
                              (p.materialCode || "").toLowerCase().includes(kw) ||
                              (p.projectName || "").toLowerCase().includes(kw)
                            );
                          })
                          .slice(0, 10)
                          .map((p) => (
                            <div
                              key={p.id}
                              className="px-3 py-2 hover:bg-blue-50 cursor-pointer border-b border-gray-100 last:border-0"
                              onClick={() => {
                                setNewLabelForm({
                                  ...newLabelForm,
                                  productCode: p.materialCode || "",
                                  productName: p.projectName || "",
                                  unit: p.unit || "",
                                });
                                setLabelProductSearch(p.materialCode || "");
                              }}
                            >
                              <span className="font-mono text-sm">{p.materialCode}</span>
                              <span className="text-gray-500 text-sm ml-2">{p.projectName}</span>
                            </div>
                          ))}
                        {externalProducts.filter((p) => {
                          const kw = labelProductSearch.toLowerCase();
                          return (p.materialCode || "").toLowerCase().includes(kw) || (p.projectName || "").toLowerCase().includes(kw);
                        }).length === 0 && (
                          <div className="px-3 py-2 text-gray-400 text-sm">{t("msgNoMatchingProducts")}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                {/* 物料名称 - 自动带出 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("labelProductName")}</label>
                  <input
                    type="text"
                    value={newLabelForm.productName}
                    readOnly
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-50"
                  />
                  <p className="text-xs text-gray-400 mt-1">{t("labelAllGenerated")}</p>
                </div>
                {/* 采购订单 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("labelPurchaseOrder")}</label>
                  <input
                    type="text"
                    value={newLabelForm.purchaseOrder}
                    onChange={(e) => setNewLabelForm({ ...newLabelForm, purchaseOrder: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    placeholder={t("placeholderPurchaseOrder")}
                  />
                </div>
                {/* 数量/单位 */}
                <div className="flex gap-3">
                  <div className="flex-1">
                    <label className="block text-sm font-medium mb-1">{t("labelQuantity")}</label>
                    <input
                      type="text"
                      value={newLabelForm.quantity}
                      onChange={(e) => setNewLabelForm({ ...newLabelForm, quantity: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                      placeholder={t("placeholderQuantity")}
                    />
                  </div>
                  <div className="w-24">
                    <label className="block text-sm font-medium mb-1">{t("printUnit")}</label>
                    <input
                      type="text"
                      value={newLabelForm.unit}
                      onChange={(e) => setNewLabelForm({ ...newLabelForm, unit: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                      placeholder={t("placeholderUnit")}
                    />
                  </div>
                </div>
                {/* 来料日期 */}
                <div>
                  <label className="block text-sm font-medium mb-1">{t("labelReceiveDate")}</label>
                  <input
                    type="date"
                    value={newLabelForm.receiveDate}
                    onChange={(e) => setNewLabelForm({ ...newLabelForm, receiveDate: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  />
                </div>
              </div>
              <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setNewLabelModal(false);
                    setLabelProductSearch("");
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  {t("btnCancel")}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
                >
                  {t("btnSave")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 打印区域 - 物料标签 */}
      <div id="print-labels" className="hidden print:block">
        <PrintLabelsContent labels={materialLabels.filter(l => selectedLabels.has(l.id))} />
      </div>
    </div>
  );
}

// ========== 打印内容组件 ==========
interface PrintLabelsContentProps {
  labels: MaterialLabel[];
}

function PrintLabelsContent({ labels }: PrintLabelsContentProps) {
  const t = useTranslations("delivery");
  return (
    <div className="print-labels-grid">
      {labels.map((label) => (
        <div key={label.id} className="print-label-card">
          <div className="print-label-company">{label.companyName || "-"}</div>
          <div className="print-label-row"><strong>{t("labelSupplier")}:</strong> {label.supplierName || "-"}</div>
          <div className="print-label-row"><strong>{t("labelPurchaseOrder")}:</strong> {label.purchaseOrder || "-"}</div>
          <div className="print-label-row"><strong>{t("labelProductCode")}:</strong> <span style={{fontFamily:"monospace"}}>{label.productCode}</span></div>
          <div className="print-label-row"><strong>{t("labelProductName")}:</strong> {label.productName}</div>
          <div className="print-label-row"><strong>{t("labelQuantity")}:</strong> {label.quantity || "-"}{label.unit ? `/${label.unit}` : ""}</div>
          <div className="print-label-row"><strong>{t("labelReceiveDate")}:</strong> {label.receiveDate || "-"}</div>
          <div className="print-label-barcode">
            <svg className={`label-barcode-${label.id}`}></svg>
          </div>
        </div>
      ))}
    </div>
  );
}

// ========== 基础资料编辑模态框 ==========
interface BasicEditModalProps {
  type: "supplier" | "company";
  item?: Supplier | Company;
  localData?: { contact?: string; phone?: string; address?: string };
  onSave: (data: Record<string, string>) => void;
  onClose: () => void;
}

function BasicEditModal({ type, item, localData, onSave, onClose }: BasicEditModalProps) {
  const t = useTranslations("delivery");
  const [formData, setFormData] = useState<Record<string, string>>(() => {
    if (item) {
      const base = { ...item } as Record<string, string>;
      // 收货公司：用localData覆盖收货人/收货电话/收货地址
      if (type === "company" && localData) {
        if (localData.contact) base.contact = localData.contact;
        if (localData.phone) base.phone = localData.phone;
        if (localData.address) base.address = localData.address;
      }
      return base;
    }
    if (type === "supplier") return { name: "", englishName: "", shortName: "", contact: "", phone: "" };
    return { name: "", customerCode: "", contact: "", phone: "", address: "" };
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-lg max-h-[80vh] overflow-y-auto">
        <h3 className="text-lg font-bold mb-4">
          {type === "supplier" && (item ? t("basicEditSupplier") : t("basicAddSupplier"))}
          {type === "company" && (item ? t("basicEditCompany") : t("basicAddCompany"))}
        </h3>
        <form onSubmit={handleSubmit}>
          {type === "supplier" && (
            <>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicName")} *</label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  required
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicLogo")}</label>
                <div className="flex items-center gap-3">
                  {formData.logo ? (
                    <div className="relative">
                      <img src={formData.logo} alt="logo" className="w-16 h-16 object-contain border rounded" />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, logo: "" })}
                        className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ) : null}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onloadend = () => {
                          setFormData({ ...formData, logo: reader.result as string });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    className="text-sm"
                  />
                </div>
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicEnglishName")}</label>
                <input
                  type="text"
                  value={formData.englishName || ""}
                  onChange={(e) => setFormData({ ...formData, englishName: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicShortName")}</label>
                <input
                  type="text"
                  value={formData.shortName || ""}
                  onChange={(e) => setFormData({ ...formData, shortName: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicContact")}</label>
                <input
                  type="text"
                  value={formData.contact || ""}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicPhone")}</label>
                <input
                  type="text"
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
            </>
          )}
          {type === "company" && (
            <>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicCustomerName")} *</label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  required
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("basicCustomerCode")}</label>
                <input
                  type="text"
                  value={formData.customerCode || ""}
                  onChange={(e) => setFormData({ ...formData, customerCode: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder={t("placeholderMatchCustomer")}
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("formReceiver")}</label>
                <input
                  type="text"
                  value={formData.contact || ""}
                  onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder={t("placeholderForDeliveryOnly")}
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("formContactPhone")}</label>
                <input
                  type="text"
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder={t("placeholderForDeliveryOnly")}
                />
              </div>
              <div className="mb-3">
                <label className="block text-sm font-medium mb-1">{t("placeholderAddress")}</label>
                <input
                  type="text"
                  value={formData.address || ""}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2"
                  placeholder={t("placeholderForDeliveryOnly")}
                />
              </div>
            </>
          )}
          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              {t("btnCancel")}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
            >
              {t("btnSave")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ========== 送货单编辑模态框 ==========
interface DeliveryEditModalProps {
  note: DeliveryNote;
  suppliers: Supplier[];
  companies: Company[];
  products: Product[];
  companyLocalData: Record<string, { contact?: string; phone?: string; address?: string }>;
  onSave: (note: DeliveryNote) => void;
  onClose: () => void;
}

function DeliveryEditModal({ note, suppliers, companies, products, companyLocalData, onSave, onClose }: DeliveryEditModalProps) {
  const t = useTranslations("delivery");
  const [formData, setFormData] = useState<DeliveryNote>(note);
  const [itemQuantity, setItemQuantity] = useState(1);
  const [itemRemarks, setItemRemarks] = useState("");
  const [productSearchKeyword, setProductSearchKeyword] = useState("");
  const [showProductSelector, setShowProductSelector] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());

  const handleAddItem = (product: Product) => {
    const newItem: DeliveryNoteItem = {
      productId: product.id,
      productName: product.projectName,
      productCode: product.materialCode,
      specification: product.specification || "",
      quantity: itemQuantity,
      unit: product.unit || t("operatorUnit"),
      remarks: itemRemarks,
    };

    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, newItem],
    }));

    setItemQuantity(1);
    setItemRemarks("");
  };

  // 批量添加选中的产品
  const handleBatchAddItems = (products: Product[]) => {
    const newItems: DeliveryNoteItem[] = products.map((product) => ({
      productId: product.id,
      productName: product.projectName,
      productCode: product.materialCode,
      specification: product.specification || "",
      quantity: itemQuantity,
      unit: product.unit || t("operatorUnit"),
      remarks: itemRemarks,
    }));

    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, ...newItems],
    }));

    setItemQuantity(1);
    setItemRemarks("");
    setShowProductSelector(false);
    setProductSearchKeyword("");
    setSelectedProductIds(new Set());
  };

  // 过滤已添加的产品
  const addedProductIds = formData.items.map((item) => item.productId);
  
  // 搜索产品（根据关键字过滤）
  const filteredProducts = products.filter((p: Product) => {
    const keyword = productSearchKeyword.toLowerCase();
    return (
      !addedProductIds.includes(p.id) &&
      (p.materialCode?.toLowerCase().includes(keyword) ||
        p.projectName?.toLowerCase().includes(keyword) ||
        p.specification?.toLowerCase().includes(keyword) ||
        p.description?.toLowerCase().includes(keyword))
    );
  });

  const handleRemoveItem = (index: number) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierId) {
      alert(t("msgPleaseSelectSupplier"));
      return;
    }
    if (!formData.companyId) {
      alert(t("msgPleaseSelectCompany"));
      return;
    }
    onSave(formData);
  };

  // 过滤出未添加的产品（使用产品管理数据）
  const availableProducts = products.filter(
    (p: Product) => !formData.items.some((item) => item.productId === p.id)
  );

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-bold mb-4">
          {note.items.length > 0 ? t("msgEditDeliveryNote") : t("msgAddDeliveryNote")}
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">{t("deliveryNoteHeaderNumber")}</label>
              <input
                type="text"
                value={formData.noteNumber}
                onChange={(e) => setFormData({ ...formData, noteNumber: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 bg-gray-100"
                readOnly
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t("deliveryDate")}</label>
              <input
                type="date"
                value={formData.deliveryDate}
                onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t("tabSupplier")} *</label>
              <select
                value={formData.supplierId}
                onChange={(e) => {
                  const selectedSupplier = suppliers.find(s => s.id === e.target.value);
                  setFormData({
                    ...formData,
                    supplierId: e.target.value,
                    supplierName: selectedSupplier?.name || "",
                    supplierEnglishName: selectedSupplier?.englishName || "",
                  });
                }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="">{t("labelSupplier")}</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t("tabCompany")} *</label>
              <select
                value={formData.companyId}
                onChange={(e) => {
                  const selectedCompany = companies.find((c) => c.id === e.target.value);
                  const localData = companyLocalData[e.target.value];
                  setFormData({ 
                    ...formData, 
                    companyId: e.target.value,
                    companyName: selectedCompany?.name || selectedCompany?.customerName || "",
                    receiver: localData?.contact || selectedCompany?.contact || "",
                    contactPhone: localData?.phone || selectedCompany?.phone || "",
                    deliveryAddress: localData?.address || selectedCompany?.address || ""
                  });
                }}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                required
              >
                <option value="">{t("labelDefaultCompany")}</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name || c.customerName}
                  </option>
                ))}
              </select>
            </div>
              {/* 状态由系统流程自动管理，无需手动选择 */}
            <div>
              <label className="block text-sm font-medium mb-1">{t("formReceiver")}</label>
              <input
                type="text"
                value={formData.receiver || ""}
                onChange={(e) => setFormData({ ...formData, receiver: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder={t("placeholderForDeliveryOnly")}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">{t("formContactPhone")}</label>
              <input
                type="text"
                value={formData.contactPhone || ""}
                onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder={t("placeholderForDeliveryOnly")}
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">{t("placeholderAddress")}</label>
              <input
                type="text"
                value={formData.deliveryAddress || ""}
                onChange={(e) => setFormData({ ...formData, deliveryAddress: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                placeholder={t("placeholderForDeliveryOnly")}
              />
            </div>
          </div>

          {/* 送货明细 */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <h4 className="font-medium">{t("shipmentDeliveryDetail")}</h4>
              {addedProductIds.length < products.length && (
                <button
                  type="button"
                  onClick={() => setShowProductSelector(!showProductSelector)}
                  className="px-3 py-1.5 bg-indigo-500 text-white text-sm rounded-lg hover:bg-indigo-600"
                >
                  {showProductSelector ? t("btnCloseSelector") : t("btnAddProduct")}
                </button>
              )}
            </div>
            
            {/* 产品搜索选择器 */}
            {showProductSelector && (
              <div className="mb-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="mb-3">
                  <label className="block text-sm font-medium mb-1">{t("btnSearch")}</label>
                  <input
                    type="text"
                    value={productSearchKeyword}
                    onChange={(e) => setProductSearchKeyword(e.target.value)}
                    placeholder={t("placeholderSearchDelivery")}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    autoFocus
                  />
                </div>
                
                <div className="mb-3 flex gap-4 items-end flex-wrap">
                  <div className="w-24">
                    <label className="block text-xs text-gray-500 mb-1">{t("labelQuantity")}</label>
                    <input
                      type="number"
                      min="1"
                      value={itemQuantity}
                      onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                    />
                  </div>
                  <div className="flex-1 min-w-[120px]">
                    <label className="block text-xs text-gray-500 mb-1">{t("printRemarks")}</label>
                    <input
                      type="text"
                      value={itemRemarks}
                      onChange={(e) => setItemRemarks(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2"
                      placeholder={t("common.pleaseInput")}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => { setItemQuantity(1); setItemRemarks(""); }}
                    className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800"
                  >
                    {t("btnReset")}
                  </button>
                </div>
                
                <div className="text-sm text-gray-500 mb-2">
                  {`${t("labelSelected")} ${filteredProducts.length} ${t("labelSelected")}`}{productSearchKeyword && `（${t("labelAllGenerated")}）`}
                </div>
                
                <div className="mb-3 flex gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => {
                      const newSet = new Set(selectedProductIds);
                      filteredProducts.forEach((p: Product) => newSet.add(p.id));
                      setSelectedProductIds(newSet);
                    }}
                    className="px-3 py-1.5 text-xs bg-blue-500 text-white rounded hover:bg-blue-600"
                  >
                    {t("actionEdit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedProductIds(new Set())}
                    className="px-3 py-1.5 text-xs border border-gray-300 rounded hover:bg-gray-50"
                  >
                {t("btnClearAll")}
                  </button>
                  {selectedProductIds.size > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const productsToAdd = filteredProducts.filter((p: Product) => selectedProductIds.has(p.id));
                        handleBatchAddItems(productsToAdd);
                      }}
                      className="px-3 py-1.5 text-xs bg-green-500 text-white rounded hover:bg-green-600"
                    >
                      {t("btnConfirm")} ({selectedProductIds.size})
                    </button>
                  )}
                  <span className="text-xs text-gray-500 ml-auto">
                    {`${t("labelSelected")} ${selectedProductIds.size} / ${filteredProducts.length} ${t("labelSelected")}`}
                  </span>
                </div>
                
                <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                  <table className="w-full border-collapse">
                    <thead className="sticky top-0 bg-gray-100">
                      <tr>
                        <th className="border border-gray-200 px-3 py-2 text-center text-xs font-medium w-10">
                          <input type="checkbox" onChange={(e) => {
                            if (e.target.checked) {
                              const newSet = new Set(selectedProductIds);
                              filteredProducts.forEach((p: Product) => newSet.add(p.id));
                              setSelectedProductIds(newSet);
                            } else {
                              const newSet = new Set(selectedProductIds);
                              filteredProducts.forEach((p: Product) => newSet.delete(p.id));
                              setSelectedProductIds(newSet);
                            }
                          }} checked={filteredProducts.length > 0 && filteredProducts.every((p: Product) => selectedProductIds.has(p.id))} />
                        </th>
                        <th className="border border-gray-200 px-3 py-2 text-left text-xs font-medium">{t("labelHeaderMaterialCode")}</th>
                        <th className="border border-gray-200 px-3 py-2 text-left text-xs font-medium">{t("labelProductName")}</th>
                        <th className="border border-gray-200 px-3 py-2 text-left text-xs font-medium">{t("printSpecification")}</th>
                        <th className="border border-gray-200 px-3 py-2 text-left text-xs font-medium">{t("printUnit")}</th>
                        <th className="border border-gray-200 px-3 py-2 text-center text-xs font-medium w-20">{t("shipmentHeaderActions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProducts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="border border-gray-200 px-3 py-6 text-center text-gray-500 text-sm">
                            {productSearchKeyword ? t("msgNoMatchingProducts") : t("msgAllProductsAdded")}
                          </td>
                        </tr>
                      ) : (
                        filteredProducts.map((p: Product) => (
                          <tr key={p.id} className={`hover:bg-indigo-50 cursor-pointer ${selectedProductIds.has(p.id) ? "bg-blue-50" : ""}`} onClick={() => {
                            const newSet = new Set(selectedProductIds);
                            if (newSet.has(p.id)) newSet.delete(p.id); else newSet.add(p.id);
                            setSelectedProductIds(newSet);
                          }}>
                            <td className="border border-gray-200 px-2 py-2 text-center">
                              <input type="checkbox" checked={selectedProductIds.has(p.id)} onChange={() => {
                                const newSet = new Set(selectedProductIds);
                                if (newSet.has(p.id)) newSet.delete(p.id); else newSet.add(p.id);
                                setSelectedProductIds(newSet);
                              }} onClick={(e) => e.stopPropagation()} />
                            </td>
                            <td className="border border-gray-200 px-3 py-2 text-sm font-mono">{p.materialCode}</td>
                            <td className="border border-gray-200 px-3 py-2 text-sm">{p.projectName}</td>
                            <td className="border border-gray-200 px-3 py-2 text-sm text-gray-600">{p.specification || "-"}</td>
                            <td className="border border-gray-200 px-3 py-2 text-sm text-center">{p.unit || t("operatorUnit")}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 已添加的产品列表 */}
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-3 py-2 text-left w-12">{t("labelHeaderSeq")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-left">{t("labelHeaderMaterialCode")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-left">{t("labelHeaderMaterialName")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-left">{t("printSpecification")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-center w-20">{t("printQuantity")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-center w-16">{t("printUnit")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-left">{t("printRemarks")}</th>
                  <th className="border border-gray-300 px-3 py-2 text-center w-20">{t("shipmentHeaderActions")}</th>
                </tr>
              </thead>
              <tbody>
                {formData.items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="border border-gray-300 px-3 py-6 text-center text-gray-500">
                      {t("chartNoData")}
                    </td>
                  </tr>
                ) : (
                  formData.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="border border-gray-300 px-3 py-2">{idx + 1}</td>
                      <td className="border border-gray-300 px-3 py-2 font-mono text-sm">
                        {item.productCode}
                      </td>
                      <td className="border border-gray-300 px-3 py-2">{item.productName}</td>
                      <td className="border border-gray-300 px-3 py-2 text-sm text-gray-600">{item.specification || "-"}</td>
                      <td className="border border-gray-300 px-3 py-2 text-center">
                        <input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => {
                            const newItems = [...formData.items];
                            newItems[idx] = { ...newItems[idx], quantity: parseInt(e.target.value) || 1 } as any;
                            setFormData({ ...formData, items: newItems });
                          }}
                          className="w-16 text-center border border-gray-300 rounded px-1 py-0.5 text-sm"
                        />
                      </td>
                      <td className="border border-gray-300 px-3 py-2 text-center">{item.unit}</td>
                      <td className="border border-gray-300 px-3 py-2 text-sm">{item.remarks || "-"}</td>
                      <td className="border border-gray-300 px-3 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(idx)}
                          className="px-2 py-1 text-xs bg-red-500 text-white rounded hover:bg-red-600"
                        >
                          {t("actionDelete")}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* 备注 */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1">{t("printRemarks")}</label>
            <textarea
              value={formData.remarks || ""}
              onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2"
              rows={2}
              placeholder={t("common.pleaseInput")}
            />
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              {t("btnCancel")}
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-500 text-white rounded-lg hover:bg-indigo-600"
            >
              {t("btnSave")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
