"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useTranslations } from 'next-intl';
import { exportContracts } from "@/utils/excelExport";
import { generateImportTemplate, contractImportColumns } from "@/utils/excelImport";
import { Pencil, Trash2, Undo2, Unlock, BellRing } from "lucide-react";
import { ResizableTable, Column } from "@/components/ResizableTable";
import { checkPermission, showNoPermissionAlert } from "@/lib/permissionUtils";

type ContractStatus = "active" | "inactive";

export default function ContractManagement() {
  const t = useTranslations("contract");
  const allContractColumnKeys = ["createdAt", "contractCode", "contractName", "contractDate", "customerName", "contractAmount", "technicalManager", "procurementManager", "attachments", "status"];
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("contracts-visible-columns");
      if (saved) {
        try {
          const arr = JSON.parse(saved);
          if (Array.isArray(arr) && arr.length > 0) return new Set(arr);
        } catch {}
      }
    }
    return new Set(allContractColumnKeys);
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const columnDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("contracts-visible-columns", JSON.stringify([...visibleColumns]));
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

  const selectAllColumns = () => setVisibleColumns(new Set(allContractColumnKeys));
  const [contracts, setContracts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showContractForm, setShowContractForm] = useState(false);
  const [editingContract, setEditingContract] = useState<any>(null);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [hasEditPermission, setHasEditPermission] = useState<boolean | null>(null);
  const [hasDeletePermission, setHasDeletePermission] = useState<boolean | null>(null);

  // 检查权限
  useEffect(() => {
    const checkPermissions = async () => {
      const edit = await checkPermission("contracts", "edit");
      const deletePerm = await checkPermission("contracts", "delete");
      setHasEditPermission(edit);
      setHasDeletePermission(deletePerm);
    };
    checkPermissions();
  }, []);

  const [contractForm, setContractForm] = useState({
    contractCode: "",
    contractName: "",
    contractDate: "",
    customerName: "",
    customerCode: "",
    customerId: "",
    contractAmount: "",
    technicalManager: "",
    technicalPhone: "",
    procurementManager: "",
    procurementPhone: "",
    attachment1Url: "", // 技术协议
    attachment2Url: "", // 项目合同
    attachment3Url: "", // 订单
    status: "active" as ContractStatus,
    needApproval: false,
  });

  const [filteredCustomers, setFilteredCustomers] = useState<any[]>([]);
  const [showCustomerDropdown, setShowCustomerDropdown] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 分页状态
  const [pageSize, setPageSize] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("contracts-page-size");
      if (saved) return parseInt(saved, 10);
    }
    return 20;
  });
  const [currentPage, setCurrentPage] = useState(1);

  // 视图状态
  const [viewType, setViewType] = useState<"table" | "card">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("contracts-view-type");
      if (saved === "table" || saved === "card") return saved;
    }
    return "table";
  });

  // 保存pageSize到localStorage
  useEffect(() => {
    localStorage.setItem("contracts-page-size", pageSize.toString());
  }, [pageSize]);

  // 保存viewType到localStorage
  useEffect(() => {
    localStorage.setItem("contracts-view-type", viewType);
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
    fetchContracts();
    fetchCustomers();
  }, []);

  const fetchContracts = useCallback(async (keyword?: string) => {
    try {
      const url = keyword
        ? `/api/contracts?search=${encodeURIComponent(keyword)}`
        : "/api/contracts";
      const res = await fetch(url);
      const json = await res.json();
      if (json.success) {
        setContracts(json.data);
      }
    } catch (error) {
      console.error("Error fetching contracts:", error);
    } finally {
      setIsLoading(false);
    }
  }, [setContracts]);

  const fetchCustomers = useCallback(async () => {
    try {
      const res = await fetch("/api/customers");
      const json = await res.json();
      if (json.success) {
        setCustomers(json.data.filter((c: any) => c.status === "active"));
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    }
  }, [setCustomers]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const keyword = e.target.value;
    setSearchKeyword(keyword);
    fetchContracts(keyword);
  };

  const handleCustomerNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setContractForm({ ...contractForm, customerName: name });

    if (name) {
      const filtered = customers.filter((c) =>
        c.customerName.toLowerCase().includes(name.toLowerCase())
      );
      setFilteredCustomers(filtered);
      setShowCustomerDropdown(true);
    } else {
      setFilteredCustomers([]);
      setShowCustomerDropdown(false);
    }
  };

  const handleCustomerSelect = async (customer: any) => {
    // 先填充客户基本信息
    setContractForm({
      ...contractForm,
      customerName: customer.customerName,
      customerCode: customer.customerCode,
      customerId: customer.id,
    });
    setShowCustomerDropdown(false);

    // 获取客户联系人信息
    try {
      const res = await fetch(`/api/customers/${customer.id}/contacts`);
      const json = await res.json();
      if (json.success) {
        const contacts = json.data;
        // 查找技术负责人
        const technicalContact = contacts.find(
          (c: any) => c.contactType === "technical"
        );
        // 查找采购负责人
        const procurementContact = contacts.find(
          (c: any) => c.contactType === "procurement"
        );

        // 填充联系人信息
        setContractForm((prev) => ({
          ...prev,
          technicalManager: technicalContact?.contactName || "",
          technicalPhone: technicalContact?.contactPhone || "",
          procurementManager: procurementContact?.contactName || "",
          procurementPhone: procurementContact?.contactPhone || "",
        }));
      }
    } catch (error) {
      console.error("Error fetching customer contacts:", error);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    attachmentType: "attachment1" | "attachment2" | "attachment3"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const json = await res.json();
      if (json.success) {
        if (attachmentType === "attachment1") {
          setContractForm({ ...contractForm, attachment1Url: json.data.url });
        } else if (attachmentType === "attachment2") {
          setContractForm({ ...contractForm, attachment2Url: json.data.url });
        } else if (attachmentType === "attachment3") {
          setContractForm({ ...contractForm, attachment3Url: json.data.url });
        }
      } else {
        alert(json.error || t("fileUploadFailed"));
      }
    } catch (error) {
      console.error("Error uploading file:", error);
      alert(t("fileUploadFailed"));
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateContract = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!contractForm.customerId) {
      alert(t("pleaseSelectCustomer"));
      return;
    }

    try {
      const res = await fetch("/api/contracts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contractForm),
      });

      if (res.ok) {
        const json = await res.json();

        // 自动创建审批申请
        try {
          // 获取当前用户信息
          const userStr = localStorage.getItem("user");
          const user = userStr ? JSON.parse(userStr) : null;

          if (!user || !user.id) {
            console.error("获取用户信息失败，无法创建审批申请");
          } else {
            // 获取审批流程配置
            let currentApproverId = "1";
            let currentApproverName = t("defaultApprover");
            let totalSteps = "level1";
            
            try {
              const flowsRes = await fetch("/api/approval-flows?approvalType=new_contract&includeDisabled=false");
              const flowsJson = await flowsRes.json();
              if (flowsJson.success && flowsJson.data && flowsJson.data.length > 0) {
                const flow = flowsJson.data[0];
                if (flow.level1ApproverId) {
                  currentApproverId = flow.level1ApproverId;
                  currentApproverName = flow.level1ApproverRole || t("approver");
                  if (flow.level3ApproverId) {
                    totalSteps = "level3";
                  } else if (flow.level2ApproverId) {
                    totalSteps = "level2";
                  }
                }
              }
            } catch (e) {
              console.warn("获取审批流程失败，使用默认配置:", e);
            }

            // 创建审批申请
            const approvalRes = await fetch("/api/approvals", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                requestType: "contract",
                requestId: json.data.id,
                title: t("approvalTitleCreate", { name: contractForm.contractName }),
                content: t("approvalContentCreate", { contractCode: contractForm.contractCode, contractName: contractForm.contractName, customerName: contractForm.customerName, contractAmount: contractForm.contractAmount }),
                applicantId: user.id,
                applicantName: user.fullName || user.username,
                currentApproverId,
                currentApproverName,
                totalSteps,
                relatedData: JSON.stringify({
                  contractCode: contractForm.contractCode,
                  contractName: contractForm.contractName,
                  customerName: contractForm.customerName,
                  contractAmount: contractForm.contractAmount,
                }),
              }),
            });

            if (approvalRes.ok) {
              const approvalJson = await approvalRes.json();
            } else {
              console.error("创建审批申请失败:", await approvalRes.text());
              alert(t("contractCreatedApprovalFailed"));
            }
          }
        } catch (approvalError) {
          console.error("Error creating approval:", approvalError);
          alert(t("contractCreatedApprovalFailed"));
        }

        await fetchContracts(searchKeyword);
        setShowContractForm(false);
        resetContractForm();
      } else {
        const json = await res.json();
        alert(json.error || t("createFailed"));
      }
    } catch (error) {
      console.error("Error creating contract:", error);
      alert(t("contractCreateFailed"));
    }
  };

  const handleUpdateContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingContract) return;

    if (!contractForm.customerId) {
      alert(t("pleaseSelectCustomer"));
      return;
    }

    if (editingContract.approvalStatus === "pending") {
      alert(t("contractPendingApprovalWarning"));
      return;
    }

    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user || !user.id) {
      alert(t("getUserInfoFailed"));
      return;
    }

    if (!confirm(t("confirmEditApproval", { contractCode: contractForm.contractCode, contractName: contractForm.contractName }))) {
      return;
    }

    try {
      // 获取合同原始数据用于比较变更内容
      const contractRes = await fetch(`/api/contracts/${editingContract.id}`);
      const contractJson = await contractRes.json();
      if (!contractJson.success) {
        alert(t("getContractInfoFailed"));
        return;
      }
      const originalData = contractJson.data;

      // 计算变更内容
      const updates: Record<string, { old: any; new: any }> = {};
      const fieldsToCompare = [
        { key: 'contractName', label: t('fieldContractName') },
        { key: 'contractDate', label: t('fieldContractDate') },
        { key: 'customerName', label: t('fieldCustomerName') },
        { key: 'contractAmount', label: t('fieldContractAmount') },
        { key: 'technicalManager', label: t('fieldTechnicalManager') },
        { key: 'technicalPhone', label: t('fieldTechnicalPhone') },
        { key: 'procurementManager', label: t('fieldProcurementManager') },
        { key: 'procurementPhone', label: t('fieldProcurementPhone') },
      ];

      fieldsToCompare.forEach(({ key, label }) => {
        const oldValue = originalData[key] || '';
        const newValue = (contractForm as any)[key] || '';
        if (oldValue !== newValue) {
          updates[key] = { old: oldValue, new: newValue };
        }
      });

      // 创建编辑合同审批记录
      const approvalRes = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          requestType: "contract",
          requestId: editingContract.id,
          title: t("approvalTitleEdit", { name: contractForm.contractName }),
          content: t("approvalContentEdit", { contractCode: contractForm.contractCode, contractName: contractForm.contractName, changes: Object.keys(updates).length > 0 ? Object.entries(updates).map(([key, { old: oldVal, new: newVal }]) => `${fieldsToCompare.find(f => f.key === key)?.label || key}：${oldVal || t('emptyValue')} → ${newVal || t('emptyValue')}`).join('\n') : t('noChanges') }),
          applicantId: user.id,
          applicantName: user.fullName || user.username,
          totalSteps: "level1",
          relatedData: JSON.stringify({
            contractId: editingContract.id,
            contractCode: contractForm.contractCode,
            contractName: contractForm.contractName,
            updates: updates,
          }),
        }),
      });

      if (approvalRes.ok) {
        const approvalJson = await approvalRes.json();
        if (approvalJson.success) {
          alert(t("approvalSubmitted"));
          await fetchContracts(searchKeyword);
          setEditingContract(null);
          setShowContractForm(false);
          resetContractForm();
        } else {
          alert(approvalJson.error || t("submitApprovalFailed"));
        }
      } else {
        const json = await approvalRes.json();
        alert(json.error || t("submitApprovalFailed"));
      }
    } catch (error) {
      console.error("Error updating contract:", error);
      alert(t("revokeApprovalFailed"));
    }
  };

  const handleDeleteContract = async (contract: any) => {
    const approvalStatus = contract.approvalStatus;
    if (approvalStatus === "pending") {
      alert(t("contractApprovalPendingCannotDelete"));
      return;
    }

    if (!confirm(t("confirmDeleteContract", { contractCode: contract.contractCode, contractName: contract.contractName }))) return;

    // 获取当前用户信息
    const userStr = localStorage.getItem("user");
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user || !user.id) {
      alert(t("getUserInfoFailed") + "，" + t("contractCreatedApprovalFailed"));
      return;
    }

    try {
      const contractRes = await fetch(`/api/contracts/${contract.id}`);
      const contractJson = await contractRes.json();
      if (!contractJson.success) {
        alert(t("getContractInfoFailed"));
        return;
      }
      const contractData = contractJson.data;

      let currentApproverId = "1";
      let currentApproverName = t("defaultApprover");
      let totalSteps = "level1";
      
      try {
        const flowsRes = await fetch("/api/approval-flows?approvalType=delete_contract&includeDisabled=false");
        const flowsJson = await flowsRes.json();
        if (flowsJson.success && flowsJson.data && flowsJson.data.length > 0) {
          const flow = flowsJson.data[0];
          if (flow.level1ApproverId) {
            currentApproverId = flow.level1ApproverId;
            currentApproverName = flow.level1ApproverRole || t("approver");
            if (flow.level3ApproverId) {
              totalSteps = "level3";
            } else if (flow.level2ApproverId) {
              totalSteps = "level2";
            }
          }
        }
      } catch (e) {
        console.warn("获取审批流程失败，使用默认配置:", e);
      }

      const approvalRes = await fetch("/api/approvals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          requestType: "contract",
          requestId: contract.id,
          title: t("approvalTitleDelete", { name: contractData.contractName }),
          content: t("approvalContentDelete", { contractCode: contractData.contractCode, contractName: contractData.contractName, customerName: contractData.customerName, contractAmount: contractData.contractAmount }),
          applicantId: user.id,
          applicantName: user.username || user.id,
          currentApproverId,
          currentApproverName,
          totalSteps,
          relatedData: JSON.stringify({
            operation: "delete",
            contractId: contract.id,
            contractCode: contractData.contractCode,
            contractName: contractData.contractName,
          }),
        }),
      });

      const approvalJson = await approvalRes.json();
      if (approvalJson.success) {
        alert(t("deleteApprovalSubmitted"));
        await fetchContracts(searchKeyword);
      } else {
        alert(t("submitApprovalFailed") + "：" + (approvalJson.error || t("createFailed")));
      }
    } catch (error) {
      console.error("Error creating delete approval:", error);
      alert(t("revokeApprovalFailed"));
    }
  };

  const handleStatusChange = async (contractId: string, newStatus: ContractStatus) => {
    try {
      const res = await fetch(`/api/contracts/${contractId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await fetchContracts(searchKeyword);
      } else {
        const json = await res.json();
        alert(json.error || t("updateStatusFailed"));
      }
    } catch (error) {
      console.error("Error updating contract status:", error);
      alert(t("updateContractStatusFailed"));
    }
  };

  const handleViewContract = (contract: any) => {
    handleEditContract(contract);
  };

  const handleEditContract = (contract: any) => {
    if (contract.approvalStatus === "pending") {
      alert(t("contractApprovalPendingCannotEdit"));
      return;
    }

    setEditingContract(contract);
    setContractForm({
      contractCode: contract.contractCode,
      contractName: contract.contractName,
      contractDate: contract.contractDate ? contract.contractDate.split('T')[0] : "",
      customerName: contract.customerName,
      customerCode: contract.customerCode,
      customerId: contract.customerId,
      contractAmount: contract.contractAmount || "",
      technicalManager: contract.technicalManager || "",
      technicalPhone: contract.technicalPhone || "",
      procurementManager: contract.procurementManager || "",
      procurementPhone: contract.procurementPhone || "",
      attachment1Url: contract.attachment1Url || "", // 技术协议
      attachment2Url: contract.attachment2Url || "", // 项目合同
      attachment3Url: contract.attachment3Url || "", // 订单
      status: contract.status as ContractStatus,
      needApproval: false, // 编辑时不允许修改审批状态
    });
    setShowContractForm(true);
  };

  const handleCancelContractApproval = async (contract: any) => {
    const approvalRequestId = contract.approvalRequestId;
    if (!approvalRequestId) {
      alert(t("noApprovalToRevoke"));
      return;
    }

    if (!confirm(t("confirmRevokeApproval"))) {
      return;
    }

    try {
      const userRes = await fetch("/api/auth/current-user");
      const userJson = await userRes.json();
      if (!userJson.success || !userJson.data) {
        alert(t("getUserInfoFailed"));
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
        alert(t("approvalRevoked"));
        await fetchContracts(searchKeyword);
      } else {
        alert(t("revokeApprovalFailed") + "：" + (json.error || t("createFailed")));
      }
    } catch (error) {
      console.error("Error cancelling approval:", error);
      alert(t("revokeApprovalFailed"));
    }
  };

  const handleUrgeApproval = async (contract: any) => {
    const approvalRequestId = contract.approvalRequestId;
    if (!approvalRequestId) {
      alert(t("noApprovalToUrge"));
      return;
    }

    try {
      const userStr = localStorage.getItem("user");
      if (!userStr) { alert(t("cannotGetUserInfo")); return; }
      const currentUser = JSON.parse(userStr);

      const res = await fetch(`/api/approvals/${approvalRequestId}`);
      const json = await res.json();
      if (!json.success || !json.data) {
        alert(t("getApprovalInfoFailed"));
        return;
      }

      const approval = json.data;
      if (!approval.currentApproverId) {
        alert(t("noApproverToRemind"));
        return;
      }

      await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderId: currentUser.id,
          receiverId: approval.currentApproverId,
          title: t("urgeTitle", { name: contract.contractName || t("contractAttachments") }),
          content: t("urgeContent", { senderName: currentUser.fullName || currentUser.username || t("defaultApprover"), contractName: contract.contractName || "-", contractCode: contract.contractCode || "-", approvalNumber: approval.requestNumber || approvalRequestId }),
        }),
      });

      alert(t("urgeSent"));
    } catch (error) {
      console.error("Error urging approval:", error);
      alert(t("urgeSendFailed"));
    }
  };

  const handleForceClearApproval = async (contract: any) => {
    const reason = contract.approvalRequestId
      ? t("forceClearReason")
      : t("forceClearReasonNoRecord");

    if (!confirm(`${reason}\n\n${t("confirmForceClear")}`)) {
      return;
    }

    try {
      const res = await fetch(`/api/contracts/${contract.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "clear-approval" }),
      });

      const json = await res.json();
      if (json.success) {
        alert(json.message || t("approvalLockCleared"));
        await fetchContracts(searchKeyword);
      } else {
        alert(t("forceClearFailed") + "：" + (json.error || t("createFailed")));
      }
    } catch (error) {
      console.error("Error force clearing approval:", error);
      alert(t("forceClearFailed"));
    }
  };

  const handleToggleStatus = async (contract: any) => {
    const newStatus = contract.status === "active" ? "inactive" : "active";
    const actionText = newStatus === "active" ? t("resume") : t("terminated");

    if (!confirm(t("confirmToggleContract", { action: actionText, contractName: contract.contractName }))) {
      return;
    }

    try {
      const res = await fetch(`/api/contracts/${contract.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contract, status: newStatus }),
      });

      const json = await res.json();
      if (json.success) {
        alert(t("contractToggled", { action: actionText }));
        await fetchContracts(searchKeyword);
      } else {
        alert(`${actionText}${t("createFailed")}` + "：" + (json.error || t("createFailed")));
      }
    } catch (error) {
      console.error(`Error toggling contract status:`, error);
      alert(`${actionText}${t("revokeApprovalFailed")}`);
    }
  };

  const resetContractForm = () => {
    setContractForm({
      contractCode: "",
      contractName: "",
      contractDate: "",
      customerName: "",
      customerCode: "",
      customerId: "",
      contractAmount: "",
      technicalManager: "",
      technicalPhone: "",
      procurementManager: "",
      procurementPhone: "",
      attachment1Url: "", // 技术协议
      attachment2Url: "", // 项目合同
      attachment3Url: "", // 订单
      status: "active",
      needApproval: false,
    });
    setEditingContract(null);
    setFilteredCustomers([]);
    setShowCustomerDropdown(false);
  };

  const handleExportContracts = async () => {
    if (contracts.length === 0) {
      alert(t("noExportData"));
      return;
    }
    try {
      await exportContracts(contracts);
      alert(t("exportSuccess"));
    } catch (error) {
      console.error("Error exporting contracts:", error);
      alert(t("exportFailed"));
    }
  };

  const handleDownloadTemplate = () => {
    generateImportTemplate(contractImportColumns, t("excelSheetName"), t("importTemplateTitle"));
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
      const res = await fetch('/api/contracts/import', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (json.success) {
        const { total, success, failed, errors } = json.data;
        let message = t("importSuccess", { total, success, failed });
        if (errors && errors.length > 0) {
          message += '\n\n' + t("importFailed") + '：\n' + errors.map((e: any) => t("importError", { contractCode: e.contractCode, error: e.error })).join('\n');
        }
        alert(message);
        await fetchContracts(searchKeyword);
      } else {
        alert(json.error || t("importFailed"));
      }
    } catch (error) {
      console.error('Error importing contracts:', error);
      alert(t("importFailedRetry"));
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
        return t("active");
      case "inactive":
        return t("inactive");
      default:
        return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300";
      case "inactive":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300";
    }
  };

  // 定义合同表格列配置
  const contractColumns: Column<any>[] = [
    {
      key: "createdAt",
      title: t("createdAt"),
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
      key: "contractCode",
      title: t("contractCode"),
      width: 150,
      sortable: true,
      render: (value) => (
        <span className="font-medium text-gray-900 dark:text-white">{value}</span>
      ),
    },
    {
      key: "contractName",
      title: t("contractName"),
      width: 200,
      sortable: true,
      render: (value, row) => (
        <div className="flex items-center gap-2 flex-wrap">
          <span
            className="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 cursor-pointer underline"
            onClick={() => handleViewContract(row)}
          >
            {value}
          </span>
          {row.status === "inactive" && (
            <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full dark:text-red-400 dark:bg-red-900/30">
              {t("contractStopped")}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "contractDate",
      title: t("contractDate"),
      width: 120,
      sortable: true,
      render: (value) => {
        if (!value) return "-";
        return value.split('T')[0];
      },
    },
    {
      key: "customerName",
      title: t("customerInfo"),
      width: 250,
      sortable: true,
      render: (_, row) => (
        <div>
          <div className="font-medium text-gray-900 dark:text-white">{row.customerName}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{row.customerCode}</div>
        </div>
      ),
    },
    {
      key: "contractAmount",
      title: t("amount"),
      width: 150,
      sortable: true,
      render: (value) => value ? `¥${Number(value).toLocaleString()}` : "-",
    },
    {
      key: "technicalManager",
      title: t("technicalManager"),
      width: 150,
      sortable: false,
      render: (_, row) => (
        <div>
          <div className="text-sm text-gray-900 dark:text-white">{row.technicalManager || "-"}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{row.technicalPhone || ""}</div>
        </div>
      ),
    },
    {
      key: "procurementManager",
      title: t("procurementManager"),
      width: 150,
      sortable: false,
      render: (_, row) => (
        <div>
          <div className="text-sm text-gray-900 dark:text-white">{row.procurementManager || "-"}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400">{row.procurementPhone || ""}</div>
        </div>
      ),
    },
    {
      key: "attachments",
      title: t("attachments"),
      width: 300,
      sortable: false,
      render: (_, row) => (
        <div className="flex flex-wrap gap-1">
          {row.attachment1Url && (
            <a
              href={row.attachment1Url}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex items-center rounded-md bg-green-50 px-2 py-1 text-xs font-medium text-green-700 transition-colors hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50"
            >
              {t("technicalAgreement")}
            </a>
          )}
          {row.attachment2Url && (
            <a
              href={row.attachment2Url}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex items-center rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
            >
              {t("projectContract")}
            </a>
          )}
          {row.attachment3Url && (
            <a
              href={row.attachment3Url}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex items-center rounded-md bg-purple-50 px-2 py-1 text-xs font-medium text-purple-700 transition-colors hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50"
            >
              {t("orderAttachment")}
            </a>
          )}
          {!row.attachment1Url && !row.attachment2Url && !row.attachment3Url && (
            <span className="inline-flex items-center rounded-md bg-gray-50 px-3 py-1.5 text-sm font-medium text-gray-500 dark:bg-gray-700/50 dark:text-gray-400">
              {t("noAttachment")}
            </span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      title: t("status"),
      width: 120,
      sortable: true,
      render: (value, row) => (
        <select
          value={value}
          onChange={(e) => handleStatusChange(row.id, e.target.value as ContractStatus)}
          className={`text-xs font-medium px-2 py-1 rounded border cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 ${getStatusColor(value)} hover:opacity-80 transition-opacity`}
        >
          <option value="active">{t("active")}</option>
          <option value="inactive">{t("inactive")}</option>
        </select>
      ),
    },
    {
      key: "actions",
      title: t("actions"),
      width: 120,
      sortable: false,
      render: (_, row) => {
        const approvalStatus = row.approvalStatus;
        const approvalRequestId = row.approvalRequestId;
        const isPending = approvalStatus === "pending";

        return (
          <div className="flex gap-1 items-center justify-end">
            <button
              onClick={() => {
                if (hasEditPermission === false) {
                  showNoPermissionAlert();
                  return;
                }
                handleEditContract(row);
              }}
              disabled={hasEditPermission === false}
              className={`p-1.5 rounded-md transition-colors ${
                hasEditPermission === false
                  ? "text-gray-300 cursor-not-allowed dark:text-gray-600"
                  : "text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30"
              }`}
              title={hasEditPermission === false ? t("noPermission") : t("edit")}
            >
              <Pencil className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (hasDeletePermission === false) {
                  showNoPermissionAlert();
                  return;
                }
                handleDeleteContract(row);
              }}
              disabled={hasDeletePermission === false}
              className={`p-1.5 rounded-md transition-colors ${
                hasDeletePermission === false
                  ? "text-gray-300 cursor-not-allowed dark:text-gray-600"
                  : "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30"
              }`}
              title={hasDeletePermission === false ? t("noPermission") : t("delete")}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            {isPending && approvalRequestId && (
              <button
                onClick={() => handleCancelContractApproval(row)}
                className="p-1.5 rounded-md text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/30 transition-colors"
                title={t("revokeApproval")}
              >
                <Undo2 className="w-4 h-4" />
              </button>
            )}
            {isPending && (
              <button
                onClick={() => handleForceClearApproval(row)}
                className="p-1.5 rounded-md text-red-500 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30 transition-colors"
                title={t("forceClearApproval")}
              >
                <Unlock className="w-4 h-4" />
              </button>
            )}
            {isPending && approvalRequestId && (
              <button
                onClick={() => handleUrgeApproval(row)}
                className="p-1.5 rounded-md text-amber-600 hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-900/30 transition-colors"
                title={t("urgeApproval")}
              >
                <BellRing className="w-4 h-4" />
              </button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <div className="mb-6 flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t("title")}
          </h2>
          <p className="mt-1 text-gray-600 dark:text-gray-400">
            {t("subtitle")}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleDownloadTemplate}
            className="rounded-lg bg-gray-600 px-4 py-2 text-white transition-colors hover:bg-gray-700 dark:bg-gray-500 dark:hover:bg-gray-600"
          >
            {t("downloadTemplate")}
          </button>
          <button
            onClick={handleImportClick}
            disabled={isImporting}
            className="rounded-lg bg-green-600 px-4 py-2 text-white transition-colors hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed dark:bg-green-500 dark:hover:bg-green-600"
          >
            {isImporting ? t("importing") : t("importExcel")}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            onClick={handleExportContracts}
            className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {t("exportExcel")}
          </button>
          <button
            onClick={() => {
              resetContractForm();
              setShowContractForm(true);
            }}
            disabled={hasEditPermission === false}
            className={`rounded-lg px-4 py-2 text-white transition-colors ${
              hasEditPermission === false
                ? "bg-gray-400 cursor-not-allowed hover:bg-gray-400"
                : "bg-red-600 hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-600"
            }`}
            title={hasEditPermission === false ? t("noPermission") : t("newContract")}
          >
            {t("newContract")}
          </button>

          <div className="relative" ref={columnDropdownRef}>
            <button
              onClick={() => setShowColumnDropdown(!showColumnDropdown)}
              className="group inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-gray-700 font-medium shadow-sm border border-gray-200 hover:bg-gray-50 hover:border-gray-300 transition-all dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700 dark:hover:bg-gray-700 dark:hover:border-gray-600"
              title={t("columnSettings")}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              <span className="hidden sm:inline">{t("columnSettings")}</span>
            </button>

            {showColumnDropdown && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 py-2">
                <div className="px-3 py-2 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{t("selectColumns")}</span>
                  <button
                    onClick={selectAllColumns}
                    className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    {t("selectAll")}
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto py-1">
                  {allContractColumnKeys.map(key => (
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
                        {contractColumns.find(col => col.key === key)?.title || key}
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
        <input
          type="text"
          value={searchKeyword}
          onChange={handleSearch}
          placeholder={t("searchPlaceholder")}
          className="w-full rounded-md border border-gray-300 px-4 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
        />
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          {t("loading")}
        </div>
      ) : contracts.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="text-lg font-medium text-gray-900 dark:text-white">
            {t("noContract")}
          </p>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            {searchKeyword ? t("searchHint") : t("createHint")}
          </p>
        </div>
      ) : (
        <>
          {/* 计算当前页面数据 */}
          {(() => {
            const startIndex = (currentPage - 1) * pageSize;
            const endIndex = startIndex + pageSize;
            const currentPageContracts = contracts.slice(startIndex, endIndex);
            const totalCount = contracts.length;
            const totalPages = Math.ceil(totalCount / pageSize) || 1;

            return (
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
                      {t("tableView")}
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
                      {t("cardView")}
                    </button>
                  </div>
                </div>

                {viewType === "table" ? (
                  <ResizableTable
                    columns={contractColumns.filter(col => col.key === "actions" || visibleColumns.has(col.key))}
                    data={currentPageContracts}
                    storageKey="contracts"
                    showPagination={false}
                  />
                ) : (
                  /* 卡片视图 */
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {currentPageContracts.map((contract, index) => (
                      <div
                        key={contract.id ? `cont-${contract.id}` : `cont-fallback-${index}`}
                        className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                      >
                        <div className="mb-3 flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-semibold text-gray-900 dark:text-white line-clamp-2">
                                {contract.contractName}
                              </h3>
                              {contract.status === "inactive" && (
                                <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full dark:text-red-400 dark:bg-red-900/30">
                                  {t("contractStopped")}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                              {contract.contractCode}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              contract.status === "active"
                                ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                                : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                            }`}
                          >
                            {contract.status === "active" ? t("effective") : t("terminated")}
                          </span>
                        </div>

                        <div className="space-y-2 text-sm">
                          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                            </svg>
                            <span className="truncate">{contract.customerName}</span>
                          </div>
                          {contract.contractDate && (
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                              </svg>
                              <span>{contract.contractDate}</span>
                            </div>
                          )}
                          {contract.contractAmount && (
                            <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span className="font-medium">{contract.contractAmount}</span>
                            </div>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          <button
                            onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleEditContract(contract); }}
                            disabled={hasEditPermission === false}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50'}`}
                            title={hasEditPermission === false ? t('noPermission') : t('edit')}
                          >
                            {t("edit")}
                          </button>
                          <button
                            onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleToggleStatus(contract); }}
                            disabled={hasEditPermission === false}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : (contract.status === "active" ? 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50' : 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50')}`}
                            title={hasEditPermission === false ? t('noPermission') : (contract.status === "active" ? t('terminated') : t('resume'))}
                          >
                            {contract.status === "active" ? t("terminated") : t("resume")}
                          </button>
                          <button
                            onClick={() => { if (hasDeletePermission === false) { showNoPermissionAlert(); return; } handleDeleteContract(contract.id); }}
                            disabled={hasDeletePermission === false}
                            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasDeletePermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500' : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50'}`}
                            title={hasDeletePermission === false ? t('noPermission') : t('delete')}
                          >
                            {t("delete")}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 分页控制 - 置于页面最底部 */}
                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                  <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {t("perPage")}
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
                <option value="10">10 {t("items")}</option>
                <option value="20">20 {t("items")}</option>
                <option value="50">50 {t("items")}</option>
                <option value="100">100 {t("items")}</option>
              </select>
                  </div>

                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {t("totalRecords", { count: totalCount })}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setCurrentPage(1)}
                    disabled={currentPage === 1}
                    className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                  >
                    {t("firstPage")}
                  </button>
                  <button
                    onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                    disabled={currentPage === 1}
                    className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                  >
                    {t("prevPage")}
                  </button>
                  <span className="text-sm text-gray-600 dark:text-gray-400 px-2">
                    {t("page", { current: currentPage, total: totalPages })}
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
                    {t("nextPage")}
                  </button>
                  <button
                    onClick={() => setCurrentPage(totalPages)}
                    disabled={currentPage >= totalPages}
                    className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                  >
                    {t("lastPage")}
                      </button>
                    </div>
                  </div>
                </div>
              </>
            );
          })()}
        </>
      )}

      {/* Contract Form Modal */}
      {showContractForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-2 md:p-4 overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[95vh] md:max-h-[90vh] flex flex-col rounded-lg bg-white shadow-lg dark:bg-gray-800">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                {editingContract ? t("editContract") : t("newContract")}
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <form id="contractForm" onSubmit={editingContract ? handleUpdateContract : handleCreateContract}>
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("contractCodeLabel")}
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!!editingContract}
                      value={contractForm.contractCode}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, contractCode: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:disabled:bg-gray-800"
                      placeholder={t("contractCodePlaceholder")}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("contractNameLabel")}
                    </label>
                    <input
                      type="text"
                      required
                      value={contractForm.contractName}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, contractName: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("contractNamePlaceholder")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("contractDateLabel")}
                    </label>
                    <input
                      type="date"
                      value={contractForm.contractDate}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, contractDate: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("contractAmountLabel")}
                    </label>
                    <input
                      type="text"
                      value={contractForm.contractAmount}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, contractAmount: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("contractAmountPlaceholder")}
                    />
                  </div>
                </div>

                <div className="relative">
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t("customerNameLabel")}
                  </label>
                  <input
                    type="text"
                    required
                    value={contractForm.customerName}
                    onChange={handleCustomerNameChange}
                    onFocus={() => {
                      if (contractForm.customerName) {
                        const filtered = customers.filter((c) =>
                          c.customerName.toLowerCase().includes(contractForm.customerName.toLowerCase())
                        );
                        setFilteredCustomers(filtered);
                      }
                      setShowCustomerDropdown(true);
                    }}
                    onBlur={() => {
                      setTimeout(() => setShowCustomerDropdown(false), 200);
                    }}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("customerNamePlaceholder")}
                  />
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {t("customerSelectHint")}
                  </p>
                {showCustomerDropdown && filteredCustomers.length > 0 && (
                  <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-300 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800">
                    {filteredCustomers.map((customer, idx) => (
                      <div
                        key={customer.id ? `cust-${customer.id}` : `cust-fallback-${idx}`}
                        onClick={() => handleCustomerSelect(customer)}
                        className="cursor-pointer px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 dark:text-white"
                      >
                        <div className="font-medium">{customer.customerName}</div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {t("codeLabel", { code: customer.customerCode })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t("customerCodeLabel")}
                  </label>
                  <input
                    type="text"
                    disabled
                    value={contractForm.customerCode}
                    className={`w-full rounded-md border px-3 py-2 disabled:bg-gray-100 dark:bg-gray-700 dark:text-white dark:disabled:bg-gray-800 ${
                      contractForm.customerId
                        ? "border-green-300 dark:border-green-700"
                        : "border-red-300 dark:border-red-700"
                    }`}
                    placeholder={t("customerCodePlaceholder")}
                  />
                  {!contractForm.customerId && (
                    <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                      {t("customerSelectWarning")}
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t("contractStatusLabel")}
                  </label>
                  <select
                    value={contractForm.status}
                    onChange={(e) =>
                      setContractForm({
                        ...contractForm,
                        status: e.target.value as ContractStatus,
                      })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="active">{t("active")}</option>
                    <option value="inactive">{t("inactive")}</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h3 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("technicalInfo")}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("name")}
                    </label>
                    <input
                      type="text"
                      value={contractForm.technicalManager}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, technicalManager: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("technicalManagerPlaceholder")}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("phone")}
                    </label>
                    <input
                      type="tel"
                      value={contractForm.technicalPhone}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, technicalPhone: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("phonePlaceholder")}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h3 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("procurementInfo")}
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("name")}
                    </label>
                    <input
                      type="text"
                      value={contractForm.procurementManager}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, procurementManager: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("procurementManagerPlaceholder")}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("phone")}
                    </label>
                    <input
                      type="tel"
                      value={contractForm.procurementPhone}
                      onChange={(e) =>
                        setContractForm({ ...contractForm, procurementPhone: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("phonePlaceholder")}
                    />
                  </div>
                </div>
              </div>
              </div>

              <div className="mb-6 border-t border-gray-200 dark:border-gray-700 pt-4">
                <h3 className="mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("contractAttachments")}
                </h3>

                <div className="space-y-4">
                  {/* 附件一：技术协议 */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("attachment1Label")}
                    </label>
                    <div className="flex gap-4">
                      <input
                        type="file"
                        onChange={(e) => handleFileUpload(e, "attachment1")}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                      {uploadingFile && (
                        <span className="text-sm text-gray-600 dark:text-gray-400 self-center">
                          {t("uploading")}
                        </span>
                      )}
                    </div>
                    {contractForm.attachment1Url && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={contractForm.attachment1Url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                        >
                          {t("downloadTechnicalAgreement")}
                        </a>
                        <button
                          type="button"
                          onClick={() => setContractForm({ ...contractForm, attachment1Url: "" })}
                          className="text-sm text-red-600 hover:text-red-700 dark:text-red-400"
                        >
                          {t("delete")}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 附件二：项目合同 */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("attachment2Label")}
                    </label>
                    <div className="flex gap-4">
                      <input
                        type="file"
                        onChange={(e) => handleFileUpload(e, "attachment2")}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                      {uploadingFile && (
                        <span className="text-sm text-gray-600 dark:text-gray-400 self-center">
                          {t("uploading")}
                        </span>
                      )}
                    </div>
                    {contractForm.attachment2Url && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={contractForm.attachment2Url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                        >
                          {t("downloadProjectContract")}
                        </a>
                        <button
                          type="button"
                          onClick={() => setContractForm({ ...contractForm, attachment2Url: "" })}
                          className="text-sm text-red-600 hover:text-red-700 dark:text-red-400"
                        >
                          {t("delete")}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* 附件三：订单 */}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("attachment3Label")}
                    </label>
                    <div className="flex gap-4">
                      <input
                        type="file"
                        onChange={(e) => handleFileUpload(e, "attachment3")}
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      />
                      {uploadingFile && (
                        <span className="text-sm text-gray-600 dark:text-gray-400 self-center">
                          {t("uploading")}
                        </span>
                      )}
                    </div>
                    {contractForm.attachment3Url && (
                      <div className="mt-2 flex items-center gap-2">
                        <a
                          href={contractForm.attachment3Url}
                          target="_blank"
                          rel="noopener noreferrer"
                          download
                          className="text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
                        >
                          {t("downloadOrder")}
                        </a>
                        <button
                          type="button"
                          onClick={() => setContractForm({ ...contractForm, attachment3Url: "" })}
                          className="text-sm text-red-600 hover:text-red-700 dark:text-red-400"
                        >
                          {t("delete")}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </form>
          </div>
          <div className="p-4 md:p-6 border-t border-gray-200 dark:border-gray-700 flex flex-col sm:flex-row justify-end gap-3 sticky bottom-0 bg-white dark:bg-gray-800">
              <button
                type="button"
                onClick={() => {
                  setShowContractForm(false);
                  resetContractForm();
                }}
                className="w-full sm:w-auto rounded-lg bg-blue-600 px-4 py-4 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
              >
                {t("cancel")}
              </button>
              <button
                type="submit"
                form="contractForm"
                className="w-full sm:w-auto rounded-lg bg-green-600 px-4 py-4 text-white hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600"
              >
                {editingContract ? t("submitApproval") : t("create")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
