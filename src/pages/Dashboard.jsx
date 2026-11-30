// Placeholder page stub for Pee

export default function Dashboard({ account }) {
  return (
    <section className="space-y-2">
      <h1 className="text-2xl font-semibold text-gray-900">My Orders</h1>
      <p className="text-sm text-gray-500">
        {account ? `Connected: ${account}` : "Connect your wallet to view your orders."}
      </p>
    </section>
  );
}
