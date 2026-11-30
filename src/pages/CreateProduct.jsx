import { useState } from "react";
import { parseEther } from "ethers";
import { useNavigate } from "react-router-dom";
import { uploadToPinata } from "../services/ipfsService";
import { web3Service } from "../services/web3Service";

const MAX_IMAGE_SIZE = 4_000_000;

export default function CreateProduct({ account }) {
  const navigate = useNavigate();
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (!account || progress) return;

    setError("");

    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const description = String(form.get("description")).trim();
    const price = String(form.get("price")).trim();
    const image = form.get("image");

    if (!name || !description) {
      setError("Enter a product name and description.");
      return;
    }

    try {
      if (parseEther(price) <= 0n) throw new Error();
    } catch {
      setError("Enter a valid ETH price greater than zero, such as 0.01.");
      return;
    }

    if (!(image instanceof File) || image.size === 0) {
      setError("Select a product image.");
      return;
    }

    if (image.size > MAX_IMAGE_SIZE) {
      setError("Image must be 4 MB or smaller.");
      return;
    }

    try {
      setProgress("Uploading image...");
      const cid = await uploadToPinata(image);

      setProgress("Listing product...");
      await web3Service.listProduct(name, description, cid, price);

      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not list the product.");
    } finally {
      setProgress("");
    }
  }

  const inputClass = "mt-1 block w-full rounded-lg border border-gray-300 p-2";

  return (
    <section className="max-w-xl space-y-4">
      <h1 className="text-2xl font-semibold">Sell Item</h1>

      {!account && <p>Connect your wallet to list a new item.</p>}

      <form onSubmit={handleSubmit}>
        <fieldset disabled={!account || Boolean(progress)} className="space-y-4">
          <label className="block">
            Product name
            <input name="name" className={inputClass} required />
          </label>

          <label className="block">
            Description
            <textarea name="description" rows={4} className={inputClass} required />
          </label>

          <label className="block">
            Price (ETH)
            <input
              name="price"
              inputMode="decimal"
              placeholder="0.01"
              className={inputClass}
              required
            />
          </label>

          <label className="block">
            Product image
            <input
              name="image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className={inputClass}
              required
            />
          </label>

          <button
            type="submit"
            className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {progress || "List Item"}
          </button>
        </fieldset>
      </form>

      {error && <p role="alert" className="text-red-700">{error}</p>}
    </section>
  );
}