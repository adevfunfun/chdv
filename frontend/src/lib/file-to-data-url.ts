const MAX_BYTES = 2_800_000;

/** Đọc ảnh thành data URL (giới hạn kích thước — phù hợp demo, không thay storage). */
export async function fileToDataUrl(file: File): Promise<string> {
  if (file.size > MAX_BYTES) {
    throw new Error("Ảnh quá lớn (tối đa khoảng 2,8 MB)");
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Không đọc được ảnh"));
    reader.readAsDataURL(file);
  });
}
