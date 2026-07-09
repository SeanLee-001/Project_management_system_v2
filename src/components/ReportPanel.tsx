'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';

interface ProjectOption {
  id: string;
  name: string;
  status: string;
}

interface Report {
  id: string;
  projectId: string;
  title: string;
  description: string;
  type: string;
  status: string;
  format: string;
  content: string;
  generatedBy: string;
  generatedAt: string;
  createdAt: string;
  updatedAt: string;
}

export default function ReportPanel() {
  const t = useTranslations("reportPanel");
  const [reports, setReports] = useState<Report[]>([]);
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 10;

  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewReport, setPreviewReport] = useState<Report | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generationMode, setGenerationMode] = useState<'standard' | 'ai'>('ai');

  const [generateForm, setGenerateForm] = useState({
    projectId: '',
    dateFrom: '',
    dateTo: '',
    description: '',
  });

  const [aiRequirements, setAiRequirements] = useState('');
  const [aiFiles, setAiFiles] = useState<File[]>([]);
  const [aiStreamContent, setAiStreamContent] = useState('');
  const [aiStreamingStatus, setAiStreamingStatus] = useState<'idle' | 'generating' | 'completed' | 'error'>('idle');
  const [aiStreamError, setAiStreamError] = useState('');
  const [showAiPreview, setShowAiPreview] = useState(false);
  const [generatedReportId, setGeneratedReportId] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const streamContentRef = useRef<HTMLDivElement>(null);

  const [showLlmSettings, setShowLlmSettings] = useState(false);
  const [llmConfig, setLlmConfig] = useState({
    llm_api_key: '',
    llm_base_url: '',
    llm_model: '',
    llm_provider_type: 'anthropic',
  });
  const [llmSaving, setLlmSaving] = useState(false);

  const fetchReports = useCallback(async () => {
    try {
      const params = new URLSearchParams({ page: page.toString(), pageSize: pageSize.toString() });
      const res = await fetch(`/api/reports?${params}`);
      const json = await res.json();
      if (json.success) {
        setReports(json.data);
        setTotal(json.pagination.total);
      }
    } catch (err) {
      console.error('获取报告列表失败:', err);
    }
  }, [page]);

  const fetchProjects = async () => {
    try {
      const res = await fetch('/api/projects?limit=200');
      const json = await res.json();
      if (json.success) {
        setProjects(Array.isArray(json.data) ? json.data : []);
      }
    } catch (err) {
      console.error('获取项目列表失败:', err);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const handleStandardGenerate = async () => {
    if (!generateForm.projectId) {
      alert('请选择项目');
      return;
    }

    setGenerating(true);
    try {
      const params = new URLSearchParams({
        projectId: generateForm.projectId,
        description: generateForm.description,
      });
      if (generateForm.dateFrom) params.append('dateFrom', generateForm.dateFrom);
      if (generateForm.dateTo) params.append('dateTo', generateForm.dateTo);

      const res = await fetch(`/api/reports/generate?${params}`);
      const json = await res.json();

      if (json.success) {
        setShowGenerateModal(false);
        setGenerateForm({ projectId: '', dateFrom: '', dateTo: '', description: '' });
        fetchReports();
        alert('报告生成成功');
      } else {
        alert(json.error || t('generationFailed'));
      }
    } catch (err) {
      console.error('生成报告失败:', err);
      alert('生成报告失败');
    } finally {
      setGenerating(false);
    }
  };

  const handleAiGenerate = async () => {
    if (!generateForm.projectId) {
      alert('请选择项目');
      return;
    }

    setAiStreamingStatus('generating');
    setAiStreamContent('');
    setAiStreamError('');
    setShowAiPreview(true);
    setGenerating(true);

    try {
      const res = await fetch('/api/reports/ai-generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId: generateForm.projectId,
          requirements: aiRequirements,
          files: aiFiles.map(f => ({ name: f.name, size: f.size })),
        }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || t('requestFailed'));
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error(t('cannotReadResponseStream'));

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;
            try {
              const parsed = JSON.parse(data);
              if (parsed.status === 'generating') {
                setAiStreamingStatus('generating');
              } else if (parsed.content) {
                setAiStreamContent(prev => prev + parsed.content);
              } else if (parsed.status === 'completed') {
                setAiStreamingStatus('completed');
                setGeneratedReportId(parsed.reportId);
                setShowGenerateModal(false);
                setGenerateForm({ projectId: '', dateFrom: '', dateTo: '', description: '' });
                setAiRequirements('');
                setAiFiles([]);
                fetchReports();
              } else if (parsed.error) {
                setAiStreamError(parsed.error);
                setAiStreamingStatus('error');
              }
            } catch (e) {
              // ignore parse errors for incomplete chunks
            }
          }
        }
      }
    } catch (err: any) {
      console.error('AI 生成报告失败:', err);
      setAiStreamError(err.message || t('generationFailed'));
      setAiStreamingStatus('error');
    } finally {
      setGenerating(false);
    }
  };

  const handlePreview = async (reportId: string) => {
    try {
      const res = await fetch(`/api/reports/${reportId}`);
      const json = await res.json();
      if (json.success) {
        setPreviewReport(json.data);
        setShowPreviewModal(true);
      }
    } catch (err) {
      console.error('获取报告详情失败:', err);
    }
  };

  const handleDelete = async (reportId: string) => {
    if (!confirm(t('confirmDeleteReport'))) return;

    try {
      const res = await fetch(`/api/reports/${reportId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        fetchReports();
      }
    } catch (err) {
      console.error('删除报告失败:', err);
    }
  };

  const handleExport = async (reportId: string, title: string) => {
    try {
      const res = await fetch(`/api/reports/${reportId}/export`);
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        alert(json?.error || t('exportFailed'));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${title}.docx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('导出报告失败:', err);
      alert('导出报告失败');
    }
  };

  const handleRegenerate = async (reportId: string) => {
    if (!confirm(t('confirmRegenerate'))) return;

    try {
      const res = await fetch('/api/reports/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportId }),
      });
      const json = await res.json();
      if (json.success) {
        fetchReports();
        alert('报告已重新生成');
      } else {
        alert(json.error || t('regenerationFailed'));
      }
    } catch (err) {
      console.error('重新生成失败:', err);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    setAiFiles(prev => [...prev, ...selectedFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = (index: number) => {
    setAiFiles(prev => prev.filter((_, i) => i !== index));
  };

  const fetchLlmConfig = async () => {
    try {
      const res = await fetch('/api/settings/llm');
      const json = await res.json();
      if (json.success) {
        setLlmConfig({
          llm_api_key: json.data.llm_api_key || '',
          llm_base_url: json.data.llm_base_url || '',
          llm_model: json.data.llm_model || '',
          llm_provider_type: json.data.llm_provider_type || 'anthropic',
        });
      }
    } catch (err) {
      console.error('获取 LLM 配置失败:', err);
    }
  };

  const saveLlmConfig = async () => {
    setLlmSaving(true);
    try {
      const cleanConfig: Record<string, string> = {};
      for (const [k, v] of Object.entries(llmConfig)) {
        if (v) cleanConfig[k] = v;
      }
      const res = await fetch('/api/settings/llm', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cleanConfig),
      });
      const json = await res.json();
      if (json.success) {
        alert('LLM 配置已保存');
        setShowLlmSettings(false);
      } else {
        alert(json.error || t('saveFailed'));
      }
    } catch (err) {
      console.error('保存 LLM 配置失败:', err);
      alert('保存失败');
    } finally {
      setLlmSaving(false);
    }
  };

  useEffect(() => {
    if (streamContentRef.current) {
      streamContentRef.current.scrollTop = streamContentRef.current.scrollHeight;
    }
  }, [aiStreamContent]);

  return (
    <div className="space-y-6">
      {/* 操作栏 */}
      <div className="flex justify-between items-center py-2">
        <div>
          <p className="text-gray-500">{t('reportPanelDescription')}</p>
        </div>
        <div className="flex gap-2 shrink-0 ml-4">
          <button
            onClick={() => {
              fetchLlmConfig();
              setShowLlmSettings(true);
            }}
            className="border border-gray-300 hover:bg-gray-50 text-gray-600 px-3 py-2 rounded text-sm whitespace-nowrap"
            title={t('llmApiConfig')}
          >
            {t('keyConfig')}
          </button>
          <button
            onClick={() => {
              fetchProjects();
              setShowGenerateModal(true);
            }}
            className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded whitespace-nowrap"
          >
            {t('generateReport')}
          </button>
        </div>
      </div>

      {/* 报告列表 */}
      <div className="bg-white rounded-lg shadow">
        {reports.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            {t('noReportsYet', { action: t('generateReport') })}
          </div>
        ) : (
          <div className="divide-y">
            {reports.map((report) => (
              <div key={report.id} className="p-4">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-1">{report.title}</h3>
                    <p className="text-sm text-gray-500 mb-2">{report.description}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-400">
                      <span>{t('generatedBy')}: {report.generatedBy}</span>
                      <span>{t('generatedAt')}: {new Date(report.generatedAt).toLocaleString('zh-CN')}</span>
                      <span className={`px-2 py-0.5 rounded ${report.type === 'ai_comprehensive' ? 'bg-purple-100 text-purple-700' : 'bg-green-100 text-green-700'}`}>
                        {report.type === 'ai_comprehensive' ? t('aiSmart') : report.type}
                      </span>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    <button
                      onClick={() => handlePreview(report.id)}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      {t('preview')}
                    </button>
                    <button
                      onClick={() => handleRegenerate(report.id)}
                      className="text-orange-600 hover:text-orange-800 text-sm"
                    >
                      {t('regenerate')}
                    </button>
                    <button
                      onClick={() => handleDelete(report.id)}
                      className="text-red-600 hover:text-red-800 text-sm"
                    >
                      {t('delete')}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {total > pageSize && (
          <div className="p-4 border-t flex justify-between items-center">
            <span className="text-sm text-gray-500">{t('totalRecords', { count: total })}</span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                {t('previousPage')}
              </button>
              <span className="px-3 py-1">{t('page', { page: page })}</span>
              <button
                onClick={() => setPage(Math.min(Math.ceil(total / pageSize), page + 1))}
                disabled={page >= Math.ceil(total / pageSize)}
                className="px-3 py-1 border rounded hover:bg-gray-50 disabled:opacity-50"
              >
                {t('nextPage')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 生成报告模态框 */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-4">{t('generateProjectReport')}</h2>

            {/* 生成模式切换 */}
            <div className="flex gap-2 mb-4">
              <button
                className={`px-4 py-2 rounded text-sm font-medium ${
                  generationMode === 'ai' ? 'bg-purple-500 text-white' : 'bg-gray-200 hover:bg-gray-300'
                }`}
                onClick={() => setGenerationMode('ai')}
              >
                {t('aiSmartGeneration')}
              </button>
              <button
                className={`px-4 py-2 rounded text-sm font-medium ${
                  generationMode === 'standard' ? 'bg-blue-500 text-white' : 'bg-gray-200 hover:bg-gray-300'
                }`}
                onClick={() => setGenerationMode('standard')}
              >
                {t('standardTemplateGeneration')}
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">选择项目 *</label>
                <select
                  value={generateForm.projectId}
                  onChange={(e) => setGenerateForm({ ...generateForm, projectId: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t('pleaseSelectProject')}</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.status})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">报告开始日期</label>
                  <input
                    type="date"
                    value={generateForm.dateFrom}
                    onChange={(e) => setGenerateForm({ ...generateForm, dateFrom: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">报告结束日期</label>
                  <input
                    type="date"
                    value={generateForm.dateTo}
                    onChange={(e) => setGenerateForm({ ...generateForm, dateTo: e.target.value })}
                    className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {generationMode === 'standard' && (
                <div>
                  <label className="block text-sm font-medium mb-1">描述</label>
                  <textarea
                    value={generateForm.description}
                    onChange={(e) => setGenerateForm({ ...generateForm, description: e.target.value })}
                    rows={3}
                    placeholder={t('reportDescriptionOrPreface')}
                    className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              {generationMode === 'ai' && (
                <>
                  <div>
                    <label className="block text-sm font-medium mb-1">报告要求与说明</label>
                    <textarea
                      value={aiRequirements}
                      onChange={(e) => setAiRequirements(e.target.value)}
                      rows={4}
                      placeholder={t('aiReportRequirementsPlaceholder')}
                      className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-purple-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium mb-1">补充文件</label>
                    <div className="flex items-center gap-2 mb-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 border border-dashed border-gray-300 rounded text-sm text-gray-600 hover:border-purple-400 hover:text-purple-600"
                      >
                        {t('addFile')}
                      </button>
                      <span className="text-xs text-gray-400">支持 PDF、Word、Excel、图片等格式</span>
                    </div>
                    {aiFiles.length > 0 && (
                      <div className="space-y-1">
                        {aiFiles.map((file, i) => (
                          <div key={i} className="flex items-center justify-between bg-gray-50 px-3 py-1.5 rounded text-sm">
                            <span className="text-gray-700 truncate flex-1">{file.name}</span>
                            <button
                              onClick={() => handleRemoveFile(i)}
                              className="text-red-500 hover:text-red-700 ml-2"
                            >
                              {t('remove')}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowGenerateModal(false)}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
                disabled={generating}
              >
                {t('cancel')}
              </button>
              <button
                onClick={generationMode === 'ai' ? handleAiGenerate : handleStandardGenerate}
                disabled={generating}
                className={`px-4 py-2 text-white rounded disabled:opacity-50 ${
                  generationMode === 'ai'
                    ? 'bg-purple-500 hover:bg-purple-600'
                    : 'bg-blue-500 hover:bg-blue-600'
                }`}
              >
                {generating
                ? t('generating')
                : generationMode === 'ai'
                ? t('aiSmartGeneration')
                : t('standardGeneration')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI 流式生成预览 */}
      {showAiPreview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full mx-4 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">
                {aiStreamingStatus === 'generating' && t('aiGeneratingReport')}
                {aiStreamingStatus === 'completed' && t('reportGenerationComplete')}
                {aiStreamingStatus === 'error' && t('reportGenerationFailed')}
              </h2>
              <button
                onClick={() => setShowAiPreview(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            {aiStreamingStatus === 'generating' && (
              <div className="mb-4">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-purple-500 border-t-transparent" />
                  <span className="text-sm text-gray-500">正在调用 AI 模型分析数据并生成报告...</span>
                </div>
              </div>
            )}

            {aiStreamingStatus === 'completed' && generatedReportId && (
              <div className="mb-4 flex gap-2">
                <button
                  onClick={() => { handlePreview(generatedReportId); setShowAiPreview(false); }}
                  className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                >
                  {t('viewFullReport')}
                </button>
                <button
                  onClick={() => setShowAiPreview(false)}
                  className="px-3 py-1 border border-gray-300 rounded text-sm hover:bg-gray-50"
                >
                  {t('close')}
                </button>
              </div>
            )}

            {aiStreamingStatus === 'error' && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded text-red-700 text-sm">
                {aiStreamError}
              </div>
            )}

            <div className="flex-1 border rounded-lg p-6 bg-gray-50 overflow-y-auto min-h-[300px] max-h-[50vh]">
              {aiStreamContent ? (
                <pre ref={streamContentRef} className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
                  {aiStreamContent}
                </pre>
              ) : aiStreamingStatus === 'generating' ? (
                <div className="flex items-center justify-center h-full text-gray-400">
                  {t('connectingAiService')}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {/* 报告预览模态框 */}
      {showPreviewModal && previewReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-4xl w-full mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold">{previewReport.title}</h2>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="mb-4 text-sm text-gray-500">
              {t('generatedBy')}: {previewReport.generatedBy} | {t('generatedAt')}: {new Date(previewReport.generatedAt).toLocaleString('zh-CN')}
            </div>

            <div className="border rounded p-4 bg-gray-50 overflow-auto max-h-[60vh]">
              <pre className="whitespace-pre-wrap font-mono text-sm leading-relaxed">
                {previewReport.content || t('noContent')}
              </pre>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => handleExport(previewReport.id, previewReport.title)}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                {t('exportWord')}
              </button>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                {t('close')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LLM API 配置模态框 */}
      {showLlmSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 max-w-lg w-full mx-4">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-lg font-semibold">{t('llmApiConfig')}</h2>
              <button
                onClick={() => setShowLlmSettings(false)}
                className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">提供商类型</label>
                <select
                  value={llmConfig.llm_provider_type}
                  onChange={(e) => setLlmConfig({ ...llmConfig, llm_provider_type: e.target.value })}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="anthropic">{t('anthropicCompatible')}</option>
                  <option value="openai">{t('openaiCompatible')}</option>
                </select>
                <p className="text-xs text-gray-400 mt-1">
                  {t('providerAuthMethods')}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">API 端点</label>
                <input
                  type="text"
                  value={llmConfig.llm_base_url}
                  onChange={(e) => setLlmConfig({ ...llmConfig, llm_base_url: e.target.value })}
                  placeholder="https://proxy.monkeycode-ai.com/v1"
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">模型名称</label>
                <input
                  type="text"
                  value={llmConfig.llm_model}
                  onChange={(e) => setLlmConfig({ ...llmConfig, llm_model: e.target.value })}
                  placeholder="monkeycode-pro/qwen3.6-plus"
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">API 密钥</label>
                <input
                  type="password"
                  value={llmConfig.llm_api_key}
                  onChange={(e) => setLlmConfig({ ...llmConfig, llm_api_key: e.target.value })}
                  placeholder={t('enterApiKey')}
                  className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
                <p className="text-xs text-gray-400 mt-1">
                  {t('apiKeySecurityNotice')}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowLlmSettings(false)}
                className="px-4 py-2 border border-gray-300 rounded hover:bg-gray-50"
              >
                {t('cancel')}
              </button>
              <button
                onClick={saveLlmConfig}
                disabled={llmSaving}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
              >
                {llmSaving ? t('saving') : t('saveConfig')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
