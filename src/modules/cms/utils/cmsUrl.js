export const slugify = (value = "") =>
  String(value ?? "")
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

// Builds an absolute public-site URL; safe when the CMS path already has a query string.
export const buildFrontendUrl = (path, { preview = false } = {}) => {
  if (!path) return "";

  const base = (
    process.env.NEXT_PUBLIC_FRONTEND_URL || "http://localhost:3000"
  ).replace(/\/+$/, "");

  const url = new URL(path, `${base}/`);

  if (preview) {
    url.searchParams.set("preview", "true");
  }

  return url.toString();
};
