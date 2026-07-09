"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";

interface IntegrationConfig {
  id: string;
  name: string;
  type: "api" | "webhook" | "database" | "custom";
  description?: string;
  endpoint?: string;
  apiKey?: string;
  secret?: string;
  enabled: boolean;
  createdAt: string;
  lastUsed?: string;
  callCount: number;
}

export default function IntegrationManagement() {
  const t = useTranslations("integrationManagement");
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showTestModal, setShowTestModal] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState<IntegrationConfig | null>(null);
  const [activeTab, setActiveTab] = useState<"list" | "api_keys" | "webhooks" | "logs">("list");

  // 表单状态
  const [formData, setFormData] = useState({
    name: "",
    type: "api" as "api" | "webhook" | "database" | "custom",
    description: "",
    endpoint: "",
    apiKey: "",
    secret: "",
    enabled: true,
  });

  // 测试请求状态
  const [testRequest, setTestRequest] = useState({
    method: "GET" as "GET" | "POST" | "PUT" | "DELETE",
    url: "",
    headers: "",
    body: "",
  });
  const [testResponse, setTestResponse] = useState("");
  const [testLoading, setTestLoading] = useState(false);

  // API密钥管理状态
  const [apiKeys, setApiKeys] = useState<Array<{ id: string; name: string; key: string; createdAt: string; expiresAt?: string }>>([]);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);

  // Webhook配置状态
  const [webhooks, setWebhooks] = useState<Array<{ id: string; name: string; url: string; events: string[]; enabled: boolean }>>([]);

  // 日志状态
  const [logs, setLogs] = useState<Array<{ id: string; timestamp: string; endpoint: string; method: string; status: number; duration: number; responseTime: string }>>([]);

  useEffect(() => {
    fetchIntegrations();
    fetchApiKeys();
    fetchWebhooks();
    fetchLogs();
  }, []);

  const fetchIntegrations = async () => {
    try {
      // 模拟API调用
      const mockData: IntegrationConfig[] = [
        {
          id: "1",
          name: t("mock.integration1.name"),
          type: "api",
          description: t("mock.integration1.desc"),
          endpoint: "https://erp.example.com/api/v1",
          apiKey: "sk-xxxxxxxxxxxx",
          enabled: true,
          createdAt: "2024-01-15T10:00:00Z",
          lastUsed: "2024-01-20T15:30:00Z",
          callCount: 1523,
        },
        {
          id: "2",
          name: t("mock.integration2.name"),
          type: "api",
          description: t("mock.integration2.desc"),
          endpoint: "https://crm.example.com/api",
          apiKey: "sk-yyyyyyyyyyyy",
          enabled: true,
          createdAt: "2024-01-10T08:00:00Z",
          lastUsed: "2024-01-19T09:45:00Z",
          callCount: 856,
        },
        {
          id: "3",
          name: t("mock.integration3.name"),
          type: "webhook",
          description: t("mock.integration3.desc"),
          endpoint: "https://webhook.example.com/order",
          enabled: false,
          createdAt: "2024-01-05T12:00:00Z",
          callCount: 234,
        },
      ];
      setIntegrations(mockData);
    } catch (error) {
      console.error("Error fetching integrations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchApiKeys = async () => {
    // 模拟数据
    setApiKeys([
      { id: "1", name: t("mock.apiKey1"), key: "prod_xxxxxxxxxxxxxxxx", createdAt: "2024-01-01T00:00:00Z", expiresAt: "2025-01-01T00:00:00Z" },
      { id: "2", name: t("mock.apiKey2"), key: "test_yyyyyyyyyyyyyyyy", createdAt: "2024-01-15T00:00:00Z" },
    ]);
  };

  const fetchWebhooks = async () => {
    // 模拟数据
    setWebhooks([
      { id: "1", name: t("mock.webhook1"), url: "https://webhook.example.com/order/created", events: ["order.created"], enabled: true },
      { id: "2", name: t("mock.webhook2"), url: "https://webhook.example.com/project/updated", events: ["project.updated", "project.completed"], enabled: true },
      { id: "3", name: t("mock.webhook3"), url: "https://webhook.example.com/task/assigned", events: ["task.assigned"], enabled: false },
    ]);
  };

  const fetchLogs = async () => {
    // 模拟数据
    const now = new Date();
    setLogs([
      {
        id: "1",
        timestamp: new Date(now.getTime() - 5 * 60 * 1000).toISOString(),
        endpoint: "/api/erp/sync",
        method: "POST",
        status: 200,
        duration: 234,
        responseTime: t("mock.time5min"),
      },
      {
        id: "2",
        timestamp: new Date(now.getTime() - 15 * 60 * 1000).toISOString(),
        endpoint: "/api/crm/customers",
        method: "GET",
        status: 200,
        duration: 156,
        responseTime: t("mock.time15min"),
      },
      {
        id: "3",
        timestamp: new Date(now.getTime() - 30 * 60 * 1000).toISOString(),
        endpoint: "/api/webhook/order",
        method: "POST",
        status: 500,
        duration: 89,
        responseTime: t("mock.time30min"),
      },
    ]);
  };

  const handleCreateIntegration = (e: React.FormEvent) => {
    e.preventDefault();
    const newIntegration: IntegrationConfig = {
      id: Date.now().toString(),
      ...formData,
      createdAt: new Date().toISOString(),
      callCount: 0,
    };
    setIntegrations([...integrations, newIntegration]);
    setShowModal(false);
    setFormData({
      name: "",
      type: "api",
      description: "",
      endpoint: "",
      apiKey: "",
      secret: "",
      enabled: true,
    });
    alert(t("alert.integrationCreated"));
  };

  const handleToggleIntegration = (id: string) => {
    setIntegrations(integrations.map(int =>
      int.id === id ? { ...int, enabled: !int.enabled } : int
    ));
  };

  const handleDeleteIntegration = (id: string) => {
    if (confirm(t("confirm.deleteIntegration"))) {
      setIntegrations(integrations.filter(int => int.id !== id));
    }
  };

  const handleTestApiCall = async (e: React.FormEvent) => {
    e.preventDefault();
    setTestLoading(true);
    setTestResponse("");

    // 模拟API调用
    setTimeout(() => {
        const mockResponse = {
          status: 200,
          message: t("mock.apiCallSuccess"),
        data: {
          timestamp: new Date().toISOString(),
          endpoint: testRequest.url,
          method: testRequest.method,
        },
      };
      setTestResponse(JSON.stringify(mockResponse, null, 2));
      setTestLoading(false);
    }, 1000);
  };

  const handleCreateApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    const newKey = {
      id: Date.now().toString(),
      name: formData.name,
      key: `sk_${Math.random().toString(36).substring(2, 34)}`,
      createdAt: new Date().toISOString(),
    };
    setApiKeys([...apiKeys, newKey]);
    setShowApiKeyModal(false);
    setFormData({ ...formData, name: "" });
    alert(t("alert.apiKeyCreated"));
  };

  const handleToggleWebhook = (id: string) => {
    setWebhooks(webhooks.map(wh =>
      wh.id === id ? { ...wh, enabled: !wh.enabled } : wh
    ));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          {t("pageTitle")}
        </h2>
      </div>

      {/* 标签页导航 */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex gap-8">
          <button
            onClick={() => setActiveTab("list")}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === "list"
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            {t("tabs.list")}
          </button>
          <button
            onClick={() => setActiveTab("api_keys")}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === "api_keys"
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            {t("tabs.apiKeys")}
          </button>
          <button
            onClick={() => setActiveTab("webhooks")}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === "webhooks"
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            {t("tabs.webhooks")}
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === "logs"
                ? "border-blue-500 text-blue-600 dark:text-blue-400"
                : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
            }`}
          >
            {t("tabs.logs")}
          </button>
        </nav>
      </div>

      {activeTab === "list" && (
        <div className="space-y-6">
          {/* 操作栏 */}
          <div className="flex gap-4">
            <button
              onClick={() => setShowModal(true)}
              className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-sm"
            >
              {t("actions.newIntegration")}
            </button>
            <button
              onClick={() => setShowTestModal(true)}
              className="rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 dark:bg-green-500 dark:hover:bg-green-600 text-sm"
            >
              {t("actions.testInterface")}
            </button>
          </div>

          {/* 集成列表 */}
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-12">{t("tableHeaders.index")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.integrationName")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.type")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.endpoint")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.status")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.callCount")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.lastUsed")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {integrations.map((integration, idx) => (
                  <tr key={integration.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-3 py-4 text-center text-xs text-gray-400 dark:text-gray-500">{idx + 1}</td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {integration.name}
                        </div>
                        {integration.description && (
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {integration.description}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        integration.type === "api" ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" :
                        integration.type === "webhook" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                        integration.type === "database" ? "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200" :
                        "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300"
                      }`}                       >
                        {integration.type === "api" ? t("types.api") :
                         integration.type === "webhook" ? t("types.webhook") :
                         integration.type === "database" ? t("types.database") : t("types.custom")}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white font-mono">
                        {integration.endpoint || "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleIntegration(integration.id)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                          integration.enabled
                            ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"
                            : "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                        }`}
                      >
                        {integration.enabled ? t("statuses.enabled") : t("statuses.disabled")}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {integration.callCount.toLocaleString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-500 dark:text-gray-400">
                        {integration.lastUsed ? new Date(integration.lastUsed).toLocaleDateString("zh-CN") : "-"}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => {
                            setSelectedIntegration(integration);
                            setShowModal(true);
                          }}
                          className="text-sm text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          {t("actions.edit")}
                        </button>
                        <button
                          onClick={() => handleDeleteIntegration(integration.id)}
                          className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          {t("actions.delete")}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "api_keys" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              onClick={() => setShowApiKeyModal(true)}
              className="rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600 text-sm"
            >
              {t("actions.newApiKey")}
            </button>
          </div>

          <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-12">{t("tableHeaders.index")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.keyName")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.keyValue")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.createdAt")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.expiresAt")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {apiKeys.map((apiKey, idx) => (
                  <tr key={apiKey.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-3 py-4 text-center text-xs text-gray-400 dark:text-gray-500">{idx + 1}</td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {apiKey.name}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <code className="text-sm text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                          {apiKey.key.substring(0, 20)}...
                        </code>
                        <button className="text-blue-600 hover:text-blue-900 dark:text-blue-400 dark:hover:text-blue-300">
                          {t("actions.copy")}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {new Date(apiKey.createdAt).toLocaleString("zh-CN")}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {apiKey.expiresAt ? new Date(apiKey.expiresAt).toLocaleString("zh-CN") : t("statuses.neverExpires")}
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                        {t("actions.delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "webhooks" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-12">{t("tableHeaders.index")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.webhookName")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.callbackUrl")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.eventType")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.status")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.actions")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {webhooks.map((webhook, idx) => (
                  <tr key={webhook.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-3 py-4 text-center text-xs text-gray-400 dark:text-gray-500">{idx + 1}</td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {webhook.name}
                    </td>
                    <td className="px-6 py-4">
                      <code className="text-sm text-gray-900 dark:text-white bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
                        {webhook.url}
                      </code>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {webhook.events.map((event, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200"
                          >
                            {event}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleWebhook(webhook.id)}
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium transition-colors ${
                          webhook.enabled
                            ? "bg-green-100 text-green-800 hover:bg-green-200 dark:bg-green-900 dark:text-green-200 dark:hover:bg-green-800"
                            : "bg-gray-100 text-gray-800 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                        }`}
                      >
                        {webhook.enabled ? t("statuses.enabled") : t("statuses.disabled")}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <button className="text-sm text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300">
                        {t("actions.delete")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === "logs" && (
        <div className="space-y-6">
          <div className="rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-3 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider w-12">{t("tableHeaders.index")}</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.time")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.endpoint")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.method")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.statusCode")}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider dark:text-gray-400">
                    {t("tableHeaders.responseTime")}
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200 dark:bg-gray-800 dark:divide-gray-700">
                {logs.map((log, idx) => (
                  <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <td className="px-3 py-4 text-center text-xs text-gray-400 dark:text-gray-500">{idx + 1}</td>
                    <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                      {log.responseTime}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white font-mono">
                      {log.endpoint}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        log.method === "GET" ? "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200" :
                        log.method === "POST" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                        log.method === "PUT" ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200" :
                        "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                      }`}>
                        {log.method}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        log.status >= 200 && log.status < 300 ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                        log.status >= 400 ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" :
                        "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
                      }`}>
                        {log.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 dark:text-white">
                      {log.duration}ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 新建/编辑集成对话框 */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg bg-white shadow-xl dark:bg-gray-800">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {selectedIntegration ? t("dialogs.editIntegration") : t("dialogs.newIntegration")}
              </h3>
              <form onSubmit={handleCreateIntegration} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.integrationName")}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("placeholders.integrationName")}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.integrationType")}
                  </label>
                  <select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  >
                    <option value="api">{t("types.api")}</option>
                    <option value="webhook">{t("types.webhook")}</option>
                    <option value="database">{t("types.database")}</option>
                    <option value="custom">{t("types.custom")}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.description")}
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    rows={3}
                    placeholder={t("placeholders.description")}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.endpoint")}
                  </label>
                  <input
                    type="url"
                    value={formData.endpoint}
                    onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder="https://example.com/api"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.apiKey")}
                  </label>
                  <input
                    type="password"
                    value={formData.apiKey}
                    onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("placeholders.apiKey")}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.secret")}
                  </label>
                  <input
                    type="password"
                    value={formData.secret}
                    onChange={(e) => setFormData({ ...formData, secret: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("placeholders.secret")}
                  />
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="enabled"
                    checked={formData.enabled}
                    onChange={(e) => setFormData({ ...formData, enabled: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700"
                  />
                  <label htmlFor="enabled" className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                    {t("dialogs.enableIntegration")}
                  </label>
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setSelectedIntegration(null);
                      setFormData({
                        name: "",
                        type: "api",
                        description: "",
                        endpoint: "",
                        apiKey: "",
                        secret: "",
                        enabled: true,
                      });
                    }}
                    className="flex-1 rounded-md bg-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    {t("common.save")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 测试接口对话框 */}
      {showTestModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-lg bg-white shadow-xl dark:bg-gray-800">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t("dialogs.testApiCall")}
              </h3>
              <form onSubmit={handleTestApiCall} className="space-y-4">
                <div className="grid grid-cols-4 gap-4">
                  <div className="col-span-1">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {t("dialogs.method")}
                    </label>
                    <select
                      value={testRequest.method}
                      onChange={(e) => setTestRequest({ ...testRequest, method: e.target.value as any })}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>
                  <div className="col-span-3">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {t("dialogs.url")}
                    </label>
                    <input
                      type="url"
                      required
                      value={testRequest.url}
                      onChange={(e) => setTestRequest({ ...testRequest, url: e.target.value })}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                      placeholder="https://api.example.com/endpoint"
                    />
                  </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {t("dialogs.headers")}
                    </label>
                  <textarea
                    value={testRequest.headers}
                    onChange={(e) => setTestRequest({ ...testRequest, headers: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white font-mono"
                    rows={3}
                    placeholder='{"Content-Type": "application/json", "Authorization": "Bearer token"}'
                  />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      {t("dialogs.requestBody")}
                    </label>
                  <textarea
                    value={testRequest.body}
                    onChange={(e) => setTestRequest({ ...testRequest, body: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white font-mono"
                    rows={5}
                    placeholder='{"key": "value"}'
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowTestModal(false);
                      setTestResponse("");
                    }}
                    className="flex-1 rounded-md bg-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    disabled={testLoading}
                    className="flex-1 rounded-md bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50 dark:bg-green-500 dark:hover:bg-green-600"
                  >
                    {testLoading ? t("dialogs.sending") : t("dialogs.sendRequest")}
                  </button>
                </div>
              </form>

              {testResponse && (
                <div className="mt-6">
                  <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    {t("dialogs.responseResult")}
                  </h4>
                  <pre className="rounded-md bg-gray-100 dark:bg-gray-900 p-4 text-sm text-gray-900 dark:text-gray-100 overflow-auto max-h-64">
                    {testResponse}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 新建API密钥对话框 */}
      {showApiKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 dark:bg-opacity-70 p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-lg bg-white shadow-xl dark:bg-gray-800">
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                {t("dialogs.newApiKey")}
              </h3>
              <form onSubmit={handleCreateApiKey} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    {t("dialogs.keyName")}
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-md border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    placeholder={t("placeholders.keyName")}
                  />
                </div>
                <div className="flex gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowApiKeyModal(false);
                      setFormData({ ...formData, name: "" });
                    }}
                    className="flex-1 rounded-md bg-gray-200 px-4 py-2 text-gray-700 hover:bg-gray-300 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600"
                  >
                    {t("common.cancel")}
                  </button>
                  <button
                    type="submit"
                    className="flex-1 rounded-md bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    {t("actions.create")}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
