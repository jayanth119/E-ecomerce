'use client';

import React, { useEffect, useState } from 'react';
import Header from '@/components/Header';
import { useAuthStore } from '@/store/authStore';
import { Cpu, Zap, Activity, ShieldCheck, ArrowRight, Star, ShoppingCart, Heart } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';

// Mock Categories
const categories = [
  { name: 'Microcontrollers', count: '142 Items', icon: Cpu, color: 'from-blue-500/20 to-indigo-500/20 text-blue-400', slug: 'microcontrollers' },
  { name: 'ICs & Semiconductors', count: '512 Items', icon: Cpu, color: 'from-purple-500/20 to-pink-500/20 text-purple-400', slug: 'semiconductors' },
  { name: 'Sensors', count: '89 Items', icon: Activity, color: 'from-green-500/20 to-emerald-500/20 text-green-400', slug: 'sensors' },
  { name: 'Passives (Resistors/Capacitors)', count: '1,204 Items', icon: Zap, color: 'from-yellow-500/20 to-amber-500/20 text-yellow-400', slug: 'passives' },
];

interface Product {
  id: string;
  sku: string;
  name: string;
  slug?: string;
  price: string | number;
  category: { name: string } | string;
  brand: { name: string } | string;
  rating?: number;
  reviews?: number;
  image?: string;
}

// Mock Products Fallback
const mockProducts: Product[] = [
  {
    id: 'prod-1',
    name: 'ESP32-WROOM-32D Development Board',
    sku: 'ESP32-WROOM-32D',
    price: 349.00,
    category: 'Microcontrollers',
    brand: 'Espressif',
    rating: 4.8,
    reviews: 124,
    image: 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=500&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-2',
    name: 'Raspberry Pi 5 (8GB RAM)',
    sku: 'RPI5-8GB',
    price: 7499.00,
    category: 'Modules',
    brand: 'Raspberry Pi',
    rating: 4.9,
    reviews: 432,
    image: 'https://images.unsplash.com/photo-1602524810786-4d48d211f181?w=500&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-3',
    name: 'LM358 Dual Operational Amplifier',
    sku: 'LM358-DIP8',
    price: 12.00,
    category: 'ICs & Semiconductors',
    brand: 'Texas Instruments',
    rating: 4.7,
    reviews: 87,
    image: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=500&auto=format&fit=crop&q=60'
  },
  {
    id: 'prod-4',
    name: 'Arduino Uno R4 WiFi',
    sku: 'ARD-UNO-R4-WF',
    price: 2450.00,
    category: 'Microcontrollers',
    brand: 'Arduino',
    rating: 4.8,
    reviews: 65,
    image: 'https://images.unsplash.com/photo-1553406830-ef2513670d93?w=500&auto=format&fit=crop&q=60'
  }
];

export default function Home() {
  const { user, isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
    fetchProducts();
    if (isAuthenticated) {
      fetchWishlist();
    }
  }, [isAuthenticated]);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/api/products/');
      setFeaturedProducts((res.data.results || res.data || []).slice(0, 4));
    } catch (err) {
      console.error('Error fetching featured products', err);
    }
  };

  const fetchWishlist = async () => {
    try {
      const res = await api.get('/api/wishlist/');
      const list = res.data.products || [];
      setWishlistedIds(list.map((p: { id: string }) => p.id));
    } catch (err) {
      console.error('Error fetching wishlist', err);
    }
  };

  const handleAddToCart = async (productId: string) => {
    if (!isAuthenticated) {
      alert('Please log in to add items to your cart.');
      return;
    }
    try {
      await api.post('/api/cart/add/', { product_id: productId, quantity: 1 });
      window.dispatchEvent(new Event('cart-updated'));
      alert('Product added to cart!');
    } catch (err) {
      console.error('Error adding to cart', err);
      alert('Failed to add component to cart.');
    }
  };

  const handleToggleWishlist = async (productId: string) => {
    if (!isAuthenticated) {
      alert('Please log in to manage your wishlist.');
      return;
    }
    const isWishlisted = wishlistedIds.includes(productId);
    try {
      if (isWishlisted) {
        await api.post('/api/wishlist/remove/', { product_id: productId });
        setWishlistedIds((prev) => prev.filter((id) => id !== productId));
      } else {
        await api.post('/api/wishlist/add/', { product_id: productId });
        setWishlistedIds((prev) => [...prev, productId]);
      }
    } catch (err) {
      console.error('Error toggling wishlist', err);
    }
  };

  if (!mounted) return null;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100">
        {/* Welcome message for authenticated users */}
        {isAuthenticated && user && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
            <div className="p-4 bg-indigo-900/30 border border-indigo-500/30 rounded-xl flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-indigo-200">
                  Welcome back, {user.name}!
                </h2>
                <p className="text-sm text-slate-400">
                  Logged in as <span className="font-mono text-indigo-400">{user.email}</span>. Ready to build your next circuit?
                </p>
              </div>
              <Link
                href="/profile"
                className="text-sm text-indigo-400 hover:text-indigo-300 font-medium flex items-center gap-1"
              >
                Go to Profile <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="relative overflow-hidden py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
          {/* Decorative Gradients */}
          <div className="absolute top-0 right-0 -mt-20 -mr-20 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
            <div className="space-y-6">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
                <Zap className="h-3 w-3" /> Next-Gen Hardware Marketplace
              </span>
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight">
                Empowering Engineers with{' '}
                <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                  Quality Components
                </span>
              </h1>
              <p className="text-lg text-slate-400 max-w-lg">
                Source microcontrollers, ICs, passives, and sensors directly from trusted manufacturers. Industry-grade reliability with fast shipping.
              </p>
              <div className="flex flex-wrap gap-4 pt-2">
                <Link
                  href="/catalog"
                  className="px-6 py-3 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-lg hover:shadow-indigo-500/20 flex items-center gap-2 transition-all"
                >
                  Explore Catalog <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/bom-upload"
                  className="px-6 py-3 text-sm font-semibold text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-all"
                >
                  Upload BOM List
                </Link>
              </div>
            </div>

            <div className="relative aspect-video lg:aspect-square bg-slate-900 border border-slate-800 rounded-2xl p-8 flex items-center justify-center overflow-hidden">
              {/* Fake Microchip Visual */}
              <div className="w-48 h-48 border border-indigo-500/30 rounded-xl relative flex items-center justify-center bg-slate-950 shadow-2xl">
                <div className="absolute inset-0 bg-indigo-500/5 animate-pulse rounded-xl" />
                <Cpu className="h-24 w-24 text-indigo-400" />
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[10px] font-mono text-indigo-500 bg-slate-950 px-2 border border-indigo-500/30 rounded">PRECARE</div>
                <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 text-[10px] font-mono text-indigo-500 bg-slate-950 px-2 border border-indigo-500/30 rounded">ARM-M4</div>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-900">
          <div className="mb-8">
            <h2 className="text-3xl font-extrabold text-white">Popular Categories</h2>
            <p className="text-slate-400 mt-2">Browse components by structural groups</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={idx}
                  href={`/catalog?category=${cat.slug}`}
                  className="p-6 bg-slate-900/40 border border-slate-800 hover:border-slate-700 rounded-xl transition-all group hover:-translate-y-1 cursor-pointer block"
                >
                  <div className={`p-3 w-12 h-12 rounded-lg bg-gradient-to-r ${cat.color} flex items-center justify-center mb-4`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-100 group-hover:text-indigo-400 transition-colors">
                    {cat.name}
                  </h3>
                  <p className="text-sm text-slate-500 mt-1">{cat.count}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Products Section */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-900">
          <div className="flex justify-between items-end mb-8">
            <div>
              <h2 className="text-3xl font-extrabold text-white">Featured Products</h2>
              <p className="text-slate-400 mt-2">Top-quality picks for your hardware design</p>
            </div>
            <Link href="/catalog" className="text-sm font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(featuredProducts.length > 0 ? featuredProducts : mockProducts).map((prod) => {
              const brandName = typeof prod.brand === 'object' && prod.brand !== null ? prod.brand.name : (prod.brand || 'Generic');
              const categoryName = typeof prod.category === 'object' && prod.category !== null ? prod.category.name : (prod.category || 'Components');
              const displayPrice = typeof prod.price === 'string' ? parseFloat(prod.price) : (prod.price || 0);
              const isWishlisted = wishlistedIds.includes(prod.id);

              return (
                <div
                  key={prod.id}
                  className="bg-slate-900/30 border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden flex flex-col group transition-all"
                >
                  <div className="h-48 bg-slate-950 flex items-center justify-center relative border-b border-slate-800/80">
                    <div className="absolute top-3 left-3 px-2 py-0.5 text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded z-10">
                      {categoryName}
                    </div>

                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggleWishlist(prod.id);
                      }}
                      className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-900 border border-slate-800 text-slate-400 hover:text-red-500 transition-colors z-10"
                      title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                    >
                      <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
                    </button>

                    {/* Image Area Link */}
                    <Link href={`/product/${prod.slug || prod.id}`} className="w-full h-full flex items-center justify-center text-slate-600 font-mono text-sm relative">
                      <Cpu className="h-12 w-12 text-slate-700 group-hover:text-indigo-500/30 transition-colors" />
                      <span className="absolute bottom-2 text-center text-xs w-full px-4 text-slate-500 truncate">{prod.sku}</span>
                    </Link>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <span className="text-xs text-slate-500 font-mono">{brandName}</span>
                      <Link href={`/product/${prod.slug || prod.id}`}>
                        <h3 className="font-bold text-slate-200 mt-1 hover:text-indigo-400 transition-colors text-sm sm:text-base line-clamp-2">
                          {prod.name}
                        </h3>
                      </Link>
                      <div className="flex items-center gap-1.5 mt-2">
                        <div className="flex items-center text-amber-500">
                          <Star className="h-3.5 w-3.5 fill-current" />
                        </div>
                        <span className="text-xs font-semibold text-slate-300">{prod.rating || 4.8}</span>
                        <span className="text-xs text-slate-500">({prod.reviews || 45} reviews)</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-6">
                      <span className="text-lg font-extrabold text-slate-100">
                        ₹{displayPrice.toFixed(2)}
                      </span>
                      <button
                        onClick={() => handleAddToCart(prod.id)}
                        className="p-2 text-indigo-400 hover:text-white hover:bg-indigo-600 border border-indigo-500/30 hover:border-indigo-600 rounded-lg transition-all"
                        title="Add to Cart"
                      >
                        <ShoppingCart className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Value Proposition */}
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-900">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex gap-4 p-6 bg-slate-900/25 border border-slate-800/60 rounded-xl">
              <ShieldCheck className="h-10 w-10 text-indigo-400 shrink-0" />
              <div>
                <h3 className="font-bold text-slate-200 text-lg">Verified Authenticity</h3>
                <p className="text-sm text-slate-400 mt-1">We source components directly from registered distributors and verified manufacturers only.</p>
              </div>
            </div>
            <div className="flex gap-4 p-6 bg-slate-900/25 border border-slate-800/60 rounded-xl">
              <Cpu className="h-10 w-10 text-purple-400 shrink-0" />
              <div>
                <h3 className="font-bold text-slate-200 text-lg">Datasheet Integration</h3>
                <p className="text-sm text-slate-400 mt-1">Access detailed technical manuals, pinout schematics, and manufacturer datasheets on demand.</p>
              </div>
            </div>
            <div className="flex gap-4 p-6 bg-slate-900/25 border border-slate-800/60 rounded-xl">
              <Zap className="h-10 w-10 text-green-400 shrink-0" />
              <div>
                <h3 className="font-bold text-slate-200 text-lg">No MOQ Constraints</h3>
                <p className="text-sm text-slate-400 mt-1">Buy single pieces for prototyping, or scale to bulk orders with custom RFQs and volume discounts.</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-slate-900 border-t border-slate-800 py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-slate-500">
            &copy; 2026  Electro Platform. All rights reserved.
          </p>
          <div className="flex gap-6 text-sm text-slate-400">
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/support" className="hover:text-white transition-colors">Chat Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
