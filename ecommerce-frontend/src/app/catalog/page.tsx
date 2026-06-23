'use client';

import React, { useState, useEffect } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Search, SlidersHorizontal, Cpu, ShoppingCart, Check, Heart } from 'lucide-react';
import Link from 'next/link';

interface Product {
  id: string;
  sku: string;
  name: string;
  slug: string;
  short_description: string;
  price: string;
  sale_price: string | null;
  stock: number;
  brand: { name: string };
  category: { name: string };
  specifications: Record<string, string>;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

interface Brand {
  id: string;
  name: string;
}

export default function CatalogPage() {
  const { isAuthenticated } = useAuthStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);

  // Filters State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [addedItems, setAddedItems] = useState<Record<string, boolean>>({});
  const [wishlistedIds, setWishlistedIds] = useState<string[]>([]);

  // Parse URL search parameters on load / change of categories
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const searchParams = new URLSearchParams(window.location.search);
      const categoryParam = searchParams.get('category');
      const searchParam = searchParams.get('search');
      
      if (searchParam) {
        setSearchTerm(searchParam);
      }
      
      if (categoryParam && categories.length > 0) {
        const matchedCat = categories.find(
          c => c.id === categoryParam || c.slug === categoryParam || c.name.toLowerCase() === categoryParam.toLowerCase()
        );
        if (matchedCat) {
          setSelectedCategory(matchedCat.id);
        }
      }
    }
  }, [categories]);

  useEffect(() => {
    fetchFilters();
    fetchProducts();
    if (isAuthenticated) {
      fetchWishlist();
    }
  }, [selectedCategory, selectedBrand, isAuthenticated]);

  useEffect(() => {
    const handleWishlistUpdate = () => {
      if (isAuthenticated) {
        fetchWishlist();
      }
    };
    window.addEventListener('wishlist-updated', handleWishlistUpdate);
    return () => {
      window.removeEventListener('wishlist-updated', handleWishlistUpdate);
    };
  }, [isAuthenticated]);

  const fetchFilters = async () => {
    try {
      const catRes = await api.get('/api/categories/');
      const brandRes = await api.get('/api/brands/');
      setCategories(catRes.data);
      setBrands(brandRes.data);
    } catch (err) {
      console.error('Error fetching filter options', err);
    }
  };

  const fetchProducts = async () => {
    try {
      const params: Record<string, string> = {};
      if (selectedCategory) params.category = selectedCategory;
      if (selectedBrand) params.brand = selectedBrand;
      
      const res = await api.get('/api/products/', { params });
      setProducts(res.data);
    } catch (err) {
      console.error('Error fetching products', err);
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
      window.dispatchEvent(new Event('wishlist-updated'));
    } catch (err) {
      console.error('Error toggling wishlist', err);
    }
  };

  const handleAddToCart = async (productId: string) => {
    if (!isAuthenticated) {
      alert('Please log in to add items to your cart.');
      return;
    }
    try {
      await api.post('/api/cart/add/', { product_id: productId, quantity: 1 });
      setAddedItems((prev) => ({ ...prev, [productId]: true }));
      // Notify Header to update cart badge count
      window.dispatchEvent(new Event('cart-updated'));
      setTimeout(() => {
        setAddedItems((prev) => ({ ...prev, [productId]: false }));
      }, 1500);
    } catch (err) {
      console.error('Error adding to cart', err);
      alert('Failed to add item to cart.');
    }
  };

  // Local filtering for live search
  const filteredProducts = products.filter((prod) => {
    const matchesSearch =
      prod.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.short_description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStock = onlyInStock ? prod.stock > 0 : true;
    return matchesSearch && matchesStock;
  });

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between mb-8 border-b border-slate-900 pb-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white">Component Catalog</h1>
            <p className="text-slate-400 mt-1">Browse and filter high-quality hardware parts</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500 font-medium">
            <span>Showing {filteredProducts.length} Products</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Sidebar Filters */}
          <div className="space-y-6 bg-slate-900/35 border border-slate-900 rounded-xl p-6 h-fit sticky top-20">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="font-bold text-lg flex items-center gap-2 text-slate-200">
                <SlidersHorizontal className="h-4 w-4" /> Filters
              </h2>
              <button 
                onClick={() => {
                  setSelectedCategory('');
                  setSelectedBrand('');
                  setSearchTerm('');
                  setOnlyInStock(false);
                }}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
              >
                Reset All
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search specs, SKU..."
                className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-200 placeholder-slate-500 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
            </div>

            {/* Category Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Brand Select */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Brand</label>
              <select
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg py-2 px-3 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
              >
                <option value="">All Brands</option>
                {brands.map((brand) => (
                  <option key={brand.id} value={brand.id}>{brand.name}</option>
                ))}
              </select>
            </div>

            {/* Stock Switch */}
            <div className="flex items-center gap-3 pt-2">
              <input
                type="checkbox"
                id="inStockOnly"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="rounded border-slate-800 bg-slate-950 text-indigo-600 focus:ring-indigo-500 focus:ring-offset-slate-950"
              />
              <label htmlFor="inStockOnly" className="text-sm text-slate-300 select-none cursor-pointer">
                In Stock Only
              </label>
            </div>
          </div>

          {/* Product Listing */}
          <div className="lg:col-span-3">
            {filteredProducts.length === 0 ? (
              <div className="p-12 text-center bg-slate-900/10 border border-dashed border-slate-800 rounded-2xl">
                <Cpu className="h-12 w-12 text-slate-600 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-slate-300">No Products Found</h3>
                <p className="text-sm text-slate-500 mt-1">Try modifying your filter settings or search query</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredProducts.map((prod) => {
                  const isWishlisted = wishlistedIds.includes(prod.id);
                  return (
                    <div
                      key={prod.id}
                      className="bg-slate-900/30 border border-slate-800 hover:border-slate-700 rounded-xl overflow-hidden flex flex-col group transition-all"
                    >
                      <div className="h-40 bg-slate-950 flex items-center justify-center relative border-b border-slate-800/80">
                        <div className="absolute top-3 left-3 px-2 py-0.5 text-[10px] font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded z-10">
                          {prod.category.name}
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

                        <Link href={`/product/${prod.slug}`} className="w-full h-full flex flex-col items-center justify-center font-mono text-xs text-slate-500">
                          <Cpu className="h-10 w-10 text-slate-700 group-hover:text-indigo-500/30 transition-all" />
                          <span className="mt-2 text-[10px] truncate max-w-[120px]">{prod.sku}</span>
                        </Link>
                      </div>

                    <div className="p-4 flex-1 flex flex-col justify-between">
                      <div>
                        <span className="text-xs text-slate-500 font-mono">{prod.brand.name}</span>
                        <Link href={`/product/${prod.slug}`}>
                          <h3 className="font-bold text-slate-200 mt-1 hover:text-indigo-400 transition-colors text-sm line-clamp-2">
                            {prod.name}
                          </h3>
                        </Link>
                        
                        {/* Specs badges preview */}
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {Object.entries(prod.specifications).slice(0, 2).map(([key, val]) => (
                            <span key={key} className="text-[10px] bg-slate-950 border border-slate-800/80 text-slate-400 px-1.5 py-0.5 rounded font-mono">
                              {key}: {val}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-6">
                        <div className="flex flex-col">
                          <span className="text-base font-extrabold text-slate-100">
                            ₹{parseFloat(prod.price).toFixed(2)}
                          </span>
                          <span className={`text-[10px] font-medium ${prod.stock > 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {prod.stock > 0 ? `${prod.stock} In Stock` : 'Out of Stock'}
                          </span>
                        </div>
                        <button
                          onClick={() => handleAddToCart(prod.id)}
                          disabled={prod.stock <= 0}
                          className={`p-2 rounded-lg border transition-all ${
                            addedItems[prod.id]
                              ? 'bg-green-600 border-green-600 text-white'
                              : 'text-indigo-400 hover:text-white hover:bg-indigo-600 border-indigo-500/30 hover:border-indigo-600'
                          } disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          {addedItems[prod.id] ? <Check className="h-4 w-4" /> : <ShoppingCart className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                )})}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
