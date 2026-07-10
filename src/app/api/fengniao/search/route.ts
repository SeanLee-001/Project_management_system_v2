import { NextRequest, NextResponse } from "next/server";
import { systemManager } from "@/storage/database";

const FENGNIAO_BASE_URL = "https://m.riskbird.com/prod-qbb-api";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const keyword = searchParams.get("key");

    if (!keyword || !keyword.trim()) {
      return NextResponse.json({ success: false, error: "请提供搜索关键词" }, { status: 400 });
    }

    const setting = await systemManager.getSetting("fn_api_key");
    const apiKey = setting?.value?.trim();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "风鸟 API Key 未配置，请在后台数据库配置管理中设置" },
        { status: 400 }
      );
    }

    const url = new URL(`${FENGNIAO_BASE_URL}/skills/searchHint`);
    url.searchParams.set("key", keyword.trim());
    url.searchParams.set("apikey", apiKey);

    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { success: false, error: `风鸟 API 错误 ${res.status}: ${text}` },
        { status: 502 }
      );
    }

    const contentType = res.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      const text = await res.text();
      return NextResponse.json(
        { success: false, error: "风鸟 API 返回非 JSON 数据" },
        { status: 502 }
      );
    }

    let data;
    try {
      data = await res.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "风鸟 API 响应格式错误" },
        { status: 502 }
      );
    }

    if (data.code === 9999) {
      const msg = data.msg || "";
      if (msg.includes("访问已达上限")) {
        return NextResponse.json(
          { success: false, error: "风鸟 API 今日调用额度已用完" },
          { status: 429 }
        );
      }
      return NextResponse.json(
        { success: false, error: msg || "风鸟 API 认证失败" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Fengniao search error:", error);
    return NextResponse.json(
      { success: false, error: "风鸟搜索失败", details: String(error) },
      { status: 500 }
    );
  }
}
