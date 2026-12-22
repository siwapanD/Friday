"use client";

import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/shared/utils/cn";
import { APP_CONFIG, UPDATER_CONFIG } from "@/shared/constants/config";
import { MEDIA_PROVIDER_KINDS } from "@/shared/constants/providers";
import { useCopyToClipboard } from "@/shared/hooks/useCopyToClipboard";
import useSettingsStore from "@/store/settingsStore";

// const VISIBLE_MEDIA_KINDS = ["embedding", "image", "imageToText", "tts", "stt", "webSearch", "webFetch", "video", "music"];
const VISIBLE_MEDIA_KINDS = ["embedding", "image", "video", "tts", "stt", "systemone"];
// Combined entry: webSearch + webFetch share one page at /dashboard/media-providers/web
const COMBINED_WEB_ITEM = { id: "web", label: "Web Fetch & Search", icon: "travel_explore", href: "/dashboard/media-providers/web" };

const navItems = [
  { href: "/dashboard/endpoint", label: "Endpoint & Key", icon: "api" },
  { href: "/dashboard/providers", label: "Providers", icon: "dns" },
  // { href: "/dashboard/basic-chat", label: "Basic Chat", icon: "chat" }, // Hidden
  { href: "/dashboard/combos", label: "Combo & Vision Adapter", icon: "layers" },
  { href: "/dashboard/usage", label: "Usage", icon: "bar_chart" },
  { href: "/dashboard/quota", label: "Quota Tracker", icon: "data_usage" },
  { href: "/dashboard/notifications", label: "Notifications", icon: "notifications" },
  { href: "/dashboard/token-saver", label: "Token Saver", icon: "savings" },
  // { href: "/dashboard/pxpipe", label: "PXPIPE", icon: "image" },
  { href: "/dashboard/cli-tools", label: "CLI Tools", icon: "terminal" },
];

const debugItems = [
  { href: "/dashboard/console-log", label: "Console Log", icon: "terminal" },
  { href: "/dashboard/translator", label: "Translator", icon: "translate" },
];

const systemItems = [
  { href: "/dashboard/proxy-pools", label: "Proxy Pools", icon: "lan" },
  { href: "/dashboard/skills", label: "Skills", icon: "extension" },
];

export default function Sidebar({ onClose }) {
  const pathname = usePathname();
  const [mediaOpen, setMediaOpen] = useState(false);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [enableTranslator, setEnableTranslator] = useState(false);
  const { copied, copy } = useCopyToClipboard(2000);
  const [alertCount, setAlertCount] = useState(0);

  const INSTALL_CMD = UPDATER_CONFIG.installCmdLatest;

  useEffect(() => {
    useSettingsStore.getState().fetchSettings().then((data) => {
      if (data?.enableTranslator) setEnableTranslator(true);
    });
  }, []);

  // Reset cards needing attention (server caches the provider calls)
  useEffect(() => {
    fetch("/api/usage/reset-cards")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => setAlertCount(data?.alertCount || 0))
      .catch(() => {});
  }, [pathname]);

  // Lazy check for new Friday Proxy version in background after initial render
  useEffect(() => {
    const timer = setTimeout(() => {
      fetch("/api/version")
        .then(res => res.json())
        .then(data => { if (data.hasUpdate) setUpdateInfo(data); })
        .catch(() => {});
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const isActive = (href) => {
    if (href === "/dashboard/endpoint") {
      return pathname === "/dashboard" || pathname.startsWith("/dashboard/endpoint");
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      <aside aria-label="Sidebar" className="flex w-72 flex-col lg-glass-strong lg-pane rounded-[28px] overflow-hidden transition-colors duration-300 h-full">
        {/* Traffic lights */}
        <div className="flex items-center gap-2 px-5 pt-4 pb-1.5">
          <div className="w-3 h-3 rounded-full bg-[#FF5F56]" />
          <div className="w-3 h-3 rounded-full bg-[#FFBD2E]" />
          <div className="w-3 h-3 rounded-full bg-[#27C93F]" />
        </div>

        {/* Logo */}
        <div className="px-5 py-3 flex flex-col gap-2">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex items-center justify-center size-9 rounded-[12px] bg-gradient-to-br from-brand-500 to-brand-700 ring-1 ring-black/5 dark:ring-white/10">
              <span className="material-symbols-outlined text-white text-[20px]">hub</span>
            </div>
            <div className="flex flex-col">
              <h1 className="text-lg font-semibold tracking-tight text-text-main">
                {APP_CONFIG.name}
              </h1>
              <span className="text-xs text-text-muted">v{APP_CONFIG.version}</span>
            </div>
          </Link>
          {updateInfo && (
            <div className="flex flex-col gap-1.5 rounded p-1 -m-1">
              <span className="text-xs font-semibold text-green-700 dark:text-amber-500">
                ↑ New version available: v{updateInfo.latestVersion}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => copy(INSTALL_CMD)}
                  title="Copy install command"
                  className="flex-1 text-left hover:opacity-80 transition-opacity cursor-pointer min-w-0"
                >
                  <code className="block text-[10px] text-green-700/80 dark:text-amber-400/70 font-mono truncate">
                    {copied ? "✓ copied!" : INSTALL_CMD}
                  </code>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav aria-label="Main navigation" className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}

              aria-current={isActive(item.href) ? "page" : undefined}
              onClick={onClose}
              className={cn(
                "lg-nav-item flex items-center gap-2.5 px-3 py-1 rounded-full transition-all group",
                isActive(item.href)
                  ? "lg-nav-active text-text-main"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              <span
                className={cn(
                  "material-symbols-outlined text-[12px]",
                  isActive(item.href) ? "fill-1" : "group-hover:text-primary transition-colors"
                )}
              >
                {item.icon}
              </span>
              <span className="text-[13px] font-medium">{item.label}</span>
              {item.href === "/dashboard/notifications" && alertCount > 0 && (
                <span className="ml-auto rounded-full bg-red-500 px-1.5 text-[10px] font-semibold leading-4 text-white" aria-label={`${alertCount} alerts`}>
                  {alertCount}
                </span>
              )}
            </Link>
          ))}

          {/* System section */}
          <div className="pt-4 mt-2 space-y-0.5">
            <p className="px-3 text-[11px] font-semibold text-text-muted uppercase tracking-wider mb-1.5">
              System
            </p>

            {/* Media Providers accordion */}
            <button
              type="button"
              aria-expanded={mediaOpen}
              aria-controls="media-providers-subnav"
              onClick={() => setMediaOpen((v) => !v)}
              className={cn(
                "w-full lg-nav-item flex items-center gap-2.5 px-3 py-1 rounded-full transition-all group",
                pathname.startsWith("/dashboard/media-providers")
                  ? "lg-nav-active text-text-main"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              <span className="material-symbols-outlined text-[12px]">perm_media</span>
              <span className="text-[13px] font-medium flex-1 text-left">Media Providers</span>
              <span className="material-symbols-outlined text-[10px] transition-transform" style={{ transform: mediaOpen ? "rotate(180deg)" : "rotate(0deg)" }}>
                expand_more
              </span>
            </button>
            {mediaOpen && (
              <div id="media-providers-subnav" className="pl-3">
                {MEDIA_PROVIDER_KINDS.filter((k) => VISIBLE_MEDIA_KINDS.includes(k.id)).map((kind) => (
                  <Link
                    key={kind.id}
                    href={`/dashboard/media-providers/${kind.id}`}
                    onClick={onClose}
                    className={cn(
                      "lg-nav-item flex items-center gap-2 px-3.5 py-1 rounded-full transition-all group",
                      pathname.startsWith(`/dashboard/media-providers/${kind.id}`)
                        ? "lg-nav-active text-text-main"
                        : "text-text-muted hover:text-text-main"
                    )}
                  >
                    <span className="material-symbols-outlined text-[11px]">{kind.icon}</span>
                    <span className="text-[13px]">{kind.label}</span>
                  </Link>
                ))}
                <Link
                  key={COMBINED_WEB_ITEM.id}
                  href={COMBINED_WEB_ITEM.href}
                  onClick={onClose}
                  className={cn(
                    "lg-nav-item flex items-center gap-2 px-3.5 py-1 rounded-full transition-all group",
                    pathname.startsWith(COMBINED_WEB_ITEM.href)
                      ? "lg-nav-active text-text-main"
                      : "text-text-muted hover:text-text-main"
                  )}
                >
                  <span className="material-symbols-outlined text-[11px]">{COMBINED_WEB_ITEM.icon}</span>
                  <span className="text-[13px]">{COMBINED_WEB_ITEM.label}</span>
                </Link>
              </div>
            )}

            {systemItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}

                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={onClose}
                className={cn(
                  "lg-nav-item flex items-center gap-2.5 px-3 py-1 rounded-full transition-all group",
                  isActive(item.href)
                    ? "lg-nav-active text-text-main"
                    : "text-text-muted hover:text-text-main"
                )}
              >
                <span
                  className={cn(
                    "material-symbols-outlined text-[12px]",
                    isActive(item.href) ? "fill-1" : "group-hover:text-primary transition-colors"
                  )}
                >
                  {item.icon}
                </span>
                <span className="text-[13px] font-medium">{item.label}</span>
              </Link>
            ))}

            {/* Debug items (inside System section, before Settings) */}
            {debugItems.map((item) => {
              const show = item.href !== "/dashboard/translator" || enableTranslator;
              return show ? (
                <Link
                  key={item.href}
                  href={item.href}

                  aria-current={isActive(item.href) ? "page" : undefined}
                  onClick={onClose}
                  className={cn(
                    "lg-nav-item flex items-center gap-2.5 px-3 py-1 rounded-full transition-all group",
                    isActive(item.href)
                      ? "lg-nav-active text-text-main"
                      : "text-text-muted hover:text-text-main"
                  )}
                >
                  <span
                    className={cn(
                      "material-symbols-outlined text-[12px]",
                      isActive(item.href) ? "fill-1" : "group-hover:text-primary transition-colors"
                    )}
                  >
                    {item.icon}
                  </span>
                  <span className="text-[13px] font-medium">{item.label}</span>
                </Link>
              ) : null;
            })}

            {/* Remote */}
            <a
              href="https://9remote.cc"
              target="_blank"
              rel="noreferrer"
              onClick={onClose}
              className={cn(
                "lg-nav-item flex items-center gap-3 px-3 py-1.5 rounded-full transition-all group w-full",
                "text-text-muted hover:text-text-main"
              )}
            >
              <span className="material-symbols-outlined text-[12px] group-hover:text-primary transition-colors">
                computer
              </span>
              <span className="text-[13px] font-medium">9Remote</span>
              <span className="ml-auto text-[10px] font-semibold px-1.5 py-0.5 rounded-[3px] bg-orange-500/15 text-orange-700 dark:text-orange-300">
                HOT
              </span>
            </a>

            {/* 9English */}
            <a
              href="https://9english.net/"
              target="_blank"
              rel="noreferrer"
              onClick={onClose}
              className={cn(
                "lg-nav-item flex items-center gap-3 px-3 py-1.5 rounded-full transition-all group w-full",
                "text-text-muted hover:text-text-main"
              )}
            >
              <span className="material-symbols-outlined text-[12px] group-hover:text-primary transition-colors">
                translate
              </span>
              <span className="text-[13px] font-medium">9English</span>
            </a>

            {/* Settings */}
            <Link
              href="/dashboard/profile"
              aria-current={isActive("/dashboard/profile") ? "page" : undefined}
              onClick={onClose}
              className={cn(
                "lg-nav-item flex items-center gap-2.5 px-3 py-1 rounded-full transition-all group",
                isActive("/dashboard/profile")
                  ? "lg-nav-active text-text-main"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              <span
                className={cn(
                  "material-symbols-outlined text-[12px]",
                  isActive("/dashboard/profile") ? "fill-1" : "group-hover:text-primary transition-colors"
                )}
              >
                settings
              </span>
              <span className="text-[13px] font-medium">Settings</span>
            </Link>
          </div>
        </nav>

      </aside>

    </>
  );
}

Sidebar.propTypes = {
  onClose: PropTypes.func,
};
