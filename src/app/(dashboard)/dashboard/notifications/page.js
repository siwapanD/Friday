"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/shared/components/Card";
import { CardSkeleton } from "@/shared/components/Loading";

const ADVICE = {
  use_now: { text: "ใช้ได้เลย — บัญชีติดลิมิตอยู่", tone: "bg-red-500/10 text-red-600 dark:text-red-300" },
  use_soon: { text: "ใกล้หมดอายุ — ควรใช้", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  expiring_blocked: { text: "ใกล้หมดอายุ — ใช้ได้เมื่อติดลิมิต", tone: "bg-amber-500/10 text-amber-700 dark:text-amber-300" },
  hold: { text: "เก็บไว้ใช้ตอนติดลิมิต", tone: "bg-primary/10 text-primary" },
};

const PROVIDER_NAMES = { claude: "Claude", codex: "Codex" };

function formatDate(value) {
  if (!value) return "ไม่ระบุ";
  return new Date(value).toLocaleString("th-TH", { dateStyle: "medium", timeStyle: "short" });
}

function formatTimeLeft(value) {
  if (!value) return "-";
  const hours = Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 3600000));
  const days = Math.floor(hours / 24);
  return days > 0 ? `${days} วัน ${hours % 24} ชม.` : `${hours} ชม.`;
}

export default function NotificationsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force) => {
    try {
      const response = await fetch(`/api/usage/reset-cards${force ? "?force=1" : ""}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "โหลดข้อมูลไม่สำเร็จ");
      setData(result);
      setError(null);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => load(false), 0);
    return () => clearTimeout(timer);
  }, [load]);

  if (loading && !data) return <CardSkeleton />;

  const cards = data?.cards || [];
  const first = cards[0];

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-300">
          {error}
        </div>
      )}

      {first && (
        <Card>
          <div className="text-xs text-text-muted">ควรใช้ใบนี้ก่อน</div>
          <div className="mt-1 text-lg font-semibold text-text-main">
            {PROVIDER_NAMES[first.provider]} · {first.account}
          </div>
          <div className="text-sm text-text-muted">
            {first.label} · หมดอายุ {formatDate(first.expiresAt)} (เหลือ {formatTimeLeft(first.expiresAt)})
          </div>
          <span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-medium ${ADVICE[first.advice].tone}`}>
            {ADVICE[first.advice].text}
          </span>
        </Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold text-text-main">บัตร reset ทั้งหมด</h2>
            <p className="text-xs text-text-muted">
              ตรวจแล้ว {data?.accountsChecked ?? 0} บัญชี · อัปเดต {formatDate(data?.checkedAt)}
            </p>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/dashboard/quota" className="text-primary hover:underline">
              ไปกดใช้ที่ Quota Tracker
            </Link>
            <button
              type="button"
              onClick={() => { setLoading(true); load(true); }}
              disabled={loading}
              className="rounded-full border border-border px-3 py-1 text-text-main hover:bg-surface-2 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "กำลังโหลด..." : "รีเฟรช"}
            </button>
          </div>
        </div>

        {cards.length === 0 ? (
          <p className="py-8 text-center text-sm text-text-muted">ไม่มีบัตร reset ที่ใช้ได้ (รองรับบัญชี Claude และ Codex แบบ OAuth)</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs text-text-muted">
                <tr>
                  <th className="px-2 py-2 font-medium">ลำดับ</th>
                  <th className="px-2 py-2 font-medium">บัญชี</th>
                  <th className="px-2 py-2 font-medium">บัตร</th>
                  <th className="px-2 py-2 font-medium">หมดอายุ</th>
                  <th className="px-2 py-2 font-medium">เหลือเวลา</th>
                  <th className="px-2 py-2 font-medium">คำแนะนำ</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((card) => (
                  <tr key={card.id} className="border-t border-black/5 dark:border-white/5">
                    <td className="px-2 py-2 tabular-nums">{card.order}</td>
                    <td className="px-2 py-2">
                      <div className="text-text-main">{card.account}</div>
                      <div className="text-xs text-text-muted">{PROVIDER_NAMES[card.provider]}</div>
                    </td>
                    <td className="px-2 py-2">
                      {card.label}
                      {card.count > 1 && <span className="text-text-muted"> ×{card.count}</span>}
                    </td>
                    <td className="px-2 py-2 whitespace-nowrap">{formatDate(card.expiresAt)}</td>
                    <td className="px-2 py-2 whitespace-nowrap">{formatTimeLeft(card.expiresAt)}</td>
                    <td className="px-2 py-2">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${ADVICE[card.advice].tone}`}>
                        {ADVICE[card.advice].text}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-text-muted">
          บัตรใช้ได้เฉพาะบัญชีของมันเอง · Codex เลือกใบไม่ได้ ระบบต้นทางเป็นผู้ตัดใบ
        </p>
      </Card>

      {data?.errors?.length > 0 && (
        <Card>
          <h2 className="font-semibold text-text-main">บัญชีที่ตรวจไม่ได้</h2>
          <ul className="mt-2 text-sm text-text-muted">
            {data.errors.map((item) => (
              <li key={item.connectionId}>
                {PROVIDER_NAMES[item.provider]} · {item.account}: {item.message}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
