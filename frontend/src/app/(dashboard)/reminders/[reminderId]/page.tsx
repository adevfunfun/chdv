"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { viReminderType } from "@/lib/ui-vi";

type ReminderDetail = {
  id: string;
  type: string;
  message: string;
  dueDate: string;
  isSent: boolean;
  entityRef?: string | null;
  assigneeName?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  contactHow?: string | null;
  createdAt?: string;
};

export default function ReminderDetailPage() {
  const params = useParams();
  const reminderId =
    typeof params.reminderId === "string"
      ? params.reminderId
      : params.reminderId?.[0] ?? "";
  const [data, setData] = useState<ReminderDetail | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!reminderId) return;
    setErr(null);
    api<ReminderDetail>(`/reminders/${encodeURIComponent(reminderId)}`)
      .then(setData)
      .catch((e: Error) => {
        setErr(e.message);
        setData(null);
      });
  }, [reminderId]);

  if (err) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-rose-600">{err}</p>
        <Link
          href="/reminders"
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Quay lại danh sách nhắc việc
        </Link>
      </div>
    );
  }

  if (!data) {
    return <p className="text-sm text-slate-500">Đang tải…</p>;
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 pb-12">
      <div>
        <Link
          href="/reminders"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Nhắc việc
        </Link>
        <h1 className="mt-3 text-2xl font-semibold text-slate-900">
          Chi tiết nhắc việc
        </h1>
        <p className="mt-1 text-sm font-medium text-indigo-600">
          {viReminderType(data.type)}
        </p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-xs font-semibold uppercase text-slate-500">
            Nội dung
          </h2>
          <p className="mt-1 text-sm text-slate-900">{data.message}</p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase text-slate-500">
            Hạn thực hiện
          </h2>
          <p className="mt-1 text-sm text-slate-900">
            {new Date(data.dueDate).toLocaleString("vi-VN")}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase text-slate-500">
            Trạng thái gửi (demo)
          </h2>
          <p className="mt-1 text-sm text-slate-900">
            {data.isSent ? "Đã gửi (giả lập)" : "Chờ gửi"}
          </p>
        </div>
        <div className="border-t border-slate-100 pt-4">
          <h2 className="text-xs font-semibold uppercase text-slate-500">
            Nhắc ai
          </h2>
          <p className="mt-1 text-sm text-slate-900">
            {data.assigneeName?.trim() || "—"}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase text-slate-500">
            Liên hệ
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-slate-800">
            {data.contactPhone && (
              <li>
                <span className="text-slate-500">Điện thoại: </span>
                <a
                  href={`tel:${data.contactPhone.replace(/\s/g, "")}`}
                  className="text-indigo-600 hover:underline"
                >
                  {data.contactPhone}
                </a>
              </li>
            )}
            {data.contactEmail && (
              <li>
                <span className="text-slate-500">Email: </span>
                <a
                  href={`mailto:${data.contactEmail}`}
                  className="text-indigo-600 hover:underline"
                >
                  {data.contactEmail}
                </a>
              </li>
            )}
            {!data.contactPhone && !data.contactEmail && (
              <li className="text-slate-500">Chưa có SĐT / email</li>
            )}
          </ul>
        </div>
        <div>
          <h2 className="text-xs font-semibold uppercase text-slate-500">
            Cách liên hệ
          </h2>
          <p className="mt-1 whitespace-pre-wrap text-sm text-slate-900">
            {data.contactHow?.trim() || "—"}
          </p>
        </div>
        {data.entityRef && (
          <div>
            <h2 className="text-xs font-semibold uppercase text-slate-500">
              Tham chiếu
            </h2>
            <p className="mt-1 font-mono text-xs text-slate-600">
              {data.entityRef}
            </p>
          </div>
        )}
        {data.createdAt && (
          <p className="text-xs text-slate-400">
            Tạo lúc {new Date(data.createdAt).toLocaleString("vi-VN")}
          </p>
        )}
      </div>
    </div>
  );
}
