"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { Project, User } from "@/storage/database/shared/schema";

interface DashboardSearchParams {
  projectName: string;
  projectCode: string;
  year: string;
  month: string;
  startDate: string;
  endDate: string;
  projectManager: string;
  status: string;
}

interface Props {
  projects: Project[];
  currentUser: User | null;
  dashboardType: "project" | "stats";
  setDashboardType: (type: "project" | "stats") => void;
  formatDate: (date: Date | string | null) => string;
  getOverdueDays: (project: Project) => number | null;
  getUserName: (userId: string | null | undefined) => string;
  onSelectProject: (project: Project) => void;
  dashboardSearchParams: DashboardSearchParams;
  setDashboardSearchParams: (params: DashboardSearchParams) => void;
}

export default function ProjectDashboardPanel({
  projects,
  currentUser,
  dashboardType,
  setDashboardType,
  formatDate,
  getOverdueDays,
  getUserName,
  onSelectProject,
  dashboardSearchParams,
  setDashboardSearchParams,
}: Props) {
  const t = useTranslations();

  const [dashboardFilterStatus, setDashboardFilterStatus] = useState<
    "all" | "active" | "completed" | "paused" | "cancelled"
  >("all");
  const [dashboardViewMode, setDashboardViewMode] = useState<"table" | "card">("table");
  const [showDashboardSearch, setShowDashboardSearch] = useState(false);
  const [dashboardCurrentPage, setDashboardCurrentPage] = useState(1);
  const [dashboardItemsPerPage, setDashboardItemsPerPage] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("dashboard-items-per-page");
      if (saved) return parseInt(saved, 10);
    }
    return 10;
  });

  useEffect(() => {
    localStorage.setItem("dashboard-items-per-page", dashboardItemsPerPage.toString());
  }, [dashboardItemsPerPage]);

  useEffect(() => {
    setDashboardCurrentPage(1);
  }, [dashboardFilterStatus]);

  const filterProjects = (projectsToFilter: Project[]): Project[] => {
    let filteredProjects = projectsToFilter;

    filteredProjects = filteredProjects.filter((p) => {
      const approvalStatus = (p as any).approvalStatus;
      const isPending = approvalStatus && approvalStatus.status === "pending";

      if (isPending) {
        return p.ownerId === currentUser?.id;
      }
      return true;
    });

    if (dashboardFilterStatus !== "all") {
      filteredProjects = filteredProjects.filter((p) => p.status === dashboardFilterStatus);
    }

    if (dashboardSearchParams.projectName) {
      filteredProjects = filteredProjects.filter((p) => {
        return p.name.toLowerCase().includes(dashboardSearchParams.projectName.toLowerCase());
      });
    }

    if (dashboardSearchParams.projectCode) {
      filteredProjects = filteredProjects.filter((p) => {
        const code = (p as any).projectCode || "";
        return code.toLowerCase().includes(dashboardSearchParams.projectCode.toLowerCase());
      });
    }

    if (dashboardSearchParams.year) {
      filteredProjects = filteredProjects.filter((p) => {
        if (!p.startDate) return false;
        const projectYear = new Date(p.startDate).getFullYear();
        return projectYear.toString() === dashboardSearchParams.year;
      });
    }

    if (dashboardSearchParams.month) {
      filteredProjects = filteredProjects.filter((p) => {
        if (!p.startDate) return false;
        const projectMonth = new Date(p.startDate).getMonth() + 1;
        return projectMonth.toString() === dashboardSearchParams.month;
      });
    }

    if (dashboardSearchParams.startDate) {
      filteredProjects = filteredProjects.filter((p) => {
        if (!p.startDate) return false;
        return new Date(p.startDate) >= new Date(dashboardSearchParams.startDate);
      });
    }

    if (dashboardSearchParams.endDate) {
      filteredProjects = filteredProjects.filter((p) => {
        if (!p.endDate) return false;
        return new Date(p.endDate) <= new Date(dashboardSearchParams.endDate);
      });
    }

    if (dashboardSearchParams.projectManager) {
      filteredProjects = filteredProjects.filter((p) => {
        const managerName = getUserName(p.projectManager);
        return managerName.toLowerCase().includes(dashboardSearchParams.projectManager.toLowerCase());
      });
    }

    if (dashboardSearchParams.status) {
      filteredProjects = filteredProjects.filter((p) => p.status === dashboardSearchParams.status);
    }

    filteredProjects.sort((a, b) => {
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const isNewProjectA = a.createdAt && new Date(a.createdAt) >= oneWeekAgo;
      const isNewProjectB = b.createdAt && new Date(b.createdAt) >= oneWeekAgo;

      const approvalStatusA = (a as any).approvalStatus;
      const approvalStatusB = (b as any).approvalStatus;
      const isPendingA = approvalStatusA && approvalStatusA.status === "pending";
      const isPendingB = approvalStatusB && approvalStatusB.status === "pending";

      if (isNewProjectA && !isNewProjectB) return -1;
      if (!isNewProjectA && isNewProjectB) return 1;

      if (!isNewProjectA && !isNewProjectB) {
        if (isPendingA && !isPendingB) return -1;
        if (!isPendingA && isPendingB) return 1;
      }

      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });

    return filteredProjects;
  };

  const filteredDashboardProjects = useMemo(
    () => filterProjects(projects),
    [projects, dashboardFilterStatus, dashboardSearchParams]
  );

  return (
    <div>
      {/* 看板头部 */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {dashboardType === "project" ? t("nav.projectDashboard") : t("nav.statsDashboard")}
          </h2>
          {/* Dashboard 类型切换 */}
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1 dark:bg-gray-700">
            <button
              onClick={() => setDashboardType("project")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                dashboardType === "project"
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              {t("nav.projectDashboard")}
            </button>
            <button
              onClick={() => setDashboardType("stats")}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                dashboardType === "stats"
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              {t("nav.statsDashboard")}
            </button>
          </div>
        </div>
        {dashboardType === "project" && (
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1 dark:bg-gray-700">
            <button
              onClick={() => setDashboardViewMode("table")}
              className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                dashboardViewMode === "table"
                  ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            {t("project.table")}

          </button>
          <button
            onClick={() => setDashboardViewMode("card")}
            className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-colors ${
              dashboardViewMode === "card"
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-600 dark:text-white"
                : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
            }`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
            {t("dashboard.cardView")}

          </button>
          </div>
        )}
      </div>

      {/* 项目统计卡片 - 可点击过滤 */}
      {(() => {
        const filteredProjectsForStats = filteredDashboardProjects;
        const activeCount = projects.filter((p) => p.status === "active").length;
        const completedCount = projects.filter((p) => p.status === "completed").length;
        const pausedCount = projects.filter((p) => p.status === "paused").length;
        const cancelledCount = projects.filter((p) => p.status === "cancelled").length;

        return (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
            <div
              onClick={() => setDashboardFilterStatus("all")}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                dashboardFilterStatus === "all"
                  ? "bg-blue-100 dark:bg-blue-900/40 border-blue-500 dark:border-blue-400 shadow-md"
                  : "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:shadow-md"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">📊</span>
                <div className="text-xs text-blue-600 dark:text-blue-400">{t("project.totalProjects")}</div>
              </div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{filteredProjectsForStats.length}</div>
            </div>
            <div
              onClick={() => setDashboardFilterStatus("active")}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                dashboardFilterStatus === "active"
                  ? "bg-green-100 dark:bg-green-900/40 border-green-500 dark:border-green-400 shadow-md"
                  : "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:shadow-md"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">🚀</span>
                <div className="text-xs text-green-600 dark:text-green-400">{t("project.statusActive")}</div>
              </div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">
                {activeCount}
              </div>
            </div>
            <div
              onClick={() => setDashboardFilterStatus("completed")}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                dashboardFilterStatus === "completed"
                  ? "bg-gray-100 dark:bg-gray-600/40 border-gray-500 dark:border-gray-400 shadow-md"
                  : "bg-gray-50 dark:bg-gray-700/30 border-gray-200 dark:border-gray-700 hover:shadow-md"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">✅</span>
                <div className="text-xs text-gray-600 dark:text-gray-400">{t("project.statusCompleted")}</div>
              </div>
              <div className="text-2xl font-bold text-gray-900 dark:text-gray-100">
                {completedCount}
              </div>
            </div>
            <div
              onClick={() => setDashboardFilterStatus("paused")}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                dashboardFilterStatus === "paused"
                  ? "bg-yellow-100 dark:bg-yellow-900/40 border-yellow-500 dark:border-yellow-400 shadow-md"
                  : "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 hover:shadow-md"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">⏸️</span>
                <div className="text-xs text-yellow-600 dark:text-yellow-400">{t("project.statusPaused")}</div>
              </div>
              <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">
                {pausedCount}
              </div>
            </div>
            <div
              onClick={() => setDashboardFilterStatus("cancelled")}
              className={`p-3 rounded-lg border cursor-pointer transition-all ${
                dashboardFilterStatus === "cancelled"
                  ? "bg-red-100 dark:bg-red-900/40 border-red-500 dark:border-red-400 shadow-md"
                  : "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 hover:shadow-md"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-lg">❌</span>
                <div className="text-xs text-red-600 dark:text-red-400">{t("project.statusCancelled")}</div>
              </div>
              <div className="text-2xl font-bold text-red-900 dark:text-red-100">
                {cancelledCount}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 高级查询 */}
      <div className="mb-6">
        <button
          onClick={() => setShowDashboardSearch(!showDashboardSearch)}
          className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
        >
          {showDashboardSearch ? t("project.collapseQuery") : t("project.advancedQuery")}
        </button>
        {showDashboardSearch && (
          <div className="mt-4 p-4 bg-gray-50 dark:bg-gray-700 rounded-lg border border-gray-200 dark:border-gray-600">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-8 gap-4">
              <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.name")}
                 </label>
                 <input
                   type="text"
                   value={dashboardSearchParams.projectName}
                   onChange={(e) =>
                     setDashboardSearchParams({ ...dashboardSearchParams, projectName: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                   placeholder={t("project.inputProjectName")}
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.code")}
                 </label>
                 <input
                   type="text"
                   value={dashboardSearchParams.projectCode}
                   onChange={(e) =>
                     setDashboardSearchParams({ ...dashboardSearchParams, projectCode: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                   placeholder={t("project.inputProjectCode")}
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.year")}
                 </label>
                 <input
                   type="number"
                   value={dashboardSearchParams.year}
                   onChange={(e) =>
                     setDashboardSearchParams({ ...dashboardSearchParams, year: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                   placeholder={t("project.eG2024")}
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.month")}
                 </label>
                <select
                  value={dashboardSearchParams.month}
                  onChange={(e) =>
                   setDashboardSearchParams({ ...dashboardSearchParams, month: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                 >
                   <option value="">{t("common.all")}</option>
                   <option value="1">{t("date.month1")}</option>
                  <option value="2">{t("date.month2")}</option>
                  <option value="3">{t("date.month3")}</option>
                  <option value="4">{t("date.month4")}</option>
                  <option value="5">{t("date.month5")}</option>
                  <option value="6">{t("date.month6")}</option>
                  <option value="7">{t("date.month7")}</option>
                  <option value="8">{t("date.month8")}</option>
                  <option value="9">{t("date.month9")}</option>
                  <option value="10">{t("date.month10")}</option>
                  <option value="11">{t("date.month11")}</option>
                  <option value="12">{t("date.month12")}</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.startDate")}
                 </label>
                 <input
                   type="date"
                   value={dashboardSearchParams.startDate}
                   onChange={(e) =>
                     setDashboardSearchParams({ ...dashboardSearchParams, startDate: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.endDate")}
                 </label>
                <input
                  type="date"
                  value={dashboardSearchParams.endDate}
                  onChange={(e) =>
                    setDashboardSearchParams({ ...dashboardSearchParams, endDate: e.target.value })
                  }
                  className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.projectManager")}
                 </label>
                 <input
                   type="text"
                   value={dashboardSearchParams.projectManager}
                   onChange={(e) =>
                     setDashboardSearchParams({ ...dashboardSearchParams, projectManager: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                   placeholder={t("project.inputName")}
                 />
               </div>
               <div>
                 <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                   {t("project.status")}
                 </label>
                 <select
                   value={dashboardSearchParams.status}
                   onChange={(e) =>
                     setDashboardSearchParams({ ...dashboardSearchParams, status: e.target.value })
                   }
                   className="w-full border border-gray-300 dark:border-gray-600 rounded px-3 py-2 dark:bg-gray-800 dark:text-white"
                 >
                   <option value="">{t("common.all")}</option>
                   <option value="active">{t("project.statusActive")}</option>
                   <option value="completed">{t("project.statusCompleted")}</option>
                   <option value="paused">{t("project.statusPaused")}</option>
                   <option value="cancelled">{t("project.statusCancelled")}</option>
                </select>
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => {
                  setDashboardSearchParams({
                    ...dashboardSearchParams,
                    projectName: "",
                    projectCode: "",
                    year: "",
                    month: "",
                    startDate: "",
                    endDate: "",
                    projectManager: "",
                    status: "",
                  });
                }}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                {t("project.search")}
              </button>
              <button
                onClick={() => {
                  setDashboardSearchParams({
                    projectName: "",
                    projectCode: "",
                    year: "",
                    month: "",
                    startDate: "",
                    endDate: "",
                    projectManager: "",
                    status: "",
                  });
                }}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                {t("common.reset")}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 项目列表 */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          {dashboardFilterStatus === "all"
            ? t("project.allProjects")
            : dashboardFilterStatus === "active"
            ? t("project.activeProjects")
            : dashboardFilterStatus === "completed"
            ? t("project.completedProjects")
            : t("project.pausedProjects")}
        </h3>

        {/* 过滤项目 */}
        {(() => {
          const filteredProjects = filteredDashboardProjects;

          return (
            <>
              {filteredProjects.length === 0 ? (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400">{t("project.noProjects")}</div>
              ) : dashboardViewMode === "table" ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-700">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          {t("project.code")}
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          {t("project.name")}
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          {t("common.status")}
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          {t("project.projectManager")}
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          {t("project.startDate")}
                        </th>
                        <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase">
                          {t("project.endDate")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                      {filteredProjects
                        .slice((dashboardCurrentPage - 1) * dashboardItemsPerPage, dashboardCurrentPage * dashboardItemsPerPage)
                        .map((project, index) => (
                        <tr
                          key={project.id ? `proj-${project.id}` : `proj-fallback-${index}`}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                          onClick={() => onSelectProject(project)}
                        >
                          <td className="px-4 py-3 text-sm text-gray-900 dark:text-white">
                            {(project as any).projectCode || "-"}
                          </td>
                          <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span>{project.name}</span>
                              {getOverdueDays(project) && (
                                <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full dark:text-red-400 dark:bg-red-900/30">
                                  {t("common.overdue")}{getOverdueDays(project)}{t("common.days")}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm">
                            <span
                              className={`px-2 py-1 rounded-full text-xs font-medium ${
                                project.status === "active"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                                  : project.status === "completed"
                                  ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                                  : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                              }`}
                            >
                              {project.status === "active"
                                ? t("project.statusActive")
                                : project.status === "completed"
                                ? t("project.statusCompleted")
                                : t("project.statusPaused")}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {getUserName(project.projectManager)}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {project.startDate ? new Date(project.startDate).toLocaleDateString("zh-CN") : "-"}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {project.endDate ? new Date(project.endDate).toLocaleDateString("zh-CN") : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* 表格分页控件 */}
                  <div className="mt-4 flex items-center justify-between rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-gray-800">
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{t("project.perPage")}{t("common.colon")}</span>
                      <select
                        value={dashboardItemsPerPage}
                        onChange={(e) => {
                          const newSize = parseInt(e.target.value, 10);
                          setDashboardItemsPerPage(newSize);
                          setDashboardCurrentPage(1);
                        }}
                        className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      >
                        <option value="10">10 {t("project.items")}</option>
                        <option value="20">20 {t("project.items")}</option>
                        <option value="50">50 {t("project.items")}</option>
                        <option value="100">100 {t("project.items")}</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{t("project.total")} {filteredProjects.length} {t("project.items")}</span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setDashboardCurrentPage(1)}
                          disabled={dashboardCurrentPage === 1}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.previous")}
                        </button>
                        <button
                          onClick={() => setDashboardCurrentPage((prev) => Math.max(1, prev - 1))}
                          disabled={dashboardCurrentPage === 1}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.previous")}
                        </button>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {t("project.page")} {dashboardCurrentPage} / {Math.ceil(filteredProjects.length / dashboardItemsPerPage) || 1} {t("project.page")}
                        </span>
                        <button
                          onClick={() => setDashboardCurrentPage((prev) => Math.min(Math.ceil(filteredProjects.length / dashboardItemsPerPage) || 1, prev + 1))}
                          disabled={dashboardCurrentPage >= Math.ceil(filteredProjects.length / dashboardItemsPerPage)}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.next")}
                        </button>
                        <button
                          onClick={() => setDashboardCurrentPage(Math.ceil(filteredProjects.length / dashboardItemsPerPage) || 1)}
                          disabled={dashboardCurrentPage >= Math.ceil(filteredProjects.length / dashboardItemsPerPage)}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.next")}
                        </button>
                        <button
                          onClick={() => setDashboardCurrentPage((prev) => Math.max(1, prev - 1))}
                          disabled={dashboardCurrentPage === 1}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.previous")}
                        </button>
                        <span className="text-sm text-gray-600 dark:text-gray-400">
                          {t("project.page")} {dashboardCurrentPage} / {Math.ceil(filteredProjects.length / dashboardItemsPerPage) || 1} {t("project.page")}
                        </span>
                        <button
                          onClick={() => setDashboardCurrentPage((prev) => Math.min(Math.ceil(filteredProjects.length / dashboardItemsPerPage) || 1, prev + 1))}
                          disabled={dashboardCurrentPage >= Math.ceil(filteredProjects.length / dashboardItemsPerPage)}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.next")}
                        </button>
                        <button
                          onClick={() => setDashboardCurrentPage(Math.ceil(filteredProjects.length / dashboardItemsPerPage) || 1)}
                          disabled={dashboardCurrentPage >= Math.ceil(filteredProjects.length / dashboardItemsPerPage)}
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:hover:bg-gray-700 dark:text-white"
                        >
                          {t("project.lastPage")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredProjects
                    .slice((dashboardCurrentPage - 1) * dashboardItemsPerPage, dashboardCurrentPage * dashboardItemsPerPage)
                     .map((project, index) => (
                     <div
                       key={project.id ? `proj-${project.id}` : `proj-fallback-${index}`}
                      onClick={() => onSelectProject(project)}
                      className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm transition-all hover:shadow-md cursor-pointer dark:border-gray-700 dark:bg-gray-800"
                    >
                      <div className="mb-3 flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{project.name}</h3>
                            {getOverdueDays(project) && (
                        <span className="text-xs font-medium text-red-600 bg-red-100 px-2 py-0.5 rounded-full dark:text-red-400 dark:bg-red-900/30">
                          {t("common.overdue")}{getOverdueDays(project)}{t("common.days")}
                        </span>
                            )}
                          </div>
                          {(project as any).projectCode && (
                            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                              {t("project.code")}: {(project as any).projectCode}
                            </p>
                          )}
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            project.status === "active"
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300"
                              : project.status === "completed"
                              ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300"
                              : "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300"
                          }`}
                        >
                          {project.status === "active"
                            ? t("task.statusInProgress")
                            : project.status === "completed"
                            ? t("task.statusCompleted")
                            : t("project.statusPaused")}
                        </span>
                      </div>

                      {project.description && (
                        <div className="mb-3 flex items-start gap-2 text-sm text-gray-600 dark:text-gray-400">
                          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span className="line-clamp-2">{project.description}</span>
                        </div>
                      )}

                      <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
                        <div className="flex items-start gap-2">
                          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                          </svg>
                          <span>{t("project.manager")}: {getUserName(project.projectManager)}</span>
                        </div>
                        <div className="flex items-start gap-2">
                          <svg className="w-4 h-4 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          <span>{project.startDate ? new Date(project.startDate).toLocaleDateString("zh-CN") : "-"} ~ {project.endDate ? new Date(project.endDate).toLocaleDateString("zh-CN") : "-"}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          );
        })()}
      </div>
    </div>
  );
}
