#!/usr/bin/env python3
"""Third pass: handle standalone Chinese text lines and template literals."""

import re, json

SRC = '/workspace/project-management-system/src/app/app/page.tsx'
EN_JSON = '/workspace/project-management-system/src/locales/en.json'
ZH_JSON = '/workspace/project-management-system/src/locales/zh.json'

with open(SRC, 'r') as f:
    content = f.read()
    lines = content.split('\n')

new_lines = []
new_keys = {}

# Chinese -> key mapping for remaining standalone strings
standalone_cn = {
    "登录": ('login', 'Login'),
    "项目管理系统": ('projectManagementSystem', 'Project Management System'),
    "版本号": ('versionNumber', 'Version'),
    "竖版布局": ('verticalLayout', 'Vertical'),
    "横版布局": ('horizontalLayout', 'Horizontal'),
    "表格视图": ('tableView', 'Table View'),
    "卡片视图": ('cardView', 'Card View'),
    "统计视图": ('statsView', 'Stats View'),
    "数据统计": ('dataStats', 'Statistics'),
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
    "月度": ('month', 'Month'),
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
    "导入": ('importButton', 'Import'),
    "选择Excel文件": ('selectExcelFile', 'Select Excel File'),
    "款/票已完结": ('paymentInvoiceComplete', 'Payment/Invoice Complete'),
    "暂无图片": ('noImage', 'No image'),
    "暂无项目": ('noProjects', 'No projects'),
    "暂无订单数据": ('noOrders', 'No orders'),
    "暂无项目成员": ('noProjectMembers', 'No project members'),
    "暂无项目成员，点击"编辑成员"添加": ('noMembersClickEdit', 'No members, click "Edit Members" to add'),
    "全部状态": ('allStatus', 'All Status'),
    "全部": ('all', 'All'),
    "搜索": ('search', 'Search'),
    "合同列表": ('contractList', 'Contract List'),
}

# Sort by length descending
sorted_cn = sorted(standalone_cn.keys(), key=len, reverse=True)

for i, line in enumerate(lines):
    stripped = line.strip()
    original = line
    
    # Skip comments
    if stripped.startswith('//'):
        new_lines.append(line)
        continue
    
    # Remove JSX block comments
    code_only = re.sub(r'\{/\*.*?\*/\}', '', line)
    if '//' in code_only:
        code_only = code_only.split('//')[0]
    
    if not re.search(r'[\u4e00-\u9fff]', code_only):
        new_lines.append(line)
        continue
    
    # Skip if in console
    if 'console.' in code_only:
        before = re.split(r'console\.\w+', code_only)[0]
        if not re.search(r'[\u4e00-\u9fff]', before):
            new_lines.append(line)
            continue
    
    # Skip if already in t() call
    if re.search(r't\(["\'][^"\']*[\u4e00-\u9fff]', code_only):
        new_lines.append(line)
        continue
    
    modified = line
    
    # Handle lines that are standalone Chinese text (just whitespace + Chinese, no JSX tags)
    # Pattern: line with only whitespace and Chinese characters (no < > { } or other JSX)
    if re.match(r'^\s*[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef\s（）()\-、，：:/\n]+$', code_only) and \
       not re.search(r'[<>{}()\[\]=]', code_only):
        cn_only = code_only.strip()
        if cn_only in standalone_cn:
            key, en = standalone_cn[cn_only]
            new_keys[key] = en
            indent = line[:len(line) - len(line.lstrip())]
            modified = f'{indent}{{t("app.{key}")}}'
    
    # Handle confirm/multi-line strings
    # Pattern: confirm("Chinese text")
    for cn_text, (key, en) in sorted(standalone_cn.items(), key=lambda x: len(x[0]), reverse=True):
        if cn_text in modified:
            # Replace in string context
            modified = modified.replace(
                f'"{cn_text}"', f't("app.{key}")'
            ).replace(
                f"'{cn_text}'", f't("app.{key}")'
            )
            new_keys[key] = en
    
    # Handle template literals
    # Pattern: `Chinese${var}Chinese`
    if '`' in modified and re.search(r'[\u4e00-\u9fff]', modified):
        # Extract template content
        tmpl_match = re.search(r'`([^`]*[\u4e00-\u9fff][^`]*)`', modified)
        if tmpl_match:
            tmpl_content = tmpl_match.group(1)
            # Extract variables
            vars_found = re.findall(r'\$\{([^}]+)\}', tmpl_content)
            # Replace Chinese text with keys
            result = tmpl_content
            for cn_text, (key, en) in sorted(standalone_cn.items(), key=lambda x: len(x[0]), reverse=True):
                if cn_text in result:
                    result = result.replace(cn_text, f'{{{{{{key}}}}}}')  # placeholder
                    new_keys[key] = en
            
            # Replace placeholders back
            for cn_text, (key, en) in sorted(standalone_cn.items(), key=lambda x: len(x[0]), reverse=True):
                result = result.replace(f'{{{{{{{key}}}}}}}', cn_text)  # Nope, wrong approach
            
            # Simpler: just do direct replacement of known strings
            for cn_text, (key, en) in sorted(standalone_cn.items(), key=lambda x: len(x[0]), reverse=True):
                if cn_text in tmpl_content:
                    # Extract the template literal using the full match
                    pass
    
    new_lines.append(modified)

# Write result
result = '\n'.join(new_lines)
with open(SRC, 'w') as f:
    f.write(result)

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
        for cn, (k, e) in standalone_cn.items():
            if k == key:
                en_data['app'][key] = en
                zh_data['app'][key] = cn
                added += 1
                break

with open(EN_JSON, 'w') as f:
    json.dump(en_data, f, ensure_ascii=False, indent=2)
    f.write('\n')
with open(ZH_JSON, 'w') as f:
    json.dump(zh_data, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f"Third pass done. Added {added} keys. Replaced standalone lines.")
PYEOF