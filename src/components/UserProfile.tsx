"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { UserRoleDisplayNames, UserRole, type User } from "@/storage/database/shared/schema";
import { RESOURCE_NAMES, PERMISSION_NAMES } from "@/lib/permissionUtils";
import { exportDelegations } from "@/utils/excelExport";
import { useTranslations, useLocale } from "next-intl";

type ResourceType = "projects" | "tasks" | "users" | "customers" | "customer_contacts" | "contracts" | "orders" | "products" | "config";
type PermissionType = "view" | "edit" | "delete" | "use";

const useCommonTranslations = () => useTranslations("common");

// 资源中文名称（按权限管理页面顺序）
const RESOURCE_KEYS: ResourceType[] = ["projects", "tasks", "users", "customers", "customer_contacts", "contracts", "orders", "products", "config"];
const RESOURCE_KEY_NAMES: Record<ResourceType, string> = {
  projects: "resourceProjectManagement",
  tasks: "resourceTaskManagement",
  users: "resourceUserManagement",
  customers: "resourceCustomerManagement",
  customer_contacts: "resourceCustomerContacts",
  contracts: "resourceContractManagement",
  orders: "resourceOrderManagement",
  products: "resourceProductManagement",
  config: "resourceCodeManagement",
};

const APPROVAL_TYPE_VALUES = ["order", "contract", "new_project", "edit_project", "delete_project"];
const APPROVAL_TYPE_KEYS: Record<string, string> = {
  order: "approvalOrder",
  contract: "approvalContract",
  new_project: "approvalNewProject",
  edit_project: "approvalEditProject",
  delete_project: "approvalDeleteProject",
};

const APPROVAL_TYPE_LABEL_KEYS: Record<string, string> = {
  order: "approvalOrder",
  contract: "approvalContract",
  new_project: "approvalNewProjectLabel",
  edit_project: "approvalEditProjectLabel",
  delete_project: "approvalDeleteProjectLabel",
};

export default function UserProfile() {
  const router = useRouter();
  const t = useTranslations("userProfile");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [showMacBinding, setShowMacBinding] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [macAddress, setMacAddress] = useState("");
  const [isDetectingMac, setIsDetectingMac] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // 代理人设置状态
  const [delegations, setDelegations] = useState<any[]>([]);
  const [delegationsLoading, setDelegationsLoading] = useState(false);
  const [showProxyModal, setShowProxyModal] = useState(false);
  const [editingProxyId, setEditingProxyId] = useState<string | null>(null);
  const [proxyModalData, setProxyModalData] = useState({
    proxyId: "",
    approvalTypes: [] as string[],
    startDate: "",
    endDate: "",
  });
  const [proxySearchText, setProxySearchText] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [proxyActionLoading, setProxyActionLoading] = useState(false);
  const [proxyError, setProxyError] = useState("");
  const [departments, setDepartments] = useState<{ id: string; departmentName: string }[]>([]);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
  const [showDeptDropdown, setShowDeptDropdown] = useState(false);

  // 代理记录筛选
  const [filterAgentName, setFilterAgentName] = useState("");
  const [filterApprovalType, setFilterApprovalType] = useState("");
  const [filterStartDate, setFilterStartDate] = useState("");
  const [filterEndDate, setFilterEndDate] = useState("");
  const [filterCreatedStart, setFilterCreatedStart] = useState("");
  const [filterCreatedEnd, setFilterCreatedEnd] = useState("");

  // 查询结果
  const [queryDelegations, setQueryDelegations] = useState<any[] | null>(null);
  const [queryLoading, setQueryLoading] = useState(false);

  // 用户权限状态
  const [userPermissions, setUserPermissions] = useState<Record<string, string[]>>({});
  const [permissionsLoading, setPermissionsLoading] = useState(false);

  // 加载用户信息
  useEffect(() => {
    loadUserProfile();
    loadUserPermissions();
    fetchDelegations();
  }, []);

  // 关闭部门下拉菜单（点击外部）
  useEffect(() => {
    const handler = () => setShowDeptDropdown(false);
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [showDeptDropdown]);

  // 加载用户权限
  const loadUserPermissions = async () => {
    setPermissionsLoading(true);
    try {
      const res = await fetch("/api/permissions/my", {
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setUserPermissions(data.data);
      }
    } catch (err) {
      console.error("Error loading user permissions:", err);
    } finally {
      setPermissionsLoading(false);
    }
  };

  const loadUserProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login?redirect=/app");
        return;
      }

      const res = await fetch("/api/user/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      if (data.success) {
        setCurrentUser(data.data);
        setFormData({
          fullName: data.data.fullName || "",
          email: data.data.email,
          phone: (data.data as any).phone || "",
        });
        setMacAddress((data.data as any).macAddress || "");
      } else {
        router.push("/login?redirect=/app");
      }
    } catch (err) {
      console.error("Error loading user profile:", err);
      router.push("/login?redirect=/app");
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // 验证表单
    if (!formData.email) {
      setError(t("emailRequired"));
      return;
    }

    // 邮箱格式验证
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError(t("emailInvalid"));
      return;
    }

    // 手机号格式验证（如果填写了）
    if (formData.phone) {
      const phoneRegex = /^1[3-9]\d{9}$/;
      if (!phoneRegex.test(formData.phone)) {
        setError(t("phoneInvalid"));
        return;
      }
    }

    setLoading(true);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (data.success) {
        // 更新当前用户信息
        setCurrentUser(data.data);

        // 更新 localStorage 中的用户信息
        localStorage.setItem("user", JSON.stringify(data.data));

        setSuccess(t("personalInfoUpdated"));
        setIsEditing(false);
      } else {
        setError(data.error || t("updateFailed"));
      }
    } catch (err) {
      console.error("Error updating user profile:", err);
      setError(t("updateFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    // 重置表单
    if (currentUser) {
      setFormData({
        fullName: currentUser.fullName || "",
        email: currentUser.email,
        phone: (currentUser as any).phone || "",
      });
    }
    setIsEditing(false);
    setError("");
    setSuccess("");
  };

  const handleChangePassword = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
    setError("");
    setSuccess("");
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    // 验证表单
    if (!passwordData.currentPassword) {
      setError(t("currentPasswordRequired"));
      return;
    }

    if (!passwordData.newPassword) {
      setError(t("newPasswordRequired"));
      return;
    }

    // 密码长度验证
    if (passwordData.newPassword.length < 6) {
      setError(t("newPasswordMinLength"));
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setError(t("passwordMismatch"));
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          credentials: "include",
        },
        body: JSON.stringify({
          currentPassword: passwordData.currentPassword,
          newPassword: passwordData.newPassword,
        }),
      });

      const data = await res.json();

      if (data.success) {
        // token 由 httpOnly Cookie 管理，无需写入 localStorage

        setSuccess(t("passwordChanged"));
        setPasswordData({
          currentPassword: "",
          newPassword: "",
          confirmPassword: "",
        });
        setShowChangePassword(false);

        // 延迟2秒后清除成功消息
        setTimeout(() => {
          setSuccess("");
        }, 2000);
      } else {
        setError(data.error || t("passwordChangeFailed"));
      }
    } catch (err) {
      console.error("Error changing password:", err);
      setError(t("passwordChangeFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleCancelPassword = () => {
    setPasswordData({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setShowChangePassword(false);
    setError("");
    setSuccess("");
  };

  // 自动检测MAC地址
  const handleDetectMac = async () => {
    setIsDetectingMac(true);
    setError("");
    
    try {
      // 尝试从API获取MAC地址
      const res = await fetch("/api/auth/mac-address");
      const data = await res.json();
      
      if (data.success && data.data.macAddress) {
        setMacAddress(data.data.macAddress);
        setSuccess(t("macAutoDetected"));
      } else {
        // 尝试从localStorage获取保存的MAC地址
        const savedMac = localStorage.getItem("savedMacAddress");
        if (savedMac) {
          setMacAddress(savedMac);
          setSuccess(t("macLoadedFromCache"));
        } else {
          setError(t("macBrowserLimit"));
        }
      }
    } catch (err) {
      console.error("Error detecting MAC address:", err);
      // 尝试从localStorage获取保存的MAC地址
      const savedMac = localStorage.getItem("savedMacAddress");
      if (savedMac) {
        setMacAddress(savedMac);
        setSuccess(t("macLoadedFromCache"));
      } else {
        setError(t("macAutoDetectFailed"));
      }
    } finally {
      setIsDetectingMac(false);
    }
  };

  // 绑定MAC地址
  const handleBindMac = async () => {
    if (!macAddress.trim()) {
      setError(t("inputMacAddress"));
      return;
    }

    // 验证MAC地址格式
    const macRegex = /^([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})$/;
    if (!macRegex.test(macAddress.trim())) {
      setError(t("macFormatInvalid"));
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/bind-mac", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ macAddress: macAddress.trim() }),
      });

      const data = await res.json();

      if (data.success) {
        // 更新当前用户信息
        setCurrentUser(data.data);
        // 更新 localStorage 中的用户信息
        localStorage.setItem("user", JSON.stringify(data.data));
        // 保存MAC地址到localStorage
        localStorage.setItem("savedMacAddress", macAddress.trim());
        
        setSuccess(t("macBound"));
        setShowMacBinding(false);
      } else {
        setError(data.error || t("macBindFailed"));
      }
    } catch (err) {
      console.error("Error binding MAC address:", err);
      setError(t("macBindFailed"));
    } finally {
      setLoading(false);
    }
  };

  // 解绑MAC地址
  const handleUnbindMac = async () => {
    if (!confirm(t("confirmUnbindMAC"))) {
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("/api/user/bind-mac", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (data.success) {
        // 更新当前用户信息
        setCurrentUser(data.data);
        // 更新 localStorage 中的用户信息
        localStorage.setItem("user", JSON.stringify(data.data));
        // 清除localStorage中保存的MAC地址
        localStorage.removeItem("savedMacAddress");
        setMacAddress("");
        
        setSuccess(t("macUnbound"));
      } else {
        setError(data.error || t("macUnbindFailed"));
      }
    } catch (err) {
      console.error("Error unbinding MAC address:", err);
      setError(t("macUnbindFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push("/app");
  };

  // 代理人设置相关
  const fetchDelegations = async (params?: Record<string, string>) => {
    setDelegationsLoading(true);
    try {
      const qs = params ? "?" + new URLSearchParams(params).toString() : "";
      const token = localStorage.getItem("token");
      const res = await fetch("/api/delegations" + qs, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setDelegations(data);
      }
    } catch {
      // ignore
    } finally {
      setDelegationsLoading(false);
    }
  };

  const handleUserSearch = async (query: string, deptId?: string) => {
    const hasQuery = query.trim().length > 0;
    const hasDept = !!deptId;
    if (!hasQuery && !hasDept) {
      setSearchResults([]);
      return;
    }
    try {
      const p = new URLSearchParams();
      if (hasQuery) p.set("q", query.trim());
      if (hasDept) p.set("departmentId", deptId!);
      const token = localStorage.getItem("token");
      const res = await fetch(`/api/users/search?${p.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const data = await res.json();
        setSearchResults(data || []);
      }
    } catch {
      // ignore
    }
  };

  const handleProxySubmit = async () => {
    const { proxyId, approvalTypes, startDate, endDate } = proxyModalData;
    if (!proxyId) {
      setProxyError(t("proxySelectPerson"));
      return;
    }
    if (approvalTypes.length === 0) {
      setProxyError(t("proxySelectAtLeastOneType"));
      return;
    }
    if (!startDate || !endDate) {
      setProxyError(t("proxySetDateRange"));
      return;
    }
    if (startDate > endDate) {
      setProxyError(t("proxyStartAfterEnd"));
      return;
    }

    setProxyActionLoading(true);
    setProxyError("");

    try {
      const token = localStorage.getItem("token");
      const url = editingProxyId ? `/api/delegations/${editingProxyId}` : "/api/delegations";
      const method = editingProxyId ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({ proxyId, approvalTypes, startDate, endDate }),
      });

      if (res.ok) {
        setShowProxyModal(false);
        setSearchResults([]);
        fetchDelegations();
        setQueryDelegations(null);
      } else {
        const data = await res.json();
        setProxyError(data.error || t("proxyOperationFailed"));
      }
    } catch {
      setProxyError(t("proxyNetworkError"));
    } finally {
      setProxyActionLoading(false);
    }
  };

  const handleFilterSearch = async () => {
    const params: Record<string, string> = {};
    if (filterAgentName.trim()) params.agentName = filterAgentName.trim();
    if (filterApprovalType) params.approvalType = filterApprovalType;
    if (filterStartDate) params.startDate = filterStartDate;
    if (filterEndDate) params.endDate = filterEndDate;
    if (filterCreatedStart) params.createdAtStart = filterCreatedStart;
    if (filterCreatedEnd) params.createdAtEnd = filterCreatedEnd;
    setQueryLoading(true);
    try {
      const qs = Object.keys(params).length ? "?" + new URLSearchParams(params).toString() : "";
      const res = await fetch("/api/delegations" + qs);
      if (res.ok) {
        const data = await res.json();
        setQueryDelegations(data);
      }
    } catch {
      // ignore
    } finally {
      setQueryLoading(false);
    }
  };

  const handleResetFilter = () => {
    setFilterAgentName("");
    setFilterApprovalType("");
    setFilterStartDate("");
    setFilterEndDate("");
    setFilterCreatedStart("");
    setFilterCreatedEnd("");
    setQueryDelegations(null);
  };

  const handleNewProxy = () => {
    setEditingProxyId(null);
    setProxyModalData({ proxyId: "", approvalTypes: [], startDate: "", endDate: "" });
    setProxySearchText("");
    setSearchResults([]);
    setSelectedDepartmentId("");
    setProxyError("");
    setShowProxyModal(true);
  };

  const handleEditProxy = (d: any) => {
    setEditingProxyId(d.id);
    setProxyModalData({
      proxyId: d.proxyId,
      approvalTypes: d.approvalTypes || [],
      startDate: d.startDate || "",
      endDate: d.endDate || "",
    });
    setProxySearchText(d.proxyName || d.proxyUsername || "");
    setSearchResults([]);
    setSelectedDepartmentId("");
    setProxyError("");
    setShowProxyModal(true);
  };

  const handleCancelDelegation = async (id: string) => {
    if (!confirm(t("confirmCancelProxy"))) {
      return;
    }

    setProxyActionLoading(true);
    try {
      const res = await fetch(`/api/delegations/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchDelegations();
        handleFilterSearch();
      }
    } catch {
      // ignore
    } finally {
      setProxyActionLoading(false);
    }
  };

  const formatDate = (date: Date | string | null | undefined) => {
    if (!date) return "-";
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleDateString(locale, {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-red-600 border-t-transparent"></div>
          <p className="mt-4 text-gray-600">{t("loading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <div>
            <button
              onClick={handleBack}
              className="mb-4 inline-flex items-center text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              {t("back")}
            </button>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
              {t("profile")}
            </h1>
          </div>
          {!isEditing && (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
            >
              <svg
                className="w-4 h-4 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              {t("editProfile")}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 左侧：用户头像和基本信息 */}
          <div className="lg:col-span-1">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="text-center">
                {/* 用户头像 */}
                <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 rounded-full mb-4">
                  <span className="text-3xl font-bold text-red-600">
                    {currentUser.fullName?.charAt(0) || currentUser.username.charAt(0).toUpperCase()}
                  </span>
                </div>

                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                  {currentUser.fullName || currentUser.username}
                </h2>

                <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                  {UserRoleDisplayNames[currentUser.role as keyof typeof UserRoleDisplayNames] || t("projectMember")}
                </p>

                {/* 账户状态 */}
                <div className="flex items-center justify-center gap-2">
                  {currentUser.isActive ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                      {t("active")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
                      {t("inactive")}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{t("username")}</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {currentUser.username}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600 dark:text-gray-400">{t("createdAt")}</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatDate(currentUser.createdAt)}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 我的权限卡片 */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                {t("myPermissions")}
              </h3>
              
              {permissionsLoading ? (
                <div className="flex items-center justify-center py-6">
                  <div className="animate-spin rounded-full h-6 w-6 border-2 border-red-600 border-t-transparent"></div>
                </div>
              ) : (
                <>
                  {/* 系统管理员提示 */}
                  {(currentUser.role === UserRole.SYSTEM_ADMIN) && (
                    <div className="p-3 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        <span className="font-medium">{t("systemAdmin")}</span>{t("systemAdminTip")}
                      </p>
                    </div>
                  )}
                  
                  {/* 权限列表 */}
                  {(currentUser.role !== "system_admin" && currentUser.role !== "admin" && currentUser.role !== "administrator") && (
                    <>
                      {Object.keys(userPermissions).length === 0 ? (
                        <div className="py-4 text-center text-gray-500 dark:text-gray-400 text-sm">
                          <p>{t("noPermissions")}</p>
                          <p className="mt-1">{t("contactAdmin")}</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {RESOURCE_KEYS.map((key) => {
                            const perms = userPermissions[key] || [];
                            if (perms.length === 0) return null;
                            
                            return (
                              <div key={key} className="flex items-center justify-between py-1.5 border-b border-gray-100 dark:border-gray-700 last:border-0">
                                <span className="text-sm text-gray-700 dark:text-gray-300">{t(RESOURCE_KEY_NAMES[key])}</span>
                                <div className="flex gap-1">
                                  {perms.includes("view") && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300">
                                      {t("view")}
                                    </span>
                                  )}
                                  {perms.includes("edit") && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-yellow-100 text-yellow-700 dark:bg-yellow-900/50 dark:text-yellow-300">
                                      {t("edit")}
                                    </span>
                                  )}
                                  {perms.includes("delete") && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300">
                                      {t("delete")}
                                    </span>
                                  )}
                                  {perms.includes("use") && (
                                    <span className="px-1.5 py-0.5 text-xs font-medium rounded bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300">
                                      {t("use")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                  
                  {/* 权限说明 */}
                  <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                    <div className="flex flex-wrap gap-3 text-xs">
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-blue-500"></span>
                        <span className="text-gray-500 dark:text-gray-400">{t("view")}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-yellow-500"></span>
                        <span className="text-gray-500 dark:text-gray-400">{t("edit")}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-red-500"></span>
                        <span className="text-gray-500 dark:text-gray-400">{t("delete")}</span>
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded bg-green-500"></span>
                        <span className="text-gray-500 dark:text-gray-400">{t("use")}</span>
                      </span>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* 右侧：详细信息和编辑表单 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 修改密码卡片 */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  {t("changePassword")}
                </h3>
                {!showChangePassword && (
                  <button
                    onClick={() => setShowChangePassword(true)}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    {t("changePassword")}
                  </button>
                )}
              </div>

              {showChangePassword && (
                <form onSubmit={handlePasswordSubmit} className="space-y-4">
                  <div>
                    <label htmlFor="currentPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("currentPassword")} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="currentPassword"
                      name="currentPassword"
                      type="password"
                      required
                      value={passwordData.currentPassword}
                      onChange={handleChangePassword}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("inputCurrentPassword")}
                    />
                  </div>

                  <div>
                    <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("newPassword")} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      required
                      value={passwordData.newPassword}
                      onChange={handleChangePassword}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("inputNewPassword")}
                    />
                  </div>

                  <div>
                    <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("confirmNewPassword")} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type="password"
                      required
                      value={passwordData.confirmPassword}
                      onChange={handleChangePassword}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("inputConfirmPassword")}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleCancelPassword}
                      disabled={loading}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? t("modificationInProgress") : t("changePasswordBtn")}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* 个人信息卡片 */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-6">
                {isEditing ? t("editPersonalInfo") : t("personalInfo")}
              </h3>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {success && (
                <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <p className="text-sm text-green-600">{success}</p>
                </div>
              )}

              {isEditing ? (
                <form onSubmit={handleSave} className="space-y-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("username")}（{t("userProfile.readOnly")}）
                    </label>
                    <input
                      type="text"
                      value={currentUser.username}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label htmlFor="fullName" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("fullName")}
                    </label>
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("inputFullName")}
                    />
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("email")} <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="email"
                      name="email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("inputEmail")}
                    />
                  </div>

                  <div>
                    <label htmlFor="phone" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("phone")}
                    </label>
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder={t("inputPhone")}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("role")}（{t("userProfile.readOnly")}）
                    </label>
                    <input
                      type="text"
                      value={UserRoleDisplayNames[currentUser.role as keyof typeof UserRoleDisplayNames] || t("projectMember")}
                      disabled
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>

                  <div className="flex justify-end gap-3">
                    <button
                      type="button"
                      onClick={handleCancel}
                      disabled={loading}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 focus:ring-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? t("saving") : t("save")}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("username")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                        {currentUser.username}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("fullName")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                        {currentUser.fullName || "-"}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("email")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                        {currentUser.email}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("phone")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                        {(currentUser as any).phone || "-"}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("role")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                  {UserRoleDisplayNames[currentUser.role as keyof typeof UserRoleDisplayNames] || t("projectMember")}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("accountStatus")}
                      </label>
                      <p className="text-lg">
                        {currentUser.isActive ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300">
                            {t("active")}
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300">
                            {t("inactive")}
                          </span>
                        )}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("createdAt")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                        {formatDate(currentUser.createdAt)}
                      </p>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-500 dark:text-gray-400 mb-1">
                        {t("macAddress")}
                      </label>
                      <p className="text-lg text-gray-900 dark:text-white">
                        {(currentUser as any).macAddress || "-"}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* MAC地址绑定卡片 */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  {t("macBinding")}
                </h3>
                {!showMacBinding && (
                  <button
                    onClick={() => setShowMacBinding(true)}
                    className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                  >
                    {(currentUser as any).macAddress ? t("changeBinding") : t("macBinding")}
                  </button>
                )}
              </div>
              
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                {t("macBinding")}
              </p>

              {(currentUser as any).macAddress && !showMacBinding && (
                <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
                  <div>
                    <p className="text-sm font-medium text-green-800 dark:text-green-300">
                      {t("macBound")}
                    </p>
                    <p className="text-lg font-mono text-green-900 dark:text-green-200">
                      {(currentUser as any).macAddress}
                    </p>
                  </div>
                  <button
                    onClick={handleUnbindMac}
                    disabled={loading}
                    className="px-3 py-1.5 text-sm font-medium text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 disabled:opacity-50"
                  >
                    {t("unbindMAC")}
                  </button>
                </div>
              )}

              {showMacBinding && (
                <div className="space-y-4">
                  {error && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-600">{error}</p>
                    </div>
                  )}

                  {success && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-600">{success}</p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="macAddress" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      {t("macAddress")}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="macAddress"
                        type="text"
                        value={macAddress}
                        onChange={(e) => {
                          setMacAddress(e.target.value);
                          setError("");
                          setSuccess("");
                        }}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white font-mono"
                        placeholder={t("macFormatExample")}
                      />
                      <button
                        type="button"
                        onClick={handleDetectMac}
                        disabled={isDetectingMac}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 disabled:opacity-50 whitespace-nowrap"
                      >
                        {isDetectingMac ? t("detecting") : t("autoDetect")}
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                      {t("macFormatExample")}
                    </p>
                  </div>

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMacBinding(false);
                        setMacAddress((currentUser as any).macAddress || "");
                        setError("");
                        setSuccess("");
                      }}
                      disabled={loading}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      type="button"
                      onClick={handleBindMac}
                      disabled={loading}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 focus:ring-2 focus:ring-green-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {loading ? t("binding") : t("confirmBind")}
                    </button>
                  </div>
                </div>
               )}
            </div>

            {/* 代理人设置卡片 */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900 dark:text-white">
                  {t("proxySettings")}
                </h3>
                <button
                  onClick={handleNewProxy}
                  className="inline-flex items-center px-3 py-1.5 border border-transparent text-sm font-medium rounded text-white bg-orange-500 hover:bg-orange-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                >
                  {t("addProxy")}
                </button>
              </div>

              <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                {t("proxySettings")}
              </p>

              {/* 当前生效中的代理 */}
              <div className="mb-4 p-4 border-2 border-emerald-200 dark:border-emerald-800 rounded-lg bg-emerald-50/50 dark:bg-emerald-900/10">
                <h4 className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-3">{t("currentProxies")}</h4>
                {delegationsLoading ? (
                  <div className="flex items-center justify-center py-4">
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-emerald-500 border-t-transparent"></div>
                  </div>
                ) : (() => {
                  const today = new Date().toISOString().slice(0, 10);
                  const activeList = delegations.filter((d: any) =>
                    d.isActive && d.startDate <= today && d.endDate >= today
                  );
                  if (activeList.length === 0) {
                    return <p className="text-sm text-gray-500 dark:text-gray-400 py-2">{t("noProxies")}</p>;
                  }
                  return (
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-sm">
                        <thead>
                          <tr className="border-b border-emerald-200 dark:border-emerald-800">
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs">#</th>
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs">{tc("code") || "Code"}</th>
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs">{t("proxyName")}</th>
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs">{t("proxyApprovalTypes")}</th>
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs w-32">{t("proxyDateRange")}</th>
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs">{tc("createdAt")}</th>
                            <th className="text-left py-1.5 px-3 text-emerald-600 dark:text-emerald-400 font-medium text-xs">{tc("actions")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {activeList.map((d: any, idx: number) => (
                            <tr key={d.id} className="border-b border-emerald-100 dark:border-emerald-900/50 hover:bg-emerald-50 dark:hover:bg-emerald-900/20">
                              <td className="py-1.5 px-3 text-gray-700 dark:text-gray-300 text-xs">{idx + 1}</td>
                              <td className="py-1.5 px-3 text-gray-700 dark:text-gray-300 font-mono text-xs">{d.proxyCode || "-"}</td>
                              <td className="py-1.5 px-3">
                                <div className="text-gray-900 dark:text-white font-medium text-xs">{d.proxyName || d.proxyUsername || "-"}</div>
                                <div className="text-xs text-gray-400">{d.proxyEmail || ""}</div>
                              </td>
                              <td className="py-1.5 px-3 text-gray-700 dark:text-gray-300 text-xs">{(d.approvalTypes || []).map((tp: string) => t(APPROVAL_TYPE_LABEL_KEYS[tp] || tp)).join("、") || "-"}</td>
                              <td className="py-1.5 px-3 text-gray-700 dark:text-gray-300 text-xs whitespace-nowrap">{d.startDate || "-"} ~ {d.endDate || "-"}</td>
                              <td className="py-1.5 px-3 text-gray-700 dark:text-gray-300 text-xs">{d.createdAt ? d.createdAt.slice(0, 10) : "-"}</td>
                              <td className="py-1.5 px-3">
                                <div className="flex gap-2">
                                  <button onClick={() => handleEditProxy(d)} className="text-orange-500 hover:text-orange-600 text-xs">{t("edit")}</button>
                                  <button onClick={() => handleCancelDelegation(d.id)} className="text-red-500 hover:text-red-600 text-xs">{t("cancelProxy")}</button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>

              {/* 查询区域 */}
              <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
                <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">{t("proxyRecordFilter")}</h4>
              <div className="flex flex-wrap items-end gap-2 mb-4 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t("proxyName")}</span>
                  <input
                    type="text"
                    placeholder={t("inputNameSearch")}
                    value={filterAgentName}
                    onChange={(e) => setFilterAgentName(e.target.value)}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500 focus:border-orange-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white w-40"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t("proxyApprovalTypes")}</span>
                  <select
                    value={filterApprovalType}
                    onChange={(e) => setFilterApprovalType(e.target.value)}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500 focus:border-orange-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="">{t("all")}</option>
                    {APPROVAL_TYPE_VALUES.map((val) => (
                      <option key={val} value={val}>{t(APPROVAL_TYPE_KEYS[val])}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t("proxyStartDate")}</span>
                  <input
                    type="date"
                    value={filterStartDate}
                    onChange={(e) => setFilterStartDate(e.target.value)}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500 focus:border-orange-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white w-32"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t("proxyEndDate")}</span>
                  <input
                    type="date"
                    value={filterEndDate}
                    onChange={(e) => setFilterEndDate(e.target.value)}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500 focus:border-orange-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white w-32"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t("createdAtStart")}</span>
                  <input
                    type="date"
                    value={filterCreatedStart}
                    onChange={(e) => setFilterCreatedStart(e.target.value)}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500 focus:border-orange-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white w-32"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400">{t("createdAtEnd")}</span>
                  <input
                    type="date"
                    value={filterCreatedEnd}
                    onChange={(e) => setFilterCreatedEnd(e.target.value)}
                    className="px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-1 focus:ring-orange-500 focus:border-orange-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white w-32"
                  />
                </div>
                <button
                  onClick={handleFilterSearch}
                  className="px-3 py-1.5 text-sm bg-orange-500 text-white rounded hover:bg-orange-600 h-9"
                >
                  {tc("search")}
                </button>
                <button
                  onClick={() => {
                    if (queryDelegations && queryDelegations.length > 0) {
                      exportDelegations(queryDelegations);
                    } else {
                      alert(t("noExportData"));
                    }
                  }}
                  className="px-3 py-1.5 text-sm bg-green-500 text-white rounded hover:bg-green-600 h-9"
                >
                  {t("export")}
                </button>
                <button
                  onClick={handleResetFilter}
                  className="px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700 h-9"
                >
                  {tc("reset")}
                </button>
              </div>

              {/* 查询结果 */}
              {queryDelegations !== null && (
                <div className="overflow-x-auto mt-4">
                  <table className="min-w-full text-sm">
                    <thead>
                       <tr className="border-b border-gray-200 dark:border-gray-700">
                         <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">#</th>
                         <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">{tc("code") || "Code"}</th>
                         <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">{t("proxyName")}</th>
                         <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">{t("proxyApprovalTypes")}</th>
                         <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium w-32">{t("proxyDateRange")}</th>
                          <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">{tc("createdAt")}</th>
                          <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">{tc("status")}</th>
                          <th className="text-left py-2 px-3 text-gray-500 dark:text-gray-400 font-medium">{t("expiredAt")}</th>
                       </tr>
                    </thead>
                    <tbody>
                      {queryLoading ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-gray-400">
                            <div className="animate-spin rounded-full h-5 w-5 border-2 border-orange-500 border-t-transparent mx-auto"></div>
                          </td>
                        </tr>
                      ) : queryDelegations.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-gray-400">{t("noMatchingRecords")}</td>
                        </tr>
                      ) : (
                        queryDelegations.map((d: any, idx: number) => {
                          const today = new Date().toISOString().slice(0, 10);
                          const isInRange = d.isActive && d.startDate <= today && d.endDate >= today;
                          const isPending = d.isActive && d.startDate > today;
                           const statusLabel = !d.isActive ? t("proxyInvalid") : isInRange ? t("proxyValid") : isPending ? t("proxyNotStarted") : t("proxyExpired");
                          const statusColor = isInRange ? "green" : !d.isActive || !isPending ? "red" : "yellow";
                          return (
                          <tr key={d.id} className="border-b border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300">{idx + 1}</td>
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300 font-mono text-xs">{d.proxyCode || "-"}</td>
                            <td className="py-2 px-3">
                              <div className="text-gray-900 dark:text-white font-medium text-sm">{d.proxyName || d.proxyUsername || "-"}</div>
                              <div className="text-xs text-gray-400">{d.proxyEmail || ""}</div>
                            </td>
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300 text-xs">{(d.approvalTypes || []).map((tp: string) => t(APPROVAL_TYPE_LABEL_KEYS[tp] || tp)).join("、") || "-"}</td>
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300 text-xs whitespace-nowrap">{d.startDate || "-"} ~ {d.endDate || "-"}</td>
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300 text-xs">{d.createdAt ? d.createdAt.slice(0, 10) : "-"}</td>
                            <td className="py-2 px-3">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                statusColor === "green" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300" :
                                statusColor === "yellow" ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300" :
                                "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300"
                              }`}>
                                {statusLabel}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-gray-700 dark:text-gray-300 text-xs">{d.expiredAt ? d.expiredAt.slice(0, 10) : "-"}</td>
                          </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
              </div>
            </div>

            {/* 代理人设置模态框 */}
            {showProxyModal && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-lg mx-4 p-6">
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
                    {editingProxyId ? t("editProxy") : t("addProxy")}
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("proxyName")}</label>
                      {editingProxyId ? (
                        <div className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-900 dark:border-gray-600 dark:bg-gray-700 dark:text-white">
                          {proxySearchText}
                        </div>
                      ) : (
                        <div>
                          <div className="flex gap-2">
                            <div className="relative">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (departments.length === 0) {
                                    const token = localStorage.getItem("token");
                                    fetch("/api/departments", {
                                        headers: token ? { Authorization: `Bearer ${token}` } : {},
                                      })
                                      .then((r) => r.json())
                                      .then((data) => setDepartments(data?.data || []))
                                      .catch(() => {});
                                  }
                                  setShowDeptDropdown(!showDeptDropdown);
                                }}
                                className="h-10 px-3 border border-gray-300 rounded-lg text-sm text-gray-700 bg-white hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 whitespace-nowrap flex items-center gap-1"
                              >
                                {selectedDepartmentId
                                  ? departments.find((d) => d.id === selectedDepartmentId)?.departmentName || t("departmentSelected")
                                  : t("selectDepartment")}
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                                </svg>
                              </button>
                              {showDeptDropdown && (
                                <div className="absolute z-10 mt-1 w-44 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedDepartmentId("");
                                      setShowDeptDropdown(false);
                                      if (proxySearchText.trim()) {
                                        handleUserSearch(proxySearchText);
                                      }
                                    }}
                                    className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 ${!selectedDepartmentId ? "bg-orange-50 dark:bg-orange-900/30 text-orange-600" : "text-gray-700 dark:text-gray-300"}`}
                                  >
                                    {t("all")}
                                  </button>
                                  {departments.map((dept, idx) => (
                                    <button
                                      key={dept.id || `dept-${idx}`}
                                      type="button"
                                      onClick={() => {
                                        setSelectedDepartmentId(dept.id);
                                        setShowDeptDropdown(false);
                                        handleUserSearch(proxySearchText, dept.id);
                                      }}
                                      className={`w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 ${selectedDepartmentId === dept.id ? "bg-orange-50 dark:bg-orange-900/30 text-orange-600" : "text-gray-700 dark:text-gray-300"}`}
                                    >
                                      {dept.departmentName}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                            <div className="relative flex-1">
                              <input
                                type="text"
                                value={proxySearchText}
                                onChange={(e) => {
                                  setProxySearchText(e.target.value);
                                  if (e.target.value.trim().length > 0 || selectedDepartmentId) {
                                    handleUserSearch(e.target.value, selectedDepartmentId || undefined);
                                  } else {
                                    setSearchResults([]);
                                  }
                                }}
                                className="w-full h-10 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                                placeholder={t("inputNameSearch")}
                              />
                              {searchResults.length > 0 && (
                                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                                  {searchResults.map((u: any) => (
                                    <button
                                      key={u.id}
                                      type="button"
                                      onClick={() => {
                                        setProxyModalData({ ...proxyModalData, proxyId: u.id });
                                        setProxySearchText(u.fullName || u.username);
                                        setSearchResults([]);
                                      }}
                                      className="w-full text-left px-3 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 border-b border-gray-100 dark:border-gray-700 last:border-0"
                                    >
                                      <div className="text-sm text-gray-900 dark:text-white font-medium">
                                        {u.fullName || u.username}
                                      </div>
                                      <div className="text-xs text-gray-400 mt-0.5">
                                        {u.departmentName && <span>{u.departmentName} · </span>}
                                        {u.email}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                      {proxyModalData.proxyId && (
                        <p className="mt-1 text-xs text-orange-500">
                          {t("selected")}: {proxySearchText}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("proxyApprovalTypes")}</label>
                      <div className="flex flex-wrap gap-3">
                        {APPROVAL_TYPE_VALUES.map((val) => (
                          <label key={val} className="flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={proxyModalData.approvalTypes.includes(val)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setProxyModalData({
                                    ...proxyModalData,
                                    approvalTypes: [...proxyModalData.approvalTypes, val],
                                  });
                                } else {
                                  setProxyModalData({
                                    ...proxyModalData,
                                    approvalTypes: proxyModalData.approvalTypes.filter((v) => v !== val),
                                  });
                                }
                              }}
                              className="w-4 h-4 text-orange-500 border-gray-300 rounded focus:ring-orange-500"
                            />
                            {t(APPROVAL_TYPE_KEYS[val])}
                          </label>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("proxyStartDate")}</label>
                        <input
                          type="date"
                          value={proxyModalData.startDate}
                          onChange={(e) => setProxyModalData({ ...proxyModalData, startDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">{t("proxyEndDate")}</label>
                        <input
                          type="date"
                          value={proxyModalData.endDate}
                          onChange={(e) => setProxyModalData({ ...proxyModalData, endDate: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                        />
                      </div>
                    </div>

                    {proxyError && (
                      <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-sm text-red-600">{proxyError}</p>
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end gap-3 mt-6">
                    <button
                      onClick={() => {
                        setShowProxyModal(false);
                        setProxyError("");
                        setSearchResults([]);
                      }}
                      className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-700"
                    >
                      {t("cancel")}
                    </button>
                    <button
                      onClick={handleProxySubmit}
                      disabled={proxyActionLoading}
                      className="px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {proxyActionLoading ? t("saving") : editingProxyId ? t("modify") : t("add")}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
