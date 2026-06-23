'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { 
  TrendingUp, ShoppingCart, Users, Layers, AlertTriangle, Loader, 
  ShieldAlert, Settings, Plus, Edit2, RefreshCw, Truck, ClipboardList
} from 'lucide-react';

interface Metrics {
  revenue: number;
  orders: number;
  customers: number;
  products: number;
  low_stock_alerts: number;
}

interface ChartItem {
  month: string;
  sales: number;
}

interface Brand {
  id: string;
  name: string;
}

interface Category {
  id: string;
  name: string;
}

interface EquipmentOption {
  id: string;
  name: string;
  price: string;
  description: string;
  is_active: boolean;
}

interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  price: string;
  stock: number;
  minimum_stock: number;
  short_description: string;
  description: string;
  brand: { id: string; name: string } | null;
  category: { id: string; name: string } | null;
  equipment_options: EquipmentOption[];
}

interface Order {
  id: string;
  status: string;
  final_amount: string;
  created_at: string;
  user_email?: string;
  address?: { name: string; phone: string; city: string };
  items: { product: { name: string }; quantity: number }[];
}

type TabType = 'overview' | 'products' | 'options' | 'orders';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [loading, setLoading] = useState(true);
  const [notAdmin, setNotAdmin] = useState(false);

  // Data states
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [chartData, setChartData] = useState<ChartItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [equipmentOptions, setEquipmentOptions] = useState<EquipmentOption[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Form states - Products
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productForm, setProductForm] = useState({
    sku: '', name: '', price: '0.00', stock: 10, minimum_stock: 5,
    short_description: '', description: '', brand_id: '', category_id: '',
    equipment_option_ids: [] as string[]
  });

  // Form states - Options
  const [isOptionFormOpen, setIsOptionFormOpen] = useState(false);
  const [editingOption, setEditingOption] = useState<EquipmentOption | null>(null);
  const [optionForm, setOptionForm] = useState({
    name: '', price: '0.00', description: '', is_active: true
  });

  useEffect(() => {
    if (!isLoading) {
      if (!isAuthenticated) {
        router.push('/login');
      } else if (user?.role !== 'SUPER_ADMIN' && user?.role !== 'ADMIN') {
        setNotAdmin(true);
        setLoading(false);
      } else {
        fetchAllAdminData();
      }
    }
  }, [isAuthenticated, isLoading, user]);

  const fetchAllAdminData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Overview Metrics
      const metricRes = await api.get('/api/admin/dashboard/');
      setMetrics(metricRes.data.metrics);
      setChartData(metricRes.data.sales_chart || []);

      // 2. Fetch Catalog Options
      const catRes = await api.get('/api/categories/');
      setCategories(catRes.data);
      const brandRes = await api.get('/api/brands/');
      setBrands(brandRes.data);

      // 3. Fetch Equipment Options
      const optRes = await api.get('/api/equipment-options/');
      setEquipmentOptions(optRes.data.results || optRes.data || []);

      // 4. Fetch Products
      const prodRes = await api.get('/api/products/');
      setProducts(prodRes.data.results || prodRes.data || []);

      // 5. Fetch Orders
      const orderRes = await api.get('/api/orders/');
      setOrders(orderRes.data.results || orderRes.data || []);
    } catch (err) {
      console.error('Error fetching admin workspace data', err);
    } finally {
      setLoading(false);
    }
  };

  // --- Products Operations ---
  const handleOpenAddProduct = () => {
    setEditingProduct(null);
    setProductForm({
      sku: '', name: '', price: '0.00', stock: 10, minimum_stock: 5,
      short_description: '', description: '', 
      brand_id: brands[0]?.id || '', category_id: categories[0]?.id || '',
      equipment_option_ids: []
    });
    setIsProductModalOpen(true);
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProductForm({
      sku: prod.sku,
      name: prod.name,
      price: prod.price,
      stock: prod.stock,
      minimum_stock: prod.minimum_stock,
      short_description: prod.short_description || '',
      description: prod.description || '',
      brand_id: prod.brand?.id || '',
      category_id: prod.category?.id || '',
      equipment_option_ids: prod.equipment_options ? prod.equipment_options.map(o => o.id) : []
    });
    setIsProductModalOpen(true);
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      sku: productForm.sku,
      name: productForm.name,
      slug: productForm.name.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, ''),
      price: parseFloat(productForm.price),
      stock: parseInt(String(productForm.stock)),
      minimum_stock: parseInt(String(productForm.minimum_stock)),
      short_description: productForm.short_description,
      description: productForm.description,
      brand_id: productForm.brand_id,
      category_id: productForm.category_id,
      equipment_options: productForm.equipment_option_ids
    };

    try {
      if (editingProduct) {
        await api.put(`/api/products/${editingProduct.id}/`, payload);
        alert('Product updated successfully!');
      } else {
        await api.post('/api/products/', payload);
        alert('Product created successfully!');
      }
      setIsProductModalOpen(false);
      fetchAllAdminData();
    } catch (err) {
      console.error('Error saving product', err);
      alert('Failed to save product. Verify unique SKU and fields.');
    }
  };

  // --- Equipment Options Operations ---
  const handleOpenAddOption = () => {
    setEditingOption(null);
    setOptionForm({ name: '', price: '0.00', description: '', is_active: true });
    setIsOptionFormOpen(true);
  };

  const handleOpenEditOption = (opt: EquipmentOption) => {
    setEditingOption(opt);
    setOptionForm({
      name: opt.name,
      price: opt.price,
      description: opt.description || '',
      is_active: opt.is_active
    });
    setIsOptionFormOpen(true);
  };

  const handleOptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: optionForm.name,
      price: parseFloat(optionForm.price),
      description: optionForm.description,
      is_active: optionForm.is_active
    };

    try {
      if (editingOption) {
        await api.put(`/api/equipment-options/${editingOption.id}/`, payload);
        alert('Equipment option updated!');
      } else {
        await api.post('/api/equipment-options/', payload);
        alert('Equipment option added!');
      }
      setIsOptionFormOpen(false);
      fetchAllAdminData();
    } catch (err) {
      console.error('Error saving option', err);
      alert('Failed to save equipment option.');
    }
  };

  // --- Order Status Operations ---
  const handleOrderStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      await api.patch(`/api/orders/${orderId}/`, { status: newStatus });
      alert(`Order status updated to ${newStatus}`);
      fetchAllAdminData();
    } catch (err) {
      console.error('Error updating order status', err);
      alert('Failed to update order status.');
    }
  };

  if (loading || isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 justify-center items-center">
        <Loader className="h-10 w-10 animate-spin text-indigo-500" />
        <span className="mt-2 text-sm text-slate-400">Loading admin console...</span>
      </div>
    );
  }

  if (notAdmin) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
        <Header />
        <div className="flex-1 flex flex-col justify-center items-center p-6 text-center max-w-md mx-auto space-y-4">
          <ShieldAlert className="h-16 w-16 text-red-500 animate-bounce" />
          <h2 className="text-2xl font-black text-white">Access Denied</h2>
          <p className="text-sm text-slate-400">
            Your account role is registered as <span className="font-mono text-indigo-400">{user?.role}</span>. You do not have permissions to access the Administration Console.
          </p>
          <button onClick={() => router.push('/')} className="px-6 py-2.5 bg-indigo-650 hover:bg-indigo-600 text-white font-semibold rounded-lg shadow-md transition-all text-sm">
            Return to Homepage
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Title Header */}
        <div className="mb-8 border-b border-slate-900 pb-4 flex flex-wrap justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tight text-white font-sans">Administration Console</h1>
            <p className="text-slate-400 mt-1">Platform management, inventory controls, and telemetry tracking</p>
          </div>
          <button 
            onClick={fetchAllAdminData}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-350 hover:text-white transition-all flex items-center gap-1 text-xs font-semibold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reload Data
          </button>
        </div>

        {/* Tab Selection Navigation */}
        <div className="flex border-b border-slate-900 gap-6 mb-8 overflow-x-auto">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'overview' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-450 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="h-4 w-4" /> Overview Telemetry
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'products' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-450 hover:text-slate-200'
            }`}
          >
            <Layers className="h-4 w-4" /> Products & Inventory
          </button>
          <button
            onClick={() => setActiveTab('options')}
            className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'options' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-450 hover:text-slate-200'
            }`}
          >
            <Settings className="h-4 w-4" /> Equipment Options
          </button>
          <button
            onClick={() => setActiveTab('orders')}
            className={`pb-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-all ${
              activeTab === 'orders' ? 'border-indigo-500 text-white' : 'border-transparent text-slate-450 hover:text-slate-200'
            }`}
          >
            <Truck className="h-4 w-4" /> Orders Management
          </button>
        </div>

        {/* TABS CONTENT */}

        {/* TAB 1: OVERVIEW METRICS */}
        {activeTab === 'overview' && (
          <div className="space-y-10">
            {/* Metrics Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              <div className="p-5 bg-slate-900/40 border border-slate-855 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total Revenue</span>
                  <p className="text-2xl font-black text-white mt-1">₹{metrics?.revenue.toFixed(2)}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-400" />
              </div>

              <div className="p-5 bg-slate-900/40 border border-slate-855 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Total Orders</span>
                  <p className="text-2xl font-black text-white mt-1">{metrics?.orders}</p>
                </div>
                <ShoppingCart className="h-8 w-8 text-indigo-400" />
              </div>

              <div className="p-5 bg-slate-900/40 border border-slate-855 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Customers</span>
                  <p className="text-2xl font-black text-white mt-1">{metrics?.customers}</p>
                </div>
                <Users className="h-8 w-8 text-purple-400" />
              </div>

              <div className="p-5 bg-slate-900/40 border border-slate-855 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Catalog size</span>
                  <p className="text-2xl font-black text-white mt-1">{metrics?.products}</p>
                </div>
                <Layers className="h-8 w-8 text-blue-400" />
              </div>

              <div className="p-5 bg-slate-900/40 border border-slate-855 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Low Stock Warning</span>
                  <p className={`text-2xl font-black mt-1 ${metrics?.low_stock_alerts && metrics.low_stock_alerts > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                    {metrics?.low_stock_alerts}
                  </p>
                </div>
                <AlertTriangle className={`h-8 w-8 ${metrics?.low_stock_alerts && metrics.low_stock_alerts > 0 ? 'text-amber-550 animate-pulse' : 'text-slate-650'}`} />
              </div>
            </div>

            {/* Growth Graph & Notifications */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
                <h3 className="font-extrabold text-lg text-slate-200 border-b border-slate-855 pb-3">Monthly Revenue Growth</h3>
                <div className="h-64 flex items-end justify-between gap-4 pt-6">
                  {chartData.map((item, idx) => {
                    const maxVal = Math.max(...chartData.map(d => d.sales));
                    const heightPct = (item.sales / maxVal) * 100;
                    return (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                        <span className="text-[10px] text-indigo-400 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                          ₹{item.sales / 1000}k
                        </span>
                        <div
                          style={{ height: `${heightPct * 0.75}%` }}
                          className="w-full bg-gradient-to-t from-indigo-650 to-purple-550 hover:from-indigo-500 hover:to-purple-400 rounded-t-lg transition-all duration-300 shadow-lg shadow-indigo-550/10"
                        />
                        <span className="text-xs text-slate-500 font-semibold">{item.month}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
                <h3 className="font-extrabold text-lg text-slate-200 border-b border-slate-855 pb-3">Inventory Notifications</h3>
                <div className="space-y-3">
                  {products.filter(p => p.stock <= p.minimum_stock).length === 0 ? (
                    <div className="p-4 bg-slate-950 border border-slate-800 rounded-lg text-center text-slate-550 text-xs">
                      All inventory components satisfy safety thresholds.
                    </div>
                  ) : (
                    products.filter(p => p.stock <= p.minimum_stock).map(p => (
                      <div key={p.id} className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start gap-2.5">
                        <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0 mt-0.5" />
                        <div className="text-xs">
                          <p className="font-bold text-slate-350">{p.sku} stock depletion</p>
                          <p className="text-slate-500 mt-0.5">Available stock is {p.stock} units. Safety threshold is set to {p.minimum_stock}.</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS CRUD */}
        {activeTab === 'products' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg text-slate-200">Catalog Inventory Management</h3>
                <p className="text-xs text-slate-500">Add, edit, or remove components from the electronic catalog</p>
              </div>
              <button 
                onClick={handleOpenAddProduct}
                className="px-4 py-2 bg-indigo-650 hover:bg-indigo-600 text-xs font-bold rounded-lg text-white flex items-center gap-1.5 transition-all shadow"
              >
                <Plus className="h-4 w-4" /> Add Component
              </button>
            </div>

            {/* Product Forms Section */}
            {isProductModalOpen && (
              <form onSubmit={handleProductSubmit} className="p-6 bg-slate-900 border border-indigo-500/20 rounded-xl space-y-4 max-w-3xl">
                <h4 className="font-bold text-base text-slate-200 border-b border-slate-800 pb-2 flex items-center gap-2">
                  <ClipboardList className="h-5 w-5 text-indigo-400" /> {editingProduct ? 'Edit Catalog Product' : 'Add New Component'}
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Part SKU Code (Unique)</label>
                    <input
                      type="text" required
                      value={productForm.sku}
                      onChange={(e) => setProductForm({...productForm, sku: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Component Name</label>
                    <input
                      type="text" required
                      value={productForm.name}
                      onChange={(e) => setProductForm({...productForm, name: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Unit Price (₹)</label>
                    <input
                      type="number" step="0.01" required
                      value={productForm.price}
                      onChange={(e) => setProductForm({...productForm, price: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Current Stock</label>
                    <input
                      type="number" required
                      value={productForm.stock}
                      onChange={(e) => setProductForm({...productForm, stock: parseInt(e.target.value) || 0})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Safety stock threshold</label>
                    <input
                      type="number" required
                      value={productForm.minimum_stock}
                      onChange={(e) => setProductForm({...productForm, minimum_stock: parseInt(e.target.value) || 0})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Brand Manufacturer</label>
                    <select
                      value={productForm.brand_id}
                      onChange={(e) => setProductForm({...productForm, brand_id: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250"
                    >
                      {brands.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-1">
                    <label className="block text-xs font-semibold text-slate-455">Product Category</label>
                    <select
                      value={productForm.category_id}
                      onChange={(e) => setProductForm({...productForm, category_id: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250"
                    >
                      {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-455">Brief Short Description</label>
                    <input
                      type="text"
                      value={productForm.short_description}
                      onChange={(e) => setProductForm({...productForm, short_description: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-455">Detailed Description</label>
                  <textarea
                    rows={3}
                    value={productForm.description}
                    onChange={(e) => setProductForm({...productForm, description: e.target.value})}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-250"
                  />
                </div>

                {/* Equipment options selector for product */}
                {equipmentOptions.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-455">Attach Equipment Options</label>
                    <div className="flex flex-wrap gap-2.5">
                      {equipmentOptions.map(opt => (
                        <label 
                          key={opt.id} 
                          className={`px-3 py-1.5 border rounded-lg text-xs cursor-pointer select-none flex items-center gap-1.5 transition-all ${
                            productForm.equipment_option_ids.includes(opt.id)
                              ? 'border-indigo-500 bg-indigo-500/10 text-indigo-300'
                              : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={productForm.equipment_option_ids.includes(opt.id)}
                            onChange={() => {
                              setProductForm(prev => {
                                const exist = prev.equipment_option_ids.includes(opt.id);
                                return {
                                  ...prev,
                                  equipment_option_ids: exist
                                    ? prev.equipment_option_ids.filter(id => id !== opt.id)
                                    : [...prev.equipment_option_ids, opt.id]
                                };
                              });
                            }}
                            className="sr-only"
                          />
                          <span>{opt.name} (+₹{parseFloat(opt.price).toFixed(2)})</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button" onClick={() => setIsProductModalOpen(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-xs rounded-lg text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-lg text-white"
                  >
                    {editingProduct ? 'Update Product' : 'Add Product'}
                  </button>
                </div>
              </form>
            )}

            {/* Products Table list */}
            <div className="overflow-x-auto bg-slate-900/30 border border-slate-855 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase font-bold tracking-wider">
                    <th className="p-4">SKU / Model</th>
                    <th className="p-4">Part Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Unit Price</th>
                    <th className="p-4">Stock</th>
                    <th className="p-4">Attached Options</th>
                    <th className="p-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map(p => (
                    <tr key={p.id} className="border-b border-slate-900 hover:bg-slate-900/10 transition-colors">
                      <td className="p-4 font-mono font-bold text-indigo-400">{p.sku}</td>
                      <td className="p-4 font-semibold text-slate-200">{p.name}</td>
                      <td className="p-4 text-slate-400">{p.category?.name || ''}</td>
                      <td className="p-4 font-mono font-bold text-slate-300">₹{parseFloat(p.price).toFixed(2)}</td>
                      <td className="p-4 font-mono">
                        <span className={`font-bold ${p.stock <= p.minimum_stock ? 'text-amber-500' : 'text-slate-300'}`}>
                          {p.stock}
                        </span>
                        <span className="text-[10px] text-slate-550 block">min: {p.minimum_stock}</span>
                      </td>
                      <td className="p-4">
                        <span className="text-slate-450">
                          {p.equipment_options ? p.equipment_options.map(o => o.name).join(', ') || 'None' : 'None'}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button
                          onClick={() => handleOpenEditProduct(p)}
                          className="p-1.5 hover:bg-slate-800 text-slate-350 hover:text-indigo-400 rounded transition-colors"
                          title="Edit details"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 3: EQUIPMENT OPTIONS CRUD */}
        {activeTab === 'options' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-bold text-lg text-slate-200">Equipment Options Configuration</h3>
                <p className="text-xs text-slate-500">Configure global customizable add-on services, packaging and certificates</p>
              </div>
              <button 
                onClick={handleOpenAddOption}
                className="px-4 py-2 bg-indigo-650 hover:bg-indigo-600 text-xs font-bold rounded-lg text-white flex items-center gap-1.5 transition-all shadow"
              >
                <Plus className="h-4 w-4" /> Add Option
              </button>
            </div>

            {/* Option Form block */}
            {isOptionFormOpen && (
              <form onSubmit={handleOptionSubmit} className="p-6 bg-slate-900 border border-indigo-500/20 rounded-xl space-y-4 max-w-xl">
                <h4 className="font-bold text-base text-slate-200 border-b border-slate-800 pb-2">
                  {editingOption ? 'Edit Equipment Option' : 'Create New Equipment Option'}
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Option Name</label>
                    <input
                      type="text" required
                      value={optionForm.name}
                      onChange={(e) => setOptionForm({...optionForm, name: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-450">Surcharge Cost (₹)</label>
                    <input
                      type="number" step="0.01" required
                      value={optionForm.price}
                      onChange={(e) => setOptionForm({...optionForm, price: e.target.value})}
                      className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-450">Service Description</label>
                  <input
                    type="text"
                    value={optionForm.description}
                    onChange={(e) => setOptionForm({...optionForm, description: e.target.value})}
                    className="w-full mt-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-250"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <input
                    type="checkbox"
                    id="optActive"
                    checked={optionForm.is_active}
                    onChange={(e) => setOptionForm({...optionForm, is_active: e.target.checked})}
                    className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="optActive" className="text-xs text-slate-350 cursor-pointer select-none">
                    Option is active and purchasable by customers
                  </label>
                </div>

                <div className="flex justify-end gap-3 pt-3">
                  <button
                    type="button" onClick={() => setIsOptionFormOpen(false)}
                    className="px-4 py-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-xs rounded-lg text-slate-400"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-lg text-white"
                  >
                    {editingOption ? 'Update Option' : 'Add Option'}
                  </button>
                </div>
              </form>
            )}

            {/* Options list grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {equipmentOptions.map(opt => (
                <div key={opt.id} className="p-5 bg-slate-900/40 border border-slate-855 rounded-xl flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-bold text-slate-100 text-sm">{opt.name}</h4>
                      <span className={`px-2 py-0.5 text-[9px] font-bold uppercase rounded ${
                        opt.is_active ? 'bg-indigo-500/10 text-indigo-400' : 'bg-slate-900 text-slate-500 border border-slate-800'
                      }`}>
                        {opt.is_active ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    {opt.description && <p className="text-xs text-slate-500 leading-relaxed">{opt.description}</p>}
                  </div>

                  <div className="border-t border-slate-900 pt-3 flex justify-between items-center">
                    <span className="font-mono text-indigo-400 font-extrabold text-sm">+₹{parseFloat(opt.price).toFixed(2)}</span>
                    <button
                      onClick={() => handleOpenEditOption(opt)}
                      className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1"
                    >
                      <Edit2 className="h-3 w-3" /> Edit Option
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS CONTROL */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div>
              <h3 className="font-bold text-lg text-slate-200 font-sans">Customer Placements & Shipping Management</h3>
              <p className="text-xs text-slate-500">Track all orders placed globally, download transaction invoices and manipulate tracking state</p>
            </div>

            {/* Orders Table */}
            <div className="overflow-x-auto bg-slate-900/30 border border-slate-855 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase font-bold tracking-wider">
                    <th className="p-4">Order ID</th>
                    <th className="p-4">Customer Email</th>
                    <th className="p-4">Date Placed</th>
                    <th className="p-4">Grand Total</th>
                    <th className="p-4">Line Items</th>
                    <th className="p-4">Tracking Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-550">No customer orders have been logged yet.</td>
                    </tr>
                  ) : (
                    orders.map(order => (
                      <tr key={order.id} className="border-b border-slate-900 hover:bg-slate-900/10 transition-colors">
                        <td className="p-4 font-mono font-bold text-indigo-400">{order.id}</td>
                        <td className="p-4 text-slate-300">{order.user_email || 'Customer Account'}</td>
                        <td className="p-4 text-slate-500">{new Date(order.created_at).toLocaleDateString()}</td>
                        <td className="p-4 font-mono font-bold text-slate-200">₹{parseFloat(order.final_amount).toFixed(2)}</td>
                        <td className="p-4 max-w-[200px] truncate text-slate-400">
                          {order.items.map(i => `${i.product?.name || 'Component'} (x${i.quantity})`).join(', ')}
                        </td>
                        <td className="p-4">
                          <select
                            value={order.status}
                            onChange={(e) => handleOrderStatusUpdate(order.id, e.target.value)}
                            className="bg-slate-950 border border-slate-800 rounded-lg py-1.5 px-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                          >
                            <option value="PENDING">Pending Approval</option>
                            <option value="CONFIRMED">Confirmed</option>
                            <option value="PACKED">Packed</option>
                            <option value="SHIPPED">Shipped (In Transit)</option>
                            <option value="DELIVERED">Delivered</option>
                            <option value="CANCELLED">Cancelled</option>
                            <option value="RETURNED">Returned</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
