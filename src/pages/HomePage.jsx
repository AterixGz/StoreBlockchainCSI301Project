import { useEffect, useState } from "react";
import { formatEther } from "ethers";
import { Link } from "react-router-dom";
import { web3Service } from "../services/web3Service";

const STATUS_LABELS = ["Available", "Paid", "Shipped", "Completed"];

export default function HomePage() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    web3Service
      .getAllProducts()
      .then((items) => {
        if (active) setProducts(items);
      })
      .catch(() => {
        if (active) setError("Could not load products.");
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Storefront</h1>

      {error && <p role="alert">{error}</p>}
      {!error && products === null && <p>Loading products...</p>}
      {products?.length === 0 && <p>No products yet.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products?.map((product) => (
          <li key={String(product.id)}>
            <Link
              to={`/product/${product.id}`}
              className="block h-full overflow-hidden rounded-xl border border-gray-200 hover:border-gray-400"
            >
              {product.ipfsHash && !product.ipfsHash.startsWith("QmPlaceholder") && (
                <img
                  src={`https://gateway.pinata.cloud/ipfs/${encodeURIComponent(product.ipfsHash)}`}
                  alt={product.name}
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              )}

              <div className="space-y-1 p-4">
                <h2 className="font-semibold">{product.name}</h2>
                <p>{formatEther(product.price)} ETH</p>
                <p className="text-sm text-gray-600">
                  {STATUS_LABELS[Number(product.status)] ?? "Unknown status"}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}