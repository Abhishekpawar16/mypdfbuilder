import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, AudioLines, AudioWaveform, Captions, CheckCircle2, ChevronDown, Clapperboard, FileAudio, FileVideo, Film, Search, ShieldCheck, Trash2, Upload, Video, X, Zap, type LucideIcon } from 'lucide-react';
import { useSiteTranslation } from './SiteTranslation';
import { MEDIA_ICONS, mediaGroupFor, type MediaGroupTitle } from '../data/catalog';
import { RelatedGuides } from './SharedLandingSections';
import tools from '../data/audioVideoTools.json';
import CATEGORIES from '../data/mediaCategories.json';

const categoryOf = (slug: string) => {
  const category = CATEGORIES.find((item) => item.tools.includes(slug)) || CATEGORIES[0];
  return { url: `/${category.slug}/`, name: category.name };
};
import MEDIA_DETAILS from '../data/mediaDetails.json';

type AudioVideoTool = (typeof tools)[number] & { extensions?: string[]; target?: string };
type Category = 'All Tools' | MediaGroupTitle;
type AudioMode = 'audio-wav' | 'audio-compress';
type ToolMode = 'video-webm' | 'extract-audio' | 'audio-trim' | 'video-trim' | 'audio-merge' | 'audio-info' | 'video-info' | 'subtitle-convert' | AudioMode;
type AudioOptions = { sampleRate: number; channels: 1 | 2; bitDepth: 8 | 16 };

const categories: Category[] = ['All Tools', 'Audio Tools', 'Video Tools', 'Transcription & Subtitles'];
const categoryParams: Record<string, Category> = { audio: 'Audio Tools', video: 'Video Tools', subtitles: 'Transcription & Subtitles' };
const MAX_AUDIO_DURATION = 300;
const EMPTY_OPTIONS: AudioOptions = { sampleRate: 22050, channels: 1, bitDepth: 16 };
const videoExts = new Set(['mp4', 'm4v', 'mov', 'mkv', 'webm', 'avi']);
const audioExts = new Set(['mp3', 'wav', 'wave', 'm4a', 'aac', 'ogg', 'oga', 'flac', 'wma', 'webm']);

function extensionOf(name: string) {
  return name.toLowerCase().split('.').pop() || '';
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toolHref(slug: string) {
  return `/audio-video-tools/${slug}/`;
}

function isAcceptedFile(file: File, tool: AudioVideoTool) {
  const ext = extensionOf(file.name);
  if (tool.extensions?.length && !tool.extensions.includes(`.${ext}`)) return false;
  if (tool.mode === 'subtitle-convert') return ext === 'srt' || ext === 'vtt';
  if (tool.mode === 'audio-info') return audioExts.has(ext) || file.type.startsWith('audio/');
  if (tool.mode === 'video-info') return videoExts.has(ext) || file.type.startsWith('video/');
  if (tool.mode === 'audio-merge') return ext === 'wav' || ext === 'wave' || ['audio/wav', 'audio/x-wav', 'audio/wave'].includes(file.type);
  if (tool.mode === 'audio-trim') return audioExts.has(ext) || file.type.startsWith('audio/');
  if (tool.mode === 'video-trim') return videoExts.has(ext) || file.type.startsWith('video/');
  if (tool.mode === 'video-webm' || tool.mode === 'extract-audio') return videoExts.has(ext) || file.type.startsWith('video/');
  if (tool.mode === 'audio-compress') return ext === 'wav' || ext === 'wave' || ['audio/wav', 'audio/x-wav', 'audio/wave'].includes(file.type);
  return audioExts.has(ext) || file.type.startsWith('audio/');
}

function subtitleConversion(source: string, target: 'srt' | 'vtt') {
  const normalized = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  const blocks = normalized.split(/\n{2,}/).map((block) => block.trim()).filter(Boolean);
  const stamp = '(?:\\d{2}:)?\\d{2}:\\d{2}[,.]\\d{3}';
  const timing = new RegExp(`${stamp}\\s*-->\\s*${stamp}`);
  const cues = blocks.filter((block) => timing.test(block));
  if (!cues.length) throw new Error('No valid subtitle cues were found. Check the SRT or WebVTT file.');
  if (target === 'vtt') {
    const converted = cues.map((cue) => cue.replace(/(\d{2}:)?(\d{2}:\d{2}),(\d{3})/g, (_match, hours, rest, milliseconds) => `${hours || ''}${rest}.${milliseconds}`));
    return `WEBVTT\n\n${converted.join('\n\n')}\n`;
  }
  const converted = cues.map((cue, index) => {
    const lines = cue.split('\n');
    const timingIndex = lines.findIndex((line) => line.includes('-->'));
    if (timingIndex < 0) return '';
    // WebVTT allows cue settings after the end time (e.g. align:start). SRT does not.
    const timingOnly = lines[timingIndex].match(timing)?.[0] ?? lines[timingIndex];
    const srtTiming = timingOnly.replace(/(\d{2}:)?(\d{2}:\d{2})\.(\d{3})/g, (_match, hours, rest, milliseconds) => `${hours || '00:'}${rest},${milliseconds}`);
    return `${index + 1}\n${srtTiming}\n${lines.slice(timingIndex + 1).join('\n')}`;
  }).filter(Boolean);
  return `${converted.join('\n\n')}\n`;
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function writeText(data: DataView, offset: number, value: string) {
  for (let i = 0; i < value.length; i += 1) data.setUint8(offset + i, value.charCodeAt(i));
}

async function makeWav(source: AudioBuffer, options: AudioOptions, report: (fraction: number) => void) {
  if (!source.length || source.duration <= 0) throw new Error('The audio file contains no samples.');
  const frames = Math.ceil(source.length * options.sampleRate / source.sampleRate);
  if (source.duration > MAX_AUDIO_DURATION) throw new Error('This browser tool supports audio up to five minutes.');
  const bytesPerSample = options.bitDepth / 8;
  const dataBytes = frames * options.channels * bytesPerSample;
  if (dataBytes > 120 * 1024 * 1024) throw new Error('The selected WAV settings would create a file larger than 120 MB. Choose a lower sample rate or fewer channels.');
  const output = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(output);
  writeText(view, 0, 'RIFF'); view.setUint32(4, 36 + dataBytes, true); writeText(view, 8, 'WAVE');
  writeText(view, 12, 'fmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true);
  view.setUint16(22, options.channels, true); view.setUint32(24, options.sampleRate, true);
  view.setUint32(28, options.sampleRate * options.channels * bytesPerSample, true);
  view.setUint16(32, options.channels * bytesPerSample, true); view.setUint16(34, options.bitDepth, true);
  writeText(view, 36, 'data'); view.setUint32(40, dataBytes, true);
  const inputs = Array.from({ length: Math.min(source.numberOfChannels, 2) }, (_, channel) => source.getChannelData(channel));
  const sampleStep = source.sampleRate / options.sampleRate;
  const blockFrames = 16384;
  for (let start = 0; start < frames; start += blockFrames) {
    const stop = Math.min(frames, start + blockFrames);
    for (let frame = start; frame < stop; frame += 1) {
      const sourcePosition = Math.min(source.length - 1, frame * sampleStep);
      const sourceFrame = Math.floor(sourcePosition);
      const nextFrame = Math.min(source.length - 1, sourceFrame + 1);
      const fraction = sourcePosition - sourceFrame;
      const interpolate = (samples: Float32Array | undefined, fallback = 0) => samples
        ? samples[sourceFrame] + (samples[nextFrame] - samples[sourceFrame]) * fraction
        : fallback;
      const left = interpolate(inputs[0]);
      const right = interpolate(inputs[1], left);
      const selected = options.channels === 1 ? [(left + right) / 2] : [left, right];
      for (let channel = 0; channel < options.channels; channel += 1) {
        const sample = Math.max(-1, Math.min(1, selected[channel] ?? 0));
        const index = 44 + (frame * options.channels + channel) * bytesPerSample;
        if (options.bitDepth === 8) view.setUint8(index, Math.round((sample + 1) * 127.5));
        else view.setInt16(index, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true);
      }
    }
    report(stop / frames);
    await new Promise<void>((resolve) => window.setTimeout(resolve, 0));
  }
  return new Blob([output], { type: 'audio/wav' });
}

function audioSettings(mode: ToolMode, profile: string, convert: AudioOptions): AudioOptions {
  if (mode !== 'audio-compress') return convert;
  if (profile === 'small') return { sampleRate: 16000, channels: 1, bitDepth: 8 };
  if (profile === 'quality') return { sampleRate: 44100, channels: 2, bitDepth: 16 };
  return { sampleRate: 22050, channels: 1, bitDepth: 16 };
}

function chooseAudioMime() {
  const choices = [
    { mime: 'audio/webm;codecs=opus', extension: 'webm' },
    { mime: 'audio/ogg;codecs=opus', extension: 'ogg' },
    { mime: 'audio/mp4', extension: 'm4a' },
  ];
  return choices.find(({ mime }) => MediaRecorder.isTypeSupported(mime)) || null;
}

function ToolCard({ tool, tr }: { tool: AudioVideoTool; tr: (phrase: string) => string }) {
  const Icon = MEDIA_ICONS[tool.slug] || Film;
  return <a href={toolHref(tool.slug)} data-product="media" className="mpb-tool-card">
    <span className="mpb-card-icon"><Icon className="h-5 w-5" aria-hidden="true" /></span>
    <h3 className="mpb-card-title">{tr(tool.name)}</h3>
    <p className="mpb-card-description">{tr(tool.description)}</p>
    <p className="col-start-2 mt-1 text-xs font-medium text-slate-500">{tr(tool.inputLabel)} <span aria-hidden="true" className="rtl:hidden">→</span> {tr(tool.outputLabel)}</p>
  </a>;
}

export function AudioVideoTools({ slug }: { slug: string | null }) {
  const tr = useSiteTranslation();
  const selected = tools.find((tool) => tool.slug === slug) || null;
  return <div className="av-page">
    {selected ? <AudioVideoWorkspace key={selected.slug} tool={selected} tr={tr} /> : <AudioVideoLanding tr={tr} />}
  </div>;
}

const groupNotes: Record<MediaGroupTitle, { Icon: LucideIcon; text: string }> = {
  'Audio Tools': { Icon: AudioWaveform, text: 'Convert, cut, merge and inspect sound files.' },
  'Video Tools': { Icon: Clapperboard, text: 'Compress, convert, trim and inspect clips.' },
  'Transcription & Subtitles': { Icon: Captions, text: 'Convert subtitle files between SRT and WebVTT.' },
};

const faqItems: [string, string][] = [
      ['Which audio and video formats are supported?', 'The tools accept the formats shown on each page. Whether a file can be decoded or recorded depends on the codecs supported by your browser and device.'],
      ['How do I convert audio files?', 'Choose a format-specific WAV converter or the general Audio Converter to WAV. The output settings let you choose sample rate, channel count and bit depth.'],
      ['Can I trim or merge audio?', 'Audio Cutter exports a selected time range as WAV. Merge WAV Audio joins two to ten WAV files in the order shown on the page.'],
      ['What does video compression do?', 'It records a playable video as WebM with a selected resolution and quality profile. The output may be larger when the source is already efficient.'],
      ['Can I extract audio from video?', 'Yes. The Extract Audio tool records the video audio track in an audio-only format supported by your browser.'],
      ['Does MyPDFBuilder transcribe speech or generate subtitles?', 'No speech recognition service is configured. SRT and WebVTT files can be converted between formats, but audio is not transcribed and subtitles are not generated.'],
      ['What are the file size and duration limits?', 'Audio tools accept up to 50 MB and five minutes. Video tools accept up to 100 MB and ten minutes. Each page displays its own limits.'],
      ['Are my files uploaded or stored?', 'No. These media tools process selected files in the browser. Removing a file clears it from the tool workspace; the browser does not send it to MyPDFBuilder.'],
      ['Do I need to install software?', 'No installation is required. Use a current browser that supports the selected media format.'],
    ];

function AudioVideoLanding({ tr }: { tr: (phrase: string) => string }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category>(() => categoryParams[new URLSearchParams(window.location.search).get('category') || ''] || 'All Tools');
  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return tools.filter((tool) => {
      const matchesCategory = category === 'All Tools' || mediaGroupFor(tool) === category;
      return matchesCategory && `${tool.name} ${tool.description} ${tool.inputLabel} ${tool.outputLabel} ${tool.formats}`.toLowerCase().includes(normalized);
    });
  }, [query, category]);
  const popularTools = tools.filter((tool) => tool.popular);
  return <>
    <section className="border-b border-media-100 bg-media-50/60 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="mpb-wrap grid items-center gap-8 py-10 sm:py-14 lg:grid-cols-[1.1fr_.9fr]">
        <div>
          <h1 className="text-4xl font-bold leading-[1.05] sm:text-5xl">{tr('Free Online Audio & Video Tools')}</h1>
          <p className="mpb-lead mt-4 max-w-xl">{tr('Convert, compress, trim, extract and inspect audio and video files with browser-based tools.')}</p>
          <p className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-media-700 dark:text-media-300">{CATEGORIES.map((category) => <a key={category.slug} className="underline" href={`/${category.slug}/`}>{category.name}</a>)}</p>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500 dark:text-slate-400">{tr('Files are processed on your device when your browser supports the selected format. Speech transcription is not available.')}</p>
          <label className="relative mt-6 block max-w-xl"><span className="sr-only">{tr('Search audio and video tools')}</span><Search className="pointer-events-none absolute start-4 top-1/2 h-5 w-5 -translate-y-1/2 text-media-600" aria-hidden="true" /><input aria-label={tr('Search audio and video tools')} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') document.getElementById('tools')?.scrollIntoView({ behavior: 'smooth' }); }} placeholder={tr('Search audio and video tools...')} className="mpb-input pe-4 ps-12 focus:border-media-500 focus:ring-media-100 dark:focus:ring-media-950" /></label>
        </div>
        <div className="rounded-3xl bg-ink p-5 text-white sm:p-6 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
          <div aria-hidden="true" className="flex h-24 items-center justify-between gap-1">
            {[20, 36, 58, 44, 72, 96, 64, 40, 80, 52, 30, 62, 88, 70, 46, 28, 54, 76, 50, 32, 60, 42, 24, 16].map((height, index) => <span key={index} style={{ height: `${height}%` }} className={`block w-full rounded-full ${index < 14 ? 'bg-media-400' : 'bg-white/20'}`} />)}
          </div>
          <h2 className="mt-4 text-lg font-semibold">{tr('Start with a common task')}</h2>
          <ul className="mt-2 grid gap-x-4 sm:grid-cols-2">{popularTools.map((tool) => { const Icon = MEDIA_ICONS[tool.slug] || Film; return <li key={tool.slug}><a href={toolHref(tool.slug)} className="flex min-h-11 items-center gap-2.5 text-sm font-semibold hover:underline"><Icon className="h-4 w-4 shrink-0 text-media-300" aria-hidden="true" />{tr(tool.name)}</a></li>; })}</ul>
        </div>
      </div>
    </section>

    <section id="tools" className="mpb-wrap scroll-mt-32 py-8 sm:py-10">
      <div className="flex gap-2 overflow-x-auto pb-2 sm:flex-wrap" role="group" aria-label={tr('Filter tools by category')}>{categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setCategory(item)} className="mpb-pill">{tr(item)}</button>)}</div>
      <p aria-live="polite" className="mt-3 text-sm text-slate-500 dark:text-slate-400">{filtered.length} {tr(filtered.length === 1 ? 'tool' : 'tools')}</p>
      {categories.slice(1).map((group) => { const title = group as MediaGroupTitle; const groupTools = filtered.filter((tool) => mediaGroupFor(tool) === title); const { Icon, text } = groupNotes[title]; return groupTools.length ? <section key={title} aria-label={tr(title)} className="mt-6 grid gap-4 border-t border-slate-200 pt-6 lg:grid-cols-[13rem_minmax(0,1fr)] dark:border-slate-800">
        <div><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-media-600 text-white"><Icon className="h-5 w-5" aria-hidden="true" /></span><h2 className="mt-3 text-xl font-bold">{tr(title)}</h2><p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">{tr(text)}</p></div>
        <div className="mpb-card-grid">{groupTools.map((tool) => <ToolCard key={tool.slug} tool={tool} tr={tr} />)}</div>
      </section> : null; })}
      {!filtered.length && <div className="mt-4 rounded-2xl border border-dashed border-media-200 p-8 text-center dark:border-slate-700"><p className="font-semibold">{tr('No available tools match this filter yet.')}</p><p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{tr('Speech-to-text is unavailable because a transcription engine is not configured. SRT and WebVTT subtitle conversion are available in the Transcription & Subtitles category.')}</p><button type="button" onClick={() => { setQuery(''); setCategory('All Tools'); }} className="mpb-btn-media mt-4">{tr('Show available tools')}</button></div>}
    </section>

    <section className="border-y border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="mpb-wrap grid gap-10 py-14 lg:grid-cols-2">
        <div>
          <h2 className="mpb-h2">{tr('How it works')}</h2>
          <ol className="mt-6 space-y-5">{[
            ['Choose your media tool', 'Pick an audio or video task from the tool list above.'],
            ['Select a file and options', 'Add a supported file and adjust the controls available for that task.'],
            ['Process and download', 'Run the conversion in your browser, then save the finished file.'],
          ].map(([title, text], index) => <li key={title} className="flex gap-4"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-media-600 font-display font-bold text-media-700 dark:text-media-300">{index + 1}</span><div><h3 className="font-semibold">{tr(title)}</h3><p className="mpb-lead text-sm">{tr(text)}</p></div></li>)}</ol>
        </div>
        <div className="space-y-6">
          <div><h2 className="text-xl font-bold">{tr('Private processing on your device')}</h2><p className="mpb-lead mt-2 text-sm">{tr('Audio and video files are processed in your browser and are not uploaded to MyPDFBuilder or stored on a conversion server.')}</p><p className="mpb-lead mt-2 text-sm">{tr('Browser codec support varies. A format that plays on one device may not convert on another; each tool shows its supported inputs and limits.')}</p></div>
          <div><h2 className="text-xl font-bold">{tr('Supported formats')}</h2><dl className="mt-3 divide-y divide-slate-200 text-sm dark:divide-slate-800">{[['Audio', 'MP3, WAV, M4A, OGG, FLAC, AAC'], ['Video', 'MP4, M4V, MOV, MKV, WebM, AVI'], ['Subtitles', 'SRT, WebVTT']].map(([name, list]) => <div key={name} className="flex gap-4 py-2.5"><dt className="w-24 shrink-0 font-semibold">{tr(name)}</dt><dd className="text-slate-600 dark:text-slate-400">{list}</dd></div>)}</dl><p className="mt-2 text-xs leading-5 text-slate-500">{tr('A file extension does not guarantee browser codec support. Check the accepted formats shown on each tool page.')}</p></div>
        </div>
      </div>
    </section>

    <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h2 className="mpb-h2">{tr('Frequently Asked Questions')}</h2>
      <div className="mt-6 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">{faqItems.map(([question, answer]) => <details key={question} className="group"><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden"><span>{tr(question)}</span><ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-media-600 transition-transform group-open:rotate-180" /></summary><p className="mpb-lead pb-4 text-sm">{tr(answer)}</p></details>)}</div>
    </section>
    <RelatedGuides tr={tr} accent="media" />
  </>;
}

function AudioVideoWorkspace({ tool, tr }: { tool: AudioVideoTool; tr: (phrase: string) => string }) {
  const mode = tool.mode as ToolMode;
  const ToolIcon = MEDIA_ICONS[tool.slug] || Film;
  const CategoryIcon = mediaGroupFor(tool) === 'Audio Tools' ? AudioLines : mediaGroupFor(tool) === 'Transcription & Subtitles' ? Captions : Video;
  const inputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [trimStart, setTrimStart] = useState('0');
  const [trimEnd, setTrimEnd] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState('');
  const [progress, setProgress] = useState<number | null>(null);
  const [output, setOutput] = useState<Blob | null>(null);
  const [outputName, setOutputName] = useState('');
  const [profile, setProfile] = useState('balanced');
  const [resolution, setResolution] = useState('720');
  const [audioOptions, setAudioOptions] = useState<AudioOptions>(EMPTY_OPTIONS);
  const [videoDuration, setVideoDuration] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [videoDimensions, setVideoDimensions] = useState({ width: 0, height: 0 });
  const [sourceUrl, setSourceUrl] = useState('');
  const [resultUrl, setResultUrl] = useState('');
  useEffect(() => {
    if (!file) { setSourceUrl(''); setVideoDuration(0); setAudioDuration(0); setVideoDimensions({ width: 0, height: 0 }); return; }
    const url = URL.createObjectURL(file);
    setSourceUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (!output) { setResultUrl(''); return; }
    const url = URL.createObjectURL(output);
    setResultUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [output]);
  const videoTool = mode === 'video-webm' || mode === 'extract-audio' || mode === 'video-trim' || mode === 'video-info';
  const maxBytes = tool.maxBytes;
  const acceptFiles = (candidates: FileList | File[]) => {
    const picked = Array.from(candidates);
    if (!picked.length) return;
    if (inputRef.current) inputRef.current.value = '';
    setError(''); setOutput(null); setOutputName(''); setProgress(null); setStage('');
    const accepted = mode === 'audio-merge' ? [...mergeFiles, ...picked] : picked.slice(0, 1);
    if (accepted.some((candidate) => candidate.size > maxBytes)) { setError(tr('Choose a file under {limit}.').replace('{limit}', formatBytes(maxBytes))); return; }
    const unsupported = accepted.find((candidate) => !isAcceptedFile(candidate, tool));
    if (unsupported) { setError(`${tr('That file type is not supported here.')} ${tr(tool.formats)}`); return; }
    if (mode === 'audio-merge' && accepted.length > 10) { setError(tr('Choose no more than ten WAV files to merge.')); return; }
    if (mode === 'audio-merge' && accepted.reduce((total, candidate) => total + candidate.size, 0) > 100 * 1024 * 1024) { setError(tr('The combined WAV inputs must be under 100 MB.')); return; }
    if (mode === 'audio-merge') setMergeFiles(accepted);
    else setMergeFiles([]);
    setFile(accepted[0] || null);
    setTrimStart('0'); setTrimEnd('');
  };
  const acceptFile = (candidate: File | undefined, candidates?: FileList) => acceptFiles(candidates || (candidate ? [candidate] : []));
  const clearFile = () => { setFile(null); setMergeFiles([]); setOutput(null); setOutputName(''); setError(''); setProgress(null); setStage(''); setTrimStart('0'); setTrimEnd(''); if (inputRef.current) inputRef.current.value = ''; };
  const updateMergeFiles = (next: File[]) => { setMergeFiles(next); setFile(next[0] || null); setOutput(null); setOutputName(''); };

  // Recordings made with MediaRecorder often report an Infinite duration until
  // the browser has seeked to the end of the file.
  const resolveDuration = (media: HTMLMediaElement) => {
    if (media.duration === Infinity) media.currentTime = Number.MAX_SAFE_INTEGER;
  };

  const processAudio = async () => {
    if (!file) return;
    setBusy(true); setError(''); setOutput(null); setProgress(null); setStage('Reading the file');
    let context: AudioContext | null = null;
    try {
      const bytes = await file.arrayBuffer();
      setStage('Decoding audio in your browser');
      context = new AudioContext();
      const decoded = await context.decodeAudioData(bytes);
      if (decoded.duration > tool.maxDuration) throw new Error('This audio file is longer than the five-minute limit.');
      let source = decoded;
      if (mode === 'audio-trim') {
        const start = Number(trimStart);
        const end = Number(trimEnd || decoded.duration);
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start || end > decoded.duration) throw new Error('Choose a valid trim range within the audio duration.');
        const firstFrame = Math.floor(start * decoded.sampleRate);
        const lastFrame = Math.min(decoded.length, Math.ceil(end * decoded.sampleRate));
        source = context.createBuffer(decoded.numberOfChannels, lastFrame - firstFrame, decoded.sampleRate);
        for (let channel = 0; channel < decoded.numberOfChannels; channel += 1) source.copyToChannel(decoded.getChannelData(channel).subarray(firstFrame, lastFrame), channel);
      }
      const options = audioSettings(mode, profile, audioOptions);
      setStage('Re-encoding PCM samples'); setProgress(0);
      const result = await makeWav(source, options, setProgress);
      setOutput(result);
      const suffix = mode === 'audio-compress' ? '-compressed' : mode === 'audio-trim' ? '-trimmed' : '';
      setOutputName(`${file.name.replace(/\.[^.]+$/, '') || 'audio'}${suffix}.wav`);
      setProgress(1); setStage('Ready to download');
    } catch (caught) {
      setError(tr(caught instanceof Error ? caught.message : 'The browser could not decode this audio file.'));
      setProgress(null); setStage('');
    } finally {
      if (context && context.state !== 'closed') await context.close().catch(() => undefined);
      setBusy(false);
    }
  };

  const processMerge = async () => {
    if (mergeFiles.length < 2) return;
    setBusy(true); setError(''); setOutput(null); setProgress(0); setStage('Reading WAV files');
    let context: AudioContext | null = null;
    try {
      context = new AudioContext();
      const decoded: AudioBuffer[] = [];
      let duration = 0;
      for (const [index, input] of mergeFiles.entries()) {
        const buffer = await context.decodeAudioData(await input.arrayBuffer());
        duration += buffer.duration;
        if (duration > 300) throw new Error('The combined audio duration cannot exceed five minutes.');
        decoded.push(buffer);
        setProgress((index + 1) / (mergeFiles.length + 1));
      }
      const sampleRate = 44100;
      const totalFrames = Math.ceil(duration * sampleRate);
      const joined = context.createBuffer(2, totalFrames, sampleRate);
      const joinedLeft = joined.getChannelData(0);
      const joinedRight = joined.getChannelData(1);
      let offset = 0;
      for (const buffer of decoded) {
        const frames = Math.ceil(buffer.duration * sampleRate);
        const left = buffer.getChannelData(0);
        const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
        for (let frame = 0; frame < frames; frame += 1) {
          const pos = Math.min(buffer.length - 1, frame * buffer.sampleRate / sampleRate);
          const sourceFrame = Math.floor(pos);
          const nextFrame = Math.min(buffer.length - 1, sourceFrame + 1);
          const fraction = pos - sourceFrame;
          joinedLeft[offset + frame] = left[sourceFrame] + (left[nextFrame] - left[sourceFrame]) * fraction;
          joinedRight[offset + frame] = right[sourceFrame] + (right[nextFrame] - right[sourceFrame]) * fraction;
        }
        offset += frames;
      }
      setStage('Joining WAV audio');
      const result = await makeWav(joined, { sampleRate, channels: 2, bitDepth: 16 }, setProgress);
      setOutput(result); setOutputName('merged-audio.wav'); setProgress(1); setStage('Ready to download');
    } catch (caught) {
      setError(tr(caught instanceof Error ? caught.message : 'Could not merge these WAV files.'));
      setProgress(null); setStage('');
    } finally {
      if (context && context.state !== 'closed') await context.close().catch(() => undefined);
      setBusy(false);
    }
  };

  const processSubtitle = async () => {
    if (!file) return;
    setBusy(true); setError(''); setOutput(null); setStage('Reading subtitle cues');
    try {
      const source = await file.text();
      const target = tool.target === 'vtt' ? 'vtt' : 'srt';
      const converted = subtitleConversion(source, target);
      setOutput(new Blob([converted], { type: target === 'vtt' ? 'text/vtt;charset=utf-8' : 'application/x-subrip;charset=utf-8' }));
      setOutputName(`${file.name.replace(/\.(srt|vtt)$/i, '') || 'subtitles'}.${target}`);
      setStage('Subtitle file ready');
    } catch (caught) {
      setError(tr(caught instanceof Error ? caught.message : 'Could not convert this subtitle file.'));
      setStage('');
    } finally {
      setBusy(false);
    }
  };

  const processVideo = async () => {
    const video = videoRef.current;
    if (!file || !video) return;
    setBusy(true); setError(''); setOutput(null); setOutputName(''); setStage('Preparing the browser media recorder'); setProgress(null);
    let recorder: MediaRecorder | null = null;
    let frameRequest = 0;
    let sourceStream: MediaStream | null = null;
    let recordingStream: MediaStream | null = null;
    let endedHandler: (() => void) | null = null;
    try {
      if (!window.MediaRecorder) throw new Error('This browser does not support local media recording. Try a recent version of Chrome, Edge or Firefox.');
      if (video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !Number.isFinite(video.duration)) throw new Error('Wait for the video preview to load, then try again.');
      if (video.duration > tool.maxDuration) throw new Error('This tool supports videos up to ten minutes.');
      const startTime = mode === 'video-trim' ? Number(trimStart) : 0;
      const endTime = mode === 'video-trim' ? Number(trimEnd || video.duration) : video.duration;
      if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || startTime < 0 || endTime <= startTime || endTime > video.duration) throw new Error('Choose a valid trim range within the video duration.');
      sourceStream = (video as HTMLVideoElement & { captureStream?: () => MediaStream }).captureStream?.() || null;
      if (!sourceStream) throw new Error('This browser cannot capture local video playback for conversion.');

      let mime = '';
      let extension = 'webm';
      let targetStream: MediaStream;
      let canvas: HTMLCanvasElement | null = null;
      if (mode === 'extract-audio') {
        if (!sourceStream.getAudioTracks().length) throw new Error('No audio track was detected in this video.');
        const selectedMime = chooseAudioMime();
        if (!selectedMime) throw new Error('This browser cannot record an audio-only output format.');
        mime = selectedMime.mime; extension = selectedMime.extension;
        targetStream = new MediaStream(sourceStream.getAudioTracks());
      } else {
        const videoMimeCandidates = sourceStream.getAudioTracks().length
          ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
          : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        const videoMime = videoMimeCandidates.find((candidate) => MediaRecorder.isTypeSupported(candidate));
        if (!videoMime) throw new Error('This browser cannot create WebM video.');
        mime = videoMime; extension = 'webm';
        canvas = document.createElement('canvas');
        const maxEdge = resolution === 'original' ? Infinity : Number(resolution);
        const scale = Number.isFinite(maxEdge) ? Math.min(1, maxEdge / Math.max(video.videoWidth, video.videoHeight)) : 1;
        canvas.width = Math.max(2, Math.floor(video.videoWidth * scale / 2) * 2);
        canvas.height = Math.max(2, Math.floor(video.videoHeight * scale / 2) * 2);
        const stream = canvas.captureStream(24);
        sourceStream.getAudioTracks().forEach((track) => stream.addTrack(track));
        targetStream = stream;
      }

      const bitrate = profile === 'small' ? 700_000 : profile === 'quality' ? 3_000_000 : 1_500_000;
      recorder = new MediaRecorder(targetStream, { mimeType: mime, ...((mode === 'video-webm' || mode === 'video-trim') ? { videoBitsPerSecond: bitrate, audioBitsPerSecond: profile === 'small' ? 64_000 : 128_000 } : {}) });
      recordingStream = targetStream;
      const chunks: BlobPart[] = [];
      const resultPromise = new Promise<Blob>((resolve, reject) => {
        let capturedBytes = 0;
        recorder!.ondataavailable = (event) => {
          if (!event.data.size) return;
          capturedBytes += event.data.size;
          if (capturedBytes > 200 * 1024 * 1024) {
            reject(new Error('The output would exceed 200 MB. Choose a shorter video or lower quality.'));
            if (recorder?.state === 'recording') recorder.stop();
            return;
          }
          chunks.push(event.data);
        };
        recorder!.onerror = () => reject(new Error('The browser stopped recording before the file was complete.'));
        recorder!.onstop = () => resolve(new Blob(chunks, { type: recorder?.mimeType || mime }));
      });
      video.pause();
      video.currentTime = startTime;
      setStage(mode === 'extract-audio' ? 'Capturing the audio track locally' : mode === 'video-trim' ? 'Recording the selected video segment' : 'Converting video locally');
      recorder.start(750);
      const drawFrame = () => {
        if (canvas && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) canvas.getContext('2d')?.drawImage(video, 0, 0, canvas.width, canvas.height);
        if (!video.ended && recorder?.state === 'recording') frameRequest = requestAnimationFrame(drawFrame);
      };
      if (canvas) frameRequest = requestAnimationFrame(drawFrame);
      const updateProgress = () => {
        const range = Math.max(.01, endTime - startTime);
        setProgress(Math.min(0.99, Math.max(0, (video.currentTime - startTime) / range)));
        if (mode === 'video-trim' && video.currentTime >= endTime && recorder?.state === 'recording') recorder.stop();
      };
      video.addEventListener('timeupdate', updateProgress);
      endedHandler = () => { if (recorder?.state === 'recording') recorder.stop(); };
      video.addEventListener('ended', endedHandler, { once: true });
      try {
        await video.play();
        const result = await resultPromise;
        if (!result.size) throw new Error('The browser did not create a media file. Try another source format or a browser with local recording support.');
        setOutput(result);
        const suffix = mode === 'extract-audio' ? '-audio' : mode === 'video-trim' ? '-trimmed' : '-converted';
        setOutputName(`${file.name.replace(/\.[^.]+$/, '') || 'media'}${suffix}.${extension}`);
        setProgress(1); setStage('Ready to download');
      } finally {
        video.pause();
        video.removeEventListener('timeupdate', updateProgress);
      }
    } catch (caught) {
      if (recorder?.state === 'recording') recorder.stop();
      setError(tr(caught instanceof Error ? caught.message : 'The browser could not process this video.'));
      setProgress(null); setStage('');
    } finally {
      cancelAnimationFrame(frameRequest);
      if (endedHandler && video) video.removeEventListener('ended', endedHandler);
      recordingStream?.getTracks().forEach((track) => track.stop());
      if (sourceStream && sourceStream !== recordingStream) sourceStream.getTracks().forEach((track) => track.stop());
      setBusy(false);
    }
  };

  const handleProcess = () => {
    if (mode === 'audio-merge') void processMerge();
    else if (mode === 'subtitle-convert') void processSubtitle();
    else if (videoTool) void processVideo();
    else void processAudio();
  };
  const metadataTool = mode === 'audio-info' || mode === 'video-info';
  const processLabel = mode === 'extract-audio' ? tr('Extract audio') : mode === 'audio-wav' ? tr('Convert to WAV') : mode === 'audio-compress' ? tr('Compress WAV') : mode === 'audio-trim' ? tr('Trim audio') : mode === 'audio-merge' ? tr('Merge WAV files') : mode === 'subtitle-convert' ? tr(tool.target === 'vtt' ? 'Convert to VTT' : 'Convert to SRT') : mode === 'video-trim' ? tr('Trim video') : tool.slug === 'compress-video' ? tr('Compress video') : tr('Convert to WebM');
  // Tool-specific steps exist in English only. Other languages keep the translated general steps.
  const generalSteps = ['Select one compatible file or drop it into the upload area.', 'Choose the available output settings.', 'Start local processing, check the output preview and file size, then download.'];
  const howToSteps = tr(generalSteps[0]) === generalSteps[0] ? tool.steps : generalSteps.map(tr);
  const resultPercent = file && output ? Math.round((output.size / file.size) * 100) : 0;
  return <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
    <nav aria-label={tr('Breadcrumb')} className="mb-5 text-sm text-slate-500"><a href="/" className="hover:text-media-700">MyPDFBuilder</a><span aria-hidden="true"> / </span><a href="/audio-video-tools/" className="hover:text-media-700">{tr('Audio & Video Tools')}</a><span aria-hidden="true"> / </span><a href={categoryOf(tool.slug).url} className="hover:text-media-700">{categoryOf(tool.slug).name}</a><span aria-hidden="true"> / </span><span aria-current="page">{tr(tool.name)}</span></nav>
    <div className="mb-8 flex items-start gap-4"><span className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[1.2rem] bg-media-600 text-white`}><ToolIcon className="h-6 w-6" /></span><div><span className="inline-flex items-center gap-2 rounded-full border border-media-100 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-extrabold uppercase tracking-[.13em] text-media-800 dark:text-media-300"><CategoryIcon className="h-4 w-4" />{tr(mediaGroupFor(tool))}</span><h1 className="mt-2 text-3xl font-black tracking-tight text-ink sm:text-4xl dark:text-white">{tr(tool.name) === tool.name ? tool.h1 : tr(tool.name)}</h1><p className="mt-2 max-w-3xl text-base leading-7 text-slate-600 dark:text-slate-400">{tr(tool.description)}</p></div></div>
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,.75fr)]">
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm sm:p-7" aria-label={`${tool.name} workspace`}>
        <input ref={inputRef} data-testid="av-file-input" className="sr-only" type="file" multiple={mode === 'audio-merge'} accept={tool.accept} onChange={(event) => acceptFile(event.currentTarget.files?.[0], event.currentTarget.files || undefined)} />
        <div onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }} onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false); }} onDrop={(event) => { event.preventDefault(); setIsDragging(false); acceptFile(event.dataTransfer.files?.[0], event.dataTransfer.files); }} className={`rounded-3xl border-2 border-dashed p-7 text-center transition sm:p-10 ${isDragging ? 'border-media-500 bg-media-50' : file ? 'border-media-300 bg-media-50/40' : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:border-media-400'}`}>
        {file ? <><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-media-100 text-media-800">{videoTool ? <FileVideo className="h-6 w-6" /> : <FileAudio className="h-6 w-6" />}</div><p className="mt-3 break-all font-bold text-slate-900 dark:text-slate-100">{mode === 'audio-merge' ? mergeFiles.length + ' ' + tr('files selected') : file.name}</p><p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{mode === 'audio-merge' ? formatBytes(mergeFiles.reduce((total, item) => total + item.size, 0)) : formatBytes(file.size)}</p><div className="mt-4 flex flex-wrap justify-center gap-2"><button type="button" onClick={() => inputRef.current?.click()} className="min-h-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-bold text-slate-800 dark:text-slate-200 hover:border-media-400">{tr(mode === 'audio-merge' ? 'Add WAV files' : 'Replace file')}</button><button type="button" onClick={clearFile} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-bold text-rose-700 hover:bg-rose-50"><Trash2 className="h-4 w-4" /> {tr('Remove')}</button></div></> : <><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-media-100 text-media-800"><Upload className="h-6 w-6" /></div><h2 className="mt-3 text-lg font-extrabold">{tr(mode === 'audio-merge' ? 'Drop WAV files here' : 'Drop one file here')}</h2><p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{tr('or select a file from your device')}</p><button type="button" onClick={() => inputRef.current?.click()} className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-media-700 px-6 py-3 font-bold text-white shadow-sm transition hover:bg-media-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-media-600"><Upload className="h-4 w-4" /> {tr('Choose file')}</button><p className="mt-3 text-xs text-slate-500">{tr('Maximum file size')} {formatBytes(maxBytes)} · {tr('up to')} {tool.maxDuration / 60} {tr('minutes')}</p></>}
        </div>

        {mode === 'audio-merge' && mergeFiles.length > 0 && <ol aria-label={tr('WAV files in merge order')} className="mt-4 space-y-2">{mergeFiles.map((item, index) => <li key={`${item.name}-${item.size}-${index}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-sm"><span className="min-w-0 flex-1 truncate"><strong>{index + 1}.</strong> {item.name} <span className="text-slate-500">({formatBytes(item.size)})</span></span><span className="flex gap-1"><button type="button" aria-label={`${tr('Move up')} ${item.name}`} disabled={index === 0} onClick={() => { const next = [...mergeFiles]; [next[index - 1], next[index]] = [next[index], next[index - 1]]; updateMergeFiles(next); }} className="rounded border px-2 py-1 disabled:opacity-40">↑</button><button type="button" aria-label={`${tr('Move down')} ${item.name}`} disabled={index === mergeFiles.length - 1} onClick={() => { const next = [...mergeFiles]; [next[index + 1], next[index]] = [next[index], next[index + 1]]; updateMergeFiles(next); }} className="rounded border px-2 py-1 disabled:opacity-40">↓</button><button type="button" aria-label={`${tr('Remove')} ${item.name}`} onClick={() => updateMergeFiles(mergeFiles.filter((_, itemIndex) => itemIndex !== index))} className="rounded border border-rose-200 px-2 py-1 text-rose-700">×</button></span></li>)}</ol>}
        {mode !== 'subtitle-convert' && file && sourceUrl && (videoTool ? <video data-testid="av-video-preview" ref={videoRef} src={sourceUrl} controls playsInline preload="metadata" onLoadedMetadata={(event) => { const media = event.currentTarget; setVideoDimensions({ width: media.videoWidth, height: media.videoHeight }); resolveDuration(media); }} onDurationChange={(event) => { const media = event.currentTarget; if (!Number.isFinite(media.duration)) return; if (media.currentTime > media.duration - 0.01) media.currentTime = 0; setVideoDuration(media.duration); if (mode === 'video-trim') setTrimEnd(String(Math.floor(media.duration * 100) / 100)); }} onError={() => setError(tr('The browser cannot play this file. Try another supported format.'))} className="mt-5 max-h-[420px] w-full rounded-2xl bg-slate-950" /> : <audio src={sourceUrl} controls preload="metadata" onLoadedMetadata={(event) => resolveDuration(event.currentTarget)} onDurationChange={(event) => { const media = event.currentTarget; const { duration } = media; if (!Number.isFinite(duration)) return; if (media.currentTime > duration - 0.01) media.currentTime = 0; setAudioDuration(duration); if (mode === 'audio-trim') setTrimEnd(String(Math.floor(duration * 100) / 100)); }} onError={() => setError(tr('The browser cannot play this file. Try another supported format.'))} className="mt-5 w-full" />)}
        {videoTool && videoDuration > 0 && <p className="mt-2 text-xs text-slate-500">{tr('Duration')} {Math.floor(videoDuration / 60)}:{String(Math.floor(videoDuration % 60)).padStart(2, '0')}{videoDuration > tool.maxDuration ? ` · ${tr('This file is over the supported duration.')}` : ''}</p>}
        {(mode === 'audio-trim' || mode === 'video-trim') && file && <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 sm:grid-cols-2"><label className="text-sm font-semibold">{tr('Start time (seconds)')}<input type="number" min="0" step="0.1" value={trimStart} onChange={(event) => setTrimStart(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3" /></label><label className="text-sm font-semibold">{tr('End time (seconds)')}<input type="number" min="0.1" step="0.1" max={videoTool ? videoDuration : audioDuration} value={trimEnd} onChange={(event) => setTrimEnd(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3" /></label><p className="text-xs leading-5 text-slate-500 sm:col-span-2">{tr('Output includes only the selected time range. Video trimming records the segment as WebM.')}</p></div>}
        {metadataTool && file && <dl className="mt-5 grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-sm sm:grid-cols-2"><div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('File name')}</dt><dd className="mt-1 break-all text-slate-600 dark:text-slate-400">{file.name}</dd></div><div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('File size')}</dt><dd className="mt-1 text-slate-600 dark:text-slate-400">{formatBytes(file.size)}</dd></div><div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('Media type')}</dt><dd className="mt-1 text-slate-600 dark:text-slate-400">{file.type || tr('Not provided by the browser')}</dd></div><div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('Last modified')}</dt><dd className="mt-1 text-slate-600 dark:text-slate-400">{new Date(file.lastModified).toLocaleString()}</dd></div>{videoTool && videoDuration > 0 && <div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('Duration')}</dt><dd className="mt-1 text-slate-600 dark:text-slate-400">{videoDuration.toFixed(2)} {tr('seconds')}</dd></div>}{mode === 'audio-info' && audioDuration > 0 && <div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('Duration')}</dt><dd className="mt-1 text-slate-600 dark:text-slate-400">{audioDuration.toFixed(2)} {tr('seconds')}</dd></div>}{mode === 'video-info' && videoDimensions.width > 0 && <div><dt className="font-bold text-slate-700 dark:text-slate-300">{tr('Video dimensions')}</dt><dd className="mt-1 text-slate-600 dark:text-slate-400">{videoDimensions.width} × {videoDimensions.height}</dd></div>}<p className="text-xs text-slate-500 sm:col-span-2">{tr('The browser exposes basic playback details, not every embedded metadata field.')}</p></dl>}

        {!videoTool && file && (mode === 'audio-wav' || mode === 'audio-compress' || mode === 'audio-trim') && <div className="mt-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4"><h2 className="font-extrabold">{tr('Output settings')}</h2>{mode === 'audio-compress' ? <label className="mt-3 block text-sm font-semibold">{tr('Compression profile')}<select aria-label={tr('Compression profile')} value={profile} onChange={(event) => setProfile(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-sm"><option value="small">{tr('Smaller · 16 kHz · mono · 8-bit')}</option><option value="balanced">{tr('Balanced · 22.05 kHz · mono · 16-bit')}</option><option value="quality">{tr('Higher quality · 44.1 kHz · stereo · 16-bit')}</option></select></label> : <div className="mt-3 grid gap-3 sm:grid-cols-3"><label className="text-sm font-semibold">{tr('Sample rate')}<select aria-label={tr('Sample rate')} value={audioOptions.sampleRate} onChange={(event) => setAudioOptions((value) => ({ ...value, sampleRate: Number(event.target.value) }))} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"><option value="16000">16 kHz</option><option value="22050">22.05 kHz</option><option value="44100">44.1 kHz</option></select></label><label className="text-sm font-semibold">{tr('Channels')}<select aria-label={tr('Channels')} value={audioOptions.channels} onChange={(event) => setAudioOptions((value) => ({ ...value, channels: Number(event.target.value) as 1 | 2 }))} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"><option value="1">{tr('Mono')}</option><option value="2">{tr('Stereo')}</option></select></label><label className="text-sm font-semibold">{tr('Bit depth')}<select aria-label={tr('Bit depth')} value={audioOptions.bitDepth} onChange={(event) => setAudioOptions((value) => ({ ...value, bitDepth: Number(event.target.value) as 8 | 16 }))} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"><option value="8">8-bit</option><option value="16">16-bit</option></select></label></div>}</div>}
        {videoTool && file && (mode === 'video-webm' || mode === 'video-trim') && <div className="mt-5 grid gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 sm:grid-cols-2"><label className="text-sm font-semibold">{tr('Output resolution')}<select aria-label={tr('Output resolution')} value={resolution} onChange={(event) => setResolution(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"><option value="original">{tr('Original')}</option><option value="1920">{tr('1080p maximum')}</option><option value="1280">{tr('720p maximum')}</option><option value="854">{tr('480p maximum')}</option></select></label><label className="text-sm font-semibold">{tr('Video quality')}<select aria-label={tr('Video quality')} value={profile} onChange={(event) => setProfile(event.target.value)} className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3"><option value="small">{tr('Smaller file')}</option><option value="balanced">{tr('Balanced')}</option><option value="quality">{tr('Higher quality')}</option></select></label></div>}

        {error && <div role="alert" className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold leading-6 text-rose-900">{error}</div>}
        {busy && <div className="mt-5" role="status" aria-live="polite"><div className="flex items-center justify-between gap-3 text-sm font-bold text-slate-800 dark:text-slate-200"><span>{tr(stage)}</span>{progress !== null && <span>{Math.round(progress * 100)}%</span>}</div>{progress !== null && <progress className="av-progress mt-2 h-2 w-full overflow-hidden rounded-full" max="1" value={progress} aria-label={tr('Processing progress')} />}</div>}
        {!metadataTool && <button type="button" onClick={handleProcess} disabled={!file || busy || (mode === 'audio-merge' && mergeFiles.length < 2) || ((mode === 'video-webm' || mode === 'video-trim' || mode === 'extract-audio') && (!videoDuration || videoDuration > tool.maxDuration))} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-media-600 px-5 py-3 font-extrabold text-white transition hover:bg-media-700 disabled:cursor-not-allowed disabled:opacity-50">{busy ? tr('Processing in your browser…') : <><Zap className="h-4 w-4" /> {processLabel}</>}</button>}
        {output && <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" role="status"><div className="flex items-center gap-2 font-extrabold text-emerald-950"><CheckCircle2 className="h-5 w-5" /> {tr('File ready')}</div><p className="mt-1 break-all text-sm text-emerald-900">{outputName}</p><p className="mt-1 text-sm text-emerald-900">{tr('Original')} {mode === 'audio-merge' ? mergeFiles.length + ' files · ' + formatBytes(mergeFiles.reduce((total, input) => total + input.size, 0)) : formatBytes(file?.size || 0)} · {tr('Output')} {formatBytes(output.size)}{mode === 'audio-compress' && file && ` · ${resultPercent >= 100 ? `${resultPercent - 100}% ${tr('larger')}` : `${100 - resultPercent}% ${tr('smaller')}`}`}</p>{resultUrl && (output.type.startsWith('audio/') ? <audio className="mt-3 w-full" controls src={resultUrl} /> : <video className="mt-3 max-h-72 w-full rounded-xl bg-slate-950" controls playsInline src={resultUrl} />)}<button type="button" onClick={() => saveBlob(output, outputName)} className="mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 font-bold text-white hover:bg-emerald-800"><ArrowDownToLine className="h-4 w-4" /> {tr('Download file')}</button><button type="button" onClick={clearFile} className="ml-2 mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white dark:bg-slate-900 px-5 py-2.5 font-bold text-emerald-900 hover:bg-emerald-100">{tr('Convert another')}</button></div>}
      </section>

      <aside className="space-y-4"><section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm sm:p-6"><div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-media-700" /><h2 className="font-extrabold">{tr('Supported files')}</h2></div><p className="mt-3 text-sm leading-6 text-slate-600 dark:text-slate-400">{tr(tool.formats)}</p><p className="mt-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 text-xs leading-5 text-slate-600 dark:text-slate-400">{tr('Maximum file size')} {formatBytes(maxBytes)}. {tr('Maximum duration')} {tool.maxDuration / 60} {tr('minutes')}. {tr('Source codec support varies by browser.')}</p></section><section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm sm:p-6"><h2 className="font-extrabold">{tr('How to use this tool')}</h2><ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-600 dark:text-slate-400">{howToSteps.map((step) => <li key={step}>{step}</li>)}</ol></section><section className="rounded-3xl border border-media-100 bg-media-50 p-5 sm:p-6"><h2 className="font-extrabold text-media-950">{tr('Privacy by design')}</h2><p className="mt-2 text-sm leading-6 text-media-900">{tr('Your selected media stays on this device. This tool has no server upload, account or remote processing step.')}</p></section><section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm sm:p-6"><h2 className="font-extrabold">{tr('Related tools')}</h2><div className="mt-3 flex flex-col gap-2">{tools.filter((item) => tool.related.includes(item.slug)).map((item) => <a key={item.slug} href={toolHref(item.slug)} className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2.5 text-sm font-bold text-slate-800 dark:text-slate-200 hover:border-media-400 hover:text-media-700">{tr(item.name)}<ArrowRight className="h-4 w-4" /></a>)}</div><a href="/audio-video-tools/" className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-media-700"><X className="h-4 w-4 rotate-45" /> {tr('All Audio & Video tools')}</a></section></aside>
    </div>
    {tr('Frequently Asked Questions') === 'Frequently Asked Questions' && <section className="mt-10 max-w-3xl space-y-6">
      {((MEDIA_DETAILS as Record<string, string[][]>)[tool.slug] || []).map(([heading, text]) => <div key={heading}>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">{heading}</h2>
        <p className="mt-2 leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
      </div>)}
    </section>}
    <section className="mt-10 max-w-3xl">
      <h2 className="text-xl font-bold text-slate-900 dark:text-white">{tr('Frequently Asked Questions')}</h2>
      <dl className="mt-3 space-y-4">{tool.faq.map(({ question, answer }) => <div key={question}>
        <dt className="font-semibold text-slate-900 dark:text-slate-100">{tr(question)}</dt><dd className="mt-1 leading-relaxed text-slate-600 dark:text-slate-400">{tr(answer)}</dd>
      </div>)}</dl>
    </section>
  </div>;
}
