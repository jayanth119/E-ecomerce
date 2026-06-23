'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { MapPin, Plus, Loader, CreditCard, ShoppingBag, ShieldCheck } from 'lucide-react';

interface Address {
  id: string;
  name: string;
  phone: string;
  house_no: string;
  city: string;
  state: string;
  pincode: string;
  address_type: string;
}

interface CartItem {
  id: string;
  product: { name: string; price: string };
  variant: { price: string; specifications: Record<string, string> } | null;
  quantity: number;
  equipment_options: { name: string; price: string }[];
}

export default function CheckoutPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'STRIPE' | 'RAZORPAY'>('COD');
  const [loading, setLoading] = useState(true);
  const [ordering, setOrdering] = useState(false);

  // New Address Form State
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [addrForm, setAddrForm] = useState({
    name: '', phone: '', house_no: '', city: '', state: '', pincode: '560001', country: 'India', address_type: 'HOME'
  });

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      fetchCheckoutData();
    }
  }, [isAuthenticated, isLoading]);

  const fetchCheckoutData = async () => {
    try {
      const cartRes = await api.get('/api/cart/');
      setCartItems(cartRes.data.items || []);

      const addrRes = await api.get('/api/addresses/');
      setAddresses(addrRes.data);
      if (addrRes.data.length > 0) {
        setSelectedAddress(addrRes.data[0].id);
      }
    } catch (err) {
      console.error('Error fetching checkout data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/api/addresses/', addrForm);
      setAddresses((prev) => [...prev, res.data]);
      setSelectedAddress(res.data.id);
      setShowAddressForm(false);
      // Reset form
      setAddrForm({
        name: '', phone: '', house_no: '', city: '', state: '', pincode: '560001', country: 'India', address_type: 'HOME'
      });
    } catch (err) {
      console.error('Error creating address', err);
      alert('Failed to add address. Check the fields.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      alert('Please select or add a shipping address.');
      return;
    }
    setOrdering(true);
    try {
      const couponCode = localStorage.getItem('coupon_code') || null;
      await api.post('/api/orders/', {
        address_id: selectedAddress,
        payment_method: paymentMethod,
        coupon_code: couponCode
      });
      // Clear coupon from localStorage
      localStorage.removeItem('coupon_code');
      alert('Order placed successfully!');
      router.push('/profile');
    } catch (err) {
      console.error('Error placing order', err);
      alert('Failed to place order. Try again.');
    } finally {
      setOrdering(false);
    }
  };

  // Bill Calculations
  const totalAmount = cartItems.reduce((sum, item) => {
    const price = item.variant ? parseFloat(item.variant.price) : parseFloat(item.product.price);
    const optionsCost = item.equipment_options
      ? item.equipment_options.reduce((optSum, opt) => optSum + parseFloat(opt.price), 0)
      : 0;
    return sum + (price + optionsCost) * item.quantity;
  }, 0);

  const taxAmount = totalAmount * 0.18;
  const shippingCost = totalAmount > 1000 || totalAmount === 0 ? 0 : 100;
  
  // Coupon deduction preview
  const [couponVal, setCouponVal] = useState<number>(0);
  useEffect(() => {
    const fetchCouponVal = async () => {
      const code = localStorage.getItem('coupon_code');
      if (code) {
        try {
          const res = await api.post('/api/coupons/validate/', { code });
          if (res.data.discount_type === 'PERCENTAGE') {
            setCouponVal(totalAmount * (parseFloat(res.data.discount_value) / 100));
          } else {
            setCouponVal(parseFloat(res.data.discount_value));
          }
        } catch {
          setCouponVal(0);
        }
      }
    };
    fetchCouponVal();
  }, [totalAmount]);

  const finalAmount = totalAmount + taxAmount + shippingCost - couponVal;

  if (loading || isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 justify-center items-center">
        <Loader className="h-10 w-10 animate-spin text-indigo-500" />
        <span className="mt-2 text-sm text-slate-400">Preparing checkout...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <h1 className="text-3xl font-extrabold text-white mb-8">Checkout Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Columns: Address & Payments */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Address Selection Section */}
            <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-855 pb-3">
                <h3 className="font-extrabold text-lg text-slate-200 flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-indigo-400" /> Shipping Address
                </h3>
                <button
                  onClick={() => setShowAddressForm(!showAddressForm)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
                >
                  <Plus className="h-3 w-3" /> Add New Address
                </button>
              </div>

              {showAddressForm && (
                <form onSubmit={handleCreateAddress} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400">Recipient Name</label>
                      <input
                        type="text" required
                        value={addrForm.name}
                        onChange={(e) => setAddrForm({...addrForm, name: e.target.value})}
                        className="w-full mt-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400">Recipient Phone</label>
                      <input
                        type="text" required
                        value={addrForm.phone}
                        onChange={(e) => setAddrForm({...addrForm, phone: e.target.value})}
                        className="w-full mt-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm text-slate-200"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-400">House No, Apartment, Street</label>
                    <input
                      type="text" required
                      value={addrForm.house_no}
                      onChange={(e) => setAddrForm({...addrForm, house_no: e.target.value})}
                      className="w-full mt-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm text-slate-200"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-400">City</label>
                      <input
                        type="text" required
                        value={addrForm.city}
                        onChange={(e) => setAddrForm({...addrForm, city: e.target.value})}
                        className="w-full mt-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400">State</label>
                      <input
                        type="text" required
                        value={addrForm.state}
                        onChange={(e) => setAddrForm({...addrForm, state: e.target.value})}
                        className="w-full mt-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400">Pincode</label>
                      <input
                        type="text" required
                        value={addrForm.pincode}
                        onChange={(e) => setAddrForm({...addrForm, pincode: e.target.value})}
                        className="w-full mt-1 bg-slate-900 border border-slate-800 rounded px-3 py-1.5 text-sm text-slate-200"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowAddressForm(false)}
                      className="px-4 py-1.5 bg-slate-900 hover:bg-slate-800 rounded text-xs text-slate-400"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded text-xs font-semibold text-white"
                    >
                      Save Address
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <p className="text-sm text-slate-500">No saved addresses found. Please add one above.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <label
                      key={addr.id}
                      className={`flex gap-3 p-4 border rounded-xl cursor-pointer transition-all ${
                        selectedAddress === addr.id
                          ? 'border-indigo-500 bg-indigo-500/5'
                          : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="radio"
                        name="address_select"
                        checked={selectedAddress === addr.id}
                        onChange={() => setSelectedAddress(addr.id)}
                        className="mt-1 text-indigo-600 focus:ring-indigo-500"
                      />
                      <div className="text-sm">
                        <p className="font-bold text-slate-200">{addr.name} ({addr.address_type})</p>
                        <p className="text-slate-400 mt-1">{addr.house_no}, {addr.city}, {addr.state} - {addr.pincode}</p>
                        <p className="text-slate-500 text-xs mt-1">Phone: {addr.phone}</p>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
              <h3 className="font-extrabold text-lg text-slate-200 flex items-center gap-2 border-b border-slate-855 pb-3">
                <CreditCard className="h-5 w-5 text-indigo-400" /> Payment Method
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className={`p-4 border rounded-xl cursor-pointer flex flex-col items-center justify-center text-center transition-all ${
                  paymentMethod === 'COD' ? 'border-indigo-500 bg-indigo-500/5 text-white' : 'border-slate-800 bg-slate-950 text-slate-400'
                }`}>
                  <input type="radio" name="pay_select" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="sr-only" />
                  <span className="text-xs font-bold uppercase">Cash on Delivery</span>
                  <span className="text-[10px] text-slate-500 mt-1">Pay with cash at door</span>
                </label>

                <label className={`p-4 border rounded-xl cursor-pointer flex flex-col items-center justify-center text-center transition-all ${
                  paymentMethod === 'STRIPE' ? 'border-indigo-500 bg-indigo-500/5 text-white' : 'border-slate-800 bg-slate-950 text-slate-400'
                }`}>
                  <input type="radio" name="pay_select" checked={paymentMethod === 'STRIPE'} onChange={() => setPaymentMethod('STRIPE')} className="sr-only" />
                  <span className="text-xs font-bold uppercase">Stripe Online</span>
                  <span className="text-[10px] text-slate-500 mt-1">Simulated Credit Card</span>
                </label>

                <label className={`p-4 border rounded-xl cursor-pointer flex flex-col items-center justify-center text-center transition-all ${
                  paymentMethod === 'RAZORPAY' ? 'border-indigo-500 bg-indigo-500/5 text-white' : 'border-slate-800 bg-slate-950 text-slate-400'
                }`}>
                  <input type="radio" name="pay_select" checked={paymentMethod === 'RAZORPAY'} onChange={() => setPaymentMethod('RAZORPAY')} className="sr-only" />
                  <span className="text-xs font-bold uppercase">Razorpay / UPI</span>
                  <span className="text-[10px] text-slate-500 mt-1">UPI, Netbanking</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Order Review & Placement */}
          <div className="space-y-6">
            <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
              <h3 className="font-extrabold text-lg text-slate-100 border-b border-slate-855 pb-3 flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-indigo-400" /> Order Review
              </h3>

              <div className="max-h-48 overflow-y-auto space-y-3 border-b border-slate-855 pb-3">
                {cartItems.map((item, idx) => {
                  const price = item.variant ? parseFloat(item.variant.price) : parseFloat(item.product.price);
                  const optionsCost = item.equipment_options
                    ? item.equipment_options.reduce((s, o) => s + parseFloat(o.price), 0)
                    : 0;
                  const itemTotalPrice = price + optionsCost;
                  
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs text-slate-400">
                        <span className="truncate max-w-[200px] font-bold text-slate-350">{item.product.name} x {item.quantity}</span>
                        <span className="font-mono text-slate-300">₹{(itemTotalPrice * item.quantity).toFixed(2)}</span>
                      </div>
                      {item.equipment_options && item.equipment_options.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {item.equipment_options.map((opt, oIdx) => (
                            <span key={oIdx} className="text-[9px] text-indigo-400 bg-slate-950 px-1 py-0.5 rounded border border-slate-800">
                              {opt.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="space-y-2 text-sm text-slate-400 border-b border-slate-855 pb-3">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="text-slate-200 font-mono">₹{totalAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (18%)</span>
                  <span className="text-slate-200 font-mono">₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Shipping Cost</span>
                  <span className="text-slate-200 font-mono">{shippingCost === 0 ? 'FREE' : `₹${shippingCost.toFixed(2)}`}</span>
                </div>
                {couponVal > 0 && (
                  <div className="flex justify-between text-green-400">
                    <span>Coupon Discount</span>
                    <span className="font-mono">-₹{couponVal.toFixed(2)}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between font-bold text-slate-200 pb-2">
                <span>Grand Total</span>
                <span className="text-lg text-white font-mono">₹{finalAmount.toFixed(2)}</span>
              </div>

              <button
                onClick={handlePlaceOrder}
                disabled={ordering || cartItems.length === 0}
                className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 text-white font-semibold rounded-lg shadow-lg flex items-center justify-center gap-1.5 transition-all text-sm disabled:opacity-50"
              >
                {ordering ? 'Placing Order...' : 'Place Order'}
              </button>
            </div>

            <div className="p-4 bg-slate-900/10 border border-slate-855 rounded-xl flex items-center gap-3">
              <ShieldCheck className="h-8 w-8 text-indigo-400 shrink-0" />
              <p className="text-[10px] text-slate-500">
                Your order is secured by state-of-the-art tokenized verification. In simulated modes, payments resolve instantly.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
