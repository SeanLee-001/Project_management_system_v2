#!/usr/bin/env python3
"""Final pass: handle standalone Chinese text lines and remaining edge cases."""

import re, json

SRC = '/workspace/project-management-system/src/app/app/page.tsx'
EN_JSON = '/workspace/project-management-system/src/locales/en.json'
ZH_JSON = '/workspace/project-management-system/src/locales/zh.json'

with open(SRC, 'r') as f:
    content = f.read()

# 1. Replace standalone Chinese text lines (pure Chinese between JSX tags)
# Pattern: line with only whitespace followed by Chinese text, preceded by > and followed by <
# We need to process the full content, not line-by-line

cn_map = {
    "登录": ('login', 'Login'),
    "加载中...": ('loading', 'Loading...'),
    "版本号": ('versionNumber', 'Version'),
    "竖版布局": ('verticalLayout', 'Vertical'),
    "横版布局": ('horizontalLayout', 'Horizontal'),
    "表格视图": ('tableView', 'Table View'),
    "卡片视图": ('cardView', 'Card View'),
    "统计视图": ('statsView', 'Stats View'),
    "数据统计": ('dataStats', 'Statistics'),
    "项目名称": ('projectName', 'Project Name'),
    "项目名称 *": ('projectNameRequired', 'Project Name *'),
    "项目编号": ('projectCode', 'Project Code'),
    "项目状态": ('projectStatus', 'Status'),
    "项目描述": ('projectDescription', 'Description'),
    "开始日期": ('startDate', 'Start Date'),
    "结束日期": ('endDate', 'End Date'),
    "持续时间": ('duration', 'Duration'),
    "物料编码": ('materialCode', 'Material Code'),
    "产品名称（自动填充）": ('productNameAutoFill', 'Product Name (auto-filled)'),
    "规格型号（自动填充）": ('specAutoFill', 'Spec (auto-filled)'),
    "产品图片（自动填充）": ('productImageAutoFill', 'Product Image (auto-filled)'),
    "暂无图片": ('noImage', 'No image'),
    "客户名称": ('customerName', 'Customer Name'),
    "技术联系人姓名": ('technicalContactName', 'Technical Contact Name'),
    "技术联系人电话": ('technicalContactPhone', 'Technical Contact Phone'),
    "技术联系人邮箱": ('technicalContactEmail', 'Technical Contact Email'),
    "订单编码": ('orderCode', 'Order Code'),
    "订单日期（自动填充）": ('orderDateAutoFill', 'Order Date (auto-filled)'),
    "订单交付日期（自动填充）": ('orderDeliveryDateAutoFill', 'Delivery Date (auto-filled)'),
    "订单数量（自动填充）": ('orderQtyAutoFill', 'Quantity (auto-filled)'),
    "合同编码": ('contractCode', 'Contract Code'),
    "合同名称（自动填充）": ('contractNameAutoFill', 'Contract Name (auto-filled)'),
    "合同日期（自动填充）": ('contractDateAutoFill', 'Contract Date (auto-filled)'),
    "技术协议（自动填充）": ('techAgreementAutoFill', 'Tech Agreement (auto-filled)'),
    "合同列表": ('contractList', 'Contract List'),
    "项目管理": ('projectManagement', 'Project Management'),
    "项目经理": ('projectManager', 'Project Manager'),
    "项目编码：": ('projectCodeColon', 'Project Code:'),
    "项目状态：": ('projectStatusColon', 'Status:'),
    "开始日期：": ('startDateColon', 'Start Date:'),
    "结束日期：": ('endDateColon', 'End Date:'),
    "客户名称：": ('customerNameColon', 'Customer Name:'),
    "编辑成员": ('editMembers', 'Edit Members'),
    "查看详情": ('viewDetails', 'View Details'),
    "返回": ('back', 'Back'),
    "创建": ('create', 'Create'),
    "取消": ('cancel', 'Cancel'),
    "保存": ('save', 'Save'),
    "添加": ('add', 'Add'),
    "下载": ('download', 'Download'),
    "下载模板": ('downloadTemplate', 'Download Template'),
    "导出Excel": ('exportExcel', 'Export Excel'),
    "导入Excel": ('importExcel', 'Import Excel'),
    "搜索": ('search', 'Search'),
    "重置": ('reset', 'Reset'),
    "查询": ('query', 'Query'),
    "提交审批": ('submitForApproval', 'Submit for Approval'),
    "首页": ('firstPage', 'First'),
    "上一页": ('previousPage', 'Previous'),
    "下一页": ('nextPage', 'Next'),
    "末页": ('lastPage', 'Last'),
    "年度": ('year', 'Year'),
    "月度": ('monthly', 'Monthly'),
    "订单开始日期": ('orderStartDate', 'Order Start Date'),
    "订单结束日期": ('orderEndDate', 'Order End Date'),
    "客户编码": ('customerCode', 'Customer Code'),
    "订单号": ('orderNumber', 'Order Number'),
    "合同号": ('contractNumber', 'Contract Number'),
    "交付日期": ('deliveryDate', 'Delivery Date'),
    "订单日期": ('orderDate', 'Order Date'),
    "状态": ('status', 'Status'),
    "编辑": ('edit', 'Edit'),
    "删除": ('delete', 'Delete'),
    "角色": ('role', 'Role'),
    "姓名": ('name', 'Name'),
    "电话": ('phone', 'Phone'),
    "任务编码": ('taskCode', 'Task Code'),
    "任务标题": ('taskTitle', 'Task Title'),
    "任务标题 *": ('taskTitleRequired', 'Task Title *'),
    "任务描述": ('taskDescription', 'Description'),
    "计划开始日期": ('plannedStartDate', 'Planned Start Date'),
    "计划结束日期": ('plannedEndDate', 'Planned End Date'),
    "实际开始日期": ('actualStartDate', 'Actual Start Date'),
    "实际结束日期": ('actualEndDate', 'Actual End Date'),
    "指派人（可多选）": ('assigneesMultiSelect', 'Assignees (multi-select)'),
    "负责人（可多选）": ('assigneeMultiSelect', 'Assignee (multi-select)'),
    "格式：项目编号+XXX（如：C234001）": ('taskCodeFormat', 'Format: Project Code + XXX (e.g. C234001)'),
    "导入": ('import', 'Import'),
    "选择Excel文件": ('selectExcelFile', 'Select Excel File'),
    "款/票已完结": ('paymentInvoiceComplete', 'Payment/Invoice Complete'),
    "暂无项目": ('noProjects', 'No projects'),
    "暂无订单数据": ('noOrders', 'No orders'),
    "暂无项目成员": ('noProjectMembers', 'No project members'),
    '暂无项目成员，点击"编辑成员"添加': ('noMembersClickEdit', 'No members, click Edit Members to add'),
    "全部状态": ('allStatus', 'All Status'),
    "全部": ('all', 'All'),
    "负责人：": ('assigneeColon', 'Assignee:'),
    "项目延期": ('projectOverdue', 'Project Overdue'),
    "公司Logo": ('companyLogo', 'Company Logo'),
    "隐藏菜单": ('hideMenu', 'Hide Menu'),
    "显示菜单": ('showMenu', 'Show Menu'),
    "延期": ('overdue', 'Overdue'),
    "经理": ('manager', 'Manager'),
    "编号": ('number', 'No.'),
    "天": ('days', 'days'),
    "条": ('items', 'items'),
    "条记录": ('records', 'records'),
    "共": ('totalPrefix', 'Total'),
    "页": ('pageUnit', 'Page'),
    "第": ('pageOf', 'Page'),
    "项目管理系统": ('projectManagementSystem', 'Project Management System'),
    "1.0.0": None,  # skip this
}

# Sort by length descending
sorted_cn = sorted([k for k, v in cn_map.items() if v is not None], key=len, reverse=True)

new_keys = {}

# 1. Replace standalone Chinese lines: pattern "\n  Chinese\n"
for cn_text in sorted_cn:
    key, en = cn_map[cn_text]
    # Match Chinese text on its own line between > and < (HTML/JSX tags)
    # Pattern: > followed by newline/whitespace, then the Chinese, then whitespace, then <
    pattern = rf'(>)\s*\n(\s*){re.escape(cn_text)}(\s*)\n(\s*)(<)'
    replacement = lambda m: f'{m.group(1)}\n{m.group(2)}{{t("app.{key}")}}{m.group(3)}\n{m.group(4)}{m.group(5)}'
    new_content = re.sub(pattern, replacement, content)
    if new_content != content:
        new_keys[key] = en
        content = new_content

# 2. Replace mixed JSX content: {expr}Chinese
for cn_text in sorted_cn:
    key, en = cn_map[cn_text]
    pattern = rf'(\}})(\s*){re.escape(cn_text)}(\s*)(?:\n|$)'
    new_content = re.sub(pattern, lambda m, k=key: f'{m.group(1)}{m.group(2)}{{t("app.{k}")}}{m.group(3)}', content)
    if new_content != content:
        new_keys[key] = en
        content = new_content

# 3. Replace placeholder attributes: placeholder="Chinese..."
for cn_text in sorted_cn:
    key, en = cn_map[cn_text]
    # Match placeholder="Chinese text..."
    pattern = rf'(placeholder|title|alt)\s*=\s*"(\s*){re.escape(cn_text)}(\s*)"'
    new_content = re.sub(pattern, lambda m, k=key: f'{m.group(1)}={{t("app.{k}")}}', content)
    if new_content != content:
        new_keys[key] = en
        content = new_content

# 4. Replace remaining string literals: "Chinese" or 'Chinese'
for cn_text in sorted_cn:
    key, en = cn_map[cn_text]
    for quote in ['"', "'"]:
        pattern = rf'(?<![a-zA-Z_.]){quote}{re.escape(cn_text)}{quote}(?!\s*[,)])'
        new_content = re.sub(pattern, lambda m, k=key, q=quote: f't("app.{k}")', content)

# Write result
with open(SRC, 'w') as f:
    f.write(content)

# Update JSON
with open(EN_JSON, 'r') as f:
    en_data = json.load(f)
with open(ZH_JSON, 'r') as f:
    zh_data = json.load(f)

if 'app' not in en_data:
    en_data['app'] = {}
if 'app' not in zh_data:
    zh_data['app'] = {}

added = 0
for key, en in new_keys.items():
    if key not in en_data['app']:
        for cn_text, (k, e) in cn_map.items():
            if k == key and e is not None:
                en_data['app'][key] = en
                zh_data['app'][key] = cn_text
                added += 1
                break

with open(EN_JSON, 'w') as f:
    json.dump(en_data, f, ensure_ascii=False, indent=2)
    f.write('\n')
with open(ZH_JSON, 'w') as f:
    json.dump(zh_data, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f"Final pass: added {added} keys, content length {len(content)}")
PYEOF