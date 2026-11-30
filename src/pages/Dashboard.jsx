import { useEffect, useState } from "react";
import { formatEther } from "ethers";
import { Link } from "react-router-dom";
import { web3Service } from "../services/web3Service";

const STATUS_LABELS = ["Available", "Paid", "Shipped", "Completed"];

export default function Dashboard({ account }) {
  const [tab, setTab] = useState("sales");
  const [products, setProducts] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!account) return;

    let active = true;

    web3Service
      .getAllProducts()
      .then((items) => {
        if (!active) return;
        setProducts(items);
        setLoadError("");
      })
      .catch(() => {
        if (active) setLoadError("Could not load orders.");
      });

    return () => {
      active = false;
    };
  }, [account]);

  async function updateOrder(action, successMessage) {
    if (busy) return;

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      await action();
      setMessage(successMessage);

      try {
        setProducts(await web3Service.getAllProducts());
        setLoadError("");
      } catch {
        setProducts(null);
        setLoadError("Order updated. Reopen My Orders to refresh the list.");
      }
    } catch (error) {
      setActionError(error?.shortMessage || error?.message || "Could not update the order.");
    } finally {
      setBusy(false);
    }
  }

  function submitReview(event, productId) {
    event.preventDefault();

    const form = event.currentTarget;
    const data = new FormData(form);
    const rating = Number(data.get("rating"));
    const comment = String(data.get("comment") ?? "").trim();

    if (!comment) {
      setActionError("Enter a review before submitting.");
      return;
    }

    void updateOrder(async () => {
      await web3Service.submitReview(productId, rating, comment);
      form.reset();
    }, "Review submitted.");
  }

  const address = account?.toLowerCase();
  const orders = products?.filter((product) => {
    const participant = tab === "sales" ? product.seller : product.buyer;
    return participant?.toLowerCase() === address;
  });

  const buttonClass =
    "rounded-lg bg-gray-900 px-4 py-2 text-white disabled:opacity-50";

  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">My Orders</h1>

      {!account ? (
        <p>Connect your wallet to view your orders.</p>
      ) : (
        <>
          <div className="flex gap-2">
            <button
              type="button"
              aria-pressed={tab === "sales"}
              onClick={() => setTab("sales")}
              className="rounded-lg border px-3 py-2 aria-pressed:bg-gray-100"
            >
              My Listings
            </button>
            <button
              type="button"
              aria-pressed={tab === "purchases"}
              onClick={() => setTab("purchases")}
              className="rounded-lg border px-3 py-2 aria-pressed:bg-gray-100"
            >
              My Purchases
            </button>
          </div>

          {loadError && <p role="alert">{loadError}</p>}
          {actionError && <p role="alert" className="text-red-700">{actionError}</p>}
          {message && <p role="status" className="text-green-700">{message}</p>}
          {busy && <p role="status">Updating order...</p>}
          {!loadError && products === null && <p>Loading orders...</p>}
          {orders?.length === 0 && <p>No items in this tab yet.</p>}

          <ul className="space-y-3">
            {orders?.map((product) => {
              const status = Number(product.status);

              return (
                <li key={String(product.id)} className="space-y-3 rounded-xl border p-4">
                  <Link to={`/product/${product.id}`} className="font-semibold underline">
                    {product.name}
                  </Link>
                  <p>{formatEther(product.price)} ETH</p>
                  <p>Status: {STATUS_LABELS[status] ?? "Unknown status"}</p>

                  {tab === "sales" && status === 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      className={buttonClass}
                      onClick={() => updateOrder(
                        () => web3Service.markAsShipped(product.id),
                        "Item marked as shipped."
                      )}
                    >
                      Mark as Shipped
                    </button>
                  )}

                  {tab === "purchases" && status === 2 && (
                    <button
                      type="button"
                      disabled={busy}
                      className={buttonClass}
                      onClick={() => updateOrder(
                        () => web3Service.confirmDelivery(product.id),
                        "Delivery confirmed."
                      )}
                    >
                      Confirm Delivery
                    </button>
                  )}

                  {tab === "purchases" && status === 3 && (
                    <form onSubmit={(event) => submitReview(event, product.id)}>
                      <fieldset disabled={busy} className="space-y-3">
                        <legend className="font-medium">Write a Review</legend>
                        <label className="block">
                          Rating
                          <select name="rating" defaultValue="5" className="ml-2 rounded border p-1">
                            {[5, 4, 3, 2, 1].map((rating) => (
                              <option key={rating} value={rating}>{rating}/5</option>
                            ))}
                          </select>
                        </label>
                        <label className="block">
                          Comment
                          <textarea name="comment" required className="block w-full rounded border p-2" />
                        </label>
                        <button type="submit" className={buttonClass}>Submit Review</button>
                      </fieldset>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}