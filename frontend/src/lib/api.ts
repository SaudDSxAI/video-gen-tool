/**
 * Thin fetch wrapper for the FastAPI backend. Auth is a cookie the
 * backend sets on login/signup, so every request just needs
 * credentials: "include".
 */
// The backend runs on port 8010 (start.sh). Without NEXT_PUBLIC_API_URL, use the same host the page was opened on,
// so uploads work from localhost and 127.0.0.1 alike.
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:8010` : "http://localhost:8010");

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  // JSON calls go through this site (/api, see next.config.ts); uploads go straight to the backend (no size limit).
  const base = options.body instanceof FormData ? API_URL : "/api";
  const res = await fetch(`${base}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(options.body && !(options.body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Something went wrong (${res.status}).`;
    try {
      const data = await res.json();
      message = data.detail || message;
    } catch {
      // ignore, use the default message
    }
    throw new ApiError(message, res.status);
  }

  if (res.status === 204) return undefined as T;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return undefined as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body !== undefined ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body !== undefined ? JSON.stringify(body) : undefined }),
  /** `init` e.g. { keepalive: true } so a last save still reaches the server while the tab closes. */
  put: <T>(path: string, body?: unknown, init: RequestInit = {}) =>
    request<T>(path, { ...init, method: "PUT", body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

export function fileUrl(path: string | null | undefined) {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `/api${path}`;
}

export function downloadUrl(path: string) {
  return `${API_URL}${path}`;
}

/**
 * Downloads a backend file route (a zip, a single image, ...) via fetch
 * instead of a plain <a href download> link. A plain link to a different
 * origin is unreliable for downloads -- some browsers ignore the `download` attribute cross-origin
 * (the API is on :8010, the site on :3010)
 * and just navigate/open the file instead of saving it. Fetching it
 * ourselves and saving the bytes as a blob works the same way everywhere,
 * and lets us show a real error if it fails instead of nothing happening.
 */
async function saveResponseAsFile(res: Response, fallbackFilename: string) {
  let filename = fallbackFilename;
  const disposition = res.headers.get("content-disposition");
  const match = disposition?.match(/filename\*?=(?:UTF-8''|")?([^";]+)"?/i);
  if (match?.[1]) {
    try {
      filename = decodeURIComponent(match[1]);
    } catch {
      filename = match[1];
    }
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(blobUrl);
}

export async function triggerDownload(path: string, fallbackFilename = "download") {
  const res = await fetch(`${API_URL}${path}`, { credentials: "include" });
  if (!res.ok) {
    let message = `Download failed (${res.status}).`;
    try {
      const data = await res.json();
      message = data.detail || message;
    } catch {
      // ignore, use the default message
    }
    throw new ApiError(message, res.status);
  }
  await saveResponseAsFile(res, fallbackFilename);
}

/**
 * Same idea as triggerDownload, but for a link that's already a full URL
 * (e.g. a presigned S3 link) rather than a backend route -- used for the
 * merged voiceover file. A plain `<a href download>` to a different origin
 * isn't reliably honored by browsers (same problem triggerDownload solves
 * for backend routes), so this fetches the bytes and saves them as a blob
 * instead.
 */
export async function triggerDownloadFromUrl(url: string, fallbackFilename = "download") {
  const res = await fetch(url);
  if (!res.ok) {
    throw new ApiError(`Download failed (${res.status}).`, res.status);
  }
  await saveResponseAsFile(res, fallbackFilename);
}

/**
 * Uploads one file (plus a few text fields) to the backend and reports progress.
 * Uses XMLHttpRequest because fetch can't report upload progress.
 */
export function uploadFile<T>(
  path: string,
  file: File,
  fields: Record<string, string | null | undefined> = {},
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}${path}`);
    xhr.withCredentials = true;
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) onProgress(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new ApiError("Couldn't reach the server. Check your connection and try again.", 0));
    xhr.onload = () => {
      let data: unknown = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        // not JSON -- fall through to the generic message
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(data as T);
      } else {
        const detail = (data as { detail?: unknown } | null)?.detail;
        reject(new ApiError(typeof detail === "string" ? detail : `Upload failed (${xhr.status}).`, xhr.status));
      }
    };
    const form = new FormData();
    form.append("file", file);
    for (const [key, value] of Object.entries(fields)) {
      if (value) form.append(key, value);
    }
    xhr.send(form);
  });
}
