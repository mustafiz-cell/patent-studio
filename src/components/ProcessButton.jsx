export default function ProcessButton({ onClick, disabled, isProcessing, count }) {
  return (
    <button
      className="btn-primary"
      onClick={onClick}
      disabled={disabled}
    >
      {isProcessing ? (
        <>
          <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          Processing...
        </>
      ) : (
        <>
          ⚡ Process Batch & Download Zip{count > 0 ? ` (${count})` : ''}
        </>
      )}
    </button>
  );
}
