/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React, { useState, useRef } from 'react';
import { Wallpaper } from '../types';
import { X, Download, Heart, Share2, Wand2, Smartphone, Loader2, Check, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { registerPlugin } from '@capacitor/core';

// Declare custom local Capacitor plugin
const WallpaperPlugin = registerPlugin<{
  setWallpaper: (options: { base64: string; location?: 'home' | 'lock' | 'both' }) => Promise<{ success: boolean }>;
}>('Wallpaper');

interface ImageModalProps {
  wallpaper: Wallpaper | null;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
}

const overlayVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.2 } },
    exit: { opacity: 0, transition: { duration: 0.2, delay: 0.1 } }
};

const modalVariants: Variants = {
    hidden: { opacity: 0, scale: 0.9, y: 20 },
    visible: { 
        opacity: 1, 
        scale: 1, 
        y: 0,
        transition: { 
            type: "spring", 
            damping: 25, 
            stiffness: 300,
            mass: 0.8,
            delay: 0.05
        }
    },
    exit: { 
        opacity: 0, 
        scale: 0.95, 
        y: 20,
        transition: { duration: 0.2 } 
    }
};

const fetchBlobWithFallbacks = async (url: string): Promise<Blob> => {
  // Try direct fetch first
  try {
    const response = await fetch(url);
    if (response.ok) {
      const blob = await response.blob();
      if (blob.size > 0) return blob;
    }
  } catch (err) {
    console.warn("Direct fetch failed, trying proxies...", err);
  }

  // List of proxies to try
  const proxies = [
    // 1. Google Content Proxy (optimized for images, fast, handles caching and CORS well)
    `https://images1-focus-opensocial.googleusercontent.com/gadgets/proxy?container=focus&refresh=2592000&url=${encodeURIComponent(url)}`,
    // 2. corsproxy.io (using the correct format: ?https://...)
    `https://corsproxy.io/?${encodeURIComponent(url)}`,
    // 3. AllOrigins raw proxy
    `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
    // 4. Codetabs proxy
    `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
  ];

  for (const proxyUrl of proxies) {
    try {
      console.log(`Trying proxy: ${proxyUrl}`);
      const response = await fetch(proxyUrl);
      if (response.ok) {
        const blob = await response.blob();
        if (blob && blob.size > 0) {
          return blob;
        }
      }
    } catch (proxyErr) {
      console.warn(`Proxy failed: ${proxyUrl}`, proxyErr);
    }
  }

  throw new Error("Failed to fetch image. All fallback proxies failed due to Cross-Origin Resource Sharing (CORS) restrictions.");
};

const getBase64FromUrl = async (url: string): Promise<string> => {
  if (url.startsWith('data:')) {
    return url;
  }
  
  const blob = await fetchBlobWithFallbacks(url);
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const ImageModal: React.FC<ImageModalProps> = ({ wallpaper, onClose, onToggleFavorite }) => {
  if (!wallpaper) return null;

  const [isSettingWallpaper, setIsSettingWallpaper] = useState(false);
  const [showWallpaperMenu, setShowWallpaperMenu] = useState(false);
  const [wallpaperSuccess, setWallpaperSuccess] = useState(false);
  const [wallpaperError, setWallpaperError] = useState<string | null>(null);

  const [scale, setScale] = useState(1);
  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ dist: number; scale: number } | null>(null);

  const getDistance = (touches: React.TouchList) => {
    if (touches.length < 2) return 0;
    const t1 = touches[0];
    const t2 = touches[1];
    return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const zoomFactor = 1.1;
    let newScale = scale;
    if (e.deltaY < 0) {
      newScale = Math.min(scale * zoomFactor, 6);
    } else {
      newScale = Math.max(scale / zoomFactor, 1);
    }
    setScale(newScale);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dist = getDistance(e.touches);
      touchStartRef.current = { dist, scale };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && touchStartRef.current) {
      const dist = getDistance(e.touches);
      if (dist > 0) {
        const ratio = dist / touchStartRef.current.dist;
        const newScale = Math.min(Math.max(touchStartRef.current.scale * ratio, 1), 6);
        setScale(newScale);
      }
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  const handleDoubleClick = () => {
    if (scale > 1) {
      setScale(1);
    } else {
      setScale(2.5);
    }
  };

  const handleZoomIn = () => {
    setScale(prev => Math.min(prev * 1.3, 6));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(prev / 1.3, 1));
  };

  const handleZoomReset = () => {
    setScale(1);
  };

  const handleDownload = async () => {
    try {
        const isDataUrl = wallpaper.url.startsWith('data:');
        
        if (isDataUrl) {
            const a = document.createElement('a');
            a.href = wallpaper.url;
            a.download = `pixel-wall-${wallpaper.id}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            return;
        }

        try {
            const blob = await fetchBlobWithFallbacks(wallpaper.url);
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `pixel-wall-${wallpaper.id}.png`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            console.warn("Proxy and direct fetch for download failed, falling back to window.open", err);
            window.open(wallpaper.url, '_blank');
        }
    } catch (e) {
        console.error("Download failed", e);
    }
  };

  const handleSetWallpaper = async (location: 'home' | 'lock' | 'both') => {
    setIsSettingWallpaper(true);
    setWallpaperError(null);
    try {
      const base64Data = await getBase64FromUrl(wallpaper.url);
      const res = await WallpaperPlugin.setWallpaper({ base64: base64Data, location });
      if (res.success) {
        setWallpaperSuccess(true);
        setTimeout(() => {
          setWallpaperSuccess(false);
          setShowWallpaperMenu(false);
        }, 2000);
      }
    } catch (err: any) {
      console.error(err);
      setWallpaperError(err.message || String(err) || 'Failed to set wallpaper.');
    } finally {
      setIsSettingWallpaper(false);
    }
  };

  return (
    <motion.div 
        className="fixed inset-0 z-50 flex items-center justify-center p-4 md:p-8"
        initial="hidden"
        animate="visible"
        exit="exit"
        variants={overlayVariants}
    >
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/90 backdrop-blur-lg" 
        onClick={onClose}
      />

      {/* Modal Content */}
      <motion.div 
        variants={modalVariants}
        className="relative w-full max-w-7xl h-[85vh] md:h-[90vh] bg-zinc-900 rounded-[2rem] overflow-hidden shadow-2xl flex flex-col md:flex-row border border-white/10 ring-1 ring-white/5 z-10"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Close Button (Mobile) - Floating */}
        <motion.button 
          whileTap={{ scale: 0.9 }}
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 bg-black/50 text-white rounded-full md:hidden backdrop-blur-md border border-white/10"
        >
          <X className="w-5 h-5" />
        </motion.button>

        {/* Image Area */}
        <div 
          ref={containerRef}
          onWheel={handleWheel}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onDoubleClick={handleDoubleClick}
          className="flex-1 bg-zinc-950 flex items-center justify-center relative overflow-hidden group select-none cursor-zoom-in"
        >
             <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-zinc-800/30 to-zinc-950 opacity-50 pointer-events-none"></div>
             <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/stardust.png')] opacity-10 pointer-events-none mix-blend-overlay"></div>
             
             <motion.img 
                layoutId={`image-${wallpaper.id}`}
                src={wallpaper.url} 
                alt={wallpaper.prompt} 
                className="max-w-full max-h-full object-contain shadow-2xl z-10 select-none pointer-events-auto"
                drag={scale > 1}
                dragConstraints={containerRef}
                dragElastic={0.15}
                dragMomentum={true}
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ 
                  scale: scale,
                  x: scale === 1 ? 0 : undefined,
                  y: scale === 1 ? 0 : undefined,
                  opacity: 1
                }}
                transition={scale === 1 ? { type: "spring", stiffness: 300, damping: 30 } : { duration: 0.1 }}
                style={{ cursor: scale > 1 ? 'grab' : 'zoom-in' }}
             />

             {/* Floating Zoom Controls & Indicator */}
             <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center space-y-2 pointer-events-auto">
                <div className="bg-zinc-900/95 backdrop-blur-md border border-white/10 px-3.5 py-1.5 rounded-full text-[11px] font-medium text-zinc-300 shadow-xl flex items-center space-x-2">
                   <span>Zoom: {Math.round(scale * 100)}%</span>
                   {scale > 1 && (
                      <span className="text-zinc-500">• Drag to Pan</span>
                   )}
                </div>
                
                <div className="flex items-center bg-zinc-900/95 backdrop-blur-md border border-white/10 p-1.5 rounded-2xl shadow-2xl space-x-1">
                   <motion.button
                     whileHover={{ scale: 1.1 }}
                     whileTap={{ scale: 0.9 }}
                     onClick={handleZoomOut}
                     disabled={scale === 1}
                     className="p-2 text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors rounded-xl"
                     title="Zoom Out"
                   >
                     <ZoomOut className="w-4 h-4" />
                   </motion.button>

                   <motion.button
                     whileHover={{ scale: 1.1 }}
                     whileTap={{ scale: 0.9 }}
                     onClick={handleZoomReset}
                     disabled={scale === 1}
                     className="p-2 text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors rounded-xl"
                     title="Reset Zoom"
                   >
                     <RotateCcw className="w-4 h-4" />
                   </motion.button>

                   <motion.button
                     whileHover={{ scale: 1.1 }}
                     whileTap={{ scale: 0.9 }}
                     onClick={handleZoomIn}
                     disabled={scale >= 6}
                     className="p-2 text-zinc-400 hover:text-white disabled:opacity-30 disabled:hover:text-zinc-400 transition-colors rounded-xl"
                     title="Zoom In"
                   >
                     <ZoomIn className="w-4 h-4" />
                   </motion.button>
                </div>
             </div>
        </div>

        {/* Sidebar / Info Area */}
        <div className="w-full md:w-[400px] bg-zinc-900 border-l border-white/5 flex flex-col h-auto md:h-full z-20 shadow-xl">
           <div className="flex items-center justify-between p-6 border-b border-white/5">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg shadow-lg shadow-purple-900/20">
                    <Wand2 className="w-4 h-4 text-white" />
                </div>
                <h3 className="font-bold text-white text-lg tracking-tight">Details</h3>
              </div>
              {/* Sidebar Close Button */}
              <motion.button 
                  whileHover={{ rotate: 90, scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose} 
                  className="text-zinc-500 hover:text-white transition-colors p-1"
              >
                  <X className="w-6 h-6" />
              </motion.button>
           </div>

           <div className="p-6 flex-1 overflow-y-auto custom-scrollbar">
              <div className="space-y-8">
                 <div className="relative group">
                    <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider block mb-3 flex items-center gap-2">
                        Prompt
                    </label>
                    <div className="p-4 rounded-2xl bg-zinc-950/50 border border-white/5 text-zinc-300 text-sm leading-relaxed italic relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-gradient-to-b from-indigo-500 to-purple-500"></div>
                        "{wallpaper.prompt}"
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                    <motion.div whileHover={{ scale: 1.02 }} className="bg-zinc-800/30 p-4 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Resolution</label>
                        <p className="text-lg font-semibold text-white mt-1 tracking-tight">{wallpaper.resolution}</p>
                    </motion.div>
                    <motion.div whileHover={{ scale: 1.02 }} className="bg-zinc-800/30 p-4 rounded-2xl border border-white/5 hover:border-white/10 transition-colors">
                        <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider">Aspect Ratio</label>
                        <p className="text-lg font-semibold text-white mt-1 tracking-tight">{wallpaper.aspectRatio}</p>
                    </motion.div>
                 </div>

                 <div className="pt-4 border-t border-white/5">
                    <div className="flex items-center justify-between mb-2">
                         <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider">Model</label>
                    </div>
                    <div className="flex items-center space-x-3 bg-gradient-to-r from-zinc-900 to-zinc-800 px-4 py-3 rounded-xl border border-white/5">
                        <div className="relative w-3 h-3">
                            <div className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></div>
                            <div className="relative w-3 h-3 bg-green-500 rounded-full border-2 border-zinc-900"></div>
                        </div>
                        <span className="text-sm font-semibold text-zinc-300">Gemini 3 Pro Image</span>
                    </div>
                 </div>
              </div>
           </div>

           <div className="p-6 border-t border-white/5 bg-zinc-900 relative z-30">
              {!showWallpaperMenu ? (
                <>
                  <motion.button 
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={handleDownload}
                    className="w-full flex items-center justify-center space-x-2 bg-zinc-800 border border-white/10 text-white px-4 py-4 rounded-xl font-bold hover:bg-zinc-700 transition-all shadow-lg shadow-black/20 mb-3"
                  >
                     <Download className="w-5 h-5" />
                     <span>Download Wallpaper</span>
                  </motion.button>

                  <motion.button 
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setShowWallpaperMenu(true)}
                    className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white px-4 py-4 rounded-xl font-bold hover:opacity-90 transition-all shadow-lg shadow-purple-500/20 mb-3"
                  >
                     <Smartphone className="w-5 h-5" />
                     <span>Set as Wallpaper</span>
                  </motion.button>
                  
                  <div className="flex space-x-3">
                      <motion.button 
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={() => onToggleFavorite(wallpaper.id)}
                        className={`flex-1 flex items-center justify-center space-x-2 px-4 py-4 rounded-xl font-medium border transition-all ${
                            wallpaper.favorite 
                            ? 'border-red-500/30 bg-red-500/10 text-red-400 shadow-lg shadow-red-900/20' 
                            : 'border-white/10 bg-zinc-800/50 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${wallpaper.favorite ? 'fill-current' : ''}`} />
                        <span>{wallpaper.favorite ? 'Saved' : 'Save'}</span>
                      </motion.button>
                      
                      <motion.button
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.96 }} 
                        className="px-4 py-4 rounded-xl border border-white/10 bg-zinc-800/50 text-zinc-300 hover:bg-zinc-800 hover:text-white transition-all"
                      >
                        <Share2 className="w-5 h-5" />
                      </motion.button>
                  </div>
                </>
              ) : (
                <div className="space-y-3">
                  <div className="text-sm font-semibold text-zinc-400 mb-2 text-center">Where do you want to apply it?</div>
                  
                  {isSettingWallpaper ? (
                    <div className="flex flex-col items-center justify-center py-6 space-y-3">
                      <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
                      <span className="text-sm text-zinc-300">Applying wallpaper...</span>
                    </div>
                  ) : wallpaperSuccess ? (
                    <div className="flex flex-col items-center justify-center py-6 space-y-3">
                      <div className="w-12 h-12 bg-green-500/10 text-green-400 rounded-full flex items-center justify-center border border-green-500/30">
                        <Check className="w-6 h-6" />
                      </div>
                      <span className="text-sm font-semibold text-green-400">Wallpaper applied successfully!</span>
                    </div>
                  ) : (
                    <>
                      {wallpaperError && (
                        <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 p-3 rounded-lg text-center mb-2">
                          {wallpaperError}
                        </div>
                      )}
                      
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSetWallpaper('home')}
                        className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl border border-white/5 transition-colors"
                      >
                        Home Screen
                      </motion.button>
                      
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSetWallpaper('lock')}
                        className="w-full py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl border border-white/5 transition-colors"
                      >
                        Lock Screen
                      </motion.button>
                      
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handleSetWallpaper('both')}
                        className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-bold rounded-xl transition-colors"
                      >
                        Both Screens
                      </motion.button>
                      
                      <motion.button 
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setShowWallpaperMenu(false);
                          setWallpaperError(null);
                        }}
                        className="w-full py-2 text-zinc-400 hover:text-white text-sm font-medium transition-colors mt-1"
                      >
                        Cancel
                      </motion.button>
                    </>
                  )}
                </div>
              )}
           </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
