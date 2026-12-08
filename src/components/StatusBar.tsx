import { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Icon } from "./Icons";

// Inside the APK the system status bar is already there — drawing the mock one
// would show two clocks and two battery icons.
const isNative = Capacitor.isNativePlatform();

const clock = () =>
  new Date().toLocaleTimeString("en-GB", {
    hour: "numeric",
    minute: "2-digit",
    hour12: false,
  });

export function StatusBar() {
  const [time, setTime] = useState(clock);

  useEffect(() => {
    const id = window.setInterval(() => setTime(clock()), 15_000);
    return () => window.clearInterval(id);
  }, []);

  if (isNative) return null;

  return (
    <div className="status" aria-hidden="true">
      <span>{time}</span>
      <span className="status-icons">
        <Icon name="cellular" size={15} strokeWidth={2} />
        <Icon name="wifi" size={15} strokeWidth={1.8} />
        <Icon name="battery" size={20} strokeWidth={1.4} />
      </span>
    </div>
  );
}
