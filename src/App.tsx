import { T } from './components/SiteTranslation';
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  ChevronDown,
  ClipboardPaste,
  Download,
  FileCheck2,
  FileCode2,
  FileImage,
  FileText,
  FileUp,
  Italic,
  Layers,
  Plus,
  Mail,
  Minimize2,
  Presentation,
  ShieldCheck,
  Table,
  Printer,
  Redo2,
  RotateCcw,
  Scissors,
  Sliders,
  Sparkles,
  Trash2,
  Undo2,
  X, Lock, PenLine, Unlock } from 'lucide-react';
import { ToolArticle } from './components/ToolArticle';
import { ToolDirectory } from './components/ToolDirectory';
import { AudioVideoTools } from './components/AudioVideoTools';
import { RelatedGuides } from './components/SharedLandingSections';
import { AllToolsMenu } from './components/AllToolsMenu';
import { TranslationProvider, useLanguageCatalog } from './components/SiteTranslation';
import { translateStatus } from './data/statusTranslations';
import TOOL_CONTENT from './data/toolContent.json';
import TOOL_FORMATS from './data/toolFormats.json';
import AUDIO_VIDEO_TOOLS from './data/audioVideoTools.json';
import { AdditionalToolsModal, UtilityToolId } from './components/AdditionalToolsModal';
import { CookieConsent } from './components/CookieConsent';
import { LegalDocType, LegalModal } from './components/LegalModal';
import { PdfPreview } from './components/PdfPreview';
import type { ActivePlatformTool } from './components/PdfToolsSuite';
import { Home } from './components/Home';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { HOME_FAQ, SAMPLE_DOCUMENT_TEXT } from './data/seoContent';
import { translate } from './data/i18n';
import { TOOLS_SEO, getToolFromPathname } from './data/toolsSeo';
import {
  AlignmentOption,
  DEFAULT_PDF_SETTINGS,
  FontFamilyOption,
  MarginOption,
  OrientationOption,
  PageNumberOption,
  PageSizeOption,
  PdfSettings,
} from './types/pdf';
import { generatePdfBlob, paginateText } from './utils/pdfGenerator';

const AUTOSAVE_TEXT_KEY = 'mypdfbuilder_draft_text_v1';
const AUTOSAVE_PREF_KEY = 'mypdfbuilder_autosave_enabled_v2';
const LEGACY_AUTOSAVE_PREF_KEY = 'mypdfbuilder_autosave_enabled_v1';
const THEME_KEY = 'mypdfbuilder_theme_v1';
const LANG_KEY = 'mypdfbuilder_lang_v1';
const MAX_TXT_BYTES = 5 * 1024 * 1024;
const PdfToolsSuite = lazy(() => import('./components/PdfToolsSuite').then(({ PdfToolsSuite: component }) => ({ default: component })));

const PLATFORM_TABS: { id: ActivePlatformTool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'text-to-pdf', label: 'Text to PDF', icon: FileText },
  { id: 'jpg-to-pdf', label: 'JPG to PDF', icon: FileImage },
  { id: 'merge-pdf', label: 'Merge PDF', icon: Layers },
  { id: 'split-pdf', label: 'Split PDF', icon: Scissors },
  { id: 'compress-pdf', label: 'Compress PDF', icon: Minimize2 },
  { id: 'pdf-to-jpg', label: 'PDF to JPG', icon: FileImage },
  { id: 'pdf-to-text', label: 'PDF to Text', icon: BookOpen },
  { id: 'html-to-pdf', label: 'HTML to PDF', icon: FileCode2 },
  { id: 'word-to-pdf', label: 'Word to PDF', icon: FileText },
  { id: 'powerpoint-to-pdf', label: 'PowerPoint to PDF', icon: Presentation },
  { id: 'excel-to-pdf', label: 'Excel to PDF', icon: Table },
  { id: 'pdf-to-word', label: 'PDF to Word', icon: FileText },
  { id: 'pdf-to-powerpoint', label: 'PDF to PowerPoint', icon: Presentation },
  { id: 'pdf-to-excel', label: 'PDF to Excel', icon: Table },
  { id: 'pdf-to-pdfa', label: 'PDF Archive Metadata', icon: ShieldCheck },
  { id: 'edit-pdf', label: 'Edit PDF', icon: FileText },
  { id: 'sign-pdf', label: 'Sign PDF', icon: PenLine },
  { id: 'protect-pdf', label: 'Protect PDF', icon: Lock },
  { id: 'unlock-pdf', label: 'Unlock PDF', icon: Unlock },
];

const UI_TRANSLATIONS: Record<string, { dir: 'ltr' | 'rtl'; cta: string; start: string; upload: string; choose: string; tools: string; how: string; faq: string; contact: string }> = {
  en: { dir: 'ltr', cta: 'Create PDF Free', start: 'Start Creating PDF', upload: 'Upload TXT File', choose: 'Choose files', tools: 'Every PDF Tool You Need on MyPDFBuilder', how: 'How to Convert Text to PDF in 3 Simple Steps', faq: 'Frequently Asked Questions', contact: 'Contact Us' },
  es: { dir: 'ltr', cta: 'Crear PDF Gratis', start: 'Empezar a Crear PDF', upload: 'Subir Archivo TXT', choose: 'Elegir archivos', tools: 'Todas las Herramientas PDF en MyPDFBuilder', how: 'Cómo Convertir Texto a PDF en 3 Pasos', faq: 'Preguntas Frecuentes', contact: 'Contáctanos' },
  fr: { dir: 'ltr', cta: 'Créer un PDF Gratuit', start: 'Créer un PDF', upload: 'Importer TXT', choose: 'Choisir des fichiers', tools: 'Tous les Outils PDF sur MyPDFBuilder', how: 'Comment Convertir Texte en PDF en 3 Étapes', faq: 'Questions Fréquentes', contact: 'Contactez-nous' },
  de: { dir: 'ltr', cta: 'PDF Kostenlos Erstellen', start: 'PDF Erstellen', upload: 'TXT Hochladen', choose: 'Dateien wählen', tools: 'Alle PDF-Tools auf MyPDFBuilder', how: 'Text in PDF Umwandeln in 3 Schritten', faq: 'Häufig Gestellte Fragen', contact: 'Kontakt' },
  hi: { dir: 'ltr', cta: 'मुफ़्त PDF बनाएं', start: 'PDF बनाना शुरू करें', upload: 'TXT फ़ाइल अपलोड करें', choose: 'फ़ाइलें चुनें', tools: 'MyPDFBuilder पर सभी PDF टूल्स', how: '3 आसान चरणों में टेक्स्ट को PDF में बदलें', faq: 'अक्सर पूछे जाने वाले प्रश्न', contact: 'संपर्क करें' },
  pt: { dir: 'ltr', cta: 'Criar PDF Grátis', start: 'Começar a Criar PDF', upload: 'Enviar Arquivo TXT', choose: 'Escolher arquivos', tools: 'Todas as Ferramentas PDF no MyPDFBuilder', how: 'Como Converter Texto para PDF em 3 Passos', faq: 'Perguntas Frequentes', contact: 'Fale Conosco' },
  zh: { dir: 'ltr', cta: '免费创建 PDF', start: '开始创建 PDF', upload: '上传 TXT 文件', choose: '选择文件', tools: 'MyPDFBuilder 全部 PDF 工具', how: '3 个简单步骤将文本转换为 PDF', faq: '常见问题', contact: '联系我们' },
  ar: { dir: 'rtl', cta: 'إنشاء PDF مجاناً', start: 'ابدأ إنشاء PDF', upload: 'رفع ملف TXT', choose: 'اختر الملفات', tools: 'جميع أدوات PDF على MyPDFBuilder', how: 'كيفية تحويل النص إلى PDF في 3 خطوات', faq: 'الأسئلة الشائعة', contact: 'اتصل بنا' },
  ja: { dir: 'ltr', cta: '無料でPDF作成', start: 'PDFを作成開始', upload: 'TXTをアップロード', choose: 'ファイルを選択', tools: 'MyPDFBuilderのすべてのPDFツール', how: '3ステップでテキストをPDFに変換', faq: 'よくある質問', contact: 'お問い合わせ' },
  ko: { dir: 'ltr', cta: '무료 PDF 만들기', start: 'PDF 만들기 시작', upload: 'TXT 파일 업로드', choose: '파일 선택', tools: 'MyPDFBuilder의 모든 PDF 도구', how: '3단계로 텍스트를 PDF로 변환하기', faq: '자주 묻는 질문', contact: '문의하기' },
  ru: { dir: 'ltr', cta: 'Создать PDF Бесплатно', start: 'Создать PDF', upload: 'Загрузить TXT', choose: 'Выбрать файлы', tools: 'Все Инструменты PDF на MyPDFBuilder', how: 'Как Конвертировать Текст в PDF за 3 Шага', faq: 'Частые Вопросы', contact: 'Связаться с нами' },
  it: { dir: 'ltr', cta: 'Crea PDF Gratis', start: 'Inizia a Creare PDF', upload: 'Carica File TXT', choose: 'Scegli file', tools: 'Tutti gli Strumenti PDF su MyPDFBuilder', how: 'Come Convertire Testo in PDF in 3 Passaggi', faq: 'Domande Frequenti', contact: 'Contattaci' },
  tr: { dir: 'ltr', cta: 'Ücretsiz PDF Oluştur', start: 'PDF Oluşturmaya Başla', upload: 'TXT Dosyası Yükle', choose: 'Dosyaları seç', tools: 'MyPDFBuilder Tüm PDF Araçları', how: '3 Adımda Metni PDF’ye Dönüştürme', faq: 'Sıkça Sorulan Sorular', contact: 'İletişim' },
  id: { dir: 'ltr', cta: 'Buat PDF Gratis', start: 'Mulai Buat PDF', upload: 'Unggah File TXT', choose: 'Pilih file', tools: 'Semua Alat PDF di MyPDFBuilder', how: 'Cara Mengubah Teks ke PDF dalam 3 Langkah', faq: 'Pertanyaan Umum', contact: 'Hubungi Kami' },
  bn: { dir: 'ltr', cta: 'বিনামূল্যে PDF তৈরি করুন', start: 'PDF তৈরি শুরু করুন', upload: 'TXT ফাইল আপলোড', choose: 'ফাইল বাছুন', tools: 'MyPDFBuilder-এর সব PDF টুলস', how: '৩টি সহজ ধাপে টেক্সটকে PDF-এ রূপান্তর করুন', faq: 'সচরাচর জিজ্ঞাসিত প্রশ্ন', contact: 'যোগাযোগ করুন' },
};

export default function App() {
  const [lang, setLang] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved && UI_TRANSLATIONS[saved] ? saved : 'en';
    } catch {
      return 'en';
    }
  });
  const t = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en;
  useLanguageCatalog(lang);
  const tr = (phrase: string) => translate(lang, phrase);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = t.dir;
    try { localStorage.setItem(LANG_KEY, lang); } catch {}
  }, [lang, t.dir]);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const [activePlatformTool, setActivePlatformTool] = useState<ActivePlatformTool>(() =>
    typeof window !== 'undefined' ? getToolFromPathname(window.location.pathname) : 'text-to-pdf'
  );

  const [currentPath, setCurrentPath] = useState(() => window.location.pathname);
  const isDirectory = /^\/tools\/?$/.test(currentPath);
  const isHome = currentPath === '/' || isDirectory;
  const audioVideoPath = currentPath.replace(/^\/+|\/+$/g, '').toLowerCase();
  const audioVideoPrefix = audioVideoPath === 'media' || audioVideoPath.startsWith('media/') ? 'media' : 'audio-video-tools';
  const isAudioVideoPage = audioVideoPath === audioVideoPrefix || audioVideoPath.startsWith(`${audioVideoPrefix}/`);
  const audioVideoSlug = audioVideoPath.startsWith(`${audioVideoPrefix}/`) ? audioVideoPath.slice(`${audioVideoPrefix}/`.length) : null;
  const audioVideoTool = AUDIO_VIDEO_TOOLS.find((tool) => tool.slug === audioVideoSlug);
  const isPdfToolPage = !isHome && !isAudioVideoPage;
  const editorRoute = currentPath.replace(/^\/+|\/+$/g, '');
  const activeSeo = editorRoute === 'crop-pdf' ? { ...TOOLS_SEO['edit-pdf'], slug: 'crop-pdf', name: 'Crop PDF', h1: 'Crop PDF Pages', seoTitle: 'Crop PDF Pages Online Free | MyPDFBuilder', seoDescription: 'Crop PDF pages online free. Trim margins with a preview or percentages, on one page or all pages, right in your browser.' }
    : editorRoute === 'watermark-pdf' ? { ...TOOLS_SEO['edit-pdf'], slug: 'watermark-pdf', name: 'Watermark PDF', h1: 'Add a Watermark to PDF', seoTitle: 'Add Watermark to PDF Online Free | MyPDFBuilder', seoDescription: 'Add a text or image watermark to a PDF free. Set size, color, opacity, angle and position, right in your browser.' }
    : TOOLS_SEO[activePlatformTool];
  const activeToolName = tr(activeSeo.name);
  const localizedHeroDescription = tr('Choose a file or drag & drop it here.');

  useEffect(() => {
    const title = isAudioVideoPage
      ? (audioVideoTool?.seoTitle || 'Audio & Video Tools | MyPDFBuilder')
      : isDirectory ? 'All PDF Tools – Free Online | MyPDFBuilder' : isHome ? 'MyPDFBuilder – Free Online Client-Side PDF Tools & Text to PDF Converter' : activeSeo.seoTitle;
    const description = isAudioVideoPage
      ? (audioVideoTool?.seoDescription || 'Convert, compress and extract compatible media files locally with MyPDFBuilder Audio & Video Tools.')
      : isHome ? 'Create, combine and convert documents with free browser PDF tools. Explore formats, settings and practical PDF guides.' : activeSeo.seoDescription;
    document.title = title;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', description);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', description);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', description);
    const canon = document.querySelector('link[rel="canonical"]');
    const canonicalUrl = isAudioVideoPage
      ? `https://mypdfbuilder.com/audio-video-tools/${audioVideoTool ? `${audioVideoTool.slug}/` : ''}`
      : isDirectory ? 'https://mypdfbuilder.com/tools/' : isHome ? 'https://mypdfbuilder.com/' : `https://mypdfbuilder.com/${activeSeo.slug}/`;
    if (canon) canon.setAttribute('href', canonicalUrl);
    const ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl) ogUrl.setAttribute('content', canonicalUrl);
    const twitterUrl = document.querySelector('meta[name="twitter:url"]');
    if (twitterUrl) twitterUrl.setAttribute('content', canonicalUrl);
  }, [activeSeo, activePlatformTool, lang, activeToolName, localizedHeroDescription, isHome, isDirectory, isAudioVideoPage, audioVideoTool]);

  useEffect(() => {
    const onPop = () => {
      setCurrentPath(window.location.pathname);
      setActivePlatformTool(getToolFromPathname(window.location.pathname));
      setStatusBanner(null);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  const [convertDropdownOpen, setConvertDropdownOpen] = useState(false);
  const [allToolsDropdownOpen, setAllToolsDropdownOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const desktopNavRef = useRef<HTMLElement>(null);
  const allToolsMenuRef = useRef<HTMLElement>(null);
  const allToolsTriggerRef = useRef('all-tools-trigger');
  const headerRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const closeMenus = () => {
      setConvertDropdownOpen(false);
      setAllToolsDropdownOpen(false);
      setMobileMenuOpen(false);
    };
    const onPointer = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) setMobileMenuOpen(false);
      if (!desktopNavRef.current?.contains(event.target as Node) && !allToolsMenuRef.current?.contains(event.target as Node) && !(event.target as Element).closest('#mobile-tools-trigger')) {
        setConvertDropdownOpen(false);
        setAllToolsDropdownOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const trigger = convertDropdownOpen ? 'convert-menu-trigger' : allToolsDropdownOpen ? allToolsTriggerRef.current : mobileMenuOpen ? 'mobile-menu-trigger' : null;
      if (trigger) {
        closeMenus();
        document.getElementById(trigger)?.focus();
      }
    };
    window.addEventListener('pointerdown', onPointer);
    window.addEventListener('keydown', onKey);
    window.addEventListener('popstate', closeMenus);
    return () => {
      window.removeEventListener('pointerdown', onPointer);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', closeMenus);
    };
  }, [convertDropdownOpen, allToolsDropdownOpen, mobileMenuOpen]);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const [activeToolModal, setActiveToolModal] = useState<UtilityToolId>(null);

  const [legacyDraftRestored] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTOSAVE_PREF_KEY) === null
        && localStorage.getItem(LEGACY_AUTOSAVE_PREF_KEY) === 'true'
        && localStorage.getItem(AUTOSAVE_TEXT_KEY) !== null;
    } catch {
      return false;
    }
  });

  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(AUTOSAVE_PREF_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [text, setText] = useState<string>(() => {
    try {
      const currentPreference = localStorage.getItem(AUTOSAVE_PREF_KEY);
      const shouldRestoreLegacyDraft = currentPreference === null
        && localStorage.getItem(LEGACY_AUTOSAVE_PREF_KEY) === 'true';
      const saved = (currentPreference === 'true' || shouldRestoreLegacyDraft)
        ? localStorage.getItem(AUTOSAVE_TEXT_KEY)
        : null;
      return saved !== null ? saved : SAMPLE_DOCUMENT_TEXT;
    } catch {
      return SAMPLE_DOCUMENT_TEXT;
    }
  });

  const [history, setHistory] = useState<string[]>([text]);
  const [historyIdx, setHistoryIdx] = useState<number>(0);

  const updateTextWithHistory = useCallback(
    (nextText: string) => {
      setText(nextText);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        if (sliced[sliced.length - 1] === nextText) return sliced;
        const updated = [...sliced, nextText].slice(-50);
        setHistoryIdx(updated.length - 1);
        return updated;
      });
    },
    [historyIdx]
  );

  const handleUndo = () => {
    if (historyIdx > 0) {
      const nextIdx = historyIdx - 1;
      setHistoryIdx(nextIdx);
      setText(history[nextIdx]);
    }
  };

  const handleRedo = () => {
    if (historyIdx < history.length - 1) {
      const nextIdx = historyIdx + 1;
      setHistoryIdx(nextIdx);
      setText(history[nextIdx]);
    }
  };

  useEffect(() => {
    try {
      localStorage.setItem(AUTOSAVE_PREF_KEY, String(autoSaveEnabled));
      if (autoSaveEnabled) localStorage.setItem(AUTOSAVE_TEXT_KEY, text);
      else localStorage.removeItem(AUTOSAVE_TEXT_KEY);
      localStorage.removeItem(LEGACY_AUTOSAVE_PREF_KEY);
    } catch {
      // ignore
    }
  }, [text, autoSaveEnabled]);

  const clearSavedStorage = () => {
    try {
      localStorage.removeItem(AUTOSAVE_TEXT_KEY);
    } catch {
      // ignore
    }
    setStatusBanner({ type: 'success', message: 'Saved browser draft cleared.' });
  };

  const [settings, setSettings] = useState<PdfSettings>(DEFAULT_PDF_SETTINGS);
  const updateSetting = <K extends keyof PdfSettings>(key: K, value: PdfSettings[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const [uploadedFilename, setUploadedFilename] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toolFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingDropRef = useRef<{ tool: ActivePlatformTool; files: File[] } | null>(null);
  const [pickerReady, setPickerReady] = useState(false);
  const registerToolPicker = useCallback((input: HTMLInputElement | null) => {
    toolFileInputRef.current = input;
    setPickerReady(Boolean(input));
  }, []);
  const editorRef = useRef<HTMLTextAreaElement>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (legacyDraftRestored) {
      setStatusBanner({
        type: 'success',
        message: 'An older draft was restored for this session. Auto-Save is off; enable it to keep changes after refresh.',
      });
    }
  }, [legacyDraftRestored]);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [contactForm, setContactForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [contactStatus, setContactStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const stats = useMemo(() => {
    const characters = text.length;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const lines = text === '' ? 0 : text.split(/\r\n|\r|\n/).length;
    return { characters, words, lines };
  }, [text]);

  const selectPlatformTool = (tool: ActivePlatformTool) => {
    if (tool !== activePlatformTool) pendingDropRef.current = null;
    setActivePlatformTool(tool);
    setStatusBanner(null);
    setIsDragging(false);
    if (typeof window !== 'undefined') {
      const targetPath = `/${TOOLS_SEO[tool].slug}/`;
      if (window.location.pathname !== targetPath) {
        window.history.pushState({ tool }, '', targetPath);
        setCurrentPath(targetPath);
      }
    }
    setConvertDropdownOpen(false);
    setAllToolsDropdownOpen(false);
    setMobileMenuOpen(false);
    requestAnimationFrame(() => document.getElementById('generator')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  const getActiveFileInput = () => (activePlatformTool === 'text-to-pdf' ? fileInputRef.current : toolFileInputRef.current);

  const openActiveFilePicker = () => {
    setStatusBanner(null);
    const input = getActiveFileInput();
    if (input) input.click();
    else setStatusBanner({ type: 'error', message: tr('The file picker is still loading. Please try again in a moment.') });
  };

  const handleSharedFileDrop = (files: File[]) => {
    setStatusBanner(null);
    const input = getActiveFileInput();
    if (files.length === 0) return;
    if (!input) {
      pendingDropRef.current = { tool: activePlatformTool, files };
      return;
    }

    const acceptedTypes = input.accept.split(',').map((value) => value.trim().toLowerCase()).filter(Boolean);
    const accepted = files.filter((file) => acceptedTypes.some((type) => {
      if (type.startsWith('.')) return file.name.toLowerCase().endsWith(type);
      if (type.endsWith('/*')) return file.type.toLowerCase().startsWith(type.slice(0, -1));
      return file.type.toLowerCase() === type;
    }));
    if (accepted.length !== files.length) {
      setStatusBanner({ type: 'error', message: `${tr('Some files do not match this tool’s accepted file types.')}: ${input.accept}` });
      if (accepted.length === 0) return;
    }

    const selectedFiles = input.multiple ? accepted : accepted.slice(0, 1);
    const transfer = new DataTransfer();
    selectedFiles.forEach((file) => transfer.items.add(file));
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };

  useEffect(() => {
    const pending = pendingDropRef.current;
    if (pickerReady && pending?.tool === activePlatformTool && toolFileInputRef.current) {
      pendingDropRef.current = null;
      handleSharedFileDrop(pending.files);
    }
  }, [pickerReady, activePlatformTool]);

  const validateFileSelection = (event: React.FormEvent<HTMLElement>) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'file' || !input.files?.length) return;
    const extensions = input.accept.split(',').map((type) => type.trim().toLowerCase()).filter((type) => type.startsWith('.'));
    const files = Array.from(input.files);
    const limit = activePlatformTool === 'text-to-pdf' ? 5
      : ['powerpoint-to-pdf', 'excel-to-pdf'].includes(activePlatformTool) ? 15
      : ['pdf-to-word', 'pdf-to-powerpoint', 'pdf-to-excel', 'pdf-to-pdfa', 'edit-pdf', 'sign-pdf'].includes(activePlatformTool) && !input.accept.includes('image/') ? 25
      : ['protect-pdf', 'unlock-pdf'].includes(activePlatformTool) ? 50
      : null;
    const invalid = extensions.length > 0 && files.some((file) => !extensions.some((extension) => file.name.toLowerCase().endsWith(extension)));
    const tooLarge = limit !== null && files.some((file) => file.size > limit * 1024 * 1024);
    if (invalid || tooLarge) {
      event.stopPropagation();
      input.value = '';
      setStatusBanner({ type: 'error', message: invalid ? `Unsupported file. Choose a file matching ${extensions.join(', ')}.` : `File exceeds the ${limit} MB limit.` });
    }
  };

  const handleSharedDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleSharedDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    handleSharedFileDrop(Array.from(event.dataTransfer.files));
  };

  const processTxtFile = (file: File) => {
    setStatusBanner(null);
    const isTxtExtension = file.name.toLowerCase().endsWith('.txt');
    const isPlainMime = file.type === '' || file.type === 'text/plain';
    if (!isTxtExtension && !isPlainMime) {
      setStatusBanner({ type: 'error', message: tr('Invalid file type. Please upload a valid .txt plain text file.') });
      return;
    }
    if (file.size > MAX_TXT_BYTES) {
      setStatusBanner({ type: 'error', message: tr('File exceeds the 5 MB browser limit.') });
      return;
    }
    const safeName = file.name.replace(/[<>:"/\\|?*\x00-\x1F]/g, '').slice(0, 100) || 'imported.txt';
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      updateTextWithHistory(content);
      setUploadedFilename(safeName);
      const baseTitle = safeName.replace(/\.txt$/i, '');
      if (baseTitle) updateSetting('title', baseTitle);
      setStatusBanner({ type: 'success', message: `${tr('Loaded')} "${safeName}" (${content.length.toLocaleString()} ${tr('characters')}).` });
    };
    reader.readAsText(file);
  };

  const handlePasteClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const clipText = await navigator.clipboard.readText();
        if (clipText) {
          updateTextWithHistory(clipText);
          setStatusBanner({ type: 'success', message: tr('Pasted text from clipboard.') });
          return;
        }
      }
      editorRef.current?.focus();
      setStatusBanner({ type: 'error', message: tr('Clipboard access blocked. Click in the editor and press Ctrl+V / Cmd+V.') });
    } catch {
      editorRef.current?.focus();
      setStatusBanner({ type: 'error', message: tr('Clipboard access blocked. Click in the editor and press Ctrl+V / Cmd+V.') });
    }
  };

  const handleGeneratePdf = async () => {
    if (!text.trim()) {
      setStatusBanner({ type: 'error', message: tr('Please enter or upload some text before generating a PDF.') });
      return;
    }
    setIsGenerating(true);
    setStatusBanner(null);
    try {
      const { blob, filename, pageCount } = await generatePdfBlob(text, settings);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      setStatusBanner({
        type: 'success',
        message: `Generated "${filename}" (${pageCount} ${pageCount === 1 ? 'page' : 'pages'}). Download started.`,
      });
    } catch (err) {
      setStatusBanner({ type: 'error', message: err instanceof Error ? err.message : tr('PDF generation failed.') });
    } finally {
      setIsGenerating(false);
    }
  };

  const handlePrintDocument = () => {
    if (!text.trim()) {
      setStatusBanner({ type: 'error', message: tr('Please enter or upload some text before printing.') });
      return;
    }
    const { pages, formattedDate } = paginateText(text, settings);
    const printWin = window.open('', '_blank', 'width=900,height=700');
    if (!printWin) {
      window.print();
      return;
    }
    const escapeHtml = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    const safeHex = (c: string, fallback: string) => (/^#[0-9A-Fa-f]{6}$/.test(c) ? c : fallback);
    const safeBg = safeHex(settings.backgroundColor, '#FFFFFF');
    const safeColor = safeHex(settings.fontColor, '#1E293B');
    const pagesHtml = pages
      .map(
        (lines, i) => `
        <div class="print-page" style="background:${safeBg}; text-align:${settings.alignment}; font-family:${settings.fontFamily}; font-size:${settings.fontSize}pt; line-height:${settings.lineSpacing}; color:${safeColor}; font-weight:${settings.isBold ? 'bold' : 'normal'}; font-style:${settings.isItalic ? 'italic' : 'normal'};">
          <div class="meta-row"><span>${escapeHtml(settings.headerText)}</span><span>${settings.includeDate ? escapeHtml(formattedDate) : ''}</span></div>
          <div class="body">${lines.map((l) => `<div>${l === '' ? '&nbsp;' : escapeHtml(l)}</div>`).join('')}</div>
          <div class="meta-row"><span>${escapeHtml(settings.footerText)}</span><span>${
          settings.pageNumbering === 'page-of' ? `Page ${i + 1} of ${pages.length}` : settings.pageNumbering === 'slash' ? `${i + 1} / ${pages.length}` : ''
        }</span></div>
        </div>`
      )
      .join('');
    printWin.document.write(`<!doctype html><html><head><title>${escapeHtml(settings.title || 'Document')}</title>
      <style>@page { size: ${settings.pageSize} ${settings.orientation}; margin: 0; } body { margin: 0; } .print-page { box-sizing: border-box; width: 100%; min-height: 100vh; padding: ${
      settings.margins === 'narrow' ? '12mm' : settings.margins === 'wide' ? '30mm' : '20mm'
    }; page-break-after: always; display: flex; flex-direction: column; justify-content: space-between; } .meta-row { display: flex; justify-content: space-between; font-size: 9pt; color: #64748B; } .body { flex: 1; margin: 6mm 0; }</style></head><body>${pagesHtml}</body></html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => printWin.print(), 250);
  };

  const handleResetEditor = () => {
    updateTextWithHistory('');
    setSettings(DEFAULT_PDF_SETTINGS);
    setUploadedFilename(null);
    setStatusBanner({ type: 'success', message: tr('Editor and formatting settings reset.') });
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactForm.name.trim() || !contactForm.email.trim() || !contactForm.message.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactForm.email.trim())) {
      setContactStatus({ type: 'error', message: tr('Please provide a valid name, email address, and message.') });
      return;
    }
    const subject = contactForm.subject.trim() || 'MyPDFBuilder support request';
    const body = `${contactForm.message.trim()}\n\nFrom: ${contactForm.name.trim()} (${contactForm.email.trim()})`;
    window.location.href = `mailto:support@mypdfbuilder.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setContactStatus({ type: 'success', message: tr('Your email application should open with a draft. Review it and send it there to contact support.') });
  };

  return (
    <TranslationProvider language={lang}><div id="home" data-product={isAudioVideoPage ? 'media' : 'pdf'} className="min-h-screen bg-white text-ink transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* iLovePDF-inspired Sticky Header with Mega Dropdowns */}
      <SiteHeader
        product={isAudioVideoPage ? 'media' : isPdfToolPage || isDirectory ? 'pdf' : null}
        tr={tr} lang={lang} onLanguage={setLang}
        darkMode={darkMode} onToggleTheme={() => setDarkMode((value) => !value)}
        headerRef={headerRef} navRef={desktopNavRef}
        convertOpen={convertDropdownOpen} allOpen={allToolsDropdownOpen} mobileOpen={mobileMenuOpen}
        onConvert={() => { setConvertDropdownOpen((open) => !open); setAllToolsDropdownOpen(false); }}
        onAll={(trigger) => { allToolsTriggerRef.current = trigger; setMobileMenuOpen(false); setConvertDropdownOpen(false); setAllToolsDropdownOpen((open) => !open); }}
        onMobile={() => { setMobileMenuOpen((open) => !open); setAllToolsDropdownOpen(false); setConvertDropdownOpen(false); }}
        menu={(allToolsDropdownOpen || convertDropdownOpen) && <AllToolsMenu convertOnly={convertDropdownOpen} tr={tr} onSelect={selectPlatformTool} menuRef={allToolsMenuRef} />}
      />

      <main>
        {isHome && !isDirectory && <Home tr={tr} onMergeDrop={(files) => { selectPlatformTool('merge-pdf'); pendingDropRef.current = { tool: 'merge-pdf', files }; }} />}
        {isDirectory && <ToolDirectory tabs={PLATFORM_TABS} tr={tr} />}
        {isAudioVideoPage && <AudioVideoTools slug={audioVideoTool?.slug || null} />}
        {isPdfToolPage && <section className="mpb-wrap pb-6 pt-7 sm:pt-9">
            <>
              <nav aria-label={tr("Breadcrumb")} className="mb-2 text-xs text-slate-500 dark:text-slate-400">
                <a href="/" className="hover:text-indigo-600"><T text={"MyPDFBuilder"} /></a>{" "}{"›"}{" "}<a href="/tools/" className="hover:text-indigo-600">{tr("All PDF Tools")}</a>{" "}{"›"}{" "}{activeToolName}
              </nav>
              <h1 className="text-3xl font-bold leading-tight sm:text-[2.75rem]">{tr(activeSeo.h1)}</h1>
              <p className="mt-3 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-300">{editorRoute === 'crop-pdf' ? <T text={"Adjust the visible page boundary using a preview or percentage controls."} /> : editorRoute === 'watermark-pdf' ? <T text={"Place a text or image watermark on selected PDF pages."} /> : tr(TOOL_CONTENT[activePlatformTool].intro)}</p>
            </>
        </section>}

        {isPdfToolPage && <section id="generator" onChangeCapture={validateFileSelection} className="scroll-mt-32 border-y border-indigo-100 bg-indigo-50/50 py-6 dark:border-slate-800 dark:bg-slate-900/40 sm:py-8">
          <div className="mx-auto grid max-w-7xl items-start gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(230px,1fr)_minmax(0,2fr)] lg:px-8">
            <div className="min-w-0">
              <div
                onDragOver={handleSharedDragOver}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
                }}
                onDrop={handleSharedDrop}
                id="upload-zone"
                className={`rounded-3xl border-2 border-dashed bg-white px-6 py-10 text-center transition dark:bg-slate-900 ${
                  isDragging
                    ? 'border-indigo-500 ring-2 ring-indigo-500/30'
                    : 'border-indigo-300 hover:border-indigo-500 dark:border-indigo-900'
                }`}
              >
                <div className="mx-auto flex max-w-md flex-col items-center">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white"><FileUp className="h-6 w-6" /></span>
                    <h2 className="text-xl font-extrabold tracking-tight">{activeToolName}</h2>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                    {tr('Select a file from your device or drop it here.')}
                  </p>
                  <button
                    type="button"
                    onClick={openActiveFilePicker}
                    disabled={activePlatformTool !== 'text-to-pdf' && !pickerReady}
                    className="mt-6 inline-flex w-full max-w-xs items-center justify-center gap-2 rounded-[10px] bg-indigo-600 px-8 py-4 text-base font-semibold text-white transition hover:bg-indigo-700"
                  >
                    <Plus className="h-5 w-5" />
                    <span>{t.choose}</span>
                  </button>
                  <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{tr('Or drag and drop files here')}</p>
                  <p className="mt-3 text-xs font-semibold text-slate-600 dark:text-slate-300">{tr(TOOL_FORMATS[activePlatformTool])}</p>
                </div>
              </div>
            </div>
            <div className="min-w-0">
              <h2 className="mb-4 text-xl font-bold text-slate-900 dark:text-slate-100">{activeToolName}</h2>

            {statusBanner && (
              <div
                role="status"
                className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-sm font-medium ${
                  statusBanner.type === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200'
                    : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200'
                }`}
              >
                <span>{translateStatus(lang, statusBanner.message)}</span>
                <button type="button" onClick={() => setStatusBanner(null)} aria-label={tr('Dismiss notification')} className="ml-4 rounded p-1 hover:bg-black/5">
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {activePlatformTool !== 'text-to-pdf' ? (
              <Suspense fallback={<div role="status" aria-live="polite" className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">{tr('Loading PDF tool…')}</div>}>
                <PdfToolsSuite
                  key={activePlatformTool}
                  activeTool={activePlatformTool}
                  language={lang}
                  filePickerInputRef={registerToolPicker}
                  onSendTextToEditor={(extracted) => {
                    updateTextWithHistory(extracted);
                    selectPlatformTool('text-to-pdf');
                    setStatusBanner({ type: 'success', message: tr('Loaded extracted PDF text into the Text to PDF editor.') });
                  }}
                />
              </Suspense>
            ) : (
              <div>
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                      {tr('Text to PDF Editor & Live Customizer')}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {tr('Type, paste, or drop a .txt file below. Customize layout and download your PDF in one click.')}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                      <input
                        type="checkbox"
                        checked={autoSaveEnabled}
                        onChange={(e) => setAutoSaveEnabled(e.target.checked)}
                        className="h-3.5 w-3.5 accent-indigo-600"
                      />
                      {tr('Auto-Save Draft Locally')}
                    </label>
                    <button
                      type="button"
                      onClick={clearSavedStorage}
                      className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {tr('Clear Saved Data')}
                    </button>
                  </div>
                </div>

                <div className="grid min-w-0 gap-6 2xl:grid-cols-12">
                  <div className="min-w-0 space-y-6 2xl:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition dark:border-slate-800 dark:bg-slate-900">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".txt,text/plain"
                            aria-label={tr('Upload a plain text file')}
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) processTxtFile(file);
                              e.target.value = '';
                            }}
                          />
                          <button type="button" onClick={handlePasteClipboard} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                            <ClipboardPaste className="h-3.5 w-3.5" /> {tr('Paste')}
                          </button>
                          <button type="button" onClick={() => updateTextWithHistory(SAMPLE_DOCUMENT_TEXT)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
                            <Sparkles className="h-3.5 w-3.5" /> {tr('Sample')}
                          </button>
                          <button type="button" onClick={() => { updateTextWithHistory(''); setUploadedFilename(null); }} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-slate-700">
                            <Trash2 className="h-3.5 w-3.5" /> {tr('Clear')}
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" onClick={handleUndo} disabled={historyIdx <= 0} aria-label={tr('Undo')} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"><Undo2 className="h-3.5 w-3.5" /></button>
                          <button type="button" onClick={handleRedo} disabled={historyIdx >= history.length - 1} aria-label={tr('Redo')} className="rounded-lg border border-slate-200 p-1.5 disabled:opacity-40 dark:border-slate-700"><Redo2 className="h-3.5 w-3.5" /></button>
                        </div>
                      </div>

                      {uploadedFilename && (
                        <div className="mb-3 flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-800">
                          <span className="flex items-center gap-1.5 font-medium"><FileCheck2 className="h-4 w-4 text-emerald-600" /> {tr('Imported file:')} {uploadedFilename}</span>
                          <button type="button" onClick={() => setUploadedFilename(null)} aria-label={tr('Clear filename badge')}><X className="h-3.5 w-3.5" /></button>
                        </div>
                      )}

                      <textarea
                        ref={editorRef}
                        value={text}
                        onChange={(e) => updateTextWithHistory(e.target.value)}
                        rows={12}
                        aria-label={tr('Document text editor')}
                        placeholder={tr('Type or paste your text here, or drag and drop a .txt file...')}
                        className="custom-scrollbar min-w-0 w-full resize-y rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-sm leading-relaxed focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                      />

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <div className="flex items-center gap-4">
                          <span><strong className="text-slate-800 dark:text-slate-200">{stats.characters.toLocaleString()}</strong> {tr('characters')}</span>
                          <span><strong className="text-slate-800 dark:text-slate-200">{stats.words.toLocaleString()}</strong> {tr('words')}</span>
                          <span><strong className="text-slate-800 dark:text-slate-200">{stats.lines.toLocaleString()}</strong> {tr('lines')}</span>
                        </div>
                        <span>{tr('TXT files up to 5 MB')}</span>
                      </div>
                    </div>

                    <PdfPreview text={text} settings={settings} language={lang} />
                  </div>

                  <div className="min-w-0 2xl:col-span-5">
                    <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                        <Sliders className="h-4 w-4 text-indigo-600" />
                        <h3 className="text-base font-bold">{tr('PDF Customization')}</h3>
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label htmlFor="doc-title" className="mb-1 block text-xs font-semibold">{tr('Document Title (Filename)')}</label>
                          <input id="doc-title" type="text" value={settings.title} onChange={(e) => updateSetting('title', e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950" />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="font-family" className="mb-1 block text-xs font-semibold">{tr('Font Family')}</label>
                            <select id="font-family" value={settings.fontFamily} onChange={(e) => updateSetting('fontFamily', e.target.value as FontFamilyOption)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                              <option value="Helvetica">{tr("Helvetica")}</option>
                              <option value="Arial">{tr("Arial")}</option>
                              <option value="Times New Roman">{tr("Times New Roman")}</option>
                              <option value="Courier">{tr("Courier")}</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="font-size" className="mb-1 block text-xs font-semibold">{tr('Font Size')} ({settings.fontSize}{" "}<T text={"pt)"} /></label>
                            <input id="font-size" type="range" min={8} max={24} step={1} value={settings.fontSize} onChange={(e) => updateSetting('fontSize', Number(e.target.value))} className="mt-2 w-full accent-indigo-600" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="font-color" className="mb-1 block text-xs font-semibold">{tr('Font Color')}</label>
                            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                              <input id="font-color" type="color" value={settings.fontColor} onChange={(e) => updateSetting('fontColor', e.target.value)} className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0" />
                              <span className="font-mono text-xs">{settings.fontColor}</span>
                            </div>
                          </div>
                          <div>
                            <label htmlFor="bg-color" className="mb-1 block text-xs font-semibold">{tr('Page Background')}</label>
                            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                              <input id="bg-color" type="color" value={settings.backgroundColor} onChange={(e) => updateSetting('backgroundColor', e.target.value)} className="h-6 w-7 cursor-pointer border-0 bg-transparent p-0" />
                              <span className="font-mono text-xs">{settings.backgroundColor}</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="page-size" className="mb-1 block text-xs font-semibold">{tr('Page Size')}</label>
                            <select id="page-size" value={settings.pageSize} onChange={(e) => updateSetting('pageSize', e.target.value as PageSizeOption)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                              <option value="A4">{tr("A4 (210×297 mm)")}</option>
                              <option value="A3">{tr("A3 (297×420 mm)")}</option>
                              <option value="Letter">{tr("Letter (8.5×11 in)")}</option>
                              <option value="Legal">{tr("Legal (8.5×14 in)")}</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="orientation" className="mb-1 block text-xs font-semibold">{tr('Orientation')}</label>
                            <select id="orientation" value={settings.orientation} onChange={(e) => updateSetting('orientation', e.target.value as OrientationOption)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                              <option value="portrait">{tr('Portrait')}</option>
                              <option value="landscape">{tr('Landscape')}</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="margins" className="mb-1 block text-xs font-semibold">{tr('Page Margins')}</label>
                            <select id="margins" value={settings.margins} onChange={(e) => updateSetting('margins', e.target.value as MarginOption)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                              <option value="normal">{tr('Normal')}{" "}{tr("(20 mm)")}</option>
                              <option value="narrow">{tr('Narrow')}{" "}{tr("(12 mm)")}</option>
                              <option value="wide">{tr('Wide')}{" "}{tr("(30 mm)")}</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="line-spacing" className="mb-1 block text-xs font-semibold">{tr('Line Spacing')}</label>
                            <select id="line-spacing" value={settings.lineSpacing} onChange={(e) => updateSetting('lineSpacing', Number(e.target.value))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950">
                              <option value={1.0}>1.0 ({tr('Single')})</option>
                              <option value={1.15}>1.15</option>
                              <option value={1.5}>1.5</option>
                              <option value={1.8}>1.8</option>
                              <option value={2.0}>2.0 ({tr('Double')})</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <span className="mb-1 block text-xs font-semibold">{tr('Text Alignment')}</span>
                            <div className="grid grid-cols-4 gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-950">
                              {([
                                { id: 'left', icon: AlignLeft, label: 'Align left' },
                                { id: 'center', icon: AlignCenter, label: 'Align center' },
                                { id: 'right', icon: AlignRight, label: 'Align right' },
                                { id: 'justify', icon: AlignJustify, label: 'Justify' },
                              ] as const).map(({ id, icon: Icon, label }) => (
                                <button key={id} type="button" aria-label={tr(label)} title={tr(label)} onClick={() => updateSetting('alignment', id as AlignmentOption)} className={`flex items-center justify-center rounded-lg py-1.5 ${settings.alignment === id ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'}`}>
                                  <Icon className="h-3.5 w-3.5" />
                                </button>
                              ))}
                            </div>
                          </div>
                          <div>
                            <span className="mb-1 block text-xs font-semibold">{tr('Font Style')}</span>
                            <div className="grid grid-cols-2 gap-1.5">
                              <button type="button" onClick={() => updateSetting('isBold', !settings.isBold)} className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold ${settings.isBold ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950'}`}><Bold className="h-3.5 w-3.5" /> {tr('Bold')}</button>
                              <button type="button" onClick={() => updateSetting('isItalic', !settings.isItalic)} className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold ${settings.isItalic ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950'}`}><Italic className="h-3.5 w-3.5" /> {tr('Italic')}</button>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="header-text" className="mb-1 block text-xs font-semibold">{tr('Header Text')}</label>
                            <input id="header-text" type="text" value={settings.headerText} onChange={(e) => updateSetting('headerText', e.target.value)} placeholder={tr('Optional header')} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
                          </div>
                          <div>
                            <label htmlFor="footer-text" className="mb-1 block text-xs font-semibold">{tr('Footer Text')}</label>
                            <input id="footer-text" type="text" value={settings.footerText} onChange={(e) => updateSetting('footerText', e.target.value)} placeholder={tr('Optional footer')} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950" />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="page-numbering" className="mb-1 block text-xs font-semibold">{tr('Page Numbering')}</label>
                            <select id="page-numbering" value={settings.pageNumbering} onChange={(e) => updateSetting('pageNumbering', e.target.value as PageNumberOption)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950">
                              <option value="page-of">{tr('Page 1 of N')}</option>
                              <option value="slash">{tr("1 / N")}</option>
                              <option value="none">{tr('None')}</option>
                            </select>
                          </div>
                          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950">
                            <input type="checkbox" checked={settings.includeDate} onChange={(e) => updateSetting('includeDate', e.target.checked)} className="h-4 w-4 accent-indigo-600" />
                            {tr('Include Date')}
                          </label>
                        </div>

                        <div className="space-y-2.5 pt-2">
                          <button type="button" onClick={handleGeneratePdf} disabled={isGenerating} className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-700 disabled:opacity-60">
                            <Download className="h-4 w-4" />
                            {isGenerating ? tr('Generating PDF...') : tr('Generate & Download PDF')}
                          </button>
                          <div className="grid grid-cols-2 gap-2.5">
                            <button type="button" onClick={handlePrintDocument} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Printer className="h-4 w-4" /> {tr('Print Document')}</button>
                            <button type="button" onClick={handleResetEditor} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><RotateCcw className="h-4 w-4" /> {tr('Reset Editor')}</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            </div>
          </div>
        </section>}

        {isPdfToolPage && <section aria-label={tr('Tool navigation')} className="mpb-wrap py-8">
          <h2 className="mb-3 text-xl font-bold">{tr('All PDF Tools')}</h2>
          <div className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap">
            {PLATFORM_TABS.map(({ id, label, icon: Icon }) => (
              <a key={id} href={`/${TOOLS_SEO[id].slug}/`} onClick={(event) => {
                if (event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
                  event.preventDefault();
                  selectPlatformTool(id);
                }
              }} aria-current={activePlatformTool === id ? 'page' : undefined}
                className={`inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-[10px] border px-3 py-2 text-sm font-semibold ${activePlatformTool === id ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 hover:border-indigo-400 dark:border-slate-700'}`}>
                <Icon className="h-3.5 w-3.5" /> {tr(label)}
              </a>
            ))}
          </div>
        </section>}
        {isPdfToolPage && <ToolArticle tool={activePlatformTool} route={editorRoute} />}

        {isHome && !isDirectory && <RelatedGuides tr={tr} />}
        {/* FAQ */}
        {isHome && !isDirectory && <section id="faq" className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="mpb-h2 text-center">{t.faq}</h2>
          <p className="mt-3 text-center"><a href="/faq/" className="text-sm font-semibold text-indigo-600 hover:underline dark:text-indigo-400">{tr('All questions and answers')}</a></p>
          <div className="mt-8 space-y-3">
            {HOME_FAQ.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.question} className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpenFaqIdx(isOpen ? null : idx)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold sm:text-base">
                    <span>{tr(item.question)}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && <div className="border-t border-slate-100 px-5 py-4 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">{tr(item.answer)}</div>}
                </div>
              );
            })}
          </div>
        </section>}

        {/* Contact */}
        {isHome && !isDirectory && <section id="contact" className="border-t border-slate-200 bg-slate-50 py-14 dark:border-slate-800 dark:bg-slate-900/40">
          <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2.5">
                <Mail className="h-5 w-5 text-indigo-600" />
                <h2 className="text-2xl font-bold">{t.contact}</h2>
              </div>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {tr('Questions or feedback? This form opens your email application; messages are not sent to a website server. You can also email')} <a href="mailto:support@mypdfbuilder.com" className="font-semibold text-indigo-600 underline"><T text={"support@mypdfbuilder.com"} /></a>.
              </p>
              {contactStatus && (
                <div role={contactStatus.type === 'error' ? 'alert' : 'status'} aria-live={contactStatus.type === 'error' ? 'assertive' : 'polite'} className={`mt-4 rounded-xl border px-4 py-3 text-sm ${contactStatus.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`}>
                  {tr(contactStatus.message)}
                </div>
              )}
              <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label htmlFor="contact-name" className="text-sm font-medium">{tr('Name')}<input id="contact-name" type="text" autoComplete="name" required maxLength={100} placeholder={tr('Your name')} value={contactForm.name} onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950" /></label>
                  <label htmlFor="contact-email" className="text-sm font-medium">{tr('Email')}<input id="contact-email" type="email" autoComplete="email" required maxLength={254} placeholder={tr("you@example.com")} value={contactForm.email} onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950" /></label>
                </div>
                <label htmlFor="contact-subject" className="block text-sm font-medium">{tr('Subject')}<input id="contact-subject" type="text" maxLength={150} placeholder={tr('Subject (optional)')} value={contactForm.subject} onChange={(e) => setContactForm((p) => ({ ...p, subject: e.target.value }))} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950" /></label>
                <label htmlFor="contact-message" className="block text-sm font-medium">{tr('Message')}<textarea id="contact-message" rows={4} required maxLength={10000} placeholder={tr('Write your message...')} value={contactForm.message} onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))} className="mt-1 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950" /></label>
                <button type="submit" className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">{tr('Send Message')}</button>
              </form>
            </div>
          </div>
        </section>}
      </main>



      <SiteFooter tr={tr} lang={lang} onLanguage={setLang} onCookiePolicy={() => setLegalDoc('cookies')} onUtility={setActiveToolModal} />

      <LegalModal docType={legalDoc} language={lang} onClose={() => setLegalDoc(null)} />
      <AdditionalToolsModal
        activeTool={activeToolModal}
        language={lang}
        onClose={() => setActiveToolModal(null)}
        editorText={text}
        onApplyToEditor={(next) => {
          updateTextWithHistory(next);
          selectPlatformTool('text-to-pdf');
          setStatusBanner({ type: 'success', message: 'Updated editor text from utility tool.' });
        }}
      />
      <CookieConsent language={lang} onOpenCookiePolicy={() => setLegalDoc('cookies')} />
    </div></TranslationProvider>
  );
}
