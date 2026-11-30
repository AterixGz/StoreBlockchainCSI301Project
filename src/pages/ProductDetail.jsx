import { useEffect, useState } from "react";
import { formatEther } from "ethers";
import { Link, useParams } from "react-router-dom";
import { web3Service } from "../services/web3Service";

const STATUS_LABELS = ["Available", "Paid", "Shipped", "Completed"];

export default function ProductDetail({ account }) {
  const { id } = useParams();

  return <ProductDetails key={id} id={id} account={account} />;
}

function ProductDetails({ id, account }) {
  const [product, setProduct] = useState(undefined);
  const [reviews, setReviews] = useState(null);
  const [productError, setProductError] = useState("");
  const [reviewError, setReviewError] = useState("");
  const [buyError, setBuyError] = useState("");
  const [isBuying, setIsBuying] = useState(false);
  const [purchase, setPurchase] = useState(null);

  useEffect(() => {
    let active = true;

    web3Service
      .getAllProducts()
      .then((items) => {
        if (!active) return;

        const selected = items.find((item) => String(item.id) === id);
        setProduct(selected ?? null);
      })
      .catch(() => {
        if (active) setProductError("Could not load this product.");
      });

    return () => {
      active = false;
    };
  }, [id]);

  const productId = product?.id;

  useEffect(() => {
    if (productId === undefined) return;

    let active = true;

    web3Service
      .getProductReviews(productId)
      .then((items) => {
        if (active) setReviews(items);
      })
      .catch(() => {
        if (active) setReviewError("Could not load reviews.");
      });

    return () => {
      active = false;
    };
  }, [productId]);

  if (productError) return <p role="alert">{productError}</p>;
  if (product === undefined) return <p>Loading product...</p>;

  if (!product) {
    return (
      <section className="space-y-3">
        <p>Product not found.</p>
        <Link to="/" className="underline">Back to Storefront</Link>
      </section>
    );
  }

  const status = Number(product.status);
  const isSeller = account?.toLowerCase() === product.seller.toLowerCase();
  const canBuy = status === 0 && Boolean(account) && !isSeller;
  const hasImage =
    product.ipfsHash && !product.ipfsHash.startsWith("QmPlaceholder");

  async function handleBuy() {
    if (!canBuy || isBuying) return;

    setIsBuying(true);
    setBuyError("");

    try {
      const result = await web3Service.buyProduct(product.id, product.price);

      setProduct({ ...product, status: 1 });
      setPurchase({ hash: result?.hash ?? null });
    } catch (error) {
      const rejected = error?.code === "ACTION_REJECTED" || error?.code === 4001;

      setBuyError(
        rejected ? "Purchase cancelled." : "Purchase failed. Please try again."
      );
    } finally {
      setIsBuying(false);
    }
  }

  return (
    <section className="space-y-6">
      <Link to="/" className="text-sm underline">Back to Storefront</Link>

      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">{product.name}</h1>

        {hasImage && (
          <img
            src={`https://gateway.pinata.cloud/ipfs/${encodeURIComponent(product.ipfsHash)}`}
            alt={product.name}
            className="max-h-96 w-full rounded-xl object-contain"
          />
        )}

        <p className="text-gray-600">{product.description}</p>
        <p className="text-lg font-semibold">{formatEther(product.price)} ETH</p>
        <p>Status: {STATUS_LABELS[status] ?? "Unknown status"}</p>
        <p className="break-all text-sm text-gray-600">Seller: {product.seller}</p>

        {status === 0 && !account && <p>Connect your wallet to buy this item.</p>}
        {status === 0 && isSeller && <p>This item is listed by your account.</p>}

        {canBuy && (
          <button
            type="button"
            disabled={isBuying}
            onClick={handleBuy}
            className="rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-50"
          >
            {isBuying ? "Waiting for confirmation..." : "Buy Item"}
          </button>
        )}

        {buyError && <p role="alert" className="text-red-700">{buyError}</p>}

        {purchase && (
          <p role="status" className="text-green-700">
            {web3Service.USE_MOCK ? "Mock purchase complete." : "Purchase complete."}
            {purchase.hash && (
              <>
                {" "}
                <a
                  href={`https://sepolia.etherscan.io/tx/${purchase.hash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  View on Sepolia Etherscan
                </a>
              </>
            )}
          </p>
        )}
      </div>

      <section className="space-y-3 border-t border-gray-200 pt-4">
        <h2 className="text-lg font-semibold">Reviews</h2>

        {reviewError && <p role="alert">{reviewError}</p>}
        {!reviewError && reviews === null && <p>Loading reviews...</p>}
        {reviews?.length === 0 && <p>No reviews yet.</p>}

        <ul className="space-y-3">
          {reviews?.map((review, index) => (
            <li
              key={`${review.reviewer}-${review.timestamp}-${index}`}
              className="space-y-1 rounded-lg border border-gray-200 p-3"
            >
              <p className="font-medium">{review.rating}/5 stars</p>
              <p>{review.comment}</p>
              <p className="break-all text-sm text-gray-600">{review.reviewer}</p>
            </li>
          ))}
        </ul>
      </section>
    </section>
  );
}