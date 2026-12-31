import { useEffect, useState } from "react";
import { Heart, X, Trash2 } from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function WishlistWidget({ products = [], customer }) {
  const [open, setOpen] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!customer) {
      return;
    }

    let cancelled = false;

    const loadWishlist = async () => {
      try {
        setLoading(true);

        const token = localStorage.getItem("gamezone_token");

        const response = await fetch(
          `${API}/wishlist`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Could not load wishlist.");
        }

        if (!cancelled) {
          setWishlist(data.products);
        }
      } catch (error) {
        console.error("Wishlist error:", error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadWishlist();

    return () => {
      cancelled = true;
    };
  }, [customer]);

  const toggleWishlist = async (product) => {
    if (!customer) {
      alert("Please log in to use your wishlist.");
      return;
    }

    const token = localStorage.getItem("gamezone_token");

    const alreadySaved = wishlist.some(
      (item) => item.id === product.id
    );

    try {
      const response = await fetch(
        alreadySaved
          ? `${API}/wishlist/${product.id}`
          : `${API}/wishlist`,
        {
          method: alreadySaved ? "DELETE" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          ...(alreadySaved
            ? {}
            : {
                body: JSON.stringify({
                  productId: product.id,
                }),
              }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Wishlist update failed.");
      }

      if (alreadySaved) {
        setWishlist((current) =>
          current.filter((item) => item.id !== product.id)
        );
      } else {
        setWishlist((current) => [
          ...current,
          {
            ...product,
            image_url: product.image_url || product.image,
          },
        ]);
      }
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-[90] rounded-full bg-purple-600 p-4 text-white shadow-xl shadow-purple-900/40 transition hover:scale-110 hover:bg-purple-500"
        title="My Wishlist"
      >
        <Heart size={24} />

        {customer && wishlist.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full bg-pink-500 text-xs font-bold">
            {wishlist.length}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-sm">
          <button
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full"
            aria-label="Close wishlist"
          />

          <div className="absolute right-0 top-0 flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#101019] shadow-2xl">

            <div className="flex items-center justify-between border-b border-white/10 p-6">
              <div>
                <p className="text-sm font-bold tracking-widest text-purple-400">
                  GAMEZONE
                </p>

                <h2 className="mt-1 text-2xl font-black">
                  My Wishlist ❤️
                </h2>

                <p className="mt-1 text-sm text-gray-400">
                  {wishlist.length} saved products
                </p>
              </div>

              <button
                onClick={() => setOpen(false)}
                className="rounded-xl bg-white/5 p-3 hover:bg-red-500"
              >
                <X size={22} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              {!customer ? (
                <p className="py-10 text-center text-gray-400">
                  Please log in to use your wishlist.
                </p>
              ) : loading ? (
                <p className="py-10 text-center text-gray-400">
                  Loading your wishlist...
                </p>
              ) : (
                products.map((product) => {
                  const saved = wishlist.some(
                    (item) => item.id === product.id
                  );

                  return (
                    <div
                      key={product.id}
                      className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4"
                    >
                      <img
                        src={
                          product.image ||
                          product.image_url ||
                          "https://placehold.co/100x100/171727/ffffff?text=GAME"
                        }
                        alt={product.name}
                        className="h-16 w-16 rounded-lg object-cover"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-white">
                          {product.name}
                        </p>

                        <p className="mt-1 text-sm text-purple-400">
                          ${Number(product.price).toFixed(2)}
                        </p>
                      </div>

                      <button
                        onClick={() => toggleWishlist(product)}
                        className={`rounded-lg p-3 transition ${
                          saved
                            ? "bg-red-500/15 text-red-400 hover:bg-red-500/25"
                            : "bg-purple-500/15 text-purple-400 hover:bg-purple-500/25"
                        }`}
                        title={saved ? "Remove from wishlist" : "Add to wishlist"}
                      >
                        {saved ? (
                          <Trash2 size={19} />
                        ) : (
                          <Heart size={19} />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="border-t border-white/10 p-5">
              <button
                onClick={() => setOpen(false)}
                className="w-full rounded-xl bg-purple-600 py-3 font-bold text-white hover:bg-purple-500"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}