'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { Heart, ShoppingCart, Trash2, Loader } from 'lucide-react';
import Link from 'next/link';

interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  price: string;
  stock: number;
  brand: { name: string };
  category: { name: string };
}

export default function WishlistPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    } else if (isAuthenticated) {
      fetchWishlist();
    }
  }, [isAuthenticated, isLoading]);

  const fetchWishlist = async () => {
    try {
      const res = await api.get('/api/wishlist/');
      setProducts(res.data.products || []);
    } catch (err) {
      console.error('Error fetching wishlist', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFromWishlist = async (productId: string) => {
    try {
      await api.post('/api/wishlist/remove/', { product_id: productId });
      setProducts((prev) => prev.filter((p) => p.id !== productId));
      // Notify other parts of the app
      window.dispatchEvent(new Event('wishlist-updated'));
    } catch (err) {
      console.error('Error removing from wishlist', err);
    }
  };

  const handleAddToCart = async (productId: string) => {
    try {
      await api.post('/api/cart/add/', { product_id: productId, quantity: 1 });
      // Notify Header to update cart count badge
      window.dispatchEvent(new Event('cart-updated'));
      alert('Product added to shopping cart!');
    } catch (err) {
      console.error('Error adding to cart', err);
      alert('Failed to add component to cart.');
    }
  };

  if (loading || isLoading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 justify-center items-center">
        <Loader className="h-10 w-10 animate-spin text-indigo-500" />
        <span className="mt-2 text-sm text-slate-400">Loading your wishlist...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Page Title */}
        <div className="mb-8 border-b border-slate-900 pb-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-white flex items-center gap-2">
            <Heart className="h-8 w-8 text-indigo-400 fill-indigo-400/20" /> Saved Wishlist
          </h1>
          <p className="text-slate-400 mt-1">Keep track of hardware components you plan to buy later</p>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-20 bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl max-w-xl mx-auto">
            <Heart className="h-12 w-12 text-slate-700 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-slate-300">Your Wishlist is Empty</h3>
            <p className="text-xs text-slate-500 mt-2">You haven&apos;t added any items to your wishlist yet.</p>
            <Link
              href="/catalog"
              className="mt-6 inline-flex px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow transition-colors"
            >
              Explore Components Catalog
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((prod) => (
              <div
                key={prod.id}
                className="bg-slate-900/30 border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden flex flex-col justify-between group transition-all p-5"
              >
                <div className="space-y-4">
                  {/* Category and SKU Badge */}
                  <div className="flex justify-between items-center text-[10px]">
                    <span className="px-2 py-0.5 font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded">
                      {prod.category?.name}
                    </span>
                    <span className="font-mono text-slate-500 font-bold">{prod.sku}</span>
                  </div>

                  {/* Product Info */}
                  <div className="space-y-1">
                    <span className="text-xs text-slate-500 font-mono">{prod.brand?.name}</span>
                    <Link href={`/product/${prod.slug}`}>
                      <h3 className="font-bold text-slate-200 hover:text-indigo-400 transition-colors text-sm sm:text-base line-clamp-2">
                        {prod.name}
                      </h3>
                    </Link>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-900 flex items-center justify-between">
                  {/* Unit price */}
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase font-semibold block">Price</span>
                    <span className="text-base font-extrabold text-slate-100 font-mono">
                      ₹{parseFloat(prod.price).toFixed(2)}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRemoveFromWishlist(prod.id)}
                      className="p-2 bg-slate-950 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
                      title="Remove from Wishlist"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleAddToCart(prod.id)}
                      disabled={prod.stock <= 0}
                      className="px-3.5 py-2 bg-indigo-650 hover:bg-indigo-600 disabled:opacity-50 text-white font-semibold rounded-lg text-xs flex items-center gap-1.5 transition-all shadow"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
