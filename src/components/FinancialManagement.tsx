'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import {
  BarChart3,
  TrendingUp,
  DollarSign,
  CreditCard,
  FileText,
  ArrowDownRight,
  Calendar,
  Download,
  RefreshCw,
  Search,
  Edit,
  Filter,
} from 'lucide-react';
import { useColumnResize } from '@/hooks/useColumnResize';

const TXN_COLUMNS = [
  { key: 'index', labelKey: 'index', width: 60, minWidth: 50 },
  { key: 'project', labelKey: 'projectName', width: 160, minWidth: 100 },
  { key: 'orderNumber', labelKey: 'orderNumber', width: 140, minWidth: 100 },
  { key: 'contractCode', labelKey: 'contractCode', width: 120, minWidth: 80 },
  { key: 'deliveryDate', labelKey: 'deliveryDate', width: 100, minWidth: 80 },
  { key: 'category', labelKey: 'category', width: 80, minWidth: 60 },
  { key: 'amount', labelKey: 'amount', width: 150, minWidth: 120 },
  { key: 'dueDate', labelKey: 'dueDate', width: 130, minWidth: 100 },
  { key: 'status1', labelKey: 'status1', width: 90, minWidth: 70 },
  { key: 'status2', labelKey: 'status2', width: 120, minWidth: 80 },
  { key: 'actions', labelKey: 'actions', width: 80, minWidth: 60 },
  { key: 'notes', labelKey: 'notes', width: 120, minWidth: 80 },
];

const INV_COLUMNS = [
  { key: 'index', labelKey: 'index', width: 60, minWidth: 50 },
  { key: 'project', labelKey: 'projectName', width: 160, minWidth: 100 },
  { key: 'orderNumber', labelKey: 'orderNumber', width: 140, minWidth: 100 },
  { key: 'contractCode', labelKey: 'contractCode', width: 120, minWidth: 80 },
  { key: 'deliveryDate', labelKey: 'deliveryDate', width: 100, minWidth: 80 },
  { key: 'category', labelKey: 'category', width: 80, minWidth: 60 },
  { key: 'invoiceNumber', labelKey: 'invoiceNumber', width: 130, minWidth: 80 },
  { key: 'amount', labelKey: 'amount', width: 130, minWidth: 100 },
  { key: 'invoiceDate', labelKey: 'invoiceDate', width: 100, minWidth: 80 },
  { key: 'status', labelKey: 'status', width: 90, minWidth: 70 },
  { key: 'actions', labelKey: 'actions', width: 80, minWidth: 60 },
  { key: 'notes', labelKey: 'notes', width: 120, minWidth: 80 },
];

// 财务管理数据类型
interface PaymentRecord {
  id: string;
  projectId: string;
  projectName: string;
  customerName: string;
  type: 'income' | 'expense';
  category: string;
  amount: number;
  received: boolean;
  invoiceAmount: number;
  invoiced: boolean;
  status: 'pending' | 'received' | 'overdue';
  dueDate: string;
  actualDate: string | null;
  notes: string;
}

interface InvoiceRow {
  id: string;
  orderId: string;
  projectName: string;
  customerName: string;
  orderNumber: string;
  contractCode: string;
  deliveryDate: string | null;
  category: string;
  ratio: string;
  invoiceNumber: string;
  amount: string;
  invoiceDate: string;
  notes: string;
}

interface TransactionRow {
  id: string;
  orderId: string;
  projectName: string;
  customerName: string;
  orderNumber: string;
  contractCode: string;
  deliveryDate: string | null;
  category: string;
  ratio: string;
  receivableAmount: string;
  receivedAmount: string;
  dueDate: string;
  receivedDate: string;
  status1: string;
  status2: string;
  notes: string;
}

export default function FinancialManagement() {
  const [timeRange, setTimeRange] = useState<'all' | 'week' | 'month' | 'quarter' | 'year'>('all');
  const [activeTab, setActiveTab] = useState<'overview' | 'transactions' | 'invoices'>('overview');
  const [loading, setLoading] = useState(false);
  const t = useTranslations("financialManagement");

  const getColumnLabel = (key: string) => {
    const keyMap: Record<string, string> = {
      index: 'index',
      project: 'projectName',
      orderNumber: 'orderNumber',
      contractCode: 'contractCode',
      deliveryDate: 'deliveryDate',
      category: 'category',
      amount: 'receivableReceived',
      dueDate: 'dueReceived',
      status1: 'status1',
      status2: 'status2',
      actions: 'actions',
      notes: 'notes',
      invoiceNumber: 'invoiceNumber',
      invoiceDate: 'invoiceDate',
      status: 'status',
    };
    return t(keyMap[key] || key);
  };

  // 模拟数据（总览用）
  const [_payments] = useState<PaymentRecord[]>([
    {
      id: '1',
      projectId: 'p1',
      projectName: 'ERP 管理系统',
      customerName: '华为技术',
      type: 'income',
      category: '预付款',
      amount: 300000,
      received: true,
      invoiceAmount: 300000,
      invoiced: true,
      status: 'received',
      dueDate: '2026-06-01',
      actualDate: '2026-06-01',
      notes: '合同总额30%预付款',
    },
    {
      id: '2',
      projectId: 'p2',
      projectName: 'CRM 客户管理系统',
      customerName: '比亚迪',
      type: 'income',
      category: '到货款',
      amount: 500000,
      received: false,
      invoiceAmount: 500000,
      invoiced: true,
      status: 'pending',
      dueDate: '2026-07-15',
      actualDate: null,
      notes: '合同总额60%到货款',
    },
    {
      id: '3',
      projectId: 'p3',
      projectName: 'MES 生产执行系统',
      customerName: '宁德时代',
      type: 'income',
      category: '验收款',
      amount: 200000,
      received: false,
      invoiceAmount: 0,
      invoiced: false,
      status: 'overdue',
      dueDate: '2026-05-20',
      actualDate: null,
      notes: '合同总额10%验收款',
    },
    {
      id: '4',
      projectId: 'p4',
      projectName: 'WMS 仓储管理系统',
      customerName: '京东物流',
      type: 'expense',
      category: '软件开发',
      amount: 150000,
      received: false,
      invoiceAmount: 150000,
      invoiced: true,
      status: 'pending',
      dueDate: '2026-08-01',
      actualDate: null,
      notes: '外包开发费用',
    },
    {
      id: '5',
      projectId: 'p5',
      projectName: 'OA 协同办公',
      customerName: '中国平安',
      type: 'income',
      category: '预付款',
      amount: 180000,
      received: true,
      invoiceAmount: 180000,
      invoiced: true,
      status: 'received',
      dueDate: '2026-04-15',
      actualDate: '2026-04-10',
      notes: '合同总额40%预付款',
    },
    {
      id: '6',
      projectId: 'p6',
      projectName: 'SCM 供应链',
      customerName: '富士康',
      type: 'income',
      category: '质保款',
      amount: 120000,
      received: false,
      invoiceAmount: 0,
      invoiced: false,
      status: 'pending',
      dueDate: '2026-12-01',
      actualDate: null,
      notes: '项目验收后12个月质保金',
    },
  ]);

  // 发票管理状态
  const [invoiceRows, setInvoiceRows] = useState<InvoiceRow[]>([]);
  const [invoiceLoading, setInvoiceLoading] = useState(false);
  const [invoiceKeyword, setInvoiceKeyword] = useState('');
  const [editingInvoiceRow, setEditingInvoiceRow] = useState<InvoiceRow | null>(null);
  const [showInvoiceEditModal, setShowInvoiceEditModal] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [advCustomer, setAdvCustomer] = useState('');
  const [advOrderNumber, setAdvOrderNumber] = useState('');
  const [advContractCode, setAdvContractCode] = useState('');
  const [advDeliveryDate, setAdvDeliveryDate] = useState('');
  const [advInvoiceDate, setAdvInvoiceDate] = useState('');
  const [advInvoiceStatus, setAdvInvoiceStatus] = useState('');

  // 交易明细状态
  const [transactionRows, setTransactionRows] = useState<TransactionRow[]>([]);
  const [transactionLoading, setTransactionLoading] = useState(false);
  const [transactionKeyword, setTransactionKeyword] = useState('');
  const [showTxnAdvancedSearch, setShowTxnAdvancedSearch] = useState(false);
  const [txnAdvCustomer, setTxnAdvCustomer] = useState('');
  const [txnAdvOrderNumber, setTxnAdvOrderNumber] = useState('');
  const [txnAdvContractCode, setTxnAdvContractCode] = useState('');
  const [txnAdvDeliveryDate, setTxnAdvDeliveryDate] = useState('');
  const [txnAdvDueDate, setTxnAdvDueDate] = useState('');
  const [editingTxnRow, setEditingTxnRow] = useState<TransactionRow | null>(null);
  const [showTxnEditModal, setShowTxnEditModal] = useState(false);
  const [txnForm, setTxnForm] = useState({ receivedAmount: '', dueDate: '', receivedDate: '', notes: '' });
  const [txnPage, setTxnPage] = useState(1);
  const [txnPageSize, setTxnPageSize] = useState(10);
  const [invPage, setInvPage] = useState(1);
  const [invPageSize, setInvPageSize] = useState(10);

  const txnResize = useColumnResize({ storageKey: 'fin-txn-columns', columns: TXN_COLUMNS });
  const invResize = useColumnResize({ storageKey: 'fin-inv-columns', columns: INV_COLUMNS });

  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 800);
  };

  const getTimeRangeDates = (range: typeof timeRange): { start: Date | null; end: Date } => {
    const now = new Date();
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    if (range === 'all') return { start: null, end };
    if (range === 'week') {
      const start = new Date(now);
      start.setDate(now.getDate() - now.getDay());
      start.setHours(0, 0, 0, 0);
      return { start, end };
    }
    if (range === 'month') {
      return { start: new Date(now.getFullYear(), now.getMonth(), 1), end };
    }
    if (range === 'quarter') {
      const quarterStart = Math.floor(now.getMonth() / 3) * 3;
      return { start: new Date(now.getFullYear(), quarterStart, 1), end };
    }
    return { start: new Date(now.getFullYear(), 0, 1), end };
  };

  const filterByTimeRange = <T extends { dueDate?: string | null | undefined; deliveryDate?: string | null | undefined; invoiceDate?: string | null | undefined; },>(rows: T[]): T[] => {
    if (timeRange === 'all') return rows;
    const { start, end } = getTimeRangeDates(timeRange);
    if (!start) return rows;
    return rows.filter(r => {
      const dateStr = r.dueDate || r.deliveryDate || r.invoiceDate || '';
      if (!dateStr) return false;
      const d = new Date(dateStr);
      return d >= start && d <= end;
    });
  };

  // 统计卡片数据
  const filteredTransactions = useMemo(() => filterByTimeRange(transactionRows), [transactionRows, timeRange]);
  const filteredInvoices = useMemo(() => filterByTimeRange(invoiceRows), [invoiceRows, timeRange]);

  const stats = useMemo(() => {
    const totalReceivable = filteredTransactions.reduce((sum, r) => sum + (parseFloat(r.receivableAmount) || 0), 0);
    const totalReceived = filteredTransactions.reduce((sum, r) => sum + (parseFloat(r.receivedAmount) || 0), 0);
    const totalInvoiceAmount = filteredInvoices.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
    const totalInvoiced = filteredInvoices
      .filter(r => r.invoiceNumber)
      .reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
    const totalUninvoiced = totalInvoiceAmount - totalInvoiced;
    const overdueCount = filteredTransactions.filter(r => r.status2 && r.status2.includes('延期')).length;
    const collectionRate = totalReceivable > 0 ? ((totalReceived / totalReceivable) * 100).toFixed(1) : '0.0';
    const invoiceRate = totalInvoiceAmount > 0 ? ((totalInvoiced / totalInvoiceAmount) * 100).toFixed(1) : '0.0';

    return {
      totalReceivable, totalReceived, totalInvoiceAmount,
      totalInvoiced, totalUninvoiced, overdueCount,
      collectionRate, invoiceRate
    };
  }, [filteredTransactions, filteredInvoices]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('zh-CN', {
      style: 'currency',
      currency: 'CNY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    } catch { return dateStr; }
  };

  // 从订单加载发票数据
  const fetchInvoices = useCallback(async (refresh = false) => {
    setInvoiceLoading(true);
    try {
      const params = new URLSearchParams();
      if (invoiceKeyword) params.set('keyword', invoiceKeyword);
      if (advCustomer) params.set('customerName', advCustomer);
      if (advOrderNumber) params.set('orderNumber', advOrderNumber);
      if (advContractCode) params.set('contractCode', advContractCode);
      if (advDeliveryDate) params.set('deliveryDate', advDeliveryDate);
      if (advInvoiceDate) params.set('invoiceDate', advInvoiceDate);
      if (advInvoiceStatus) params.set('invoiceStatus', advInvoiceStatus);
      if (refresh) params.set('refresh', 'true');
      const res = await fetch(`/api/invoices?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
    setInvoiceRows(json.data);
      }
    } catch (error) {
      console.error('Error fetching invoice data:', error);
    } finally {
      setInvoiceLoading(false);
    }
  }, [invoiceKeyword, advCustomer, advOrderNumber, advContractCode, advDeliveryDate, advInvoiceDate, advInvoiceStatus]);

  // 发票分组（用于分页）
  const invoiceGroups = useMemo(() => {
    const groups: InvoiceRow[][] = [];
    let i = 0;
    while (i < invoiceRows.length) {
      const row = invoiceRows[i];
      if (!row) { i++; continue; }
      const orderId = row.orderId;
      const rows: InvoiceRow[] = [];
      while (i < invoiceRows.length && invoiceRows[i]?.orderId === orderId) {
        rows.push(invoiceRows[i]!);
        i++;
      }
      groups.push(rows);
    }
    return groups;
  }, [invoiceRows]);

  // 发票分页
  const invTotalPages = Math.max(1, Math.ceil(invoiceGroups.length / invPageSize));
  const paginatedInvGroups = useMemo(
    () => invoiceGroups.slice((invPage - 1) * invPageSize, invPage * invPageSize),
    [invoiceGroups, invPage, invPageSize]
  );
  const paginatedInvRows = useMemo(
    () => paginatedInvGroups.flat(),
    [paginatedInvGroups]
  );
  const paginatedInvMergeInfo = useMemo(() => {
    const info: { rowSpan: number; isFirst: boolean; groupIndex: number }[] = [];
    for (let g = 0; g < paginatedInvGroups.length; g++) {
      const group = paginatedInvGroups[g];
      if (!group) continue;
      const span = group.length;
      for (let j = 0; j < span; j++) {
        info.push({ rowSpan: span, isFirst: j === 0, groupIndex: g });
      }
    }
    return info;
  }, [paginatedInvGroups]);

  useEffect(() => {
    fetchInvoices();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchInvoices(), 300);
    return () => clearTimeout(timer);
  }, [fetchInvoices]);

  const handleEditInvoiceRow = (row: InvoiceRow) => {
    setEditingInvoiceRow({ ...row });
    setShowInvoiceEditModal(true);
  };

  const handleSaveInvoiceRow = async () => {
    if (!editingInvoiceRow) return;
    try {
      await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingInvoiceRow),
      });
      setInvoiceRows(prev => prev.map(r =>
        r.id === editingInvoiceRow.id ? editingInvoiceRow : r
      ));
    } catch (err) {
      console.error('保存发票失败:', err);
    }
    setShowInvoiceEditModal(false);
    setEditingInvoiceRow(null);
  };

  // 从订单加载交易数据
  const fetchTransactions = useCallback(async () => {
    setTransactionLoading(true);
    try {
      const params = new URLSearchParams();
      if (transactionKeyword) params.set('keyword', transactionKeyword);
      if (txnAdvCustomer) params.set('customerName', txnAdvCustomer);
      if (txnAdvOrderNumber) params.set('orderNumber', txnAdvOrderNumber);
      if (txnAdvContractCode) params.set('contractCode', txnAdvContractCode);
      if (txnAdvDeliveryDate) params.set('deliveryDate', txnAdvDeliveryDate);
      if (txnAdvDueDate) params.set('dueDate', txnAdvDueDate);
      const res = await fetch(`/api/transactions?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setTransactionRows(json.data);
      }
    } catch (err) {
      console.error('加载交易数据失败:', err);
    } finally {
      setTransactionLoading(false);
    }
  }, [transactionKeyword, txnAdvCustomer, txnAdvOrderNumber, txnAdvContractCode, txnAdvDeliveryDate, txnAdvDueDate]);

  useEffect(() => {
    fetchTransactions();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchTransactions(), 300);
    return () => clearTimeout(timer);
  }, [fetchTransactions]);

  // 计算交易明细行合并信息：相同 orderId 的行合并"序号、项目名称/客户、订单号、合同号、交付日期"
  const txnGroups = useMemo(() => {
    const groups: { rows: TransactionRow[]; orderId: string }[] = [];
    let i = 0;
    while (i < transactionRows.length) {
      const row = transactionRows[i];
      if (!row) { i++; continue; }
      const orderId = row.orderId;
      const rows: TransactionRow[] = [];
      while (i < transactionRows.length && transactionRows[i]?.orderId === orderId) {
        rows.push(transactionRows[i]!);
        i++;
      }
      groups.push({ rows, orderId });
    }
    return groups;
  }, [transactionRows]);

  // 交易明细分页
  const txnTotalPages = Math.max(1, Math.ceil(txnGroups.length / txnPageSize));
  const paginatedTxnGroups = useMemo(
    () => txnGroups.slice((txnPage - 1) * txnPageSize, txnPage * txnPageSize),
    [txnGroups, txnPage, txnPageSize]
  );
  const paginatedTxnRows = useMemo(
    () => paginatedTxnGroups.flatMap(g => g.rows),
    [paginatedTxnGroups]
  );
  const paginatedTxnMergeInfo = useMemo(() => {
    const info: { rowSpan: number; isFirst: boolean; groupIndex: number }[] = [];
    for (let g = 0; g < paginatedTxnGroups.length; g++) {
      const group = paginatedTxnGroups[g];
      if (!group) continue;
      const span = group.rows.length;
      for (let j = 0; j < span; j++) {
        info.push({ rowSpan: span, isFirst: j === 0, groupIndex: g });
      }
    }
    return info;
  }, [paginatedTxnGroups]);

  const handleEditTxnRow = (row: TransactionRow) => {
    setEditingTxnRow(row);
    setTxnForm({
      receivedAmount: row.receivedAmount || '',
      dueDate: row.dueDate || '',
      receivedDate: row.receivedDate || '',
      notes: row.notes || '',
    });
    setShowTxnEditModal(true);
  };

  const handleSaveTxnRow = async () => {
    if (!editingTxnRow) return;
    const receivedAmount = parseFloat(txnForm.receivedAmount) || 0;
    const receivableAmount = parseFloat(editingTxnRow.receivableAmount) || 0;

    let status1: string;
    if (!txnForm.receivedAmount || receivedAmount === 0) {
      status1 = '';
    } else if (receivedAmount >= receivableAmount) {
      status1 = t("paymentCompleted");
    } else {
      status1 = t("partialPayment");
    }

    let status2 = status1 || t("pendingPayment");
    if (receivedAmount > 0 && txnForm.receivedDate) {
      if (txnForm.receivedDate > txnForm.dueDate) {
        status2 += ' ' + t("overduePayment");
      } else {
        status2 += ' ' + t("onTimePayment");
      }
    }

    const updated: TransactionRow = {
      ...editingTxnRow,
      receivedAmount: txnForm.receivedAmount,
      dueDate: txnForm.dueDate,
      receivedDate: txnForm.receivedDate,
      status1,
      status2,
      notes: txnForm.notes,
    };

    try {
      await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updated),
      });
      setTransactionRows(prev => prev.map(r =>
        r.id === editingTxnRow.id ? updated : r
      ));
    } catch (err) {
      console.error('保存交易失败:', err);
    }
    setShowTxnEditModal(false);
    setEditingTxnRow(null);
  };

  return (
    <div className="w-full h-full bg-white text-gray-900 p-3 sm:p-6 overflow-auto">
      {/* 顶部标题栏 */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">{t("title")}</h1>
            <p className="text-sm text-gray-400 mt-1">{t("subtitle")}</p>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 outline-none"
            >
              <option value="all">{t("allTime")}</option>
              <option value="week">{t("thisWeek")}</option>
              <option value="month">{t("thisMonth")}</option>
              <option value="quarter">{t("thisQuarter")}</option>
              <option value="year">{t("thisYear")}</option>
            </select>
            <button className="h-9 px-4 rounded-lg border border-gray-200 bg-white text-sm text-gray-900 hover:border-orange-500 hover:text-orange-400 transition-all flex items-center gap-2">
              <Download className="w-4 h-4" />
              {t("exportReport")}
            </button>
            <button
              onClick={handleRefresh}
              className={`h-9 px-4 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-medium shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 transition-all flex items-center gap-2 ${loading ? 'opacity-70 pointer-events-none' : ''}`}
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              {t("refreshData")}
            </button>
          </div>
        </div>
      </div>

      {/* 标签页导航 */}
      <div className="flex gap-1 mb-6 bg-gray-100 rounded-lg p-1 w-fit">
        {[
          { key: 'overview', label: t("overview"), icon: BarChart3 },
          { key: 'transactions', label: t("transactions"), icon: FileText },
          { key: 'invoices', label: t("invoices"), icon: CreditCard },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`h-9 px-4 rounded-md text-sm font-medium flex items-center gap-2 transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-md'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI 卡片行 */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                </div>
                <span className="text-sm text-gray-700">{t("receivableAmount")}</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-gray-900 font-mono">
                  {formatCurrency(stats.totalReceivable)}
                </span>
                <span className="text-xs text-amber-400 flex items-center gap-1">
                  <ArrowDownRight className="w-3 h-3" />
                  {t("overdueCount", { count: stats.overdueCount })}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                </div>
                <span className="text-sm text-gray-700">{t("collectedAmount")}</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-gray-900 font-mono">
                  {formatCurrency(stats.totalReceived)}
                </span>
                <span className="text-xs text-emerald-400 flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" />
                  {t("collectionRate", { rate: stats.collectionRate })}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-purple-400" />
                </div>
                <span className="text-sm text-gray-700">{t("invoicedAmount")}</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-gray-900 font-mono">
                  {formatCurrency(stats.totalInvoiced)}
                </span>
                <span className="text-xs text-purple-400 flex items-center gap-1">
                  {t("invoiceRate", { rate: stats.invoiceRate })}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 bg-white p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 flex items-center justify-center">
                  <FileText className="w-5 h-5 text-amber-400" />
                </div>
                <span className="text-sm text-gray-700">{t("uninvoicedAmount")}</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-gray-900 font-mono">
                  {formatCurrency(stats.totalUninvoiced)}
                </span>
                <span className="text-xs text-gray-600">
                  {stats.totalInvoiceAmount > 0 ? t("uninvoicedCount", { count: invoiceRows.filter(r => !r.invoiceNumber).length }) : t("noData")}
                </span>
              </div>
            </div>
          </div>

          {/* 收款分类统计 */}
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">{t("paymentCategoryStats")}</h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-medium">
                  {transactionRows.length} {t("items")}
                </span>
              </div>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("paymentCategory")}</th>
                  <th className="text-right text-sm font-semibold text-gray-900 px-4 py-3">{t("receivable")}</th>
                  <th className="text-right text-sm font-semibold text-gray-900 px-4 py-3">{t("collected")}</th>
                  <th className="text-right text-sm font-semibold text-gray-900 px-4 py-3">{t("rate")}</th>
                  <th className="text-center text-sm font-semibold text-gray-900 px-4 py-3">{t("completed")}</th>
                  <th className="text-center text-sm font-semibold text-gray-900 px-4 py-3">{t("overdueCount")}</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const categories = [t("prepayment"), t("deliveryPayment"), t("acceptancePayment"), t("warrantyDeposit")];
                  const categoryKeys = ['预付款', '到货款', '验收款', '质保款'];
                  return categories.map((cat, idx) => {
                     const catRows = transactionRows.filter(r => r.category && r.category.startsWith(categoryKeys[idx]!));
                    const receivable = catRows.reduce((sum, r) => sum + (parseFloat(r.receivableAmount) || 0), 0);
                    const received = catRows.reduce((sum, r) => sum + (parseFloat(r.receivedAmount) || 0), 0);
                    const rate = receivable > 0 ? ((received / receivable) * 100).toFixed(1) : '0.0';
                    const completed = catRows.filter(r => r.status1 === t("paymentCompleted")).length;
                    const overdue = catRows.filter(r => r.status2 && r.status2.includes(t("overduePayment"))).length;
                    return (
                      <tr key={cat} className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                        <td className="px-4 py-3 text-base font-medium text-gray-900">{cat}</td>
                        <td className="px-4 py-3 text-right font-mono text-base text-gray-900">{formatCurrency(receivable)}</td>
                        <td className="px-4 py-3 text-right font-mono text-base text-emerald-400">{formatCurrency(received)}</td>
                        <td className="px-4 py-3 text-right font-mono text-base text-gray-700">{rate}%</td>
                        <td className="px-4 py-3 text-center text-base text-gray-700">{completed}/{catRows.length}</td>
                        <td className="px-4 py-3 text-center">
                          {overdue > 0 ? <span className="text-base text-red-400 font-medium">{overdue}</span> : <span className="text-base text-gray-400">0</span>}
                        </td>
                      </tr>
                    );
                  });
                })()}
              </tbody>
              <tfoot>
                {(() => {
                  const categoryKeys = ['预付款', '到货款', '验收款', '质保款'];
                  const allRows = categoryKeys.flatMap(cat => transactionRows.filter(r => r.category && r.category.startsWith(cat)));
                  const totalReceivable = allRows.reduce((s, r) => s + (parseFloat(r.receivableAmount) || 0), 0);
                  const totalReceived = allRows.reduce((s, r) => s + (parseFloat(r.receivedAmount) || 0), 0);
                  const totalRate = totalReceivable > 0 ? ((totalReceived / totalReceivable) * 100).toFixed(1) : '0.0';
                  const totalCompleted = allRows.filter(r => r.status1 === t("paymentCompleted")).length;
                  const totalOverdue = allRows.filter(r => r.status2 && r.status2.includes(t("overduePayment"))).length;
                  return (
                    <tr className="border-t-2 border-gray-300 bg-gray-100 font-semibold">
                      <td className="px-4 py-3 text-base text-gray-900">{t("total")}</td>
                      <td className="px-4 py-3 text-right font-mono text-base text-gray-900">{formatCurrency(totalReceivable)}</td>
                      <td className="px-4 py-3 text-right font-mono text-base text-emerald-400">{formatCurrency(totalReceived)}</td>
                      <td className="px-4 py-3 text-right font-mono text-base text-gray-700">{totalRate}%</td>
                      <td className="px-4 py-3 text-center text-base text-gray-700">{totalCompleted}/{allRows.length}</td>
                      <td className="px-4 py-3 text-center">
                        {totalOverdue > 0 ? <span className="text-base text-red-400 font-medium">{totalOverdue}</span> : <span className="text-base text-gray-400">0</span>}
                      </td>
                    </tr>
                  );
                })()}
              </tfoot>
              </table>
            </div>

          {/* 开票分类统计 */}
          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">{t("invoiceCategoryStats")}</h3>
                <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400 text-xs font-medium">
                  {invoiceRows.length} {t("items")}
                </span>
              </div>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left text-sm font-semibold text-gray-900 px-4 py-3">{t("invoiceCategory")}</th>
                  <th className="text-right text-sm font-semibold text-gray-900 px-4 py-3">{t("shouldInvoiceAmount")}</th>
                  <th className="text-right text-sm font-semibold text-gray-900 px-4 py-3">{t("invoicedAmount")}</th>
                  <th className="text-right text-sm font-semibold text-gray-900 px-4 py-3">{t("invoiceRate")}</th>
                  <th className="text-center text-sm font-semibold text-gray-900 px-4 py-3">{t("invoiced")}</th>
                  <th className="text-center text-sm font-semibold text-gray-900 px-4 py-3">{t("uninvoiced")}</th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const categories = [t("prepayment"), t("deliveryPayment"), t("acceptancePayment"), t("warrantyDeposit")];
                  const categoryKeys = ['预付款', '到货款', '验收款', '质保款'];
                  return categories.map((cat, idx) => {
                     const catRows = invoiceRows.filter(r => r.category && r.category.startsWith(categoryKeys[idx]!));
                    const totalAmount = catRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
                    const invoicedRows = catRows.filter(r => r.invoiceNumber);
                    const invoicedAmount = invoicedRows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
                    const rate = totalAmount > 0 ? ((invoicedAmount / totalAmount) * 100).toFixed(1) : '0.0';
                    return (
                      <tr key={cat} className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${idx % 2 === 0 ? 'bg-gray-50' : 'bg-white'}`}>
                        <td className="px-4 py-3 text-base font-medium text-gray-900">{cat}</td>
                        <td className="px-4 py-3 text-right font-mono text-base text-gray-900">{formatCurrency(totalAmount)}</td>
                        <td className="px-4 py-3 text-right font-mono text-base text-purple-400">{formatCurrency(invoicedAmount)}</td>
                        <td className="px-4 py-3 text-right font-mono text-base text-gray-700">{rate}%</td>
                        <td className="px-4 py-3 text-center text-base text-gray-700">{invoicedRows.length}</td>
                        <td className="px-4 py-3 text-center text-base text-gray-700">{catRows.length - invoicedRows.length}</td>
                      </tr>
                    );
                  });
                })()}
                </tbody>
              <tfoot>
                {(() => {
                  const cats = ['预付款', '到货款', '验收款', '质保款'];
                  const allInvRows = cats.flatMap(cat => invoiceRows.filter(r => r.category && r.category.startsWith(cat)));
                  const totalAmount = allInvRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
                  const totalInvoicedRows = allInvRows.filter(r => r.invoiceNumber);
                  const totalInvoicedAmount = totalInvoicedRows.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0);
                  const totalRate = totalAmount > 0 ? ((totalInvoicedAmount / totalAmount) * 100).toFixed(1) : '0.0';
                  return (
                    <tr className="border-t-2 border-gray-300 bg-gray-100 font-semibold">
                      <td className="px-4 py-3 text-base text-gray-900">{t("total")}</td>
                      <td className="px-4 py-3 text-right font-mono text-base text-gray-900">{formatCurrency(totalAmount)}</td>
                      <td className="px-4 py-3 text-right font-mono text-base text-purple-400">{formatCurrency(totalInvoicedAmount)}</td>
                      <td className="px-4 py-3 text-right font-mono text-base text-gray-700">{totalRate}%</td>
                      <td className="px-4 py-3 text-center text-base text-gray-700">{totalInvoicedRows.length}</td>
                      <td className="px-4 py-3 text-center text-base text-gray-700">{allInvRows.length - totalInvoicedRows.length}</td>
                    </tr>
                  );
                })()}
              </tfoot>
              </table>
            </div>
          </div>
      )}

      {activeTab === 'invoices' && (
        <div className="space-y-4">
          {/* 高级查询栏 */}
          <div className="space-y-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="flex-1 max-w-md relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={invoiceKeyword}
                  onChange={(e) => setInvoiceKeyword(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="w-full h-9 rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                />
              </div>
              <button
                onClick={() => setShowAdvancedSearch(!showAdvancedSearch)}
                className={`h-9 px-3 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors ${showAdvancedSearch ? 'border-orange-500 bg-orange-500/10 text-orange-400' : 'border-gray-200 text-gray-600 hover:text-gray-700'}`}
              >
                <Filter className="w-4 h-4" />
                {t("advanced")}
              </button>
              <button
                onClick={() => fetchInvoices(true)}
                disabled={invoiceLoading}
                className={`h-9 px-4 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-medium flex items-center gap-2 ${invoiceLoading ? 'opacity-70' : ''}`}
              >
                <RefreshCw className={`w-4 h-4 ${invoiceLoading ? 'animate-spin' : ''}`} />
                {t("query")}
              </button>
            </div>

            {showAdvancedSearch && (
              <div className="p-4 rounded-lg border border-gray-200 bg-white space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("customerName")}</label>
                    <input
                      type="text"
                      value={advCustomer}
                      onChange={(e) => setAdvCustomer(e.target.value)}
                      placeholder={t("searchPlaceholder")}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("orderNumber")}</label>
                    <input
                      type="text"
                      value={advOrderNumber}
                      onChange={(e) => setAdvOrderNumber(e.target.value)}
                      placeholder={t("searchPlaceholder")}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("contractCode")}</label>
                    <input
                      type="text"
                      value={advContractCode}
                      onChange={(e) => setAdvContractCode(e.target.value)}
                      placeholder={t("searchPlaceholder")}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("deliveryDate")}</label>
                    <input
                      type="date"
                      value={advDeliveryDate}
                      onChange={(e) => setAdvDeliveryDate(e.target.value)}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500 [color-scheme:light]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("invoiceDate")}</label>
                    <input
                      type="date"
                      value={advInvoiceDate}
                      onChange={(e) => setAdvInvoiceDate(e.target.value)}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500 [color-scheme:light]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("invoiceStatus")}</label>
                    <select
                      value={advInvoiceStatus}
                      onChange={(e) => setAdvInvoiceStatus(e.target.value)}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500"
                    >
                      <option value="">{t("allStatus")}</option>
                      <option value="completed">{t("invoicedStatus")}</option>
                      <option value="pending">{t("uninvoicedStatus")}</option>
                    </select>
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={() => {
                      setAdvCustomer('');
                      setAdvOrderNumber('');
                      setAdvContractCode('');
                      setAdvDeliveryDate('');
                      setAdvInvoiceDate('');
                      setAdvInvoiceStatus('');
                    }}
                    className="h-8 px-3 rounded-lg border border-gray-200 text-gray-600 text-xs hover:text-gray-900 transition-colors"
                  >
                    {t("reset")}
                  </button>
                  <span className="text-xs text-gray-500">
                    {t("filterHint")}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">{t("invoices")}</h3>
                <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 text-xs font-medium">
                  {invoiceRows.length} {t("items")}
                </span>
              </div>
              <div className="text-xs text-gray-400 flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  {t("completed")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-gray-400" />
                  {t("uninvoicedStatus")}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table style={{ tableLayout: 'fixed' }}>
                <thead>
                  <tr className="border-b border-gray-100">
                    {INV_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        style={invResize.getColumnStyle(col.key)}
                        className={`relative text-sm font-semibold text-gray-900 px-3 py-3 ${col.key === 'index' || col.key === 'status' || col.key === 'actions' ? 'text-center' : col.key === 'amount' ? 'text-right' : 'text-left'}`}
                      >
                        {getColumnLabel(col.key)}
                        <div
                          {...invResize.getResizeHandleProps(col.key)}
                          className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-blue-500/40 transition-colors z-20"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginatedInvRows.length === 0 ? (
                    <tr>
                      <td colSpan={12} className="px-4 py-12 text-center">
                        {invoiceLoading ? (
                          <div className="flex items-center justify-center gap-2 text-gray-700">
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span className="text-base">{t("loading")}</span>
                          </div>
                        ) : (
                          <span className="text-base text-gray-600">{t("noData")}</span>
                        )}
                      </td>
                    </tr>
                  ) : (
                    paginatedInvRows.map((row, idx) => {
                      const hasInvoice = !!row.invoiceNumber;
                      const mergeInfo = paginatedInvMergeInfo[idx]!;
                      const renderMergeCell = mergeInfo.isFirst;
                      const groupEven = mergeInfo.groupIndex % 2 === 0;
                      return (
                        <tr
                          key={row.id}
                          className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                            groupEven ? 'bg-gray-50' : 'bg-white'
                          }`}
                        >
                          {/* 序号 - 合并 */}
                          {renderMergeCell ? (
                            <td rowSpan={mergeInfo.rowSpan} className="px-4 py-3 text-center text-base text-gray-600 align-middle border-r border-gray-200">
                              {mergeInfo.groupIndex + 1}
                            </td>
                          ) : null}
                          {renderMergeCell ? (
                            <td rowSpan={mergeInfo.rowSpan} className="px-4 py-3 align-middle border-r border-gray-200">
                              <div className="text-base text-gray-900">{row.projectName}</div>
                              <div className="text-base text-gray-600">{row.customerName}</div>
                            </td>
                          ) : null}
                          {/* 订单号 - 合并 */}
                          {renderMergeCell ? (
                            <td rowSpan={mergeInfo.rowSpan} className="px-4 py-3 align-middle border-r border-gray-200">
                              <button
                                onClick={() => handleEditInvoiceRow(row)}
                                className="text-base text-orange-400 hover:text-orange-300 hover:underline font-mono cursor-pointer"
                              >
                                {row.orderNumber}
                              </button>
                            </td>
                          ) : null}
                          {/* 合同号 - 合并 */}
                          {renderMergeCell ? (
                            <td rowSpan={mergeInfo.rowSpan} className="px-4 py-3 align-middle text-base text-gray-700 border-r border-gray-200">
                              {row.contractCode || '-'}
                            </td>
                          ) : null}
                          {/* 交付日期 - 合并 */}
                          {renderMergeCell ? (
                            <td rowSpan={mergeInfo.rowSpan} className="px-4 py-3 align-middle text-base text-gray-700 border-r border-gray-200">
                              {row.deliveryDate ? formatDate(row.deliveryDate) : '-'}
                            </td>
                          ) : null}
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-md bg-gray-100 text-base text-gray-700">
                              {row.category}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-mono text-base text-orange-400">
                            {hasInvoice ? row.invoiceNumber : '-'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-base text-gray-900">
                            {row.amount ? formatCurrency(parseFloat(row.amount) || 0) : '-'}
                          </td>
                          <td className="px-4 py-3 text-base text-gray-700">
                            {row.invoiceDate ? formatDate(row.invoiceDate) : '-'}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {hasInvoice ? (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-base font-medium bg-emerald-500/20 text-emerald-400">
                                {t("completed")}
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-base font-medium bg-slate-500/20 text-gray-700">
                                {t("uninvoicedStatus")}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <button
                              onClick={() => handleEditInvoiceRow(row)}
                              className="h-7 px-3 rounded-md border border-gray-200 text-base text-gray-600 hover:text-orange-400 hover:border-orange-500/50 transition-all"
                            >
                              {t("edit")}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-base text-gray-400 max-w-[120px] truncate">
                  {row.notes || '-'}
                           </td>
                         </tr>
                       );
                     })
                   )}
                 </tbody>
                </table>
              </div>
              {/* 发票管理分页 */}
              <div className="flex items-center justify-between gap-4 border-t border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700">{t("perPageDisplay")}</span>
                  <select
                    value={invPageSize}
                    onChange={(e) => { setInvPageSize(parseInt(e.target.value, 10)); setInvPage(1); }}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-red-500 focus:border-red-500 cursor-pointer"
                  >
                    <option value="10">10 {t("items")}</option>
                    <option value="20">20 {t("items")}</option>
                    <option value="50">50 {t("items")}</option>
                    <option value="100">100 {t("items")}</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">{t("totalRecords", { count: invoiceRows.length })}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setInvPage(1)}
                      disabled={invPage === 1}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("firstPage")}</button>
                    <button
                      onClick={() => setInvPage((p) => Math.max(1, p - 1))}
                      disabled={invPage === 1}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("prevPage")}</button>
                    <span className="text-sm text-gray-600 px-2">
                      {t("pageInfo", { current: invPage, total: invTotalPages })}
                    </span>
                    <button
                      onClick={() => setInvPage((p) => Math.min(invTotalPages, p + 1))}
                      disabled={invPage >= invTotalPages}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("nextPage")}</button>
                    <button
                      onClick={() => setInvPage(invTotalPages)}
                      disabled={invPage >= invTotalPages}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("lastPage")}</button>
                  </div>
                </div>
              </div>
          </div>
        </div>
      )}

      {activeTab === 'transactions' && (
        <div className="space-y-4">
          {/* 高级查询栏 */}
          <div className="space-y-3 mb-4">
            <div className="flex items-center gap-3">
              <div className="flex-1 max-w-md relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={transactionKeyword}
                  onChange={(e) => setTransactionKeyword(e.target.value)}
                  placeholder={t("searchPlaceholder")}
                  className="w-full h-9 rounded-lg border border-gray-200 bg-white pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                />
              </div>
              <button
                onClick={() => setShowTxnAdvancedSearch(!showTxnAdvancedSearch)}
                className={`h-9 px-3 rounded-lg border text-sm font-medium flex items-center gap-1.5 transition-colors ${showTxnAdvancedSearch ? 'border-orange-500 bg-orange-500/10 text-orange-400' : 'border-gray-200 text-gray-600 hover:text-gray-700'}`}
              >
                <Filter className="w-4 h-4" />
                {t("advanced")}
              </button>
              <button
                onClick={() => fetchTransactions()}
                disabled={transactionLoading}
                className={`h-9 px-4 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-medium flex items-center gap-2 ${transactionLoading ? 'opacity-70' : ''}`}
              >
                <RefreshCw className={`w-4 h-4 ${transactionLoading ? 'animate-spin' : ''}`} />
                {t("query")}
              </button>
            </div>

            {showTxnAdvancedSearch && (
              <div className="p-4 rounded-lg border border-gray-200 bg-white space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("customerNameLabel")}</label>
                    <input
                      type="text"
                      value={txnAdvCustomer}
                      onChange={(e) => setTxnAdvCustomer(e.target.value)}
                      placeholder={t("customerSearchPlaceholder")}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("orderNumberLabel")}</label>
                    <input
                      type="text"
                      value={txnAdvOrderNumber}
                      onChange={(e) => setTxnAdvOrderNumber(e.target.value)}
                      placeholder={t("orderSearchPlaceholder")}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("contractCodeLabel")}</label>
                    <input
                      type="text"
                      value={txnAdvContractCode}
                      onChange={(e) => setTxnAdvContractCode(e.target.value)}
                      placeholder={t("contractSearchPlaceholder")}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 outline-none focus:border-orange-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("deliveryDateLabel")}</label>
                    <input
                      type="date"
                      value={txnAdvDeliveryDate}
                      onChange={(e) => setTxnAdvDeliveryDate(e.target.value)}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500 [color-scheme:light]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">{t("dueDateLabel")}</label>
                    <input
                      type="date"
                      value={txnAdvDueDate}
                      onChange={(e) => setTxnAdvDueDate(e.target.value)}
                      className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500 [color-scheme:light]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    onClick={() => {
                      setTxnAdvCustomer('');
                      setTxnAdvOrderNumber('');
                      setTxnAdvContractCode('');
                      setTxnAdvDeliveryDate('');
                      setTxnAdvDueDate('');
                    }}
                    className="h-8 px-3 rounded-lg border border-gray-200 text-gray-600 text-xs hover:text-gray-900 transition-colors"
                  >
                    {t("clearFilters")}
                  </button>
                  <span className="text-xs text-gray-500">
                    {t("filterHintMulti")}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold text-gray-900">{t("transactions")}</h3>
                <span className="px-2 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-xs font-medium">
                  {transactionRows.length} {t("items")}
                </span>
              </div>
              <div className="text-xs text-gray-400 flex items-center gap-4">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  {t("paymentCompleted")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" />
                  {t("partialPayment")}
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  {t("pendingPayment")}
                </span>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table style={{ tableLayout: 'fixed' }}>
                <thead>
                   <tr className="border-b border-gray-100">
                    {TXN_COLUMNS.map((col) => (
                      <th
                        key={col.key}
                        style={txnResize.getColumnStyle(col.key)}
                        className={`relative text-sm font-semibold text-gray-900 px-3 py-3 ${col.key === 'index' || col.key === 'status1' || col.key === 'actions' ? 'text-center' : col.key === 'amount' ? 'text-right' : 'text-left'}`}
                      >
                        {getColumnLabel(col.key)}
                        <div
                          {...txnResize.getResizeHandleProps(col.key)}
                          className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-blue-500/40 transition-colors z-20"
                        />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                   {paginatedTxnRows.length === 0 && !transactionLoading ? (
                    <tr>
                      <td colSpan={12} className="text-center py-12 text-gray-400 text-base">
                        {t("noTransactionData")}
                      </td>
                    </tr>
                  ) : (
                    paginatedTxnRows.map((row, idx) => {
                      const mergeInfo = paginatedTxnMergeInfo[idx]!;
                      const renderMergeCell = mergeInfo.isFirst;
                      const groupEven = mergeInfo.groupIndex % 2 === 0;
                      return (
                      <tr
                        key={row.id}
                        className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${
                          groupEven ? 'bg-gray-50' : 'bg-white'
                        }`}
                      >
                        {/* 序号 - 合并 */}
                        {renderMergeCell ? (
                          <td rowSpan={mergeInfo.rowSpan} className="px-3 py-3 text-center text-base text-gray-600 align-middle border-r border-gray-200">
                            {mergeInfo.groupIndex + 1}
                          </td>
                        ) : null}
                        {/* 项目名称/客户 - 合并 */}
                        {renderMergeCell ? (
                          <td rowSpan={mergeInfo.rowSpan} className="px-3 py-3 align-middle border-r border-gray-200">
                            <div className="text-base text-gray-900">{row.projectName}</div>
                            <div className="text-base text-gray-600">{row.customerName}</div>
                          </td>
                        ) : null}
                        {/* 订单号 - 合并 */}
                        {renderMergeCell ? (
                          <td rowSpan={mergeInfo.rowSpan} className="px-3 py-3 align-middle border-r border-gray-200">
                            <button
                              onClick={() => handleEditTxnRow(row)}
                              className="text-base text-blue-400 hover:text-blue-300 hover:underline transition-colors"
                            >
                              {row.orderNumber}
                            </button>
                          </td>
                        ) : null}
                        {/* 合同号 - 合并 */}
                        {renderMergeCell ? (
                          <td rowSpan={mergeInfo.rowSpan} className="px-3 py-3 align-middle text-base text-gray-700 border-r border-gray-200">
                            {row.contractCode}
                          </td>
                        ) : null}
                        {/* 交付日期 - 合并 */}
                        {renderMergeCell ? (
                          <td rowSpan={mergeInfo.rowSpan} className="px-3 py-3 align-middle text-base text-gray-700 border-r border-gray-200">
                            {row.deliveryDate || '-'}
                          </td>
                        ) : null}
                        <td className="px-3 py-3">
                          <span className="px-2 py-0.5 rounded-md bg-gray-100 text-base text-gray-700">
                            {row.category}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-base text-gray-900">
                          {row.receivableAmount ? formatCurrency(parseFloat(row.receivableAmount) || 0) : '-'}
                          {' / '}
                          <span className={!row.receivedAmount ? 'text-blue-400' : ''}>
                            {row.receivedAmount ? formatCurrency(parseFloat(row.receivedAmount) || 0) : '-'}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-base text-gray-700">
                          <div className="flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-gray-500" />
                            <span>{row.dueDate ? formatDate(row.dueDate) : '-'}</span>
                          </div>
                          {row.receivedDate && (
                            <div className="flex items-center gap-1.5 mt-1">
                              <Calendar className="w-3 h-3 text-emerald-600" />
                              <span className="text-emerald-400">{formatDate(row.receivedDate)}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-base font-medium ${
                            row.status1 === '收款完成' ? 'bg-emerald-500/20 text-emerald-400' :
                            row.status1 === '部分收款' ? 'bg-red-500/20 text-red-400' :
                            'bg-blue-500/20 text-blue-400'
                          }`}>
                            {row.status1 || t("pendingPayment")}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-base">
                          {(() => {
                            const parts = row.status2.split(' ');
                            return (
                              <div className="space-y-0.5">
                                {parts.map((part, i) => {
                                  let color = 'text-gray-700';
                                  if (part === t("paymentCompleted") || part === t("onTimePayment")) color = 'text-emerald-400';
                                  else if (part === t("partialPayment") || part === t("overduePayment")) color = 'text-red-400';
                                  else if (part === t("pendingPayment")) color = 'text-blue-400';
                                  return <div key={i} className={color}>{part}</div>;
                                })}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-3 py-3 text-center">
                          <button
                            onClick={() => handleEditTxnRow(row)}
                            className="h-7 px-3 rounded-md border border-gray-200 flex items-center gap-1 text-base text-gray-600 hover:text-amber-400 hover:border-amber-400/50 transition-all"
                          >
                            <Edit className="w-3 h-3" />
                            {t("edit")}
                          </button>
                        </td>
                        <td className="px-3 py-3 text-base text-gray-400 max-w-[120px] truncate" title={row.notes}>
                          {row.notes || '-'}
                        </td>
                       </tr>
                       );
                     })
                   )}
                 </tbody>
               </table>
            </div>
              {/* 交易明细分页 */}
              <div className="flex items-center justify-between gap-4 border-t border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-700">{t("perPageDisplay")}</span>
                  <select
                    value={txnPageSize}
                    onChange={(e) => { setTxnPageSize(parseInt(e.target.value, 10)); setTxnPage(1); }}
                    className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 focus:ring-2 focus:ring-red-500 focus:border-red-500 cursor-pointer"
                  >
                    <option value="10">10 {t("items")}</option>
                    <option value="20">20 {t("items")}</option>
                    <option value="50">50 {t("items")}</option>
                    <option value="100">100 {t("items")}</option>
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-gray-600">{t("totalRecords", { count: transactionRows.length })}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setTxnPage(1)}
                      disabled={txnPage === 1}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("firstPage")}</button>
                    <button
                      onClick={() => setTxnPage((p) => Math.max(1, p - 1))}
                      disabled={txnPage === 1}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("prevPage")}</button>
                    <span className="text-sm text-gray-600 px-2">
                      {t("pageInfo", { current: txnPage, total: txnTotalPages })}
                    </span>
                    <button
                      onClick={() => setTxnPage((p) => Math.min(txnTotalPages, p + 1))}
                      disabled={txnPage >= txnTotalPages}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("nextPage")}</button>
                    <button
                      onClick={() => setTxnPage(txnTotalPages)}
                      disabled={txnPage >= txnTotalPages}
                      className="inline-flex items-center justify-center h-8 px-2 rounded-lg border border-gray-300 text-xs font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
                    >{t("lastPage")}</button>
                  </div>
                </div>
              </div>
          </div>
        </div>
      )}

      {/* ========== 编辑交易弹窗 ========== */}
      {showTxnEditModal && editingTxnRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-gray-200 bg-white shadow-2xl p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">{t("editTransaction")}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="col-span-1 sm:col-span-2">
                <label className="block text-xs text-gray-600 mb-1">{t("projectOrCustomer")}</label>
                <input type="text" value={`${editingTxnRow.projectName} / ${editingTxnRow.customerName}`} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("orderNumberLabel")}</label>
                <input type="text" value={editingTxnRow.orderNumber} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("contractCodeLabel")}</label>
                <input type="text" value={editingTxnRow.contractCode} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("category")}</label>
                <input type="text" value={editingTxnRow.category} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("receivableAmountLabel")}</label>
                <input type="text" value={editingTxnRow.receivableAmount || '-'} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("receivedAmountLabel")}</label>
                <input type="number" value={txnForm.receivedAmount} onChange={(e) => { const val = e.target.value; const today = new Date().toISOString().split('T')[0] || ''; setTxnForm(prev => ({ ...prev, receivedAmount: val, receivedDate: parseFloat(val || '0') > 0 && !prev.receivedDate ? (today || '') : val ? (prev.receivedDate || '') : '', })); }} className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("dueDateLabel")}</label>
                <input type="date" value={txnForm.dueDate} onChange={(e) => setTxnForm(prev => ({ ...prev, dueDate: e.target.value }))} className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500 [color-scheme:light]" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("receivedDateLabel")}</label>
                <input type="date" value={txnForm.receivedDate} onChange={(e) => setTxnForm(prev => ({ ...prev, receivedDate: e.target.value }))} className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500 [color-scheme:light]" />
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("autoStatusLabel")}</label>
                {(() => {
                  const received = parseFloat(txnForm.receivedAmount) || 0;
                  const receivable = parseFloat(editingTxnRow.receivableAmount) || 0;
                  let autoStatus = t("pendingPayment");
                  let colorClass = 'text-blue-400';
                  if (received > 0 && received >= receivable) {
                    autoStatus = t("paymentCompleted");
                    colorClass = 'text-emerald-400';
                  } else if (received > 0 && received < receivable) {
                    autoStatus = t("partialPayment");
                    colorClass = 'text-red-400';
                  }
                  return (
                    <div className={`w-full h-9 rounded-lg border border-gray-200 bg-gray-50 px-3 flex items-center text-sm font-medium ${colorClass}`}>
                      {autoStatus}
                    </div>
                  );
                })()}
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-gray-600 mb-1">{t("notes")}</label>
                <textarea value={txnForm.notes} onChange={(e) => setTxnForm(prev => ({ ...prev, notes: e.target.value }))} rows={3} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-orange-500 resize-none" />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button onClick={() => { setShowTxnEditModal(false); setEditingTxnRow(null); }} className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:text-gray-900 transition-colors">{t("cancel")}</button>
              <button onClick={handleSaveTxnRow} className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-medium shadow-lg shadow-orange-500/20">{t("save")}</button>
            </div>
          </div>
        </div>
      )}

      {/* ========== 编辑发票弹窗 ========== */}
      {showInvoiceEditModal && editingInvoiceRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-gray-200 bg-white shadow-2xl p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">{t("editInvoice")}</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("projectNameLabel")}</label>
                  <input type="text" value={editingInvoiceRow.projectName} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("customerNameLabel")}</label>
                  <input type="text" value={editingInvoiceRow.customerName} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("orderNumberLabel")}</label>
                  <input type="text" value={editingInvoiceRow.orderNumber} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("contractCodeLabel")}</label>
                  <input type="text" value={editingInvoiceRow.contractCode || '-'} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("category")}</label>
                  <input type="text" value={editingInvoiceRow.category} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("amountLabel")}</label>
                  <input type="text" value={editingInvoiceRow.amount} disabled className="w-full h-9 rounded-lg border border-gray-200 bg-white/50 px-3 text-sm text-gray-400 outline-none" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("invoiceNumberLabel")} <span className="text-orange-400">*</span></label>
                  <input
                    type="text"
                    value={editingInvoiceRow.invoiceNumber}
                    onChange={(e) => setEditingInvoiceRow(prev => prev ? { ...prev, invoiceNumber: e.target.value } : null)}
                    className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500"
                    placeholder={t("invoiceNumberPlaceholder")}
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">{t("invoiceDateLabel")} <span className="text-orange-400">*</span></label>
                  <input
                    type="date"
                    value={editingInvoiceRow.invoiceDate}
                    onChange={(e) => setEditingInvoiceRow(prev => prev ? { ...prev, invoiceDate: e.target.value } : null)}
                    className="w-full h-9 rounded-lg border border-gray-200 bg-white px-3 text-sm text-gray-900 outline-none focus:border-orange-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-gray-600 mb-1">{t("notes")} <span className="text-orange-400">*</span></label>
                <textarea
                  value={editingInvoiceRow.notes}
                  onChange={(e) => setEditingInvoiceRow(prev => prev ? { ...prev, notes: e.target.value } : null)}
                  rows={3}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-orange-500 resize-none"
                  placeholder={t("notesPlaceholder")}
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => { setShowInvoiceEditModal(false); setEditingInvoiceRow(null); }}
                className="px-4 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >{t("cancel")}</button>
              <button
                onClick={handleSaveInvoiceRow}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-medium shadow-lg shadow-orange-500/20"
              >
                {t("save")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
