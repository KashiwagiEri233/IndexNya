import { createUploadPolicy } from "@3yearsz/media";

export const LITERATURE_MAX_SIZE = 10 * 1024 * 1024;
export const literatureUpload = createUploadPolicy({
  extensions: [".pdf", ".txt", ".md", ".markdown"],
  maxBytes: LITERATURE_MAX_SIZE,
});

export function literatureError(file: Pick<File, "name" | "type" | "size">) {
  const issue = literatureUpload.check(file);
  if (issue === "too_large") return "文件过大，上限 10 MiB";
  if (issue === "empty") return "文件为空";
  return issue ? "仅支持 PDF / TXT / Markdown 文件" : null;
}
