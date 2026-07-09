import { NextResponse } from "next/server";
import { getDb } from "coze-coding-dev-sdk";
import { orders } from "@/storage/database/shared/schema";
import { count, sql, and } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const db = await getDb();
    const url = new URL(request.url);
    const year = url.searchParams.get("year") || "";
    const month = url.searchParams.get("month") || "";

    const conditions: any[] = [];
    if (year) {
      conditions.push(sql`EXTRACT(YEAR FROM ${orders.orderDate}) = ${parseInt(year, 10)}`);
    }
    if (month) {
      conditions.push(sql`EXTRACT(MONTH FROM ${orders.orderDate}) = ${parseInt(month, 10)}`);
    }
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const baseQuery = db.select().from(orders).$dynamic();
    if (whereClause) {
      baseQuery.where(whereClause);
    }

    const [statusStats] = await db
      .select({
        total: count(),
        active: count(sql`CASE WHEN ${orders.status} = 'active' THEN 1 END`),
        completed: count(sql`CASE WHEN ${orders.status} = 'completed' THEN 1 END`),
        paused: count(sql`CASE WHEN ${orders.status} = 'paused' THEN 1 END`),
        cancelled: count(sql`CASE WHEN ${orders.status} = 'cancelled' THEN 1 END`),
      })
      .from(orders)
      .$dynamic()
      .where(whereClause ? whereClause : undefined);

    const [deliveryStats] = await db
      .select({
        delivered: count(sql`CASE WHEN ${orders.actualDeliveryDate} IS NOT NULL THEN 1 END`),
        pending: count(sql`CASE WHEN ${orders.actualDeliveryDate} IS NULL THEN 1 END`),
      })
      .from(orders)
      .$dynamic()
      .where(whereClause ? whereClause : undefined);

    const [paymentStats] = await db
      .select({
        prepayReceived: count(sql`CASE WHEN ${orders.prepayReceived} = true THEN 1 END`),
        prepayCount: count(sql`CASE WHEN ${orders.prepayAmount} IS NOT NULL AND ${orders.prepayAmount} != '' AND ${orders.prepayAmount} != '0' THEN 1 END`),
        arrivalReceived: count(sql`CASE WHEN ${orders.arrivalReceived} = true THEN 1 END`),
        arrivalCount: count(sql`CASE WHEN ${orders.arrivalAmount} IS NOT NULL AND ${orders.arrivalAmount} != '' AND ${orders.arrivalAmount} != '0' THEN 1 END`),
        acceptanceReceived: count(sql`CASE WHEN ${orders.acceptanceReceived} = true THEN 1 END`),
        acceptanceCount: count(sql`CASE WHEN ${orders.acceptanceAmount} IS NOT NULL AND ${orders.acceptanceAmount} != '' AND ${orders.acceptanceAmount} != '0' THEN 1 END`),
        warrantyReceived: count(sql`CASE WHEN ${orders.warrantyReceived} = true THEN 1 END`),
        warrantyCount: count(sql`CASE WHEN ${orders.warrantyAmount} IS NOT NULL AND ${orders.warrantyAmount} != '' AND ${orders.warrantyAmount} != '0' THEN 1 END`),
      })
      .from(orders)
      .$dynamic()
      .where(whereClause ? whereClause : undefined);

    const allOrders = await db
      .select()
      .from(orders)
      .$dynamic()
      .where(whereClause ? whereClause : undefined);

    let totalOrderAmount = 0;
    let totalCollected = 0;
    allOrders.forEach((o: any) => {
      const orderAmt = parseFloat(o.orderAmount) || 0;
      totalOrderAmount += orderAmt;
      if (o.prepayReceived) totalCollected += parseFloat(o.prepayReceivedAmount || o.prepayAmount) || 0;
      if (o.arrivalReceived) totalCollected += parseFloat(o.arrivalReceivedAmount || o.arrivalAmount) || 0;
      if (o.acceptanceReceived) totalCollected += parseFloat(o.acceptanceReceivedAmount || o.acceptanceAmount) || 0;
      if (o.warrantyReceived) totalCollected += parseFloat(o.warrantyReceivedAmount || o.warrantyAmount) || 0;
    });

    const monthlyMap = new Map<string, { count: number; amount: number }>();
    allOrders.forEach((o: any) => {
      if (!o.orderDate) return;
      const d = new Date(o.orderDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = monthlyMap.get(key) || { count: 0, amount: 0 };
      entry.count += 1;
      entry.amount += parseFloat(o.orderAmount) || 0;
      monthlyMap.set(key, entry);
    });

    const monthlyTrends = Array.from(monthlyMap.entries())
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => a.month.localeCompare(b.month));

    return NextResponse.json({
      success: true,
      data: {
        status: statusStats,
        delivery: deliveryStats,
        payment: paymentStats,
        amount: {
          totalOrderAmount,
          totalCollected,
          totalPending: totalOrderAmount - totalCollected,
        },
        total: statusStats?.total || 0,
        monthlyTrends,
      },
    });
  } catch (error) {
    console.error("Order stats error:", error);
    return NextResponse.json(
      { success: false, error: "获取订单统计失败", details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
