import { STATUS } from '../utils/constants';

const badgeClass = {
  [STATUS.QUEUED]: 'badge badge-queued',
  [STATUS.PROCESSING]: 'badge badge-processing',
  [STATUS.COMPLETED]: 'badge badge-completed',
};

const badgeLabel = {
  [STATUS.QUEUED]: 'Queued',
  [STATUS.PROCESSING]: 'Processing',
  [STATUS.COMPLETED]: 'Completed',
};

export default function QueueList({
  queue,
  activeId,
  onSelect,
  onRemove,
  onClearAll,
  onDownloadJpg,
  onDownloadSvg,
  isProcessing,
}) {
  if (queue.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-600 text-sm">
        No files in queue
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-zinc-500 font-medium">
          {queue.length} file{queue.length !== 1 ? 's' : ''}
        </span>
        {!isProcessing && (
          <button
            onClick={onClearAll}
            className="text-xs text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
          >
            Clear all
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto space-y-1">
        {queue.map(item => (
          <div
            key={item.id}
            onClick={() => onSelect(item.id)}
            className={`queue-item flex items-center gap-3 p-2 rounded-lg cursor-pointer group ${
              item.id === activeId ? 'queue-item-active' : ''
            }`}
          >
            <img
              src={item.thumbnail}
              alt={item.name}
              className="w-9 h-9 rounded object-cover flex-shrink-0"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-zinc-300 truncate">{item.name}</p>
              <span className={badgeClass[item.status]}>
                {badgeLabel[item.status]}
              </span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <button
                onClick={(e) => { e.stopPropagation(); onDownloadJpg(item.id); }}
                className="dl-btn"
                title="Download 4000×4000 JPG"
              >
                JPG
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); onDownloadSvg(item.id); }}
                className="dl-btn"
                title="Download 4000×4000 SVG"
              >
                SVG
              </button>
              {!isProcessing && (
                <button
                  onClick={(e) => { e.stopPropagation(); onRemove(item.id); }}
                  className="text-zinc-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all text-sm cursor-pointer ml-1"
                >
                  ✕
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
