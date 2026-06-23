'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { User as UserIcon, Calendar, Receipt, ShoppingBag, Trash2, Loader, MapPin, Truck } from 'lucide-react';

interface OrderItem {
  id: string;
  product: { name: string };
  quantity: number;
  price: string;
  subtotal: string;
}

interface Order {
  id: string;
  status: string;
  final_amount: string;
  created_at: string;
  items: OrderItem[];
}

interface Address {
  id: string;
  name: string;
  house_no: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      fetchProfileData();
    }
  }, [isAuthenticated, isLoading]);

  const fetchProfileData = async () => {
    try {
      const ordersRes = await api.get('/api/orders/');
      setOrders(ordersRes.data.results || ordersRes.data || []);

      const addrRes = await api.get('/api/addresses/');
      setAddresses(addrRes.data);
    } catch (err) {
      console.error('Error fetching profile data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    try {
      await api.delete(`/api/addresses/${id}/`);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      console.error('Error deleting address', err);
    }
  };

  if (loading || isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 justify-center items-center">
        <Loader className="h-10 w-10 animate-spin text-indigo-500" />
        <span className="mt-2 text-sm text-slate-400">Loading user profile...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Panel: Profile Detail card */}
          <div className="space-y-6">
            <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4 text-center">
              <div className="w-20 h-20 bg-indigo-600 rounded-full flex items-center justify-center mx-auto text-white shadow-lg">
                <UserIcon className="h-10 w-10" />
              </div>
              <div>
                <h3 className="font-extrabold text-xl text-slate-100">{user?.name}</h3>
                <p className="text-sm text-slate-500 font-mono mt-1">{user?.email}</p>
                <span className="inline-block mt-3 px-3 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-full uppercase tracking-wider">
                  {user?.role}
                </span>
              </div>
            </div>

            {/* Saved Addresses Summary */}
            <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
              <h3 className="font-bold text-lg text-slate-200 flex items-center gap-2">
                <MapPin className="h-5 w-5 text-indigo-400" /> Saved Addresses
              </h3>
              {addresses.length === 0 ? (
                <p className="text-xs text-slate-500">No saved addresses.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div key={addr.id} className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex justify-between items-start">
                      <div className="text-xs text-slate-400">
                        <p className="font-bold text-slate-200">{addr.name}</p>
                        <p className="mt-1">{addr.house_no}, {addr.city}</p>
                        <p>{addr.state} - {addr.pincode}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-slate-500 hover:text-red-400 p-1 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Orders History List */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 bg-slate-900/40 border border-slate-855 rounded-xl space-y-4">
              <h3 className="font-extrabold text-xl text-slate-200 border-b border-slate-855 pb-3 flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-indigo-400" /> Order History
              </h3>

              {orders.length === 0 ? (
                <div className="py-12 text-center text-slate-500 text-sm">
                  You haven&apos;t placed any orders yet.
                </div>
              ) : (
                <div className="space-y-6">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4"
                    >
                      {/* Order Header info */}
                      <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-855 pb-3">
                        <div>
                          <p className="text-[10px] text-slate-500 font-mono">Order ID: {order.id}</p>
                          <div className="flex items-center gap-3 text-xs text-slate-450 mt-1">
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" /> {new Date(order.created_at).toLocaleDateString()}
                            </span>
                            <span className="font-bold text-slate-350">
                              Total: ₹{parseFloat(order.final_amount).toFixed(2)}
                            </span>
                          </div>
                        </div>

                        <div>
                          <span className={`px-2.5 py-1 rounded text-xs font-semibold uppercase ${
                            order.status === 'DELIVERED'
                              ? 'bg-green-500/10 text-green-400 border border-green-500/25'
                              : 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/25'
                          }`}>
                            {order.status}
                          </span>
                        </div>
                      </div>

                      {/* Items List */}
                      <div className="space-y-2">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-slate-400">
                            <span>{item.product?.name || 'Component'} (x{item.quantity})</span>
                            <span className="font-mono text-slate-300">₹{parseFloat(item.subtotal).toFixed(2)}</span>
                          </div>
                        ))}
                      </div>

                      {/* Action buttons */}
                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-855">
                        <Link
                          href={`/track-order?orderId=${order.id}`}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 transition-all shadow"
                        >
                          <Truck className="h-3.5 w-3.5" /> Track Order
                        </Link>
                        <button
                          onClick={() => alert('GST Invoice PDF download is fully simulated. Verification complete.')}
                          className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-semibold text-slate-300 hover:text-white flex items-center gap-1.5 transition-all"
                        >
                          <Receipt className="h-3.5 w-3.5" /> Download Invoice
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          
        </div>
      </main>
    </div>
  );
}
