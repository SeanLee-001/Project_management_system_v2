#!/usr/bin/env python3
"""
Careful i18n replacement for DeliveryManagement.tsx
Processes by target pattern, not by global replacement
"""
import re, json, sys

FILE = '/workspace/project-management-system/src/components/DeliveryManagement.tsx'
EN_JSON = '/workspace/project-management-system/src/locales/en.json'
ZH_JSON = '/workspace/project-management-system/src/locales/zh.json'

with open(FILE, 'r', encoding='utf-8') as f:
    content = f.read()
original = content

with open(EN_JSON, 'r', encoding='utf-8') as f:
    en = json.load(f)
with open(ZH_JSON, 'r', encoding='utf-8') as f:
    zh = json.load(f)

total = 0
used_keys = {}

def add_key(key, en_text, zh_text):
    used_keys[key] = (en_text, zh_text)

def rep(pattern, replacement, n=0):
    """Apply regex replacement, incrementing count if matched"""
    global content, total
    new, cnt = re.subn(pattern, replacement, content, flags=re.UNICODE)
    if cnt > 0:
        total += cnt
        content = new
        return True
    return False

def safe_str_rep(old, new):
    """Safe string replacement that checks the result is valid"""
    global content, total
    if old in content:
        cnt = content.count(old)
        content = content.replace(old, new)
        total += cnt
        return True
    return False

print("=" * 60)
print("DeliveryManagement.tsx - i18n Replacement")
print("=" * 60)

# ============================================================
# STEP 0: Handle module-level STATUS_MAP
# Convert values to translation keys; usages get wrapped with t()
# ============================================================
print("\n[STEP 0] Module-level STATUS_MAP...")
rep(
    r'(const STATUS_MAP: Record<string, string> = \{)\s*pending: "待发货"',
    r'\1\n  pending: "delivery.pendingShipment"'
)
rep(r'in_transit: "配送中"', r'in_transit: "delivery.inTransit"')
rep(r'delivered: "已送达"', r'delivered: "delivery.delivered"')
rep(r'completed: "已完成"', r'completed: "delivery.completed"')
rep(r'cancelled: "已取消"', r'cancelled: "delivery.cancelled"')

# Wrap STATUS_MAP usages with t()
rep(r'STATUS_MAP\[([^\]]+)\]', r't(STATUS_MAP[\1])')
# Fix double wrapping
safe_str_rep('t(t(STATUS_MAP[', 't(STATUS_MAP[')

add_key("pendingShipment", "Pending Shipment", "待发货")
add_key("inTransit", "In Transit", "配送中")
add_key("delivered", "Delivered", "已送达")
add_key("completed", "Completed", "已完成")
add_key("cancelled", "Cancelled", "已取消")

# ============================================================
# STEP 1: JSX text content - <tag>中文</tag> -> <tag>{t("key")}</tag>
# ============================================================
print("[STEP 1] JSX text content...")

jsx_text_map = [
    # DeliveryNoteContent (print template - used in DeliveryNoteContent component)
    ("deliveryNoteTitlePrint", "Delivery Note", "送 货 单"),
    ("receivingCompany", "Receiving Company", "收货公司"),
    ("receivingAddress", "Receiving Address", "收货地址"),
    ("receiver", "Receiver", "收货人"),
    ("receiverPhone", "Receiver Phone", "收货电话"),
    ("deliveryDate", "Delivery Date", "送货日期"),
    ("remarks", "Remarks", "备注"),
    ("delivererSignature", "Deliverer Signature:", "送货人签名:"),
    ("receiverSignature", "Receiver Signature:", "收货人签名:"),
    ("warehouseSignature", "Warehouse Keeper Signature:", "仓管签名:"),
    ("remarksColon", "Remarks:", "备注:"),
    
    # Tab buttons
    ("deliveryDashboard", "Delivery Dashboard", "送货看板"),
    ("deliveryNote", "Delivery Note", "送货单"),
    ("shipment", "Shipment", "发货"),
    ("distribution", "Distribution", "配送"),
    ("materialLabel", "Material Label", "物料标签"),
    ("basicData", "Basic Data", "基础资料"),
    
    # Dashboard section titles
    ("statusDistribution", "Delivery Note Status Distribution", "送货单状态分布"),
    ("recent7DaysTrend", "Recent 7 Days Trend", "近7天送货趋势"),
    ("recent30DaysQtyTrend", "Recent 30 Days Quantity Trend", "近30天送货数量趋势"),
    ("labelBySupplier", "Label Distribution by Supplier", "物料标签按供应商分布"),
    ("supplierRanking", "Supplier Delivery Ranking", "供应商送货排行"),
    ("companyRanking", "Company Delivery Ranking", "收货公司送货排行"),
    ("recentDeliveryList", "Recent Delivery List", "最近送货单列表"),
    ("recentDeliveryRecords", "Recent Delivery Records", "最近送货记录"),
    ("delayWarningTitle", "Delay Warning", "延期预警"),
    ("distributionModeStats", "Distribution Mode Stats", "配送方式统计"),
    ("deliveryDelayStats", "Delivery/Distribution Delay Stats", "送货/配送延期统计"),
    ("thisMonthDeliveryNote", "This Month Delivery Notes", "本月送货单"),
    ("thisMonthDeliveryQty", "This Month Delivery Quantity", "本月送货数量"),
    
    # Dashboard chart labels
    ("deliveryCountChart", "Delivery Count", "送货单数"),
    ("materialItemCount", "Material Items", "物料项次"),
    ("deliveryQtyChart", "Delivery Quantity", "送货数量"),
    
    # Buttons
    ("addDeliveryNote", "Add Delivery Note", "新增送货单"),
    ("addSupplier", "Add Supplier", "新增供应商"),
    ("addCompany", "Add Company", "新增收货公司"),
    ("addLabel", "Add Label", "新增标签"),
    ("editSupplier", "Edit Supplier", "编辑供应商"),
    ("editCompany", "Edit Company", "编辑收货公司"),
    ("editDeliveryNote", "Edit Delivery Note", "编辑送货单"),
    ("newDeliveryNote", "New Delivery Note", "新增送货单"),
    ("newMaterialLabel", "New Material Label", "新增物料标签"),
    ("editMaterialLabel", "Edit Material Label", "编辑物料标签"),
    ("confirmCancel", "Confirm Cancel", "确认取消"),
    ("confirmShipment", "Confirm Shipment", "确认发货"),
    ("cancelShipmentBtn", "Cancel Shipment", "取消发货"),
    ("cancelDistributionBtn", "Cancel Distribution", "取消配送"),
    ("redistributeBtn", "Re-distribute", "重新配送"),
    ("distributionCompleteBtn", "Distribution Complete", "配送完成"),
    ("distributionFailedBtn", "Distribution Failed", "配送失败"),
    ("generateFromDN", "Generate from Delivery Note", "从送货单生成"),
    ("clearAllBtn", "Clear All", "清空所有"),
    ("exportExcelBtn", "Export Excel", "导出Excel"),
    ("advancedSearch", "Advanced Search", "高级查询"),
    ("selectAll", "Select All", "全选"),
    ("clearSelection", "Clear Selection", "清除选择"),
    ("confirmAdd", "Confirm Add", "确认添加"),
    ("generateLabels", "Generate Labels", "生成标签"),
    ("loadTestData", "Load 10 groups of test data (4 tables)", "加载 10 组测试数据（4 表）"),
    ("shippedBtn", "Delivered", "已送达"),
    ("distributeBtn", "Distribute", "配送"),
    ("companyBtn", "Company", "公司"),
    ("cancelShipmentModalTitle", "Cancel Shipment", "取消发货"),
    ("cancelDistModalTitle", "Cancel Distribution", "取消配送"),
    ("uploadReceiptTitle", "Confirm Delivery - Upload Receipt", "确认送达 - 上传回单"),
    ("viewReceiptTitle", "View Receipt", "回单查看"),
    ("deliveryNotePreview", "Delivery Note Preview", "送货单预览"),
    ("materialLabelPreview", "Material Label Preview", "物料标签预览"),
    ("printLabelsTitle", "Material Labels Print", "物料标签打印"),
    ("operationRestricted", "Operation Restricted", "操作受限"),
    
    # Common actions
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
    ("openBtn", "Open", "打开"),
    ("exportBtn", "Export", "导出"),
    ("uploadBtn", "Upload", "上传"),
    
    # Table headers (in JSX)
    ("serialNo", "#", "序号"),
    ("materialCode", "Material Code", "物料编码"),
    ("materialName", "Material Name", "物料名称"),
    ("specification", "Specification", "规格"),
    ("quantity", "Quantity", "数量"),
    ("unit", "Unit", "单位"),
    ("statusHeader", "Status", "状态"),
    ("actionsHeader", "Actions", "操作"),
    ("deliveryNoteNo", "Delivery Note No.", "送货单号"),
    ("supplierHeader", "Supplier", "供应商"),
    ("supplierName", "Supplier Name", "供应商名称"),
    ("companyName", "Company Name", "公司名称"),
    ("itemCount", "Items", "项次"),
    ("receiptHeader", "Receipt", "回单"),
    ("shipmentNo", "Shipment No.", "发货单号"),
    ("shipTimeHeader", "Ship Time", "发货时间"),
    ("cancelReason", "Cancel Reason", "取消原因"),
    ("distributionNo", "Distribution No.", "配送单号"),
    ("distributionType", "Distribution Type", "配送方式"),
    ("distributeTime", "Distribution Time", "配送时间"),
    ("distributionInfo", "Distribution Info", "配送信息"),
    ("deliveryDateHeader", "Delivery Date", "送货日期"),
    ("labelCode", "Label Code", "标签编号"),
    ("englishName", "English Name", "英文名称"),
    ("shortName", "Abbreviation", "缩写"),
    ("contact", "Contact", "联系人"),
    ("phoneHeader", "Phone", "电话"),
    ("address", "Address", "地址"),
    ("customerCode", "Customer Code", "客户编号"),
    ("logoHeader", "Logo", "Logo"),
    ("projectName", "Project Name", "项目名称"),
    ("specModel", "Specification Model", "规格型号"),
    ("generateTime", "Generated Time", "生成时间"),
    
    # Status card labels
    ("shipmentPendingCard", "Pending Ship", "待发货"),
    ("shipmentShippedCard", "Shipped", "已发货"),
    ("shipmentInDistCard", "In Distribution", "配送中"),
    ("shipmentDeliveredCard", "Delivered", "已送达"),
    ("shipmentCompletedCancelled", "Completed/Cancelled", "已完成/取消"),
    ("distPendingCard", "Pending Distribution", "待配送"),
    ("distFailedCard", "Distribution Failed", "配送失败"),
    
    # Form labels (in JSX)
    ("driverNameLabel", "Driver Name", "司机姓名"),
    ("driverIdLabel", "Driver ID Number", "司机身份证号"),
    ("driverPhoneLabel", "Driver Phone", "司机手机号"),
    ("logisticsCompanyNameLabel", "Logistics Company Name", "物流公司名称"),
    ("logisticsNumberLabel", "Logistics Number", "物流单号"),
    ("expressCompanyNameLabel", "Express Company Name", "快递公司名称"),
    ("expressNumberLabel", "Express Number", "快递单号"),
    ("companyAbbreviation", "Company Abbreviation", "公司缩写"),
    ("purchaseOrder", "Purchase Order", "采购订单"),
    ("receiveDate", "Receive Date", "来料日期"),
    ("defaultQty", "Default Qty", "默认数量"),
    ("defaultRemarks", "Default Remarks", "默认备注"),
    ("idNumber", "ID Number", "身份证"),
    ("phoneNumber", "Phone", "手机号"),
    ("deliveryDetail", "Delivery Detail", "送货明细"),
    
    # Pagination
    ("perPageLabel", "Per Page:", "每页："),
    ("firstPage", "First", "首页"),
    ("prevPage", "Previous", "上一页"),
    ("nextPage", "Next", "下一页"),
    ("lastPage", "Last", "末页"),
    ("itemsLabel", "items", "条"),
    
    # Misc
    ("deliveryManagement", "Delivery Management", "送货管理"),
    ("gotIt", "Got it", "我知道了"),
    ("noData", "No data", "暂无数据"),
    ("unknown", "Unknown", "未知"),
    ("noReceiptInfo", "No receipt information", "暂无回单信息"),
    ("receiptFile", "Receipt File", "回单文件"),
    ("allLabelsGenerated", "All delivery notes have labels", "所有送货单已生成标签"),
    ("noLabels", "No labels, please generate from delivery notes", "暂无标签，请从送货单生成"),
    ("noSupplierData", "No supplier data", "暂无供应商数据"),
    ("noCompanyData", "No company data", "暂无收货公司数据"),
    ("noShipmentOrders", "No shipment orders, creating a delivery note will auto-generate", "暂无发货单，创建送货单后将自动生成"),
    ("noDistOrders", "No distribution orders, shipment confirmation will auto-create", "暂无配送单，发货确认后将自动创建"),
    ("noDistData", "No distribution data", "暂无配送数据"),
    ("noDeliveryRecords", "No delivery records", "暂无送货记录"),
    ("allProductsAdded", "All products have been added", "所有产品已添加"),
    ("noMatchProduct", "No matching products found", "未找到匹配产品"),
    ("noMatchProducts", "No matching products found", "未找到匹配的产品"),
    ("pleaseAddDeliveryProducts", "Please add delivery products", "请添加送货产品"),
    ("failureHistory", "Failure/Cancel History:", "历史失败/取消记录:"),
    ("deliveryNoteHelpText", "Company name is synced with Customer Management. Contact, phone, and address are for delivery note use only, can be edited separately.", "收货公司名称与「客户管理」同步匹配。联系人、电话、地址仅供送货单使用，可单独编辑。"),
    ("autoGenerated", "Auto-generated", "自动生成"),
    ("autoFillHint", "Auto-filled after selecting material code", "选择物料编码后自动带出"),
    ("optional", "Optional", "可选"),
    ("allStatus", "All Status", "全部"),
    ("allOption", "All", "全部"),
    
    # Shipment/distribution details
    ("shipOperatorLabel", "Ship Operator:", "发货员:"),
    ("cancelReasonLabel", "Cancel Reason:", "取消原因:"),
    ("createTimeLabel", "Created:", "创建时间:"),
    ("deliveryDetailLabel", "Delivery Detail:", "送货明细:"),
    ("distributionTypeLabel", "Distribution Type:", "配送方式:"),
    ("logisticsCompanyLabel2", "Logistics Company:", "物流公司:"),
    ("logisticsNumberLabel2", "Logistics Number:", "物流单号:"),
    ("driverLabel", "Driver:", "司机:"),
    ("expressCompanyLabel2", "Express Company:", "快递公司:"),
    ("expressNumberLabel2", "Express Number:", "快递单号:"),
    ("idNumberLabel", "ID Number:", "身份证:"),
    ("phoneNumberLabel", "Phone:", "手机号:"),
    ("supplierColon", "Supplier:", "供应商:"),
    ("purchaseOrderColon", "Purchase Order:", "采购订单:"),
    ("materialCodeColon", "Material Code:", "物料编码:"),
    ("materialNameColon", "Material Name:", "物料名称:"),
    ("qtyUnitColon", "Qty/Unit:", "数量/单位:"),
    ("receiveDateColon", "Receive Date:", "来料日期:"),
    
    # Export Excel column headers
    ("exportShipmentNo", "Shipment No.", "发货单号"),
    ("exportDeliveryNoteNo", "Delivery Note No.", "送货单号"),
    ("exportSupplier", "Supplier", "供应商"),
    ("exportCompany", "Company", "收货公司"),
    ("exportStatus", "Status", "状态"),
    ("exportShipTime", "Ship Time", "发货时间"),
    ("exportReceipt", "Receipt", "回单"),
    ("exportCancelReason", "Cancel Reason", "取消原因"),
    ("exportDistNo", "Distribution No.", "配送单号"),
    ("exportDistType", "Distribution Type", "配送方式"),
    ("exportDistTime", "Distribution Time", "配送时间"),
    ("exportUploaded", "Uploaded", "已上传"),
]

# Sort by Chinese length (longest first)
jsx_text_map.sort(key=lambda x: -len(x[2]))

for key, en_text, zh_text in jsx_text_map:
    if zh_text not in content:
        continue
    # Pattern: >中文<
    pattern = r'(>)\s*' + re.escape(zh_text) + r'\s*(<)'
    if rep(pattern, r'\1{t("delivery.' + key + r'")}\2'):
        add_key(key, en_text, zh_text)

# ============================================================
# STEP 2: JSX attributes - attr="中文" -> attr={t("key")}
# ============================================================
print("[STEP 2] JSX attributes...")

attr_map = [
    ("previewTitle", "Preview", "预览"),
    ("printTitle", "Print", "打印"),
    ("editTitle", "Edit", "编辑"),
    ("deleteTitle", "Delete", "删除"),
    ("generateLabelTitle", "Generate Label", "生成标签"),
    ("searchPlaceholder", "Search delivery note number, supplier, company...", "搜索送货单号、供应商、公司..."),
    ("scannedShipPlaceholder", "Scan or enter shipment/delivery note number for fuzzy search...", "扫描或输入发货单号/送货单号模糊查询..."),
    ("scannedDistPlaceholder", "Scan or enter shipment/distribution number for fuzzy search...", "扫描或输入发货单号/配送单号模糊查询..."),
    ("scanShipNoPlaceholder", "Scan or enter shipment number", "扫描或输入发货单号"),
    ("selectSupplierPlaceholder", "Please select supplier", "请选择供应商"),
    ("selectCompanyPlaceholder", "Please select company", "请选择收货公司"),
    ("enterCancelReasonPlaceholder", "Please enter cancel reason", "请输入取消原因"),
    ("enterCancelShipReasonPlaceholder", "Please enter cancel shipment reason", "请输入取消发货的原因"),
    ("enterCancelDistReasonPlaceholder", "Please enter cancel distribution reason", "请输入取消配送的原因"),
    ("enterLogisticsCoPlaceholder", "Please enter logistics company name", "请输入物流公司名称"),
    ("enterLogisticsNoPlaceholder", "Please enter logistics number", "请输入物流单号"),
    ("enterDriverNamePlaceholder", "Please enter driver name", "请输入司机姓名"),
    ("enterExpressCoPlaceholder", "Please enter express company name", "请输入快递公司名称"),
    ("enterExpressNoPlaceholder", "Please enter express number", "请输入快递单号"),
    ("enterSupplierName", "Please enter supplier name", "请输入供应商名称"),
    ("enterEnglishName", "Please enter English name", "请输入英文名称"),
    ("enterShortName", "Please enter abbreviation", "请输入缩写"),
    ("enterContact", "Please enter contact", "请输入联系人"),
    ("enterPhone", "Please enter phone", "请输入电话"),
    ("enterAddress", "Please enter address", "请输入地址"),
    ("enterCompanyName", "Please enter company name", "请输入公司名称"),
    ("forDeliveryNoteOnly", "For delivery note only", "仅供送货单使用"),
    ("matchFromCustomer", "Match from customer management", "从客户管理匹配"),
    ("productSearchPlaceholder", "Enter product code, name, spec, model to search...", "输入产品编码、名称、规格、型号进行搜索..."),
    ("keywordSearchPlaceholder", "Enter keyword to search products...", "输入关键字搜索产品..."),
    ("purchaseOrderPlaceholder", "Enter purchase order number", "输入采购订单号"),
    ("failedReasonPlaceholder", "Failure Reason", "失败原因"),
    ("idNumberPlaceholder", "ID Number", "身份证号"),
    ("phonePlaceholder", "Phone Number", "手机号"),
    ("supplierNamePlaceholder", "Supplier Name", "供应商名称"),
    ("companyNamePlaceholder", "Company Name", "收货公司名称"),
    ("deliveryNoteNoPlaceholder", "Delivery Note No.", "送货单号"),
    ("shipmentNoPlaceholder", "Shipment No.", "发货单号"),
    ("receivingCompanyPlaceholder", "Receiving Company", "收货公司"),
]

attr_map.sort(key=lambda x: -len(x[2]))

for key, en_text, zh_text in attr_map:
    if zh_text not in content:
        continue
    # Pattern: attr="Chinese"
    pattern = r'(\w+)=(")' + re.escape(zh_text) + r'(")'
    if rep(pattern, r'\1={t("delivery.' + key + r'")}'):
        add_key(key, en_text, zh_text)
    # Also handle: name="Chinese" (for non-standard attrs)
    pattern2 = r'(\w+)="' + re.escape(zh_text) + r'"'
    # More specific: match exactly 
    pattern3 = r'(\w+)=("' + re.escape(zh_text) + r'")'
    if rep(pattern3, r'\1={t("delivery.' + key + r'")}'):
        add_key(key, en_text, zh_text)

# ============================================================
# STEP 3: showMessage / confirm / alert / prompt calls
# ============================================================
print("[STEP 3] Function call strings...")

call_map = [
    # showMessage calls
    (r'showMessage\("保存成功"', r'showMessage(t("delivery.saveSuccess")', "saveSuccess", "Saved successfully", "保存成功"),
    (r'showMessage\("删除成功"', r'showMessage(t("delivery.deleteSuccess")', "deleteSuccess", "Deleted successfully", "删除成功"),
    (r'showMessage\("请先添加供应商"', r'showMessage(t("delivery.pleaseAddSupplier")', "pleaseAddSupplier", "Please add supplier first", "请先添加供应商"),
    (r'showMessage\("请先添加收货公司"', r'showMessage(t("delivery.pleaseAddCompany")', "pleaseAddCompany", "Please add receiving company first", "请先添加收货公司"),
    (r'showMessage\("产品管理中暂无产品，请先在产品管理中添加"', r'showMessage(t("delivery.noProductsInManagement")', "noProductsInManagement", "No products in product management", "产品管理中暂无产品，请先在产品管理中添加"),
    (r'showMessage\("已完成的送货单不允许修改"', r'showMessage(t("delivery.completedNoteCannotEdit")', "completedNoteCannotEdit", "Completed delivery notes cannot be modified", "已完成的送货单不允许修改"),
    (r'showMessage\("该送货单正在发货/配送中，不允许修改"', r'showMessage(t("delivery.noteInShipDistCannotEdit")', "noteInShipDistCannotEdit", "Note in shipment/distribution, cannot modify", "该送货单正在发货/配送中，不允许修改"),
    (r'showMessage\("配送中的送货单不允许修改"', r'showMessage(t("delivery.inTransitNoteCannotEdit")', "inTransitNoteCannotEdit", "Notes in transit cannot be modified", "配送中的送货单不允许修改"),
    (r'showMessage\("送货日期超过当前时间24小时，不允许发货"', r'showMessage(t("delivery.dateExceeds24h")', "dateExceeds24h", "Delivery date exceeds 24h, cannot ship", "送货日期超过当前时间24小时，不允许发货"),
    (r'showMessage\("发货确认成功"', r'showMessage(t("delivery.shipmentConfirmSuccess")', "shipmentConfirmSuccess", "Shipment confirmed successfully", "发货确认成功"),
    (r'showMessage\("发货确认成功，已自动创建配送单"', r'showMessage(t("delivery.shipConfirmDistCreated")', "shipConfirmDistCreated", "Shipment confirmed, distribution created", "发货确认成功，已自动创建配送单"),
    (r'showMessage\("配送确认成功，状态已更新为配送中"', r'showMessage(t("delivery.distConfirmSuccess")', "distConfirmSuccess", "Distribution confirmed, status updated", "配送确认成功，状态已更新为配送中"),
    (r'showMessage\("配送完成，状态已更新为已送达"', r'showMessage(t("delivery.distCompleteSuccess")', "distCompleteSuccess", "Distribution completed, status updated", "配送完成，状态已更新为已送达"),
    (r'showMessage\("已标记为配送失败"', r'showMessage(t("delivery.markedDistFailed")', "markedDistFailed", "Marked as distribution failed", "已标记为配送失败"),
    (r'showMessage\("已标记为已完成"', r'showMessage(t("delivery.markedCompleted")', "markedCompleted", "Marked as completed", "已标记为已完成"),
    (r'showMessage\("已标记为取消"', r'showMessage(t("delivery.markedCancelled")', "markedCancelled", "Marked as cancelled", "已标记为取消"),
    (r'showMessage\("已重新发起配送"', r'showMessage(t("delivery.redistributeSuccess")', "redistributeSuccess", "Re-distribution initiated", "已重新发起配送"),
    (r'showMessage\("请输入取消原因"', r'showMessage(t("delivery.enterCancelReason")', "enterCancelReason", "Please enter cancel reason", "请输入取消原因"),
    (r'showMessage\("已取消发货，发货单退回待发货状态"', r'showMessage(t("delivery.cancelledShipmentRestored")', "cancelledShipmentRestored", "Cancelled shipment, returned to pending", "已取消发货，发货单退回待发货状态"),
    (r'showMessage\("已取消配送，送货单退回到发货环节"', r'showMessage(t("delivery.cancelledDistRestored")', "cancelledDistRestored", "Cancelled distribution, returned to shipment", "已取消配送，送货单退回到发货环节"),
    (r'showMessage\("回单上传成功"', r'showMessage(t("delivery.receiptUploadSuccess")', "receiptUploadSuccess", "Receipt uploaded", "回单上传成功"),
    (r'showMessage\("请填写供应商和物料编码"', r'showMessage(t("delivery.fillSupplierAndCode")', "fillSupplierAndCode", "Please fill supplier and code", "请填写供应商和物料编码"),
    (r'showMessage\("物料标签创建成功"', r'showMessage(t("delivery.labelCreateSuccess")', "labelCreateSuccess", "Material label created", "物料标签创建成功"),
    (r'showMessage\("未找到送货单"', r'showMessage(t("delivery.noteNotFound")', "noteNotFound", "Delivery note not found", "未找到送货单"),
    (r'showMessage\("该送货单没有产品"', r'showMessage(t("delivery.noteNoProducts")', "noteNoProducts", "No products in delivery note", "该送货单没有产品"),
    (r'showMessage\("该送货单的所有产品已生成标签"', r'showMessage(t("delivery.allProductsHaveLabels")', "allProductsHaveLabels", "All products have labels", "该送货单的所有产品已生成标签"),
    (r'showMessage\("没有可生成标签的送货单"', r'showMessage(t("delivery.noNotesForLabels")', "noNotesForLabels", "No notes for label generation", "没有可生成标签的送货单"),
    (r'showMessage\("供应商更新成功"', r'showMessage(t("delivery.supplierUpdateSuccess")', "supplierUpdateSuccess", "Supplier updated", "供应商更新成功"),
    (r'showMessage\("供应商添加成功"', r'showMessage(t("delivery.supplierAddSuccess")', "supplierAddSuccess", "Supplier added", "供应商添加成功"),
    (r'showMessage\("收货公司更新成功"', r'showMessage(t("delivery.companyUpdateSuccess")', "companyUpdateSuccess", "Company updated", "收货公司更新成功"),
    (r'showMessage\("收货公司添加成功"', r'showMessage(t("delivery.companyAddSuccess")', "companyAddSuccess", "Company added", "收货公司添加成功"),
    (r'showMessage\("请选择要打印的标签"', r'showMessage(t("delivery.selectLabelsToPrint")', "selectLabelsToPrint", "Please select labels to print", "请选择要打印的标签"),
    (r'showMessage\("标签更新成功"', r'showMessage(t("delivery.labelUpdateSuccess")', "labelUpdateSuccess", "Label updated", "标签更新成功"),
    (r'showMessage\("导出失败: "', r'showMessage(t("delivery.exportFailed") + ": "', "exportFailed", "Export failed", "导出失败"),
    # confirm
    (r'confirm\("确定要删除这个供应商吗\?"\)', r'confirm(t("delivery.confirmDeleteSupplier"))', "confirmDeleteSupplier", "Delete this supplier?", "确定要删除这个供应商吗?"),
    (r'confirm\("确定要删除这个收货公司吗\?"\)', r'confirm(t("delivery.confirmDeleteCompany"))', "confirmDeleteCompany", "Delete this company?", "确定要删除这个收货公司吗?"),
    (r'confirm\("确定要删除此送货单吗？"\)', r'confirm(t("delivery.confirmDeleteNote"))', "confirmDeleteNote", "Delete this delivery note?", "确定要删除此送货单吗？"),
    (r'confirm\("确定要删除此标签吗？"\)', r'confirm(t("delivery.confirmDeleteLabel"))', "confirmDeleteLabel", "Delete this label?", "确定要删除此标签吗？"),
    (r'confirm\("确定要删除所有标签吗？"\)', r'confirm(t("delivery.confirmDeleteAllLabels"))', "confirmDeleteAllLabels", "Delete all labels?", "确定要删除所有标签吗？"),
    # alert
    (r'alert\("请先选择要打印的标签"\)', r'alert(t("delivery.selectLabelsToPrint"))', "selectLabelsToPrint", "Please select labels to print", "请先选择要打印的标签"),
    (r'alert\("请选择供应商"\)', r'alert(t("delivery.selectSupplierAlert"))', "selectSupplierAlert", "Please select supplier", "请选择供应商"),
    (r'alert\("请选择收货公司"\)', r'alert(t("delivery.selectCompanyAlert"))', "selectCompanyAlert", "Please select company", "请选择收货公司"),
    # prompt
    (r'prompt\("请输入供应商名称:"', r'prompt(t("delivery.enterSupplierName") + ":"', "enterSupplierName", "Please enter supplier name", "请输入供应商名称"),
    (r'prompt\("请输入英文名称:"', r'prompt(t("delivery.enterEnglishName") + ":"', "enterEnglishName", "Please enter English name", "请输入英文名称"),
    (r'prompt\("请输入缩写:"', r'prompt(t("delivery.enterShortName") + ":"', "enterShortName", "Please enter abbreviation", "请输入缩写"),
    (r'prompt\("请输入联系人:"', r'prompt(t("delivery.enterContact") + ":"', "enterContact", "Please enter contact", "请输入联系人"),
    (r'prompt\("请输入电话:"', r'prompt(t("delivery.enterPhone") + ":"', "enterPhone", "Please enter phone", "请输入电话"),
    (r'prompt\("请输入公司名称:"', r'prompt(t("delivery.enterCompanyName") + ":"', "enterCompanyName", "Please enter company name", "请输入公司名称"),
    (r'prompt\("请输入地址:"', r'prompt(t("delivery.enterAddress") + ":"', "enterAddress", "Please enter address", "请输入地址"),
]

for pattern, replacement, key, en_text, zh_text in call_map:
    if rep(pattern, replacement):
        add_key(key, en_text, zh_text)

# ============================================================
# STEP 4: Status/type maps and object labels 
# ============================================================
print("[STEP 4] Status/type map labels...")

# Status labels in Record objects (function-level)
status_patterns = [
    (r'label: "待发货"', r'label: t("delivery.pendingShipment")'),
    (r'label: "配送中"', r'label: t("delivery.inTransit")'),
    (r'label: "已送达"', r'label: t("delivery.delivered")'),
    (r'label: "已完成"', r'label: t("delivery.completed")'),
    (r'label: "已取消"', r'label: t("delivery.cancelled")'),
    (r'label: "已发货"', r'label: t("delivery.shipped")'),
    (r'label: "配送失败"', r'label: t("delivery.distFailed")'),
    (r'label: "待配送"', r'label: t("delivery.pendingDist")'),
]

for pattern, replacement in status_patterns:
    rep(pattern, replacement)

add_key("pendingShipment", "Pending Shipment", "待发货")
add_key("inTransit", "In Transit", "配送中")
add_key("delivered", "Delivered", "已送达")
add_key("completed", "Completed", "已完成")
add_key("cancelled", "Cancelled", "已取消")
add_key("shipped", "Shipped", "已发货")
add_key("distFailed", "Distribution Failed", "配送失败")
add_key("pendingDist", "Pending Distribution", "待配送")

# Type labels
rep(r'logistics: "物流配送"', r'logistics: t("delivery.logisticsDelivery")')
rep(r'express: "快递"', r'express: t("delivery.expressDelivery")')
rep(r'company: "公司配送"', r'company: t("delivery.companyDelivery")')

add_key("logisticsDelivery", "Logistics", "物流配送")
add_key("expressDelivery", "Express", "快递")
add_key("companyDelivery", "Company Delivery", "公司配送")

# ============================================================
# STEP 5: Template literals in JSX/CJSX
# ============================================================
print("[STEP 5] Template literals with Chinese...")

# These are the trickiest. Handle each known pattern.

# Dashboard StatCard sub props:
# sub={`本月 ${monthCompare.thisMonth.count} 单`}
rep(
    r'sub=\{`本月 (\$\{[^}]+\}) 单`\}',
    r'sub={t("delivery.thisMonthOrders", {count: \1})}'
)
add_key("thisMonthOrders", "This month {count} orders", "本月 {count} 单")

# sub={`物料标签 ${labelStats.total} 张`}
rep(
    r'sub=\{`物料标签 (\$\{[^}]+\}) 张`\}',
    r'sub={t("delivery.materialLabelCount", {count: \1})}'
)
add_key("materialLabelCount", "Material labels {count}", "物料标签 {count} 张")

# sub={`环比 ${...}%`}  
rep(
    r'sub=\{`环比 (\$\{[^}]+\})%`\}',
    r'sub={t("delivery.momChange", {change: \1})}'
)
add_key("momChange", "MoM {change}%", "环比 {change}%")

# sub={`待发货${stats.pendingCount} / 配送中${stats.inTransitCount}`}
rep(
    r'sub=\{`待发货(\$\{[^}]+\}) / 配送中(\$\{[^}]+\})`\}',
    r'sub={t("delivery.pendingInTransitDetail", {pending: \1, transit: \2})}'
)
add_key("pendingInTransitDetail", "Pending ship {pending} / In transit {transit}", "待发货{pending} / 配送中{transit}")

# JSX text: 上月 {monthCompare.lastMonth.count} 单
rep(
    r'上月 \{([^}]+)\} 单(?![\u4e00-\u9fff])',
    r'{t("delivery.lastMonthOrders", {count: \1})}'
)
add_key("lastMonthOrders", "Last month {count} orders", "上月 {count} 单")

# 延期预警 ({delayedNotes.length} 单)
rep(
    r'延期预警 \(\{(\w+)\.length\}\) 单',
    r'{t("delivery.delayWarningCount", {count: \1.length})}'
)
add_key("delayWarningCount", "Delay Warning ({count})", "延期预警 ({count} 单)")

# {s.count} 单 and {c.count} 单 (ranking display)
rep(
    r'(\{[^}]+\})\s*单(?![\u4e00-\u9fff])',
    r'{t("delivery.orderCount", {count: \1})}'
)
add_key("orderCount", "{count} orders", "{count} 单")

# showMessage template literals
# `成功为送货单 ${note.noteNumber} 生成 ${newLabels.length} 个标签`
rep(
    r'showMessage\(`成功为送货单 (\$\{[^}]+\}) 生成 (\$\{[^}]+\}) 个标签`,',
    r'showMessage(t("delivery.generatedLabelsForNote", {noteNumber: \1, count: \2}),'
)
add_key("generatedLabelsForNote", "Generated {count} labels for note {noteNumber}", "为送货单 {noteNumber} 成功生成 {count} 个标签")

# `成功生成 ${newLabels.length} 个标签`
rep(
    r'showMessage\(`成功生成 (\$\{[^}]+\}) 个标签`,',
    r'showMessage(t("delivery.generatedLabelCount", {count: \1}),'
)
add_key("generatedLabelCount", "Successfully generated {count} labels", "成功生成 {count} 个标签")

# confirm with template: `确定要删除标签 ${label.labelCode} 吗？`
rep(
    r'confirm\(`确定要删除标签 (\$\{[^}]+\}) 吗？`\)',
    r'confirm(t("delivery.confirmDeleteLabelWithCode", {code: \1}))'
)
add_key("confirmDeleteLabelWithCode", "Delete label {code}?", "确定要删除标签 {code} 吗？")

# Delete warning: `该送货单正在${statusText}流程中，不允许删除。请先取消发货或配送后再操作`
rep(
    r'`该送货单正在(\$\{[^}]+\})流程中，不允许删除。请先取消发货或配送后再操作`',
    r't("delivery.noteInProcessCannotDelete", {status: \1})'
)
add_key("noteInProcessCannotDelete", "Note is in {status} process, cannot delete. Cancel shipment/distribution first.", "该送货单正在{status}流程中，不允许删除。请先取消发货或配送后再操作")

# 共找到 ${filteredProducts.length} 个可选产品${productSearchKeyword && `（已过滤）`}
rep(
    r'共找到 (\$\{[^}]+\}) 个可选产品',
    r'{t("delivery.foundOptionalProducts", {count: \1})}'
)
add_key("foundOptionalProducts", "Found {count} optional products", "共找到 {count} 个可选产品")

# 已选 ${selectedProductIds.size} / ${filteredProducts.length} 个产品
rep(
    r'已选 (\$\{[^}]+\}) / (\$\{[^}]+\}) 个产品',
    r'{t("delivery.selectedProductCount", {selected: \1, total: \2})}'
)
add_key("selectedProductCount", "Selected {selected} / {total} products", "已选 {selected} / {total} 个产品")

# 打印选中 ({selectedLabels.size})
rep(
    r'打印选中 \(\{(\w+)\.size\}\)',
    r'{t("delivery.printSelectedCount", {count: \1.size})}'
)
add_key("printSelectedCount", "Print Selected ({count})", "打印选中 ({count})")

# 已选择 {selectedLabels.size} 个标签
rep(
    r'已选择 \{(\w+)\.size\} 个标签',
    r'{t("delivery.selectedLabelCount", {count: \1.size})}'
)
add_key("selectedLabelCount", "{count} labels selected", "已选择 {count} 个标签")

# 确认添加 ({selectedProductIds.size})
rep(
    r'确认添加 \(\{(\w+)\.size\}\)',
    r'{t("delivery.confirmAddCount", {count: \1.size})}'
)
add_key("confirmAddCount", "Confirm Add ({count})", "确认添加 ({count})")

# {note.items.length}个产品 (in dropdown)
rep(
    r'\{(\w+)\.items\.length\}个产品',
    r'{t("delivery.productCountInNote", {count: \1.items.length})}'
)
add_key("productCountInNote", "{count} products", "{count}个产品")

# + 选择产品 and 关闭选择
rep(r'\+ 选择产品', r'{t("delivery.selectProducts")}')
add_key("selectProducts", "+ Select Products", "+ 选择产品")
rep(r'关闭选择', r'{t("delivery.closeSelection")}')
add_key("closeSelection", "Close Selection", "关闭选择")

# Export worksheet addWorksheet
safe_str_rep('addWorksheet("发货单")', 'addWorksheet(t("delivery.shipmentWorksheet"))')
safe_str_rep('addWorksheet("配送单")', 'addWorksheet(t("delivery.distWorksheet"))')
add_key("shipmentWorksheet", "Shipment Orders", "发货单")
add_key("distWorksheet", "Distribution Orders", "配送单")

# Export column headers
for old_h, new_k, en_t, zh_t in [
    ('"发货单号"', "shipmentNoExport", "Shipment No.", "发货单号"),
    ('"送货单号"', "deliveryNoteNoExport", "Delivery Note No.", "送货单号"),
    ('"供应商"', "supplierExport", "Supplier", "供应商"),
    ('"收货公司"', "companyExport", "Company", "收货公司"),
    ('"状态"', "statusExport", "Status", "状态"),
    ('"发货时间"', "shipTimeExport", "Ship Time", "发货时间"),
    ('"回单"', "receiptExport", "Receipt", "回单"),
    ('"取消原因"', "cancelReasonExport", "Cancel Reason", "取消原因"),
    ('"配送单号"', "distNoExport", "Distribution No.", "配送单号"),
    ('"配送方式"', "distTypeExport", "Distribution Type", "配送方式"),
    ('"配送时间"', "distTimeExport", "Distribution Time", "配送时间"),
    ('"已上传"', "uploadedStatus", "Uploaded", "已上传"),
]:
    safe_str_rep(f'header: {old_h}', f'header: t("delivery.{new_k}")')
    add_key(new_k, en_t, zh_t)

# Export download filenames
rep(
    r'a\.download = `送货单_\$\{new Date\(\)\.toISOString\(\)\.slice\(0,10\)\}\.xlsx`',
    r'a.download = `delivery_notes_${new Date().toISOString().slice(0,10)}.xlsx`'
)
rep(
    r'a\.download = `配送单_\$\{new Date\(\)\.toISOString\(\)\.slice\(0,10\)\}\.xlsx`',
    r'a.download = `distribution_${new Date().toISOString().slice(0,10)}.xlsx`'
)
rep(
    r'a\.download = `发货单_\$\{new Date\(\)\.toISOString\(\)\.slice\(0,10\)\}\.xlsx`',
    r'a.download = `shipments_${new Date().toISOString().slice(0,10)}.xlsx`'
)

# ============================================================
# STEP 6: Print template HTML strings (in backtick literals)
# ============================================================
print("[STEP 6] Print template strings...")

# These are inside `${...}` template literals used to generate HTML
# Handle table headers and labels in print templates

print_labels = [
    ("'收货公司'", 't("delivery.receivingCompany")'),
    ("<td>收货公司</td>", "<td>{t(\"delivery.receivingCompany\")}</td>"),
    ("<td>收货地址</td>", "<td>{t(\"delivery.receivingAddress\")}</td>"),
    ("<td>收货人</td>", "<td>{t(\"delivery.receiver\")}</td>"),
    ("<td>收货电话</td>", "<td>{t(\"delivery.receiverPhone\")}</td>"),
    ("<td>送货日期</td>", "<td>{t(\"delivery.deliveryDate\")}</td>"),
    ("<td>备注</td>", "<td>{t(\"delivery.remarks\")}</td>"),
    ("<th style=\"width: 50px;\">序号</th>", "<th style=\"width: 50px;\">{t(\"delivery.serialNo\")}</th>"),
    ("<th>物料编码</th>", "<th>{t(\"delivery.materialCode\")}</th>"),
    ("<th>物料名称</th>", "<th>{t(\"delivery.materialName\")}</th>"),
    ("<th>规格</th>", "<th>{t(\"delivery.specification\")}</th>"),
    ("<th style=\"width: 60px;\">数量</th>", "<th style=\"width: 60px;\">{t(\"delivery.quantity\")}</th>"),
    ("<th style=\"width: 50px;\">单位</th>", "<th style=\"width: 50px;\">{t(\"delivery.unit\")}</th>"),
    ("<div class=\"label\">送货人签名:</div>", "<div class=\"label\">{t(\"delivery.delivererSignature\")}</div>"),
    ("<div class=\"label\">收货人签名:</div>", "<div class=\"label\">{t(\"delivery.receiverSignature\")}</div>"),
    ("<div class=\"label\">仓管签名:</div>", "<div class=\"label\">{t(\"delivery.warehouseSignature\")}</div>"),
    ("<strong>备注:</strong>", "<strong>{t(\"delivery.remarksColon\")}</strong>"),
    ("供应商：", "{t(\"delivery.supplierColon\")}"),
    ("采购订单：", "{t(\"delivery.purchaseOrderColon\")}"),
    ("物料编码：", "{t(\"delivery.materialCodeColon\")}"),
    ("物料名称：", "{t(\"delivery.materialNameColon\")}"),
    ("数量/单位：", "{t(\"delivery.qtyUnitColon\")}"),
    ("来料日期：", "{t(\"delivery.receiveDateColon\")}"),
    ("<div class=\"delivery-title\">送 货 单</div>", "<div class=\"delivery-title\">{t(\"delivery.deliveryNoteTitlePrint\")}</div>"),
]

for old, new in print_labels:
    safe_str_rep(old, new)

# ============================================================
# STEP 7: Remaining code string literals
# ============================================================
print("[STEP 7] Remaining code strings...")

# "个" - unit piece
safe_str_rep('"个"', 't("delivery.piece")')
add_key("piece", "pcs", "个")

# delay type strings
safe_str_rep('delayType = "发货"', 'delayType = "shipment"')
safe_str_rep('delayType = "配送"', 'delayType = "distribution"')

# failure type strings
safe_str_rep('type: "取消发货"', 'type: "cancel_shipment"')
safe_str_rep('type: "取消配送"', 'type: "cancel_distribution"')
safe_str_rep('type: "配送取消"', 'type: "distribution_cancelled"')
safe_str_rep('type: "配送失败"', 'type: "distribution_failed"')
safe_str_rep('reason: failReason || "配送失败"', 'reason: failReason || t("delivery.distFailed")')

# perPage select options ("10 条", "20 条", etc.) - these are JSX text with variable
# They need to be {t("delivery.perPageOption", {count: 10})}
rep(r'>(\d+) 条<', r'>{t("delivery.perPageOption", {count: \1})}<')
add_key("perPageOption", "{count} items", "{count} 条")

# ============================================================
# STEP 8: Add useTranslations to sub-components
# ============================================================
print("[STEP 8] Adding useTranslations to sub-components...")

add_t = '\n  const t = useTranslations();'
safe_str_rep(
    'function DeliveryNoteContent({ note, suppliers: suppliersProp, companies: companiesProp }: { note: DeliveryNote | null; suppliers?: Supplier[]; companies?: Company[] }) {',
    'function DeliveryNoteContent({ note, suppliers: suppliersProp, companies: companiesProp }: { note: DeliveryNote | null; suppliers?: Supplier[]; companies?: Company[] }) {' + add_t
)
safe_str_rep(
    'function DeliveryDashboard({ deliveryNotes, materialLabels, suppliers, companies, shipments, distributions }: DashboardProps) {',
    'function DeliveryDashboard({ deliveryNotes, materialLabels, suppliers, companies, shipments, distributions }: DashboardProps) {' + add_t
)
safe_str_rep(
    'function StatCard({ title, value, icon, sub, highlight }: { title: string; value: number; icon: string; sub?: string; highlight?: boolean }) {',
    'function StatCard({ title, value, icon, sub, highlight }: { title: string; value: number; icon: string; sub?: string; highlight?: boolean }) {' + add_t
)
safe_str_rep(
    'function BasicEditModal({ type, item, localData, onSave, onClose }: BasicEditModalProps) {',
    'function BasicEditModal({ type, item, localData, onSave, onClose }: BasicEditModalProps) {' + add_t
)
safe_str_rep(
    'function DeliveryEditModal({ note, suppliers, companies, products, companyLocalData, onSave, onClose }: DeliveryEditModalProps) {',
    'function DeliveryEditModal({ note, suppliers, companies, products, companyLocalData, onSave, onClose }: DeliveryEditModalProps) {' + add_t
)
safe_str_rep(
    'function PrintLabelsContent({ labels }: PrintLabelsContentProps) {',
    'function PrintLabelsContent({ labels }: PrintLabelsContentProps) {' + add_t
)

# ============================================================
# STEP 9: Write output and update translations
# ============================================================
print(f"\n{'='*60}")
print(f"Total replacements: {total}")
print(f"Unique translation keys: {len(used_keys)}")
print(f"Writing file...")

with open(FILE, 'w', encoding='utf-8') as f:
    f.write(content)

# Update translation files
delivery_en = {}
delivery_zh = {}
for key, (en_text, zh_text) in used_keys.items():
    delivery_en[key] = en_text
    delivery_zh[key] = zh_text

# Only add if not already present
if "delivery" not in en:
    en["delivery"] = {}
if "delivery" not in zh:
    zh["delivery"] = {}
en["delivery"].update(delivery_en)
zh["delivery"].update(delivery_zh)

with open(EN_JSON, 'w', encoding='utf-8') as f:
    json.dump(en, f, ensure_ascii=False, indent=2)
with open(ZH_JSON, 'w', encoding='utf-8') as f:
    json.dump(zh, f, ensure_ascii=False, indent=2)

print("Translation files updated.")
print("\nDone!")
