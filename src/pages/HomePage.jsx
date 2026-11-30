// Placeholder page stub for Ohm

export default function HomePage({ account }) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-gray-900">Storefront</h1>
      <p className="text-sm text-gray-500">
        {account ? `Connected: ${account}` : "Connect your wallet to browse and purchase items."}
      </p>
    </section>
  );
}
