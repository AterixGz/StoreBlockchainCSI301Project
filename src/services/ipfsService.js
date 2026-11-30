export async function uploadToPinata(file) {
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Please select an image.");
  }

  const form = new FormData();
  form.append("file", file);

  const response = await fetch("/api/upload", {
    method: "POST",
    body: form,
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || typeof result?.cid !== "string") {
    throw new Error(result?.error ?? "Upload failed. Check that /api/upload is running.");
  }

  return result.cid;
}