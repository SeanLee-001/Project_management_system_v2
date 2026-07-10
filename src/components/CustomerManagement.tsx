"use client";

import { useState, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import type { Customer, CustomerContact } from "@/storage/database";
import { generateImportTemplate, customerImportColumns } from "@/utils/excelImport";
import { Users, Pencil, Ban, CheckCircle, Trash2, LayoutDashboard } from "lucide-react";
import { ResizableTable, Column } from "@/components/ResizableTable";
import { checkPermission, showNoPermissionAlert } from "@/lib/permissionUtils";
import CustomerDashboard from "@/components/CustomerDashboard";

type CustomerType = "terminal" | "agent";
type CustomerStatus = "active" | "inactive";
type ContactType = "procurement" | "technical";

export default function CustomerManagement() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showCustomerDetail, setShowCustomerDetail] = useState(false);
  const [detailCustomer, setDetailCustomer] = useState<Customer | null>(null);
  const [customerContacts, setCustomerContacts] = useState<CustomerContact[]>([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [editingContact, setEditingContact] = useState<CustomerContact | null>(null);
  const [hasEditPermission, setHasEditPermission] = useState<boolean | null>(null);
  const [hasDeletePermission, setHasDeletePermission] = useState<boolean | null>(null);
  const [hasContactPermission, setHasContactPermission] = useState<boolean | null>(null);
  const t = useTranslations("customer");

  const allCustomerColumnKeys = ["createdAt", "customerCode", "customerName", "creditCode", "customerType", "phone", "address", "status"];
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers-visible-columns");
      if (saved) {
        try {
          const arr = JSON.parse(saved);
          if (Array.isArray(arr) && arr.length > 0) return new Set(arr);
        } catch {}
      }
    }
    return new Set(allCustomerColumnKeys);
  });
  const [showColumnDropdown, setShowColumnDropdown] = useState(false);
  const columnDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    localStorage.setItem("customers-visible-columns", JSON.stringify([...visibleColumns]));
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

  const selectAllColumns = () => setVisibleColumns(new Set(allCustomerColumnKeys));

  // 检查权限
  useEffect(() => {
    const checkPermissions = async () => {
      const edit = await checkPermission("customers", "edit");
      const deletePerm = await checkPermission("customers", "delete");
      const contact = await checkPermission("customer_contacts", "view");
      setHasEditPermission(edit);
      setHasDeletePermission(deletePerm);
      setHasContactPermission(contact);
    };
    checkPermissions();
  }, []);

  const [customerForm, setCustomerForm] = useState({
    customerCode: "",
    customerName: "",
    creditCode: "",
    phone: "",
    address: "",
    customerType: "terminal" as CustomerType,
    status: "active" as CustomerStatus,
  });

  // 风鸟企业搜索
  const [companyResults, setCompanyResults] = useState<Array<{ entid: string; name: string }>>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showCompanyDropdown, setShowCompanyDropdown] = useState(false);
  const [isFetchingCreditCode, setIsFetchingCreditCode] = useState(false);
  const companyDropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 风鸟企业模糊搜索（带debounce）
  const handleCompanySearch = (keyword: string) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (!keyword || keyword.trim().length < 2) {
      setCompanyResults([]);
      setShowCompanyDropdown(false);
      return;
    }

    debounceTimerRef.current = setTimeout(async () => {
      setIsSearching(true);
      setCompanyResults([]);

      try {
        const res = await fetch(`/api/fengniao/search?key=${encodeURIComponent(keyword.trim())}`);
        const json = await res.json();

        if (json.success && json.data) {
          const results = Array.isArray(json.data) ? json.data : (json.data.data || json.data.records || []);
          const mapped = results.map((item: any) => ({
            entid: item.entid,
            name: item.entname || item.companyName || item.name,
          }));
          setCompanyResults(mapped);
          setShowCompanyDropdown(mapped.length > 0);
        } else {
          setCompanyResults([]);
          setShowCompanyDropdown(false);
        }
      } catch {
        setCompanyResults([]);
        setShowCompanyDropdown(false);
      } finally {
        setIsSearching(false);
      }
    }, 300);
  };

  // 选择企业后自动获取信用代码
  const handleSelectCompany = async (entid: string, name: string) => {
    setCustomerForm(prev => ({ ...prev, customerName: name }));
    setShowCompanyDropdown(false);
    setCompanyResults([]);

    setIsFetchingCreditCode(true);
    try {
      const res = await fetch(`/api/fengniao/info?entid=${encodeURIComponent(entid)}`);
      const json = await res.json();

      if (json.success && json.data) {
        const info = json.data.data || json.data;
        const creditCode = info.creditCode || info.credit_code || info.uniscId || "";
        if (creditCode) {
          setCustomerForm(prev => ({ ...prev, creditCode, customerName: name }));
        }
      }
    } catch {
      // 静默失败，用户可手动输入信用代码
    } finally {
      setIsFetchingCreditCode(false);
    }
  };

  // 点击外部关闭下拉
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (companyDropdownRef.current && !companyDropdownRef.current.contains(e.target as Node)) {
        setShowCompanyDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const [contactForm, setContactForm] = useState({
    contactType: "procurement" as ContactType,
    contactName: "",
    contactPhone: "",
    contactEmail: "",
    position: "",
  });

  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 分页状态
  const [pageSize, setPageSize] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers-page-size");
      if (saved) return parseInt(saved, 10);
    }
    return 20;
  });
  const [currentPage, setCurrentPage] = useState(1);

  // 视图状态
  const [viewType, setViewType] = useState<"table" | "card" | "stats">(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("customers-view-type");
      if (saved === "table" || saved === "card" || saved === "stats") return saved;
    }
    return "table";
  });

  // 保存pageSize到localStorage
  useEffect(() => {
    localStorage.setItem("customers-page-size", pageSize.toString());
  }, [pageSize]);

  // 保存viewType到localStorage
  useEffect(() => {
    localStorage.setItem("customers-view-type", viewType);
  }, [viewType]);

  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async (keyword?: string) => {
    try {
      const url = keyword
        ? `/api/customers?search=${encodeURIComponent(keyword)}`
        : "/api/customers";
      const res = await fetch(url);
      const json = await res.json();
      if (json.success) {
        setCustomers(json.data);
      }
    } catch (error) {
      console.error("Error fetching customers:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const keyword = e.target.value;
    setSearchKeyword(keyword);
    fetchCustomers(keyword);
  };

  const fetchContacts = async (customerId: string) => {
    try {
      const res = await fetch(`/api/customers/${customerId}/contacts`);
      const json = await res.json();
      if (json.success) {
        setCustomerContacts(json.data);
      }
    } catch (error) {
      console.error("Error fetching contacts:", error);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerForm),
      });
      if (res.ok) {
        await fetchCustomers(searchKeyword);
        setShowCustomerForm(false);
        resetCustomerForm();
      } else {
        const json = await res.json();
        alert(json.error || t("createFailed"));
      }
    } catch (error) {
      console.error("Error creating customer:", error);
      alert(t("createFailed"));
    }
  };

  const handleUpdateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    try {
      const res = await fetch(`/api/customers/${editingCustomer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerForm),
      });
      if (res.ok) {
        await fetchCustomers(searchKeyword);
        setEditingCustomer(null);
        setShowCustomerForm(false);
        resetCustomerForm();
      } else {
        const json = await res.json();
        alert(json.error || t("updateFailed"));
      }
    } catch (error) {
      console.error("Error updating customer:", error);
      alert(t("updateFailed"));
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    if (!confirm(t("confirmDelete"))) return;
    try {
      const res = await fetch(`/api/customers/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchCustomers(searchKeyword);
      } else {
        const json = await res.json();
        alert(json.error || t("deleteFailed"));
      }
    } catch (error) {
      console.error("Error deleting customer:", error);
      alert(t("deleteFailed"));
    }
  };

  const handleDownloadTemplate = () => {
    generateImportTemplate(customerImportColumns, t("customerManagement.customer"), t("customerManagement.import"));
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
      const res = await fetch('/api/customers/import', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();

      if (json.success) {
        const { total, success, failed, errors } = json.data;
        let message = `${t("importSuccess", { total, success, failed })}`;
        if (errors && errors.length > 0) {
          message += '\n\n' + errors.map((e: any) => `${t("customerCode")}：${e.customerCode}，${t("error")}：${e.error}`).join('\n');
        }
        alert(message);
        await fetchCustomers(searchKeyword);
      } else {
        alert(json.error || t("importFailed"));
      }
    } catch (error) {
      console.error('Error importing customers:', error);
      alert(t("importRetry"));
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleEditCustomer = (customer: Customer) => {
    setEditingCustomer(customer);
    setCustomerForm({
      customerCode: customer.customerCode,
      customerName: customer.customerName,
      creditCode: (customer as any).creditCode || "",
      phone: customer.phone || "",
      address: customer.address || "",
      customerType: customer.customerType as CustomerType,
      status: customer.status as CustomerStatus,
    });
    setShowCustomerForm(true);
  };

  const handleToggleStatus = async (customer: Customer) => {
    const newStatus = customer.status === "active" ? "inactive" : "active";
    const action = newStatus === "active" ? t("resume") : t("stop");
    if (!confirm(`${t("confirmToggle")} ${action}?`)) return;

    try {
      const res = await fetch(`/api/customers/${customer.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        await fetchCustomers(searchKeyword);
      } else {
        const json = await res.json();
        alert(json.error || t("operationFailed"));
      }
    } catch (error) {
      console.error("Error toggling customer status:", error);
      alert(t("operationFailed"));
    }
  };

  const handleManageContacts = (customer: Customer) => {
    setSelectedCustomer(customer);
    fetchContacts(customer.id);
    setShowContactForm(true);
  };

  const handleCreateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    try {
      const res = await fetch(`/api/customers/${selectedCustomer.id}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactForm),
      });
      if (res.ok) {
        await fetchContacts(selectedCustomer.id);
        resetContactForm();
      } else {
        const json = await res.json();
        alert(json.error || t("createFailed"));
      }
    } catch (error) {
      console.error("Error creating contact:", error);
      alert(t("createContactFailed"));
    }
  };

  const handleDeleteContact = async (contactId: string) => {
    if (!confirm(t("confirmDeleteContact"))) return;
    if (!selectedCustomer) return;
    try {
      const res = await fetch(`/api/customers/${selectedCustomer.id}/contacts/${contactId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchContacts(selectedCustomer.id);
      } else {
        const json = await res.json();
        alert(json.error || t("deleteFailed"));
      }
    } catch (error) {
      console.error("Error deleting contact:", error);
      alert(t("deleteContactFailed"));
    }
  };

  const handleEditContact = (contact: CustomerContact) => {
    setEditingContact(contact);
    setContactForm({
      contactType: contact.contactType as ContactType,
      contactName: contact.contactName,
      contactPhone: contact.contactPhone || "",
      contactEmail: contact.contactEmail || "",
      position: contact.position || "",
    });
  };

  const handleUpdateContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || !editingContact) return;
    try {
      const res = await fetch(`/api/customers/${selectedCustomer.id}/contacts/${editingContact.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactForm),
      });
      if (res.ok) {
        await fetchContacts(selectedCustomer.id);
        setEditingContact(null);
        resetContactForm();
      } else {
        const json = await res.json();
        alert(json.error || t("updateFailed"));
      }
    } catch (error) {
      console.error("Error updating contact:", error);
      alert(t("updateContactFailed"));
    }
  };

  const resetCustomerForm = () => {
    setCustomerForm({
      customerCode: "",
      customerName: "",
      creditCode: "",
      phone: "",
      address: "",
      customerType: "terminal",
      status: "active",
    });
    setEditingCustomer(null);
  };

  const resetContactForm = () => {
    setContactForm({
      contactType: "procurement",
      contactName: "",
      contactPhone: "",
      contactEmail: "",
      position: "",
    });
    setEditingContact(null);
  };

  const getCustomerTypeText = (type: string) => {
    return type === "terminal" ? t("terminal") : t("agent");
  };

  const getCustomerTypeColor = (type: string) => {
    return type === "terminal"
      ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
      : "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300";
  };

  const getContactTypeText = (type: string) => {
    return type === "procurement" ? t("procurement") : t("technical");
  };

  const getContactTypeColor = (type: string) => {
    return type === "procurement"
      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
      : "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300";
  };

  // 定义客户表格列配置
  const customerColumns: Column<Customer>[] = [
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
      key: "customerCode",
      title: t("customerCode"),
      width: 150,
      sortable: true,
      render: (value, row) => (
        <button
          type="button"
          onClick={async () => {
            setDetailCustomer(row);
            setShowCustomerDetail(true);
            // 加载联系人数据
            setLoadingContacts(true);
            try {
              const res = await fetch(`/api/customers/${row.id}/contacts`);
              const json = await res.json();
              if (json.success) {
                setCustomerContacts(json.data || []);
              } else {
                setCustomerContacts([]);
              }
            } catch (error) {
              console.error("获取联系人失败:", error);
              setCustomerContacts([]);
            } finally {
              setLoadingContacts(false);
            }
          }}
          className="font-medium text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline"
        >
          {value}
        </button>
      ),
    },
    {
      key: "customerName",
      title: t("customerName"),
      width: 200,
      sortable: true,
      render: (_, row) => (
        <div>
          <span className="font-medium text-gray-900 dark:text-white">{row.customerName}</span>
          {row.status === "inactive" && (
            <div className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {t("stoppedWarning")}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "creditCode",
      title: t("creditCode"),
      width: 200,
      sortable: true,
      render: (value) => (
        <span className="text-sm text-gray-600 dark:text-gray-400 font-mono">{value || "-"}</span>
      ),
    },
    {
      key: "customerType",
      title: t("customerType"),
      width: 120,
      sortable: true,
      render: (value) => (
        <span className={`rounded-full px-2 py-1 text-xs font-medium ${getCustomerTypeColor(value)}`}>
          {getCustomerTypeText(value)}
        </span>
      ),
    },
    {
      key: "phone",
      title: t("phone"),
      width: 150,
      sortable: false,
      render: (value) => value || "-",
    },
    {
      key: "address",
      title: t("address"),
      width: 250,
      sortable: false,
      render: (value) => value || "-",
    },
    {
      key: "status",
      title: t("status"),
      width: 120,
      sortable: true,
      render: (value) => (
        <span
          className={`rounded-full px-2 py-1 text-xs font-medium ${
            value === "active"
              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
              : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
          }`}
        >
          {value === "active" ? t("cooperating") : t("stopped")}
        </span>
      ),
    },
    {
      key: "actions",
      title: t("actions"),
      width: 160,
      sortable: false,
      render: (_, row) => (
        <div className="flex gap-1 items-center justify-end">
          <button
            onClick={() => { if (hasContactPermission === false) { showNoPermissionAlert(); return; } handleManageContacts(row); }}
            disabled={hasContactPermission === false}
            className={`p-1.5 rounded-md transition-colors ${hasContactPermission === false ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' : 'text-purple-600 hover:bg-purple-50 dark:text-purple-400 dark:hover:bg-purple-900/30'}`}
            title={hasContactPermission === false ? t("noPermission") : t("contacts")}
          >
            <Users className="w-4 h-4" />
          </button>
          <button
            onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleEditCustomer(row); }}
            disabled={hasEditPermission === false}
            className={`p-1.5 rounded-md transition-colors ${hasEditPermission === false ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' : 'text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-900/30'}`}
            title={hasEditPermission === false ? t("noPermission") : t("edit")}
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleToggleStatus(row); }}
            disabled={hasEditPermission === false}
            className={`p-1.5 rounded-md transition-colors ${
              hasEditPermission === false
                ? 'text-gray-300 cursor-not-allowed dark:text-gray-600'
                : row.status === "active"
                  ? "text-orange-600 hover:bg-orange-50 dark:text-orange-400 dark:hover:bg-orange-900/30"
                  : "text-green-600 hover:bg-green-50 dark:text-green-400 dark:hover:bg-green-900/30"
            }`}
            title={hasEditPermission === false ? t("noPermission") : row.status === "active" ? t("stop") : t("resume")}
          >
            {row.status === "active" ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
          </button>
          <button
            onClick={() => { if (hasDeletePermission === false) { showNoPermissionAlert(); return; } handleDeleteCustomer(row.id); }}
            disabled={hasDeletePermission === false}
            className={`p-1.5 rounded-md transition-colors ${hasDeletePermission === false ? 'text-gray-300 cursor-not-allowed dark:text-gray-600' : 'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/30'}`}
            title={hasDeletePermission === false ? t("noPermission") : t("delete")}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ),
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
            onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } resetCustomerForm(); setShowCustomerForm(true); }}
            disabled={hasEditPermission === false}
            className={`rounded-lg px-4 py-2 text-white transition-colors ${hasEditPermission === false ? 'bg-gray-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600'}`}
            title={hasEditPermission === false ? t("noPermission") : t("newCustomer")}
          >
            {t("newCustomer")}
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
                  {allCustomerColumnKeys.map(key => (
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
                        {customerColumns.find(col => col.key === key)?.title || key}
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

      {/* 视图切换和操作栏 */}
      {!isLoading && customers.length > 0 && (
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
              {t("table")}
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
              {t("card")}
            </button>
            <button
              onClick={() => setViewType("stats")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                viewType === "stats"
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              {t("statsView")}
            </button>
          </div>
        </div>
      )}

      {viewType === "stats" ? (
        <CustomerDashboard />
      ) : (
      <>
      {isLoading ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          {t("loading")}
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-12 text-center dark:border-gray-700">
          <p className="text-lg font-medium text-gray-900 dark:text-white">
            {searchKeyword ? t("noMatch") : t("noCustomer")}
          </p>
          <p className="mt-2 text-gray-500 dark:text-gray-400">
            {searchKeyword
              ? t("searchHint")
              : t("createHint")}
          </p>
        </div>
      ) : (
        <>
          {viewType === "table" ? (
            <ResizableTable
              columns={customerColumns.filter(col => col.key === "actions" || visibleColumns.has(col.key))}
              data={customers.slice((currentPage - 1) * pageSize, currentPage * pageSize)}
              storageKey="customers"
            />
          ) : (
            /* 卡片视图 */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customers.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((customer) => (
                <div
                  key={customer.id}
                  className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-gray-700 dark:bg-gray-800"
                >
                  <div className="mb-3 flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {customer.customerName}
                        </h3>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${getCustomerTypeColor(
                            customer.customerType
                          )}`}
                        >
                          {getCustomerTypeText(customer.customerType)}
                        </span>
                      </div>
                      {customer.status === "inactive" && (
                        <div className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                          {t("stoppedWarning")}
                        </div>
                      )}
                      <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        {t("customerCode")}: {customer.customerCode}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                        customer.status === "active"
                          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                          : "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                      }`}
                    >
                      {customer.status === "active" ? t("cooperating") : t("stopped")}
                    </span>
                  </div>

                  <div className="space-y-2 text-sm">
                    {customer.phone && (
                      <div className="flex items-start gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                        </svg>
                        <span>{customer.phone}</span>
                      </div>
                    )}
                    {customer.address && (
                      <div className="flex items-start gap-2 text-gray-600 dark:text-gray-400">
                        <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span className="line-clamp-2">{customer.address}</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      onClick={() => { if (hasContactPermission === false) { showNoPermissionAlert(); return; } handleManageContacts(customer); }}
                      disabled={hasContactPermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasContactPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300 dark:hover:bg-purple-900/50'}`}
                      title={hasContactPermission === false ? t("noPermission") : t("contacts")}
                    >
                      {t("contacts")}
                    </button>
                    <button
                      onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleEditCustomer(customer); }}
                      disabled={hasEditPermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50'}`}
                      title={hasEditPermission === false ? t("noPermission") : t("edit")}
                    >
                      {t("edit")}
                    </button>
                    <button
                      onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleToggleStatus(customer); }}
                      disabled={hasEditPermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : (customer.status === "active" ? 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50' : 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50')}`}
                      title={hasEditPermission === false ? t("noPermission") : (customer.status === "active" ? t("stop") : t("resume"))}
                    >
                      {customer.status === "active" ? t("stop") : t("resume")}
                    </button>
                    <button
                      onClick={() => { if (hasDeletePermission === false) { showNoPermissionAlert(); return; } handleDeleteCustomer(customer.id); }}
                      disabled={hasDeletePermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasDeletePermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500' : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50'}`}
                      title={hasDeletePermission === false ? t("noPermission") : t("delete")}
                    >
                      {t("delete")}
                    </button>
                    <button
                      onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleEditCustomer(customer); }}
                      disabled={hasEditPermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : 'bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50'}`}
                      title={hasEditPermission === false ? t('customerManagement.noPermission') : t('common.edit')}
                    >
                      {t('common.edit')}
                    </button>
                    <button
                      onClick={() => { if (hasEditPermission === false) { showNoPermissionAlert(); return; } handleToggleStatus(customer); }}
                      disabled={hasEditPermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasEditPermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed' : (customer.status === "active" ? 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50' : 'bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/30 dark:text-green-300 dark:hover:bg-green-900/50')}`}
                      title={hasEditPermission === false ? t('customerManagement.noPermission') : (customer.status === "active" ? t('customerManagement.stop') : t('customerManagement.restore'))}
                    >
                      {customer.status === "active" ? t('customerManagement.stop') : t('customerManagement.restore')}
                    </button>
                    <button
                      onClick={() => { if (hasDeletePermission === false) { showNoPermissionAlert(); return; } handleDeleteCustomer(customer.id); }}
                      disabled={hasDeletePermission === false}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${hasDeletePermission === false ? 'bg-gray-100 text-gray-400 cursor-not-allowed dark:bg-gray-700 dark:text-gray-500' : 'bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50'}`}
                      title={hasDeletePermission === false ? t('customerManagement.noPermission') : t('common.delete')}
                    >
                      {t('common.delete')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 分页控制 - 仅卡片视图显示 */}
          {viewType !== "table" && (
          <div className="mt-4 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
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

            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {t("totalRecords", { count: customers.length })}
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
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  {t("page", { current: currentPage, total: Math.ceil(customers.length / pageSize) || 1 })}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage((prev) =>
                      Math.min(Math.ceil(customers.length / pageSize) || 1, prev + 1)
                    )
                  }
                  disabled={currentPage >= Math.ceil(customers.length / pageSize)}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                >
                  {t("nextPage")}
                </button>
                <button
                  onClick={() =>
                    setCurrentPage(Math.ceil(customers.length / pageSize) || 1)
                  }
                  disabled={currentPage >= Math.ceil(customers.length / pageSize)}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                >
                  {t("lastPage")}
                </button>
              </div>
            </div>
          </div>
          )}
        </>
      )}

      {/* Customer Form Modal */}
      {showCustomerForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg dark:bg-gray-800">
            <h2 className="mb-4 text-xl font-bold text-gray-900 dark:text-white">
              {editingCustomer ? t("editCustomer") : t("addCustomer")}
            </h2>
            <form onSubmit={editingCustomer ? handleUpdateCustomer : handleCreateCustomer}>
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("customerCode")} *
                </label>
                <input
                  type="text"
                  required
                  disabled={!!editingCustomer}
                  value={customerForm.customerCode}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, customerCode: e.target.value })
                  }
                  className="w-full rounded-md border border-gray-300 px-3 py-2 disabled:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:disabled:bg-gray-800"
                  placeholder={t("customerCodePlaceholder")}
                />
              </div>
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("customerName")} *
                </label>
                <div className="relative" ref={companyDropdownRef}>
                  <input
                    type="text"
                    required
                    value={customerForm.customerName || ''}
                    onChange={(e) => {
                      setCustomerForm({ ...customerForm, customerName: e.target.value });
                      handleCompanySearch(e.target.value);
                    }}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("customerNamePlaceholder")}
                    autoComplete="off"
                  />
                  {isSearching && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  )}
                  {showCompanyDropdown && companyResults.length > 0 && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50 max-h-60 overflow-y-auto">
                      {companyResults.map((company) => (
                        <button
                          key={company.entid}
                          type="button"
                          onClick={() => handleSelectCompany(company.entid, company.name)}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                        >
                          {company.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {isFetchingCreditCode && (
                  <p className="mt-1 text-xs text-blue-500 dark:text-blue-400">
                    {t("fetchingCompanyInfo")}
                  </p>
                )}
              </div>
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("creditCode")}
                </label>
                <input
                  type="text"
                  value={customerForm.creditCode}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, creditCode: e.target.value })
                  }
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  placeholder={t("creditCodePlaceholder")}
                  maxLength={18}
                />
              </div>
              <div className="mb-4 grid grid-cols-2 gap-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t("customerType")}
                  </label>
                  <select
                    value={customerForm.customerType}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        customerType: e.target.value as CustomerType,
                      })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="terminal">{t("terminal")}</option>
                    <option value="agent">{t("agent")}</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    {t("status")}
                  </label>
                  <select
                    value={customerForm.status}
                    onChange={(e) =>
                      setCustomerForm({
                        ...customerForm,
                        status: e.target.value as CustomerStatus,
                      })
                    }
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="active">{t("cooperating")}</option>
                    <option value="inactive">{t("stopped")}</option>
                  </select>
                </div>
              </div>
              <div className="mb-4">
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("phone")}
                </label>
                <input
                  type="tel"
                  value={customerForm.phone}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, phone: e.target.value })
                  }
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  placeholder={t("phonePlaceholder")}
                />
              </div>
              <div className="mb-6">
                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                  {t("address")}
                </label>
                <textarea
                  value={customerForm.address}
                  onChange={(e) =>
                    setCustomerForm({ ...customerForm, address: e.target.value })
                  }
                  className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  rows={3}
                  placeholder={t("addressPlaceholder")}
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowCustomerForm(false);
                    resetCustomerForm();
                  }}
                  className="rounded-md border border-gray-300 bg-white px-4 py-2 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                >
                  {t("cancel")}
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                >
                  {editingCustomer ? t("update") : t("create")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Contact Management Modal */}
      {showContactForm && selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-4 shadow-lg dark:bg-gray-800">
            <div className="mb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {t("manageContact")}
                </h2>
                <p className="mt-0.5 text-xs text-gray-600 dark:text-gray-400">
                  {selectedCustomer.customerName}
                </p>
              </div>
              <button
                onClick={() => {
                  setShowContactForm(false);
                  setSelectedCustomer(null);
                  setEditingContact(null);
                  resetContactForm();
                }}
                className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
              >
                {t("close")}
              </button>
            </div>

            <div className="mb-4">
              <form onSubmit={editingContact ? handleUpdateContact : handleCreateContact} className="mb-4">
                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                      {t("contactType")}
                    </label>
                    <select
                      value={contactForm.contactType}
                      onChange={(e) =>
                        setContactForm({
                          ...contactForm,
                          contactType: e.target.value as ContactType,
                        })
                      }
                      className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="procurement">{t("procurement")}</option>
                      <option value="technical">{t("technical")}</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                      {t("contactName")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.contactName}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, contactName: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("contactName")}
                    />
                  </div>
                </div>
                <div className="mb-3 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                      {t("contactPhone")}
                    </label>
                    <input
                      type="tel"
                      value={contactForm.contactPhone}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, contactPhone: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("contactPhone")}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                      {t("contactEmail")}
                    </label>
                    <input
                      type="email"
                      value={contactForm.contactEmail}
                      onChange={(e) =>
                        setContactForm({ ...contactForm, contactEmail: e.target.value })
                      }
                      className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("contactEmail")}
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                    {t("position")}
                  </label>
                  <input
                    type="text"
                    value={contactForm.position}
                    onChange={(e) =>
                      setContactForm({ ...contactForm, position: e.target.value })
                    }
                    className="w-full rounded-md border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("position")}
                  />
                </div>
                <div className="flex justify-end gap-2">
                  {editingContact && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingContact(null);
                        resetContactForm();
                      }}
                      className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:hover:bg-gray-600"
                    >
                      {t("cancelEdit")}
                    </button>
                  )}
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    {editingContact ? t("update") : t("add")}
                  </button>
                </div>
              </form>

              <div className="border-t border-gray-200 dark:border-gray-700 pt-3">
                <h3 className="mb-2 text-xs font-medium text-gray-700 dark:text-gray-300">
                  {t("contactList")}
                </h3>
                {customerContacts.length === 0 ? (
                  <div className="text-center py-3 text-xs text-gray-500 dark:text-gray-400">
                    {t("noContacts")}
                  </div>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {customerContacts.map((contact) => (
                      <div
                        key={contact.id}
                        className="rounded-md border border-gray-200 bg-gray-50 p-2 dark:border-gray-700 dark:bg-gray-900"
                      >
                        <div className="flex justify-between items-start gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-xs font-medium ${getContactTypeColor(
                                  contact.contactType
                                )}`}
                              >
                                {getContactTypeText(contact.contactType)}
                              </span>
                              <span className="font-medium text-sm text-gray-900 dark:text-white">
                                {contact.contactName}
                              </span>
                              {contact.position && (
                                <span className="text-xs text-gray-600 dark:text-gray-400 truncate">
                                  ({contact.position})
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-600 dark:text-gray-400 space-y-0.5">
                              {contact.contactPhone && <div className="truncate">{contact.contactPhone}</div>}
                              {contact.contactEmail && <div className="truncate">{contact.contactEmail}</div>}
                            </div>
                          </div>
                          <div className="flex gap-1.5 flex-shrink-0">
                            <button
                              onClick={() => handleEditContact(contact)}
                              className="rounded-md bg-blue-50 px-2 py-1 text-xs text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50"
                            >
                              {t("edit")}
                            </button>
                            <button
                              onClick={() => handleDeleteContact(contact.id)}
                              className="rounded-md bg-red-50 px-2 py-1 text-xs text-red-700 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                            >
                              {t("delete")}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 客户详情弹窗 */}
      {showCustomerDetail && detailCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">{t("customerDetail")}</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                  {detailCustomer.customerCode}
                </p>
              </div>
              <button
                onClick={() => setShowCustomerDetail(false)}
                className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-6">
              {/* 基本信息 */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-2 border-b border-gray-200 dark:border-gray-600">
                  {t("basicInfo")}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("customerCode")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">{detailCustomer.customerCode || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("customerName")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">{detailCustomer.customerName || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("creditCode")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5 font-mono">{detailCustomer.creditCode || "-"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("customerType")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">
                      {detailCustomer.customerType === "terminal" ? t("terminalCustomer") : t("agentCustomer")}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("status")}</p>
                    <p className="text-sm mt-0.5">
                      {detailCustomer.status === "active" ? (
                        <span className="text-green-600 dark:text-green-400">{t("active")}</span>
                      ) : (
                        <span className="text-red-600 dark:text-red-400">{t("stopped")}</span>
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("phone")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">{detailCustomer.phone || "-"}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("address")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">{detailCustomer.address || "-"}</p>
                  </div>
                </div>
              </div>

              {/* 统计信息 */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-2 border-b border-gray-200 dark:border-gray-600">
                  {t("stats")}
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("createdAt")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">
                      {detailCustomer.createdAt ? new Date(detailCustomer.createdAt).toLocaleString("zh-CN") : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{t("updatedAt")}</p>
                    <p className="text-sm text-gray-900 dark:text-white mt-0.5">
                      {detailCustomer.updatedAt ? new Date(detailCustomer.updatedAt).toLocaleString("zh-CN") : "-"}
                    </p>
                  </div>
                </div>
              </div>

              {/* 联系人信息 - 需要客户联系人查看权限 */}
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 pb-2 border-b border-gray-200 dark:border-gray-600">
                  {t("contactInfo")}
                </h3>
                {hasContactPermission === false ? (
                  <div className="py-4 text-center">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {t("noContactPermission")}
                    </p>
                  </div>
                ) : loadingContacts ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
                    <span className="ml-2 text-sm text-gray-500">{t("loading")}</span>
                  </div>
                ) : customerContacts.length > 0 ? (
                  <div className="border border-gray-200 dark:border-gray-600 rounded-lg overflow-hidden">
                    <table className="w-full text-sm">
                      <thead className="bg-gray-50 dark:bg-gray-700">
                        <tr>
                          <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-300 font-medium">{t("contactName")}</th>
                          <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-300 font-medium">{t("department")}</th>
                          <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-300 font-medium">{t("position")}</th>
                          <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-300 font-medium">{t("contactPhone")}</th>
                          <th className="text-left py-2 px-3 text-gray-600 dark:text-gray-300 font-medium">{t("contactEmail")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {customerContacts.map((contact, idx) => (
                          <tr key={contact.id || idx} className="border-t border-gray-100 dark:border-gray-600">
                            <td className="py-2 px-3 text-gray-900 dark:text-white">{contact.contactName || "-"}</td>
                            <td className="py-2 px-3 text-gray-900 dark:text-white">-</td>
                            <td className="py-2 px-3 text-gray-900 dark:text-white">{contact.position || "-"}</td>
                            <td className="py-2 px-3 text-gray-900 dark:text-white">{contact.contactPhone || "-"}</td>
                            <td className="py-2 px-3 text-gray-900 dark:text-white">{contact.contactEmail || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400 py-4 text-center">{t("noContacts")}</p>
                )}
              </div>

              {/* 操作按钮 */}
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-600">
                <button
                  onClick={() => setShowCustomerDetail(false)}
                  className="px-4 py-2 text-sm text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                >
                  {t("close")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
