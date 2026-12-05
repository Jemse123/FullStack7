export default function BlockedScreen({ reason }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-zinc-950 p-6">
      <div className="max-w-md w-full text-center">
        <div className="text-6xl mb-4">🚫</div>
        <h1 className="text-2xl font-black text-white mb-2">Access blocked</h1>
        <p className="text-zinc-400 mb-4 text-sm">
          Your account has been blocked. If you believe this is a mistake, contact support.
        </p>
        {reason && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-300 text-xs">
            Reason: {reason}
          </div>
        )}
      </div>
    </div>
  );
}