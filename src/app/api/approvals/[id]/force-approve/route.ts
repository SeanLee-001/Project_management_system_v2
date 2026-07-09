import { NextRequest, NextResponse } from "next/server";
import { approvalManager } from "@/storage/database/approvalManager";
import { getUserFromToken } from "@/lib/auth";

// POST /api/approvals/[id]/force-approve - 管理员一键审核（跳过所有审批步骤）
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const authUser = await getUserFromToken(request);
    if (!authUser) {
      return NextResponse.json({ success: false, error: "未登录" }, { status: 401 });
    }
    if (authUser.role !== "system_admin") {
      return NextResponse.json({ success: false, error: "仅系统管理员可执行一键审核" }, { status: 403 });
    }
    const body = await request.json();
    const { note } = body;
    const approval = await approvalManager.forceApprove(
      id,
      authUser.id,
      authUser.username || authUser.fullName || "管理员",
      note
    );

    return NextResponse.json({
      success: true,
      data: approval,
    });
  } catch (error: any) {
    console.error("Error force approving:", error);
    return NextResponse.json(
      { success: false, error: error?.message || "一键审核失败" },
      { status: 500 }
    );
  }
}
