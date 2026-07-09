import { NextResponse } from "next/server";
import { getDb } from "coze-coding-dev-sdk";
import { customers, orders } from "@/storage/database/shared/schema";
import { count, sql } from "drizzle-orm";

export async function GET() {
  try {
    const db = await getDb();

    const [customerStats] = await db
      .select({
        total: count(),
        active: count(sql`CASE WHEN ${customers.status} = 'active' THEN 1 END`),
        inactive: count(sql`CASE WHEN ${customers.status} = 'inactive' THEN 1 END`),
        terminal: count(sql`CASE WHEN ${customers.customerType} = 'terminal' THEN 1 END`),
        agent: count(sql`CASE WHEN ${customers.customerType} = 'agent' THEN 1 END`),
      })
      .from(customers);

    const allCustomers = await db.select().from(customers);
    const allOrders = await db.select().from(orders);

    const customerOrderMap = new Map<string, { count: number; amount: number; collected: number; pending: number }>();
    allOrders.forEach((o: any) => {
      const key = o.customerCode || o.customerName || "";
      if (!key) return;
      const entry = customerOrderMap.get(key) || { count: 0, amount: 0, collected: 0, pending: 0 };
      entry.count += 1;
      const orderAmt = parseFloat(o.orderAmount) || 0;
      entry.amount += orderAmt;
      if (o.prepayReceived) entry.collected += parseFloat(o.prepayReceivedAmount || o.prepayAmount) || 0;
      if (o.arrivalReceived) entry.collected += parseFloat(o.arrivalReceivedAmount || o.arrivalAmount) || 0;
      if (o.acceptanceReceived) entry.collected += parseFloat(o.acceptanceReceivedAmount || o.acceptanceAmount) || 0;
      if (o.warrantyReceived) entry.collected += parseFloat(o.warrantyReceivedAmount || o.warrantyAmount) || 0;
      entry.pending = entry.amount - entry.collected;
      customerOrderMap.set(key, entry);
    });

    const customerDetails = allCustomers.map((c: any) => {
      const orderStats = customerOrderMap.get(c.customerCode) || customerOrderMap.get(c.customerName) || { count: 0, amount: 0, collected: 0, pending: 0 };
      return {
        id: c.id,
        customerCode: c.customerCode,
        customerName: c.customerName,
        customerType: c.customerType,
        phone: c.phone || "",
        address: c.address || "",
        status: c.status,
        createdAt: c.createdAt,
        orderCount: orderStats.count,
        totalAmount: orderStats.amount,
        collectedAmount: orderStats.collected,
        pendingAmount: orderStats.pending,
        collectionRate: orderStats.amount > 0 ? ((orderStats.collected / orderStats.amount) * 100).toFixed(1) : "0.0",
      };
    });

    const activeCustomers = customerDetails.filter((c: any) => c.status === "active");
    const inactiveCustomers = customerDetails.filter((c: any) => c.status === "inactive");
    const topByAmount = [...customerDetails].sort((a: any, b: any) => b.totalAmount - a.totalAmount).slice(0, 10);
    const topByOrders = [...customerDetails].sort((a: any, b: any) => b.orderCount - a.orderCount).slice(0, 10);

    const monthlyMap = new Map<string, number>();
    allCustomers.forEach((c: any) => {
      if (!c.createdAt) return;
      const d = new Date(c.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + 1);
    });
    const monthlyNew = Array.from(monthlyMap.entries())
      .map(([month, count]) => ({ month, count }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return NextResponse.json({
      success: true,
      data: {
        stats: customerStats,
        total: customerStats?.total || 0,
        activeCount: customerStats?.active || 0,
        inactiveCount: customerStats?.inactive || 0,
        terminalCount: customerStats?.terminal || 0,
        agentCount: customerStats?.agent || 0,
        customers: customerDetails,
        activeCustomers,
        inactiveCustomers,
        topByAmount,
        topByOrders,
        monthlyNew,
      },
    });
  } catch (error) {
    console.error("Customer stats error:", error);
    return NextResponse.json(
      { success: false, error: "获取客户统计失败", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
