'use client';

import React, { useState } from 'react';
import Header from '@/components/Header';
import { api } from '@/lib/api';
import { useAuthStore } from '@/store/authStore';
import { Upload, FileText, Check, AlertCircle, ShoppingCart, Loader, ArrowRight, RefreshCw } from 'lucide-react';
import Link from 'next/link';

interface BOMItem {
  rawLine: string;
  sku: string;
  qty: number;
  matchedProduct: {
    id: string;
    sku: string;
    name: string;
    price: string;
    stock: number;
    slug: string;
    brand: { name: string };
  } | null;
  status: 'pending' | 'matched' | 'not_found' | 'loading';
}

export default function BOMUploadPage() {
  const { isAuthenticated } = useAuthStore();
  const [inputText, setInputText] = useState('');
  const [bomItems, setBomItems] = useState<BOMItem[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Handle file import
  const parseCSVFile = (content: string) => {
    const lines = content.split('\n');
    const parsed: BOMItem[] = [];
    
    for (let line of lines) {
      line = line.trim();
      if (!line) continue;
      
      // Basic CSV splitting (supports SKU,Qty or just SKU)
      const parts = line.split(',');
      const sku = parts[0].trim();
      let qty = 1;
      if (parts[1]) {
        const parsedQty = parseInt(parts[1].trim());
        if (!isNaN(parsedQty)) qty = parsedQty;
      }
      
      if (sku) {
        parsed.push({
          rawLine: line,
          sku: sku,
          qty: qty,
          matchedProduct: null,
          status: 'pending'
        });
      }
    }
    
    setBomItems(parsed);
    setInputText(parsed.map(item => `${item.sku},${item.qty}`).join('\n'));
    setFeedbackMsg(`Successfully loaded ${parsed.length} items from CSV.`);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      parseCSVFile(text);
    };
    reader.readAsText(file);
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    const file = e.dataTransfer.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (evt) => {
        const text = evt.target?.result as string;
        parseCSVFile(text);
      };
      reader.readAsText(file);
    }
  };

  // Manual list parsing
  const handleParseInputText = () => {
    const lines = inputText.split('\n');
    const parsed: BOMItem[] = [];
    
    for (let line of lines) {
      line = line.trim();
      if (!line) continue;
      
      const parts = line.split(',');
      const sku = parts[0].trim();
      let qty = 1;
      if (parts[1]) {
        const parsedQty = parseInt(parts[1].trim());
        if (!isNaN(parsedQty)) qty = parsedQty;
      }
      
      if (sku) {
        parsed.push({
          rawLine: line,
          sku: sku,
          qty: qty,
          matchedProduct: null,
          status: 'pending'
        });
      }
    }
    
    if (parsed.length === 0) {
      alert('Please enter at least one component SKU.');
      return;
    }
    setBomItems(parsed);
    setFeedbackMsg(`Prepared ${parsed.length} items for analysis.`);
  };

  // Match items against API
  const handleResolveBOM = async () => {
    setIsProcessing(true);
    const updatedItems = [...bomItems];
    
    for (let i = 0; i < updatedItems.length; i++) {
      const item = updatedItems[i];
      updatedItems[i] = { ...item, status: 'loading' };
      setBomItems([...updatedItems]);
      
      try {
        // Query API by SKU
        const res = await api.get(`/api/products/?search=${item.sku}`);
        const results = res.data;
        
        let match = null;
        if (results && results.length > 0) {
          // Look for exact SKU match first
          match = results.find((p: { sku: string }) => p.sku.toLowerCase() === item.sku.toLowerCase()) || results[0];
        }
        
        if (match) {
          updatedItems[i] = {
            ...item,
            matchedProduct: {
              id: match.id,
              sku: match.sku,
              name: match.name,
              price: match.price,
              stock: match.stock,
              slug: match.slug,
              brand: match.brand
            },
            status: 'matched'
          };
        } else {
          updatedItems[i] = {
            ...item,
            matchedProduct: null,
            status: 'not_found'
          };
        }
      } catch (err) {
        console.error('Error matching SKU', item.sku, err);
        updatedItems[i] = {
          ...item,
          matchedProduct: null,
          status: 'not_found'
        };
      }
      setBomItems([...updatedItems]);
    }
    setIsProcessing(false);
  };

  // Bulk add matched products to cart
  const handleAddAllToCart = async () => {
    if (!isAuthenticated) {
      alert('Please log in to add items to your cart.');
      return;
    }
    
    const matched = bomItems.filter(item => item.status === 'matched' && item.matchedProduct && item.matchedProduct.stock > 0);
    if (matched.length === 0) {
      alert('No matched and in-stock components found to add.');
      return;
    }
    
    setIsAddingToCart(true);
    let addedCount = 0;
    
    try {
      for (const item of matched) {
        if (!item.matchedProduct) continue;
        await api.post('/api/cart/add/', {
          product_id: item.matchedProduct.id,
          quantity: item.qty
        });
        addedCount++;
      }
      // Notify Header of cart updates
      window.dispatchEvent(new Event('cart-updated'));
      alert(`Successfully added ${addedCount} parts to your cart!`);
    } catch (err) {
      console.error('Error adding parts to cart', err);
      alert('Some items failed to add. Please check your cart.');
    } finally {
      setIsAddingToCart(false);
    }
  };

  const totalMatchedPrice = bomItems.reduce((sum, item) => {
    if (item.status === 'matched' && item.matchedProduct) {
      return sum + parseFloat(item.matchedProduct.price) * item.qty;
    }
    return sum;
  }, 0);

  return (
    <div className="flex flex-col min-h-screen">
      <Header />

      <main className="flex-1 bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Page Title */}
        <div className="mb-8 border-b border-slate-900 pb-4">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">BOM List Upload</h1>
          <p className="text-slate-400 mt-1">Upload your Bill of Materials spreadsheet to instantly match parts and order in bulk.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left panel: file uploader and text parser */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-slate-900/40 border border-slate-855 rounded-xl p-6 space-y-4">
              <h3 className="font-bold text-lg text-slate-200">Import BOM List</h3>
              
              {/* File Drag and Drop Uploader */}
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  dragActive 
                    ? 'border-indigo-500 bg-indigo-500/5' 
                    : 'border-slate-800 hover:border-slate-700 bg-slate-950/40'
                }`}
              >
                <input
                  type="file"
                  id="bomFile"
                  accept=".csv,.txt"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <label htmlFor="bomFile" className="cursor-pointer space-y-3 block">
                  <Upload className="h-10 w-10 text-indigo-400 mx-auto animate-bounce" />
                  <div className="text-xs text-slate-400">
                    <span className="text-indigo-400 font-semibold">Click to upload</span> or drag & drop CSV or TXT file
                  </div>
                  <p className="text-[10px] text-slate-650">Expected format: <code className="bg-slate-900 px-1 py-0.5 rounded font-mono">SKU,Quantity</code> per line</p>
                </label>
              </div>

              <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-slate-900"></div>
                <span className="flex-shrink mx-4 text-slate-600 text-xs font-semibold uppercase">Or Copy-Paste</span>
                <div className="flex-grow border-t border-slate-900"></div>
              </div>

              {/* Text Input Area */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider">Manual CSV Lines</label>
                <textarea
                  rows={8}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="ESP32-WROOM-32D, 5&#10;ARD-UNO-R4-WF, 2&#10;LM358-DIP8, 25"
                  className="w-full bg-slate-950 border border-slate-800 text-slate-200 placeholder-slate-650 rounded-xl p-3 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500/30"
                />
              </div>

              <div className="flex gap-3">
                <button
                  onClick={handleParseInputText}
                  className="flex-1 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold rounded-lg text-slate-350 hover:text-white transition-all"
                >
                  Verify Format
                </button>
                <button
                  disabled={bomItems.length === 0 || isProcessing}
                  onClick={handleResolveBOM}
                  className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-xs font-bold rounded-lg text-white shadow-md hover:shadow-indigo-500/10 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                >
                  {isProcessing ? <Loader className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw className="h-3.5 w-3.5" />}
                  Resolve BOM
                </button>
              </div>

              {feedbackMsg && (
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-lg text-xs flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0" />
                  <span>{feedbackMsg}</span>
                </div>
              )}
            </div>
          </div>

          {/* Right panel: analysis list and results */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-slate-900/40 border border-slate-855 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-855 pb-3">
                <div>
                  <h3 className="font-bold text-lg text-slate-200">Matching Status Report</h3>
                  <p className="text-xs text-slate-500 mt-1">Cross-referencing manufacturer part numbers against active inventory</p>
                </div>
                {bomItems.length > 0 && (
                  <button
                    onClick={handleAddAllToCart}
                    disabled={isAddingToCart || bomItems.filter(i => i.status === 'matched').length === 0}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-bold rounded-lg text-white flex items-center gap-1.5 transition-all shadow"
                  >
                    {isAddingToCart ? <Loader className="h-3.5 w-3.5 animate-spin" /> : <ShoppingCart className="h-3.5 w-3.5" />}
                    Add Matched to Cart
                  </button>
                )}
              </div>

              {bomItems.length === 0 ? (
                <div className="py-20 text-center text-slate-500 text-sm">
                  <FileText className="h-12 w-12 text-slate-800 mx-auto mb-4" />
                  <p>No BOM elements uploaded yet.</p>
                  <p className="text-xs text-slate-600 mt-1">Import a CSV file or enter component lines to view matches.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Results list */}
                  <div className="space-y-3 max-h-[450px] overflow-y-auto pr-1">
                    {bomItems.map((item, idx) => (
                      <div 
                        key={idx} 
                        className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-sm font-bold text-slate-200">{item.sku}</span>
                            <span className="text-[10px] bg-slate-900 border border-slate-800 text-slate-400 px-1.5 py-0.5 rounded">
                              Qty: {item.qty}
                            </span>
                          </div>
                          
                          {item.status === 'matched' && item.matchedProduct && (
                            <Link href={`/product/${item.matchedProduct.slug}`}>
                              <p className="text-xs text-indigo-400 hover:underline hover:text-indigo-300 font-medium">
                                {item.matchedProduct.brand.name} - {item.matchedProduct.name}
                              </p>
                            </Link>
                          )}
                          {item.status === 'not_found' && (
                            <p className="text-xs text-red-400 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" /> No match discovered in active catalog
                            </p>
                          )}
                        </div>

                        <div>
                          {item.status === 'pending' && (
                            <span className="text-xs text-slate-500 font-semibold uppercase">Pending Resolution</span>
                          )}
                          {item.status === 'loading' && (
                            <div className="flex items-center gap-1.5 text-xs text-indigo-400 font-semibold">
                              <Loader className="h-3 w-3 animate-spin" /> Cross-referencing...
                            </div>
                          )}
                          {item.status === 'matched' && item.matchedProduct && (
                            <div className="text-right">
                              <p className="text-sm font-bold text-slate-200">
                                ₹{(parseFloat(item.matchedProduct.price) * item.qty).toFixed(2)}
                              </p>
                              <span className={`text-[10px] font-semibold ${
                                item.matchedProduct.stock >= item.qty ? 'text-green-500' : 'text-amber-500'
                              }`}>
                                {item.matchedProduct.stock >= item.qty 
                                  ? 'In Stock' 
                                  : `Short stock (Avail: ${item.matchedProduct.stock})`}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Summary Bar */}
                  {bomItems.some(i => i.status === 'matched') && (
                    <div className="p-4 bg-slate-900/50 border border-slate-855 rounded-xl flex justify-between items-center">
                      <div>
                        <span className="text-xs text-slate-500 uppercase font-semibold">Total Cost of Matched Parts</span>
                        <p className="text-xl font-black text-white mt-0.5">₹{totalMatchedPrice.toFixed(2)}</p>
                      </div>
                      <Link
                        href="/cart"
                        className="px-4 py-2 bg-slate-905 hover:bg-slate-800 border border-slate-800 rounded-lg text-xs font-bold text-slate-200 hover:text-white flex items-center gap-1 transition-all"
                      >
                        View Cart <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
