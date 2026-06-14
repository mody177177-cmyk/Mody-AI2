'use client';

import { useState, useRef } from 'react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { Sparkles, Download, RefreshCw, ImageIcon, Wand2, X, ZoomIn } from 'lucide-react';
import type { Language } from '@/lib/types';

interface ImageGeneratorProps {
  language: Language;
}

const STYLE_PRESETS = [
  { label: 'Realistic', value: 'ultra realistic, photographic, 8k, detailed' },
  { label: 'Anime', value: 'anime style, vibrant, sharp lines, studio ghibli' },
  { label: 'Digital Art', value: 'digital art, concept art, artstation trending' },
  { label: 'Oil Painting', value: 'oil painting, classical, museum quality' },
  { label: 'Cyberpunk', value: 'cyberpunk, neon lights, futuristic city, dark atmosphere' },
  { label: 'Minimalist', value: 'minimalist, clean, simple shapes, modern design' },
];

const ASPECT_RATIOS = [
  { label: 'Square', width: 1024, height: 1024, icon: '⬜' },
  { label: 'Portrait', width: 768, height: 1024, icon: '▭' },
  { label: 'Landscape', width: 1024, height: 768, icon: '▬' },
  { label: 'Wide', width: 1280, height: 720, icon: '🖥' },
];

interface GeneratedImage {
  id: string;
  url: string;
  prompt: string;
  timestamp: number;
}

export default function ImageGenerator({ language: _lang }: ImageGeneratorProps) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState(STYLE_PRESETS[0]);
  const [selectedRatio, setSelectedRatio] = useState(ASPECT_RATIOS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState('');
  const [lightboxImg, setLightboxImg] = useState<GeneratedImage | null>(null);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const enhancePrompt = async () => {
    if (!prompt.trim()) return;
    setIsEnhancing(true);
    try {
      const apiKey = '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';
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            { role: 'system', content: 'You are an expert at writing detailed, vivid image generation prompts. When given a simple description, expand it into a rich, detailed prompt for an AI image generator. Keep it under 150 words. Return ONLY the enhanced prompt, nothing else.' },
            { role: 'user', content: `Enhance this image prompt: "${prompt}"` }
          ],
          max_tokens: 200,
        })
      });
      const data = await res.json();
      const enhanced = data.choices?.[0]?.message?.content?.trim();
      if (enhanced) setPrompt(enhanced);
    } catch {
      // silently fail
    } finally {
      setIsEnhancing(false);
    }
  };

  const generateImage = async () => {
    if (!prompt.trim()) return;
    setIsGenerating(true);
    setError('');

    try {
      const fullPrompt = `${prompt.trim()}, ${selectedStyle.value}`;
      const seed = Math.floor(Math.random() * 999999);
      const HF_TOKEN = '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'; // Hardcoded user token for frontend access
      const MODEL = 'prompthero/openjourney';

      let blob: Blob | null = null;
      let retries = 0;
      const maxRetries = 15; // wait up to 15 * 5 = 75 seconds for the model to wake up

      while (retries < maxRetries) {
        const response = await fetch(`https://api-inference.huggingface.co/models/${MODEL}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${HF_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ inputs: fullPrompt }),
        });

        if (response.status === 503) {
          // Model is loading/waking up
          const errData = await response.json().catch(() => ({}));
          const waitTime = errData.estimated_time || 5;
          console.log(`Model is waking up, waiting ${waitTime}s...`);
          
          // Wait 5 seconds before checking again
          await new Promise(resolve => setTimeout(resolve, 5000));
          retries++;
          continue;
        }

        if (!response.ok) {
          const errData = await response.json().catch(() => ({}));
          throw new Error(errData.error || 'Generation failed');
        }

        blob = await response.blob();
        break; // Success!
      }

      if (!blob) {
        throw new Error('Model took too long to wake up. Please try again.');
      }

      const blobUrl = URL.createObjectURL(blob);
      
      const newImage: GeneratedImage = {
        id: `${Date.now()}-${seed}`,
        url: blobUrl,
        prompt: prompt.trim(),
        timestamp: Date.now(),
      };

      setImages(prev => [newImage, ...prev]);
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Image generation failed. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const downloadImage = async (img: GeneratedImage) => {
    try {
      const response = await fetch(img.url);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mody-ai-${img.id}.jpg`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      window.open(img.url, '_blank');
    }
  };

  const card = isDark ? 'bg-white/[0.03] border-white/10' : 'bg-black/[0.02] border-black/10';
  const text = isDark ? 'text-white' : 'text-gray-900';
  const subtext = isDark ? 'text-white/50' : 'text-gray-500';
  const inputBg = isDark ? 'bg-white/5 border-white/10 text-white placeholder-white/30 focus:border-white/25' : 'bg-black/5 border-black/10 text-gray-900 placeholder-gray-400 focus:border-black/25';

  return (
    <div className={`flex flex-col h-full overflow-y-auto ${isDark ? 'bg-[#212121]' : 'bg-white'}`}>
      {/* Header */}
      <div className={`flex-shrink-0 px-6 pt-8 pb-6 border-b ${isDark ? 'border-white/10' : 'border-black/10'}`}>
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-1">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center">
              <ImageIcon size={18} className="text-white" />
            </div>
            <div>
              <h1 className={`text-lg font-semibold ${text}`}>Image AI</h1>
              <p className={`text-xs ${subtext}`}>Powered by Pollinations AI · Free & unlimited</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-5">

          {/* Prompt input */}
          <div className={`rounded-2xl border p-4 ${card}`}>
            <label className={`text-xs font-medium uppercase tracking-wider mb-3 block ${subtext}`}>Prompt</label>
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="Describe the image you want to generate..."
              rows={3}
              className={`w-full rounded-xl border px-4 py-3 text-sm resize-none outline-none transition-colors ${inputBg}`}
              onKeyDown={e => { if (e.key === 'Enter' && e.ctrlKey) generateImage(); }}
            />
            <div className="flex items-center justify-between mt-3">
              <button
                onClick={enhancePrompt}
                disabled={!prompt.trim() || isEnhancing}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  isEnhancing || !prompt.trim()
                    ? 'opacity-40 cursor-not-allowed'
                    : isDark ? 'bg-violet-500/20 text-violet-300 hover:bg-violet-500/30' : 'bg-violet-100 text-violet-700 hover:bg-violet-200'
                }`}
              >
                <Wand2 size={12} className={isEnhancing ? 'animate-spin' : ''} />
                {isEnhancing ? 'Enhancing...' : 'Enhance with AI'}
              </button>
              <span className={`text-xs ${subtext}`}>{prompt.length} chars · Ctrl+Enter to generate</span>
            </div>
          </div>

          {/* Style presets */}
          <div className={`rounded-2xl border p-4 ${card}`}>
            <label className={`text-xs font-medium uppercase tracking-wider mb-3 block ${subtext}`}>Style</label>
            <div className="flex flex-wrap gap-2">
              {STYLE_PRESETS.map(style => (
                <button
                  key={style.label}
                  onClick={() => setSelectedStyle(style)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    selectedStyle.label === style.label
                      ? 'bg-gradient-to-r from-violet-500 to-pink-500 text-white shadow-sm'
                      : isDark ? 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white' : 'bg-black/5 text-gray-600 hover:bg-black/10 hover:text-gray-900'
                  }`}
                >
                  {style.label}
                </button>
              ))}
            </div>
          </div>

          {/* Aspect ratio */}
          <div className={`rounded-2xl border p-4 ${card}`}>
            <label className={`text-xs font-medium uppercase tracking-wider mb-3 block ${subtext}`}>Aspect Ratio</label>
            <div className="flex gap-2">
              {ASPECT_RATIOS.map(ratio => (
                <button
                  key={ratio.label}
                  onClick={() => setSelectedRatio(ratio)}
                  className={`flex-1 flex flex-col items-center gap-1 py-3 rounded-xl text-xs font-medium transition-all ${
                    selectedRatio.label === ratio.label
                      ? 'bg-gradient-to-br from-violet-500 to-pink-500 text-white'
                      : isDark ? 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white' : 'bg-black/5 text-gray-600 hover:bg-black/10'
                  }`}
                >
                  <span className="text-base">{ratio.icon}</span>
                  <span>{ratio.label}</span>
                  <span className="opacity-60">{ratio.width}×{ratio.height}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Generate button */}
          <button
            onClick={generateImage}
            disabled={isGenerating || !prompt.trim()}
            className={`w-full py-4 rounded-2xl font-semibold text-sm flex items-center justify-center gap-2 transition-all ${
              isGenerating || !prompt.trim()
                ? 'opacity-50 cursor-not-allowed bg-gradient-to-r from-violet-500 to-pink-500 text-white'
                : 'bg-gradient-to-r from-violet-500 to-pink-500 hover:from-violet-600 hover:to-pink-600 text-white shadow-lg hover:shadow-violet-500/25 hover:scale-[1.01] active:scale-[0.99]'
            }`}
          >
            {isGenerating ? (
              <>
                <RefreshCw size={16} className="animate-spin" />
                Generating image... (~20-40 seconds, please wait)
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Generate Image
              </>
            )}
          </button>

          {/* Error */}
          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400 flex items-center gap-2">
              <X size={14} />
              {error}
            </div>
          )}

          {/* Image gallery */}
          {images.length > 0 && (
            <div>
              <h2 className={`text-xs font-medium uppercase tracking-wider mb-3 ${subtext}`}>Generated ({images.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {images.map(img => (
                  <div key={img.id} className={`group relative rounded-2xl overflow-hidden border ${card}`}>
                    {/* Loading skeleton shown until image loads */}
                    <div className={`absolute inset-0 ${isDark ? 'bg-white/5' : 'bg-black/5'} animate-pulse`} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.prompt}
                      className="relative w-full h-64 object-cover"
                      loading="lazy"
                      onLoad={e => {
                        // Remove skeleton once loaded
                        const el = (e.target as HTMLImageElement).previousElementSibling as HTMLElement;
                        if (el) el.style.display = 'none';
                      }}
                      onError={e => {
                        // Show error placeholder
                        const imgEl = e.target as HTMLImageElement;
                        imgEl.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="256"><rect fill="%23333" width="400" height="256"/><text x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%23888" font-size="14">Failed to load image</text></svg>';
                        const el = imgEl.previousElementSibling as HTMLElement;
                        if (el) el.style.display = 'none';
                      }}
                    />
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-between p-3">
                      <p className="text-white text-xs line-clamp-2 flex-1 mr-2">{img.prompt}</p>
                      <div className="flex gap-2 flex-shrink-0">
                        <button
                          onClick={() => setLightboxImg(img)}
                          className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
                        >
                          <ZoomIn size={14} />
                        </button>
                        <button
                          onClick={() => downloadImage(img)}
                          className="w-8 h-8 rounded-lg bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Empty state */}
          {images.length === 0 && !isGenerating && (
            <div className={`rounded-2xl border border-dashed p-12 flex flex-col items-center justify-center gap-3 ${isDark ? 'border-white/10' : 'border-black/10'}`}>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500/20 to-pink-500/20 flex items-center justify-center">
                <ImageIcon size={24} className="text-violet-400" />
              </div>
              <p className={`text-sm font-medium ${text}`}>Your images will appear here</p>
              <p className={`text-xs text-center max-w-xs ${subtext}`}>Write a prompt above, pick a style and hit Generate!</p>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightboxImg && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightboxImg(null)}
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors"
            onClick={() => setLightboxImg(null)}
          >
            <X size={18} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxImg.url}
            alt={lightboxImg.prompt}
            className="max-w-full max-h-full rounded-2xl object-contain"
            onClick={e => e.stopPropagation()}
          />
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3">
            <button
              onClick={e => { e.stopPropagation(); downloadImage(lightboxImg); }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm transition-colors"
            >
              <Download size={14} />
              Download
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
