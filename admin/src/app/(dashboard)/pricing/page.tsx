'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  GraduationCap,
  Radio,
  Wifi,
  Zap,
  Tv,
  Edit2,
  RefreshCw,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  TrendingUp,
  Package,
  Layers,
} from 'lucide-react';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { api, getErrorMessage } from '@/lib/api';
import { NetworkPricing, DataPlan, ExamPinService, UtilityProviderPricing } from '@/types/admin';
import { ApiResponse } from '@/types/api';
import { useToast } from '@/components/ui/Toast';

type PricingTab = 'exams' | 'data' | 'airtime' | 'utilities';

export default function PricingPage() {
  const [activeTab, setActiveTab] = useState<PricingTab>('exams');

  // Datasets
  const [networks, setNetworks] = useState<NetworkPricing[]>([]);
  const [dataPlans, setDataPlans] = useState<DataPlan[]>([]);
  const [examPins, setExamPins] = useState<ExamPinService[]>([]);
  const [utilities, setUtilities] = useState<{
    electricity: UtilityProviderPricing[];
    cable: UtilityProviderPricing[];
  }>({ electricity: [], cable: [] });

  const [selectedNetworkFilter, setSelectedNetworkFilter] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  // Network Airtime Discount Modal
  const [networkModalOpen, setNetworkModalOpen] = useState(false);
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkPricing | null>(null);
  const [discountBps, setDiscountBps] = useState<number>(300);
  const [isUpdatingNetwork, setIsUpdatingNetwork] = useState(false);

  // Data Plan Modal
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<DataPlan | null>(null);
  const [sellingPriceKobo, setSellingPriceKobo] = useState<number>(100000);
  const [planIsActive, setPlanIsActive] = useState(true);
  const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);

  // Exam PIN Edit Modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [selectedExam, setSelectedExam] = useState<ExamPinService | null>(null);
  const [examSellingPriceKobo, setExamSellingPriceKobo] = useState<number>(360000);
  const [examCostPriceKobo, setExamCostPriceKobo] = useState<number>(340000);
  const [examStockAvailable, setExamStockAvailable] = useState<number>(100);
  const [examIsActive, setExamIsActive] = useState(true);
  const [examDescription, setExamDescription] = useState('');
  const [isUpdatingExam, setIsUpdatingExam] = useState(false);

  // Add New Exam PIN Modal
  const [createExamModalOpen, setCreateExamModalOpen] = useState(false);
  const [newExamCode, setNewExamCode] = useState('');
  const [newExamName, setNewExamName] = useState('');
  const [newExamDescription, setNewExamDescription] = useState('');
  const [newExamCostPriceKobo, setNewExamCostPriceKobo] = useState<number>(340000);
  const [newExamSellingPriceKobo, setNewExamSellingPriceKobo] = useState<number>(360000);
  const [newExamStock, setNewExamStock] = useState<number>(150);
  const [isCreatingExam, setIsCreatingExam] = useState(false);

  // Utility Edit Modal
  const [utilityModalOpen, setUtilityModalOpen] = useState(false);
  const [selectedUtility, setSelectedUtility] = useState<UtilityProviderPricing | null>(null);
  const [utilityFeeKobo, setUtilityFeeKobo] = useState<number>(10000);
  const [utilityIsActive, setUtilityIsActive] = useState(true);
  const [isUpdatingUtility, setIsUpdatingUtility] = useState(false);

  const { success: toastSuccess, error: toastError } = useToast();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [netRes, planRes, examRes, utilRes] = await Promise.all([
        api.get<ApiResponse<NetworkPricing[]>>('/admin/pricing/networks').catch(() => ({ data: [] as NetworkPricing[] })),
        api
          .get<ApiResponse<DataPlan[]>>('/admin/pricing/data-plans', {
            networkId: selectedNetworkFilter || undefined,
          })
          .catch(() => ({ data: [] as DataPlan[] })),
        api.get<ApiResponse<ExamPinService[]>>('/admin/pricing/exam-pins').catch(() => ({ data: [] as ExamPinService[] })),
        api
          .get<ApiResponse<{ electricity: UtilityProviderPricing[]; cable: UtilityProviderPricing[] }>>(
            '/admin/pricing/utilities',
          )
          .catch(() => ({ data: { electricity: [] as UtilityProviderPricing[], cable: [] as UtilityProviderPricing[] } })),
      ]);

      setNetworks(netRes.data || []);
      setDataPlans(planRes.data || []);
      setExamPins(examRes.data || []);
      setUtilities(utilRes.data || { electricity: [], cable: [] });
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to load pricing configurations'));
    } finally {
      setIsLoading(false);
    }
  }, [selectedNetworkFilter, toastError]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchData();
    }, 0);
    return () => clearTimeout(timer);
  }, [fetchData]);

  // Handlers for Airtime
  const handleOpenNetworkModal = (network: NetworkPricing) => {
    setSelectedNetwork(network);
    setDiscountBps(network.airtimeDiscountBps);
    setNetworkModalOpen(true);
  };

  const handleUpdateNetworkDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNetwork) return;

    setIsUpdatingNetwork(true);
    try {
      const res = await api.patch<ApiResponse<NetworkPricing>>(`/admin/pricing/networks/${selectedNetwork.id}`, {
        airtimeDiscountBps: Number(discountBps),
      });
      toastSuccess(res.message || 'Network airtime discount updated successfully');
      setNetworkModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to update network discount'));
    } finally {
      setIsUpdatingNetwork(false);
    }
  };

  // Handlers for Data Plans
  const handleOpenPlanModal = (plan: DataPlan) => {
    setSelectedPlan(plan);
    setSellingPriceKobo(Number(plan.sellingPriceKobo));
    setPlanIsActive(plan.isActive);
    setPlanModalOpen(true);
  };

  const handleUpdatePlanPrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;

    setIsUpdatingPlan(true);
    try {
      const res = await api.patch<ApiResponse<DataPlan>>(`/admin/pricing/data-plans/${selectedPlan.id}`, {
        sellingPriceKobo: Number(sellingPriceKobo),
        isActive: planIsActive,
      });
      toastSuccess(res.message || 'Data plan pricing updated successfully');
      setPlanModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to update data plan'));
    } finally {
      setIsUpdatingPlan(false);
    }
  };

  // Handlers for Exam PINs
  const handleOpenExamModal = (exam: ExamPinService) => {
    setSelectedExam(exam);
    setExamSellingPriceKobo(Number(exam.sellingPriceKobo));
    setExamCostPriceKobo(Number(exam.costPriceKobo));
    setExamStockAvailable(exam.stockAvailable);
    setExamIsActive(exam.isActive);
    setExamDescription(exam.description || '');
    setExamModalOpen(true);
  };

  const handleUpdateExamPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExam) return;

    setIsUpdatingExam(true);
    try {
      const res = await api.patch<ApiResponse<ExamPinService>>(`/admin/pricing/exam-pins/${selectedExam.id}`, {
        sellingPriceKobo: Number(examSellingPriceKobo),
        costPriceKobo: Number(examCostPriceKobo),
        stockAvailable: Number(examStockAvailable),
        isActive: examIsActive,
        description: examDescription,
      });
      toastSuccess(res.message || 'Exam PIN pricing & stock updated successfully');
      setExamModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to update exam PIN'));
    } finally {
      setIsUpdatingExam(false);
    }
  };

  const handleCreateExamPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamCode || !newExamName) {
      toastError('Please provide both exam code and display name');
      return;
    }

    setIsCreatingExam(true);
    try {
      const res = await api.post<ApiResponse<ExamPinService>>('/admin/pricing/exam-pins', {
        code: newExamCode.trim().toUpperCase(),
        name: newExamName.trim(),
        description: newExamDescription.trim(),
        costPriceKobo: Number(newExamCostPriceKobo),
        sellingPriceKobo: Number(newExamSellingPriceKobo),
        stockAvailable: Number(newExamStock),
        isActive: true,
      });
      toastSuccess(res.message || 'Exam PIN product package added successfully');
      setCreateExamModalOpen(false);
      setNewExamCode('');
      setNewExamName('');
      setNewExamDescription('');
      fetchData();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to create exam PIN product'));
    } finally {
      setIsCreatingExam(false);
    }
  };

  // Handlers for Utilities
  const handleOpenUtilityModal = (util: UtilityProviderPricing) => {
    setSelectedUtility(util);
    setUtilityFeeKobo(Number(util.convenienceFeeKobo));
    setUtilityIsActive(util.isActive);
    setUtilityModalOpen(true);
  };

  const handleUpdateUtilityFee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUtility) return;

    setIsUpdatingUtility(true);
    try {
      const typeParam = selectedUtility.type === 'CABLE_TV' ? 'cable' : 'electricity';
      const res = await api.patch<ApiResponse<UtilityProviderPricing>>(
        `/admin/pricing/utilities/${typeParam}/${selectedUtility.id}`,
        {
          convenienceFeeKobo: Number(utilityFeeKobo),
          isActive: utilityIsActive,
        },
      );
      toastSuccess(res.message || 'Provider convenience fee updated successfully');
      setUtilityModalOpen(false);
      fetchData();
    } catch (err: unknown) {
      toastError(getErrorMessage(err, 'Failed to update utility fee'));
    } finally {
      setIsUpdatingUtility(false);
    }
  };

  // Exam stats calculations
  const totalExamStock = examPins.reduce((acc, p) => acc + (p.stockAvailable || 0), 0);
  const activeExamCount = examPins.filter((p) => p.isActive).length;
  const avgExamMarginKobo = examPins.length > 0
    ? examPins.reduce((acc, p) => acc + (Number(p.sellingPriceKobo) - Number(p.costPriceKobo)), 0) / examPins.length
    : 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-100 flex items-center gap-2.5">
            <span>Pricing, Margins & Activity Controls</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time management for Telecom Airtime, Data Bundles, Exam PINs (WAEC/NECO/JAMB), and Utility Bills
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === 'exams' && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setCreateExamModalOpen(true)}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Exam PIN</span>
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={fetchData}
            isLoading={isLoading}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload</span>
          </Button>
        </div>
      </div>

      {/* Modern Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('exams')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'exams'
              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30 shadow-sm shadow-amber-500/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-amber-400" />
          <span>Exam PINs & Tokens</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-bold">
            {examPins.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('data')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'data'
              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 shadow-sm shadow-emerald-500/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Wifi className="w-4 h-4 text-emerald-400" />
          <span>Data Bundles Catalog</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
            {dataPlans.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('airtime')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'airtime'
              ? 'bg-blue-500/15 text-blue-300 border border-blue-500/30 shadow-sm shadow-blue-500/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Radio className="w-4 h-4 text-blue-400" />
          <span>Telecom Airtime Discounts</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-[10px] font-bold">
            {networks.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('utilities')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'utilities'
              ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30 shadow-sm shadow-purple-500/10'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
          }`}
        >
          <Zap className="w-4 h-4 text-purple-400" />
          <span>Utility & Bill Fees</span>
          <span className="ml-1 px-1.5 py-0.5 rounded-md bg-purple-500/20 text-purple-300 text-[10px] font-bold">
            {utilities.electricity.length + utilities.cable.length}
          </span>
        </button>
      </div>

      {/* ──────────────── TAB 1: EXAM PINS & EDUCATIONAL SERVICES ─────────────── */}
      {activeTab === 'exams' && (
        <div className="space-y-6">
          {/* Exam PIN Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 flex items-center justify-between border-slate-800 bg-slate-900/40">
              <div>
                <span className="text-xs text-slate-400 font-medium">Exam Packages</span>
                <div className="text-2xl font-bold text-slate-100 mt-1">{examPins.length}</div>
                <span className="text-[11px] text-amber-400">{activeExamCount} active in portal</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <GraduationCap className="w-5 h-5" />
              </div>
            </Card>

            <Card className="p-4 flex items-center justify-between border-slate-800 bg-slate-900/40">
              <div>
                <span className="text-xs text-slate-400 font-medium">Total Token Stock</span>
                <div className="text-2xl font-bold text-slate-100 mt-1">{totalExamStock.toLocaleString()}</div>
                <span className="text-[11px] text-emerald-400">Available across all boards</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <Package className="w-5 h-5" />
              </div>
            </Card>

            <Card className="p-4 flex items-center justify-between border-slate-800 bg-slate-900/40">
              <div>
                <span className="text-xs text-slate-400 font-medium">Average Margin / PIN</span>
                <div className="text-2xl font-bold text-emerald-400 mt-1">
                  ₦{(avgExamMarginKobo / 100).toFixed(2)}
                </div>
                <span className="text-[11px] text-slate-400">Net markup per retail sale</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400">
                <TrendingUp className="w-5 h-5" />
              </div>
            </Card>

            <Card className="p-4 flex items-center justify-between border-slate-800 bg-slate-900/40">
              <div>
                <span className="text-xs text-slate-400 font-medium">Supported Boards</span>
                <div className="text-sm font-bold text-slate-200 mt-1.5 flex flex-wrap gap-1">
                  {examPins.slice(0, 4).map((p) => (
                    <span key={p.id} className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px]">
                      {p.code}
                    </span>
                  ))}
                  {examPins.length > 4 && (
                    <span className="text-[10px] text-slate-400">+{examPins.length - 4}</span>
                  )}
                </div>
                <span className="text-[11px] text-slate-500 mt-1 block">WAEC, NECO, NABTEB, JAMB</span>
              </div>
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <Layers className="w-5 h-5" />
              </div>
            </Card>
          </div>

          {/* Exam PIN Catalog Table */}
          <Card className="p-0 overflow-hidden">
            <div className="p-5 border-b border-slate-800 bg-slate-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <CardTitle>Examination Token & PIN Pricing Matrix</CardTitle>
                <CardDescription>
                  Configure wholesale provider cost, user display price, profit margin, and current token inventory
                </CardDescription>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCreateExamModalOpen(true)}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Product</span>
              </Button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-900/60">
                  <tr>
                    <th className="py-3 px-5 font-semibold">Exam Service</th>
                    <th className="py-3 px-5 font-semibold">Board Code</th>
                    <th className="py-3 px-5 font-semibold">Cost Price (Wholesale)</th>
                    <th className="py-3 px-5 font-semibold">Selling Price (Retail)</th>
                    <th className="py-3 px-5 font-semibold">Gross Margin</th>
                    <th className="py-3 px-5 font-semibold">Stock In-Store</th>
                    <th className="py-3 px-5 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800/60">
                  {isLoading && examPins.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500 text-sm">
                        Loading examination services catalog...
                      </td>
                    </tr>
                  )}

                  {!isLoading && examPins.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-slate-500 text-sm">
                        No exam PIN packages configured yet. Click &quot;Add Exam PIN&quot; to create one.
                      </td>
                    </tr>
                  )}

                  {examPins.map((p) => {
                    const cost = Number(p.costPriceKobo);
                    const sell = Number(p.sellingPriceKobo);
                    const margin = sell - cost;
                    const marginPercent = cost > 0 ? ((margin / cost) * 100).toFixed(1) : '0';
                    const isLowStock = p.stockAvailable < 50;

                    return (
                      <tr key={p.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-4 px-5">
                          <div className="flex flex-col">
                            <span className="font-semibold text-slate-100">{p.name}</span>
                            <span className="text-xs text-slate-400">{p.description}</span>
                          </div>
                        </td>

                        <td className="py-4 px-5">
                          <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono">
                            {p.code}
                          </span>
                        </td>

                        <td className="py-4 px-5 text-sm text-slate-400 tabular-nums font-mono">
                          {p.costPriceFormatted}
                        </td>

                        <td className="py-4 px-5 font-bold text-slate-100 tabular-nums font-mono text-base">
                          {p.sellingPriceFormatted}
                        </td>

                        <td className="py-4 px-5 tabular-nums">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-emerald-400 text-sm">
                              +{p.marginFormatted}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
                              {marginPercent}%
                            </span>
                          </div>
                        </td>

                        <td className="py-4 px-5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-200 tabular-nums">
                              {p.stockAvailable} PINs
                            </span>
                            {isLowStock && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold flex items-center gap-1">
                                <AlertTriangle className="w-2.5 h-2.5" />
                                Low
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-4 px-5">
                          <Badge status={p.isActive ? 'ACTIVE' : 'SUSPENDED'} />
                        </td>

                        <td className="py-4 px-5 text-right">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => handleOpenExamModal(p)}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>Adjust Price & Stock</span>
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ──────────────── TAB 2: DATA BUNDLES CATALOG ───────────────────────── */}
      {activeTab === 'data' && (
        <Card className="p-0 overflow-hidden">
          <div className="p-5 border-b border-slate-800 bg-slate-900/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <CardTitle>Data Bundle Catalog & Margins</CardTitle>
              <CardDescription>
                Control selling price in Kobo and calculate operational margins in real-time
              </CardDescription>
            </div>

            <div className="w-full sm:w-64">
              <Select
                value={selectedNetworkFilter}
                onChange={(e) => setSelectedNetworkFilter(e.target.value)}
              >
                <option value="">All Telecom Operators</option>
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-900/60">
                <tr>
                  <th className="py-3 px-5 font-semibold">Plan Name</th>
                  <th className="py-3 px-5 font-semibold">Operator</th>
                  <th className="py-3 px-5 font-semibold">Validity</th>
                  <th className="py-3 px-5 font-semibold">Cost Price</th>
                  <th className="py-3 px-5 font-semibold">Selling Price</th>
                  <th className="py-3 px-5 font-semibold">Gross Margin</th>
                  <th className="py-3 px-5 font-semibold">Status</th>
                  <th className="py-3 px-5 font-semibold text-right">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/60">
                {isLoading && dataPlans.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500 text-sm">
                      Loading data plans...
                    </td>
                  </tr>
                )}

                {!isLoading && dataPlans.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-500 text-sm">
                      No data plans found for this filter.
                    </td>
                  </tr>
                )}

                {dataPlans.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-900/40 transition-colors">
                    <td className="py-3.5 px-5 font-medium text-slate-200">
                      <div className="flex flex-col">
                        <span>{p.name}</span>
                        <span className="text-[10px] text-slate-500 font-mono">{p.planCode}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-5">
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                        {p.network.name}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-xs text-slate-300">
                      {p.validity}
                    </td>

                    <td className="py-3.5 px-5 text-xs text-slate-400 tabular-nums">
                      {p.costPriceFormatted}
                    </td>

                    <td className="py-3.5 px-5 font-bold text-slate-100 tabular-nums">
                      {p.sellingPriceFormatted}
                    </td>

                    <td className="py-3.5 px-5 font-semibold text-emerald-400 text-xs tabular-nums">
                      +{p.marginFormatted}
                    </td>

                    <td className="py-3.5 px-5">
                      <Badge status={p.isActive ? 'ACTIVE' : 'SUSPENDED'} />
                    </td>

                    <td className="py-3.5 px-5 text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleOpenPlanModal(p)}
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Edit</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ──────────────── TAB 3: AIRTIME DISCOUNTS ───────────────────────────── */}
      {activeTab === 'airtime' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-slate-900/50 border border-slate-800 text-xs text-slate-400">
            Telecom airtime is discounted in Basis Points (BPS). 100 BPS = 1.00% cashback discount given directly to customer on recharge.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {networks.map((net) => (
              <Card key={net.id} interactive className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="font-bold text-base text-slate-100">{net.name}</span>
                    <Badge status={net.isActive ? 'ACTIVE' : 'SUSPENDED'} />
                  </div>

                  <div className="space-y-1 mb-4">
                    <span className="text-xs text-slate-400 block">Customer Discount:</span>
                    <span className="text-3xl font-black text-emerald-400 tabular-nums">
                      {net.airtimeDiscountPercent}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                      {net.airtimeDiscountBps} basis points (BPS)
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-400">
                    {net.dataPlansCount} data plans
                  </span>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleOpenNetworkModal(net)}
                  >
                    <Edit2 className="w-3 h-3" />
                    <span>Adjust BPS</span>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ──────────────── TAB 4: UTILITIES & BILL FEES ───────────────────────── */}
      {activeTab === 'utilities' && (
        <div className="space-y-8">
          {/* Electricity DISCOs */}
          <Card className="p-0 overflow-hidden">
            <div className="p-5 border-b border-slate-800 bg-slate-900/40">
              <CardTitle className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-purple-400" />
                <span>Electricity Distribution Companies (DISCOs)</span>
              </CardTitle>
              <CardDescription>
                Convenience fee charged per electricity token/prepaid recharge
              </CardDescription>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-900/60">
                  <tr>
                    <th className="py-3 px-5 font-semibold">DISCO Provider</th>
                    <th className="py-3 px-5 font-semibold">Code</th>
                    <th className="py-3 px-5 font-semibold">Convenience Fee</th>
                    <th className="py-3 px-5 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800/60">
                  {utilities.electricity.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-slate-200">{u.name}</td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-400">{u.code}</td>
                      <td className="py-3.5 px-5 font-bold text-slate-100 tabular-nums">
                        {u.convenienceFeeFormatted}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge status={u.isActive ? 'ACTIVE' : 'SUSPENDED'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenUtilityModal(u)}
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit Fee</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Cable TV Providers */}
          <Card className="p-0 overflow-hidden">
            <div className="p-5 border-b border-slate-800 bg-slate-900/40">
              <CardTitle className="flex items-center gap-2">
                <Tv className="w-4 h-4 text-purple-400" />
                <span>Cable Television Providers</span>
              </CardTitle>
              <CardDescription>
                Convenience fee charged per decoder smartcard subscription
              </CardDescription>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase text-slate-400 border-b border-slate-800 bg-slate-900/60">
                  <tr>
                    <th className="py-3 px-5 font-semibold">Provider</th>
                    <th className="py-3 px-5 font-semibold">Code</th>
                    <th className="py-3 px-5 font-semibold">Convenience Fee</th>
                    <th className="py-3 px-5 font-semibold">Status</th>
                    <th className="py-3 px-5 font-semibold text-right">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800/60">
                  {utilities.cable.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-900/40 transition-colors">
                      <td className="py-3.5 px-5 font-medium text-slate-200">{u.name}</td>
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-400">{u.code}</td>
                      <td className="py-3.5 px-5 font-bold text-slate-100 tabular-nums">
                        {u.convenienceFeeFormatted}
                      </td>
                      <td className="py-3.5 px-5">
                        <Badge status={u.isActive ? 'ACTIVE' : 'SUSPENDED'} />
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenUtilityModal(u)}
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Edit Fee</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* ──────────────── MODAL: EDIT EXAM PIN PRICING & STOCK ─────────────────── */}
      <Modal
        isOpen={examModalOpen}
        onClose={() => setExamModalOpen(false)}
        title={`Adjust ${selectedExam?.name} Pricing & Stock`}
        description="Configure wholesale cost, customer display price, and warehouse stock inventory"
      >
        <form onSubmit={handleUpdateExamPin} className="space-y-4">
          <Input
            label="Wholesale Cost Price in Kobo (e.g. 340000 = ₦3,400.00)"
            type="number"
            min={100}
            value={examCostPriceKobo}
            onChange={(e) => setExamCostPriceKobo(Number(e.target.value))}
            required
          />

          <Input
            label="Retail Selling Price in Kobo (e.g. 360000 = ₦3,600.00)"
            type="number"
            min={100}
            value={examSellingPriceKobo}
            onChange={(e) => setExamSellingPriceKobo(Number(e.target.value))}
            required
          />

          {/* Live Margin Calculation Preview */}
          <div className="p-3.5 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Customer Pays:</span>
              <span className="font-bold text-slate-200">
                ₦{(examSellingPriceKobo / 100).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Wholesale Cost:</span>
              <span className="font-semibold text-slate-300">
                ₦{(examCostPriceKobo / 100).toFixed(2)}
              </span>
            </div>
            <div className="pt-2 border-t border-slate-700 flex justify-between items-center text-sm font-bold">
              <span className="text-emerald-300">Profit Margin per PIN:</span>
              <span className="text-emerald-400 tabular-nums">
                ₦{((examSellingPriceKobo - examCostPriceKobo) / 100).toFixed(2)}
              </span>
            </div>
          </div>

          <Input
            label="Stock Quantity Available in Inventory"
            type="number"
            min={0}
            value={examStockAvailable}
            onChange={(e) => setExamStockAvailable(Number(e.target.value))}
            required
          />

          <Input
            label="Service Description"
            value={examDescription}
            onChange={(e) => setExamDescription(e.target.value)}
            placeholder="Official examination checker e-PIN"
          />

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-medium text-slate-300">Service Availability:</span>
            <button
              type="button"
              onClick={() => setExamIsActive(!examIsActive)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                examIsActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              {examIsActive ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Available on Portal</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Disabled / Suspended</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setExamModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isUpdatingExam}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* ──────────────── MODAL: ADD NEW EXAM SERVICE ────────────────────────── */}
      <Modal
        isOpen={createExamModalOpen}
        onClose={() => setCreateExamModalOpen(false)}
        title="Add Examination Token Package"
        description="Register a new exam board e-PIN service (e.g. WAEC, NECO, NABTEB, JAMB, NBAIS, TRCN)"
      >
        <form onSubmit={handleCreateExamPin} className="space-y-4">
          <Input
            label="Exam Board Code (e.g. WAEC, NECO, JAMB)"
            value={newExamCode}
            onChange={(e) => setNewExamCode(e.target.value.toUpperCase())}
            placeholder="WAEC"
            required
          />

          <Input
            label="Display Package Name"
            value={newExamName}
            onChange={(e) => setNewExamName(e.target.value)}
            placeholder="WAEC Result Checker PIN"
            required
          />

          <Input
            label="Description"
            value={newExamDescription}
            onChange={(e) => setNewExamDescription(e.target.value)}
            placeholder="Official examination token for online result verification"
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Cost Price (Kobo)"
              type="number"
              min={100}
              value={newExamCostPriceKobo}
              onChange={(e) => setNewExamCostPriceKobo(Number(e.target.value))}
              required
            />

            <Input
              label="Selling Price (Kobo)"
              type="number"
              min={100}
              value={newExamSellingPriceKobo}
              onChange={(e) => setNewExamSellingPriceKobo(Number(e.target.value))}
              required
            />
          </div>

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs flex justify-between items-center">
            <span className="text-slate-400">Projected Margin:</span>
            <span className="font-bold text-emerald-400">
              ₦{((newExamSellingPriceKobo - newExamCostPriceKobo) / 100).toFixed(2)}
            </span>
          </div>

          <Input
            label="Initial Stock Inventory Quantity"
            type="number"
            min={0}
            value={newExamStock}
            onChange={(e) => setNewExamStock(Number(e.target.value))}
            required
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setCreateExamModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isCreatingExam}
            >
              Create Product
            </Button>
          </div>
        </form>
      </Modal>

      {/* ──────────────── MODAL: EDIT AIRTIME DISCOUNT ──────────────────────── */}
      <Modal
        isOpen={networkModalOpen}
        onClose={() => setNetworkModalOpen(false)}
        title={`Adjust ${selectedNetwork?.name} Airtime Margin`}
        description="Set the customer airtime discount in basis points (100 bps = 1.00% cashback)"
      >
        <form onSubmit={handleUpdateNetworkDiscount} className="space-y-4">
          <Input
            label="Airtime Discount in Basis Points (BPS)"
            type="number"
            min={0}
            max={2000}
            value={discountBps}
            onChange={(e) => setDiscountBps(Number(e.target.value))}
            required
          />

          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-slate-300 flex items-center justify-between">
            <span>Effective Cashback to Customer:</span>
            <span className="font-bold text-emerald-400 text-sm tabular-nums">
              {(Number(discountBps) / 100).toFixed(2)}%
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setNetworkModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isUpdatingNetwork}
            >
              Save Discount
            </Button>
          </div>
        </form>
      </Modal>

      {/* ──────────────── MODAL: EDIT DATA PLAN PRICE ───────────────────────── */}
      <Modal
        isOpen={planModalOpen}
        onClose={() => setPlanModalOpen(false)}
        title={`Edit ${selectedPlan?.name} Price`}
        description={`Set customer selling price for ${selectedPlan?.network?.name} (${selectedPlan?.validity})`}
      >
        <form onSubmit={handleUpdatePlanPrice} className="space-y-4">
          <div className="p-3 rounded-xl bg-slate-800/60 border border-slate-700 text-xs space-y-1">
            <div className="flex justify-between text-slate-400">
              <span>Wholesale Cost Price:</span>
              <span className="font-semibold text-slate-200">
                {selectedPlan?.costPriceFormatted}
              </span>
            </div>
          </div>

          <Input
            label="Selling Price in Kobo (e.g. 150000 = ₦1,500.00)"
            type="number"
            min={100}
            value={sellingPriceKobo}
            onChange={(e) => setSellingPriceKobo(Number(e.target.value))}
            required
          />

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs flex items-center justify-between">
            <span className="text-emerald-300">Customer Display Price:</span>
            <span className="font-bold text-emerald-400 text-base tabular-nums">
              ₦{(Number(sellingPriceKobo) / 100).toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-medium text-slate-300">Plan Availability:</span>
            <button
              type="button"
              onClick={() => setPlanIsActive(!planIsActive)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                planIsActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              {planIsActive ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Active & Available</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Disabled</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setPlanModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isUpdatingPlan}
            >
              Update Pricing
            </Button>
          </div>
        </form>
      </Modal>

      {/* ──────────────── MODAL: EDIT UTILITY FEE ────────────────────────────── */}
      <Modal
        isOpen={utilityModalOpen}
        onClose={() => setUtilityModalOpen(false)}
        title={`Edit ${selectedUtility?.name} Fee`}
        description="Set customer convenience fee charged for this bill payment"
      >
        <form onSubmit={handleUpdateUtilityFee} className="space-y-4">
          <Input
            label="Convenience Fee in Kobo (e.g. 10000 = ₦100.00)"
            type="number"
            min={0}
            value={utilityFeeKobo}
            onChange={(e) => setUtilityFeeKobo(Number(e.target.value))}
            required
          />

          <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20 text-xs flex items-center justify-between">
            <span className="text-purple-300">Effective Fee:</span>
            <span className="font-bold text-purple-400 text-base tabular-nums">
              ₦{(Number(utilityFeeKobo) / 100).toFixed(2)}
            </span>
          </div>

          <div className="flex items-center justify-between pt-2">
            <span className="text-xs font-medium text-slate-300">Service Status:</span>
            <button
              type="button"
              onClick={() => setUtilityIsActive(!utilityIsActive)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                utilityIsActive
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
              }`}
            >
              {utilityIsActive ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Active & Available</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Disabled</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setUtilityModalOpen(false)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isUpdatingUtility}
            >
              Save Fee
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
