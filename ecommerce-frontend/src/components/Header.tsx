'use client';

import React from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { ShoppingCart, Heart, User as UserIcon, LogOut, Search, Cpu } from 'lucide-react';
import { api } from '@/lib/api';

export default function Header() {
  const { user, isAuthenticated, logout } = useAuthStore();
  const [cartCount, setCartCount] = React.useState(0);

  const fetchCartCount = React.useCallback(async () => {
    if (!isAuthenticated) {
      setCartCount(0);
      return;
    }
    try {
      const res = await api.get('/api/cart/');
      const items = res.data.items || [];
      const totalQty = items.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0);
      setCartCount(totalQty);
    } catch (err) {
      console.error('Error fetching cart count', err);
    }
  }, [isAuthenticated]);

  React.useEffect(() => {
    fetchCartCount();

    const handleCartUpdate = () => {
      fetchCartCount();
    };

    window.addEventListener('cart-updated', handleCartUpdate);
    return () => {
      window.removeEventListener('cart-updated', handleCartUpdate);
    };
  }, [fetchCartCount]);

  return (
    <header className="sticky top-0 z-50 w-full bg-slate-900/80 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-xl text-indigo-400 hover:text-indigo-300 transition-colors">
          <Cpu className="h-6 w-6" />
          <span>Electric <span className="text-white">Electro</span></span>
        </Link>

        {/* Search Bar (Mock) */}
        <div className="flex-grow max-w-md hidden md:flex relative">
          <input
            type="text"
            placeholder="Search resistors, capacitors, ICs..."
            className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-indigo-500 text-slate-200 placeholder-slate-500 rounded-lg pl-10 pr-4 py-2 text-sm focus:outline-none transition-colors"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-4">
          <Link href="/wishlist" className="relative p-2 text-slate-400 hover:text-slate-200 transition-colors" title="Wishlist">
            <Heart className="h-6 w-6" />
          </Link>
          
          <Link href="/cart" className="relative p-2 text-slate-400 hover:text-slate-200 transition-colors mr-1" title="Cart">
            <ShoppingCart className="h-6 w-6" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 bg-indigo-600 text-white font-mono text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center border border-slate-900 shadow animate-pulse">
                {cartCount}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-4 border-l border-slate-800 pl-4">
              <div className="hidden lg:block text-right">
                <p className="text-sm font-medium text-slate-200">{user?.name}</p>
                <p className="text-xs text-indigo-400 font-mono capitalize">{user?.role?.toLowerCase()}</p>
              </div>
              <Link href="/profile" className="p-2 text-slate-400 hover:text-slate-200 transition-colors" title="Profile">
                <UserIcon className="h-5 w-5" />
              </Link>
              <button
                onClick={logout}
                className="p-2 text-slate-400 hover:text-red-400 transition-colors"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 border-l border-slate-800 pl-4">
              <Link
                href="/login"
                className="text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/register"
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-lg hover:shadow-indigo-500/20 transition-all duration-200"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
