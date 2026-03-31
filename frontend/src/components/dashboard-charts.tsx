"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { viRoomStatus } from "@/lib/ui-vi";

const STATUS_COLORS: Record<string, string> = {
  AVAILABLE: "#0ea5e9",
  OCCUPIED: "#10b981",
  RESERVED: "#8b5cf6",
  MAINTENANCE: "#64748b",
};

function fmtMoney(n: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(n);
}

function monthLabel(y: number, m: number) {
  return `T${m}/${String(y).slice(-2)}`;
}

function OccupancyRing({ rate }: { rate: number }) {
  const clamped = Math.min(100, Math.max(0, rate));
  const r = 52;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;
  return (
    <div className="flex flex-col items-center justify-center py-2">
      <svg
        width="140"
        height="140"
        viewBox="0 0 120 120"
        className="drop-shadow-sm"
        aria-hidden
      >
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke="url(#occGrad)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={offset}
          transform="rotate(-90 60 60)"
        />
        <defs>
          <linearGradient id="occGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#22c55e" />
          </linearGradient>
        </defs>
      </svg>
      <p className="-mt-16 text-center text-2xl font-bold tabular-nums text-slate-900">
        {clamped}%
      </p>
      <p className="mt-10 text-center text-xs font-medium text-slate-500">
        Tỷ lệ lấp đầy
      </p>
    </div>
  );
}

export function DashboardCharts({
  roomByStatus,
  revenueLast6Months,
  unpaidByProperty,
  occupancyRate,
}: {
  roomByStatus: { status: string; count: number }[];
  revenueLast6Months: { year: number; month: number; total: number }[];
  unpaidByProperty: { propertyName: string; total: number }[];
  occupancyRate: number;
}) {
  const pieData = roomByStatus
    .filter((x) => x.count > 0)
    .map((x) => ({
      name: viRoomStatus(x.status),
      value: x.count,
      status: x.status,
    }));

  const revenueData = revenueLast6Months.map((x) => ({
    label: monthLabel(x.year, x.month),
    total: x.total,
  }));

  const unpaidData = unpaidByProperty.map((x) => ({
    ...x,
    name:
      x.propertyName.length > 22
        ? `${x.propertyName.slice(0, 20)}…`
        : x.propertyName,
  }));

  return (
    <section
      className="space-y-6"
      aria-label="Biểu đồ tổng quan"
    >
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Biểu đồ & xu hướng
        </h2>
        <p className="text-sm text-slate-500">
          Trạng thái phòng, doanh thu các tháng và công nợ theo tòa
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Doanh thu đã ghi nhận (hóa đơn đã trả) — 6 tháng gần nhất
          </h3>
          <div className="mt-4 h-[280px] w-full min-h-[220px]">
            {revenueData.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-400">
                Chưa có dữ liệu
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={revenueData}
                  margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    axisLine={{ stroke: "#e2e8f0" }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickFormatter={(v) =>
                      v >= 1e9
                        ? `${(v / 1e9).toFixed(1)}B`
                        : `${Math.round(v / 1e6)}tr`
                    }
                    axisLine={{ stroke: "#e2e8f0" }}
                    width={44}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                    formatter={(value: number) => [fmtMoney(value), "Doanh thu"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#4f46e5"
                    strokeWidth={2}
                    fill="url(#revFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900">
            Phân bổ trạng thái phòng
          </h3>
          <div className="mt-2 h-[220px] w-full">
            {pieData.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-400">
                Chưa có phòng
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell
                        key={entry.status}
                        fill={STATUS_COLORS[entry.status] ?? "#94a3b8"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, _name, item) => {
                      const name =
                        (item as { payload?: { name?: string } })?.payload
                          ?.name ?? "";
                      return [`${value} phòng`, name];
                    }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
          <ul className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
            {pieData.map((d) => (
              <li key={d.status} className="inline-flex items-center gap-1.5">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: STATUS_COLORS[d.status] ?? "#94a3b8",
                  }}
                />
                {d.name}: {d.value}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-900">
            Hóa đơn chưa thanh toán theo tòa (top)
          </h3>
          <div className="mt-4 h-[min(320px,28vh)] min-h-[200px] w-full lg:h-[300px]">
            {unpaidData.length === 0 ? (
              <p className="flex h-full items-center justify-center text-sm text-slate-400">
                Không có khoản chờ thu
              </p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  layout="vertical"
                  data={unpaidData}
                  margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 11, fill: "#64748b" }}
                    tickFormatter={(v) =>
                      v >= 1e9
                        ? `${(v / 1e9).toFixed(1)}B`
                        : `${Math.round(v / 1e6)}tr`
                    }
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={108}
                    tick={{ fontSize: 10, fill: "#475569" }}
                  />
                  <Tooltip
                    formatter={(value: number) => fmtMoney(value)}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #e2e8f0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="total"
                    fill="#f59e0b"
                    radius={[0, 6, 6, 0]}
                    maxBarSize={28}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-gradient-to-b from-indigo-50/40 to-white p-4 shadow-sm">
          <h3 className="text-center text-sm font-semibold text-slate-900">
            Lấp đầy danh mục
          </h3>
          <OccupancyRing rate={occupancyRate} />
          <p className="mt-2 text-center text-[11px] leading-relaxed text-slate-500">
            Tỷ lệ phòng đang thuê hoặc giữ chỗ trên tổng số phòng
          </p>
        </div>
      </div>
    </section>
  );
}
