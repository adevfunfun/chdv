"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { viRoomStatus } from "@/lib/ui-vi";

type Property = { id: string; name: string };
type Room = {
  id: string;
  roomNumber: string;
  floor: number;
  status: string;
  isPublic: boolean;
};

export default function SettingsPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    api<Property[]>("/properties")
      .then((ps) => {
        setProperties(ps);
        if (ps[0]) {
          setPropertyId(ps[0].id);
        }
      })
      .catch((e: Error) => setErr(e.message));
  }, []);

  useEffect(() => {
    if (!propertyId) return;
    api<Room[]>(`/rooms?propertyId=${propertyId}`)
      .then(setRooms)
      .catch((e: Error) => setErr(e.message));
  }, [propertyId]);

  async function toggle(room: Room) {
    await api(`/rooms/${room.id}/public`, {
      method: "PATCH",
      body: JSON.stringify({ isPublic: !room.isPublic }),
    });
    setRooms((prev) =>
      prev.map((r) =>
        r.id === room.id ? { ...r, isPublic: !r.isPublic } : r,
      ),
    );
  }

  if (err) {
    return <p className="text-rose-600">{err}</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">
          Hiển thị công khai
        </h1>
        <p className="text-sm text-slate-500">
          Chỉ phòng <span className="font-medium text-slate-700">còn trống</span>{" "}
          và được bật <span className="font-medium">hiển thị</span> mới xuất
          hiện trên trang cho khách xem.
        </p>
      </div>
      <div>
        <label className="text-xs font-medium text-slate-600">Tòa nhà</label>
        <select
          className="mt-1 block max-w-md rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
          value={propertyId}
          onChange={(e) => setPropertyId(e.target.value)}
        >
          {properties.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Phòng</th>
              <th className="px-4 py-3">Tầng</th>
              <th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Công khai</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rooms.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {r.roomNumber}
                </td>
                <td className="px-4 py-3 text-slate-600">{r.floor}</td>
                <td className="px-4 py-3 text-slate-600">
                  {viRoomStatus(r.status)}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggle(r)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      r.isPublic
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {r.isPublic ? "Bật" : "Tắt"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
