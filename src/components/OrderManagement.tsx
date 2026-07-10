"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { exportOrders } from "@/utils/excelExport";
import { generateImportTemplate, orderImportColumns } from "@/utils/excelImport";
import { Pencil, Trash2, Undo2, BellRing } from "lucide-react";
import { ResizableTable, Column } from "@/components/ResizableTable";
import { checkPermission, showNoPermissionAlert } from "@/lib/permissionUtils";
import { useTranslations } from "next-intl";

type OrderStatus = "active" | "completed" | "paused" | "cancelled";

interface OrderManagementProps {
  orders?: any[];
  setOrders?: (orders: any[]) => void;
}

export default function OrderManagement({ orders: externalOrders, setOrders: externalSetOrders }: OrderManagementProps = {}) {
  const t = useTranslations();
  const allOrderColumnKeys = ["createdAt", "orderNumber", "orderDate", "contractCode", "customerName", "projectName", "orderAmount", "collectedAmount", "pendingAmount", "paymentDetails", "status"];
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("orders-visible-columns");
      if (saved) {
        try {
          const arr = JSON.parse(saved);
          if (Array.isArray(arr) && arr.length > 0) return new Set(arr);
        } catch {}
      }
    }
    return new Set(allOrderColumnKeys);
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const columnDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("orders-visible-columns", JSON.stringify([...visibleColumns]));
  }, [visibleColumns]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (columnDropdownRef.current && !columnDropdownRef.current.contains(e.target as Node)) {
        setShowColumnDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleColumn = (key: string) => {
    setVisibleColumns(prev => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const selectAllColumns = () => setVisibleColumns(new Set(allOrderColumnKeys));

  // 使用外部传入的状态，如果没有则使用内部状态
  const [internalOrders, setInternalOrders] = useState<any[]>([]);
  const orders = externalOrders ?? internalOrders;
  const setOrders = externalSetOrders ?? setInternalOrders;

  const [contracts, setContracts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showOrderForm, setShowOrderForm] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [hasEditPermission, setHasEditPermission] = useState<boolean | null>(null);
  const [hasDeletePermission, setHasDeletePermission] = useState<boolean | null>(null);

  // 检查权限
  useEffect(() => {
    const checkPermissions = async () => {
      const edit = await checkPermission("orders", "edit");
      const deletePerm = await checkPermission("orders", "delete");
      setHasEditPermission(edit);
      setHasDeletePermission(deletePerm);
    };
    checkPermissions();
  }, []);

  // 高级查询状态
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [searchYear, setSearchYear] = useState("");
  const [searchMonth, setSearchMonth] = useState("");
  const [searchStartDate, setSearchStartDate] = useState("");
  const [searchEndDate, setSearchEndDate] = useState("");
  const [searchCustomerCode, setSearchCustomerCode] = useState("");
  const [searchStatus, setSearchStatus] = useState<OrderStatus | "">("");
  const [filteredCustomers, setFilteredCustomers] = useState<any[]>([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);

  const [orderForm, setOrderForm] = useState({
    orderNumber: "",
    orderDate: "",
    contractCode: "",
    customerCode: "",
    customerName: "",
    materialCode: "",
    projectName: "",
    specification: "",
    quantity: "",
    contractAmount: "", // 合同金额
    deliveryDate: "",
    actualDeliveryDate: "",
    status: "active" as OrderStatus,
    projectProgress: "",
    paymentTerms: "",
    orderAmount: "", // 订单金额 = 数量 * 合同金额
    prepayRatio: "",
    prepayAmount: "",
    prepayReceived: false,
    prepayStatus: "",
    prepayDate: "",
    prepayDueDate: "",
    prepayInvoiceAmount: "",
    prepayInvoiceDate: "",
    prepayInvoiced: false,
    prepayInvoiceNumber: "",
    arrivalAmount: "",
    arrivalReceived: false,
    arrivalStatus: "",
    arrivalDate: "",
    arrivalDueDate: "",
    arrivalInvoiceAmount: "",
    arrivalInvoiceDate: "",
    arrivalInvoiced: false,
    arrivalInvoiceNumber: "",
    arrivalRatio: "",
    acceptanceAmount: "",
    acceptanceReceived: false,
    acceptanceStatus: "",
    acceptanceDate: "",
    acceptanceDueDate: "",
    acceptanceInvoiceAmount: "",
    acceptanceInvoiceDate: "",
    acceptanceInvoiced: false,
    acceptanceInvoiceNumber: "",
    acceptanceRatio: "",
    warrantyRatio: "",
    warrantyAmount: "",
    warrantyReceived: false,
    warrantyStatus: "",
    warrantyDate: "",
    warrantyDueDate: "",
    warrantyInvoiceAmount: "",
    warrantyInvoiceDate: "",
    warrantyInvoiced: false,
    warrantyInvoiceNumber: "",
    notes: "",
    needApproval: false,
  });

  const [filteredContracts, setFilteredContracts] = useState<any[]>([]);
  const [showContractDropdown, setShowContractDropdown] = useState(false);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 财务数据联动
  const [projectFinancials, setProjectFinancials] = useState<any[]>([]);
  const [projectInvoices, setProjectInvoices] = useState<any[]>([]);

  useEffect(() => {
    if (orderForm.projectName) {
      fetch(`/api/finance?projectName=${encodeURIComponent(orderForm.projectName)}`)
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data) {
            setProjectFinancials(json.data.payments || []);
            setProjectInvoices(json.data.invoices || []);
          }
        })
        .catch(() => {
          setProjectFinancials([]);
          setProjectInvoices([]);
        });
    } else {
      setProjectFinancials([]);
      setProjectInvoices([]);
    }
  }, [orderForm.projectName]);

  // 分页状态
  const [pageSize, setPageSize] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("orders-page-size");
      if (saved) return parseInt(saved, 10);
    }
    return 20;
  });
  const [currentPage, setCurrentPage] = useState(1);

  // 视图状态
  const [viewType, setViewType] = useState<"table" | "card">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("orders-view-type");
      if (saved === "table" || saved === "card") return saved;
    }
    return "table";
  });

  // 保存pageSize到localStorage
  useEffect(() => {
    localStorage.setItem("orders-page-size", pageSize.toString());
  }, [pageSize]);

  // 保存viewType到localStorage
  useEffect(() => {
    localStorage.setItem("orders-view-type", viewType);
  }, [viewType]);

  // 处理页码变化
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  // 处理每页条数变化
  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1); // 重置到第一页
  };

  useEffect(() => {
    // 只在组件独立使用（没有外部orders）时才加载数据
    if (!externalOrders) {
      fetchOrders();
    } else {
      // 有外部 orders 时，直接设置加载完成
      setIsLoading(false);
    }
    fetchContracts();
    fetchCustomers();
  }, [externalOrders]);

  // 自动计算各阶段金额
  useEffect(() => {
    const orderAmount = parseFloat(orderForm.orderAmount) || 0;
    const prepayRatio = parseFloat(orderForm.prepayRatio) || 0;
    const arrivalRatio = parseFloat(orderForm.arrivalRatio) || 0;
    const acceptanceRatio = parseFloat(orderForm.acceptanceRatio) || 0;
    const warrantyRatio = parseFloat(orderForm.warrantyRatio) || 0;

    // 自动计算金额：预付金额 = 预付款比例 * 订单金额
    const prepayAmount = orderAmount * prepayRatio / 100;
    const arrivalAmount = orderAmount * arrivalRatio / 100;
    const acceptanceAmount = orderAmount * acceptanceRatio / 100;
    const warrantyAmount = orderAmount * warrantyRatio / 100;

    setOrderForm(prev => ({
      ...prev,
      prepayAmount: prepayAmount > 0 ? prepayAmount.toFixed(2) : "",
      arrivalAmount: arrivalAmount > 0 ? arrivalAmount.toFixed(2) : "",
      acceptanceAmount: acceptanceAmount > 0 ? acceptanceAmount.toFixed(2) : "",
      warrantyAmount: warrantyAmount > 0 ? warrantyAmount.toFixed(2) : "",
    }));
  }, [orderForm.orderAmount, orderForm.prepayRatio, orderForm.arrivalRatio, orderForm.acceptanceRatio, orderForm.warrantyRatio]);

  // 自动计算订单金额 = 数量 * 合同金额
  useEffect(() => {
    const quantity = parseFloat(orderForm.quantity) || 0;
    const contractAmount = parseFloat(orderForm.contractAmount) || 0;
    if (contractAmount <= 0) return;
    const calculatedAmount = (quantity * contractAmount).toFixed(2);
    
    setOrderForm(prev => {
      if (prev.orderAmount !== calculatedAmount) {
        return { ...prev, orderAmount: calculatedAmount };
      }
      return prev;
    });
  }, [orderForm.quantity, orderForm.contractAmount]);

  // 自动生成付款条件
  useEffect(() => {
    const parts = [];

    if (orderForm.prepayRatio) parts.push(t("order.prepaymentRatio", { ratio: orderForm.prepayRatio }));
    if (orderForm.arrivalRatio) parts.push(t("order.arrivalRatio", { ratio: orderForm.arrivalRatio }));
    if (orderForm.acceptanceRatio) parts.push(t("order.acceptanceRatio", { ratio: orderForm.acceptanceRatio }));
    if (orderForm.warrantyRatio) parts.push(t("order.warrantyRatio", { ratio: orderForm.warrantyRatio }));

    const paymentTerms = parts.length > 0 ? parts.join('、') : "";

    // 只有当付款条件确实改变时才更新，避免无限循环
    setOrderForm(prev => {
      if (prev.paymentTerms !== paymentTerms) {
        return { ...prev, paymentTerms };
      }
      return prev;
    });
  }, [orderForm.prepayRatio, orderForm.arrivalRatio, orderForm.acceptanceRatio, orderForm.warrantyRatio]);

  // 金额输入处理函数
  const handleAmountChange = (fieldName: string, value: string) => {
    // 只允许输入数字和一个小数点
    let processedValue = value.replace(/[^\d.]/g, '');

    // 确保只有一个小数点
    const parts = processedValue.split('.');
    if (parts.length > 2) {
      processedValue = parts[0] + '.' + parts.slice(1).join('');
    }

    // 限制小数点后最多两位
    if (parts.length === 2 && parts[1].length > 2) {
      processedValue = parts[0] + '.' + parts[1].slice(0, 2);
    }

    // 自动格式化：如果输入的是整数，自动补全 .00
    if (processedValue && !processedValue.includes('.')) {
      processedValue = parseFloat(processedValue).toFixed(2);
    } else if (processedValue && processedValue.endsWith('.')) {
      processedValue = processedValue + '00';
    } else if (processedValue && processedValue.includes('.') && parts[1].length === 1) {
      processedValue = processedValue + '0';
    }

    // 移除前导零（除非是 0.00）
    if (processedValue !== '0.00' && processedValue.startsWith('0') && !processedValue.startsWith('0.')) {
      processedValue = processedValue.replace(/^0+/, '');
      if (processedValue === '' || processedValue === '.') {
        processedValue = '0.00';
      }
    }

    setOrderForm({ ...orderForm, [fieldName]: processedValue });
  };

  // 比率输入处理函数
  const handleRatioChange = (fieldName: string, value: string) => {
    // 只允许输入数字
    let processedValue = value.replace(/[^\d]/g, '');

    // 移除前导零（除非是 0）
    if (processedValue !== '0' && processedValue.startsWith('0') && processedValue.length > 1) {
      processedValue = processedValue.replace(/^0+/, '');
      if (processedValue === '') {
        processedValue = '0';
      }
    }

    setOrderForm({ ...orderForm, [fieldName]: processedValue });
  };

  const fetchCustomers = async () => {
    try {
      const res = await fetch("/api/customers");
      const json = await res.json();
      if (json.success) {
        setCustomers(json.data);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    }
  };

  const fetchOrders = useCallback(async (keyword?: string, advancedParams?: {
    year?: string;
    month?: string;
    startDate?: string;
    endDate?: string;
    customerCode?: string;
    status?: string;
  }) => {
    try {
      const params = new URLSearchParams();

      if (keyword) {
        params.append("search", keyword);
      }

      if (advancedParams) {
        if (advancedParams.year) params.append("year", advancedParams.year);
        if (advancedParams.month) params.append("month", advancedParams.month);
        if (advancedParams.startDate) params.append("startDate", advancedParams.startDate);
        if (advancedParams.endDate) params.append("endDate", advancedParams.endDate);
        if (advancedParams.customerCode) params.append("customerCode", advancedParams.customerCode);
        if (advancedParams.status) params.append("status", advancedParams.status);
      }

      const url = params.toString() ? `/api/orders?${params.toString()}` : "/api/orders";
      const res = await fetch(url);
      const json = await res.json();
      if (json.success) {
        setOrders(json.data);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setIsLoading(false);
    }
  }, [setOrders]);

  const fetchContracts = async () => {
    try {
      const res = await fetch("/api/contracts");
      const json = await res.json();
      if (json.success) {
        setContracts(json.data);
      }
    } catch (error) {
      console.error("Error fetching contracts:", error);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const keyword = e.target.value;
    setSearchKeyword(keyword);
    fetchOrders(keyword);
  };

  // 高级查询处理函数
  const handleAdvancedSearch = () => {
    const params: any = {};

    if (searchYear) params.year = searchYear;
    if (searchMonth) params.month = searchMonth;
    if (searchStartDate) params.startDate = searchStartDate;
    if (searchEndDate) params.endDate = searchEndDate;
    if (searchCustomerCode) params.customerCode = searchCustomerCode;
    if (searchStatus) params.status = searchStatus;

    fetchOrders(searchKeyword || undefined, params);
  };

  // 重置高级查询
  const handleResetSearch = () => {
    setSearchYear("");
    setSearchMonth("");
    setSearchStartDate("");
    setSearchEndDate("");
    setSearchCustomerCode("");
    setSearchStatus("");
    setSearchKeyword("");
    fetchOrders();
  };

  // 客户选择相关
  const handleCustomerCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const code = e.target.value;
    setSearchCustomerCode(code);

    if (code) {
      const filtered = customers.filter((c) =>
        c.customerCode.toLowerCase().includes(code.toLowerCase())
      );
      setFilteredCustomers(filtered);
      setShowCustomerDropdown(true);
    } else {
      setFilteredCustomers([]);
      setShowCustomerDropdown(false);
    }
  };

  const handleCustomerSelect = (customer: any) => {
    setSearchCustomerCode(customer.customerCode);
    setShowCustomerDropdown(false);
  };

  const handleContractCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const code = e.target.value;
    setOrderForm({ ...orderForm, contractCode: code });

    if (code) {
      const filtered = contracts.filter((c) =>
        c.contractCode.toLowerCase().includes(code.toLowerCase())
      );
      setFilteredContracts(filtered);
      setShowContractDropdown(true);
    } else {
      setFilteredContracts([]);
      setShowContractDropdown(false);
    }
  };

  const handleContractSelect = (contract: any) => {
    // 检查合同状态
      if (contract.status === "inactive") {
        alert(t("order.contractInactive"));
        setShowContractDropdown(false);
      return;
    }

    // 格式化合同日期为 YYYY-MM-DD 格式
    const formatDate = (dateStr: string) => {
      if (!dateStr) return "";
      const date = new Date(dateStr);
      // 验证日期是否有效
      if (isNaN(date.getTime())) return "";
      return date.toISOString().split('T')[0];
    };

    setOrderForm({
      ...orderForm,
      orderDate: formatDate(contract.contractDate),
      projectName: contract.contractName,
      contractCode: contract.contractCode,
      customerCode: contract.customerCode,
      customerName: contract.customerName,
      contractAmount: contract.contractAmount || "", // 保存合同金额
    });
    setShowContractDropdown(false);
  };

  const handleMaterialCodeSearch = async () => {
    const code = orderForm.materialCode.trim();
    if (!code) return;

    setIsLoadingProduct(true);
    try {
      const res = await fetch(`/api/products/search?code=${encodeURIComponent(code)}&mode=exact`);
      const json = await res.json();

      if (json.success && json.data) {
        setOrderForm({
          ...orderForm,
          projectName: json.data.projectName || orderForm.projectName,
          specification: json.data.specification || orderForm.specification,
        });
      } else {
        alert(t("order.productNotFound"));
      }
    } catch (error) {
      console.error("Error searching product:", error);
      alert(t("order.productSearchFailed"));
    } finally {
      setIsLoadingProduct(false);
    }
  };

  const handleMaterialCodeKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleMaterialCodeSearch();
    }
  };

  const handleMaterialCodeChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const code = e.target.value;
    setOrderForm({ ...orderForm, materialCode: code });

    if (code) {
      try {
        const res = await fetch(`/api/products/search?code=${encodeURIComponent(code)}&mode=fuzzy`);
        const json = await res.json();
        if (json.success) {
          setFilteredProducts(json.data);
          setShowProductDropdown(true);
        } else {
          setFilteredProducts([]);
          setShowProductDropdown(false);
        }
      } catch (error) {
        console.error("Error searching products:", error);
        setFilteredProducts([]);
        setShowProductDropdown(false);
      }
    } else {
      setFilteredProducts([]);
      setShowProductDropdown(false);
    }
  };

  const handleProductSelect = (product: any) => {
    setOrderForm({
      ...orderForm,
      materialCode: product.materialCode,
      projectName: product.projectName,
      specification: product.specification || "",
    });
    setShowProductDropdown(false);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    // 检查合同状态
    if (orderForm.contractCode) {
      const contract = contracts.find(c => c.contractCode === orderForm.contractCode);
      if (contract && contract.status === "inactive") {
        alert(t("order.contractInactiveCreate"));
        return;
      }
    }

    try {
      // 先创建订单
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderForm),
      });

      if (res.ok) {
        const json = await res.json();

        // 自动创建审批申请
        try {
          // 获取当前用户信息
          const userStr = localStorage.getItem("user");
          const user = userStr ? JSON.parse(userStr) : null;

          if (!user || !user.id) {
             console.error(t("order.getUserInfoFailedCreateApproval"));
          } else {
            // 获取审批流程配置
            let currentApproverId = "00000000-0000-0000-0000-000000001000";
            let currentApproverName = t("order.systemAdmin");
            let totalSteps = "level1";
            let flowFound = false;
            
            try {
              const flowsRes = await fetch("/api/approval-flows?approvalType=new_order&includeDisabled=false");
              const flowsJson = await flowsRes.json();
              if (flowsJson.success && flowsJson.data && flowsJson.data.length > 0) {
                const flow = flowsJson.data[0];
                if (flow.level1ApproverId) {
                  currentApproverId = flow.level1ApproverId;
                  currentApproverName = flow.level1ApproverRole || t("order.approver");
                  flowFound = true;
                  if (flow.level3ApproverId) {
                    totalSteps = "level3";
                  } else if (flow.level2ApproverId) {
                    totalSteps = "level2";
                  }
                }
              }
            } catch (e) {
              console.warn(t("order.flowFetchWarn"), e);
            }
            if (!flowFound) {
              console.warn(t("order.noFlowWarn"));
            }

            // 创建审批申请
            const approvalRes = await fetch("/api/approvals", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                requestType: "order",
                requestId: json.data.id,
                title: t("order.approvalTitle", { identifier: orderForm.orderNumber || orderForm.projectName }),
                content: t("order.approvalContent", { customerName: orderForm.customerName, contractCode: orderForm.contractCode, projectName: orderForm.projectName, orderAmount: orderForm.orderAmount }),
                applicantId: user.id,
                applicantName: user.fullName || user.username,
                currentApproverId,
                currentApproverName,
                totalSteps,
                relatedData: JSON.stringify({
                  orderNumber: orderForm.orderNumber,
                  customerName: orderForm.customerName,
                  contractCode: orderForm.contractCode,
                  orderAmount: orderForm.orderAmount,
                }),
              }),
            });

            if (approvalRes.ok) {
              const approvalJson = await approvalRes.json();
            } else {
              console.error(t("order.createApprovalFailed"), await approvalRes.text());
              alert(t("order.createdButApprovalFailed"));
            }
          }
        } catch (approvalError) {
          console.error("Error creating approval:", approvalError);
          alert(t("order.createdButApprovalFailed"));
        }

        // 重新加载所有订单，不带搜索参数，确保订单看板能看到最新数据
        await fetchOrders();
        setShowOrderForm(false);
        resetOrderForm();
      } else {
        const json = await res.json();
        alert(json.error || t("order.createFailed"));
      }
    } catch (error) {
      console.error("Error creating order:", error);
      alert(t("order.createFailed"));
    }
  };

  const handleUpdateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;

    // 检查合同状态
    if (orderForm.contractCode) {
      const contract = contracts.find(c => c.contractCode === orderForm.contractCode);
      if (contract && contract.status === "inactive") {
        alert(t("order.contractInactiveUpdate"));
        return;
      }
    }

    // 检查是否已存在待审批的申请
    if (editingOrder.approvalStatus === "pending") {
      alert(t("order.pendingApprovalEdit"));
      return;
    }

    // 获取当前用户信息
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user || !user.id) {
      alert(t("order.getUserInfoFailed"));
      return;
    }

    // 确认提交审批
    if (!confirm(t("order.confirmEditApproval", { orderNumber: orderForm.orderNumber, projectName: orderForm.projectName }))) {
      return;
    }

    try {
      // 获取审批流程配置
      let currentApproverId = "00000000-0000-0000-0000-000000001000";
      let currentApproverName = t("order.systemAdmin");
      let totalSteps = "level1";
      let flowFound = false;
      
    try {
        const flowsRes = await fetch("/api/approval-flows?approvalType=edit_order&includeDisabled=false");
        const flowsJson = await flowsRes.json();
        if (flowsJson.success && flowsJson.data && flowsJson.data.length > 0) {
          const flow = flowsJson.data[0];
          if (flow.level1ApproverId) {
            currentApproverId = flow.level1ApproverId;
            currentApproverName = flow.level1ApproverRole || t("order.approver");
            flowFound = true;
            if (flow.level3ApproverId) {
              totalSteps = "level3";
            } else if (flow.level2ApproverId) {
              totalSteps = "level2";
            }
          }
        }
      } catch (e) {
        console.warn(t("order.flowFetchWarn"), e);
      }
      if (!flowFound) {
        console.warn(t("order.editFlowWarn"));
      }

      // 构建变更内容
      const changes: any = {};
      Object.keys(orderForm).forEach(key => {
        const newValue = orderForm[key as keyof typeof orderForm];
        const oldValue = (editingOrder as any)[key];
        if (newValue !== oldValue && newValue !== "" && newValue !== null) {
          changes[key] = { old: oldValue, new: newValue };
        }
      });

      // 创建审批申请
      const approvalRes = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestType: "order",
          requestId: editingOrder.id,
          title: t("order.editApprovalTitle", { identifier: orderForm.orderNumber || orderForm.projectName }),
          content: t("order.editApprovalContent", { orderNumber: orderForm.orderNumber, projectName: orderForm.projectName, customerName: orderForm.customerName, changes: JSON.stringify(changes, null, 2) }),
          applicantId: user.id,
          applicantName: user.fullName || user.username,
          currentApproverId,
          currentApproverName,
          totalSteps,
          relatedData: JSON.stringify({
            operation: "edit",
            orderId: editingOrder.id,
            orderNumber: orderForm.orderNumber,
            changes,
          }),
        }),
      });

      const approvalJson = await approvalRes.json();
      if (approvalJson.success) {
        alert(t("order.editApprovalSubmitted"));
        setEditingOrder(null);
        setShowOrderForm(false);
        resetOrderForm();
        await fetchOrders();
      } else {
          alert(t("order.submitApprovalFailed") + (approvalJson.error || t("order.unknownError")));
        }
      } catch (error) {
        console.error("Error creating edit approval:", error);
        alert(t("order.approvalSubmitFailedRetry"));
    }
  };

  const handleSyncOrderFinancial = async () => {
    if (!editingOrder) return;
    try {
      const financialData: Record<string, any> = {};
      const categories = ['prepay', 'arrival', 'acceptance', 'warranty'] as const;
      for (const cat of categories) {
        financialData[`${cat}Amount`] = (orderForm as any)[`${cat}Amount`] || '';
        financialData[`${cat}Date`] = (orderForm as any)[`${cat}Date`] || '';
        financialData[`${cat}Received`] = (orderForm as any)[`${cat}Received`] || false;
        financialData[`${cat}InvoiceAmount`] = (orderForm as any)[`${cat}InvoiceAmount`] || '';
        financialData[`${cat}InvoiceDate`] = (orderForm as any)[`${cat}InvoiceDate`] || '';
        financialData[`${cat}Invoiced`] = (orderForm as any)[`${cat}Invoiced`] || false;
      }

      const res = await fetch('/api/orders/sync-financial', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: editingOrder.id, ...financialData }),
      });
      const json = await res.json();
      if (json.success) {
        alert(t("order.syncFinancialDataSuccess"));
        await fetchOrders();
      } else {
        alert(t("order.syncFailed") + (json.error || t("order.unknownError")));
      }
    } catch (error) {
      console.error(t("order.syncFinancialDataFailed"), error);
      alert(t("order.syncFinancialDataFailedRetry"));
    }
  };

  const handleDeleteOrder = async (order: any) => {
    // 检查审批状态，如果正在审批中，不允许重复提交
    const approvalStatus = order.approvalStatus;
    if (approvalStatus === "pending") {
      alert(t("order.pendingDeleteApproval"));
      return;
    }

    if (!confirm(t("order.confirmDeleteOrder", { orderNumber: order.orderNumber, projectName: order.projectName }))) return;

    // 获取当前用户信息
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user || !user.id) {
      alert(t("order.getUserInfoFailedSubmitApproval"));
      return;
    }

    try {
      // 直接使用已有的 order 对象（已包含所有必要信息）
      const orderData = {
        id: order.id,
        orderNumber: order.orderNumber,
        projectName: order.projectName,
        customerName: order.customerName,
        amount: order.amount,
        specifications: order.specifications,
      };

      // 获取审批流程配置
      let currentApproverId = "00000000-0000-0000-0000-000000001000";
      let currentApproverName = t("order.systemAdmin");
      let totalSteps = "level1";
      let flowFound = false;
      
      try {
        const flowsRes = await fetch("/api/approval-flows?approvalType=delete_order&includeDisabled=false");
        const flowsJson = await flowsRes.json();
        if (flowsJson.success && flowsJson.data && flowsJson.data.length > 0) {
          const flow = flowsJson.data[0];
          if (flow.level1ApproverId) {
            currentApproverId = flow.level1ApproverId;
            currentApproverName = flow.level1ApproverRole || t("order.approver");
            flowFound = true;
            if (flow.level3ApproverId) {
              totalSteps = "level3";
            } else if (flow.level2ApproverId) {
              totalSteps = "level2";
            }
          }
        }
      } catch (e) {
        console.warn(t("order.flowFetchFailedUseDefault"), e);
      }
      if (!flowFound) {
        console.warn(t("order.noDeleteFlowConfig"));
      }

      // 创建删除订单审批记录

      const approvalRes = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          requestType: "order",
          requestId: order.id,
          title: t("order.deleteApprovalTitle", { projectName: orderData.projectName }),
          content: t("order.deleteApprovalContent", { orderNumber: orderData.orderNumber, projectName: orderData.projectName, customerName: orderData.customerName, amount: orderData.amount }),
          applicantId: user.id,
          applicantName: user.username || user.id,
          currentApproverId: currentApproverId,
          currentApproverName: currentApproverName,
          totalSteps: totalSteps,
          relatedData: {
            operation: "delete",
            orderId: order.id,
            orderNumber: orderData.orderNumber,
            projectName: orderData.projectName,
          },
        }),
      });

      const approvalJson = await approvalRes.json();
      
      if (approvalJson.success) {
        alert(t("order.deleteApprovalSubmitted"));
        await fetchOrders(searchKeyword);
      } else {
        alert(t("order.approvalSubmitFailed") + (approvalJson.error || t("order.unknownError")));
      }
    } catch (error) {
      console.error("Error creating delete approval:", error);
      alert(t("order.approvalSubmitFailedRetry"));
    }
  };

  const handleUrgeApproval = async (order: any) => {
    const approvalRequestId = order.approvalRequestId;
    if (!approvalRequestId) {
      alert(t("order.noAssociatedApproval"));
      return;
    }

    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) { alert(t("order.cannotGetUserInfo")); return; }
      const currentUser = JSON.parse(userStr);

      const res = await fetch(`/api/approvals/${approvalRequestId}`);
      const json = await res.json();
      if (!json.success || !json.data) {
        alert(t("order.cannotGetApprovalInfo"));
        return;
      }

      const approval = json.data;
      if (!approval.currentApproverId) {
        alert(t("order.noApproverToUrge"));
        return;
      }

      await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: currentUser.id,
          receiverId: approval.currentApproverId,
          title: t("order.urgeApprovalTitle", { orderNumber: order.orderNumber || t("order.order") }),
          content: t("order.urgeApprovalContent", { approverName: currentUser.fullName || currentUser.username || t("order.systemAdmin"), orderNumber: order.orderNumber || "-", customerName: order.customerName || "-", approvalNumber: approval.requestNumber || approvalRequestId }),
        }),
      });

      alert(t("order.urgeApprovalSent"));
    } catch (error) {
      console.error("Error urging approval:", error);
      alert(t("order.sendReminderFailed"));
    }
  };

  const handleCancelOrderApproval = async (order: any) => {
    const approvalRequestId = order.approvalRequestId;
    if (!approvalRequestId) {
      alert(t("order.noAssociatedApproval"));
      return;
    }

    if (!confirm(t("order.confirmCancelApproval"))) {
      return;
    }

    try {
      // 获取当前用户信息
      const userRes = await fetch("/api/auth/current-user");
      const userJson = await userRes.json();
      if (!userJson.success || !userJson.data) {
        alert(t("order.cannotGetUserInfo"));
        return;
      }
      const currentUser = userJson.data;

      const res = await fetch(`/api/approvals/${approvalRequestId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: currentUser.id }),
      });

      const json = await res.json();
      if (json.success) {
        alert(t("order.approvalCancelled"));
        await fetchOrders(searchKeyword);
      } else {
        alert(t("order.cancelApprovalFailed") + (json.error || t("order.unknownError")));
      }
    } catch (error) {
      console.error("Error cancelling approval:", error);
      alert(t("order.cancelApprovalFailedRetry"));
    }
  };

  const handleViewOrder = (order: any) => {
    handleEditOrder(order);
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        // 重新加载订单列表
        await fetchOrders();
      } else {
        const json = await res.json();
        alert(json.error || t("order.updateStatusFailed"));
      }
    } catch (error) {
      console.error("Error updating order status:", error);
      alert(t("order.updateOrderStatusFailed"));
    }
  };

  const handleEditOrder = async (order: any) => {
    const approvalStatus = order.approvalStatus;
    if (approvalStatus === "pending") {
      // 检查关联的审批请求是否仍存在
      if (order.approvalRequestId) {
        try {
          const checkRes = await fetch(`/api/approvals/${order.approvalRequestId}`);
          const checkJson = await checkRes.json();
          if (!checkJson.success) {
            // 审批请求已不存在，自动清除残留状态
            await fetch(`/api/orders/${order.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ approvalStatus: "none", approvalRequestId: null }),
            });
            order.approvalStatus = "none";
            order.approvalRequestId = null;
          } else {
            alert(t("order.pendingEditApproval"));
            return;
          }
        } catch {
          // 网络错误时保守处理
          alert(t("order.pendingEditApproval"));
          return;
        }
      } else {
        alert(t("order.pendingEditApproval"));
        return;
      }
    }

    // 重新从API获取最新的订单数据（确保财务管理同步的数据已加载）
    let freshOrder = order;
    try {
      const res = await fetch(`/api/orders/${order.id}`);
      const json = await res.json();
      if (json.success) {
        freshOrder = json.data;
      }
    } catch (e) {
      console.error(t("order.fetchLatestOrderFailed"), e);
    }

    setEditingOrder(freshOrder);
    const prepayInvoiced = freshOrder.prepayInvoiced || false;
    const arrivalInvoiced = freshOrder.arrivalInvoiced || false;
    const acceptanceInvoiced = freshOrder.acceptanceInvoiced || false;
    const warrantyInvoiced = freshOrder.warrantyInvoiced || false;
    const prepayAmt = freshOrder.prepayAmount ? parseFloat(freshOrder.prepayAmount).toFixed(2) : "";
    const arrivalAmt = freshOrder.arrivalAmount ? parseFloat(freshOrder.arrivalAmount).toFixed(2) : "";
    const acceptanceAmt = freshOrder.acceptanceAmount ? parseFloat(freshOrder.acceptanceAmount).toFixed(2) : "";
    const warrantyAmt = freshOrder.warrantyAmount ? parseFloat(freshOrder.warrantyAmount).toFixed(2) : "";

    setOrderForm({
      orderNumber: freshOrder.orderNumber || "",
      orderDate: freshOrder.orderDate ? freshOrder.orderDate.split('T')[0] : "",
      contractCode: freshOrder.contractCode || "",
      customerCode: freshOrder.customerCode || "",
      customerName: freshOrder.customerName || "",
      materialCode: freshOrder.materialCode || "",
      projectName: freshOrder.projectName || "",
      specification: freshOrder.specification || "",
      quantity: freshOrder.quantity || "",
      contractAmount: freshOrder.contractAmount || "",
      deliveryDate: freshOrder.deliveryDate ? freshOrder.deliveryDate.split('T')[0] : "",
      actualDeliveryDate: freshOrder.actualDeliveryDate ? freshOrder.actualDeliveryDate.split('T')[0] : "",
      status: freshOrder.status as OrderStatus,
      projectProgress: freshOrder.projectProgress || "",
      paymentTerms: freshOrder.paymentTerms || "",
      orderAmount: freshOrder.orderAmount ? parseFloat(freshOrder.orderAmount).toFixed(2) : "",
      prepayRatio: freshOrder.prepayRatio || "",
      prepayAmount: prepayAmt,
      prepayReceived: freshOrder.prepayReceived || false,
      prepayStatus: freshOrder.prepayStatus || "",
      prepayDate: freshOrder.prepayDate ? freshOrder.prepayDate.split('T')[0] : "",
      prepayDueDate: freshOrder.prepayDueDate ? freshOrder.prepayDueDate.split('T')[0] : "",
      prepayInvoiceAmount: prepayInvoiced ? prepayAmt : "",
      prepayInvoiceDate: freshOrder.prepayInvoiceDate ? freshOrder.prepayInvoiceDate.split('T')[0] : "",
      prepayInvoiced,
      prepayInvoiceNumber: freshOrder.prepayInvoiceNumber || "",
      arrivalAmount: arrivalAmt,
      arrivalReceived: freshOrder.arrivalReceived || false,
      arrivalStatus: freshOrder.arrivalStatus || "",
      arrivalDate: freshOrder.arrivalDate ? freshOrder.arrivalDate.split('T')[0] : "",
      arrivalDueDate: freshOrder.arrivalDueDate ? freshOrder.arrivalDueDate.split('T')[0] : "",
      arrivalInvoiceAmount: arrivalInvoiced ? arrivalAmt : "",
      arrivalInvoiceDate: freshOrder.arrivalInvoiceDate ? freshOrder.arrivalInvoiceDate.split('T')[0] : "",
      arrivalInvoiced,
      arrivalInvoiceNumber: freshOrder.arrivalInvoiceNumber || "",
      arrivalRatio: freshOrder.arrivalRatio || "",
      acceptanceAmount: acceptanceAmt,
      acceptanceReceived: freshOrder.acceptanceReceived || false,
      acceptanceStatus: freshOrder.acceptanceStatus || "",
      acceptanceDate: freshOrder.acceptanceDate ? freshOrder.acceptanceDate.split('T')[0] : "",
      acceptanceDueDate: freshOrder.acceptanceDueDate ? freshOrder.acceptanceDueDate.split('T')[0] : "",
      acceptanceInvoiceAmount: acceptanceInvoiced ? acceptanceAmt : "",
      acceptanceInvoiceDate: freshOrder.acceptanceInvoiceDate ? freshOrder.acceptanceInvoiceDate.split('T')[0] : "",
      acceptanceInvoiced,
      acceptanceInvoiceNumber: freshOrder.acceptanceInvoiceNumber || "",
      acceptanceRatio: freshOrder.acceptanceRatio || "",
      warrantyRatio: freshOrder.warrantyRatio || "",
      warrantyAmount: warrantyAmt,
      warrantyReceived: freshOrder.warrantyReceived || false,
      warrantyStatus: freshOrder.warrantyStatus || "",
      warrantyDate: freshOrder.warrantyDate ? freshOrder.warrantyDate.split('T')[0] : "",
      warrantyDueDate: freshOrder.warrantyDueDate ? freshOrder.warrantyDueDate.split('T')[0] : "",
      warrantyInvoiceAmount: warrantyInvoiced ? warrantyAmt : "",
      warrantyInvoiceDate: freshOrder.warrantyInvoiceDate ? freshOrder.warrantyInvoiceDate.split('T')[0] : "",
      warrantyInvoiced,
      warrantyInvoiceNumber: freshOrder.warrantyInvoiceNumber || "",
      notes: freshOrder.notes || "",
      needApproval: false,
    });
    setShowOrderForm(true);
  };

  const resetOrderForm = () => {
    setOrderForm({
      orderNumber: "",
      orderDate: "",
      contractCode: "",
      customerCode: "",
      customerName: "",
      materialCode: "",
      projectName: "",
      specification: "",
      quantity: "",
      contractAmount: "",
      deliveryDate: "",
      actualDeliveryDate: "",
      status: "active",
      projectProgress: "",
      paymentTerms: "",
      orderAmount: "",
      prepayRatio: "",
      prepayAmount: "",
      prepayReceived: false,
      prepayStatus: "",
      prepayDate: "",
      prepayDueDate: "",
      prepayInvoiceAmount: "",
      prepayInvoiceDate: "",
      prepayInvoiced: false,
      prepayInvoiceNumber: "",
      arrivalAmount: "",
      arrivalReceived: false,
      arrivalStatus: "",
      arrivalDate: "",
      arrivalDueDate: "",
      arrivalInvoiceAmount: "",
      arrivalInvoiceDate: "",
      arrivalInvoiced: false,
      arrivalInvoiceNumber: "",
      arrivalRatio: "",
      acceptanceAmount: "",
      acceptanceReceived: false,
      acceptanceStatus: "",
      acceptanceDate: "",
      acceptanceDueDate: "",
      acceptanceInvoiceAmount: "",
      acceptanceInvoiceDate: "",
      acceptanceInvoiced: false,
      acceptanceInvoiceNumber: "",
      acceptanceRatio: "",
      warrantyRatio: "",
      warrantyAmount: "",
      warrantyReceived: false,
      warrantyStatus: "",
      warrantyDate: "",
      warrantyDueDate: "",
      warrantyInvoiceAmount: "",
      warrantyInvoiceDate: "",
      warrantyInvoiced: false,
      warrantyInvoiceNumber: "",
      notes: "",
      needApproval: false,
    });
    setEditingOrder(null);
    setFilteredContracts([]);
    setShowContractDropdown(false);
    setFilteredProducts([]);
    setShowProductDropdown(false);
  };

  const handleExportOrders = async () => {
    if (orders.length === 0) {
      alert(t("order.noOrdersToExport"));
      return;
    }
    try {
      await exportOrders(orders);
      alert(t("order.exportSuccess"));
    } catch (error) {
      console.error("Error exporting orders:", error);
      alert(t("order.exportFailedRetry"));
    }
  };

  const handleDownloadTemplate = () => {
    generateImportTemplate(orderImportColumns, t("order.order"), t("order.title"));
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/orders/import', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (json.success) {
        const { total, success, failed, errors } = json.data;
        let message = t("order.importComplete", { total, success, failed });
        if (errors && errors.length > 0) {
          message += '\n\n' + t("order.importFailureDetails") + '\n' + errors.map((e: any) => t("order.importErrorDetail", { orderDate: e.orderDate, error: e.error })).join('\n');
        }
        alert(message);
        await fetchOrders(searchKeyword);
      } else {
        alert(json.error || t("order.importFailed"));
      }
    } catch (error) {
      console.error('Error importing orders:', error);
      alert(t("order.importFailedRetry"));
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "active":
        return t("order.statusActive");
      case "completed":
        return t("order.statusCompleted");
      case "paused":
        return t("order.statusPaused");
      case "cancelled":
        return t("order.statusCancelled");
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300";
      case "completed":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "paused":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300";
      case "cancelled":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  // 定义订单表格列配置
  const orderColumns: Column<any>[] = [
    {
      key: "createdAt",
      title: t("order.createdAt"),
      width: 160,
      sortable: true,
      render: (value, row) => row.createdAt ? new Date(row.createdAt).toLocaleString('zh-CN', { 
        year: 'numeric', 
        month: '2-digit', 
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }) : '-'
    },
    {
      key: "orderNumber",
      title: t("order.colOrderNumber"),
      width: 150,
      sortable: true,
      render: (value, row) => {
        // 检查是否所有款项已收完、票已开完
        const allPaymentReceived =
          row.prepayReceived &&
          row.arrivalReceived &&
          row.acceptanceReceived &&
          row.warrantyReceived;

        const allInvoicesIssued =
          !!row.prepayInvoiceNumber &&
          !!row.arrivalInvoiceNumber &&
          !!row.acceptanceInvoiceNumber &&
          !!row.warrantyInvoiceNumber;

        const isComplete = allPaymentReceived && allInvoicesIssued;

        // 状态提示标签
        let statusBadge = null;
        if (row.status === "paused") {
          statusBadge = (
            <div className="mt-1">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                  {t("order.orderPaused")}
              </span>
            </div>
          );
        } else if (row.status === "cancelled") {
          statusBadge = (
            <div className="mt-1">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                  {t("order.orderCancelled")}
              </span>
            </div>
          );
        } else if (isComplete) {
          statusBadge = (
            <div className="mt-1">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400">
                  ✓ {t("order.paymentComplete")}
              </span>
            </div>
          );
        }

        return (
          <div>
            <span
              className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer underline font-medium"
              onClick={() => handleViewOrder(row)}
            >
              {value || '-'}
            </span>
            {statusBadge}
          </div>
        );
      },
    },
    {
      key: "orderDate",
      title: t("order.colOrderDate"),
      width: 120,
      sortable: true,
      render: (value) => {
        if (!value) return '-';
        const date = new Date(value);
        return isNaN(date.getTime()) ? '-' : date.toLocaleDateString('zh-CN');
      },
    },
    {
      key: "contractCode",
      title: t("order.colContractCode"),
      width: 150,
      sortable: true,
      render: (value) => value || '-',
    },
    {
      key: "customerName",
      title: t("order.colCustomer"),
      width: 200,
      sortable: true,
      render: (_, row) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-white">{row.customerCode}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{row.customerName}</div>
        </div>
      ),
    },
    {
      key: "projectName",
      title: t("order.colProjectName"),
      width: 200,
      sortable: true,
      render: (value, row) => {
        if (!value) return '-';

        // 检查是否延期
        let overdueInfo = null;
        if (row.deliveryDate) {
          const deliveryDate = new Date(row.deliveryDate);
          const currentDate = new Date();

          // 重置时间为0点，只比较日期
          deliveryDate.setHours(0, 0, 0, 0);
          currentDate.setHours(0, 0, 0, 0);

          if (currentDate > deliveryDate) {
            const diffTime = currentDate.getTime() - deliveryDate.getTime();
            const overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            overdueInfo = (
              <span className="ml-2 text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full dark:text-red-400 dark:bg-red-900/30">
                {t("order.overdueDays", { days: overdueDays })}
              </span>
            );
          }
        }

        return (
          <div className="flex flex-col gap-1">
            <span className="text-gray-900 dark:text-white">{value}</span>
            {overdueInfo && <div className="mt-0.5">{overdueInfo}</div>}
          </div>
        );
      },
    },
    {
      key: "orderAmount",
      title: t("order.colOrderAmount"),
      width: 150,
      sortable: true,
      render: (value) => value ? `¥${Number(value).toLocaleString()}` : '-',
    },
    {
      key: "collectedAmount",
      title: t("order.colCollected"),
      width: 150,
      sortable: true,
      render: (_, row) => {
        // 只计算已确认收款的金额
        let collected = 0;
        if (row.prepayReceived) collected += parseFloat(row.prepayAmount || "0");
        if (row.arrivalReceived) collected += parseFloat(row.arrivalAmount || "0");
        if (row.acceptanceReceived) collected += parseFloat(row.acceptanceAmount || "0");
        if (row.warrantyReceived) collected += parseFloat(row.warrantyAmount || "0");
        return collected > 0 ? `¥${collected.toLocaleString()}` : '-';
      },
    },
    {
      key: "pendingAmount",
      title: t("order.colUncollected"),
      width: 150,
      sortable: true,
      render: (_, row) => {
        // 只计算未确认收款的金额
        let pending = 0;
        if (!row.prepayReceived) pending += parseFloat(row.prepayAmount || "0");
        if (!row.arrivalReceived) pending += parseFloat(row.arrivalAmount || "0");
        if (!row.acceptanceReceived) pending += parseFloat(row.acceptanceAmount || "0");
        if (!row.warrantyReceived) pending += parseFloat(row.warrantyAmount || "0");
        return pending > 0 ? `¥${pending.toLocaleString()}` : '-';
      },
    },
    {
      key: "paymentDetails",
      title: t("order.colPaymentDetails"),
      width: 220,
      sortable: false,
      render: (_, row) => {
        const items = [
          { label: t("order.prepayment"), amount: parseFloat(row.prepayAmount || "0"), received: row.prepayReceived },
          { label: t("order.arrivalPayment"), amount: parseFloat(row.arrivalAmount || "0"), received: row.arrivalReceived },
          { label: t("order.acceptancePayment"), amount: parseFloat(row.acceptanceAmount || "0"), received: row.acceptanceReceived },
          { label: t("order.warrantyPayment"), amount: parseFloat(row.warrantyAmount || "0"), received: row.warrantyReceived },
        ];
        const visible = items.filter(i => i.amount > 0);
        if (visible.length === 0) return '-';
        return (
          <div className="text-xs space-y-1">
            {visible.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between gap-1 text-gray-600 dark:text-gray-400">
                <span>{item.label}: ¥{Number(item.amount).toLocaleString()}</span>
                {item.received && (
                  <svg className="w-3.5 h-3.5 text-green-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                )}
              </div>
            ))}
          </div>
        );
      },
    },
    {
      key: "status",
      title: t("order.colStatus"),
      width: 120,
      sortable: true,
      render: (value, row) => (
        <select
          value={value}
          onChange={(e) => handleStatusChange(row.id, e.target.value as OrderStatus)}
          className={`text-xs font-medium px-2 py-1 rounded border cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${getStatusColor(value)} hover:opacity-80 transition-opacity`}
        >
          <option value="active">{t("order.statusActive")}</option>
          <option value="completed">{t("order.statusCompleted")}</option>
          <option value="paused">{t("order.statusPaused")}</option>
          <option value="cancelled">{t("order.statusCancelled")}</option>
        </select>
      ),
    },
    {
      key: "actions",
      title: t("order.colActions"),
      width: 120,
      sortable: false,
      render: (_, row) => {
        const approvalStatus = row.approvalStatus;
        const approvalRequestId = row.approvalRequestId;
        const isPending = approvalStatus === "pending";

        return (
          <div className="flex gap-1 items-center justify-end">
            <button
              onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleEditOrder(row); }}
              disabled={hasEditPermission === false}
              className={`p-1.5 rounded-md transition-colors ${hasEditPermission === false ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' : 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30'}`}
              title={hasEditPermission === false ? t("common.noPermission") : t("common.edit")}
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={() => { if (hasDeletePermission === false) { showNoPermissionAlert(); return; } handleDeleteOrder(row); }}
              disabled={hasDeletePermission === false}
              className={`p-1.5 rounded-md transition-colors ${hasDeletePermission === false ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' : 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30'}`}
              title={hasDeletePermission === false ? t("common.noPermission") : t("common.delete")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {isPending && approvalRequestId && (
              <button
                onClick={() => handleCancelOrderApproval(row)}
                className="p-1.5 rounded-md text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/30 transition-colors"
                title={t("order.cancelApproval")}
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}
            {isPending && approvalRequestId && (
              <button
                onClick={() => handleUrgeApproval(row)}
                className="p-1.5 rounded-md text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/30 transition-colors"
                title={t("order.urgeApproval")}
              >
                <BellRing className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  // 计算当前页面数据用于统计
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const currentPageOrders = orders.slice(startIndex, endIndex);
  const currentPageCount = currentPageOrders.length;
  const currentPageAmount = currentPageOrders.reduce((sum, order) => sum + (Number(order.orderAmount) || 0), 0);
  const totalCount = orders.length;
  const totalAmount = orders.reduce((sum, order) => sum + (Number(order.orderAmount) || 0), 0);
  const totalPages = Math.ceil(totalCount / pageSize) || 1;

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              {t("order.title")}
          </h2>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
              {t("order.description")}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDownloadTemplate}
            className="rounded-lg bg-gray-600 px-4 py-2 text-white transition-colors hover:bg-gray-700 dark:bg-gray-500 dark:hover:bg-gray-600"
          >
             {t("order.downloadTemplate")}
          </button>
          <button
            onClick={handleImportClick}
            disabled={isImporting}
            className="rounded-lg bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed dark:bg-green-500 dark:hover:bg-green-600"
          >
            {isImporting ? t("order.importing") : t("order.importExcel")}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={handleExportOrders}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
             {t("order.exportExcel")}
          </button>
          <button
            onClick={() => {
              resetOrderForm();
              setShowOrderForm(true);
            }}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
             {t("order.newOrder")}
          </button>
          <div className="relative" ref={columnDropdownRef}>
            <button
              onClick={() => setShowColumnDropdown(!showColumnDropdown)}
              className="group inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-gray-700 font-medium shadow-sm border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700 dark:hover:border-gray-600"
              title={t("order.columnSettings")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              <span className="hidden sm:inline">{t("order.columnSettings")}</span>
            </button>

            {showColumnDropdown && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 py-2">
                <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.selectColumns")}</span>
                  <button
                    onClick={selectAllColumns}
                    className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    {t("order.selectAll")}
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto py-1">
                  {allOrderColumnKeys.map(key => (
                    <label
                      key={key}
                      className="flex items-center gap-2 px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns.has(key)}
                        onChange={() => toggleColumn(key)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        {orderColumns.find(col => col.key === key)?.title || key}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 搜索框 */}
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={searchKeyword}
            onChange={handleSearch}
            placeholder={t("order.searchPlaceholder")}
            className="flex-1 rounded-md border border-gray-300 px-4 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          />
          <button
            onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
            className="rounded-lg bg-purple-600 px-4 py-2 text-white transition-colors hover:bg-purple-700 dark:bg-purple-500 dark:hover:bg-purple-600"
          >
            {showAdvancedSearch ? t("order.collapse") : t("order.advancedSearch")}
          </button>
        </div>

        {/* 高级查询面板 */}
        {showAdvancedSearch && (
          <div className="mt-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* 年度查询 */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.searchYear")}</label>
                <select
                  value={searchYear}
                  onChange={(e) => setSearchYear(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">{t("order.allYear")}</option>
                  {Array.from({ length: 10 }, (_, i) => {
                    const year = new Date().getFullYear() - i;
                    return <option key={year} value={year}>{year}</option>;
                  })}
                </select>
              </div>

              {/* 月度查询 */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.searchMonth")}</label>
                <select
                  value={searchMonth}
                  onChange={(e) => setSearchMonth(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  disabled={!searchYear}
                >
                  <option value="">{t("order.allMonth")}</option>
                  <option value="1">{t("order.month1")}</option>
                  <option value="2">{t("order.month2")}</option>
                  <option value="3">{t("order.month3")}</option>
                  <option value="4">{t("order.month4")}</option>
                  <option value="5">{t("order.month5")}</option>
                  <option value="6">{t("order.month6")}</option>
                  <option value="7">{t("order.month7")}</option>
                  <option value="8">{t("order.month8")}</option>
                  <option value="9">{t("order.month9")}</option>
                  <option value="10">{t("order.month10")}</option>
                  <option value="11">{t("order.month11")}</option>
                  <option value="12">{t("order.month12")}</option>
                </select>
              </div>

              {/* 日期范围查询 */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.startDate")}</label>
                <input
                  type="date"
                  value={searchStartDate}
                  onChange={(e) => setSearchStartDate(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.endDate")}</label>
                <input
                  type="date"
                  value={searchEndDate}
                  onChange={(e) => setSearchEndDate(e.target.value)}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
              </div>

              {/* 状态查询 */}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.colStatus")}</label>
                <select
                  value={searchStatus}
                  onChange={(e) => setSearchStatus(e.target.value as OrderStatus | "")}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="">{t("order.allStatus")}</option>
                  <option value="active">{t("order.statusActive")}</option>
                  <option value="completed">{t("order.statusCompleted")}</option>
                  <option value="paused">{t("order.statusPaused")}</option>
                  <option value="cancelled">{t("order.statusCancelled")}</option>
                </select>
              </div>

              {/* 客户查询 */}
              <div className="lg:col-span-3 relative">
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.customer")}</label>
                <input
                  type="text"
                  value={searchCustomerCode}
                  onChange={handleCustomerCodeChange}
                  onFocus={() => {
                    if (searchCustomerCode) {
                      const filtered = customers.filter((c) =>
                        c.customerCode.toLowerCase().includes(searchCustomerCode.toLowerCase())
                      );
                      setFilteredCustomers(filtered);
                    }
                    setShowCustomerDropdown(true);
                  }}
                  onBlur={() => setTimeout(() => setShowCustomerDropdown(false), 200)}
                  placeholder={t("order.customerSearchPlaceholder")}
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                />
                {showCustomerDropdown && filteredCustomers.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800 max-h-60 overflow-y-auto">
                    {filteredCustomers.map((customer, idx) => (
                      <div
                        key={customer.id ? `cust-${customer.id}` : `cust-fallback-${idx}`}
                        onClick={() => handleCustomerSelect(customer)}
                        className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-white"
                      >
                        <div className="font-medium">{customer.customerCode}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{customer.customerName}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* 查询按钮 */}
            <div className="mt-4 flex gap-2">
              <button
                onClick={handleAdvancedSearch}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                {t("order.search")}
              </button>
              <button
                onClick={handleResetSearch}
                className="rounded-lg bg-gray-600 px-4 py-2 text-white transition-colors hover:bg-gray-700 dark:bg-gray-500 dark:hover:bg-gray-600"
              >
                {t("order.reset")}
              </button>
            </div>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
           {t("common.loading")}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="text-lg font-medium text-gray-900 dark:text-white">
             {t("order.noOrders")}
          </p>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            {searchKeyword ? t("order.tryOtherKeywords") : t("order.createFirstOrder")}
          </p>
        </div>
      ) : (
        <>
                 {/* 视图切换 */}
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1 dark:bg-gray-700">
                    <button
                      onClick={() => setViewType("table")}
                      className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                        viewType === "table"
                          ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                          : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                      </svg>
                      {t("order.tableView")}
                    </button>
                    <button
                      onClick={() => setViewType("card")}
                      className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                        viewType === "card"
                          ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                          : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                      }`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      </svg>
                      {t("order.cardView")}
                    </button>
                  </div>
                </div>

                {viewType === "table" ? (
                  <ResizableTable
                    columns={orderColumns.filter(col => col.key === "actions" || visibleColumns.has(col.key))}
                    data={currentPageOrders}
                    storageKey="orders"
                    showPagination={false}
                  />
                ) : (
                  /* 卡片视图 */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {currentPageOrders.map((order, index) => (
                      <div
                        key={order.id ? `ord-${order.id}` : `ord-fallback-${index}`}
                        className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                      >
                        <div className="mb-3 flex items-start justify-between">
                          <div className="flex-1">
                            <h3 className="text-base font-semibold text-gray-900 dark:text-white line-clamp-1">
                              {order.projectName}
                            </h3>
                            {/* 延期提示 */}
                            {(() => {
                              if (order.deliveryDate) {
                                const deliveryDate = new Date(order.deliveryDate);
                                const currentDate = new Date();
                                deliveryDate.setHours(0, 0, 0, 0);
                                currentDate.setHours(0, 0, 0, 0);

                                if (currentDate > deliveryDate) {
                                  const diffTime = currentDate.getTime() - deliveryDate.getTime();
                                  const overdueDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                                  return (
                                    <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                                      {t("order.overdueDays", { days: overdueDays })}
                                    </p>
                                  );
                                }
                              }
                              return null;
                            })()}
                            <div className="flex items-center gap-2 flex-wrap mt-1">
                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                {order.orderNumber}
                              </p>
                              {order.status === "paused" && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400">
                                  {t("order.orderPaused")}
                                </span>
                              )}
                              {order.status === "cancelled" && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400">
                                  {t("order.orderCancelled")}
                                </span>
                              )}
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              order.status === "active"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                                : order.status === "completed"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                                : order.status === "paused"
                                ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                                : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                            }`}
                          >
                            {order.status === "active"
                              ? t("order.statusActive")
                              : order.status === "completed"
                              ? t("order.statusCompleted")
                              : order.status === "paused"
                              ? t("order.statusPaused")
                              : t("order.statusCancelled")}
                          </span>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="truncate">{order.customerName}</span>
                          </div>
                          {order.specification && (
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                              </svg>
                              <span className="truncate">{order.specification}</span>
                            </div>
                          )}
                          {order.quantity && (
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
                              </svg>
                              <span>{order.quantity}</span>
                            </div>
                          )}
                          {order.orderAmount && (
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="font-medium">¥{Number(order.orderAmount).toLocaleString()} {t("order.yuan")}</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleEditOrder(order); }}
                            disabled={hasEditPermission === false}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50'}`}
                            title={hasEditPermission === false ? t("common.noPermission") : t("common.edit")}
                          >
                            {t("common.edit")}
                          </button>
                          <button
                            onClick={() => { if (hasDeletePermission === false) { showNoPermissionAlert(); return; } handleDeleteOrder(order.id); }}
                            disabled={hasDeletePermission === false}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasDeletePermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500' : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50'}`}
                            title={hasDeletePermission === false ? t("common.noPermission") : t("common.delete")}
                          >
                            {t("common.delete")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 数据汇总 - 只统计当前页面 */}
                <div className="mt-4 rounded-lg border border-gray-200 bg-gradient-to-r from-red-50 to-red-100 p-4 dark:border-red-900 dark:from-red-900/20 dark:to-red-800/20">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-8">
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-600 text-white">
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{t("order.currentPageOrderCount")}</p>
                          <p className="text-lg font-bold text-gray-900 dark:text-white">
                            {currentPageCount} / {totalCount} {t("order.itemsUnit")}
                          </p>
                        </div>
                      </div>
                      <div className="h-10 w-px bg-gray-300 dark:bg-gray-600 hidden sm:block"></div>
                      <div className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-600 text-white">
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-xs text-gray-600 dark:text-gray-400">{t("order.currentPageOrderAmount")}</p>
                          <p className="text-lg font-bold text-gray-900 dark:text-white">
                            ¥{currentPageAmount.toLocaleString()} / ¥{totalAmount.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 分页控制 - 置于页面最底部 */}
                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {t("order.perPage")}:
                    </span>
                    <select
                      value={pageSize}
                      onChange={(e) => {
                        const newSize = parseInt(e.target.value, 10);
                        setPageSize(newSize);
                        setCurrentPage(1);
                      }}
                      className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="10">{t("order.itemsPerPage", { n: 10 })}</option>
                      <option value="20">{t("order.itemsPerPage", { n: 20 })}</option>
                      <option value="50">{t("order.itemsPerPage", { n: 50 })}</option>
                      <option value="100">{t("order.itemsPerPage", { n: 100 })}</option>
                    </select>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-2">
                    <span className="text-sm text-gray-600 dark:text-gray-400">
                      {t("order.totalRecords", { count: totalCount })}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => setCurrentPage(1)}
                        disabled={currentPage === 1}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                      >
                         {t("table.firstPage")}
                      </button>
                      <button
                        onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                        disabled={currentPage === 1}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                      >
                         {t("table.prevPage")}
                      </button>
                      <span className="text-sm text-gray-600 dark:text-gray-400 px-2">
                         {t("order.pageInfo", { current: currentPage, total: totalPages })}
                      </span>
                      <button
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(totalPages, prev + 1)
                          )
                        }
                        disabled={currentPage >= totalPages}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                      >
                         {t("table.nextPage")}
                      </button>
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        disabled={currentPage >= totalPages}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                      >
                         {t("table.lastPage")}
                      </button>
                    </div>
                  </div>
                  </div>
         </>
      )}

      {/* Order Form Modal */}
      {showOrderForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-2 md:p-4 overflow-y-auto">
          <div className="w-full max-w-6xl max-h-[95vh] md:max-h-[90vh] flex flex-col rounded-lg bg-white shadow-lg dark:bg-gray-800">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingOrder ? t("order.editOrder") : t("order.newOrder")}
              </h2>
              {editingOrder && (
                <button
                  type="button"
                  onClick={handleSyncOrderFinancial}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gradient-to-r from-cyan-500 to-cyan-600 text-white text-sm font-medium shadow-lg shadow-cyan-500/20 hover:from-cyan-400 hover:to-cyan-500 transition-all"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  {t("order.syncData")}
                </button>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <form id="orderForm" onSubmit={editingOrder ? handleUpdateOrder : handleCreateOrder}>
                <div className="space-y-6">
                  {/* 基本信息 */}
                  <div>
                    <h3 className="mb-4 text-lg font-medium text-gray-900 dark:text-white">{t("order.basicInfo")}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.orderNumber")}</label>
                        <input
                          type="text"
                          value={orderForm.orderNumber}
                          onChange={(e) => setOrderForm({ ...orderForm, orderNumber: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          placeholder={t("order.inputOrderNumber")}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.orderDate")}</label>
                        <input
                          type="date"
                          value={orderForm.orderDate}
                          onChange={(e) => setOrderForm({ ...orderForm, orderDate: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div className="lg:col-span-2 relative">
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.contractCode")}</label>
                        <input
                          type="text"
                          value={orderForm.contractCode}
                          onChange={handleContractCodeChange}
                          onFocus={() => {
                            if (orderForm.contractCode) {
                              const filtered = contracts.filter((c) =>
                                c.contractCode.toLowerCase().includes(orderForm.contractCode.toLowerCase())
                              );
                              setFilteredContracts(filtered);
                            }
                            setShowContractDropdown(true);
                          }}
                          onBlur={() => setTimeout(() => setShowContractDropdown(false), 200)}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          placeholder={t("order.inputContractCode")}
                        />
                        {showContractDropdown && filteredContracts.length > 0 && (
                          <div className="absolute z-10 mt-1 w-full max-w-4xl rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800 max-h-96 overflow-y-auto">
                            <table className="w-full text-sm">
                              <thead className="bg-gray-100 dark:bg-gray-700 sticky top-0">
                                <tr>
                                  <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thContractCode")}</th>
                                  <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thContractName")}</th>
                                  <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thContractDate")}</th>
                                  <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thCustomerInfo")}</th>
                                </tr>
                              </thead>
                              <tbody>
                                {filteredContracts.map((contract, idx) => (
                                  <tr
                                    key={contract.id ? `contract-${contract.id}` : `contract-fallback-${idx}`}
                                    className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 border-b dark:border-gray-700 last:border-0"
                                    onClick={() => handleContractSelect(contract)}
                                  >
                                    <td className="px-3 py-2 font-mono text-blue-600 dark:text-blue-400">{contract.contractCode}</td>
                                    <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{contract.contractName || '-'}</td>
                                    <td className="px-3 py-2 text-gray-700 dark:text-gray-300">
                                      {contract.contractDate 
                                        ? new Date(contract.contractDate).toLocaleDateString('zh-CN')
                                        : '-'
                                      }
                                    </td>
                                    <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{contract.customerName || '-'}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.customerCode")}</label>
                        <input
                          type="text"
                          disabled
                          value={orderForm.customerCode}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:disabled:bg-gray-800"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.customerName")}</label>
                        <input
                          type="text"
                          disabled
                          value={orderForm.customerName}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:disabled:bg-gray-800"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.materialCode")}</label>
                        <div className="flex gap-2 relative">
                          <input
                            type="text"
                            value={orderForm.materialCode}
                            onChange={handleMaterialCodeChange}
                            onKeyPress={handleMaterialCodeKeyPress}
                            onFocus={() => {
                              if (orderForm.materialCode) {
                                handleMaterialCodeChange({ target: { value: orderForm.materialCode } } as React.ChangeEvent<HTMLInputElement>);
                              }
                              setShowProductDropdown(true);
                            }}
                            onBlur={() => setTimeout(() => setShowProductDropdown(false), 200)}
                            className="flex-1 rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                            placeholder={t("order.materialCodePlaceholder")}
                          />
                          <button
                            type="button"
                            onClick={handleMaterialCodeSearch}
                            disabled={isLoadingProduct}
                            className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed dark:bg-blue-500 dark:hover:bg-blue-600"
                          >
                            {isLoadingProduct ? t("order.searching") : t("order.search")}
                          </button>
                          {showProductDropdown && filteredProducts.length > 0 && (
                            <div className="absolute z-10 mt-10 w-full max-w-4xl rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800 max-h-96 overflow-y-auto">
                              <table className="w-full text-sm">
                                <thead className="bg-gray-100 dark:bg-gray-700 sticky top-0">
                                  <tr>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thProductCode")}</th>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thProjectName")}</th>
                                    <th className="px-3 py-2 text-left font-semibold text-gray-700 dark:text-gray-200 border-b dark:border-gray-600">{t("order.thSpecification")}</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {filteredProducts.map((product, idx) => (
                                    <tr
                                      key={product.id ? `product-${product.id}` : `product-fallback-${idx}`}
                                      className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700 border-b dark:border-gray-700 last:border-0"
                                      onClick={() => handleProductSelect(product)}
                                    >
                                      <td className="px-3 py-2 font-mono text-blue-600 dark:text-blue-400">{product.materialCode}</td>
                                      <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{product.projectName}</td>
                                      <td className="px-3 py-2 text-gray-700 dark:text-gray-300">{product.specification || '-'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.projectName")}</label>
                        <input
                          type="text"
                          value={orderForm.projectName}
                          onChange={(e) => setOrderForm({ ...orderForm, projectName: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.specification")}</label>
                        <input
                          type="text"
                          value={orderForm.specification}
                          onChange={(e) => setOrderForm({ ...orderForm, specification: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.quantity")}</label>
                        <input
                          type="text"
                          value={orderForm.quantity}
                          onChange={(e) => setOrderForm({ ...orderForm, quantity: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.deliveryDate")}</label>
                        <input
                          type="date"
                          value={orderForm.deliveryDate}
                          onChange={(e) => setOrderForm({ ...orderForm, deliveryDate: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.actualDeliveryDate")}</label>
                        <input
                          type="date"
                          value={orderForm.actualDeliveryDate}
                          onChange={(e) => setOrderForm({ ...orderForm, actualDeliveryDate: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.orderAmount")}</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={orderForm.orderAmount}
                            onChange={(e) => {
                              // 只允许输入数字和一个小数点
                              let value = e.target.value.replace(/[^\d.]/g, '');

                              // 确保只有一个小数点
                              const parts = value.split('.');
                              if (parts.length > 2) {
                                value = parts[0] + '.' + parts.slice(1).join('');
                              }

                              // 限制小数点后最多两位
                              if (parts.length === 2 && parts[1].length > 2) {
                                value = parts[0] + '.' + parts[1].slice(0, 2);
                              }

                              // 自动格式化：如果输入的是整数，自动补全 .00
                              if (value && !value.includes('.')) {
                                value = parseFloat(value).toFixed(2);
                              } else if (value && value.endsWith('.')) {
                                value = value + '00';
                              } else if (value && value.includes('.') && parts[1].length === 1) {
                                value = value + '0';
                              }

                              // 移除前导零（除非是 0.00）
                              if (value !== '0.00' && value.startsWith('0') && !value.startsWith('0.')) {
                                value = value.replace(/^0+/, '');
                                if (value === '' || value === '.') {
                                  value = '0.00';
                                }
                              }

                              setOrderForm({ ...orderForm, orderAmount: value });
                            }}
                            placeholder="0.00"
                            className="w-full rounded-md border border-gray-300 px-3 py-2 pr-12 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                          />
                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400">{t("order.yuan")}</span>
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.paymentTermsLabel")} <span className="text-xs text-gray-500 dark:text-gray-400">({t("order.autoGenerated")})</span></label>
                        <input
                          type="text"
                          value={orderForm.paymentTerms}
                          disabled
                          placeholder={t("order.paymentTermsAuto")}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white disabled:bg-gray-100 disabled:text-gray-400 dark:disabled:bg-gray-600 dark:disabled:text-gray-500 disabled:cursor-not-allowed"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.status")}</label>
                        <select
                          value={orderForm.status}
                          onChange={(e) => setOrderForm({ ...orderForm, status: e.target.value as OrderStatus })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        >
                          <option value="active">{t("order.formStatusActive")}</option>
                          <option value="completed">{t("order.formStatusCompleted")}</option>
                          <option value="paused">{t("order.formStatusPaused")}</option>
                          <option value="cancelled">{t("order.formStatusCancelled")}</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{t("order.projectProgress")}</label>
                        <input
                          type="text"
                          value={orderForm.projectProgress}
                          onChange={(e) => setOrderForm({ ...orderForm, projectProgress: e.target.value })}
                          className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>

                  {/* 收款和开票信息 - 数据从财务管理模块自动读取 */}
                  <div>
                    <div className="mb-4">
                      <div className="flex items-center gap-2 mb-3">
                        <div className="w-1 h-5 rounded-full bg-green-500" />
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{t("order.paymentAndBilling")}</h3>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-600 border border-blue-200">
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                          {t("order.autoReadFromFinance")}
                        </span>
                      </div>
                      <div className="text-sm text-gray-500 space-y-0.5">
                        <div>{t("order.orderNo")}：{orderForm.orderNumber || '-'}　{t("order.customer")}：{orderForm.customerName || '-'}　{t("order.contractCodeLabel")}：{orderForm.contractCode || '-'}</div>
                      </div>
                    </div>

                    {/* 提醒横幅 */}
                    <div className="mb-4 p-3 rounded-lg border border-pink-200 bg-gradient-to-r from-pink-50 to-rose-50">
                      <div className="flex items-start gap-2">
                        <svg className="w-4 h-4 text-pink-500 mt-0.5 shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
                        <div className="text-xs text-pink-700">
                          {t("order.paymentReminder")}
                        </div>
                      </div>
                    </div>

                    {/* 收款与开票表格 */}
                    <div className="overflow-hidden rounded-lg border border-gray-200">
                      <table className="w-full">
                        <thead>
                          <tr className="bg-blue-50/50">
                            <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-600 border-b border-gray-200">{t("order.paymentCategory")}</th>
                            <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 border-b border-gray-200 w-20">{t("order.ratio")}</th>
                            <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 border-b border-gray-200 w-32">{t("order.dueDate")}</th>
                            <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-600 border-b border-gray-200">{t("order.amountYuan")}</th>
                            <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 border-b border-gray-200 w-24">{t("order.collectionStatus")}</th>
                            <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 border-b border-gray-200 w-32">{t("order.paymentDate")}</th>
                            <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 border-b border-gray-200 w-32">{t("order.invoiceDate")}</th>
                            <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-600 border-b border-gray-200 w-20">{t("order.invoiceStatus")}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {/* 预付款 */}
                          <tr className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-4 py-3">
                              <span className="text-sm font-medium text-gray-800">{t("order.prepaymentCategory")}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="relative">
                                <input
                                  type="text"
                                  value={orderForm.prepayRatio}
                                  onChange={(e) => handleRatioChange('prepayRatio', e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.prepayDueDate}
                                onChange={(e) => setOrderForm({ ...orderForm, prepayDueDate: e.target.value })}
                                className="w-full rounded border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-900 outline-none focus:border-green-500 [color-scheme:light]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                value={orderForm.prepayAmount}
                                disabled
                                className="w-full text-right rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-sm font-mono text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {(() => {
                                const s = orderForm.prepayStatus;
                                if (s === '收款完成') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>{t("order.collectionComplete")}</span>;
                                if (s === '部分收款') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 012 0v4a1 1 0 01-2 0V9zm1 7a1 1 0 110-2 1 1 0 010 2z" clipRule="evenodd" /></svg>{t("order.collectionPartial")}</span>;
                                return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 cursor-not-allowed">{t("order.collectionPending")}</span>;
                              })()}
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.prepayDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.prepayInvoiceDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {orderForm.prepayInvoiceNumber ? (
                                <span className="text-xs text-green-600 font-medium cursor-not-allowed">{t("order.invoiceComplete")}</span>
                              ) : (
                                <span className="text-xs text-gray-700 cursor-not-allowed">{t("order.invoicePending")}</span>
                              )}
                            </td>
                          </tr>

                          {/* 到货款 */}
                          <tr className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-4 py-3">
                              <span className="text-sm font-medium text-gray-800">{t("order.arrivalCategory")}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="relative">
                                <input
                                  type="text"
                                  value={orderForm.arrivalRatio}
                                  onChange={(e) => handleRatioChange('arrivalRatio', e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.arrivalDueDate}
                                onChange={(e) => setOrderForm({ ...orderForm, arrivalDueDate: e.target.value })}
                                className="w-full rounded border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-900 outline-none focus:border-green-500 [color-scheme:light]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                value={orderForm.arrivalAmount}
                                disabled
                                className="w-full text-right rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-sm font-mono text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {(() => {
                                const s = orderForm.arrivalStatus;
                                if (s === '收款完成') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>{t("order.collectionComplete")}</span>;
                                if (s === '部分收款') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 012 0v4a1 1 0 01-2 0V9zm1 7a1 1 0 110-2 1 1 0 010 2z" clipRule="evenodd" /></svg>{t("order.collectionPartial")}</span>;
                                return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 cursor-not-allowed">{t("order.collectionPending")}</span>;
                              })()}
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.arrivalDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.arrivalInvoiceDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {orderForm.arrivalInvoiceNumber ? (
                                <span className="text-xs text-green-600 font-medium cursor-not-allowed">{t("order.invoiceComplete")}</span>
                              ) : (
                                <span className="text-xs text-gray-700 cursor-not-allowed">{t("order.invoicePending")}</span>
                              )}
                            </td>
                          </tr>

                          {/* 验收款 */}
                          <tr className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-4 py-3">
                              <span className="text-sm font-medium text-gray-800">{t("order.acceptanceCategory")}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="relative">
                                <input
                                  type="text"
                                  value={orderForm.acceptanceRatio}
                                  onChange={(e) => handleRatioChange('acceptanceRatio', e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.acceptanceDueDate}
                                onChange={(e) => setOrderForm({ ...orderForm, acceptanceDueDate: e.target.value })}
                                className="w-full rounded border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-900 outline-none focus:border-green-500 [color-scheme:light]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                value={orderForm.acceptanceAmount}
                                disabled
                                className="w-full text-right rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-sm font-mono text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {(() => {
                                const s = orderForm.acceptanceStatus;
                                if (s === '收款完成') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>{t("order.collectionComplete")}</span>;
                                if (s === '部分收款') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 012 0v4a1 1 0 01-2 0V9zm1 7a1 1 0 110-2 1 1 0 010 2z" clipRule="evenodd" /></svg>{t("order.collectionPartial")}</span>;
                                return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 cursor-not-allowed">{t("order.collectionPending")}</span>;
                              })()}
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.acceptanceDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.acceptanceInvoiceDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {orderForm.acceptanceInvoiceNumber ? (
                                <span className="text-xs text-green-600 font-medium cursor-not-allowed">{t("order.invoiceComplete")}</span>
                              ) : (
                                <span className="text-xs text-gray-700 cursor-not-allowed">{t("order.invoicePending")}</span>
                              )}
                            </td>
                          </tr>

                          {/* 质保款 */}
                          <tr className="hover:bg-gray-50/50 transition-colors bg-rose-50/30">
                            <td className="px-4 py-3">
                              <span className="text-sm font-medium text-gray-800">{t("order.warrantyCategory")}</span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="relative">
                                <input
                                  type="text"
                                  value={orderForm.warrantyRatio}
                                  onChange={(e) => handleRatioChange('warrantyRatio', e.target.value)}
                                  placeholder="0"
                                  className="w-full text-center rounded border border-gray-300 px-2 py-1.5 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none"
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.warrantyDueDate}
                                onChange={(e) => setOrderForm({ ...orderForm, warrantyDueDate: e.target.value })}
                                className="w-full rounded border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-900 outline-none focus:border-green-500 [color-scheme:light]"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="text"
                                value={orderForm.warrantyAmount}
                                disabled
                                className="w-full text-right rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-sm font-mono text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {(() => {
                                const s = orderForm.warrantyStatus;
                                if (s === '收款完成') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>{t("order.collectionComplete")}</span>;
                                if (s === '部分收款') return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-600 cursor-not-allowed"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9 9a1 1 0 012 0v4a1 1 0 01-2 0V9zm1 7a1 1 0 110-2 1 1 0 010 2z" clipRule="evenodd" /></svg>{t("order.collectionPartial")}</span>;
                                return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700 cursor-not-allowed">{t("order.collectionPending")}</span>;
                              })()}
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.warrantyDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3">
                              <input
                                type="date"
                                value={orderForm.warrantyInvoiceDate}
                                disabled
                                className="w-full rounded border border-gray-200 bg-gray-50 px-2 py-1.5 text-xs text-gray-400 cursor-not-allowed outline-none"
                              />
                            </td>
                            <td className="px-4 py-3 text-center">
                              {orderForm.warrantyInvoiceNumber ? (
                                <span className="text-xs text-green-600 font-medium cursor-not-allowed">{t("order.invoiceComplete")}</span>
                              ) : (
                                <span className="text-xs text-gray-700 cursor-not-allowed">{t("order.invoicePending")}</span>
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    {/* 备注 */}
                    <div className="mt-4">
                      <label className="mb-1 block text-xs font-medium text-gray-700">{t("order.notes")}</label>
                      <textarea
                        value={orderForm.notes}
                        onChange={(e) => setOrderForm({ ...orderForm, notes: e.target.value })}
                        rows={3}
                        placeholder={t("order.notesPlaceholder")}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none resize-none"
                      />
                    </div>
                  </div>
                </div>
              </form>
            </div>
            <div className="p-4 md:p-6 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-0 bg-white dark:bg-gray-800">
              <button
                type="button"
                onClick={() => {
                  setShowOrderForm(false);
                  resetOrderForm();
                }}
                className="w-full sm:w-auto rounded-lg bg-blue-600 px-4 py-4 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                {t("common.cancel")}
              </button>
              <button
                type="submit"
                form="orderForm"
                className="w-full sm:w-auto rounded-lg bg-green-600 px-4 py-4 text-white hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600"
              >
                {editingOrder ? t("common.save") : t("common.create")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
