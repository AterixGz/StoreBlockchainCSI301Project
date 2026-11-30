const MAX_IMAGE_SIZE = 4_000_000;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export default {
  async fetch(request) {
    if (request.method !== "POST") {
      return Response.json(
        { error: "Use POST to upload an image." },
        { status: 405, headers: { Allow: "POST" } }
      );
    }

    const jwt = process.env.PINATA_JWT;

    if (!jwt) {
      return Response.json(
        { error: "PINATA_JWT is missing." },
        { status: 500 }
      );
    }

    let form;

    try {
      form = await request.formData();
    } catch {
      return Response.json({ error: "Invalid upload form." }, { status: 400 });
    }

    const file = form.get("file");

    if (!(file instanceof File) || file.size === 0 || !IMAGE_TYPES.includes(file.type)) {
      return Response.json(
        { error: "Select a JPG, PNG, WebP, or GIF image." },
        { status: 400 }
      );
    }

    if (file.size > MAX_IMAGE_SIZE) {
      return Response.json(
        { error: "Image must be 4 MB or smaller." },
        { status: 413 }
      );
    }

    const upload = new FormData();
    upload.append("file", file);

    try {
      const response = await fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
        method: "POST",
        headers: { Authorization: `Bearer ${jwt}` },
        body: upload,
      });

      if (!response.ok) {
        return Response.json(
          { error: `Pinata rejected the upload (${response.status}).` },
          { status: 502 }
        );
      }

      const { IpfsHash } = await response.json();

      if (typeof IpfsHash !== "string" || !IpfsHash) {
        return Response.json(
          { error: "Pinata did not return a CID." },
          { status: 502 }
        );
      }

      return Response.json({ cid: IpfsHash });
    } catch {
      return Response.json({ error: "Could not upload to Pinata." }, { status: 502 });
    }
  },
};