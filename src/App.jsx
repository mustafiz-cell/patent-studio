import { useState, useCallback } from 'react';
import UploadZone from './components/UploadZone';
import QueueList from './components/QueueList';
import AdjustmentsPanel from './components/AdjustmentsPanel';
import ProcessButton from './components/ProcessButton';
import PreviewPanel from './components/PreviewPanel';
import { STYLES, DEFAULTS, STATUS } from './utils/constants';
import { runBatch } from './processing/batchRunner';
import { downloadZipBundle } from './utils/zipBundle';
import { downloadSingleJpg, downloadSingleSvg } from './utils/singleDownload';

let nextId = 1;

export default function App() {
  const [queue, setQueue] = useState([]);
  const [activePreviewId, setActivePreviewId] = useState(null);
  const [settings, setSettings] = useState({
    style: STYLES.MODERN_BLUEPRINT,
    shadows: DEFAULTS.shadows,        // 0
    brightness: DEFAULTS.brightness,  // 0
    contrast: DEFAULTS.contrast,      // 25
    gamma: DEFAULTS.gamma,            // 1.0
    blur: DEFAULTS.blur,              // 2
    edgeSensitivity: DEFAULTS.edgeSensitivity, // 100
    lineThickness: DEFAULTS.lineThickness,     // 2.0
  });
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });

  const handleFilesAdded = useCallback((files) => {
    const newItems = Array.from(files).map(file => ({
      id: nextId++,
      file,
      name: file.name,
      thumbnail: URL.createObjectURL(file),
      status: STATUS.QUEUED,
    }));
    setQueue(prev => [...prev, ...newItems]);
    setActivePreviewId(prev => prev ?? newItems[0]?.id ?? null);
  }, []);

  const handleRemoveItem = useCallback((id) => {
    setQueue(prev => {
      const item = prev.find(i => i.id === id);
      if (item) URL.revokeObjectURL(item.thumbnail);
      return prev.filter(i => i.id !== id);
    });
    setActivePreviewId(prev => prev === id ? null : prev);
  }, []);

  const handleClearAll = useCallback(() => {
    setQueue(prev => {
      prev.forEach(item => URL.revokeObjectURL(item.thumbnail));
      return [];
    });
    setActivePreviewId(null);
  }, []);

  const handleSelectItem = useCallback((id) => {
    setActivePreviewId(id);
  }, []);

  const handleSettingsChange = useCallback((key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  const handleDownloadJpg = useCallback(async (id) => {
    const item = queue.find(q => q.id === id);
    if (!item) return;
    await downloadSingleJpg(item.file, item.name, settings);
  }, [queue, settings]);

  const handleDownloadSvg = useCallback(async (id) => {
    const item = queue.find(q => q.id === id);
    if (!item) return;
    await downloadSingleSvg(item.file, item.name, settings);
  }, [queue, settings]);

  const handleProcess = useCallback(async () => {
    if (queue.length === 0 || isProcessing) return;
    setIsProcessing(true);
    const itemsToProcess = queue.filter(q => q.status !== STATUS.COMPLETED);
    setProgress({ current: 0, total: itemsToProcess.length });

    let completed = 0;
    const onProgress = (id, status) => {
      setQueue(prev => prev.map(item =>
        item.id === id ? { ...item, status } : item
      ));
      if (status === STATUS.COMPLETED) {
        completed++;
        setProgress({ current: completed, total: itemsToProcess.length });
      }
    };

    try {
      const results = await runBatch(itemsToProcess, settings, onProgress);
      await downloadZipBundle(results);
    } catch (err) {
      console.error('Batch processing error:', err);
    } finally {
      setIsProcessing(false);
    }
  }, [queue, settings, isProcessing]);

  const activeItem = queue.find(q => q.id === activePreviewId) || null;
  const queuedCount = queue.filter(q => q.status !== STATUS.COMPLETED).length;

  return (
    <div className="flex h-screen">
      {/* ═══ Left Sidebar — Adjustments ═══ */}
      <div className="sidebar w-72 border-r overflow-hidden flex flex-col" style={{ borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-500 flex items-center justify-center text-xs font-bold">P</div>
          <h1 className="text-sm font-semibold tracking-tight">Patent Studio</h1>
          <span className="text-[10px] text-zinc-600 font-semibold tracking-wider ml-auto">PRO</span>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <AdjustmentsPanel
            settings={settings}
            onChange={handleSettingsChange}
            disabled={isProcessing}
          />
        </div>
      </div>

      {/* ═══ Center — Preview ═══ */}
      <div className="flex-1 flex flex-col min-w-0 p-3 gap-3">
        <PreviewPanel
          activeItem={activeItem}
          settings={settings}
        />
      </div>

      {/* ═══ Right Sidebar — Queue ═══ */}
      <div className="sidebar w-80 border-l flex flex-col p-4 gap-3" style={{ borderColor: 'var(--border)' }}>
        <UploadZone onFilesAdded={handleFilesAdded} disabled={isProcessing} />
        <QueueList
          queue={queue}
          activeId={activePreviewId}
          onSelect={handleSelectItem}
          onRemove={handleRemoveItem}
          onClearAll={handleClearAll}
          onDownloadJpg={handleDownloadJpg}
          onDownloadSvg={handleDownloadSvg}
          isProcessing={isProcessing}
        />

        {/* ── Action buttons ── */}
        <div className="mt-auto flex flex-col gap-2">
          {activeItem && !isProcessing && (
            <button className="btn-secondary" onClick={() => handleDownloadSvg(activeItem.id)}>
              📐 Download Active SVG
            </button>
          )}
          {isProcessing && (
            <div className="mb-1">
              <div className="flex justify-between text-xs text-zinc-400 mb-1">
                <span>Processing...</span>
                <span>{progress.current}/{progress.total}</span>
              </div>
              <div className="progress-bar">
                <div className="progress-bar-fill" style={{ width: `${progress.total ? (progress.current / progress.total) * 100 : 0}%` }} />
              </div>
            </div>
          )}
          <ProcessButton
            onClick={handleProcess}
            disabled={queuedCount === 0 || isProcessing}
            isProcessing={isProcessing}
            count={queuedCount}
          />
        </div>
      </div>
    </div>
  );
}
