"use client";

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Pencil, Eraser, Trash2, Save, 
  Download, Undo, Type, Palette
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase, Profile } from '@/lib/supabase';
import { toast } from 'sonner';

interface VaultNotesProps {
  user: Profile | null;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  color: string;
  width: number;
  type: 'pen' | 'eraser';
}

export function VaultNotes({ user }: VaultNotesProps) {
  const [activeTab, setActiveTab] = useState<'text' | 'draw'>('text');
  const [content, setContent] = useState('');
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [tool, setTool] = useState<'pen' | 'eraser' | 'text'>('pen');
  const [color, setColor] = useState('#6366f1');
  const [width, setWidth] = useState(3);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [mentionSearch, setMentionSearch] = useState('');
  const [showMentions, setShowMentions] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const contentRef = useRef(content);
  const strokesRef = useRef(strokes);

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  // Canvas drawing logic
  useEffect(() => {
    if (!user) return;
    const userId = user.id;

    async function fetchNotes() {
      const { data, error } = await supabase
        .from('vault_notes')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching notes:', error);
        return;
      }

      if (data) {
        setContent(data.content || '');
        try {
          const parsedStrokes = JSON.parse(data.drawing_data || '[]');
          setStrokes(parsedStrokes);
        } catch (e) {
          setStrokes([]);
        }
      } else {
        // Create initial entry
        await supabase.from('vault_notes').insert({
          user_id: userId,
          content: '',
          drawing_data: '[]'
        });
      }
    }

      fetchNotes();

      async function fetchProfiles() {
        const { data } = await supabase.from('profiles').select('*');
        if (data) setProfiles(data);
      }
      fetchProfiles();
    }, [user]);

  // Canvas drawing logic
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const allStrokes = currentStroke ? [...strokes, currentStroke] : strokes;

    allStrokes.forEach(stroke => {
      if (stroke.points.length < 2) return;
      
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      
      ctx.strokeStyle = stroke.type === 'eraser' ? '#ffffff' : stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.globalCompositeOperation = stroke.type === 'eraser' ? 'destination-out' : 'source-over';

      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    });
  }, [strokes, currentStroke]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Handle resize
  useEffect(() => {
    const updateCanvasSize = () => {
      if (containerRef.current && canvasRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        canvasRef.current.width = width;
        canvasRef.current.height = height;
        draw();
      }
    };

    window.addEventListener('resize', updateCanvasSize);
    updateCanvasSize();
    return () => window.removeEventListener('resize', updateCanvasSize);
  }, [draw, activeTab]);

  const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
    if (tool === 'text') return;
    setIsDrawing(true);
    const pos = getPos(e);
    setCurrentStroke({
      points: [pos],
      color: color,
      width: tool === 'eraser' ? 20 : width,
      type: tool === 'eraser' ? 'eraser' : 'pen'
    });
  };

  const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || !currentStroke) return;
    const pos = getPos(e);
    setCurrentStroke(prev => prev ? {
      ...prev,
      points: [...prev.points, pos]
    } : null);
  };

  const handleMouseUp = () => {
    if (!isDrawing || !currentStroke) return;
    setStrokes(prev => [...prev, currentStroke]);
    setCurrentStroke(null);
    setIsDrawing(false);
    triggerAutoSave();
  };

  const getPos = (e: React.MouseEvent | React.TouchEvent): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const triggerAutoSave = useCallback((immediate = false) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    const save = async () => {
      if (!user) return;
      setIsSaving(true);
      
      const { error } = await supabase
        .from('vault_notes')
        .upsert({
          user_id: user.id,
          content: contentRef.current,
          drawing_data: JSON.stringify(strokesRef.current),
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        });

      if (error) {
        console.error('Error saving notes:', error);
      } else {
        setLastSaved(new Date());
      }
      setIsSaving(false);
    };

    if (immediate) {
      save();
    } else {
      saveTimeoutRef.current = setTimeout(save, 1000);
    }
  }, [user]);

  useEffect(() => {
    triggerAutoSave();
  }, [content, strokes, triggerAutoSave]);

  // Force save on visibility change, blur, or unmount
  useEffect(() => {
    const handleBeforeUnload = () => {
      triggerAutoSave(true);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        triggerAutoSave(true);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      // Force an immediate save on unmount if there's a pending save
      triggerAutoSave(true);
    };
  }, [triggerAutoSave]);

  const clearCanvas = () => {
    if (confirm('Clear the entire drawing?')) {
      setStrokes([]);
      triggerAutoSave();
    }
  };

  const undo = () => {
    setStrokes(prev => prev.slice(0, -1));
    triggerAutoSave();
  };

  return (
    <div className="h-full flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white italic">Vault Notes</h1>
          <p className="text-white/50 text-sm">Your private workspace. Everything saves automatically.</p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center p-1 bg-white/5 border border-white/10 rounded-xl">
            <button
              onClick={() => setActiveTab('text')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'text' 
                  ? 'bg-[#3b4894] text-white shadow-lg' 
                  : 'text-white/40 hover:text-white/60'
              }`}
            >
              <Type className="w-4 h-4" />
              Scratchpad
            </button>
            <button
              onClick={() => setActiveTab('draw')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'draw' 
                  ? 'bg-[#3b4894] text-white shadow-lg' 
                  : 'text-white/40 hover:text-white/60'
              }`}
            >
              <Pencil className="w-4 h-4" />
              Canvas
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs text-white/40">
            {isSaving ? (
              <span className="flex items-center gap-2">
                <div className="w-2 h-2 bg-amber-400 rounded-full animate-pulse" />
                Saving...
              </span>
            ) : lastSaved ? (
              <span>Last saved: {lastSaved.toLocaleTimeString()}</span>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex-1 min-h-0 relative">
        {activeTab === 'text' ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-full flex flex-col bg-white/5 border border-white/10 rounded-2xl overflow-hidden p-6 relative"
          >
            <AnimatePresence>
              {showMentions && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute bottom-full left-6 mb-2 w-48 bg-[#0d0d24] border border-white/10 rounded-xl shadow-2xl p-2 z-50"
                >
                  {profiles
                    .filter(p => p.username?.toLowerCase().includes(mentionSearch.toLowerCase()))
                    .slice(0, 5)
                    .map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          const parts = content.split(' ');
                          parts[parts.length - 1] = `@${p.username} `;
                          setContent(parts.join(' '));
                          setShowMentions(false);
                        }}
                        className="w-full text-left px-3 py-2 text-xs text-white hover:bg-white/5 rounded-lg flex items-center gap-2"
                      >
                        <div className="w-5 h-5 bg-[#3b4894] rounded-full flex items-center justify-center text-[8px] font-bold">
                          {p.username?.[0].toUpperCase()}
                        </div>
                        {p.username}
                      </button>
                    ))}
                </motion.div>
              )}
            </AnimatePresence>
              <textarea
                value={content}
                onBlur={() => triggerAutoSave(true)}
                onChange={(e) => {

                const val = e.target.value;
                setContent(val);
                
                const lastWord = val.split(' ').pop() || '';
                if (lastWord.startsWith('@')) {
                  setMentionSearch(lastWord.slice(1));
                  setShowMentions(true);
                } else {
                  setShowMentions(false);
                }
              }}
              placeholder="Start typing your notes here..."
              className="flex-1 bg-transparent text-white placeholder-white/20 resize-none focus:outline-none text-lg leading-relaxed"
              spellCheck={false}
            />
          </motion.div>
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="h-full flex flex-col bg-white/5 border border-white/10 rounded-2xl overflow-hidden relative"
          >
            <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between pointer-events-none">
              <div className="flex items-center gap-1 p-1 bg-[#0d0d24]/80 backdrop-blur-md rounded-xl border border-white/10 pointer-events-auto">
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setTool('pen')}
                  className={`w-8 h-8 rounded-lg ${tool === 'pen' ? 'bg-[#3b4894] text-white' : 'text-white/40'}`}
                >
                  <Pencil className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={() => setTool('eraser')}
                  className={`w-8 h-8 rounded-lg ${tool === 'eraser' ? 'bg-[#3b4894] text-white' : 'text-white/40'}`}
                >
                  <Eraser className="w-4 h-4" />
                </Button>
                <div className="w-px h-4 bg-white/10 mx-1" />
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={undo}
                  className="w-8 h-8 rounded-lg text-white/40 hover:text-white"
                >
                  <Undo className="w-4 h-4" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  onClick={clearCanvas}
                  className="w-8 h-8 rounded-lg text-white/40 hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#0d0d24]/80 backdrop-blur-md rounded-xl border border-white/10 pointer-events-auto">
                {['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#ffffff'].map(c => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-6 h-6 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div ref={containerRef} className="flex-1 bg-white relative cursor-crosshair">
              <canvas
                ref={canvasRef}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleMouseDown}
                onTouchMove={handleMouseMove}
                onTouchEnd={handleMouseUp}
                className="absolute inset-0"
              />
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
