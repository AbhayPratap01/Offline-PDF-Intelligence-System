import { useEffect, useState, useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

export function OfflineStatus() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine);
  const [stored, setStored] = useState(false);

  useEffect(() => {
    // Resolves once every file of the app is stored on this device.
    void navigator.serviceWorker?.ready.then(() => setStored(true));
  }, []);

  if (online && !stored) return null;

  return (
    <p
      role="status"
      className="rounded-full border border-stone-300 bg-white px-4 py-1.5 text-sm font-medium"
    >
      {online ? "Ready to use offline" : "You are offline. Everything still works."}
    </p>
  );
}
