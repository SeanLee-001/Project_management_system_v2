import { NextRequest, NextResponse } from "next/server";
import { systemManager } from "@/storage/database";

const FENGNIAO_BASE_URL = "https://m.riskbird.com/prod-qbb-api";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const entid = searchParams.get("entid");

    if (!entid || !entid.trim()) {
      return NextResponse.json({ success: false, error: "请提供企业 entid" }, { status: 400 });
    }

    const setting = await systemManager.getSetting("fn_api_key");
    const apiKey = setting?.value?.trim();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "风鸟 API Key 未配置" },
        { status: 400 }
      );
    }

    const url = new URL(`${FENGNIAO_BASE_URL}/skills/dataDimension`);
    url.searchParams.set("version", "B1");
    url.searchParams.set("entid", entid.trim());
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

    const data = await res.json();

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

    if (data.code === 8888) {
      return NextResponse.json(
        { success: false, error: "企业 entid 无效或已过期" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error("Fengniao info error:", error);
    return NextResponse.json(
      { success: false, error: "风鸟信息查询失败", details: String(error) },
      { status: 500 }
    );
  }
}
