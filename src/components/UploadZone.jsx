import { useState, useRef } from 'react';

export default function UploadZone({ onFilesAdded, disabled }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    if (!disabled) setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (disabled) return;
    const files = [...e.dataTransfer.files].filter(f =>
      f.type === 'image/jpeg' || f.type === 'image/png'
    );
    if (files.length) onFilesAdded(files);
  };

  const handleClick = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleChange = (e) => {
    const files = [...e.target.files];
    if (files.length) onFilesAdded(files);
    e.target.value = '';
  };

  return (
    <div
      className={`upload-zone ${isDragOver ? 'drag-over' : ''} ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png"
        className="hidden"
        onChange={handleChange}
      />
      <div className="text-2xl mb-2">📁</div>
      <p className="text-sm font-medium text-zinc-300">Drop images here</p>
      <p className="text-xs text-zinc-500 mt-1">JPG, PNG — multiple files supported</p>
    </div>
  );
}
