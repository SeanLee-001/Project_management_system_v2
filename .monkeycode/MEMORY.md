# 用户指令记忆

本文件记录了用户的指令、偏好和教导，用于在未来的交互中提供参考。

## 格式

### 用户指令条目
用户指令条目应遵循以下格式：

[用户指令摘要]
- Date: [YYYY-MM-DD]
- Context: [提及的场景或时间]
- Instructions:
  - [用户教导或指示的内容，逐行描述]

### 项目知识条目
Agent 在任务执行过程中发现的条目应遵循以下格式：

[项目知识摘要]
- Date: [YYYY-MM-DD]
- Context: Agent 在执行 [具体任务描述] 时发现
- Category: [运维部署|构建方法|测试方法|排错调试|工作流协作|环境配置]
- Instructions:
  - [具体的知识点，逐行描述]

## 去重策略
- 添加新条目前，检查是否存在相似或相同的指令
- 若发现重复，跳过新条目或与已有条目合并
- 合并时，更新上下文或日期信息
- 这有助于避免冗余条目，保持记忆文件整洁

## 条目

[internationalize DeliveryManagement component]
- Date: 2026-06-28
- Context: 用户要求将所有 DeliveryManagement.tsx 中的中文硬编码字符串替换为 i18n t() 调用
- Instructions:
  - DeliveryManagement.tsx 是一个 4900+ 行的巨型组件，需分段读取（每段 200 行以内）
  - 所有中文硬编码字符串（包括 JSX 文本、JS 字符串、打印模板）都需要替换为 t("key") 调用
  - 替换后必须检查 t() 调用是否被 {} 包裹（JSX 中需要 {t("key")} 而非 t("key") 裸文本）
  - STATUS_MAP 等模块级常量需要用 inline 对象替换以支持 t() 调用
  - prompt() 和 confirm() 对话框中的中文也需要国际化
  - 删除死代码（如未被引用的 STATUS_LABELS 常量）
  - 所有 locale 键必须在 en.json 和 zh.json 的 "delivery" namespace 中存在
  - 修改后需验证括号平衡和 JSON 有效性
  - UserProfile.tsx 中仅有注释含中文，无需修改

[standalone 构建缺少 node_modules 导致翻译失效]
- Date: 2026-06-30
- Context: Agent 在排查菜单显示原始翻译键问题时发现
- Category: 构建方法
- Instructions:
  - Next.js standalone 构建 (`output: 'standalone'`) 仅复制它能追踪到的运行时依赖
  - pnpm 环境下，standalone 的 node_modules 经常只包含 6 个包（bcryptjs, drizzle-orm, next, pg, react, typescript），缺少 next-intl 等关键模块
  - 修复方法：将完整 workspace node_modules 复制到 standalone 目录：
    `cp -a /workspace/node_modules /workspace/.next/standalone/node_modules`
  - 注意：使用 `cp -a` 保留符号链接，避免 `cp -rL` 导致模块解析失败
  - 每次修改源代码并重新 `pnpm build` 后，都需要重新执行此复制操作

[Dashboard dailyProjects bug]
- Date: 2026-07-02
- Context: Agent 在排查 data.trends.dailyProjects.map is not a function 错误时发现
- Category: 排错调试
- Instructions:
  - /api/dashboard/stats/route.ts 第 270 行错误地将 dailyStats (Record<string, number>) 赋值给 dailyProjects 字段
  - 正确值应该是 dailyProjects (Array<{date, projects}>)，即第 209 行 Object.entries 映射后的数组
  - Dashboard.tsx 第 189 行调用 data.trends.dailyProjects.map() 时收到的是对象而非数组，导致 TypeError
  - 修复：将 `dailyProjects: dailyStats` 改为 `dailyProjects: dailyProjects`

[Dashboard 和 ProductCodeGenerationV2 缺少 useLocale]
- Date: 2026-07-02
- Context: Agent 在修复 dailyProjects bug 后发现多处 locale 硬编码
- Category: 排错调试
- Instructions:
  - Dashboard.tsx 导入了 useLocale 但未声明 locale 变量，第 190/196 行直接使用 locale 会导致 ReferenceError
  - ProductCodeGenerationV2.tsx 第 459 行硬编码 'zh-CN' 用于 Date.toLocaleString
  - 修复：两个组件都需要添加 `const locale = useLocale()` 并在日期格式化时使用 locale 判断

[部门权限管理交付子模块]
- Date: 2026-07-02
- Context: 用户要求部门基础权限管理增加交付管理及其子模块权限
- Category: 构建方法
- Instructions:
  - DepartmentPermissionManagement.tsx 的 ResourceType 和 RESOURCE_KEYS 需要添加 delivery_notes, shipping, distribution
  - zh.json 和 en.json 的 departmentPermissionManagement.resources 需要同步添加这三个子模块的标签
  - deliveries 资源标签从 "送货管理" 改为 "交付管理"

[风鸟企业查询 Skill]
- Date: 2026-07-08
- Context: 用户要求安装 china-company-search-fengniao skill 并记录
- Category: 环境配置
- Instructions:
  - 风鸟 Fengniao（Riskbird）企业查询 skill 已安装，路径 /root/.codingmatrix/project-tpl/.ai-ready/skills/china-company-search-fengniao/
  - 需配置环境变量 FN_API_KEY 后使用
  - 支持维度：企业模糊搜索、基本信息、法人、股东、高管、对外投资、工商变更、被执行、失信、限高、经营异常、严重违法、行政处罚、企业尽调报告
  - 使用流程：discover 维度工具 → biz_fuzzy_search 获取 entid → 用 entid 查询具体维度
