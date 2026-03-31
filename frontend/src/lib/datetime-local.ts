/** Giá trị cho input type="datetime-local" theo giờ máy người dùng */
export function toDatetimeLocalValue(d = new Date()) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Chuyển từ datetime-local sang ISO gửi API */
export function fromDatetimeLocalValue(s: string) {
  const t = new Date(s);
  if (Number.isNaN(t.getTime())) {
    throw new Error("Ngày giờ không hợp lệ");
  }
  return t.toISOString();
}
