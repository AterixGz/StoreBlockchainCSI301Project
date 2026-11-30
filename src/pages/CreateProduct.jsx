// Placeholder page stub for Pee

export default function CreateProduct({ account }) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-gray-900">Sell Item</h1>
      <p className="text-sm text-gray-500">
        {account ? `Connected: ${account}` : "Connect your wallet to list a new item."}
      </p>
    </section>
  );
}
