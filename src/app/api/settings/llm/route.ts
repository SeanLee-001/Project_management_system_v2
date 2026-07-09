import { NextRequest, NextResponse } from "next/server";
import { systemManager } from "@/storage/database";
import { userManager } from "@/storage/database";
import { UserRole } from "@/storage/database/shared/schema";
import { verifyToken } from "@/lib/auth";

const LLM_KEYS = ["llm_api_key", "llm_base_url", "llm_model", "llm_provider_type"];

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: "未登录" }, { status: 401 });
    }

    const decoded = await verifyToken(token);
    if (!decoded || !decoded.userId) {
      return NextResponse.json({ success: false, error: "Token 无效" }, { status: 401 });
    }

    const user = await userManager.getUserById(decoded.userId);
    if (!user || user.role !== UserRole.SYSTEM_ADMIN) {
      return NextResponse.json(
        { success: false, error: "仅系统管理员可查看 LLM 配置" },
        { status: 403 }
      );
    }

    const settings: Record<string, string> = {};
    for (const key of LLM_KEYS) {
      const setting = await systemManager.getSetting(key);
      settings[key] = setting?.value || "";
    }

    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    console.error("Error fetching LLM settings:", error);
    return NextResponse.json(
      { success: false, error: "获取 LLM 配置失败", details: String(error) },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const token = request.cookies.get("token")?.value;
    if (!token) {
      return NextResponse.json({ success: false, error: "未登录" }, { status: 401 });
    }

    const decoded = await verifyToken(token);
    if (!decoded || !decoded.userId) {
      return NextResponse.json({ success: false, error: "Token 无效" }, { status: 401 });
    }

    const user = await userManager.getUserById(decoded.userId);
    if (!user || user.role !== UserRole.SYSTEM_ADMIN) {
      return NextResponse.json(
        { success: false, error: "仅系统管理员可修改 LLM 配置" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const updates: Record<string, string> = {};

    for (const key of LLM_KEYS) {
      if (body[key] !== undefined) {
        updates[key] = String(body[key]);
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: "无有效配置项" }, { status: 400 });
    }

    for (const [key, value] of Object.entries(updates)) {
      await systemManager.upsertSetting(key, value, `LLM 配置: ${key}`);
    }

    const settings: Record<string, string> = {};
    for (const key of LLM_KEYS) {
      const setting = await systemManager.getSetting(key);
      settings[key] = setting?.value || "";
    }

    return NextResponse.json({ success: true, data: settings });
  } catch (error) {
    console.error("Error updating LLM settings:", error);
    return NextResponse.json(
      { success: false, error: "更新 LLM 配置失败", details: String(error) },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new Response(null, { status: 204 });
}
