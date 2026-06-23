'use client';

import React, { useState, useEffect, use } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Cpu, ShoppingCart, Star, ArrowLeft, Download, FileText, Check, Heart } from 'lucide-react';
import Link from 'next/link';

interface Variant {
  id: string;
  sku: string;
  price: string;
  stock: number;
  specifications: Record<string, string>;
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
  short_description: string;
  description: string;
  price: string;
  stock: number;
  brand: { name: string; description: string };
  category: { name: string };
  specifications: Record<string, string>;
  variants: Variant[];
  manufacturer: string;
  country_origin: string;
  warranty: string;
  equipment_options: EquipmentOption[];
}

export default function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const { isAuthenticated } = useAuthStore();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<Variant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [added, setAdded] = useState(false);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [isWishlisted, setIsWishlisted] = useState(false);

  useEffect(() => {
    fetchProductDetails();
    setSelectedOptions([]);
  }, [slug, isAuthenticated]);

  useEffect(() => {
    const handleWishlistUpdate = () => {
      if (product && isAuthenticated) {
        checkWishlistStatus(product.id);
      }
    };
    window.addEventListener('wishlist-updated', handleWishlistUpdate);
    return () => {
      window.removeEventListener('wishlist-updated', handleWishlistUpdate);
    };
  }, [product, isAuthenticated]);

  const checkWishlistStatus = async (productId: string) => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/api/wishlist/');
      const list = res.data.products || [];
      setIsWishlisted(list.some((p: { id: string }) => p.id === productId));
    } catch (err) {
      console.error('Error checking wishlist status', err);
    }
  };

  const fetchProductDetails = async () => {
    try {
      const res = await api.get(`/api/products/?slug=${slug}`);
      if (res.data && res.data.length > 0) {
        const prod = res.data[0];
        setProduct(prod);
        // Default to first variant if exists
        if (prod.variants && prod.variants.length > 0) {
          setSelectedVariant(prod.variants[0]);
        }
        if (isAuthenticated) {
          checkWishlistStatus(prod.id);
        }
      }
    } catch (err) {
      console.error('Error fetching product details', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!isAuthenticated) {
      alert('Please log in to manage your wishlist.');
      return;
    }
    if (!product) return;
    try {
      if (isWishlisted) {
        await api.post('/api/wishlist/remove/', { product_id: product.id });
        setIsWishlisted(false);
      } else {
        await api.post('/api/wishlist/add/', { product_id: product.id });
        setIsWishlisted(true);
      }
      window.dispatchEvent(new Event('wishlist-updated'));
    } catch (err) {
      console.error('Error toggling wishlist', err);
    }
  };

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      alert('Please log in to add items to your cart.');
      return;
    }
    if (!product) return;
    try {
      const payload: { product_id: string; quantity: number; variant_id?: string; equipment_option_ids: string[] } = {
        product_id: product.id,
        quantity: quantity,
        equipment_option_ids: selectedOptions
      };
      if (selectedVariant) {
        payload.variant_id = selectedVariant.id;
      }
      await api.post('/api/cart/add/', payload);
      setAdded(true);
      // Dispatch cart updated event
      window.dispatchEvent(new Event('cart-updated'));
      setTimeout(() => setAdded(false), 2000);
    } catch (err) {
      console.error('Error adding to cart', err);
      alert('Failed to add item to cart.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100 justify-center items-center">
        <Cpu className="h-10 w-10 animate-spin text-indigo-500" />
        <span className="mt-2 text-sm text-slate-400">Loading specs...</span>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950 text-slate-100">
        <Header />
        <div className="flex-1 flex flex-col justify-center items-center">
          <h2 className="text-xl font-bold text-slate-300">Product Not Found</h2>
          <Link href="/catalog" className="text-indigo-400 hover:underline mt-2">Back to Catalog</Link>
        </div>
      </div>
    );
  }

  const optionsCost = product.equipment_options
    ? product.equipment_options
        .filter((opt) => selectedOptions.includes(opt.id))
        .reduce((sum, opt) => sum + parseFloat(opt.price), 0)
    : 0;
  const activePrice = (selectedVariant ? parseFloat(selectedVariant.price) : parseFloat(product.price)) + optionsCost;
  const activeStock = selectedVariant ? selectedVariant.stock : product.stock;
  const activeSku = selectedVariant ? selectedVariant.sku : product.sku;

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Back Link */}
        <Link href="/catalog" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white mb-8 transition-colors">
          <ArrowLeft className="h-4 w-4" /> Back to Catalog
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Left Column: Visual Presentation */}
          <div className="space-y-6">
            <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 aspect-square flex flex-col items-center justify-center relative">
              <Cpu className="h-32 w-32 text-indigo-500/80 mb-4" />
              <span className="font-mono text-xs text-slate-500">{activeSku}</span>
              <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-slate-950 border border-slate-800 text-slate-300 px-3 py-1 rounded-lg text-xs font-semibold">
                <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> 4.8 Rating
              </div>
            </div>

            {/* Technical Docs Integration */}
            <div className="p-5 bg-slate-900/25 border border-slate-800 rounded-xl flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-red-400" />
                <div>
                  <h4 className="font-bold text-sm text-slate-200">{product.name} Datasheet</h4>
                  <p className="text-xs text-slate-500">PDF manual containing pinout specifications</p>
                </div>
              </div>
              <a
                href="#"
                onClick={(e) => { e.preventDefault(); alert("PDF manual downloads are fully simulated for local verification.") }}
                className="p-2.5 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded-lg text-slate-300 hover:text-white transition-colors"
                title="Download Datasheet"
              >
                <Download className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Right Column: Info & Checkout Configurations */}
          <div className="space-y-6">
            <div>
              <span className="text-xs font-semibold text-indigo-400 uppercase tracking-widest">{product.brand.name}</span>
              <h1 className="text-3xl font-extrabold text-white mt-1">{product.name}</h1>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">{product.short_description}</p>
            </div>

            {/* Pricing Section */}
            <div className="p-6 bg-slate-900/30 border border-slate-800 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-500 uppercase font-semibold">Price per unit</span>
                <p className="text-3xl font-black text-white mt-1">₹{activePrice.toFixed(2)}</p>
              </div>
              <div className="text-right">
                <span className="text-xs text-slate-500 uppercase font-semibold">Availability</span>
                <p className={`text-sm font-bold mt-1 ${activeStock > 0 ? 'text-green-500' : 'text-red-500'}`}>
                  {activeStock > 0 ? `${activeStock} Pieces In Stock` : 'Out of Stock'}
                </p>
              </div>
            </div>

            {/* Variants Selector */}
            {product.variants && product.variants.length > 0 && (
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">Package Package Type / Mount</label>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    onClick={() => setSelectedVariant(null)}
                    className={`p-3 border rounded-xl cursor-pointer text-center transition-all ${
                      selectedVariant === null
                        ? 'border-indigo-500 bg-indigo-500/10 text-white'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <p className="text-xs font-bold uppercase">Standard Package</p>
                    <p className="text-xs font-mono mt-1">₹{parseFloat(product.price).toFixed(2)}</p>
                  </div>
                  {product.variants.map((v) => (
                    <div
                      key={v.id}
                      onClick={() => setSelectedVariant(v)}
                      className={`p-3 border rounded-xl cursor-pointer text-center transition-all ${
                        selectedVariant?.id === v.id
                          ? 'border-indigo-500 bg-indigo-500/10 text-white'
                          : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <p className="text-xs font-bold uppercase">{v.specifications["Package Type"] || v.sku}</p>
                      <p className="text-xs font-mono mt-1">₹{parseFloat(v.price).toFixed(2)}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Equipment Options Selector */}
            {product.equipment_options && product.equipment_options.length > 0 && (
              <div className="space-y-3">
                <label className="block text-sm font-bold text-slate-300">Optional Add-ons & Customizations</label>
                <div className="grid grid-cols-1 gap-2.5">
                  {product.equipment_options.map((opt) => (
                    <label
                      key={opt.id}
                      className={`p-3 border rounded-xl cursor-pointer flex items-start gap-3 transition-all ${
                        selectedOptions.includes(opt.id)
                          ? 'border-indigo-500 bg-indigo-500/5'
                          : 'border-slate-800 bg-slate-950/40 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedOptions.includes(opt.id)}
                        onChange={() => {
                          setSelectedOptions((prev) =>
                            prev.includes(opt.id)
                              ? prev.filter((id) => id !== opt.id)
                              : [...prev, opt.id]
                          );
                        }}
                        className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-950 mt-0.5"
                      />
                      <div className="flex-1 text-xs">
                        <div className="flex justify-between items-center w-full">
                          <span className="font-bold text-slate-200">{opt.name}</span>
                          <span className="font-mono text-indigo-400 font-bold shrink-0">+₹{parseFloat(opt.price).toFixed(2)}</span>
                        </div>
                        {opt.description && <p className="text-slate-550 mt-1 leading-relaxed">{opt.description}</p>}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Add to Cart Actions */}
            <div className="flex gap-4 items-end">
              <div>
                <label className="block text-sm font-bold text-slate-300 mb-2">Quantity</label>
                <select
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  className="bg-slate-950 border border-slate-800 text-slate-200 py-3 px-4 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                >
                  {[1, 2, 3, 5, 10, 25, 50].map((num) => (
                    <option key={num} value={num}>{num} pcs</option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={activeStock <= 0}
                className={`flex-1 py-3.5 px-6 font-semibold rounded-xl flex items-center justify-center gap-2 shadow-lg transition-all ${
                  added
                    ? 'bg-green-600 hover:bg-green-700 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-700 text-white hover:shadow-indigo-500/20'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {added ? <Check className="h-5 w-5" /> : <ShoppingCart className="h-5 w-5" />}
                {added ? 'Added to Cart' : 'Add component to Cart'}
              </button>

              <button
                onClick={handleToggleWishlist}
                className={`py-3.5 px-4 border rounded-xl flex items-center justify-center transition-all ${
                  isWishlisted
                    ? 'bg-red-500/10 border-red-500/30 text-red-500 hover:bg-red-500/20'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-750 text-slate-400 hover:text-white'
                }`}
                title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
              >
                <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-red-500 text-red-500' : ''}`} />
              </button>
            </div>

            {/* Specifications list */}
            <div className="border-t border-slate-900 pt-6">
              <h3 className="font-extrabold text-lg text-white mb-4">Technical Specifications</h3>
              <div className="bg-slate-900/20 border border-slate-900 rounded-xl overflow-hidden">
                <table className="w-full text-sm text-left border-collapse">
                  <tbody>
                    {Object.entries(product.specifications).map(([key, val], idx) => (
                      <tr key={key} className={idx % 2 === 0 ? 'bg-slate-950/40' : 'bg-slate-900/10'}>
                        <td className="px-4 py-3 font-semibold text-slate-400 w-1/3 border-b border-slate-900">{key}</td>
                        <td className="px-4 py-3 text-slate-200 font-mono border-b border-slate-900">{val}</td>
                      </tr>
                    ))}
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-400 border-b border-slate-900">Manufacturer</td>
                      <td className="px-4 py-3 text-slate-200 border-b border-slate-900">{product.manufacturer || 'N/A'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-400 border-b border-slate-900">Origin of Country</td>
                      <td className="px-4 py-3 text-slate-200 border-b border-slate-900">{product.country_origin || 'N/A'}</td>
                    </tr>
                    <tr>
                      <td className="px-4 py-3 font-semibold text-slate-400">Warranty</td>
                      <td className="px-4 py-3 text-slate-200">{product.warranty || 'N/A'}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Product Description */}
        <div className="border-t border-slate-900 mt-12 pt-8">
          <h3 className="font-extrabold text-xl text-white mb-4">Product Description</h3>
          <p className="text-slate-350 text-sm leading-relaxed whitespace-pre-line">{product.description}</p>
        </div>
      </main>
    </div>
  );
}
