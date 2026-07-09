#!/usr/bin/env python3
"""Fix remaining Chinese in DeliveryManagement.tsx"""
import re, json

with open('/workspace/project-management-system/src/components/DeliveryManagement.tsx', 'r', encoding='utf-8') as f:
    content = f.read()

count = 0

def replace(pattern, replacement, desc=""):
    global count
    new, n = re.subn(pattern, replacement, content)
    if n > 0:
        count += n
        if desc:
            print(f"  {desc}: {n}")
    return new

print("Fixing remaining Chinese strings...")

# ========== 1. showMessage calls ==========
show_msg_map = [
    ('"保存成功"', 't("delivery.saveSuccess")'),
    ('"删除成功"', 't("delivery.deleteSuccess")'),
    ('"请先添加供应商"', 't("delivery.pleaseAddSupplierFirst")'),
    ('"请先添加收货公司"', 't("delivery.pleaseAddCompanyFirst")'),
    ('"产品管理中暂无产品，请先在产品管理中添加"', 't("delivery.noProductsInManagement")'),
    ('"已完成的送货单不允许修改"', 't("delivery.completedNoteCannotEdit")'),
    ('"该送货单正在发货/配送中，不允许修改"', 't("delivery.inShipmentDistCannotEdit")'),
    ('"配送中的送货单不允许修改"', 't("delivery.inTransitNoteCannotEdit")'),
    ('"送货日期超过当前时间24小时，不允许发货"', 't("delivery.deliveryDateExceeds24h")'),
    ('"发货确认成功"', 't("delivery.shipmentConfirmSuccess")'),
    ('"发货确认成功，已自动创建配送单"', 't("delivery.shipmentConfirmAndDistCreated")'),
    ('"配送确认成功，状态已更新为配送中"', 't("delivery.distributionConfirmSuccess")'),
    ('"配送完成，状态已更新为已送达"', 't("delivery.distributionCompleteSuccess")'),
    ('"已标记为配送失败"', 't("delivery.markedAsDistributionFailed")'),
    ('"已标记为已完成"', 't("delivery.markedAsCompleted")'),
    ('"已标记为取消"', 't("delivery.markedAsCancelled")'),
    ('"已重新发起配送"', 't("delivery.redistributeSuccess")'),
    ('"请输入取消原因"', 't("delivery.enterCancelReason")'),
    ('"已取消发货，发货单退回待发货状态"', 't("delivery.cancelledShipmentRestored")'),
    ('"已取消配送，送货单退回到发货环节"', 't("delivery.cancelledDistRestored")'),
    ('"回单上传成功"', 't("delivery.receiptUploadSuccess")'),
    ('"请填写供应商和物料编码"', 't("delivery.pleaseFillSupplierAndCode")'),
    ('"物料标签创建成功"', 't("delivery.labelCreateSuccess")'),
    ('"未找到送货单"', 't("delivery.deliveryNoteNotFound")'),
    ('"该送货单没有产品"', 't("delivery.deliveryNoteNoProducts")'),
    ('"该送货单的所有产品已生成标签"', 't("delivery.allProductsHaveLabels")'),
    ('"没有可生成标签的送货单"', 't("delivery.noNoteToGenerateLabels")'),
    ('"供应商更新成功"', 't("delivery.supplierUpdateSuccess")'),
    ('"供应商添加成功"', 't("delivery.supplierAddSuccess")'),
    ('"收货公司更新成功"', 't("delivery.companyUpdateSuccess")'),
    ('"收货公司添加成功"', 't("delivery.companyAddSuccess")'),
    ('"请选择要打印的标签"', 't("delivery.pleaseSelectLabelsToPrint")'),
    ('"标签更新成功"', 't("delivery.labelUpdateSuccess")'),
    ('"物料标签创建成功"', 't("delivery.labelCreateSuccess")'),
]

for old, new in show_msg_map:
    old_content = content
    content = content.replace(f'showMessage({old}', f'showMessage({new}')
    content = content.replace(f'{old}, "success"', f'{new}, "success"')
    content = content.replace(f'{old}, "error"', f'{new}, "error"')
    if content != old_content:
        count += 1

# ========== 2. confirm calls ==========
confirm_map = [
    ('"确定要删除这个供应商吗?"', 't("delivery.confirmDeleteSupplier")'),
    ('"确定要删除这个收货公司吗?"', 't("delivery.confirmDeleteCompany")'),
    ('"确定要删除此送货单吗？"', 't("delivery.confirmDeleteDeliveryNote")'),
    ('"确定要删除此标签吗？"', 't("delivery.confirmDeleteLabel")'),
    ('"确定要删除所有标签吗？"', 't("delivery.confirmDeleteAllLabels")'),
]
for old, new in confirm_map:
    old_content = content
    content = content.replace(f'confirm({old})', f'confirm({new})')
    if content != old_content:
        count += 1

# ========== 3. prompt calls ==========
prompt_map = [
    ('"请输入供应商名称:"', 't("delivery.enterSupplierName") + ":"'),
    ('"请输入英文名称:"', 't("delivery.enterEnglishName") + ":"'),
    ('"请输入缩写:"', 't("delivery.enterShortName") + ":"'),
    ('"请输入联系人:"', 't("delivery.enterContact") + ":"'),
    ('"请输入电话:"', 't("delivery.enterPhone") + ":"'),
    ('"请输入公司名称:"', 't("delivery.enterCompanyName") + ":"'),
    ('"请输入地址:"', 't("delivery.enterAddress") + ":"'),
]
for old, new in prompt_map:
    old_content = content
    content = content.replace(f'prompt({old}', f'prompt({new}')
    if content != old_content:
        count += 1

# ========== 4. alert calls ==========
content = content.replace(
    'alert("请先选择要打印的标签")',
    'alert(t("delivery.pleaseSelectLabelsToPrint"))'
)

# ========== 5. deleteWarning strings ==========
content = content.replace(
    '"无法删除送货单"',
    't("delivery.xxx_delete_warning")'
)

# ========== 6. Template literals with Chinese ==========
# Dashboard sub props
# sub={`待发货${stats.pendingCount} / 配送中${stats.inTransitCount}`}
content = re.sub(
    r'sub=\{`待发货(\$\{[^}]+\}) / 配送中(\$\{[^}]+\})`\}',
    r'sub={t("delivery.xxx_placeholder", {pending: \1, transit: \2})}',
    content
)
# sub={`本月 ${monthCompare.thisMonth.count} 单`}
content = re.sub(
    r'sub=\{`本月 (\$\{[^}]+\}) 单`\}',
    r'sub={t("delivery.xxx_placeholder2", {count: \1})}',
    content
)
# sub={`环比 ${...}%`}
content = re.sub(
    r'sub=\{`环比 (\$\{[^}]+\})%`\}',
    r'sub={t("delivery.xxx_placeholder3", {change: \1})}',
    content
)
# sub={`物料标签 ${labelStats.total} 张`}
content = re.sub(
    r'sub=\{`物料标签 (\$\{[^}]+\}) 张`\}',
    r'sub={t("delivery.xxx_placeholder4", {count: \1})}',
    content
)

# JSX template literals with Chinese
# 延期预警 ({delayedNotes.length} 单)
content = re.sub(
    r'延期预警 \(\{(\w+)\.length\}\) 单',
    r'{t("delivery.xxx_placeholder5", {count: \1.length})}',
    content
)
# {s.count} 单
content = re.sub(
    r'(\{[^}]+\}) 单(?![\u4e00-\u9fff])',
    r'{t("delivery.xxx_placeholder6", {count: \1})}',
    content
)
# 上月 {count} 单
content = re.sub(
    r'上月 \{([^}]+)\} 单',
    r'{t("delivery.xxx_placeholder7", {count: \1})}',
    content
)

# Fix: 该送货单正在${statusText}流程中...
content = re.sub(
    r'该送货单正在(\$\{[^}]+\})流程中，不允许删除。请先取消发货或配送后再操作',
    r'{t("delivery.xxx_placeholder8", {status: \1})}',
    content
)

# ========== 7. "个" as unit default ==========
# item.unit || "个"
content = content.replace('|| "个"', '|| t("delivery.unit_piece")')
# "个" in useState initial values
content = content.replace('unit: "个"', 'unit: t("delivery.unit_piece")')

# ========== 8. Status type maps ==========
# express: "快递"
content = content.replace('"快递"', 't("delivery.express")')
# "物流配送" should already be replaced
# "公司配送" should already be replaced

# ========== 9. Export function strings ==========
content = re.sub(r'addWorksheet\("发货单"\)', r'addWorksheet(t("delivery.xxx_shipment_sheet"))', content)
content = re.sub(r'addWorksheet\("配送单"\)', r'addWorksheet(t("delivery.xxx_dist_sheet"))', content)

content = content.replace('header: "发货单号"', 'header: t("delivery.shipmentNumberHeader")')
content = content.replace('header: "送货单号"', 'header: t("delivery.deliveryNoteNumberHeader")')
content = content.replace('header: "供应商"', 'header: t("delivery.supplierHeader")')
content = content.replace('header: "收货公司"', 'header: t("delivery.companyNameHeader")')
content = content.replace('header: "状态"', 'header: t("delivery.statusHeader")')
content = content.replace('header: "发货时间"', 'header: t("delivery.shipTimeHeader")')
content = content.replace('header: "回单"', 'header: t("delivery.receiptHeader")')
content = content.replace('header: "取消原因"', 'header: t("delivery.cancelReasonHeader")')
content = content.replace('header: "配送单号"', 'header: t("delivery.distributionNumberHeader")')
content = content.replace('header: "配送方式"', 'header: t("delivery.distributionTypeHeader")')
content = content.replace('header: "配送时间"', 'header: t("delivery.distributeTimeHeader")')

content = content.replace('"已上传"', 't("delivery.xxx_uploaded")')
content = content.replace('"待发货"', 't("delivery.pendingShipment")')
content = content.replace('"已发货"', 't("delivery.shippedStatus")')
content = content.replace('"配送中"', 't("delivery.inTransit")')
content = content.replace('"已送达"', 't("delivery.deliveredStatus")')
content = content.replace('"已完成"', 't("delivery.completedStatus")')
content = content.replace('"已取消"', 't("delivery.cancelledStatus")')
content = content.replace('"待配送"', 't("delivery.pendingDistributionStatus")')
content = content.replace('"配送失败"', 't("delivery.distributionFailedStatus")')

# Fix download filename templates
content = re.sub(r'\$\{new Date\(\).*?\.xlsx', lambda m: m.group(0), content)
# Actually let's fix download filenames
content = re.sub(
    r"a\.download = `送货单_\$\{new Date\(\)\.toISOString\(\)\.slice\(0,10\)\}\.xlsx`",
    r'a.download = t("delivery.xxx_export_dn_filename", {date: new Date().toISOString().slice(0,10)})',
    content
)
content = re.sub(
    r"a\.download = `配送单_\$\{new Date\(\)\.toISOString\(\)\.slice\(0,10\)\}\.xlsx`",
    r'a.download = t("delivery.xxx_export_dist_filename", {date: new Date().toISOString().slice(0,10)})',
    content
)
content = re.sub(
    r"a\.download = `发货单_\$\{new Date\(\)\.toISOString\(\)\.slice\(0,10\)\}\.xlsx`",
    r'a.download = t("delivery.xxx_export_ship_filename", {date: new Date().toISOString().slice(0,10)})',
    content
)

# ========== 10. Print template strings ==========
# These are inside template literals (backtick strings)
# '收货公司' → t("delivery.receivingCompanyLabel")
content = content.replace("'收货公司'", 't("delivery.receivingCompanyLabel")')

# Table headers in print template
content = content.replace('<td>收货公司</td>', '<td>{t("delivery.receivingCompanyLabel")}</td>')
content = content.replace('<td>收货地址</td>', '<td>{t("delivery.receivingAddressLabel")}</td>')
content = content.replace('<td>收货人</td>', '<td>{t("delivery.receiverLabel")}</td>')
content = content.replace('<td>收货电话</td>', '<td>{t("delivery.receiverPhoneLabel")}</td>')
content = content.replace('<td>送货日期</td>', '<td>{t("delivery.deliveryDateLabel")}</td>')
content = content.replace('<td>备注</td>', '<td>{t("delivery.remarksLabel")}</td>')
content = content.replace('<th style="width: 50px;">序号</th>', '<th style="width: 50px;">{t("delivery.serialNumber")}</th>')
content = content.replace('<th>物料编码</th>', '<th>{t("delivery.materialCodeHeader")}</th>')
content = content.replace('<th>物料名称</th>', '<th>{t("delivery.materialNameHeader")}</th>')
content = content.replace('<th>规格</th>', '<th>{t("delivery.specificationHeader")}</th>')
content = content.replace('<th style="width: 60px;">数量</th>', '<th style="width: 60px;">{t("delivery.quantityHeader")}</th>')
content = content.replace('<th style="width: 50px;">单位</th>', '<th style="width: 50px;">{t("delivery.unitHeader")}</th>')

# Print signature labels
content = content.replace('送货人签名:', '{t("delivery.delivererSignature")}')
content = content.replace('收货人签名:', '{t("delivery.receiverSignature")}')
content = content.replace('仓管签名:', '{t("delivery.warehouseKeeperSignature")}')

# Print template column labels  
content = content.replace('供应商：', '{t("delivery.supplierColon")}')
content = content.replace('采购订单：', '{t("delivery.purchaseOrderColon")}')
content = content.replace('物料编码：', '{t("delivery.materialCodeColon")}')
content = content.replace('物料名称：', '{t("delivery.materialNameColon")}')
content = content.replace('数量/单位：', '{t("delivery.qtyUnitColon")}')
content = content.replace('来料日期：', '{t("delivery.receiveDateColon")}')

# Print template title
content = content.replace('送 货 单', '{t("delivery.deliveryNoteTitlePrint")}')

# "备注:" in print template
content = content.replace('<strong>备注:</strong>', '<strong>{t("delivery.remarksColon")}</strong>')

# ========== 11. "上一页"/"下一页"/"首页"/"末页"/"每页："/"共"/"第" ==========
# These should have been replaced by the first script
# But let me check if they're still there

# ========== 12. delayType strings ==========
content = content.replace('delayType = "发货"', 'delayType = "shipment"')
content = content.replace('delayType = "配送"', 'delayType = "distribution"')

# ========== 13. Failure type strings ==========
content = content.replace('type: "取消发货"', 'type: "cancel_shipment"')
content = content.replace('type: "取消配送"', 'type: "cancel_distribution"')
content = content.replace('type: "配送取消"', 'type: "distribution_cancelled"')
content = content.replace('type: "配送失败"', 'type: "distribution_failed"')
content = content.replace('reason: failReason || "配送失败"', 'reason: failReason || t("delivery.distributionFailedStatus")')

# ========== 14. "条" in pagination ==========
content = re.sub(r'(\d+) 条', r'\1 {t("delivery.itemsUnit")}', content)

# ========== Correct any t() wrapping inside t() ==========
content = content.replace('t(t(', 't(')

print(f"Total fixes applied: {count}")

# Write output
with open('/workspace/project-management-system/src/components/DeliveryManagement.tsx', 'w', encoding='utf-8') as f:
    f.write(content)

print("File written.")
