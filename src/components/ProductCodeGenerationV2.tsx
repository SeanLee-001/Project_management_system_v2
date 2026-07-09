
'use client';

import { useState, useEffect, useMemo } from 'react';
import { pinyin } from 'pinyin-pro';
import { useTranslations, useLocale } from 'next-intl';
import { Search, ChevronDown, ChevronUp } from 'lucide-react';

interface CodingRule {
  rule_id: string;
  code: string;
  name: string;
}

interface CodingCategory {
  category_id: string;
  rule_id: string;
  category_level: 'second' | 'third' | 'process';
  code: string;
  name: string;
  parent_id?: string;
}

interface GeneratedCode {
  record_id: string;
  code: string;
  material_name: string;
  sequence_number: number;
  version: string;
  rule_name?: string;
  second_category_name?: string;
  third_category_name?: string;
  process_category_name?: string;
  project_name?: string;
  created_at: string;
}

interface AdvancedSearchFields {
  code: string;
  materialName: string;
  projectName: string;
  majorCategory: string;
  category: string;
  subCategory: string;
  process: string;
}

function getPinyin(text: string): string {
  if (!text) return '';
  const result = pinyin(text, { toneType: 'none', type: 'array' });
  return Array.isArray(result) ? result.join(' ') : '';
}

function fuzzyMatch(value: string, keyword: string): boolean {
  if (!keyword.trim()) return true;
  const k = keyword.toLowerCase().trim();
  const v = (value || '').toLowerCase();
  if (v.includes(k)) return true;
  const py = getPinyin(value).toLowerCase();
  if (py.includes(k)) return true;
  return false;
}

export default function ProductCodeGenerationV2() {
  const t = useTranslations("productCodeGenerationV2");
  const locale = useLocale();
  const [rules, setRules] = useState<CodingRule[]>([]);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);

  const [secondCategories, setSecondCategories] = useState<CodingCategory[]>([]);
  const [selectedSecondId, setSelectedSecondId] = useState<string | null>(null);

  const [thirdCategories, setThirdCategories] = useState<CodingCategory[]>([]);
  const [selectedThirdId, setSelectedThirdId] = useState<string | null>(null);

  const [processCategories, setProcessCategories] = useState<CodingCategory[]>([]);
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);

  const [materialName, setMaterialName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [version, setVersion] = useState('A');

  const [generatedCode, setGeneratedCode] = useState<string>('');
  const [codeBreakdown, setCodeBreakdown] = useState<any>(null);

  const [codeRecords, setCodeRecords] = useState<GeneratedCode[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [advancedSearch, setAdvancedSearch] = useState<AdvancedSearchFields>({
    code: '',
    materialName: '',
    projectName: '',
    majorCategory: '',
    category: '',
    subCategory: '',
    process: '',
  });

  const [editingRecord, setEditingRecord] = useState<GeneratedCode | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editMaterialName, setEditMaterialName] = useState('');

  const [changingVersionRecord, setChangingVersionRecord] = useState<GeneratedCode | null>(null);
  const [showVersionChangeModal, setShowVersionChangeModal] = useState(false);
  const [newVersion, setNewVersion] = useState('');
  const [versionChangeReason, setVersionChangeReason] = useState('');

  const filteredRecords = useMemo(() => {
    if (showAdvancedSearch) {
      return codeRecords.filter(record => {
        if (advancedSearch.code.trim() && !fuzzyMatch(record.code, advancedSearch.code)) return false;
        if (advancedSearch.materialName.trim() && !fuzzyMatch(record.material_name, advancedSearch.materialName)) return false;
        if (advancedSearch.projectName.trim() && !fuzzyMatch(record.project_name || '', advancedSearch.projectName)) return false;
        if (advancedSearch.majorCategory.trim() && !fuzzyMatch(record.rule_name || '', advancedSearch.majorCategory)) return false;
        if (advancedSearch.category.trim() && !fuzzyMatch(record.second_category_name || '', advancedSearch.category)) return false;
        if (advancedSearch.subCategory.trim() && !fuzzyMatch(record.third_category_name || '', advancedSearch.subCategory)) return false;
        if (advancedSearch.process.trim() && !fuzzyMatch(record.process_category_name || '', advancedSearch.process)) return false;
        return true;
      });
    }

    if (!searchKeyword.trim()) return codeRecords;
    const kw = searchKeyword.toLowerCase().trim();
    return codeRecords.filter(record =>
      fuzzyMatch(record.code, kw) ||
      fuzzyMatch(record.material_name, kw) ||
      fuzzyMatch(record.project_name || '', kw) ||
      fuzzyMatch(record.rule_name || '', kw) ||
      fuzzyMatch(record.second_category_name || '', kw) ||
      fuzzyMatch(record.third_category_name || '', kw) ||
      fuzzyMatch(record.process_category_name || '', kw) ||
      fuzzyMatch(String(record.sequence_number).padStart(5, '0'), kw) ||
      fuzzyMatch(record.version, kw)
    );
  }, [codeRecords, searchKeyword, showAdvancedSearch, advancedSearch]);

  const hasActiveAdvancedFilters = useMemo(() => {
    return Object.values(advancedSearch).some(v => v.trim() !== '');
  }, [advancedSearch]);

  useEffect(() => {
    fetchRules();
  }, []);

  useEffect(() => {
    if (selectedRuleId) {
      fetchSecondCategories(selectedRuleId);
      fetchProcessCategories(selectedRuleId);
    }
  }, [selectedRuleId]);

  useEffect(() => {
    if (selectedSecondId) {
      fetchThirdCategories(selectedSecondId);
    } else {
      setThirdCategories([]);
      setSelectedThirdId(null);
    }
  }, [selectedSecondId]);

  const fetchRules = async () => {
    try {
      const res = await fetch('/api/coding-rules-v2');
      const data = await res.json();
      setRules(Array.isArray(data) ? data : []);
      if (Array.isArray(data) && data.length > 0) {
        setSelectedRuleId(data[0].rule_id);
      }
    } catch (error) {
      console.error('Error fetching rules:', error);
      setRules([]);
    }
  };

  const fetchSecondCategories = async (ruleId: string) => {
    try {
      setSecondCategories([]);
      const res = await fetch(`/api/coding-categories-v2?ruleId=${ruleId}&level=second`);
      const data = await res.json();
      setSecondCategories(Array.isArray(data) ? data : []);
      setSelectedSecondId(null);
    } catch (error) {
      console.error('Error fetching second categories:', error);
      setSecondCategories([]);
    }
  };

  const fetchThirdCategories = async (secondId: string) => {
    try {
      setThirdCategories([]);
      const res = await fetch(`/api/coding-categories-v2?parentId=${secondId}&level=third`);
      const data = await res.json();
      setThirdCategories(Array.isArray(data) ? data : []);
      setSelectedThirdId(null);
    } catch (error) {
      console.error('Error fetching third categories:', error);
      setThirdCategories([]);
    }
  };

  const fetchProcessCategories = async (ruleId: string) => {
    try {
      setProcessCategories([]);
      const res = await fetch(`/api/coding-categories-v2?ruleId=${ruleId}&level=process`);
      const data = await res.json();
      setProcessCategories(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Error fetching process categories:', error);
      setProcessCategories([]);
    }
  };

  const fetchCodeRecords = async () => {
    try {
      const res = await fetch('/api/generated-codes-v2');
      const data = await res.json();
      setCodeRecords(Array.isArray(data.data) ? data.data : []);
    } catch (error) {
      console.error('Error fetching code records:', error);
      setCodeRecords([]);
    }
  };

  const handleGenerateCode = async () => {
    if (!selectedRuleId || !selectedSecondId || !materialName || !version) {
      alert(t('fillRequired'));
      return;
    }

    try {
      const res = await fetch('/api/coding-rules-v2/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ruleId: selectedRuleId,
          secondCategoryId: selectedSecondId,
          thirdCategoryId: selectedThirdId || null,
          processCategoryId: selectedProcessId || null,
          materialName,
          projectName,
          version
        })
      });

      const data = await res.json();

      if (data.success) {
        setGeneratedCode(data.code);
        setCodeBreakdown(data.breakdown);
        fetchCodeRecords();
      } else {
        alert(data.error || t('generateFailed'));
      }
    } catch (error) {
      console.error('Error generating code:', error);
      alert(t('generateFailed'));
    }
  };

  const resetForm = () => {
    setMaterialName('');
    setProjectName('');
    setVersion('A');
    setGeneratedCode('');
    setCodeBreakdown(null);
    setSelectedSecondId(null);
    setSelectedThirdId(null);
    setSelectedProcessId(null);
  };

  const clearAdvancedSearch = () => {
    setAdvancedSearch({
      code: '',
      materialName: '',
      projectName: '',
      majorCategory: '',
      category: '',
      subCategory: '',
      process: '',
    });
  };

  const handleEditRecord = (record: GeneratedCode) => {
    setEditingRecord(record);
    setEditMaterialName(record.material_name);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editingRecord || !editMaterialName.trim()) {
      alert(t('pleaseInputMaterialName'));
      return;
    }

    try {
      const res = await fetch('/api/generated-codes-v2', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordId: editingRecord.record_id,
          materialName: editMaterialName.trim()
        })
      });

      const data = await res.json();

      if (data.success) {
        alert(t('saveSuccess'));
        setShowEditModal(false);
        fetchCodeRecords();
      } else {
        alert(data.error || t('saveFailed'));
      }
    } catch (error) {
      console.error('Error saving edit:', error);
      alert(t('saveFailed'));
    }
  };

  const handleDeleteRecord = async (recordId: string) => {
    if (!confirm(t('confirmDeleteRecord'))) return;

    try {
      const res = await fetch(`/api/generated-codes-v2/${recordId}`, {
        method: 'DELETE'
      });

      if (res.ok) {
        alert(t('deleteSuccess'));
        fetchCodeRecords();
      } else {
        alert(t('deleteFailed'));
      }
    } catch (error) {
      console.error('Error deleting record:', error);
      alert(t('deleteFailed'));
    }
  };

  const handleChangeVersion = (record: GeneratedCode) => {
    setChangingVersionRecord(record);
    setNewVersion(record.version);
    setShowVersionChangeModal(true);
  };

  const handleSaveVersionChange = async () => {
    if (!changingVersionRecord || !newVersion) {
      alert(t('pleaseSelectNewVersion'));
      return;
    }

    try {
      const res = await fetch(`/api/generated-codes-v2/${changingVersionRecord.record_id}/change-version`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordId: changingVersionRecord.record_id,
          newVersion: newVersion,
          reason: versionChangeReason
        })
      });

      const data = await res.json();

      if (data.success) {
        alert(t('versionChangeSuccess'));
        setShowVersionChangeModal(false);
        fetchCodeRecords();
      } else {
        alert(data.error || t('versionChangeFailed'));
      }
    } catch (error) {
      console.error('Error changing version:', error);
      alert(t('versionChangeFailed'));
    }
  };

  useEffect(() => {
    fetchCodeRecords();
  }, []);

  const colSpan = 12;

  return (
    <div className="p-6 space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1 text-gray-700">
            {t('materialName')}<span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={materialName}
            onChange={(e) => setMaterialName(e.target.value)}
            placeholder={t('materialNamePlaceholder')}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1 text-gray-700">
            {t('projectName')}
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder={t('projectNamePlaceholder')}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">{t('majorCategory')}<span className="text-red-500">*</span></label>
            <select value={selectedRuleId || ''} onChange={(e) => setSelectedRuleId(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm">
              <option value="">{t('select')}</option>
              {rules.map(rule => (<option key={rule.rule_id} value={rule.rule_id}>{rule.code} - {rule.name}</option>))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">{t('category')}<span className="text-red-500">*</span></label>
            <select value={selectedSecondId || ''} onChange={(e) => setSelectedSecondId(e.target.value)} disabled={!selectedRuleId}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm disabled:bg-gray-100">
              <option value="">{t('select')}</option>
              {secondCategories.map(cat => (<option key={cat.category_id} value={cat.category_id}>{cat.code} - {cat.name}</option>))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">{t('subCategory')}</label>
            <select value={selectedThirdId || ''} onChange={(e) => setSelectedThirdId(e.target.value)} disabled={!selectedSecondId}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm disabled:bg-gray-100">
              <option value="">{t('selectOptional')}</option>
              {thirdCategories.map(cat => (<option key={cat.category_id} value={cat.category_id}>{cat.code} - {cat.name}</option>))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">{t('process')}</label>
            <select value={selectedProcessId || ''} onChange={(e) => setSelectedProcessId(e.target.value)} disabled={!selectedRuleId}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm disabled:bg-gray-100">
              <option value="">{t('selectOptional')}</option>
              {processCategories.map(cat => (<option key={cat.category_id} value={cat.category_id}>{cat.code} - {cat.name}</option>))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">{t('versionLabel')}<span className="text-red-500">*</span></label>
            <select value={version} onChange={(e) => setVersion(e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm">
              {Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i)).map(letter => (
                <option key={letter} value={letter}>{letter}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={handleGenerateCode} disabled={!selectedRuleId || !selectedSecondId || !materialName || !version}
            className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-2 rounded disabled:opacity-50">{t('generateCode')}</button>
          <button onClick={resetForm} className="border border-gray-300 px-6 py-2 rounded hover:bg-gray-50">{t('reset')}</button>
        </div>
      </div>

      {generatedCode && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 rounded-lg mb-6">
            <div className="text-sm text-gray-600 mb-2">{t('generatedCode')}</div>
            <div className="text-4xl font-mono font-bold text-blue-600 tracking-wider text-center py-2">{generatedCode}</div>
          </div>
          {codeBreakdown && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-gray-50 p-4 rounded border"><div className="text-xs text-gray-600">{t('digit1')}{String.fromCharCode(10)}{t('majorCategory')}</div><div className="font-mono font-bold text-2xl text-blue-600">{codeBreakdown.first}</div></div>
              <div className="bg-gray-50 p-4 rounded border"><div className="text-xs text-gray-600">{t('digit2_3')}{String.fromCharCode(10)}{t('category')}</div><div className="font-mono font-bold text-2xl text-blue-600">{codeBreakdown.second}</div></div>
              <div className="bg-gray-50 p-4 rounded border"><div className="text-xs text-gray-600">{t('digit4_6')}{String.fromCharCode(10)}{t('subCategory')}</div><div className="font-mono font-bold text-2xl text-blue-600">{codeBreakdown.third}</div></div>
              <div className="bg-gray-50 p-4 rounded border"><div className="text-xs text-gray-600">{t('digit7')}{String.fromCharCode(10)}{t('process')}</div><div className="font-mono font-bold text-2xl text-blue-600">{codeBreakdown.process}</div></div>
              <div className="bg-gray-50 p-4 rounded border"><div className="text-xs text-gray-600">{t('digit8_12')}{String.fromCharCode(10)}{t('serialNumber')}</div><div className="font-mono font-bold text-2xl text-blue-600">{codeBreakdown.sequence}</div></div>
              <div className="bg-gray-50 p-4 rounded border"><div className="text-xs text-gray-600">{t('digit13')}{String.fromCharCode(10)}{t('versionLabel')}</div><div className="font-mono font-bold text-2xl text-blue-600">{codeBreakdown.version}</div></div>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{t('codeRecords')}</h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="border rounded pl-9 pr-3 py-2 text-sm w-64"
                />
              </div>
              <button
                onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                className={`inline-flex items-center gap-1 px-3 py-2 text-sm border rounded transition-colors ${
                  showAdvancedSearch
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'border-gray-300 hover:bg-gray-50 text-gray-700'
                }`}
              >
                {t('advancedSearch')}
                {showAdvancedSearch ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {showAdvancedSearch && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('code')}</label>
                  <input
                    type="text"
                    value={advancedSearch.code}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, code: e.target.value })}
                    placeholder={t('code')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('materialName')}</label>
                  <input
                    type="text"
                    value={advancedSearch.materialName}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, materialName: e.target.value })}
                    placeholder={t('materialName')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('projectName')}</label>
                  <input
                    type="text"
                    value={advancedSearch.projectName}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, projectName: e.target.value })}
                    placeholder={t('projectName')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('majorCategory')}</label>
                  <input
                    type="text"
                    value={advancedSearch.majorCategory}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, majorCategory: e.target.value })}
                    placeholder={t('majorCategory')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('category')}</label>
                  <input
                    type="text"
                    value={advancedSearch.category}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, category: e.target.value })}
                    placeholder={t('category')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('subCategory')}</label>
                  <input
                    type="text"
                    value={advancedSearch.subCategory}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, subCategory: e.target.value })}
                    placeholder={t('subCategory')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t('process')}</label>
                  <input
                    type="text"
                    value={advancedSearch.process}
                    onChange={(e) => setAdvancedSearch({ ...advancedSearch, process: e.target.value })}
                    placeholder={t('process')}
                    className="w-full border border-gray-300 rounded px-3 py-1.5 text-sm"
                  />
                </div>
                <div className="flex items-end gap-2">
                  <button
                    onClick={clearAdvancedSearch}
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded hover:bg-gray-100"
                  >
                    {t('reset')}
                  </button>
                </div>
              </div>
              {hasActiveAdvancedFilters && (
                <div className="mt-2 text-xs text-gray-500">
                  {t('filteredResult', { count: filteredRecords.length })}
                </div>
              )}
            </div>
          )}
        </div>

        <table className="w-full"><thead><tr className="border-t border-b">
          <th className="text-left p-3">{t('serialNumber')}</th>
          <th className="text-left p-3">{t('code')}</th>
          <th className="text-left p-3">{t('materialName')}</th>
          <th className="text-left p-3">{t('projectName')}</th>
          <th className="text-left p-3">{t('majorCategory')}</th>
          <th className="text-left p-3">{t('category')}</th>
          <th className="text-left p-3">{t('subCategory')}</th>
          <th className="text-left p-3">{t('process')}</th>
          <th className="text-left p-3">{t('versionLabel')}</th>
          <th className="text-left p-3">{t('time')}</th>
          <th className="text-left p-3">{t('actions')}</th>
        </tr></thead><tbody>
          {filteredRecords.length === 0 ? <tr><td colSpan={colSpan} className="text-center p-8 text-gray-500">{t('noRecords')}</td></tr> :
            filteredRecords.map(record => (<tr key={record.record_id} className="border-t hover:bg-gray-50">
              <td className="p-3 font-mono">{String(record.sequence_number).padStart(5, '0')}</td>
              <td className="p-3 font-mono text-blue-600">{record.code}</td>
              <td className="p-3">{record.material_name}</td>
              <td className="p-3">{record.project_name||'-'}</td>
              <td className="p-3">{record.rule_name||'-'}</td>
              <td className="p-3">{record.second_category_name||'-'}</td>
              <td className="p-3">{record.third_category_name||'-'}</td>
              <td className="p-3">{record.process_category_name||'-'}</td>
              <td className="p-3 font-mono">{record.version}</td>
              <td className="p-3 text-sm">{new Date(record.created_at).toLocaleString(locale === 'en' ? 'en-US' : 'zh-CN')}</td>
              <td className="p-3"><button className="text-blue-500" onClick={()=>handleEditRecord(record)}>{t('edit')}</button>
                <button className="text-green-500 ml-2" onClick={()=>handleChangeVersion(record)}>{t('change')}</button>
                <button className="text-red-500 ml-2" onClick={()=>handleDeleteRecord(record.record_id)}>{t('delete')}</button>
              </td>
            </tr>))}
        </tbody></table>
      </div>

      {showEditModal && (<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded p-6 w-96"><h3 className="text-lg font-semibold mb-4">{t('editMaterialName')}</h3>
          <input type="text" value={editMaterialName} onChange={(e)=>setEditMaterialName(e.target.value)} className="w-full border rounded p-2 mb-4"/>
          <div className="flex justify-end gap-2"><button onClick={()=>setShowEditModal(false)} className="border px-4 py-2 rounded">{t('cancel')}</button>
            <button onClick={handleSaveEdit} className="bg-blue-500 text-white px-4 py-2 rounded">{t('save')}</button></div></div></div>)}

      {showVersionChangeModal && (<div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded p-6 w-96"><h3 className="text-lg font-semibold mb-4">{t('changeVersion')}</h3>
          <p className="text-sm mb-4">{t('currentCode')}<span className="font-mono text-blue-600">{changingVersionRecord?.code}</span></p>
          <label className="block text-sm mb-1">{t('newVersionLabel')}</label>
          <select value={newVersion} onChange={(e)=>setNewVersion(e.target.value)} className="w-full border rounded p-2 mb-4">
            {Array.from({length:26},(_,i)=>String.fromCharCode(65+i)).map(l=><option key={l} value={l}>{l}</option>)}
          </select>
          <label className="block text-sm mb-1">{t('reasonLabel')}</label>
          <textarea value={versionChangeReason} onChange={(e)=>setVersionChangeReason(e.target.value)} className="w-full border rounded p-2 mb-4" rows={3}/>
          <div className="flex justify-end gap-2"><button onClick={()=>{setShowVersionChangeModal(false);setVersionChangeReason('')}} className="border px-4 py-2 rounded">{t('cancel')}</button>
            <button onClick={handleSaveVersionChange} disabled={!newVersion||!versionChangeReason.trim()} className="bg-green-500 text-white px-4 py-2 rounded disabled:opacity-50">{t('confirmChange')}</button></div></div></div>)}
    </div>
  );
}
