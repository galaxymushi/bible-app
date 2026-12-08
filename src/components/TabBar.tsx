import { motion } from "framer-motion";
import { Icon, type IconName } from "./Icons";
import { t, type Lang } from "../lib/i18n";

export type TabId = "library" | "home" | "settings";

export const TABS: { id: TabId; icon: IconName; labelKey: string }[] = [
  { id: "library", icon: "library", labelKey: "tabs.library" },
  { id: "home", icon: "book", labelKey: "tabs.bible" },
  { id: "settings", icon: "gear", labelKey: "tabs.settings" },
];

const ORDER: TabId[] = ["library", "home", "settings"];

type Props = {
  active: TabId;
  onChange: (tab: TabId) => void;
  lang?: Lang;
};

export function TabBar({ active, onChange, lang = "en" }: Props) {
  return (
    <nav className="tabbar" aria-label="Main">
      {TABS.map((tab) => {
        const isActive = tab.id === active;
        return (
          <motion.button
            key={tab.id}
            className="tab"
            data-active={isActive}
            onClick={() => onChange(tab.id)}
            aria-current={isActive ? "page" : undefined}
            whileTap={{ scale: 0.9 }}
            transition={{ type: "spring", stiffness: 520, damping: 22 }}
          >
            <motion.span
              animate={
                isActive
                  ? { y: -1, scale: 1.06, opacity: 1 }
                  : { y: 0, scale: 1, opacity: 0.85 }
              }
              transition={{ type: "spring", stiffness: 420, damping: 26 }}
              style={{ display: "grid", placeItems: "center" }}
            >
              <Icon name={tab.icon} size={23} />
            </motion.span>
            <span>{t(lang, tab.labelKey)}</span>
            {isActive && (
              <motion.span
                className="tab-dot"
                layoutId="tab-dot"
                transition={{ type: "spring", stiffness: 480, damping: 32 }}
              />
            )}
          </motion.button>
        );
      })}
    </nav>
  );
}

export const tabDirection = (from: TabId, to: TabId) =>
  ORDER.indexOf(to) - ORDER.indexOf(from);