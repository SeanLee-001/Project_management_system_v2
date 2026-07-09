import { NextRequest, NextResponse } from "next/server";
import { getDb } from "coze-coding-dev-sdk";
import { knowledgeBaseReports } from "@/storage/database/shared/schema";
import { eq } from "drizzle-orm";
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  AlignmentType,
} from "docx";

function parseMarkdownToDocxSections(markdown: string): (Paragraph | Table)[] {
  const lines = markdown.split("\n");
  const sections: (Paragraph | Table)[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;

    // Empty line
    if (line.trim() === "") {
      i++;
      continue;
    }

    // Table detection: starts with | and has at least 2 columns
    if (
      line.trim().startsWith("|") &&
      line.trim().endsWith("|") &&
      lines[i + 1]?.trim().match(/^\|[\s\-:|]+\|$/)
    ) {
      const headerLine = line;
      const separatorLine = lines[i + 1]!;
      const dataLines: string[] = [];
      let j = i + 2;
      while (j < lines.length && lines[j]?.trim().startsWith("|")) {
        dataLines.push(lines[j]!);
        j++;
      }

      const headers = headerLine
        .split("|")
        .map((h) => h.trim())
        .filter(Boolean);
      const rows = [headers, ...dataLines.map((dl) =>
        dl
          .split("|")
          .map((c) => c.trim())
          .filter(Boolean)
      )];

      if (rows.length > 0 && rows[0]!.length > 0) {
        const colWidth = Math.floor(9000 / rows[0]!.length);
        sections.push(
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: rows.map((row, rowIdx) =>
              new TableRow({
                children: row.map(
                  (cell) =>
                    new TableCell({
                      children: [
                        new Paragraph({
                          children: [
                            new TextRun({
                              text: cell,
                              bold: rowIdx === 0,
                              size: 20,
                            }),
                          ],
                          spacing: { before: 40, after: 40 },
                        }),
                      ],
                      width: { size: colWidth, type: WidthType.DXA },
                      borders: {
                        top: { style: BorderStyle.SINGLE, size: 1 },
                        bottom: { style: BorderStyle.SINGLE, size: 1 },
                        left: { style: BorderStyle.SINGLE, size: 1 },
                        right: { style: BorderStyle.SINGLE, size: 1 },
                      },
                    })
                ),
              })
            ),
          })
        );
      }

      i = j;
      continue;
    }

    // Code block
    if (line.trim().startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trim().startsWith("```")) {
        codeLines.push(lines[i]!);
        i++;
      }
      i++; // skip closing ```
      if (codeLines.length > 0) {
        sections.push(
          new Paragraph({
            children: [
              new TextRun({
                text: codeLines.join("\n"),
                font: "Courier New",
                size: 18,
                shading: { type: "solid", color: "F3F4F6" },
              }),
            ],
            spacing: { before: 80, after: 80 },
          })
        );
      }
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]!.length;
      const text = headingMatch[2]!;
      const headingLevels: HeadingLevel[] = [
        HeadingLevel.HEADING_1,
        HeadingLevel.HEADING_2,
        HeadingLevel.HEADING_3,
        HeadingLevel.HEADING_4,
        HeadingLevel.HEADING_5,
        HeadingLevel.HEADING_6,
      ];
      sections.push(
        new Paragraph({
          text,
          heading: headingLevels[level - 1],
          spacing: { before: level <= 2 ? 200 : 160, after: 80 },
        })
      );
      i++;
      continue;
    }

    // Horizontal rule
    if (line.trim().match(/^[-*_]{3,}$/)) {
      sections.push(
        new Paragraph({
          children: [],
          border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" } },
          spacing: { before: 120, after: 120 },
        })
      );
      i++;
      continue;
    }

    // Unordered list
    const ulMatch = line.match(/^(\s*)[-*+]\s+(.+)$/);
    if (ulMatch) {
      sections.push(
        new Paragraph({
          children: parseInlineMarkdown(ulMatch[2]!),
          bullet: { level: Math.min(Math.floor((ulMatch[1]?.length || 0) / 2), 2) },
          spacing: { before: 40, after: 40 },
        })
      );
      i++;
      continue;
    }

    // Ordered list
    const olMatch = line.match(/^(\s*)\d+\.\s+(.+)$/);
    if (olMatch) {
      sections.push(
        new Paragraph({
          children: parseInlineMarkdown(olMatch[2]!),
          numbering: { reference: "default", level: 0 },
          spacing: { before: 40, after: 40 },
        })
      );
      i++;
      continue;
    }

    // Regular paragraph
    const paragraphRuns = parseInlineMarkdown(line);
    sections.push(
      new Paragraph({
        children: paragraphRuns,
        spacing: { before: 60, after: 60 },
      })
    );
    i++;
  }

  return sections;
}

function parseInlineMarkdown(text: string): TextRun[] {
  const runs: TextRun[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    // Bold + Italic
    let match = remaining.match(/^(\*\*\*(.+?)\*\*\*)/);
    if (match) {
      runs.push(new TextRun({ text: match[2]!, bold: true, italics: true, size: 22 }));
      remaining = remaining.slice(match[1]!.length);
      continue;
    }

    // Bold
    match = remaining.match(/^(\*\*(.+?)\*\*)/);
    if (match) {
      runs.push(new TextRun({ text: match[2]!, bold: true, size: 22 }));
      remaining = remaining.slice(match[1]!.length);
      continue;
    }

    // Italic
    match = remaining.match(/^(\*(.+?)\*)/);
    if (match) {
      runs.push(new TextRun({ text: match[2]!, italics: true, size: 22 }));
      remaining = remaining.slice(match[1]!.length);
      continue;
    }

    // Inline code
    match = remaining.match(/^(`(.+?)`)/);
    if (match) {
      runs.push(
        new TextRun({
          text: match[2]!,
          font: "Courier New",
          size: 20,
          shading: { type: "solid", color: "F3F4F6" },
        })
      );
      remaining = remaining.slice(match[1]!.length);
      continue;
    }

    // Link [text](url)
    match = remaining.match(/^(\[(.+?)\]\((.+?)\))/);
    if (match) {
      runs.push(
        new TextRun({
          text: match[2]!,
          style: "Hyperlink",
          size: 22,
        })
      );
      remaining = remaining.slice(match[1]!.length);
      continue;
    }

    // Plain text until next special char
    const nextSpecial = remaining.search(/[*`\[]/);
    if (nextSpecial === -1) {
      runs.push(new TextRun({ text: remaining, size: 22 }));
      break;
    }
    if (nextSpecial > 0) {
      runs.push(new TextRun({ text: remaining.slice(0, nextSpecial), size: 22 }));
    }
    remaining = remaining.slice(nextSpecial);
  }

  return runs;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = await getDb();

    const [report] = await db
      .select()
      .from(knowledgeBaseReports)
      .where(eq(knowledgeBaseReports.id, id))
      .limit(1);

    if (!report) {
      return NextResponse.json({ success: false, error: "报告不存在" }, { status: 404 });
    }

    const title = report.title || "智能报告";
    const content = report.content || "";
    const config = (report.config as Record<string, unknown>) || {};
    const generatedAt = report.createdAt ? new Date(report.createdAt).toLocaleString("zh-CN") : "";
    const generatedBy = (config.generatedBy as string) || "";

    const sections = parseMarkdownToDocxSections(content);

    const doc = new Document({
      styles: {
        default: {
          document: {
            run: { size: 22, font: "Microsoft YaHei" },
          },
        },
      },
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: title,
              heading: HeadingLevel.TITLE,
              alignment: AlignmentType.CENTER,
              spacing: { after: 200 },
            }),
            new Paragraph({
              children: [
                new TextRun({
                  text: `生成时间：${generatedAt}${generatedBy ? `  生成人：${generatedBy}` : ""}`,
                  size: 20,
                  color: "666666",
                  italics: true,
                }),
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 400 },
            }),
            new Paragraph({
              children: [],
              border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "CCCCCC" } },
              spacing: { after: 200 },
            }),
            ...sections,
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);

    const filename = encodeURIComponent(`${title}.docx`);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
      },
    });
  } catch (error) {
    console.error("Error exporting report:", error);
    return NextResponse.json({ success: false, error: "导出报告失败" }, { status: 500 });
  }
}
