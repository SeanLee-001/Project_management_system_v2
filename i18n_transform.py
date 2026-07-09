#!/usr/bin/env python3
"""Transform Chinese strings in page.tsx to t("app.xxx") calls."""

import re, json

SRC_FILE = '/workspace/project-management-system/src/app/app/page.tsx'
EN_JSON = '/workspace/project-management-system/src/locales/en.json'
ZH_JSON = '/workspace/project-management-system/src/locales/zh.json'

# Chinese -> (key, en_translation)
MAPPINGS = [
    # Status labels
    ("已完成", "statusCompleted", "Completed"),
    ("已取消", "statusCancelled", "Cancelled"),
    ("已暂停", "statusPaused", "Paused"),
    ("进行中", "statusActive", "In Progress"),
    ("待办", "statusTodo", "To Do"),
    ("待处理", "statusPending", "Pending"),
    ("审批中", "statusInApproval", "In Approval"),
    # Priority
    ("高", "priorityHigh", "High"),
    ("中", "priorityMedium", "Medium"),
    ("低", "priorityLow", "Low"),
    # Buttons / Actions
    ("编辑", "edit", "Edit"),
    ("删除", "delete", "Delete"),
    ("查看详情", "viewDetails", "View Details"),
    ("添加", "add", "Add"),
    ("创建", "create", "Create"),
    ("保存", "save", "Save"),
    ("取消", "cancel", "Cancel"),
    ("搜索", "search", "Search"),
    ("查询", "query", "Query"),
    ("重置", "reset", "Reset"),
    ("返回", "back", "Back"),
    ("导入", "import", "Import"),
    ("导出", "export", "Export"),
    ("下载", "download", "Download"),
    ("登录", "login", "Login"),
    ("关闭", "close", "Close"),
    ("提交审批", "submitForApproval", "Submit for Approval"),
    ("撤销审批", "revokeApproval", "Revoke Approval"),
    ("催审批", "urgeApproval", "Urge Approval"),
    # Pagination
    ("首页", "firstPage", "First"),
    ("上一页", "previousPage", "Previous"),
    ("下一页", "nextPage", "Next"),
    ("末页", "lastPage", "Last"),
    ("每页显示：", "perPageColon", "Per Page:"),
    # View modes
    ("表格视图", "tableView", "Table View"),
    ("卡片视图", "cardView", "Card View"),
    ("统计视图", "statsView", "Stats View"),
    ("数据统计", "dataStats", "Statistics"),
    ("横版布局", "horizontalLayout", "Horizontal"),
    ("竖版布局", "verticalLayout", "Vertical"),
    # Menu
    ("隐藏菜单", "hideMenu", "Hide Menu"),
    ("显示菜单", "showMenu", "Show Menu"),
    # Project
    ("项目管理", "projectManagement", "Project Management"),
    ("项目管理系统", "projectManagementSystem", "Project Management System"),
    ("项目经理", "projectManager", "Project Manager"),
    ("项目名称", "projectName", "Project Name"),
    ("项目编号", "projectCode", "Project Code"),
    ("项目编码", "projectCode", "Project Code"),
    ("项目描述", "projectDescription", "Description"),
    ("项目状态", "projectStatus", "Status"),
    ("项目总数", "totalProjects", "Total Projects"),
    ("项目成员", "projectMembers", "Project Members"),
    ("项目列表", "projectList", "Project List"),
    ("所有项目", "allProjects", "All Projects"),
    ("进行中项目", "activeProjects", "Active Projects"),
    ("已完成项目", "completedProjects", "Completed Projects"),
    ("已暂停项目", "pausedProjects", "Paused Projects"),
    ("项目延期", "projectOverdue", "Project Overdue"),
    ("项目删除成功", "projectDeleted", "Project deleted successfully"),
    ("暂无项目", "noProjects", "No projects"),
    ("暂无项目成员", "noProjectMembers", "No project members"),
    # Task
    ("任务列表", "taskList", "Task List"),
    ("任务编码", "taskCode", "Task Code"),
    ("任务标题", "taskTitle", "Task Title"),
    ("任务描述", "taskDescription", "Description"),
    ("任务创建成功", "taskCreated", "Task created successfully"),
    ("任务更新成功", "taskUpdated", "Task updated successfully"),
    ("任务删除成功", "taskDeleted", "Task deleted successfully"),
    ("创建任务失败", "taskCreateFailed", "Failed to create task"),
    ("更新任务失败", "taskUpdateFailed", "Failed to update task"),
    ("删除任务失败", "taskDeleteFailed", "Failed to delete task"),
    ("确定要删除这个任务吗", "confirmDeleteTask", "Are you sure you want to delete this task?"),
    # Date
    ("开始日期", "startDate", "Start Date"),
    ("结束日期", "endDate", "End Date"),
    ("实际开始日期", "actualStartDate", "Actual Start Date"),
    ("实际结束日期", "actualEndDate", "Actual End Date"),
    ("计划开始日期", "plannedStartDate", "Planned Start Date"),
    ("计划结束日期", "plannedEndDate", "Planned End Date"),
    ("交付日期", "deliveryDate", "Delivery Date"),
    ("订单日期", "orderDate", "Order Date"),
    ("合同日期", "contractDate", "Contract Date"),
    ("持续时间", "duration", "Duration"),
    # Time
    ("年度", "year", "Year"),
    ("月度", "monthly", "Monthly"),
    # Labels
    ("状态", "status", "Status"),
    ("优先级", "priority", "Priority"),
    ("操作", "actions", "Actions"),
    ("角色", "role", "Role"),
    ("姓名", "name", "Name"),
    ("电话", "phone", "Phone"),
    ("编码", "code", "Code"),
    ("版本", "version", "Version"),
    ("版本号", "versionNumber", "Version"),
    ("客户", "customer", "Customer"),
    ("客户名称", "customerName", "Customer Name"),
    ("客户编码", "customerCode", "Customer Code"),
    ("负责人", "assignee", "Assignee"),
    ("指派人", "assignee", "Assignee"),
    ("可多选", "multiSelect", "Multi-select"),
    ("选择角色", "selectRole", "Select Role"),
    ("选择系统用户", "selectSystemUser", "Select System User"),
    ("可直接输入自定义", "canInputCustom", "Can input custom"),
    # Order
    ("订单号", "orderNumber", "Order Number"),
    ("订单编码", "orderCode", "Order Code"),
    ("订单开始日期", "orderStartDate", "Order Start Date"),
    ("订单结束日期", "orderEndDate", "Order End Date"),
    ("订单数量", "orderQuantity", "Order Quantity"),
    ("订单交付日期", "orderDeliveryDate", "Order Delivery Date"),
    ("暂无订单数据", "noOrders", "No orders"),
    ("未命名订单", "unnamedOrder", "Unnamed Order"),
    # Contract
    ("合同号", "contractNumber", "Contract Number"),
    ("合同编码", "contractCode", "Contract Code"),
    ("合同名称", "contractName", "Contract Name"),
    ("合同列表", "contractList", "Contract List"),
    # Product
    ("物料编码", "materialCode", "Material Code"),
    ("物料名称", "materialName", "Material Name"),
    ("规格型号", "specification", "Specification"),
    ("产品名称", "productName", "Product Name"),
    ("产品图片", "productImage", "Product Image"),
    ("产品大类", "productCategory", "Product Category"),
    # Technical
    ("技术协议", "technicalAgreement", "Technical Agreement"),
    ("技术联系人姓名", "technicalContactName", "Technical Contact Name"),
    ("技术联系人电话", "technicalContactPhone", "Technical Contact Phone"),
    ("技术联系人邮箱", "technicalContactEmail", "Technical Contact Email"),
    # Roles
    ("机械负责人", "roleMechanicalLead", "Mechanical Lead"),
    ("电气负责人", "roleElectricalLead", "Electrical Lead"),
    ("视觉负责人", "roleVisualLead", "Visual Lead"),
    ("软件负责人", "roleSoftwareLead", "Software Lead"),
    ("算法负责人", "roleAlgorithmLead", "Algorithm Lead"),
    ("现场项目经理", "roleFieldProjectLead", "Field Project Lead"),
    ("采购", "roleProcurement", "Procurement"),
    ("计划", "rolePlanning", "Planning"),
    ("生产", "roleProduction", "Production"),
    ("质量", "roleQuality", "Quality"),
    ("商务", "roleBusiness", "Business"),
    ("安全", "roleSafety", "Safety"),
    ("安全负责人", "roleSafetyLead", "Safety Lead"),
    # User
    ("系统管理员", "systemAdmin", "System Admin"),
    ("管理员", "admin", "Admin"),
    ("用户", "user", "User"),
    ("项目成员", "projectMember", "Project Member"),
    # Status filters
    ("全部", "all", "All"),
    ("全部状态", "allStatus", "All Status"),
    # Messages
    ("加载中", "loading", "Loading..."),
    ("未命名", "unnamed", "Unnamed"),
    ("未知错误", "unknownError", "Unknown error"),
    ("失败详情", "failureDetails", "Failure Details"),
    ("无电话", "noPhone", "No phone"),
    ("暂无图片", "noImage", "No image"),
    ("自动生成", "autoGenerated", "Auto-generated"),
    ("自动填充", "autoFill", "Auto-filled"),
    ("自动计算", "autoCalculate", "Auto-calculated"),
    ("详细信息", "details", "Details"),
    # Operations / Alerts
    ("创建失败", "createFailed", "Create failed"),
    ("创建项目失败", "createProjectFailed", "Failed to create project"),
    ("更新失败", "updateFailed", "Update failed"),
    ("更新项目失败", "updateProjectFailed", "Failed to update project"),
    ("删除失败", "deleteFailed", "Delete failed"),
    ("删除项目失败", "deleteProjectFailed", "Failed to delete project"),
    ("提交审批失败", "submitApprovalFailed", "Failed to submit for approval"),
    ("撤销审批失败", "revokeApprovalFailed", "Failed to revoke approval"),
    ("发送提醒失败", "sendReminderFailed", "Failed to send reminder"),
    ("导入失败", "importFailed", "Import failed"),
    ("导出失败", "exportFailed", "Export failed"),
    ("下载模板", "downloadTemplate", "Download Template"),
    ("下载模板失败", "downloadTemplateFailed", "Failed to download template"),
    ("确定要删除这个项目吗", "confirmDeleteProject", "Are you sure you want to delete this project?"),
    ("请稍后重试", "pleaseRetryLater", "Please try again later"),
    ("请先选择一个项目", "pleaseSelectProject", "Please select a project first"),
    ("请登录以访问系统", "pleaseLoginToAccess", "Please login to access the system"),
    ("请输入项目名称", "pleaseEnterProjectName", "Please enter project name"),
    ("请输入项目编号", "pleaseEnterProjectCode", "Please enter project code"),
    ("请选择要导入的文件", "pleaseSelectFileToImport", "Please select a file to import"),
    ("修改申请已提交", "editRequestSubmitted", "Edit request submitted"),
    ("等待审批", "pendingApproval", "Pending approval"),
    ("没有任何变更", "noChanges", "No changes"),
    ("无需提交审批", "noApprovalNeeded", "No approval needed"),
    ("款/票已完结", "paymentInvoicesComplete", "Payment/Invoices Complete"),
    # Placeholders
    ("输入姓名", "placeholderEnterName", "Enter name"),
    ("输入客户名称", "placeholderEnterCustomerName", "Enter customer name"),
    ("输入客户编码", "placeholderEnterCustomerCode", "Enter customer code"),
    ("输入项目名称", "placeholderEnterProjectName", "Enter project name"),
    ("输入项目编号", "placeholderEnterProjectCode", "Enter project code"),
    ("选择角色后可从列表选择", "placeholderSelectRoleThenChoose", "Select role then choose from list"),
    ("选择客户后自动填充", "placeholderAutoFillAfterSelectCustomer", "Auto-filled after selecting customer"),
    ("选择合同后自动填充", "placeholderAutoFillAfterSelectContract", "Auto-filled after selecting contract"),
    ("选择订单后自动填充", "placeholderAutoFillAfterSelectOrder", "Auto-filled after selecting order"),
    ("输入物料编码", "placeholderEnterMaterialCode", "Enter material code"),
    ("输入物料编码后自动填充", "placeholderAutoFillAfterMaterialCode", "Auto-filled after entering material code"),
    ("选择Excel文件", "selectExcelFile", "Select Excel File"),
    # Other UI
    ("公司Logo", "companyLogo", "Company Logo"),
    ("编辑成员", "editMembers", "Edit Members"),
    ("添加成员", "addMember", "Add Member"),
    ("高级查询", "advancedSearch", "Advanced Search"),
    ("高级搜索", "advancedSearch", "Advanced Search"),
    ("收起查询", "collapseSearch", "Collapse Search"),
    ("收起搜索", "collapseSearch", "Collapse Search"),
    ("收起", "collapse", "Collapse"),
    ("导出Excel", "exportExcel", "Export Excel"),
    ("导入Excel", "importExcel", "Import Excel"),
    # Months
    ("1月", "month1", "January"),
    ("2月", "month2", "February"),
    ("3月", "month3", "March"),
    ("4月", "month4", "April"),
    ("5月", "month5", "May"),
    ("6月", "month6", "June"),
    ("7月", "month7", "July"),
    ("8月", "month8", "August"),
    ("9月", "month9", "September"),
    ("10月", "month10", "October"),
    ("11月", "month11", "November"),
    ("12月", "month12", "December"),
    # Per-page
    ("10 条", "tenItems", "10 items"),
    ("20 条", "twentyItems", "20 items"),
    ("50 条", "fiftyItems", "50 items"),
    ("100 条", "hundredItems", "100 items"),
    # Misc
    ("例如", "example", "E.g."),
    ("经理", "manager", "Manager"),
    ("延期", "overdue", "Overdue"),
    ("今天", "today", "Today"),
    ("年月日", "dateFormat", "YYYY/MM/DD"),
]

# Remove duplicates (keep first)
seen = {}
unique_mappings = []
for cn, key, en in MAPPINGS:
    if cn not in seen:
        seen[cn] = key
        unique_mappings.append((cn, key, en))
MAPPINGS = unique_mappings

# Sort by length descending
MAPPINGS.sort(key=lambda x: len(x[0]), reverse=True)

print(f"Total unique mappings: {len(MAPPINGS)}")

# Read source
with open(SRC_FILE, 'r', encoding='utf-8') as f:
    content = f.read()

# Backup
with open(SRC_FILE + '.bak', 'w', encoding='utf-8') as f:
    f.write(content)

# Split into lines for processing
lines = content.split('\n')
new_lines = []
stats = {'replaced_str': 0, 'replaced_attr': 0, 'replaced_jsx': 0, 'skipped': 0}

for line in lines:
    original = line
    stripped = line.strip()
    
    # Skip pure comment lines
    if stripped.startswith('//'):
        new_lines.append(line)
        continue
    
    # Skip if no Chinese at all
    if not re.search(r'[\u4e00-\u9fff]', line):
        new_lines.append(line)
        continue
    
    # Split comment from code
    code_part = line
    comment_suffix = ''
    if '//' in line:
        # Check if // is inside a string
        in_string = False
        for i, ch in enumerate(line):
            if ch in "\"'`" and (i == 0 or line[i-1] != '\\'):
                in_string = not in_string
            elif ch == '/' and i+1 < len(line) and line[i+1] == '/' and not in_string:
                code_part = line[:i]
                comment_suffix = line[i:]
                break
    
    # Skip if Chinese only in console call
    if re.search(r'console\.\w+', code_part):
        before_console = re.split(r'console\.\w+', code_part)[0]
        if not re.search(r'[\u4e00-\u9fff]', before_console):
            new_lines.append(line)
            stats['skipped'] += 1
            continue
    
    # Skip if Chinese only inside existing t() call
    if re.search(r't\s*\(\s*["\']', code_part):
        # Check if Chinese is only inside t() string
        t_strings = re.findall(r't\s*\(\s*["\']([^"\']*[\u4e00-\u9fff][^"\']*)["\']', code_part)
        if t_strings:
            # Remove the t() strings from code_part and check for remaining Chinese
            temp = code_part
            for ts in t_strings:
                temp = temp.replace(f't("{ts}")', '').replace(f"t('{ts}')", '')
            if not re.search(r'[\u4e00-\u9fff]', temp):
                new_lines.append(line)
                stats['skipped'] += 1
                continue
    
    modified = code_part
    
    # Apply replacements
    for cn, key, en in MAPPINGS:
        if cn not in modified:
            continue
        
        # Replace in JSX attribute values: attr="Chinese" or attr='Chinese'
        # Pattern captures full attribute, replace with attr={t("app.xxx")}
        def make_attr_replacer(cn_text, key_name):
            return lambda m: f'{m.group(1)}={{t("app.{key_name}")}}'
        
        modified = re.sub(
            rf'(title|placeholder|alt)\s*=\s*["\'][ ]*{re.escape(cn)}[ ]*["\']',
            make_attr_replacer(cn, key),
            modified
        )
        
        # Replace in string literals: 'Chinese text' or "Chinese text"
        # Only replace standalone strings, not inside t() calls
        modified = re.sub(
            rf'(?<!\w)(["\']){re.escape(cn)}\1',
            lambda m, k=key: f't("app.{k}")',
            modified
        )
        
        # Replace JSX text: >Chinese text< (with optional whitespace)
        modified = re.sub(
            rf'>\s*{re.escape(cn)}\s*<',
            lambda m, k=key: f'>{{t("app.{k}")}}<',
            modified
        )
    
    # Put back comment if any
    new_line = modified + comment_suffix if comment_suffix else modified
    if new_line != original:
        stats['replaced_str'] += 1
    
    new_lines.append(new_line)

# Write result
result = '\n'.join(new_lines)
with open(SRC_FILE, 'w', encoding='utf-8') as f:
    f.write(result)

print(f"Stats: {stats}")

# Generate JSON updates
with open(EN_JSON, 'r', encoding='utf-8') as f:
    en_data = json.load(f)
with open(ZH_JSON, 'r', encoding='utf-8') as f:
    zh_data = json.load(f)

if 'app' not in en_data:
    en_data['app'] = {}
if 'app' not in zh_data:
    zh_data['app'] = {}

new_count = 0
for cn, key, en in MAPPINGS:
    if key not in en_data['app']:
        en_data['app'][key] = en
        zh_data['app'][key] = cn
        new_count += 1

with open(EN_JSON, 'w', encoding='utf-8') as f:
    json.dump(en_data, f, ensure_ascii=False, indent=2)
    f.write('\n')

with open(ZH_JSON, 'w', encoding='utf-8') as f:
    json.dump(zh_data, f, ensure_ascii=False, indent=2)
    f.write('\n')

print(f"Added {new_count} new keys to translation files")
print("Done!")
PYEOF