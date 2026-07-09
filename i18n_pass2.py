#!/usr/bin/env python3
"""Second pass: handle complex Chinese patterns that first pass missed."""

import re

SRC_FILE = '/workspace/project-management-system/src/app/app/page.tsx'
EN_JSON = '/workspace/project-management-system/src/locales/en.json'
ZH_JSON = '/workspace/project-management-system/src/locales/zh.json'

with open(SRC_FILE, 'r') as f:
    content = f.read()

lines = content.split('\n')
new_lines = []
stats = {'replaced': 0}

# Define complex replacement patterns
# Each: (pattern, replacement, en_key, en_value)
# Use \1, \2 etc for captured groups in replacement

complex_replacements = []

# 1. JSX text mixed with expressions: {expr}Chinese
# Match: {someExpression}ChineseText (in JSX context, i.e. between tags)
# Strategy: match Chinese text that appears after an expression in JSX

# Simple text replacements for patterns not caught by first pass
text_repl = {
    "项目管理系统": ('projectManagementSystem', 'Project Management System'),
    "版本号": ('versionNumber', 'Version'),
    "竖版布局": ('verticalLayout', 'Vertical'),
    "横版布局": ('horizontalLayout', 'Horizontal'),
    "表格视图": ('tableView', 'Table View'),
    "卡片视图": ('cardView', 'Card View'),
    "统计视图": ('statsView', 'Stats View'),
    "数据统计": ('dataStats', 'Statistics'),
    "项目名称 *": ('projectNameRequired', 'Project Name *'),
    "项目名称": ('projectName', 'Project Name'),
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
    "添加成员": ('addMember', 'Add Member'),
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
    "每页显示:": ('perPageColon', 'Per Page:'),
    "高级查询": ('advancedSearch', 'Advanced Search'),
    "高级搜索": ('advancedSearch', 'Advanced Search'),
    "收起查询": ('collapseSearch', 'Collapse Search'),
    "收起搜索": ('collapseSearch', 'Collapse Search'),
    "收起": ('collapse', 'Collapse'),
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
    "经理": ('managerLabel', 'Manager'),
    "延期": ('overdue', 'Overdue'),
    "天": ('days', 'days'),
    "条记录": ('records', 'records'),
    "条": ('items', 'items'),
    "共": ('totalPrefix', 'Total'),
    "页": ('page', 'Page'),
    "第": ('pageOfPrefix', 'Page'),
    "编号": ('number', 'No.'),
    "例如：2024": ('placeholderExampleYear', 'e.g. 2024'),
    "模糊搜索：项目名称、编号、成员等": ('placeholderFuzzySearchProjects', 'Fuzzy search: name, code, members, etc.'),
    "输入物料编码、产品名称、规格型号进行搜索...": ('placeholderSearchProduct', 'Enter material code, product name, specification...'),
    "姓名（选择角色后可从列表选择）": ('placeholderNameAfterRoleSelect', 'Name (select role first to choose from list)'),
    "选择系统用户（可直接输入自定义）": ('selectSystemUserOrCustom', 'Select system user or enter custom'),
    "合同列表": ('contractList', 'Contract List'),
    "登录": ('login', 'Login'),
    "加载中...": ('loading', 'Loading...'),
    "暂无项目": ('noProjects', 'No projects'),
    "暂无订单数据": ('noOrders', 'No orders'),
    "暂无项目成员": ('noProjectMembers', 'No project members'),
    '暂无项目成员，点击"编辑成员"添加': ('noMembersClickEdit', 'No members, click "Edit Members" to add'),
    "全部状态": ('allStatus', 'All Status'),
    "全部": ('all', 'All'),
    "负责人：": ('assigneeColon', 'Assignee:'),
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
    "创建": ('create', 'Create'),
    "导入": ('import', 'Import'),
    "取消": ('cancel', 'Cancel'),
    "选择Excel文件": ('selectExcelFile', 'Select Excel File'),
    "已选择：": ('selectedColon', 'Selected:'),
    "款/票已完结": ('paymentInvoiceComplete', 'Payment/Invoice Complete'),
    "今天是": ('todayIs', 'Today is'),
    "项目编码：": ('projectCodeColon', 'Project Code:'),
    "项目延期": ('projectOverdue', 'Project Overdue'),
    "公司Logo": ('companyLogo', 'Company Logo'),
    "隐藏菜单": ('hideMenu', 'Hide Menu'),
    "显示菜单": ('showMenu', 'Show Menu'),
}

# Build the key-value dict
new_keys_to_add = {}

# Process line by line
for line in lines:
    original = line
    stripped = line.strip()
    
    # Skip pure comment lines
    if stripped.startswith('//'):
        new_lines.append(line)
        continue
    
    if not re.search(r'[\u4e00-\u9fff]', line):
        new_lines.append(line)
        continue
    
    # Remove JSX comments { /* ... */ } from analysis
    code_part = re.sub(r'\{/\*.*?\*/\}', '', line)
    
    # Or if the line is mainly a JSX comment
    if re.match(r'^\s*\{/\*.*\*/\}\s*$', line):
        new_lines.append(line)
        continue
    
    # Remove inline comments after //
    if '//' in code_part:
        code_part = code_part.split('//')[0]
    
    # Skip if Chinese is only in console
    if re.search(r'console\.\w+', code_part):
        before_console = re.split(r'console\.\w+', code_part)[0]
        if not re.search(r'[\u4e00-\u9fff]', before_console):
            new_lines.append(line)
            continue
    
    # Skip if Chinese only inside existing t() calls
    if re.search(r't\(["\'][^"\']*[\u4e00-\u9fff]', code_part):
        new_lines.append(line)
        continue
    
    if not re.search(r'[\u4e00-\u9fff]', code_part):
        new_lines.append(line)
        continue
    
    modified = line
    
    # Replace known Chinese text in JSX context
    for cn_text, (key, en_val) in sorted(text_repl.items(), key=lambda x: len(x[0]), reverse=True):
        if cn_text in modified and cn_text not in ('-', '/'):
            # Record the key for JSON
            if key not in new_keys_to_add:
                new_keys_to_add[key] = en_val
            
            # Pattern 1: In JSX text context: > ... Chinese ... <
            # Handle with or without surrounding whitespace
            modified = re.sub(
                rf'>(\s*){re.escape(cn_text)}(\s*)<',
                lambda m, k=key, sp1=None, sp2=None: f'>{m.group(1)}{{t("app.{k}")}}{m.group(2)}<',
                modified
            )
            
            # Pattern 2: String literal: 'Chinese' or "Chinese"
            modified = re.sub(
                rf'(?<![a-zA-Z_])("{re.escape(cn_text)}"|\'{re.escape(cn_text)}\')',
                lambda m, k=key: f't("app.{k}")',
                modified
            )
            
            # Pattern 3: JSX attribute: placeholder="Chinese" or title="Chinese"
            modified = re.sub(
                rf'((?:placeholder|title|alt)=)["\'](\s*){re.escape(cn_text)}(\s*)["\']',
                lambda m, k=key: f'{m.group(1)}{{t("app.{k}")}}',
                modified
            )
            
            # Pattern 4: Mixed JSX content like {expr}Chinese remaining
            # Handle: Chinese text that appears after } or between expressions
            # e.g., {systemSettings.companyName}项目管理系统
            modified = re.sub(
                rf'(\}}) *{re.escape(cn_text)}(?!\s*{{)',
                lambda m, k=key: f'{m.group(1)}{{t("app.{k}")}}',
                modified
            )
            
            # Pattern 5: Chinese text before a {
            # e.g., 延期{getOverdueDays(project)}天
            modified = re.sub(
                rf'(?<![\w}}]){re.escape(cn_text)}( *{{)',
                lambda m, k=key: f'{{t("app.{k}")}}{m.group(1)}',
                modified
            )
            
            stats['replaced'] += 1
    
    if modified != original:
        stats['replaced'] += 1
    
    new_lines.append(modified)

# Write result
result = '\n'.join(new_lines)
with open(SRC_FILE, 'w') as f:
    f.write(result)

print(f"Second pass: replaced in {stats['replaced']} lines")

# Update JSON files
import json

en_path = '/workspace/project-management-system/src/locales/en.json'
zh_path = '/workspace/project-management-system/src/locales/zh.json'

with open(en_path, 'r') as f:
    en_data = json.load(f)
with open(zh_path, 'r') as f:
    zh_data = json.load(f)

if 'app' not in en_data:
    en_data['app'] = {}
if 'app' not in zh_data:
    zh_data['app'] = {}

added = 0
for key, en_val in new_keys_to_add.items():
    if key not in en_data['app']:
        # Find the corresponding Chinese text
        cn_text = None
        for cn, (k, ev) in text_repl.items():
            if k == key:
                cn_text = cn
                break
        if cn_text:
            en_data['app'][key] = en_val
            zh_data['app'][key] = cn_text
            added += 1

with open(en_path, 'w') as f:
    json.dump(en_data, f, ensure_ascii=False, indent=2)
    f.write('\n')
with open(zh_path, 'w') as f:
    json.dump(zh_data, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f"Added {added} new keys to translation files")
print("Second pass done!")
PYEOF