'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Cpu, Trash2, Plus, Minus, Ticket, ArrowRight, Loader } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

interface CartItem {
  id: string;
  product: { id: string; name: string; slug: string; price: string };
  variant: { id: string; sku: string; price: string; specifications: Record<string, string> } | null;
  quantity: number;
  equipment_options: { id: string; name: string; price: string }[];
}

interface Coupon {
  code: string;
  discount_type: 'PERCENTAGE' | 'FIXED';
  discount_value: string;
  min_order_value: string;
}

interface CouponErrorResponse {
  response?: {
    data?: {
      detail?: string;
    };
  };
}

export default function CartPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Coupon States
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      fetchCart();
    }
  }, [isAuthenticated, isLoading, router]);

  const fetchCart = async () => {
    try {
      const res = await api.get('/api/cart/');
      setItems(res.data.items || []);
    } catch (err) {
      console.error('Error fetching cart', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateQuantity = async (itemId: string, newQty: number) => {
    if (newQty <= 0) return;
    try {
      await api.post('/api/cart/update/', {
        id: itemId,
        quantity: newQty,
      });
      fetchCart();
    } catch (err) {
      console.error('Error updating quantity', err);
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await api.post('/api/cart/remove/', {
        id: itemId,
      });
      fetchCart();
    } catch (err) {
      console.error('Error removing item', err);
    }
  };

  const handleApplyCoupon = async () => {
    setCouponError(null);
    try {
      const res = await api.post('/api/coupons/validate/', { code: couponCode });
      setAppliedCoupon(res.data);
      localStorage.setItem('coupon_code', res.data.code);
    } catch (err) {
      const apiError = err as CouponErrorResponse;
      setCouponError(apiError.response?.data?.detail || 'Invalid coupon code');
      setAppliedCoupon(null);
      localStorage.removeItem('coupon_code');
    }
  };

  // Calculating Checkout Summaries
  const totalAmount = items.reduce((sum, item) => {
    const basePrice = item.variant ? parseFloat(item.variant.price) : parseFloat(item.product.price);
    const optionsCost = item.equipment_options
      ? item.equipment_options.reduce((optSum, opt) => optSum + parseFloat(opt.price), 0)
      : 0;
    const itemTotal = basePrice + optionsCost;
    return sum + itemTotal * item.quantity;
  }, 0);

  const taxAmount = totalAmount * 0.18; // 18% GST standard
  const shippingCost = totalAmount > 1000 || totalAmount === 0 ? 0 : 100;
  
  let discountAmount = 0;
  if (appliedCoupon) {
    if (appliedCoupon.discount_type === 'PERCENTAGE') {
      discountAmount = totalAmount * (parseFloat(appliedCoupon.discount_value) / 100);
    } else {
      discountAmount = parseFloat(appliedCoupon.discount_value);
    }
  }

  const finalAmount = totalAmount + taxAmount + shippingCost - discountAmount;

  if (loading || isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 justify-center items-center">
        <Loader className="h-10 w-10 animate-spin text-indigo-500" />
        <span className="mt-2 text-sm text-slate-400">Loading your cart...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-extrabold text-white mb-8">Shopping Cart</h1>

        {items.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl">
            <Cpu className="h-12 w-12 text-slate-700 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-slate-300">Your Cart is Empty</h3>
            <p className="text-sm text-slate-500 mt-2">You haven&apos;t added any components to your cart yet.</p>
            <Link
              href="/catalog"
              className="mt-6 inline-flex px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow transition-colors"
            >
              Browse Components
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Cart Items List */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const itemPrice = item.variant ? parseFloat(item.variant.price) : parseFloat(item.product.price);
                const itemVariantName = item.variant ? item.variant.specifications["Package Type"] || item.variant.sku : null;
                
                return (
                  <div
                    key={item.id}
                    className="p-5 bg-slate-900/40 border border-slate-850 rounded-xl flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg text-indigo-400">
                        <Cpu className="h-6 w-6" />
                      </div>
                      <div>
                        <Link href={`/product/${item.product.slug}`}>
                          <h3 className="font-bold text-slate-100 hover:text-indigo-400 transition-colors text-sm sm:text-base">
                            {item.product.name}
                          </h3>
                        </Link>
                        {itemVariantName && (
                          <span className="text-xs bg-slate-950 border border-slate-800 text-indigo-400 px-2 py-0.5 rounded font-mono mt-1 inline-block">
                            Variant: {itemVariantName}
                          </span>
                        )}
                        {item.equipment_options && item.equipment_options.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {item.equipment_options.map((opt) => (
                              <span key={opt.id} className="text-[10px] bg-slate-950 border border-slate-800/80 text-indigo-400 px-1.5 py-0.5 rounded font-medium">
                                {opt.name} (+₹{parseFloat(opt.price).toFixed(2)})
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-slate-500 mt-1">₹{itemPrice.toFixed(2)} each</p>
                      </div>
                    </div>

                    {/* Quantity Controls & Delete */}
                    <div className="flex items-center gap-6">
                      <div className="flex items-center border border-slate-800 bg-slate-950 rounded-lg overflow-hidden">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                          className="p-2 text-slate-400 hover:text-white transition-colors"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="px-3 text-sm font-semibold text-slate-200">{item.quantity}</span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                          className="p-2 text-slate-400 hover:text-white transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right min-w-[80px]">
                        <p className="text-sm font-extrabold text-slate-200">
                          ₹{((itemPrice + (item.equipment_options ? item.equipment_options.reduce((s, o) => s + parseFloat(o.price), 0) : 0)) * item.quantity).toFixed(2)}
                        </p>
                      </div>

                      <button
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-2 text-slate-500 hover:text-red-400 transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bill Summary Card */}
            <div className="space-y-6">
              <div className="p-6 bg-slate-900/40 border border-slate-850 rounded-xl space-y-4">
                <h3 className="font-extrabold text-lg text-slate-100 border-b border-slate-850 pb-3">Bill Summary</h3>
                
                <div className="space-y-2 text-sm text-slate-400">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="text-slate-200 font-mono">₹{totalAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estimated GST (18%)</span>
                    <span className="text-slate-200 font-mono">₹{taxAmount.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Shipping Charges</span>
                    <span className="text-slate-200 font-mono">{shippingCost === 0 ? 'FREE' : `₹${shippingCost.toFixed(2)}`}</span>
                  </div>
                  {appliedCoupon && (
                    <div className="flex justify-between text-green-400">
                      <span>Discount ({appliedCoupon.code})</span>
                      <span className="font-mono">-₹{discountAmount.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-855 pt-3 flex justify-between font-bold text-slate-200">
                  <span>Grand Total</span>
                  <span className="text-lg text-white font-mono">₹{finalAmount.toFixed(2)}</span>
                </div>

                <Link
                  href="/checkout"
                  className="w-full mt-4 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold rounded-lg shadow-lg flex items-center justify-center gap-1.5 transition-all text-sm"
                >
                  Proceed to Checkout <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Coupon Codes Input */}
              <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-3">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-widest">Apply Promo Code</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="ELECTRO10"
                    className="flex-1 bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-600 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 font-mono"
                  />
                  <button
                    onClick={handleApplyCoupon}
                    className="px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-lg text-sm text-slate-350 hover:text-white flex items-center gap-1.5 transition-all font-semibold"
                  >
                    <Ticket className="h-4 w-4" /> Apply
                  </button>
                </div>
                {couponError && <p className="text-xs text-red-400">{couponError}</p>}
                {appliedCoupon && <p className="text-xs text-green-400 font-medium">Coupon applied successfully!</p>}
                <div className="text-[10px] text-slate-500">
                  Tip: Use <span className="font-mono text-indigo-400">ELECTRO10</span> for 10% off or <span className="font-mono text-indigo-400">FREE50</span> for ₹50 off.
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
