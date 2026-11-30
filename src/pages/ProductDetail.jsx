// Placeholder page stub for Ohm

export default function ProductDetail({ account }) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-gray-900">Product Detail</h1>
      <p className="text-sm text-gray-500">
        {account ? `Connected: ${account}` : "Wallet not connected."}
      </p>
    </section>
  );
}
