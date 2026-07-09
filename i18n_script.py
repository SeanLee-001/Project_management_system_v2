#!/usr/bin/env python3
"""Targeted i18n replacement for DeliveryManagement.tsx"""
import re, json, sys

with open('/workspace/project-management-system/src/components/DeliveryManagement.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

with open('/workspace/project-management-system/src/locales/en.json', 'r', encoding='utf-8') as f:
    en_data = json.load(f)
with open('/workspace/project-management-system/src/locales/zh.json', 'r', encoding='utf-8') as f:
    zh_data = json.load(f)

# ====== TRANSLATION MAPPING (longest first) ======
# (key, english, chinese)
MAP = [
    # --- Long compound strings (must be first) ---
    ("scanShipDistPlaceholder", "Scan or enter shipment/distribution number for fuzzy search...", "扫描或输入发货单号/配送单号模糊查询..."),
    ("scanShipPlaceholder", "Scan or enter shipment/delivery note number for fuzzy search...", "扫描或输入发货单号/送货单号模糊查询..."),
    ("searchPlaceholder", "Search delivery note number, supplier, company...", "搜索送货单号、供应商、公司..."),
    ("deliveryNoteHelpText", "Receiving company name is synced with Customer Management. Contact, phone, and address are for delivery note use only, can be edited separately.", "收货公司名称与「客户管理」同步匹配。联系人、电话、地址仅供送货单使用，可单独编辑。"),
    ("productSearchPlaceholder", "Enter product code, name, spec, model to search...", "输入产品编码、名称、规格、型号进行搜索..."),
    ("keywordSearchPlaceholder", "Enter keyword to search products...", "输入关键字搜索产品..."),
    ("purchaseOrderPlaceholder", "Enter purchase order number", "输入采购订单号"),
    
    ("loadTestData", "Load 10 test data sets (4 tables)", "加载 10 组测试数据（4 表）"),
    ("uploadReceiptLabel", "Upload Receipt (PDF and Images supported)", "上传回单（支持PDF和图片）"),
    ("noShipmentOrders", "No shipment orders, will be auto-generated after creating delivery note", "暂无发货单，创建送货单后将自动生成"),
    ("noDistributionOrders", "No distribution orders, will be auto-generated after shipment confirmation", "暂无配送单，发货确认后将自动创建"),
    ("noLabelsGenerate", "No labels, please generate from delivery notes", "暂无标签，请从送货单生成"),
    ("allLabelsGenerated", "All delivery notes have labels", "所有送货单已生成标签"),
    ("noSupplierData", "No supplier data", "暂无供应商数据"),
    ("noCompanyData", "No company data", "暂无收货公司数据"),
    
    ("delayedShipmentHours", "Shipment delayed {hours}h", "发货延期"),
    ("delayedDistributionHours", "Distribution delayed {hours}h", "配送延期"),
    
    # --- Modal/action titles ---
    ("confirmDeliveryUploadReceipt", "Confirm Delivery - Upload Receipt", "确认送达 - 上传回单"),
    ("cancelShipmentTitle", "Cancel Shipment", "取消发货"),
    ("cancelDistributionTitle", "Cancel Distribution", "取消配送"),
    ("viewReceiptTitle", "View Receipt", "回单查看"),
    ("noReceiptInfo", "No receipt information", "暂无回单信息"),
    ("operationRestricted", "Operation Restricted", "操作受限"),
    ("gotIt", "Got it", "我知道了"),
    ("receiptFile", "Receipt File", "回单文件"),
    ("deliveryNotePreview", "Delivery Note Preview", "送货单预览"),
    ("materialLabelPreview", "Material Label Preview", "物料标签预览"),
    ("editMaterialLabel", "Edit Material Label", "编辑物料标签"),
    ("newMaterialLabel", "New Material Label", "新增物料标签"),
    ("printLabelsTitle", "Material Label Print", "物料标签打印"),
    
    # --- Delivery note print content ---
    ("deliveryNoteTitlePrint", "D E L I V E R Y   N O T E", "送 货 单"),
    ("receivingCompanyLabel", "Receiving Company", "收货公司"),
    ("receivingAddressLabel", "Receiving Address", "收货地址"),
    ("receiverLabel", "Receiver", "收货人"),
    ("receiverPhoneLabel", "Receiver Phone", "收货电话"),
    ("deliveryDateLabel", "Delivery Date", "送货日期"),
    ("remarksLabel", "Remarks", "备注"),
    ("delivererSignature", "Deliverer Signature:", "送货人签名:"),
    ("receiverSignature", "Receiver Signature:", "收货人签名:"),
    ("warehouseKeeperSignature", "Warehouse Keeper Signature:", "仓管签名:"),
    ("remarksColon", "Remarks:", "备注:"),
    
    # --- Status labels ---
    ("pendingShipment", "Pending Shipment", "待发货"),
    ("inTransit", "In Transit", "配送中"),
    ("deliveredStatus", "Delivered", "已送达"),
    ("completedStatus", "Completed", "已完成"),
    ("cancelledStatus", "Cancelled", "已取消"),
    ("shippedStatus", "Shipped", "已发货"),
    ("distributionFailedStatus", "Distribution Failed", "配送失败"),
    ("pendingDistributionStatus", "Pending Distribution", "待配送"),
    
    # --- Distribution types ---
    ("logisticsDelivery", "Logistics", "物流配送"),
    ("expressDelivery", "Express Delivery", "快递配送"),
    ("companyDeliveryType", "Company Delivery", "公司配送"),
    
    # --- Tab labels ---
    ("deliveryDashboardTab", "Delivery Dashboard", "送货看板"),
    ("deliveryNoteTab", "Delivery Note", "送货单"),
    ("shipmentTab", "Shipment", "发货"),
    ("distributionTab", "Distribution", "配送"),
    ("materialLabelTab", "Material Label", "物料标签"),
    ("basicDataTab", "Basic Data", "基础资料"),
    
    # --- Dashboard stats (sub prop) ---
    ("totalDeliveryNotes", "Total Delivery Notes", "送货单总数"),
    ("totalDeliveryItems", "Total Delivery Items", "送货总项次"),
    ("totalDeliveryQuantity", "Total Delivery Quantity", "送货总数量"),
    ("pending", "Pending", "待处理"),
    ("deliveryNoteStatusDistribution", "Delivery Note Status Distribution", "送货单状态分布"),
    ("recent7DaysTrend", "Recent 7 Days Trend", "近7天送货趋势"),
    ("recent30DaysQtyTrend", "Recent 30 Days Quantity Trend", "近30天送货数量趋势"),
    ("labelDistBySupplier", "Label Distribution by Supplier", "物料标签按供应商分布"),
    ("supplierDeliveryRanking", "Supplier Delivery Ranking", "供应商送货排行"),
    ("companyDeliveryRanking", "Company Delivery Ranking", "收货公司送货排行"),
    ("recentDeliveryRecords", "Recent Delivery Records", "最近送货记录"),
    ("recentDeliveryList", "Recent Delivery List", "最近送货单列表"),
    ("delayWarning", "Delay Warning", "延期预警"),
    ("distributionModeStats", "Distribution Mode Stats", "配送方式统计"),
    ("deliveryDelayStats", "Delivery/Distribution Delay Stats", "送货/配送延期统计"),
    ("onTimeShipment", "On-time Shipment", "按时发货"),
    ("onTimeDistribution", "On-time Distribution", "按时配送"),
    ("noDistributionData", "No distribution data", "暂无配送数据"),
    ("noDeliveryRecord", "No delivery records", "暂无送货记录"),
    ("thisMonthDeliveryNotes", "This Month Delivery Notes", "本月送货单"),
    ("thisMonthDeliveryQty", "This Month Delivery Quantity", "本月送货数量"),
    
    # --- Dashboard chart labels ---
    ("deliveryNoteCount", "Delivery Notes", "送货单数"),
    ("materialItems", "Material Items", "物料项次"),
    ("deliveryQuantity", "Delivery Quantity", "送货数量"),
    
    # --- Shipment stats cards ---
    ("shipmentCompletedCancelled", "Completed/Cancelled", "已完成/取消"),
    
    # --- Buttons ---
    ("addDeliveryNote", "Add Delivery Note", "新增送货单"),
    ("addSupplier", "Add Supplier", "新增供应商"),
    ("addCompany", "Add Company", "新增收货公司"),
    ("addLabel", "Add Label", "新增标签"),
    ("editSupplier", "Edit Supplier", "编辑供应商"),
    ("editCompany", "Edit Company", "编辑收货公司"),
    ("editDeliveryNote", "Edit Delivery Note", "编辑送货单"),
    ("newDeliveryNote", "New Delivery Note", "新增送货单"),
    ("confirmCancel", "Confirm Cancel", "确认取消"),
    ("confirmShipment", "Confirm Shipment", "确认发货"),
    ("cancelShipmentBtn", "Cancel Shipment", "取消发货"),
    ("cancelDistributionBtn", "Cancel Distribution", "取消配送"),
    ("redistribute", "Re-distribute", "重新配送"),
    ("distributionComplete", "Distribution Complete", "配送完成"),
    ("distributionFailedBtn", "Distribution Failed", "配送失败"),
    ("generateFromDeliveryNote", "Generate from Delivery Note", "从送货单生成"),
    ("clearAll", "Clear All", "清空所有"),
    ("exportExcel", "Export Excel", "导出Excel"),
    ("advancedSearch", "Advanced Search", "高级查询"),
    ("selectAll", "Select All", "全选"),
    ("clearSelection", "Clear Selection", "清除选择"),
    ("confirmAdd", "Confirm Add", "确认添加"),
    ("generateLabels", "Generate Labels", "生成标签"),
    ("generateTime", "Generated Time", "生成时间"),
    ("shippedBtn", "Mark Delivered", "已送达"),
    ("distributeBtn", "Distribute", "配送"),
    ("companyBtn", "Company", "公司"),
    
    # --- Common actions ---
    ("save", "Save", "保存"),
    ("cancel", "Cancel", "取消"),
    ("delete", "Delete", "删除"),
    ("edit", "Edit", "编辑"),
    ("confirm", "Confirm", "确认"),
    ("reset", "Reset", "重置"),
    ("print", "Print", "打印"),
    ("close", "Close", "关闭"),
    ("view", "View", "查看"),
    ("back", "Back", "返回"),
    ("download", "Download", "下载"),
    ("open", "Open", "打开"),
    ("export", "Export", "导出"),
    ("upload", "Upload", "上传"),
    
    # --- Table headers ---
    ("serialNumber", "#", "序号"),
    ("materialCodeHeader", "Material Code", "物料编码"),
    ("materialNameHeader", "Material Name", "物料名称"),
    ("specificationHeader", "Specification", "规格"),
    ("quantityHeader", "Quantity", "数量"),
    ("unitHeader", "Unit", "单位"),
    ("statusHeader", "Status", "状态"),
    ("actionsHeader", "Actions", "操作"),
    ("deliveryNoteNumberHeader", "Delivery Note No.", "送货单号"),
    ("supplierHeader", "Supplier", "供应商"),
    ("supplierNameHeader", "Supplier Name", "供应商名称"),
    ("companyNameHeader", "Company Name", "公司名称"),
    ("itemCountHeader", "Items", "项次"),
    ("receiptHeader", "Receipt", "回单"),
    ("shipmentNumberHeader", "Shipment No.", "发货单号"),
    ("shipTimeHeader", "Ship Time", "发货时间"),
    ("cancelReasonHeader", "Cancel Reason", "取消原因"),
    ("distributionNumberHeader", "Distribution No.", "配送单号"),
    ("distributionTypeHeader", "Distribution Type", "配送方式"),
    ("distributeTimeHeader", "Distribution Time", "配送时间"),
    ("distributionInfoHeader", "Distribution Info", "配送信息"),
    ("deliveryDateHeader", "Delivery Date", "送货日期"),
    ("labelCodeHeader", "Label Code", "标签编号"),
    ("englishNameHeader", "English Name", "英文名称"),
    ("shortNameHeader", "Abbreviation", "缩写"),
    ("contactHeader", "Contact", "联系人"),
    ("phoneHeader", "Phone", "电话"),
    ("addressHeader", "Address", "地址"),
    ("customerCodeHeader", "Customer Code", "客户编号"),
    ("logoHeader", "Logo", "Logo"),
    ("projectNameHeader", "Project Name", "项目名称"),
    ("specificationModelHeader", "Specification Model", "规格型号"),
    
    # --- Form field labels ---
    ("driverNameLabel", "Driver Name", "司机姓名"),
    ("driverIdLabel", "Driver ID Number", "司机身份证号"),
    ("driverPhoneLabel", "Driver Phone", "司机手机号"),
    ("logisticsCompanyLabel", "Logistics Company", "物流公司"),
    ("logisticsCompanyNameLabel", "Logistics Company Name", "物流公司名称"),
    ("logisticsNumberLabel", "Logistics Number", "物流单号"),
    ("expressCompanyLabel", "Express Company", "快递公司"),
    ("expressCompanyNameLabel", "Express Company Name", "快递公司名称"),
    ("expressNumberLabel", "Express Number", "快递单号"),
    ("idNumberLabel", "ID Number", "身份证"),
    ("phoneNumberLabel", "Phone", "手机号"),
    ("companyAbbreviation", "Company Abbreviation", "公司缩写"),
    ("purchaseOrderLabel", "Purchase Order", "采购订单"),
    ("receiveDateLabel", "Receive Date", "来料日期"),
    ("defaultQuantityLabel", "Default Qty", "默认数量"),
    ("defaultRemarksLabel", "Default Remarks", "默认备注"),
    
    # --- Placeholders ---
    ("selectSupplier", "Please select supplier", "请选择供应商"),
    ("selectCompany", "Please select company", "请选择收货公司"),
    ("enterCancelReason", "Please enter cancel reason", "请输入取消原因"),
    ("enterCancelShipmentReason", "Please enter cancel shipment reason", "请输入取消发货的原因"),
    ("enterCancelDistReason", "Please enter cancel distribution reason", "请输入取消配送的原因"),
    ("enterLogisticsCompany", "Please enter logistics company name", "请输入物流公司名称"),
    ("enterLogisticsNumber", "Please enter logistics number", "请输入物流单号"),
    ("enterDriverName", "Please enter driver name", "请输入司机姓名"),
    ("enterExpressCompany", "Please enter express company name", "请输入快递公司名称"),
    ("enterExpressNumber", "Please enter express number", "请输入快递单号"),
    ("enterSupplierName", "Please enter supplier name", "请输入供应商名称"),
    ("enterEnglishName", "Please enter English name", "请输入英文名称"),
    ("enterShortName", "Please enter abbreviation", "请输入缩写"),
    ("enterContact", "Please enter contact", "请输入联系人"),
    ("enterPhone", "Please enter phone", "请输入电话"),
    ("enterAddress", "Please enter address", "请输入地址"),
    ("enterCompanyName", "Please enter company name", "请输入公司名称"),
    ("forDeliveryNoteOnly", "For delivery note only", "仅供送货单使用"),
    ("matchFromCustomer", "Match from customer management", "从客户管理匹配"),
    ("autoGenerated", "Auto-generated", "自动生成"),
    ("autoFillAfterCode", "Auto-filled after selecting material code", "选择物料编码后自动带出"),
    ("optional", "Optional", "可选"),
    ("allStatus", "All Status", "全部状态"),
    ("all", "All", "全部"),
    ("failedReasonPlaceholder", "Failure Reason", "失败原因"),
    ("idNumberPlaceholder", "ID Number", "身份证号"),
    ("phonePlaceholder", "Phone Number", "手机号"),
    ("supplierPlaceholder", "Supplier Name", "供应商名称"),
    ("companyPlaceholder", "Company Name", "收货公司名称"),
    ("deliveryNoteNumberPlaceholder", "Delivery Note No.", "送货单号"),
    ("shipmentNumberPlaceholder", "Shipment No.", "发货单号"),
    ("receivingCompanyPlaceholder", "Receiving Company", "收货公司"),
    
    # --- Misc ---
    ("supplierColon", "Supplier:", "供应商:"),
    ("purchaseOrderColon", "Purchase Order:", "采购订单:"),
    ("materialCodeColon", "Material Code:", "物料编码:"),
    ("materialNameColon", "Material Name:", "物料名称:"),
    ("qtyUnitColon", "Qty/Unit:", "数量/单位:"),
    ("receiveDateColon", "Receive Date:", "来料日期:"),
    ("shipmentOperatorLabel", "Ship Operator:", "发货员:"),
    ("createTimeLabel", "Created:", "创建时间:"),
    ("cancelReasonLabel", "Cancel Reason:", "取消原因:"),
    ("deliveryDetailLabel", "Delivery Detail:", "送货明细:"),
    ("distributionTypeLabel", "Distribution Type:", "配送方式:"),
    ("logisticsCompanyLabel2", "Logistics Company:", "物流公司:"),
    ("logisticsNumberLabel2", "Logistics Number:", "物流单号:"),
    ("driverLabel", "Driver:", "司机:"),
    ("expressCompanyLabel2", "Express Company:", "快递公司:"),
    ("expressNumberLabel2", "Express Number:", "快递单号:"),
    ("idNumberLabel2", "ID Number:", "身份证:"),
    ("phoneNumberLabel2", "Phone:", "手机号:"),
    ("failureHistoryLabel", "Failure/Cancel History:", "历史失败/取消记录:"),
    ("deliveryManagementTitle", "Delivery Management", "送货管理"),
    
    # --- Pagination ---
    ("perPage", "Per Page:", "每页："),
    ("firstPage", "First", "首页"),
    ("prevPage", "Previous", "上一页"),
    ("nextPage", "Next", "下一页"),
    ("lastPage", "Last", "末页"),
    ("itemsUnit", "items", "条"),
    
    # --- Messages ---
    ("saveSuccess", "Saved successfully", "保存成功"),
    ("deleteSuccess", "Deleted successfully", "删除成功"),
    ("supplierUpdateSuccess", "Supplier updated successfully", "供应商更新成功"),
    ("supplierAddSuccess", "Supplier added successfully", "供应商添加成功"),
    ("companyUpdateSuccess", "Company updated successfully", "收货公司更新成功"),
    ("companyAddSuccess", "Company added successfully", "收货公司添加成功"),
    ("labelUpdateSuccess", "Label updated successfully", "标签更新成功"),
    ("labelCreateSuccess", "Material label created successfully", "物料标签创建成功"),
    ("receiptUploadSuccess", "Receipt uploaded successfully", "回单上传成功"),
    ("shipmentConfirmSuccess", "Shipment confirmed successfully", "发货确认成功"),
    ("shipmentConfirmAndDistCreated", "Shipment confirmed, distribution automatically created", "发货确认成功，已自动创建配送单"),
    ("distributionConfirmSuccess", "Distribution confirmed, status updated to in transit", "配送确认成功，状态已更新为配送中"),
    ("distributionCompleteSuccess", "Distribution completed, status updated to delivered", "配送完成，状态已更新为已送达"),
    ("markedAsDistributionFailed", "Marked as distribution failed", "已标记为配送失败"),
    ("markedAsCompleted", "Marked as completed", "已标记为已完成"),
    ("markedAsCancelled", "Marked as cancelled", "已标记为取消"),
    ("redistributeSuccess", "Re-distribution initiated", "已重新发起配送"),
    ("cancelledShipmentRestored", "Shipment cancelled, returned to pending ship", "已取消发货，发货单退回待发货状态"),
    ("cancelledDistRestored", "Distribution cancelled, note returned to shipment stage", "已取消配送，送货单退回到发货环节"),
    
    ("pleaseAddSupplierFirst", "Please add supplier first", "请先添加供应商"),
    ("pleaseAddCompanyFirst", "Please add receiving company first", "请先添加收货公司"),
    ("noProductsInManagement", "No products in product management, please add first", "产品管理中暂无产品，请先在产品管理中添加"),
    ("pleaseFillSupplierAndCode", "Please fill in supplier and material code", "请填写供应商和物料编码"),
    ("pleaseSelectLabelsToPrint", "Please select labels to print first", "请先选择要打印的标签"),
    ("pleaseAddDeliveryProducts", "Please add delivery products", "请添加送货产品"),
    ("deliveryDateExceeds24h", "Delivery date exceeds 24h from now, cannot ship", "送货日期超过当前时间24小时，不允许发货"),
    ("completedNoteCannotEdit", "Completed delivery notes cannot be modified", "已完成的送货单不允许修改"),
    ("inTransitNoteCannotEdit", "Delivery notes in transit cannot be modified", "配送中的送货单不允许修改"),
    ("inShipmentDistCannotEdit", "Delivery note is in shipment/distribution, cannot modify", "该送货单正在发货/配送中，不允许修改"),
    ("completedNoteCannotDelete", "Completed delivery notes cannot be deleted", "已完成的送货单不允许删除，送货单流程已结束"),
    ("inTransitNoteCannotDelete", "Delivery notes in transit cannot be deleted, cancel distribution first", "配送中的送货单不允许删除，请先取消配送后再操作"),
    ("deliveryNoteNoProducts", "This delivery note has no products", "该送货单没有产品"),
    ("allProductsHaveLabels", "All products already have labels", "该送货单的所有产品已生成标签"),
    ("noNoteToGenerateLabels", "No delivery notes available for label generation", "没有可生成标签的送货单"),
    ("deliveryNoteNotFound", "Delivery note not found", "未找到送货单"),
    ("noMatchProduct", "No matching products found", "未找到匹配产品"),
    ("noMatchProducts", "No matching products found", "未找到匹配的产品"),
    ("allProductsAdded", "All products have been added", "所有产品已添加"),
    ("exportFailed", "Export failed", "导出失败"),
    ("confirmDeleteSupplier", "Are you sure you want to delete this supplier?", "确定要删除这个供应商吗?"),
    ("confirmDeleteCompany", "Are you sure you want to delete this company?", "确定要删除这个收货公司吗?"),
    ("confirmDeleteDeliveryNote", "Are you sure you want to delete this delivery note?", "确定要删除此送货单吗？"),
    ("confirmDeleteLabel", "Are you sure you want to delete this label?", "确定要删除此标签吗？"),
    ("confirmDeleteAllLabels", "Are you sure you want to delete all labels?", "确定要删除所有标签吗？"),
    
    # --- Short common words (place last) ---
    ("unknown", "Unknown", "未知"),
    ("noData", "No data", "暂无数据"),
    ("itemsUnitShort", " items", " 条"),
]

# Sort by length (longest first)
MAP.sort(key=lambda x: -len(x[2]))

print(f"Total mapping entries: {len(MAP)}")

# ====== CONTEXT-AWARE REPLACEMENT ======
# We process the file in passes, each handling a specific context

# Pre-compute a set of Chinese strings to avoid duplicate work
used_keys = set()
replaced_count = 0

# Helper function to apply replacement with count tracking
def apply_jsx_text(content, zh, key):
    """Replace Chinese text between JSX tags: >中文< → >{t("delivery.KEY")}<"""
    global replaced_count
    pattern = re.compile(
        r'(>)\s*(' + re.escape(zh) + r')\s*(<)',
        re.UNICODE
    )
    new_content, count = pattern.subn(
        r'\1{t("delivery.' + key + r'")}\3',
        content
    )
    replaced_count += count
    return new_content

def apply_jsx_attr(content, zh, key):
    """Replace Chinese in JSX attributes: attr="中文" → attr={t("delivery.KEY")}"""
    global replaced_count
    pattern = re.compile(
        r'(\w+)=(")' + re.escape(zh) + r'(")',
        re.UNICODE
    )
    new_content, count = pattern.subn(
        r'\1={t("delivery.' + key + r'")}',
        content
    )
    replaced_count += count
    return new_content

def apply_code_string(content, zh, key):
    """Replace Chinese in code-level string literals: "中文" → t("delivery.KEY")
    Only match outside of JSX tags and not inside existing t() calls."""
    global replaced_count
    # Match "Chinese" that is not preceded by t( and not part of JSX attribute
    pattern = re.compile(
        r'(?<![.\w(])"(' + re.escape(zh) + r')"(?![.\w)])',
        re.UNICODE
    )
    new_content, count = pattern.subn(
        r't("delivery.' + key + r'")',
        content
    )
    replaced_count += count
    return new_content

def apply_standalone(content, zh, key):
    """Replace standalone Chinese text (not in JSX markers)"""
    global replaced_count
    if zh not in content:
        return content
    # Count partial occurrences for reference
    return content

# ====== EXECUTION ======
new_content = content

# Skip lines that are module-level constants (before first function)
# We identify module-level area as everything before "function DeliveryNoteContent"
module_level_end = new_content.find("function DeliveryNoteContent")
module_part = new_content[:module_level_end]
component_part = new_content[module_level_end:]

# In module-level part, DON'T replace Chinese in STATUS_MAP, STATUS_COLORS constants
# But DO replace Chinese in comments and type annotations

# Actually we'll process the whole file but protect specific patterns

# Find and protect module-level status map
# STATUS_MAP definition at module level (lines 310-316)
status_map_pattern = re.compile(
    r'(const STATUS_MAP: Record<string, string> = \{[^}]+\})',
    re.DOTALL
)
status_map_match = status_map_pattern.search(new_content)
if status_map_match:
    # Replace STATUS_MAP values with translation keys (not t() calls)
    status_map_replacements = [
        ('"待发货"', '"delivery.pendingShipment"'),
        ('"配送中"', '"delivery.inTransit"'),
        ('"已送达"', '"delivery.deliveredStatus"'),
        ('"已完成"', '"delivery.completedStatus"'),
        ('"已取消"', '"delivery.cancelledStatus"'),
    ]
    old_sm = status_map_match.group(1)
    new_sm = old_sm
    for old_val, new_val in status_map_replacements:
        new_sm = new_sm.replace(old_val, new_val)
    new_content = new_content.replace(old_sm, new_sm)
    print("Updated module-level STATUS_MAP to use translation keys")
    
    # Now update all usages of STATUS_MAP to wrap with t()
    # STATUS_MAP[key] → t(STATUS_MAP[key])
    # STATUS_MAP[note.status] → t(STATUS_MAP[note.status])
    # STATUS_MAP[n.status] → t(STATUS_MAP[n.status])
    new_content = re.sub(
        r'STATUS_MAP\[([^\]]+)\]',
        r't(STATUS_MAP[\1])',
        new_content
    )
    # Fix double-wrapping: t(t(STATUS_MAP[...]))
    new_content = new_content.replace('t(t(STATUS_MAP[', 't(STATUS_MAP[')
    print("Wrapped STATUS_MAP usages with t()")

# Now process all other Chinese strings
print("\nProcessing replacements...")
for key, en_val, zh_val in MAP:
    if zh_val not in new_content:
        continue
    
    # Apply in order: JSX text → JSX attr → code string
    old = new_content
    
    # 1. JSX text content
    new_content = apply_jsx_text(new_content, zh_val, key)
    
    # 2. JSX attributes  
    new_content = apply_jsx_attr(new_content, zh_val, key)
    
    # 3. Code string literals (only for strings not already inside t() or JSX)
    new_content = apply_code_string(new_content, zh_val, key)
    
    if new_content != old:
        used_keys.add(key)

print(f"Total replacements: {replaced_count}")
print(f"Unique keys used: {len(used_keys)}")

# ====== FIX SPECIAL PATTERNS ======

# Fix template literals in dashboard sub props
# Pattern: sub={`本月 ${monthCompare.thisMonth.count} 单`}
# → sub={t("delivery.xxx", {count: monthCompare.thisMonth.count})}
new_content = re.sub(
    r'sub=\{`本月 (\$\{[^}]+\}) 单`\}',
    r'sub={t("delivery.thisMonthDeliveryNotes", {count: \1})}',
    new_content
)
# Pattern: sub={`物料标签 ${labelStats.total} 张`}
new_content = re.sub(
    r'sub=\{`物料标签 (\$\{[^}]+\}) 张`\}',
    r'sub={t("delivery.xxx")}',
    new_content
)
# Pattern: sub={`环比 ${...}%`}
new_content = re.sub(
    r'sub=\{`环比 (\$\{[^}]+\})%`\}',
    r'sub={t("delivery.xxx")}',
    new_content
)
# Pattern: sub={`待发货${stats.pendingCount} / 配送中${stats.inTransitCount}`}
new_content = re.sub(
    r'sub=\{`待发货(\$\{[^}]+\}) / 配送中(\$\{[^}]+\})`\}',
    r'sub={t("delivery.xxx")}',
    new_content
)

# Fix delay warning section
# Pattern: 发货延期 {shipDelay.toFixed(1)}h
new_content = re.sub(
    r'发货延期 \{(\w+)\.toFixed\((\d+)\)\}h',
    r'{t("delivery.delayedShipmentHours", {hours: \1.toFixed(\2)})}',
    new_content
)
new_content = re.sub(
    r'配送延期 \{(\w+)\.toFixed\((\d+)\)\}h',
    r'{t("delivery.delayedDistributionHours", {hours: \1.toFixed(\2)})}',
    new_content
)

# Fix: delayType = "发货" and delayType = "配送"
new_content = re.sub(
    r'delayType = "发货"',
    r'delayType = "shipment"',
    new_content
)
new_content = re.sub(
    r'delayType = "配送"',
    r'delayType = "distribution"',
    new_content
)

# Fix showMessage with template literals
# showMessage(`成功为送货单 ${note.noteNumber} 生成 ${newLabels.length} 个标签`, "success")
new_content = re.sub(
    r'showMessage\(`成功为送货单 (\$\{[^}]+\}) 生成 (\$\{[^}]+\}) 个标签`,',
    r'showMessage(t("delivery.xxx"),',
    new_content
)
new_content = re.sub(
    r'showMessage\(`成功生成 (\$\{[^}]+\}) 个标签`,',
    r'showMessage(t("delivery.xxx"),',
    new_content
)

# Fix: confirm with template literal
new_content = re.sub(
    r'confirm\(`确定要删除标签 (\$\{[^}]+\}) 吗？`\)',
    r'confirm(t("delivery.confirmDeleteLabelWithCode", {code: \1}))',
    new_content
)

# Fix: "该送货单正在" + statusText + "流程中..."
new_content = re.sub(
    r'"该送货单正在" \+ (\w+) \+ "流程中，不允许删除。请先取消发货或配送后再操作"',
    r't("delivery.xxx")',
    new_content
)

# Fix alert calls
new_content = new_content.replace(
    'alert("请先选择要打印的标签")',
    'alert(t("delivery.pleaseSelectLabelsToPrint"))'
)
new_content = new_content.replace(
    'alert("请选择供应商")',
    'alert(t("delivery.selectSupplier"))'
)
new_content = new_content.replace(
    'alert("请选择收货公司")',
    'alert(t("delivery.selectCompany"))'
)

# Fix: selectedFile display pattern
new_content = re.sub(
    r'已选择: \{(\w+)\.name\}',
    r'{t("delivery.selectedFile", {name: \1.name})}',
    new_content
)

# ====== Add useTranslations to sub-components ======
new_content = new_content.replace(
    'function DeliveryNoteContent({ note, suppliers: suppliersProp, companies: companiesProp }: { note: DeliveryNote | null; suppliers?: Supplier[]; companies?: Company[] }) {',
    'function DeliveryNoteContent({ note, suppliers: suppliersProp, companies: companiesProp }: { note: DeliveryNote | null; suppliers?: Supplier[]; companies?: Company[] }) {\n  const t = useTranslations();'
)
new_content = new_content.replace(
    'function DeliveryDashboard({ deliveryNotes, materialLabels, suppliers, companies, shipments, distributions }: DashboardProps) {',
    'function DeliveryDashboard({ deliveryNotes, materialLabels, suppliers, companies, shipments, distributions }: DashboardProps) {\n  const t = useTranslations();'
)
new_content = new_content.replace(
    'function StatCard({ title, value, icon, sub, highlight }: { title: string; value: number; icon: string; sub?: string; highlight?: boolean }) {',
    'function StatCard({ title, value, icon, sub, highlight }: { title: string; value: number; icon: string; sub?: string; highlight?: boolean }) {\n  const t = useTranslations();'
)
new_content = new_content.replace(
    'function BasicEditModal({ type, item, localData, onSave, onClose }: BasicEditModalProps) {',
    'function BasicEditModal({ type, item, localData, onSave, onClose }: BasicEditModalProps) {\n  const t = useTranslations();'
)
new_content = new_content.replace(
    'function DeliveryEditModal({ note, suppliers, companies, products, companyLocalData, onSave, onClose }: DeliveryEditModalProps) {',
    'function DeliveryEditModal({ note, suppliers, companies, products, companyLocalData, onSave, onClose }: DeliveryEditModalProps) {\n  const t = useTranslations();'
)
new_content = new_content.replace(
    'function PrintLabelsContent({ labels }: PrintLabelsContentProps) {',
    'function PrintLabelsContent({ labels }: PrintLabelsContentProps) {\n  const t = useTranslations();'
)

# ====== WRITE OUTPUT ======
with open('/workspace/project-management-system/src/components/DeliveryManagement.tsx', 'w', encoding='utf-8') as f:
    f.write(new_content)
print(f"\nFile written: {len(new_content)} bytes")

# ====== GENERATE TRANSLATION JSON ENTRIES ======
delivery_en = {}
delivery_zh = {}

# Collect all keys that actually appear in the modified file
for key, en_val, zh_val in MAP:
    if key in used_keys:
        delivery_en[key] = en_val
        delivery_zh[key] = zh_val
    # Also check if the key reference appears in the file
    elif f'"delivery.{key}"' in new_content:
        delivery_en[key] = en_val
        delivery_zh[key] = zh_val

# Add the STATUS_MAP related keys
delivery_en["pendingShipment"] = "Pending Shipment"
delivery_zh["pendingShipment"] = "待发货"
delivery_en["inTransit"] = "In Transit"
delivery_zh["inTransit"] = "配送中"
delivery_en["deliveredStatus"] = "Delivered"
delivery_zh["deliveredStatus"] = "已送达"
delivery_en["completedStatus"] = "Completed"
delivery_zh["completedStatus"] = "已完成"
delivery_en["cancelledStatus"] = "Cancelled"
delivery_zh["cancelledStatus"] = "已取消"

# Add express/logistics/company labels (used in type maps)
delivery_en["logistics"] = "Logistics"
delivery_zh["logistics"] = "物流配送"
delivery_en["express"] = "Express"
delivery_zh["express"] = "快递"
delivery_en["companyDelivery"] = "Company Delivery"
delivery_zh["companyDelivery"] = "公司配送"

# Add commonly used status labels
delivery_en["pendingShipment"] = "Pending Shipment"
delivery_en["shippedStatus"] = "Shipped"
delivery_en["inDistribution"] = "In Distribution"
delivery_en["failedStatus"] = "Failed"
delivery_en["pendingDistribute"] = "Pending Distribute"

delivery_zh["pendingShipment"] = "待发货"  
delivery_zh["shippedStatus"] = "已发货"
delivery_zh["inDistribution"] = "配送中"
delivery_zh["failedStatus"] = "配送失败"
delivery_zh["pendingDistribute"] = "待配送"

print(f"Translation entries: {len(delivery_en)}")

# Update translation files
en_data["delivery"] = delivery_en
with open('/workspace/project-management-system/src/locales/en.json', 'w', encoding='utf-8') as f:
    json.dump(en_data, f, ensure_ascii=False, indent=2)

zh_data["delivery"] = delivery_zh
with open('/workspace/project-management-system/src/locales/zh.json', 'w', encoding='utf-8') as f:
    json.dump(zh_data, f, ensure_ascii=False, indent=2)

print("Translation files updated.")
print("\nDone!")
