"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { DayRow, MonthGrid } from "@/lib/recon";

const yen = (n: number) => {
  const sign = n < 0 ? "-" : "";
  return `${sign}¥${Math.abs(n).toLocaleString("ja-JP")}`;
};
const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

function weekday(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return WEEKDAYS[new Date(y, m - 1, d).getDay()];
}
function shiftMonth(month: string, diff: number): string {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(y, m - 1 + diff, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
function fmtMonth(month: string): string {
  const [y, m] = month.split("-");
  return `${y}年${Number(m)}月`;
}
function fmtDateJa(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${y}年${m}月${d}日 (${weekday(date)})`;
}

function SourceBadge({ source }: { source: DayRow["source"] }) {
  if (!source) return <span className="text-neutral-300">—</span>;
  const styles: Record<string, string> = {
    CSV: "bg-emerald-100 text-emerald-700",
    手動: "bg-sky-100 text-sky-700",
    一部CSV: "bg-amber-100 text-amber-700",
    混在: "bg-violet-100 text-violet-700",
  };
  return <span className={`badge ${styles[source]}`}>{source}</span>;
}

function StatusBadge({ row }: { row: DayRow }) {
  if (row.status === null) return null;
  if (row.status === "confirmed") {
    return (
      <span className="badge bg-emerald-100 text-emerald-700">
        確認済{row.auto ? " (自動)" : ""}
      </span>
    );
  }
  if (row.status === "checking") {
    return <span className="badge bg-sky-100 text-sky-700">確認中</span>;
  }
  return (
    <span className="badge border border-neutral-300 bg-white text-neutral-500">
      未確認
    </span>
  );
}

export function GridClient({
  stores,
  grid,
}: {
  stores: Array<{ id: string; code: string; name: string }>;
  grid: MonthGrid;
}) {
  const router = useRouter();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [photoView, setPhotoView] = useState<string | null>(null);

  const nav = (storeId: string, month: string) =>
    router.push(`/grid?store=${storeId}&month=${month}`);

  // 詳細シートの前日/翌日移動はデータのある日だけを対象にする
  const dataRows = grid.rows.filter((r) => r.status !== null);
  const selectedIndex = dataRows.findIndex((r) => r.date === selectedDate);
  const selected = selectedIndex >= 0 ? dataRows[selectedIndex] : null;
  const hasData = dataRows.length > 0;

  return (
    <div className="space-y-4">
      {/* 月・店舗切り替え */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex h-10 items-center gap-1 rounded-md border border-neutral-300 bg-white px-1">
          <button
            className="flex h-8 items-center rounded-sm px-2 text-body hover:bg-neutral-100"
            onClick={() => nav(grid.store.id, shiftMonth(grid.month, -1))}
          >
            ‹ 前月
          </button>
          <input
            type="month"
            value={grid.month}
            onChange={(e) => {
              if (/^\d{4}-\d{2}$/.test(e.target.value)) nav(grid.store.id, e.target.value);
            }}
            aria-label="表示する月"
            className="h-8 rounded-sm border-0 bg-transparent px-1 text-body font-semibold outline-none"
          />
          <button
            className="flex h-8 items-center rounded-sm px-2 text-body hover:bg-neutral-100"
            onClick={() => nav(grid.store.id, shiftMonth(grid.month, 1))}
          >
            翌月 ›
          </button>
        </div>
        <select
          className="input w-auto"
          value={grid.store.id}
          onChange={(e) => nav(e.target.value, grid.month)}
          aria-label="店舗を選択"
        >
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}（{s.code}）
            </option>
          ))}
        </select>
      </div>

      {!hasData && (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-body text-amber-800">
          {fmtMonth(grid.month)}
          の{grid.store.name}にはデータがありません。CSVを取り込むか、前月/翌月で他の月を確認してください。
        </p>
      )}

      <div className="card overflow-hidden">
        {/* ヘッダ */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-neutral-200 p-4">
          <div>
            <h1 className="text-title font-semibold">
              {grid.store.name} — {fmtMonth(grid.month)}
            </h1>
            <p className="mt-1 text-body text-neutral-500">
              未確認: <strong className="text-neutral-900">{grid.unconfirmedCount}件</strong>
              {" / "}累積差額:{" "}
              <strong className="text-red-600">
                {yen(grid.unconfirmedDiffTotal)}
              </strong>
            </p>
            <p className="helper">
              ※確認したい日別行をクリックすると、写真・メモ・手動金額・本部レビューパネルを右に表示します。
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 md:w-auto md:items-end">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-md bg-amber-50 px-3 py-2 text-caption md:justify-end">
              <span className="whitespace-nowrap">
                口座入金{" "}
                <strong className="text-body">{yen(grid.totals.deposit)}</strong>
              </span>
              <span className="whitespace-nowrap">
                POS売上{" "}
                <strong className="text-body">{yen(grid.totals.sales)}</strong>
              </span>
              <span className="whitespace-nowrap">
                差額合計{" "}
                <strong className="text-body text-red-600">
                  {yen(grid.totals.diff)}
                </strong>
              </span>
            </div>
            <button
              className="btn-outline w-full md:w-auto"
              disabled={grid.unconfirmedCount === 0}
              onClick={() => setBulkOpen(true)}
            >
              全未確認を確認済にする
            </button>
          </div>
        </div>

        {/* グリッド */}
        <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="border-b border-neutral-200 bg-neutral-50">
            <tr>
              <th className="th">日付</th>
              <th className="th text-right">口座入金</th>
              <th className="th text-right">POS売上</th>
              <th className="th text-right">差額</th>
              <th className="th">データ元</th>
              <th className="th">店舗報告</th>
              <th className="th">確認状況</th>
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((row) => {
              const empty = row.status === null;
              const highlight =
                row.status === "unconfirmed" || row.status === "checking";
              return (
                <tr
                  key={row.date}
                  onClick={() => !empty && setSelectedDate(row.date)}
                  className={`border-b border-neutral-100 last:border-0 ${
                    empty
                      ? "text-neutral-300"
                      : highlight
                        ? "cursor-pointer bg-amber-50/70 hover:bg-amber-100/70"
                        : "cursor-pointer hover:bg-neutral-50"
                  }`}
                >
                  <td className="td whitespace-nowrap">
                    <span className="font-medium">{row.day}日</span>
                    <span className="ml-1 text-caption text-neutral-500">
                      ({weekday(row.date)})
                    </span>
                  </td>
                  <td className="td num">
                    {row.deposit !== null ? yen(row.deposit) : "—"}
                  </td>
                  <td className="td num">
                    {row.sales !== null ? yen(row.sales) : "—"}
                  </td>
                  <td
                    className={`td text-right font-semibold tabular-nums ${
                      row.diff === null
                        ? ""
                        : row.diff === 0
                          ? "text-neutral-500"
                          : "text-red-600"
                    }`}
                  >
                    {row.diff !== null ? yen(row.diff) : "—"}
                  </td>
                  <td className="td">
                    <SourceBadge source={row.source} />
                  </td>
                  <td className="td">
                    {row.hasPhotos && (
                      <span className="badge mr-1 bg-neutral-100 text-neutral-600">
                        写真
                      </span>
                    )}
                    {row.hasComment && (
                      <span className="badge bg-neutral-100 text-neutral-600">
                        メモ
                      </span>
                    )}
                    {!row.hasPhotos && !row.hasComment && (
                      <span className="text-neutral-300">—</span>
                    )}
                  </td>
                  <td className="td">
                    {empty ? (
                      <span className="text-neutral-300">—</span>
                    ) : (
                      <StatusBadge row={row} />
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>

        <div className="border-t border-neutral-200 px-4 py-2 text-caption text-neutral-500">
          データ元アイコン凡例：
          <span className="badge mx-1 bg-emerald-100 text-emerald-700">CSV</span>
          = 自動取込
          <span className="badge mx-1 bg-sky-100 text-sky-700">手動</span>= 店舗入力
          <span className="badge mx-1 bg-amber-100 text-amber-700">一部CSV</span>
          = 片方のみ
          <span className="badge mx-1 bg-violet-100 text-violet-700">混在</span>
          = 後から手動修正
        </div>
      </div>

      {selected && (
        <DetailSheet
          key={selected.date}
          row={selected}
          storeId={grid.store.id}
          storeName={grid.store.name}
          onClose={() => setSelectedDate(null)}
          onPrev={
            selectedIndex > 0
              ? () => setSelectedDate(dataRows[selectedIndex - 1].date)
              : undefined
          }
          onNext={
            selectedIndex < dataRows.length - 1
              ? () => setSelectedDate(dataRows[selectedIndex + 1].date)
              : undefined
          }
          onSaved={() => {
            router.refresh();
          }}
          onPhoto={setPhotoView}
        />
      )}

      {bulkOpen && (
        <BulkConfirmDialog
          grid={grid}
          onClose={() => setBulkOpen(false)}
          onDone={() => {
            setBulkOpen(false);
            router.refresh();
          }}
        />
      )}

      {photoView && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
          onClick={() => setPhotoView(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoView}
            alt="店舗報告写真"
            className="max-h-full max-w-full rounded-md bg-white"
          />
        </div>
      )}
    </div>
  );
}

function DetailSheet({
  row,
  storeId,
  storeName,
  onClose,
  onPrev,
  onNext,
  onSaved,
  onPhoto,
}: {
  row: DayRow;
  storeId: string;
  storeName: string;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  onSaved: () => void;
  onPhoto: (src: string) => void;
}) {
  const initialStatus = row.status ?? "unconfirmed";
  const [status, setStatus] = useState(initialStatus);
  const [memo, setMemo] = useState(row.memo ?? "");
  const [savedStatus, setSavedStatus] = useState(initialStatus);
  const [savedMemo, setSavedMemo] = useState(row.memo ?? "");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const changed = useMemo(
    () => status !== savedStatus || (memo.trim() || "") !== (savedMemo.trim() || ""),
    [status, memo, savedStatus, savedMemo]
  );

  // 写真は重いので、シートを開いたときに別途読み込む
  const [photos, setPhotos] = useState<string[] | null>(row.hasPhotos ? null : []);
  useEffect(() => {
    if (!row.hasPhotos) return;
    let cancelled = false;
    fetch(`/api/reports/photos?storeId=${storeId}&date=${row.date}`)
      .then((r) => (r.ok ? r.json() : { photos: [] }))
      .then((d) => {
        if (!cancelled) setPhotos(d.photos ?? []);
      })
      .catch(() => {
        if (!cancelled) setPhotos([]);
      });
    return () => {
      cancelled = true;
    };
  }, [row.hasPhotos, row.date, storeId]);

  async function save() {
    setSaving(true);
    setSaveError(null);
    const res = await fetch("/api/reviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeId, date: row.date, status, memo: memo.trim() || null }),
    });
    setSaving(false);
    if (res.ok) {
      setSavedStatus(status);
      setSavedMemo(memo);
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 1500);
      onSaved();
    } else {
      setSaveError("保存に失敗しました。もう一度お試しください");
    }
  }

  const statuses = [
    ["unconfirmed", "未確認"],
    ["checking", "確認中"],
    ["confirmed", "確認済"],
  ] as const;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-black/30">
      <div className="h-full w-full max-w-dialog overflow-y-auto bg-white shadow-lg">
        <div className="flex items-start justify-between border-b border-neutral-200 p-4">
          <div>
            <h2 className="text-body-lg font-semibold">{storeName}</h2>
            <p className="text-caption text-neutral-500">{fmtDateJa(row.date)}</p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={onPrev}
              disabled={!onPrev}
              className="flex h-8 items-center rounded-md px-2 text-body text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
              title="前のデータがある日へ"
            >
              ‹ 前日
            </button>
            <button
              onClick={onNext}
              disabled={!onNext}
              className="flex h-8 items-center rounded-md px-2 text-body text-neutral-600 hover:bg-neutral-100 disabled:opacity-30"
              title="次のデータがある日へ"
            >
              翌日 ›
            </button>
            <button
              onClick={onClose}
              className="icon-btn"
              aria-label="閉じる"
            >
              ×
            </button>
          </div>
        </div>

        <div className="space-y-4 p-4">
          {/* 金額内訳 */}
          <div className="space-y-1 text-body">
            <div className="flex justify-between font-semibold">
              <span>口座入金（実効）</span>
              <span className="tabular-nums">
                {row.deposit !== null ? yen(row.deposit) : "—"}
              </span>
            </div>
            <div className="flex justify-between pl-3 text-caption text-neutral-500">
              <span>└ MF CSV</span>
              <span className="tabular-nums">
                {row.depositCsv !== null ? yen(row.depositCsv) : "—"}
              </span>
            </div>
            {row.depositManual !== null && (
              <div className="flex justify-between pl-3 text-caption text-neutral-500">
                <span>└ 店舗手動</span>
                <span className="tabular-nums">{yen(row.depositManual)}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 font-semibold">
              <span>POS売上（実効）</span>
              <span className="tabular-nums">
                {row.sales !== null ? yen(row.sales) : "—"}
              </span>
            </div>
            <div className="flex justify-between pl-3 text-caption text-neutral-500">
              <span>└ POS CSV</span>
              <span className="tabular-nums">
                {row.salesCsv !== null ? yen(row.salesCsv) : "—"}
              </span>
            </div>
            {row.salesManual !== null && (
              <div className="flex justify-between pl-3 text-caption text-neutral-500">
                <span>└ 店舗手動</span>
                <span className="tabular-nums">{yen(row.salesManual)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-neutral-200 pt-2 font-semibold">
              <span>差額</span>
              <span
                className={`tabular-nums ${row.diff ? "text-red-600" : ""}`}
              >
                {row.diff !== null ? yen(row.diff) : "—"}
              </span>
            </div>
            <div className="flex justify-between pt-1 text-caption text-neutral-500">
              <span>データ元</span>
              <SourceBadge source={row.source} />
            </div>
          </div>

          {/* 写真 */}
          <div>
            <p className="mb-1 text-caption font-medium text-neutral-500">
              写真{photos !== null && `（${photos.length}枚）`}
            </p>
            {photos === null ? (
              <p className="text-body text-neutral-500">読み込み中...</p>
            ) : photos.length > 0 ? (
              <>
                <div className="flex gap-2">
                  {photos.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={src}
                      alt={`店舗報告写真${i + 1}`}
                      onClick={() => onPhoto(src)}
                      className="h-32 w-24 cursor-pointer rounded-sm border border-neutral-200 object-cover"
                    />
                  ))}
                </div>
                <p className="helper">
                  ※写真をクリックで拡大
                </p>
              </>
            ) : (
              <p className="text-body text-neutral-500">未添付</p>
            )}
          </div>

          {/* 店舗コメント */}
          <div>
            <p className="mb-1 text-caption font-medium text-neutral-500">
              店舗コメント
            </p>
            {row.report?.comment ? (
              <p className="rounded-md bg-neutral-100 px-3 py-2 text-body">
                {row.report.comment}
              </p>
            ) : (
              <p className="text-body text-neutral-500">—</p>
            )}
          </div>

          {/* 本部レビュー */}
          <div className="border-t border-neutral-200 pt-3">
            <p className="mb-2 text-body font-semibold">本部レビュー</p>
            <p className="mb-1 text-caption font-medium text-neutral-500">
              確認ステータス
            </p>
            <div className="grid grid-cols-3 gap-2">
              {statuses.map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setStatus(value)}
                  className={`h-8 rounded-md border px-2 text-body font-medium transition ${
                    status === value
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="mb-1 mt-3 text-caption font-medium text-neutral-500">
              経理メモ
            </p>
            <textarea
              value={memo}
              onChange={(e) => setMemo(e.target.value)}
              rows={3}
              className="input"
              placeholder="確認内容や対応記録"
            />
            <p className="helper">
              メモは本部スタッフ間でのみ共有されます
            </p>
          </div>
        </div>

        <div className="sticky bottom-0 border-t border-neutral-200 bg-white p-4">
          {saveError && (
            <p className="mb-2 rounded-md bg-red-50 px-3 py-2 text-body text-red-600">
              {saveError}
            </p>
          )}
          <button
            onClick={save}
            disabled={!changed || saving}
            className={`w-full ${savedMsg ? "btn-primary bg-emerald-600 hover:bg-emerald-600" : "btn-primary"}`}
          >
            {savedMsg
              ? "保存しました"
              : saving
                ? "保存中..."
                : changed
                  ? "保存"
                  : "変更なし"}
          </button>
        </div>
      </div>
    </div>
  );
}

function BulkConfirmDialog({
  grid,
  onClose,
  onDone,
}: {
  grid: MonthGrid;
  onClose: () => void;
  onDone: () => void;
}) {
  const [memo, setMemo] = useState("");
  const [pending, setPending] = useState(false);
  const targets = grid.rows.filter((r) => r.status === "unconfirmed");

  async function run() {
    setPending(true);
    const res = await fetch("/api/reviews/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storeId: grid.store.id, month: grid.month, memo }),
    });
    setPending(false);
    if (res.ok) onDone();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40 p-4">
      <div className="card w-full max-w-dialog p-6 shadow-lg">
        <h3 className="text-body-lg font-semibold">未確認を一括で確認済にします</h3>
        <p className="mt-2 text-body text-neutral-600">
          対象: <strong>{targets.length}件</strong>（
          {targets.map((t) => `${t.day}日`).join("、")}）
          <br />
          累積差額: <strong>{yen(grid.unconfirmedDiffTotal)}</strong>
        </p>
        <p className="mb-1 mt-3 text-caption font-medium text-neutral-500">
          メモ（任意・全件に同じメモが付きます）
        </p>
        <input
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          className="input"
          placeholder={`一括確認済 (累積差額: ${yen(grid.unconfirmedDiffTotal)})`}
        />
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-outline" onClick={onClose}>
            キャンセル
          </button>
          <button className="btn-primary" disabled={pending} onClick={run}>
            {pending ? "処理中..." : "確認済にする"}
          </button>
        </div>
      </div>
    </div>
  );
}
