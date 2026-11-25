import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  BookOpen,
  Feather,
  ScrollText,
  ArrowUpLeft,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  Sun,
  Flame,
  Box,
  MessageSquareText,
  Check,
  Loader2,
} from 'lucide-react';
import {
  STORE_POLICIES,
  STORE_ORDERS,
  STORE_PRODUCTS,
  QUICK_FAQ_SUGGESTIONS,
  validateCustomerQuery,
} from './data/storeKnowledgeBase';
import { BookGirlLogo } from './components/BookGirlLogo';
import { QuillCornerOrnaments } from './components/QuillCornerOrnaments';
import { InteractiveParchmentCard } from './components/InteractiveParchmentCard';
import {
  BookstoreScene3D,
  SCENE_ITEMS_META,
  type LightingMood,
} from './components/BookstoreScene3D';
import type { SceneTargetId } from './three/bookstoreModels';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
  sourceTitle?: string;
  followUps?: string[];
}

interface ChatApiResponse {
  answer: string;
  sourceTitle: string;
  matchedTopic: string;
  followUps: string[];
  grounded: boolean;
  responseSource?: 'gemini' | 'store-records';
  error?: string;
}

type KnowledgeTab = 'policies' | 'orders' | 'products';
type ViewMode = 'scene3d' | 'chat';

function getCurrentTimeLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString('ar-SA', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

const INITIAL_BOT_MESSAGE: ChatMessage = {
  id: 'welcome-msg',
  sender: 'bot',
  text: 'أهلًا بك في «دار الوَرّاق للكتب الكلاسيكية» عبر مساعد «رَدّ». اكتب استفسارك حول تتبع طلبات الكتب أو سياسة الاسترجاع والتغليف أو تفاصيل المجلدات وأقلام الريشة، أو اختر سؤالًا شائعًا أدناه للحصول على إجابة موثقة وفورية.',
  timestamp: 'الآن',
  sourceTitle: 'فهرس ووثائق دار الوَرّاق الموثقة',
};

const CAMERA_TABS: Array<{ id: SceneTargetId; label: string }> = [
  { id: 'overview', label: 'نظرة شاملة' },
  { id: 'book', label: 'الكتاب المُذهَّب' },
  { id: 'quill', label: 'قلم الريشة' },
  { id: 'lantern', label: 'الفانوس' },
  { id: 'parcel', label: 'طرد #1042' },
];

export default function App() {
  const [viewMode, setViewMode] = useState<ViewMode>('scene3d');
  const [activePreset, setActivePreset] = useState<SceneTargetId>('overview');
  const [lightingMood, setLightingMood] = useState<LightingMood>('autumn-day');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [query, setQuery] = useState<string>('');
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_BOT_MESSAGE]);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<KnowledgeTab>('policies');
  const [lastClickedFaq, setLastClickedFaq] = useState<string | null>(null);
  const [chatResetFlash, setChatResetFlash] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const isFirstRender = useRef<boolean>(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (viewMode === 'chat') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages, viewMode]);

  // Keyboard shortcut 'H' to collapse/expand bottom 3D control dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== 'scene3d') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'h') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewMode]);

  const submitQueryText = async (rawText: string) => {
    if (isLoading) return;

    const validation = validateCustomerQuery(rawText);

    if (!validation.valid) {
      setStatus('error');
      setFeedbackMessage(validation.errorMessage ?? 'الإدخال غير صالح.');
      inputRef.current?.focus();
      return;
    }

    const cleanQuery = rawText.trim();
    const recentHistory = messages
      .filter((m) => m.id !== 'welcome-msg')
      .slice(-6)
      .map((m) => ({ sender: m.sender, text: m.text }));

    setIsLoading(true);
    setStatus('idle');
    setFeedbackMessage('');

    try {
      const response = await fetch('/api/radd/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: cleanQuery,
          history: recentHistory,
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        setStatus('error');
        setFeedbackMessage(
          'استجابة الخادم غير صالحة (لم يُعدّ مسار /api/radd/chat بصيغة JSON). يرجى إعادة المحاولة.'
        );
        inputRef.current?.focus();
        return;
      }

      const data = (await response.json().catch(() => ({}))) as Partial<ChatApiResponse>;

      if (!response.ok) {
        setStatus('error');
        setFeedbackMessage(
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'تعذّر الحصول على رد من الخادم. يرجى المحاولة مرة أخرى.'
        );
        inputRef.current?.focus();
        return;
      }

      const answerText = typeof data.answer === 'string' ? data.answer.trim() : '';
      if (!answerText) {
        setStatus('error');
        setFeedbackMessage(
          typeof data.error === 'string' && data.error.trim()
            ? data.error
            : 'لم يُرجع الخادم نص الإجابة الموثقة. يرجى إعادة المحاولة.'
        );
        inputRef.current?.focus();
        return;
      }

      const timeLabel = getCurrentTimeLabel();
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        sender: 'user',
        text: cleanQuery,
        timestamp: timeLabel,
      };

      const sourceTitle =
        typeof data.sourceTitle === 'string' && data.sourceTitle.trim()
          ? data.sourceTitle
          : 'سجلات دار الوَرّاق الموثقة';

      const botMsg: ChatMessage = {
        id: `bot-${Date.now() + 1}`,
        sender: 'bot',
        text: answerText,
        timestamp: timeLabel,
        sourceTitle,
        followUps: Array.isArray(data.followUps) ? data.followUps : [],
      };

      setMessages((prev) => [...prev, userMsg, botMsg]);
      setQuery('');
      setStatus('success');
      setFeedbackMessage(
        data.grounded
          ? data.responseSource === 'store-records'
            ? `تم الرد على استفسارك بنجاح من سجلات دار الوَرّاق الموثقة: ${sourceTitle}.`
            : `تم الرد على استفسارك بنجاح عبر Gemini استنادًا إلى: ${sourceTitle}.`
          : 'تمت معالجة الاستفسار بنجاح (الاستفسار خارج نطاق سجلات المتجر الموثقة).'
      );
    } catch {
      setStatus('error');
      setFeedbackMessage('تعذّر الاتصال بالخادم حاليًا. تحقق من تشغيل الخادم ثم أعد المحاولة.');
      inputRef.current?.focus();
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitQueryText(query);
  };

  const handleResetChat = () => {
    setMessages([INITIAL_BOT_MESSAGE]);
    setQuery('');
    setStatus('idle');
    setFeedbackMessage('');
    setChatResetFlash(true);
    setTimeout(() => setChatResetFlash(false), 1200);
    inputRef.current?.focus();
  };

  const handleSelectSample = (sampleText: string) => {
    if (isLoading) return;
    setLastClickedFaq(sampleText);
    setTimeout(() => setLastClickedFaq(null), 1100);
    setQuery(sampleText);
    void submitQueryText(sampleText);
  };

  const handleFillOnly = (text: string) => {
    setQuery(text);
    setStatus('idle');
    setFeedbackMessage('');
    inputRef.current?.focus();
  };

  const handleAskAbout3DItem = (targetId: SceneTargetId) => {
    const meta = SCENE_ITEMS_META[targetId];
    setViewMode('chat');
    if (meta.sampleQuestion) {
      setTimeout(() => {
        void submitQueryText(meta.sampleQuestion!);
      }, 80);
    }
  };

  const activeItemMeta = SCENE_ITEMS_META[activePreset];
  const isEvening = lightingMood === 'candle-evening' && viewMode === 'scene3d';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F6F0E4] text-[#2B1B12]">
        {/* Top Bar Contract: 3 zones (Animated Logo + Brand · concise nav links · 1 primary CTA) */}
        {/* Solid/rgba surface without backdrop-filter so WebGL rendering never stalls */}
        <header
          className={`sticky top-0 z-30 border-b transition-colors duration-200 ${
            isEvening
              ? 'bg-[rgba(40,27,20,0.94)] border-[#5B4030] text-[#FAF6EE]'
              : 'bg-[rgba(250,246,238,0.95)] border-[#D8CCB8] text-[#2B1B12]'
          }`}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => setViewMode('scene3d')}
              className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B58932] rounded-md px-1"
            >
              <BookGirlLogo className="w-10 h-10 shrink-0" />
              <span className={isEvening ? 'text-[#FAF6EE]' : 'autumn-gold-shimmer'}>رَدّ</span>
            </button>

            <nav
              aria-label="التنقل الرئيسي"
              className="flex items-center gap-3 sm:gap-6 text-xs sm:text-sm font-medium overflow-x-auto"
            >
              <button
                type="button"
                onClick={() => setViewMode('scene3d')}
                className={`relative py-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  viewMode === 'scene3d'
                    ? 'font-semibold'
                    : isEvening
                      ? 'text-[#D6C5B0] hover:text-[#FAF6EE]'
                      : 'text-[#5C4332] hover:text-[#2B1B12]'
                }`}
              >
                <Box className="w-4 h-4 text-[#B58932]" aria-hidden="true" />
                <span>المكتبة ثلاثية الأبعاد</span>
                {viewMode === 'scene3d' && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-[#B58932] rounded-full"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => setViewMode('chat')}
                className={`relative py-2 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  viewMode === 'chat'
                    ? 'font-semibold'
                    : isEvening
                      ? 'text-[#D6C5B0] hover:text-[#FAF6EE]'
                      : 'text-[#5C4332] hover:text-[#2B1B12]'
                }`}
              >
                <MessageSquareText className="w-4 h-4 text-[#B58932]" aria-hidden="true" />
                <span>محاكي الدردشة</span>
                {viewMode === 'chat' && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className="absolute bottom-0 inset-x-0 h-0.5 bg-[#B58932] rounded-full"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </button>

              {viewMode === 'chat' && (
                <>
                  <a
                    href="#knowledge-base"
                    className="hidden md:inline hover:underline decoration-[#B58932] underline-offset-4 whitespace-nowrap shrink-0 text-[#5C4332] hover:text-[#2B1B12] transition-colors"
                  >
                    سجلات المتجر
                  </a>
                  <a
                    href="#testing-steps"
                    className="hidden md:inline hover:underline decoration-[#B58932] underline-offset-4 whitespace-nowrap shrink-0 text-[#5C4332] hover:text-[#2B1B12] transition-colors"
                  >
                    دليل الاختبار
                  </a>
                </>
              )}
            </nav>

            <div className="flex items-center shrink-0">
              {viewMode === 'scene3d' ? (
                <button
                  type="button"
                  onClick={() => setViewMode('chat')}
                  className="btn-autumn-primary min-h-10 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-[#FAF6EE] bg-[#3B2314] hover:bg-[#2A180D] border border-[#B58932]/70 rounded-lg whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B58932]"
                >
                  <MessageSquareText className="w-4 h-4 text-[#DFBA6A]" aria-hidden="true" />
                  <span>اسأل رَدّ</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetChat}
                  className="btn-autumn-primary min-h-10 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-[#FAF6EE] bg-[#3B2314] hover:bg-[#2A180D] border border-[#B58932]/70 rounded-lg whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B58932]"
                >
                  {chatResetFlash ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                      <span>تم التجديد</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4 text-[#DFBA6A]" aria-hidden="true" />
                      <span>محادثة جديدة</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        </header>

        {/* FULL-BLEED 3D SCENE MODE (100vw x 100vh) */}
        {viewMode === 'scene3d' ? (
          <main className="relative w-screen h-[calc(100vh-4rem)] overflow-hidden">
            <div className="absolute inset-0">
              <BookstoreScene3D
                activePreset={activePreset}
                lightingMood={lightingMood}
                onSelectTarget={(target) => setActivePreset(target)}
              />
            </div>

            {/* Minimal Top-Center Title Stamp with smooth text crossfade */}
            <div className="pointer-events-none absolute top-4 inset-x-0 z-10 flex justify-center px-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activePreset}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className={`px-4 py-1.5 rounded-lg border text-xs sm:text-sm font-medium flex items-center gap-2 ${
                    isEvening
                      ? 'bg-[rgba(40,27,20,0.9)] border-[#5B4030] text-[#FAF6EE]'
                      : 'bg-[rgba(250,246,238,0.94)] border-[#D8CCB8] text-[#2B1B12]'
                  }`}
                >
                  <span className="font-display font-bold text-sm sm:text-base autumn-title-glow">
                    {activeItemMeta.title}
                  </span>
                  <span aria-hidden="true" className="text-[#B58932] hidden sm:inline">
                    ·
                  </span>
                  <span
                    className={`hidden sm:inline text-xs ${
                      isEvening ? 'text-[#D6C5B0]' : 'text-[#5C4332]'
                    }`}
                  >
                    {activeItemMeta.subtitle}
                  </span>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Compact Collapsible Bottom Control Dock (<= 15% viewport footprint, solid/rgba surface) */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(900px,94vw)] flex flex-col items-center">
              <button
                type="button"
                onClick={() => setDockCollapsed((prev) => !prev)}
                className={`btn-autumn-soft mb-1.5 px-3 py-1 rounded-t-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  isEvening
                    ? 'bg-[rgba(40,27,20,0.94)] border-[#5B4030] text-[#FAF6EE] hover:bg-[#3B2314]'
                    : 'bg-[rgba(250,246,238,0.95)] border-[#D8CCB8] text-[#3B2314] hover:bg-[#EFE6D5]'
                }`}
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5 text-[#B58932]" aria-hidden="true" />
                    <span>إظهار أدوات المشهد (H)</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5 text-[#B58932]" aria-hidden="true" />
                    <span>إخفاء الأدوات (H)</span>
                  </>
                )}
              </button>

              <AnimatePresence>
                {!dockCollapsed && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 12 }}
                    transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                    className={`w-full rounded-xl border px-3.5 py-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shadow-sm ${
                      isEvening
                        ? 'bg-[rgba(40,27,20,0.94)] border-[#5B4030] text-[#FAF6EE]'
                        : 'bg-[rgba(250,246,238,0.96)] border-[#D8CCB8] text-[#2B1B12]'
                    }`}
                  >
                    {/* Camera Presets */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
                      {CAMERA_TABS.map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActivePreset(tab.id)}
                          className={`btn-autumn-soft min-h-9 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            activePreset === tab.id
                              ? 'bg-[#3B2314] text-[#FAF6EE] border border-[#B58932]'
                              : isEvening
                                ? 'bg-[#332219] text-[#D6C5B0] hover:text-[#FAF6EE] border border-[#5B4030]'
                                : 'bg-[#F3ECE0] text-[#5C4332] hover:text-[#2B1B12] border border-[#DFD2BC]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* Lighting Toggle + Ask Radd CTA */}
                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setLightingMood((m) =>
                            m === 'autumn-day' ? 'candle-evening' : 'autumn-day'
                          )
                        }
                        className={`btn-autumn-soft min-h-9 px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                          isEvening
                            ? 'bg-[#332219] border-[#B58932]/60 text-[#DFBA6A] hover:bg-[#3B2314]'
                            : 'bg-[#FDFBF7] border-[#D8CCB8] text-[#3B2314] hover:bg-[#EFE6D5]'
                        }`}
                      >
                        {lightingMood === 'autumn-day' ? (
                          <>
                            <Flame className="w-3.5 h-3.5 text-[#B65424]" aria-hidden="true" />
                            <span>أمسية الشموع</span>
                          </>
                        ) : (
                          <>
                            <Sun className="w-3.5 h-3.5 text-[#DFBA6A]" aria-hidden="true" />
                            <span>ضوء الخريف</span>
                          </>
                        )}
                      </button>

                      {activeItemMeta.sampleQuestion && (
                        <button
                          type="button"
                          onClick={() => handleAskAbout3DItem(activePreset)}
                          className="btn-autumn-primary min-h-9 px-3.5 py-1.5 rounded-lg bg-[#3B2314] hover:bg-[#2A180D] border border-[#B58932] text-[#FAF6EE] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>استفسر من رَدّ</span>
                          <ArrowUpLeft className="w-3.5 h-3.5 text-[#DFBA6A]" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </main>
        ) : (
          /* FULL RADD AI CHATBOT & STORE RECORDS MODE */
          <main id="top" className="flex-1">
            {/* Hero Header with Progressive Text Reveal & Subtle Golden Glow */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-6 sm:pt-12 sm:pb-8">
              <div className="max-w-3xl">
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="text-sm font-medium text-[#6F523D] mb-2.5"
                >
                  رَدّ (Radd AI)
                  <span aria-hidden="true" className="mx-2 text-[#B58932]">
                    ·
                  </span>
                  دار الوَرّاق للكتب الكلاسيكية
                  <span aria-hidden="true" className="mx-2 text-[#B58932]">
                    ·
                  </span>
                  خدمة قراء موثقة بالعربية
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight [text-wrap:balance] autumn-gold-shimmer autumn-title-glow"
                >
                  مساعد خدمة القراء الذكي لمكتبتك الكلاسيكية
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                  className="mt-3 text-base text-[#5C4332] leading-relaxed max-w-2xl"
                >
                  جرّب محاكي الدردشة التفاعلي للاستعلام عن تتبع طرود الكتب، سياسة الاسترجاع والتغليف
                  بالختم الشمعي، ومواصفات المجلدات وأقلام الريشة استنادًا إلى سجلات المكتبة الموثقة.
                </motion.p>
              </div>
            </section>

            {/* Main Interactive Split Workspace */}
            <section
              id="chatbot-workspace"
              className="max-w-6xl mx-auto px-4 sm:px-6 pb-12"
              aria-label="محاكي الدردشة وقاعدة معرفة متجر الكتب"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Primary Column: Interactive Chatbot Simulator */}
                <InteractiveParchmentCard
                  delay={0.1}
                  className="lg:col-span-7 overflow-hidden flex flex-col"
                >
                  <QuillCornerOrnaments variant="quill" />

                  {/* Chat Header */}
                  <div className="relative z-10 px-5 py-4 border-b border-[#E3D8C5] flex items-center justify-between gap-4 bg-[#FAF6EE]">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#F1E7D4] border border-[#C59B38]/60 flex items-center justify-center text-[#3B2314] shrink-0">
                        <ShieldCheck className="w-5 h-5 text-[#8A621E]" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="font-display text-lg font-bold text-[#2B1B12] truncate">
                          أمين خدمة العملاء · دار الوَرّاق
                        </h2>
                        <p className="text-xs text-[#6F523D] truncate">
                          إجابات مستندة إلى الفهرس والوثائق المعتمدة · استجابة فورية
                        </p>
                      </div>
                    </div>

                    <span className="text-xs font-mono tabular-nums text-[#6F523D] shrink-0">
                      {messages.length} رسائل
                    </span>
                  </div>

                  {/* Quick FAQ Suggestions */}
                  <div className="relative z-10 px-5 py-3 bg-[#F4EDE0]/75 border-b border-[#E3D8C5]">
                    <p className="text-xs font-medium text-[#5C4332] mb-2">
                      أسئلة شائعة سريعة (اضغط للإرسال الفوري):
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_FAQ_SUGGESTIONS.map((faq) => {
                        const isRecentlySent = lastClickedFaq === faq;
                        return (
                          <button
                            key={faq}
                            type="button"
                            onClick={() => handleSelectSample(faq)}
                            className={`btn-autumn-soft min-h-9 px-3 py-1.5 text-xs font-medium border rounded-lg cursor-pointer text-right inline-flex items-center gap-1.5 ${
                              isRecentlySent
                                ? 'bg-[#3B2314] text-[#FAF6EE] border-[#B58932]'
                                : 'text-[#3B2314] bg-[#FDFBF7] hover:bg-[#EFE6D5] hover:border-[#B58932] border-[#D8CCB8]'
                            }`}
                          >
                            {isRecentlySent && (
                              <Check className="w-3.5 h-3.5 text-[#DFBA6A]" aria-hidden="true" />
                            )}
                            <span>{faq}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Messages Thread */}
                  <div
                    className="relative z-10 p-5 space-y-4 h-[380px] sm:h-[420px] overflow-y-auto bg-[#F8F3E8]/55"
                    aria-label="سجل المحادثة"
                  >
                    <AnimatePresence initial={false}>
                      {messages.map((msg) => (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                          className={`flex flex-col ${
                            msg.sender === 'user' ? 'items-start' : 'items-end'
                          }`}
                        >
                          <div
                            className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed transition-shadow duration-200 ${
                              msg.sender === 'user'
                                ? 'bg-[#3B2314] text-[#FAF6EE] border border-[#B58932]/50 shadow-xs'
                                : 'bg-[#FDFBF7] border border-[#D8CCB8] hover:border-[#C59B38]/60 text-[#2B1B12]'
                            }`}
                          >
                            <p className="whitespace-pre-line">{msg.text}</p>

                            {msg.sender === 'bot' && msg.followUps && msg.followUps.length > 0 && (
                              <div className="mt-3 pt-2.5 border-t border-[#E8DEC9] flex flex-wrap gap-1.5">
                                {msg.followUps.map((followUp) => (
                                  <button
                                    key={followUp}
                                    type="button"
                                    onClick={() => handleSelectSample(followUp)}
                                    className="btn-autumn-soft text-xs font-medium text-[#7A5318] hover:text-[#3B2314] hover:underline decoration-[#B58932] underline-offset-2 py-1 px-1.5 rounded cursor-pointer"
                                  >
                                    {followUp}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          <div className="mt-1.5 px-1 flex flex-wrap items-center gap-1.5 text-xs text-[#6F523D]">
                            <span>{msg.sender === 'user' ? 'القارئ' : 'رَدّ'}</span>
                            <span aria-hidden="true" className="text-[#B58932]">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">{msg.timestamp}</span>
                            {msg.sourceTitle && (
                              <>
                                <span aria-hidden="true" className="text-[#B58932]">
                                  ·
                                </span>
                                <span className="text-[#5C4332]">{msg.sourceTitle}</span>
                              </>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    <div ref={chatEndRef} />
                  </div>

                  {/* Validation Feedback + Input Area */}
                  <div className="relative z-10 p-4 sm:p-5 bg-[#FAF6EE] border-t border-[#E3D8C5] space-y-3">
                    <div aria-live="polite">
                      <AnimatePresence mode="wait">
                        {status === 'error' && (
                          <motion.div
                            key="feedback-error"
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            role="alert"
                            className="flex items-start gap-2.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-900"
                          >
                            <AlertCircle
                              className="w-4 h-4 text-red-700 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <div>
                              <span className="font-semibold">خطأ في الإدخال: </span>
                              <span>{feedbackMessage}</span>
                            </div>
                          </motion.div>
                        )}

                        {status === 'success' && (
                          <motion.div
                            key="feedback-success"
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                            role="status"
                            className="flex items-start gap-2.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-950"
                          >
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <div>
                              <span className="font-semibold">تم بنجاح: </span>
                              <span>{feedbackMessage}</span>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <form onSubmit={handleFormSubmit} noValidate className="space-y-2">
                      <label
                        htmlFor="customer-query-input"
                        className="block text-xs font-semibold text-[#3B2314]"
                      >
                        اكتب استفسارك هنا (مثال: حالة الطلب 1042، سياسة استرجاع الكتب، ثلاثية
                        الحكايات)
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <input
                          ref={inputRef}
                          id="customer-query-input"
                          name="customerQuery"
                          type="text"
                          value={query}
                          onChange={(e) => {
                            setQuery(e.target.value);
                            if (status === 'error') {
                              setStatus('idle');
                              setFeedbackMessage('');
                            }
                          }}
                          placeholder="اكتب سؤالك عن كتاب أو رقم الطلب (مثل 1042)..."
                          aria-invalid={status === 'error'}
                          className={`flex-1 min-h-11 rounded-lg border px-3.5 py-2.5 text-sm sm:text-base text-[#2B1B12] placeholder:text-[#8E735E] bg-[#FDFBF7] focus:bg-white transition-all duration-150 focus:outline-none focus:ring-2 ${
                            status === 'error'
                              ? 'border-red-600 focus:border-red-700 focus:ring-red-600/20'
                              : 'border-[#CBBBA0] focus:border-[#3B2314] focus:ring-[#B58932]/30'
                          }`}
                        />
                        <button
                          type="submit"
                          disabled={isLoading}
                          className="btn-autumn-primary min-h-11 px-5 py-2.5 rounded-lg bg-[#3B2314] hover:bg-[#2A180D] disabled:opacity-65 disabled:cursor-not-allowed border border-[#B58932]/70 text-[#FAF6EE] font-semibold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B58932] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF6EE]"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="w-4 h-4 text-[#DFBA6A] animate-spin" aria-hidden="true" />
                              <span>جارٍ الرد...</span>
                            </>
                          ) : (
                            <>
                              <Send className="w-4 h-4 text-[#DFBA6A]" aria-hidden="true" />
                              <span>إرسال الاستفسار</span>
                            </>
                          )}
                        </button>
                      </div>
                    </form>

                    {/* Quick Invalid Input Tests */}
                    <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-[#6F523D]">
                      <span>اختبار التحقق من الأخطاء:</span>
                      <button
                        type="button"
                        onClick={() => void submitQueryText('')}
                        className="btn-autumn-soft text-red-800 hover:underline underline-offset-2 cursor-pointer px-1 rounded"
                      >
                        تجربة حقل فارغ
                      </button>
                      <span aria-hidden="true" className="text-[#B58932]">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFillOnly('@@')}
                        className="btn-autumn-soft text-red-800 hover:underline underline-offset-2 cursor-pointer px-1 rounded"
                      >
                        تعبئة إدخال غير صالح (@@)
                      </button>
                    </div>
                  </div>
                </InteractiveParchmentCard>

                {/* Secondary Column: Verified Bookstore Knowledge Base */}
                <InteractiveParchmentCard
                  as="aside"
                  id="knowledge-base"
                  ariaLabelledBy="kb-heading"
                  delay={0.18}
                  className="lg:col-span-5 p-5 sm:p-6 overflow-hidden"
                >
                  <QuillCornerOrnaments variant="nib" />

                  <div className="relative z-10 flex items-start justify-between gap-3 mb-4">
                    <div>
                      <h2 id="kb-heading" className="font-display text-xl font-bold text-[#2B1B12]">
                        سجلات دار الوَرّاق الموثقة
                      </h2>
                      <p className="text-xs sm:text-sm text-[#5C4332] mt-1">
                        البيانات المعتمدة التي يستند إليها «رَدّ» للإجابة على القراء بدقة.
                      </p>
                    </div>
                  </div>

                  {/* Segmented Tabs */}
                  <div
                    role="tablist"
                    aria-label="أقسام سجلات المكتبة"
                    className="relative z-10 grid grid-cols-3 gap-1 p-1 bg-[#EFE6D5] border border-[#DFD2BC] rounded-lg mb-5"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'policies'}
                      onClick={() => setActiveTab('policies')}
                      className={`btn-autumn-soft min-h-10 px-2.5 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        activeTab === 'policies'
                          ? 'bg-[#FDFBF7] text-[#2B1B12] border border-[#C59B38]/60 shadow-xs'
                          : 'text-[#5C4332] hover:text-[#2B1B12]'
                      }`}
                    >
                      <ScrollText className="w-3.5 h-3.5 shrink-0 text-[#8A621E]" aria-hidden="true" />
                      <span>السياسات</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'orders'}
                      onClick={() => setActiveTab('orders')}
                      className={`btn-autumn-soft min-h-10 px-2.5 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        activeTab === 'orders'
                          ? 'bg-[#FDFBF7] text-[#2B1B12] border border-[#C59B38]/60 shadow-xs'
                          : 'text-[#5C4332] hover:text-[#2B1B12]'
                      }`}
                    >
                      <BookOpen className="w-3.5 h-3.5 shrink-0 text-[#8A621E]" aria-hidden="true" />
                      <span>الطلبات</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeTab === 'products'}
                      onClick={() => setActiveTab('products')}
                      className={`btn-autumn-soft min-h-10 px-2.5 py-1.5 text-xs font-semibold rounded-md inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        activeTab === 'products'
                          ? 'bg-[#FDFBF7] text-[#2B1B12] border border-[#C59B38]/60 shadow-xs'
                          : 'text-[#5C4332] hover:text-[#2B1B12]'
                      }`}
                    >
                      <Feather className="w-3.5 h-3.5 shrink-0 text-[#8A621E]" aria-hidden="true" />
                      <span>الكتب والأقلام</span>
                    </button>
                  </div>

                  {/* Tab Panels with smooth crossfade */}
                  <AnimatePresence mode="wait">
                    {activeTab === 'policies' && (
                      <motion.div
                        key="tab-policies"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="relative z-10 divide-y divide-[#E6DAC6]"
                        role="tabpanel"
                      >
                        {STORE_POLICIES.map((policy) => (
                          <div
                            key={policy.id}
                            className="py-3.5 first:pt-0 last:pb-0 transition-colors hover:bg-[#F7F0E2]/50 rounded-md px-1.5 -mx-1.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="text-sm font-semibold text-[#2B1B12]">{policy.title}</h3>
                              <button
                                type="button"
                                onClick={() => handleSelectSample(policy.sampleQuestion)}
                                className="btn-autumn-soft text-xs font-semibold text-[#8A621E] hover:text-[#3B2314] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer px-1.5 py-0.5 rounded"
                              >
                                <span>اسأل عنها</span>
                                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <p className="mt-1 text-xs text-[#5C4332] leading-relaxed">
                              {policy.summary}
                            </p>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeTab === 'orders' && (
                      <motion.div
                        key="tab-orders"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="relative z-10 divide-y divide-[#E6DAC6]"
                        role="tabpanel"
                      >
                        {STORE_ORDERS.map((order) => (
                          <div
                            key={order.orderId}
                            className="py-3.5 first:pt-0 last:pb-0 transition-colors hover:bg-[#F7F0E2]/50 rounded-md px-1.5 -mx-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-semibold text-[#2B1B12]">
                                طلب{' '}
                                <span className="font-mono tabular-nums text-[#8A621E]">
                                  #{order.orderId}
                                </span>
                                <span aria-hidden="true" className="mx-1.5 text-[#CBBBA0]">
                                  ·
                                </span>
                                <span className="font-normal text-[#5C4332]">
                                  {order.customerFirstName} ({order.city})
                                </span>
                              </p>
                              <button
                                type="button"
                                onClick={() => handleSelectSample(`تتبع الطلب رقم ${order.orderId}`)}
                                className="btn-autumn-soft text-xs font-semibold text-[#8A621E] hover:text-[#3B2314] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer px-1.5 py-0.5 rounded"
                              >
                                <span>تتبع</span>
                                <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <p className="mt-1 text-xs text-[#5C4332]">
                              {order.itemsSummary}
                              <span aria-hidden="true" className="mx-1.5 text-[#B58932]">
                                ·
                              </span>
                              <span>{order.status}</span>
                            </p>
                          </div>
                        ))}
                      </motion.div>
                    )}

                    {activeTab === 'products' && (
                      <motion.div
                        key="tab-products"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -4 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="relative z-10 divide-y divide-[#E6DAC6]"
                        role="tabpanel"
                      >
                        {STORE_PRODUCTS.map((product) => (
                          <div
                            key={product.id}
                            className="py-3.5 first:pt-0 last:pb-0 transition-colors hover:bg-[#F7F0E2]/50 rounded-md px-1.5 -mx-1.5"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <h3 className="text-sm font-semibold text-[#2B1B12]">{product.name}</h3>
                              <span className="font-mono tabular-nums text-xs font-semibold text-[#8A621E] shrink-0">
                                {product.priceSar} ر.س
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-[#5C4332]">
                              {product.availability}
                              <span aria-hidden="true" className="mx-1.5 text-[#B58932]">
                                ·
                              </span>
                              <span>{product.warranty}</span>
                            </p>
                            <button
                              type="button"
                              onClick={() => handleSelectSample(product.sampleQuestion)}
                              className="btn-autumn-soft mt-2 text-xs font-semibold text-[#8A621E] hover:text-[#3B2314] inline-flex items-center gap-1 cursor-pointer px-1.5 py-0.5 rounded"
                            >
                              <span>استعلام عن المواصفات</span>
                              <ArrowUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </InteractiveParchmentCard>
              </div>
            </section>

            {/* Project Overview & Testing Guide — Scroll-Reveal Cards */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <InteractiveParchmentCard
                  id="project-overview"
                  scrollReveal
                  delay={0}
                  className="p-6 overflow-hidden"
                >
                  <QuillCornerOrnaments variant="quill" />
                  <div className="relative z-10">
                    <h2 className="font-display text-xl font-bold text-[#2B1B12] mb-3">
                      بطاقة مشروع رَدّ (Radd AI)
                    </h2>
                    <dl className="divide-y divide-[#EAE0CE] text-sm">
                      <div className="py-2.5 flex justify-between gap-4">
                        <dt className="text-[#6F523D]">اسم المشروع</dt>
                        <dd className="font-semibold text-[#2B1B12]">رَدّ (Radd AI)</dd>
                      </div>
                      <div className="py-2.5 flex flex-col gap-1">
                        <dt className="text-[#6F523D]">فكرة المشروع</dt>
                        <dd className="text-[#5C4332] leading-relaxed">
                          منصة ذكية لخدمة العملاء باللغة العربية تساعد المتاجر الإلكترونية ومكتبات
                          الكتب الكلاسيكية على الرد الفوري والدقيق استنادًا إلى البيانات الموثقة.
                        </dd>
                      </div>
                      <div className="py-2.5 flex flex-col gap-1">
                        <dt className="text-[#6F523D]">المستخدم المستهدف</dt>
                        <dd className="text-[#5C4332] leading-relaxed">
                          قراء وعملاء المتجر للحصول على إجابات فورية، وأصحاب المتاجر وموظفو خدمة
                          العملاء لتنظيم الاستفسارات المتكررة.
                        </dd>
                      </div>
                    </dl>
                  </div>
                </InteractiveParchmentCard>

                <InteractiveParchmentCard
                  id="testing-steps"
                  scrollReveal
                  delay={0.08}
                  className="p-6 overflow-hidden"
                >
                  <QuillCornerOrnaments variant="nib" />
                  <div className="relative z-10">
                    <h2 className="font-display text-xl font-bold text-[#2B1B12] mb-3">
                      طريقة اختبار الوظيفة الأساسية
                    </h2>
                    <ol className="space-y-2.5 text-sm text-[#5C4332] leading-relaxed">
                      <li className="flex gap-2.5">
                        <span className="font-mono tabular-nums font-semibold text-[#8A621E] shrink-0">
                          01.
                        </span>
                        <span>
                          <strong className="text-[#2B1B12]">اختبار المشهد ثلاثي الأبعاد:</strong>{' '}
                          تصفح مكتبة دار الوَرّاق من تبويب «المكتبة ثلاثية الأبعاد»، واضغط على الكتاب
                          المفتوح أو قلم الريشة أو طرد #1042 للاستفسار عنها فورًا.
                        </span>
                      </li>
                      <li className="flex gap-2.5">
                        <span className="font-mono tabular-nums font-semibold text-[#8A621E] shrink-0">
                          02.
                        </span>
                        <span>
                          <strong className="text-[#2B1B12]">اختبار رسالة الخطأ:</strong> اضغط على
                          «إرسال الاستفسار» والحقل فارغ أو أدخل رموزًا مثل <code>@@</code> للتأكد من
                          ظهور تنبيه الخطأ الأحمر.
                        </span>
                      </li>
                      <li className="flex gap-2.5">
                        <span className="font-mono tabular-nums font-semibold text-[#8A621E] shrink-0">
                          03.
                        </span>
                        <span>
                          <strong className="text-[#2B1B12]">اختبار النجاح والرد الموثق:</strong>{' '}
                          اكتب <code>أين وصل طلبي رقم 1042؟</code> أو اختر سؤالًا من الأسئلة الشائعة
                          لرؤية الرد الموثق ورسالة النجاح الخضراء.
                        </span>
                      </li>
                    </ol>
                  </div>
                </InteractiveParchmentCard>
              </div>
            </section>

            <footer className="border-t border-[#D8CCB8] bg-[#FAF6EE]">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#6F523D]">
                <p>رَدّ (Radd AI) — واجهة ويب أولية باللغة العربية RTL بطابع خريفي كلاسيكي</p>
                <p>يعمل محليًا في المتصفح دون تسجيل دخول أو دفع إلكتروني أو قاعدة بيانات خارجية</p>
              </div>
            </footer>
          </main>
        )}
      </div>
    </MotionConfig>
  );
}
