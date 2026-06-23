'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { Search, Loader, ShieldAlert, CheckCircle, Package, Truck, Home, Calendar, MapPin, Receipt, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

interface OrderItem {
  id: string;
  product: { name: string; sku: string };
  variant: { sku: string; specifications: Record<string, string> } | null;
  equipment_options: { name: string; price: string }[];
  quantity: number;
  price: string;
  subtotal: string;
}

interface Order {
  id: string;
  status: string;
  created_at: string;
  total_amount: string;
  tax_amount: string;
  shipping_cost: string;
  discount_amount: string;
  final_amount: string;
  address: {
    name: string;
    phone: string;
    house_no: string;
    city: string;
    state: string;
    pincode: string;
  } | null;
  items: OrderItem[];
}

export default function TrackOrderPage() {
  const [orderIdInput, setOrderIdInput] = useState('');
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Auto-track if orderId is in URL query parameters
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const orderIdParam = searchParams.get('orderId') || searchParams.get('id');
      if (orderIdParam) {
        setOrderIdInput(orderIdParam);
        fetchOrderTracking(orderIdParam);
      }
    }
  }, []);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderIdInput.trim()) return;
    fetchOrderTracking(orderIdInput.trim());
  };

  const fetchOrderTracking = async (id: string) => {
    setLoading(true);
    setErrorMsg('');
    setOrder(null);
    try {
      const res = await api.get(`/api/orders/${id}/`);
      setOrder(res.data);
    } catch (err) {
      console.error('Error tracking order', err);
      const axiosError = err as { response?: { status?: number } };
      setErrorMsg(
        axiosError.response?.status === 404
          ? 'Order not found. Please double-check the Order ID.'
          : 'Failed to retrieve order status. Make sure you are logged in.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Determine timeline progress state
  const getTimelineStatus = () => {
    if (!order) return { step: 0, text: '' };
    
    switch (order.status) {
      case 'PENDING':
      case 'CONFIRMED':
        return { step: 1, text: 'Order has been placed and confirmed.' };
      case 'PACKED':
        return { step: 2, text: 'Your package has been prepared and packed.' };
      case 'SHIPPED':
        return { step: 3, text: 'Your package is in transit with our logistics partner.' };
      case 'DELIVERED':
        return { step: 4, text: 'Order delivered successfully.' };
      case 'CANCELLED':
        return { step: -1, text: 'This order was cancelled.' };
      default:
        return { step: 1, text: order.status };
    }
  };

  const timeline = getTimelineStatus();

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Back navigation */}
        <Link href="/profile" className="inline-flex items-center gap-1.5 text-sm text-slate-450 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Go to Profile
        </Link>

        {/* Page Title */}
        <div className="mb-8 border-b border-slate-900 pb-4 flex flex-wrap justify-between items-end gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Track Order</h1>
            <p className="text-slate-400 mt-1">Get real-time tracking information on your hardware components.</p>
          </div>
          
          {/* Direct Search Bar */}
          <form onSubmit={handleTrackSubmit} className="flex gap-2 max-w-md w-full">
            <div className="relative flex-1">
              <input
                type="text"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                placeholder="Enter Order UUID..."
                className="w-full bg-slate-900 border border-slate-800 text-slate-200 placeholder-slate-500 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-550" />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold rounded-lg text-white transition-all shadow"
            >
              Track
            </button>
          </form>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="flex flex-col justify-center items-center py-20">
            <Loader className="h-10 w-10 animate-spin text-indigo-500" />
            <span className="mt-2 text-sm text-slate-450">Retrieving tracking records...</span>
          </div>
        )}

        {/* Error Alert */}
        {errorMsg && !loading && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl flex items-start gap-3 max-w-2xl mx-auto my-10">
            <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-bold text-sm">Tracking Query Failed</h4>
              <p className="text-xs mt-1">{errorMsg}</p>
            </div>
          </div>
        )}

        {/* No active tracking input detail */}
        {!order && !loading && !errorMsg && (
          <div className="text-center py-20 bg-slate-900/10 border border-dashed border-slate-855 rounded-2xl max-w-xl mx-auto">
            <Truck className="h-12 w-12 text-slate-700 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-350">Order Tracker Idle</h3>
            <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto">Enter your Order ID (available in your profile under order details) in the search bar above to fetch shipment status.</p>
          </div>
        )}

        {/* Tracking Details Render */}
        {order && !loading && (
          <div className="space-y-8 max-w-5xl mx-auto">
            
            {/* Timeline Progress Tracker */}
            <div className="p-8 bg-slate-900/40 border border-slate-855 rounded-2xl space-y-6">
              <h3 className="font-bold text-lg text-slate-200 border-b border-slate-855 pb-3">Shipment Progress</h3>
              
              {timeline.step === -1 ? (
                <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-sm font-semibold flex items-center gap-2">
                  <ShieldAlert className="h-5 w-5" />
                  <span>This order was Cancelled. In case this is a mistake, please reach support.</span>
                </div>
              ) : (
                <div className="space-y-8">
                  {/* Status update paragraph */}
                  <p className="text-sm text-indigo-300 bg-indigo-500/5 border border-indigo-500/10 p-3 rounded-lg flex items-center gap-2">
                    <Package className="h-4 w-4 text-indigo-400" />
                    <span>{timeline.text}</span>
                  </p>

                  {/* Horizontal Timeline Steps */}
                  <div className="grid grid-cols-4 relative pt-4">
                    {/* Progress bar line */}
                    <div className="absolute top-8 left-[12.5%] right-[12.5%] h-0.5 bg-slate-800 z-0">
                      <div 
                        className="h-full bg-indigo-500 transition-all duration-500" 
                        style={{ width: `${Math.max(0, (timeline.step - 1) * 33.3)}%` }}
                      />
                    </div>

                    {/* Step 1: Confirmed */}
                    <div className="flex flex-col items-center relative z-10 text-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                        timeline.step >= 1 
                          ? 'bg-indigo-650 border-indigo-500 text-white' 
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}>
                        <CheckCircle className="h-5 w-5" />
                      </div>
                      <span className={`text-xs font-bold mt-2 ${timeline.step >= 1 ? 'text-indigo-400' : 'text-slate-550'}`}>Confirmed</span>
                      <span className="text-[9px] text-slate-550 mt-0.5">Order Placed</span>
                    </div>

                    {/* Step 2: Packed */}
                    <div className="flex flex-col items-center relative z-10 text-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                        timeline.step >= 2 
                          ? 'bg-indigo-650 border-indigo-500 text-white' 
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}>
                        <Package className="h-5 w-5" />
                      </div>
                      <span className={`text-xs font-bold mt-2 ${timeline.step >= 2 ? 'text-indigo-400' : 'text-slate-550'}`}>Packed</span>
                      <span className="text-[9px] text-slate-550 mt-0.5">Ready for Pickup</span>
                    </div>

                    {/* Step 3: Shipped */}
                    <div className="flex flex-col items-center relative z-10 text-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                        timeline.step >= 3 
                          ? 'bg-indigo-650 border-indigo-500 text-white' 
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}>
                        <Truck className="h-5 w-5" />
                      </div>
                      <span className={`text-xs font-bold mt-2 ${timeline.step >= 3 ? 'text-indigo-400' : 'text-slate-550'}`}>In Transit</span>
                      <span className="text-[9px] text-slate-550 mt-0.5">On the Way</span>
                    </div>

                    {/* Step 4: Delivered */}
                    <div className="flex flex-col items-center relative z-10 text-center">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all ${
                        timeline.step >= 4 
                          ? 'bg-green-600 border-green-500 text-white' 
                          : 'bg-slate-950 border-slate-800 text-slate-500'
                      }`}>
                        <Home className="h-5 w-5" />
                      </div>
                      <span className={`text-xs font-bold mt-2 ${timeline.step >= 4 ? 'text-green-400' : 'text-slate-550'}`}>Delivered</span>
                      <span className="text-[9px] text-slate-550 mt-0.5">At Destination</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Grid of Order Info */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {/* Items Summary list */}
              <div className="md:col-span-2 p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
                <h3 className="font-bold text-lg text-slate-200 border-b border-slate-855 pb-3">Line Items</h3>
                <div className="space-y-3">
                  {order.items.map((item) => (
                    <div key={item.id} className="p-3 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <p className="text-sm font-bold text-slate-200">{item.product?.name || 'Component'}</p>
                          <p className="text-[10px] text-slate-500 font-mono">SKU: {item.product?.sku || item.variant?.sku}</p>
                          {item.variant && (
                            <span className="text-[10px] text-indigo-400 font-mono mt-0.5 block">
                              Variant: {item.variant.sku}
                            </span>
                          )}
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-slate-200">₹{parseFloat(item.subtotal).toFixed(2)}</p>
                          <p className="text-xs text-slate-500 mt-0.5">₹{parseFloat(item.price).toFixed(2)} x {item.quantity}</p>
                        </div>
                      </div>
                      
                      {/* Equipment Options */}
                      {item.equipment_options && item.equipment_options.length > 0 && (
                        <div className="border-t border-slate-900 pt-2 flex flex-wrap gap-1.5">
                          {item.equipment_options.map((opt, idx) => (
                            <span key={idx} className="text-[9px] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-2 py-0.5 rounded font-medium">
                              {opt.name} (+₹{parseFloat(opt.price).toFixed(2)})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Sidebar Info Card: Address & Bill */}
              <div className="space-y-6">
                {/* Shipping Details */}
                <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-3">
                  <h3 className="font-bold text-sm text-slate-250 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="h-4.5 w-4.5 text-indigo-400" /> Shipping Info
                  </h3>
                  {order.address ? (
                    <div className="text-xs text-slate-400 space-y-1">
                      <p className="font-bold text-slate-200">{order.address.name}</p>
                      <p>{order.address.house_no}</p>
                      <p>{order.address.city}, {order.address.state} - {order.address.pincode}</p>
                      <p className="font-mono mt-2">Phone: {order.address.phone}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">No address recorded.</p>
                  )}
                </div>

                {/* Bill Breakdown */}
                <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-3">
                  <h3 className="font-bold text-sm text-slate-250 uppercase tracking-wider flex items-center gap-1.5">
                    <Receipt className="h-4.5 w-4.5 text-indigo-400" /> Bill Summary
                  </h3>
                  <div className="space-y-2 text-xs text-slate-400">
                    <div className="flex justify-between">
                      <span>Items subtotal</span>
                      <span className="font-mono text-slate-200">₹{parseFloat(order.total_amount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Estimated GST (18%)</span>
                      <span className="font-mono text-slate-200">₹{parseFloat(order.tax_amount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Shipping Fee</span>
                      <span className="font-mono text-slate-200">
                        {parseFloat(order.shipping_cost) === 0 ? 'FREE' : `₹${parseFloat(order.shipping_cost).toFixed(2)}`}
                      </span>
                    </div>
                    {parseFloat(order.discount_amount) > 0 && (
                      <div className="flex justify-between text-green-400">
                        <span>Discount Applied</span>
                        <span className="font-mono">-₹{parseFloat(order.discount_amount).toFixed(2)}</span>
                      </div>
                    )}
                    <div className="border-t border-slate-800 pt-2 flex justify-between font-bold text-slate-200 text-sm">
                      <span>Grand Total</span>
                      <span className="font-mono text-white">₹{parseFloat(order.final_amount).toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Telemetry metadata */}
                <div className="p-4 bg-slate-950 border border-slate-900 rounded-xl space-y-2 text-[10px] text-slate-500 font-mono">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Placed: {new Date(order.created_at).toLocaleString()}</span>
                  </div>
                  <div>
                    <span>Order UUID: {order.id}</span>
                  </div>
                  <div>
                    <span>Logistics Partner:  Express Courier</span>
                  </div>
                  <div>
                    <span>AWB Number: PR-{order.id.slice(0, 8).toUpperCase()}-IN</span>
                  </div>
                </div>

              </div>
            </div>
            
          </div>
        )}
      </main>
    </div>
  );
}
