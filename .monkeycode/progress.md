# 项目开发进度跟踪

## 当前任务
- 修复 Dashboard dailyProjects 类型错误 (data.trends.dailyProjects.map is not a function)
- 修复 ProductCodeGenerationV2 硬编码 locale ('zh-CN')
- 更新部门权限管理：交付管理子模块权限 (delivery_notes, shipping, distribution)

## 已完成
- ~~Layout mode switcher (horizontal/vertical)~~ DONE - db61252
- ~~DeliveryManagement pagination (5 sections)~~ DONE - db61252
- ~~Layout switcher button visibility fix~~ DONE - 68cab60
- ~~Submenu auto-collapse fix & i18n hardcoded strings~~ DONE - 994c622
- ~~Fixed React duplicate key warnings in AppPage~~ DONE
- ~~Fixed React duplicate key warnings in ProductManagement~~ DONE
- ~~Fixed React duplicate key warnings in ContractManagement~~ DONE
- ~~Fixed React duplicate key warnings in OrderManagement~~ DONE
- ~~Fixed React duplicate key warnings in DeliveryManagement~~ DONE
- ~~Fixed ProductManagement hardcoded locale~~ DONE
- ~~Restored financial management test data with payment ratios~~ DONE
- ~~Fixed Dashboard dailyProjects bug (dailyStats -> dailyProjects)~~ DONE
- ~~Fixed Dashboard missing useLocale()~~ DONE
- ~~Fixed ProductCodeGenerationV2 hardcoded locale~~ DONE
- ~~Updated department permissions with delivery sub-modules~~ DONE
- **Build verified**: `npx next build` passes cleanly

## 待办
- 测试交付管理回单附件显示 (base64 数据 URL 可能过大)
- 测试产品管理图片上传保存 (base64 存储)
- 验证合同看板/订单看板页面数据正确性
- 验证标签来自送货单抓取新增订单信息

## 已知问题
- 系统日志、登录统计、审批流配置、消息中心、审批管理、任务档案无演示数据 (正常行为)
- 送货单/发货/配送的签收栏附件使用 base64 存储，超大文件可能影响性能
