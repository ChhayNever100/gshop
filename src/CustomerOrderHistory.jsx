import { useEffect, useState } from "react";
import { Package, Clock, ShoppingBag } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function CustomerOrderHistory({ customer }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const loadOrders = async () => {
      const token = localStorage.getItem("gamezone_token");

      if (!token) {
        setError("Please log in again to view your orders.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `${API}/auth/orders`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.message || "Could not load your orders."
          );
        }

        if (!cancelled) {
          setOrders(data.orders || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (customer) {
      loadOrders();
    }

    return () => {
      cancelled = true;
    };
  }, [customer]);

  return (
    <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5">

      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-xl bg-purple-600/20 p-3 text-purple-400">
          <ShoppingBag size={22} />
        </div>

        <div>
          <h3 className="font-bold text-white">
            My Order History
          </h3>

          <p className="text-xs text-gray-400">
            Your previous GAMEZONE purchases
          </p>
        </div>
      </div>

      {loading ? (
        <p className="py-5 text-center text-sm text-gray-400">
          Loading your orders...
        </p>
      ) : error ? (
        <p className="rounded-xl bg-red-500/10 p-4 text-sm text-red-400">
          {error}
        </p>
      ) : orders.length === 0 ? (
        <div className="py-8 text-center">
          <Package
            size={35}
            className="mx-auto mb-3 text-gray-500"
          />

          <p className="font-semibold text-gray-300">
            No purchases yet
          </p>

          <p className="mt-2 text-xs text-gray-500">
            Your orders will appear here after checkout.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-xl border border-white/10 bg-[#11111a] p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-gray-500">
                    ORDER NUMBER
                  </p>

                  <p className="mt-1 text-sm font-bold text-purple-400">
                    {order.order_number}
                  </p>
                </div>

                <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs font-semibold text-purple-300">
                  {order.status}
                </span>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    order.payment_status === "paid"
                      ? "bg-green-500/10 text-green-400"
                      : "bg-yellow-500/10 text-yellow-300"
                  }`}
                >
                  {(order.payment_status || "unpaid").toUpperCase()}
                </span>
              </div>

              <div className="my-4 border-t border-white/10" />

              <div className="space-y-3">
                {(order.items || []).map((item, index) => (
                  <div
                    key={`${item.id || item.name}-${index}`}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-gray-200">
                        {item.name}
                      </p>

                      <p className="text-xs text-gray-500">
                        Quantity: {item.quantity}
                      </p>
                    </div>

                    <p className="shrink-0 font-semibold text-gray-300">
                      ${(Number(item.price) * Number(item.quantity)).toFixed(2)}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 border-t border-white/10 pt-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-400">
                    Total
                  </span>

                  <span className="text-lg font-black text-purple-400">
                    ${Number(order.total || 0).toFixed(2)}
                  </span>
                </div>

                <p className="mt-3 flex items-center gap-2 text-xs text-gray-500">
                  <Clock size={13} />

                  {order.created_at
                    ? new Date(order.created_at).toLocaleString()
                    : "Date unavailable"}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}