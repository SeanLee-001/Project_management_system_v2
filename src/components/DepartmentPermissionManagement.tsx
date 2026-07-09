"use client";

import React, { useState, useEffect } from "react";
import { useTranslations } from "next-intl";

type ResourceType = "projects" | "tasks" | "users" | "customers" | "customer_contacts" | "contracts" | "orders" | "products" | "deliveries" | "delivery_notes" | "shipping" | "distribution" | "material_labels" | "delivery_basic" | "config" | "financial";
type PermissionType = "view" | "edit" | "delete" | "use";

const RESOURCE_KEYS: ResourceType[] = ["projects", "tasks", "users", "customers", "customer_contacts", "contracts", "orders", "products", "deliveries", "delivery_notes", "shipping", "distribution", "material_labels", "delivery_basic", "config", "financial"];

const DELIVERY_SUB_RESOURCES: ResourceType[] = ["delivery_notes", "shipping", "distribution", "material_labels", "delivery_basic"];

// 需要隐藏的交付子模块（在展开模式下显示）
const HIDDEN_ROWS: Set<ResourceType> = new Set(DELIVERY_SUB_RESOURCES);

const PERMISSION_KEYS: PermissionType[] = ["view", "edit", "delete", "use"];

interface Department {
  id: string;
  departmentCode: string;
  departmentName: string;
  status: string;
}

export default function DepartmentPermissionManagement() {
  const t = useTranslations("departmentPermissionManagement");
  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>("");
  const [permissions, setPermissions] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [expandedDelivery, setExpandedDelivery] = useState(false);

  // 加载部门列表
  useEffect(() => {
    loadDepartments();
  }, []);

  // 加载选中部门的权限
  useEffect(() => {
    if (selectedDepartment) {
      loadDepartmentPermissions(selectedDepartment);
    }
  }, [selectedDepartment]);

  const loadDepartments = async () => {
    try {
      const res = await fetch("/api/departments?active=true", { credentials: "include" });
      const data = await res.json();
      if (data.success) {
        setDepartments(data.data);
        if (data.data.length > 0) {
          setSelectedDepartment(data.data[0].id);
        }
      }
    } catch (err) {
      console.error("加载部门列表失败:", err);
    } finally {
      setLoading(false);
    }
  };

  const loadDepartmentPermissions = async (departmentId: string) => {
    try {
      const res = await fetch(`/api/department-permissions/${departmentId}`, {
        credentials: "include",
      });
      const data = await res.json();
      if (data.success) {
        setPermissions(data.data);
      }
    } catch (err) {
      console.error("加载部门权限失败:", err);
    }
  };

  const hasPermission = (resource: ResourceType, permission: PermissionType) => {
    return permissions[resource]?.includes(permission) || false;
  };

  const togglePermission = (resource: ResourceType, permission: PermissionType) => {
    setPermissions((prev) => {
      const current = prev[resource] || [];
      if (current.includes(permission)) {
        return {
          ...prev,
          [resource]: current.filter((p) => p !== permission),
        };
      } else {
        return {
          ...prev,
          [resource]: [...current, permission],
        };
      }
    });
  };

  const toggleAllPermissions = (selectAll: boolean) => {
    setPermissions((prev) => {
      const newPermissions: Record<string, string[]> = {};
      for (const resource of RESOURCE_KEYS) {
        newPermissions[resource] = [...PERMISSION_KEYS];
      }
      return selectAll ? newPermissions : {};
    });
  };

  const getAllSelected = () => {
    if (!selectedDepartment) return false;
    for (const resource of RESOURCE_KEYS) {
      if (permissions[resource]?.length !== PERMISSION_KEYS.length) {
        return false;
      }
    }
    return RESOURCE_KEYS.length > 0;
  };

  const getPartialSelectedResources = () => {
    const count: Record<ResourceType, number> = {} as any;
    for (const resource of RESOURCE_KEYS) {
      count[resource] = (permissions[resource]?.length || 0);
    }
    return count;
  };

  const handleSave = async () => {
    if (!selectedDepartment) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      // 将权限对象转换为数组格式
      const permissionsArray: Array<{ resource: string; permission: string }> = [];
      Object.entries(permissions).forEach(([resource, perms]) => {
        perms.forEach((permission) => {
          permissionsArray.push({ resource, permission });
        });
      });

      const res = await fetch(`/api/department-permissions/${selectedDepartment}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ permissions: permissionsArray }),
      });

      const data = await res.json();
      if (data.success) {
        setSuccess(t("successSaved"));
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(data.error || t("failedToSave"));
      }
    } catch (err) {
      setError(t("failedToSave"));
    } finally {
      setSaving(false);
    }
  };

  const selectedDeptName = departments.find((d) => d.id === selectedDepartment)?.departmentName || "";

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* 标题栏 */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {t("subtitle")}
          </p>
        </div>

        {/* 部门选择 */}
        <div className="mb-6 bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <div className="flex items-center gap-4">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {t("selectDepartmentLabel")}
            </label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500"
            >
              <option value="">{t("selectDepartmentOption")}</option>
              {departments.map((dept, idx) => (
                <option key={dept.id || `dept-${idx}`} value={dept.id || `dept-${idx}`}>
                  {dept.departmentName} ({dept.departmentCode})
                </option>
              ))}
            </select>
            {success && (
              <span className="text-sm text-green-600 dark:text-green-400">{success}</span>
            )}
            {error && (
              <span className="text-sm text-red-600 dark:text-red-400">{error}</span>
            )}
          </div>
        </div>

        {/* 权限配置表格 */}
        {selectedDepartment && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                <thead className="bg-gray-50 dark:bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-sm font-medium text-gray-700 dark:text-gray-300">
                      {t("resourceModule")}
                    </th>
                    <th className="px-6 py-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => toggleAllPermissions(true)}
                          className="text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                        >
                          {t("selectAll")}
                        </button>
                        <button
                          onClick={() => toggleAllPermissions(false)}
                          className="text-xs px-2 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 transition-colors"
                        >
                          {t("deselectAll")}
                        </button>
                      </div>
                    </th>
                    {(PERMISSION_KEYS.filter(p => p !== "use") as PermissionType[]).map((perm) => (
                      <th
                        key={perm}
                        className="px-6 py-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300"
                      >
                        {t(`permissions.${perm}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                  {RESOURCE_KEYS.filter(r => !HIDDEN_ROWS.has(r)).map((resource) => {
                    if (resource === "deliveries") {
                      return (
                        <React.Fragment key={resource}>
                          {/* 交付管理主行 - 可展开 */}
                          <tr className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer bg-blue-50/30 dark:bg-blue-900/10">
                            <td className="px-6 py-3 text-sm font-medium text-gray-900 dark:text-white">
                              <button
                                onClick={() => setExpandedDelivery(!expandedDelivery)}
                                className="flex items-center gap-1"
                              >
                                <svg className={`w-3 h-3 transition-transform ${expandedDelivery ? "rotate-90" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                                <span>{t(`resources.${resource}`)}</span>
                              </button>
                            </td>
                            <td className="px-6 py-3 text-center">
                              <input
                                type="checkbox"
                                checked={(permissions[resource]?.length || 0) === PERMISSION_KEYS.length}
                                onChange={() => {
                                  if ((permissions[resource]?.length || 0) === PERMISSION_KEYS.length) {
                                    setPermissions((prev) => ({ ...prev, [resource]: [] }));
                                  } else {
                                    setPermissions((prev) => ({ ...prev, [resource]: [...PERMISSION_KEYS] }));
                                  }
                                }}
                                className="h-5 w-5 rounded border-gray-300 focus:ring-blue-500 text-purple-600"
                              />
                            </td>
                            {(["view", "edit", "delete"] as PermissionType[]).map((permission) => (
                              <td key={permission} className="px-6 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={hasPermission(resource, permission)}
                                  onChange={() => togglePermission(resource, permission)}
                                  className={`h-5 w-5 rounded border-gray-300 focus:ring-blue-500 ${
                                    permission === "view" ? "text-blue-600" : permission === "edit" ? "text-yellow-600" : "text-red-600"
                                  }`}
                                />
                              </td>
                            ))}
                          </tr>
                          {/* 交付管理子模块 - 展开时显示 */}
                          {expandedDelivery && DELIVERY_SUB_RESOURCES.map((subResource) => (
                            <tr key={subResource} className="hover:bg-gray-50 dark:hover:bg-gray-700 bg-blue-50/10 dark:bg-blue-900/5">
                              <td className="px-6 py-3 text-sm text-gray-700 dark:text-gray-300 pl-12">
                                {t(`resources.${subResource}`)}
                              </td>
                              <td className="px-6 py-3 text-center">
                                <input
                                  type="checkbox"
                                  checked={(permissions[subResource]?.length || 0) === PERMISSION_KEYS.length}
                                  onChange={() => {
                                    if ((permissions[subResource]?.length || 0) === PERMISSION_KEYS.length) {
                                      setPermissions((prev) => ({ ...prev, [subResource]: [] }));
                                    } else {
                                      setPermissions((prev) => ({ ...prev, [subResource]: [...PERMISSION_KEYS] }));
                                    }
                                  }}
                                  className="h-5 w-5 rounded border-gray-300 focus:ring-blue-500 text-purple-600"
                                />
                              </td>
                              {(["view", "edit", "delete"] as PermissionType[]).map((permission) => (
                                <td key={permission} className="px-6 py-3 text-center">
                                  <input
                                    type="checkbox"
                                    checked={hasPermission(subResource, permission)}
                                    onChange={() => togglePermission(subResource, permission)}
                                    className={`h-5 w-5 rounded border-gray-300 focus:ring-blue-500 ${
                                      permission === "view" ? "text-blue-600" : permission === "edit" ? "text-yellow-600" : "text-red-600"
                                    }`}
                                  />
                                </td>
                              ))}
                            </tr>
                          ))}
                        </React.Fragment>
                      );
                    }
                    return (
                      <tr key={resource} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">
                          {t(`resources.${resource}`)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <input
                            type="checkbox"
                            checked={(permissions[resource]?.length || 0) === PERMISSION_KEYS.length}
                            onChange={() => {
                              if ((permissions[resource]?.length || 0) === PERMISSION_KEYS.length) {
                                setPermissions((prev) => ({ ...prev, [resource]: [] }));
                              } else {
                                setPermissions((prev) => ({ ...prev, [resource]: [...PERMISSION_KEYS] }));
                              }
                            }}
                            className="h-5 w-5 rounded border-gray-300 focus:ring-blue-500 text-purple-600"
                          />
                        </td>
                        {(["view", "edit", "delete"] as PermissionType[]).map((permission) => (
                          <td key={permission} className="px-6 py-4 text-center">
                            <input
                              type="checkbox"
                              checked={hasPermission(resource, permission)}
                              onChange={() => togglePermission(resource, permission)}
                              className={`h-5 w-5 rounded border-gray-300 focus:ring-blue-500 ${
                                permission === "view" ? "text-blue-600" : permission === "edit" ? "text-yellow-600" : "text-red-600"
                              }`}
                            />
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* 保存按钮 */}
            <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
              <button
                onClick={handleSave}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? t("saving") : t("savePermissions")}
              </button>
            </div>
          </div>
        )}

        {!selectedDepartment && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            {t("pleaseSelectDepartment")}
          </div>
        )}

        {/* 图例 */}
        <div className="mt-6 px-4 py-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
            <span className="font-medium">{t("legend")}：</span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 bg-blue-600 rounded"></span>
              <span>{t("permission.view")}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 bg-yellow-600 rounded"></span>
              <span>{t("permission.edit")}</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 bg-red-600 rounded"></span>
              <span>{t("permission.delete")}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
