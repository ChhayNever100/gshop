import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Coins,
  TicketPercent,
  Search,
  Bell,
  Menu,
  X,
  Gamepad2,
  TrendingUp,
  DollarSign,
  ShoppingCart,
  ArrowUpRight,
  Plus,
  ChevronRight,
  ShieldCheck,
  LogOut,
  Pencil,
  Trash2,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const navigation = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "products", label: "Products", icon: Package },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "customers", label: "Customers", icon: Users },
  { id: "rewards", label: "Gamer Rewards", icon: Coins },
  { id: "discounts", label: "Discounts", icon: TicketPercent },
];

const sectionDescriptions = {
  products: "Add, edit, and organize your gaming products.",
  orders: "View purchases and manage order statuses.",
  customers: "Manage customer accounts and profiles.",
  rewards: "Manage customer coins and reward bonuses.",
  discounts: "Create coupons and promotional campaigns.",
};

// Send requests to the backend
async function apiRequest(path, options = {}) {
  const token = localStorage.getItem("gamezone_admin_token");

  if (!token) {
    throw new Error("Admin session missing. Please sign in again.");
  }

  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      ...(options.body
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    localStorage.removeItem("gamezone_admin_token");
    throw new Error("Admin session expired. Please sign in again.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}
// Convert database discount data into frontend format
function formatDiscount(item) {
  return {
    id: item.id,
    code: item.code,
    type: item.type,
    value: Number(item.value),
    expiresAt: item.expires_at
      ? String(item.expires_at).slice(0, 10)
      : "",
    enabled: item.enabled,
    flashSale: item.flash_sale,
  };
}

function AdminDashboard({
  onBackToStore,
  products = [],
  onProductsChange = () => {},
  orders = [],
  accounts: initialAccounts = [],
  onOrdersChange = () => {},
  discounts = [],
  onDiscountsChange = () => {},
}) {
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [orderStatusFilter, setOrderStatusFilter] = useState("All");
  const [loading, setLoading] = useState(false);

  // PRODUCT FORM
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [productForm, setProductForm] = useState({
    name: "",
    category: "",
    price: "",
    oldPrice: "",
    rating: "5",
    image: "",
    tag: "",
    stock: "10",
  });

  // DISCOUNT FORM
  const [discountCode, setDiscountCode] = useState("");
  const [discountType, setDiscountType] = useState("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [discountExpiry, setDiscountExpiry] = useState("");
  const [discountIsFlashSale, setDiscountIsFlashSale] = useState(false);
  const [discountMessage, setDiscountMessage] = useState("");
  const [accounts, setAccounts] = useState(initialAccounts);
  const activeNavigation = navigation.find(
    (item) => item.id === activePage
  );

  const pageTitle =
    activePage === "dashboard"
      ? "Dashboard Overview"
      : activeNavigation?.label || "Dashboard";

  // LOAD ORDERS FROM DATABASE
  useEffect(() => {
    if (activePage !== "orders") return;

    let cancelled = false;

    const loadOrders = async () => {
      setLoading(true);

      try {
        const data = await apiRequest("/orders");

        if (!cancelled) {
          onOrdersChange(data.orders);
        }
      } catch (error) {
        if (!cancelled) {
          alert(`Could not load orders: ${error.message}`);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadOrders();

    return () => {
      cancelled = true;
    };
  }, [activePage, onOrdersChange]);

  // LOAD DISCOUNTS FROM DATABASE
  useEffect(() => {
    if (activePage !== "discounts") return;

    let cancelled = false;

    const loadDiscounts = async () => {
      setLoading(true);

      try {
        const data = await apiRequest("/discounts");

        if (!cancelled) {
          onDiscountsChange(
            data.discounts.map(formatDiscount)
          );
        }
      } catch (error) {
        if (!cancelled) {
          alert(`Could not load discounts: ${error.message}`);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDiscounts();

    return () => {
      cancelled = true;
    };
  }, [activePage, onDiscountsChange]);
  // LOAD CUSTOMERS FROM POSTGRESQL
useEffect(() => {
  if (activePage !== "customers" && activePage !== "rewards") return;

  let cancelled = false;

  const loadCustomers = async () => {
    setLoading(true);

    try {
      const data = await apiRequest("/customers");

      if (!cancelled) {
        setAccounts(data.customers);
      }
    } catch (error) {
      if (!cancelled) {
        alert(`Could not load customers: ${error.message}`);
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  };

  loadCustomers();

  return () => {
    cancelled = true;
  };
}, [activePage]);
  // ==========================================
  // PRODUCT MANAGEMENT
  // ==========================================

  const resetProductForm = () => {
    setProductForm({
      name: "",
      category: "",
      price: "",
      oldPrice: "",
      rating: "5",
      image: "",
      tag: "",
      stock: "10",
    });

    setEditingProduct(null);
    setShowProductForm(false);
  };

  const handleAddProduct = () => {
    resetProductForm();
    setShowProductForm(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);

    setProductForm({
      name: product.name || "",
      category: product.category || "",
      price: String(product.price ?? ""),
      oldPrice: String(product.oldPrice ?? ""),
      rating: String(product.rating ?? "5"),
      image: product.image || "",
      tag: product.tag || "",
      stock: String(product.stock ?? 0),
    });

    setShowProductForm(true);
  };

  const handleProductFormChange = (event) => {
    const { name, value } = event.target;

    setProductForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSaveProduct = async (event) => {
    event.preventDefault();

    if (
      !productForm.name.trim() ||
      !productForm.category.trim() ||
      !Number.isFinite(Number(productForm.price)) ||
      Number(productForm.price) < 0 ||
      !Number.isInteger(Number(productForm.stock)) ||
      Number(productForm.stock) < 0
    ) {
      alert("Please enter valid product information.");
      return;
    }

    const productData = {
      name: productForm.name.trim(),
      category: productForm.category.trim(),
      price: Number(productForm.price),
      oldPrice:
        productForm.oldPrice === "" ||
        !Number.isFinite(Number(productForm.oldPrice))
          ? null
          : Number(productForm.oldPrice),
      rating: Number(productForm.rating) || 5,
      image: productForm.image,
      tag: productForm.tag,
      stock: Number(productForm.stock),
    };

    try {
      const isEditing = Boolean(editingProduct);

      const data = await apiRequest(
        isEditing
          ? `/products/${editingProduct.id}`
          : "/products",
        {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify({
            ...productData,
            image_url: productData.image,
          }),
        }
      );

      const savedProduct = {
        ...productData,
        ...data.product,
        id: data.product.id,
        price: Number(data.product.price),
        stock: Number(data.product.stock),
        image: data.product.image_url || productData.image,
        oldPrice: productData.oldPrice,
        rating: productData.rating,
        tag: productData.tag,
      };

      if (isEditing) {
        onProductsChange((current) =>
          current.map((product) =>
            product.id === editingProduct.id
              ? savedProduct
              : product
          )
        );
      } else {
        onProductsChange((current) => [
          ...current,
          savedProduct,
        ]);
      }

      resetProductForm();
      alert("Product saved successfully!");
    } catch (error) {
      alert(`Product could not be saved: ${error.message}`);
    }
  };

  const handleDeleteProduct = async (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/products/${product.id}`, {
        method: "DELETE",
      });

      onProductsChange((current) =>
        current.filter((item) => item.id !== product.id)
      );

      alert("Product deleted successfully!");
    } catch (error) {
      alert(`Product could not be deleted: ${error.message}`);
    }
  };

  // ==========================================
  // ORDER MANAGEMENT
  // ==========================================

  const updateOrderStatus = async (orderNumber, newStatus) => {
    try {
      await apiRequest(
        `/orders/${encodeURIComponent(orderNumber)}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus }),
        }
      );

      onOrdersChange((current) =>
        current.map((order) =>
          order.orderNumber === orderNumber
            ? { ...order, status: newStatus }
            : order
        )
      );
    } catch (error) {
      alert(`Could not update order: ${error.message}`);
    }
  };

  const handleDeleteOrder = async (orderNumber) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete order ${orderNumber}?`
    );

    if (!confirmed) return;

    try {
      await apiRequest(
        `/orders/${encodeURIComponent(orderNumber)}`,
        { method: "DELETE" }
      );

      onOrdersChange((current) =>
        current.filter(
          (order) => order.orderNumber !== orderNumber
        )
      );

      alert("Order deleted successfully!");
    } catch (error) {
      alert(`Could not delete order: ${error.message}`);
    }
  };

  // ==========================================
  // DISCOUNT MANAGEMENT
  // ==========================================

  const addDiscount = async (event) => {
    event.preventDefault();

    const code = discountCode.trim().toUpperCase();
    const value = Number(discountValue);

    if (!code || !Number.isFinite(value) || value <= 0) {
      setDiscountMessage("Please enter a valid code and value.");
      return;
    }

    if (discountType === "percentage" && value > 100) {
      setDiscountMessage("Percentage cannot exceed 100.");
      return;
    }

    try {
      const data = await apiRequest("/discounts", {
        method: "POST",
        body: JSON.stringify({
          code,
          type: discountType,
          value,
          expiresAt: discountExpiry,
          flashSale: discountIsFlashSale,
        }),
      });

      onDiscountsChange((current) => [
        ...current,
        formatDiscount(data.discount),
      ]);

      setDiscountCode("");
      setDiscountValue("");
      setDiscountExpiry("");
      setDiscountIsFlashSale(false);
      setDiscountMessage("Discount created successfully!");
    } catch (error) {
      setDiscountMessage(error.message);
    }
  };

  const editDiscount = async (discount) => {
    const newValue = window.prompt(
      "Enter the new discount value:",
      String(discount.value)
    );

    if (newValue === null) return;

    const value = Number(newValue);

    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      (discount.type === "percentage" && value > 100)
    ) {
      alert("Please enter a valid discount value.");
      return;
    }

    try {
      const data = await apiRequest(
        `/discounts/${discount.id}`,
        {
          method: "PUT",
          body: JSON.stringify({ value }),
        }
      );

      onDiscountsChange((current) =>
        current.map((item) =>
          item.id === discount.id
            ? formatDiscount(data.discount)
            : item
        )
      );

      alert("Discount updated successfully!");
    } catch (error) {
      alert(error.message);
    }
  };

  const toggleDiscount = async (discount) => {
    try {
      const data = await apiRequest(
        `/discounts/${discount.id}`,
        {
          method: "PUT",
          body: JSON.stringify({
            enabled: !discount.enabled,
          }),
        }
      );

      onDiscountsChange((current) =>
        current.map((item) =>
          item.id === discount.id
            ? formatDiscount(data.discount)
            : item
        )
      );
    } catch (error) {
      alert(error.message);
    }
  };

  const deleteDiscount = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this discount?"
    );

    if (!confirmed) return;

    try {
      await apiRequest(`/discounts/${id}`, {
        method: "DELETE",
      });

      onDiscountsChange((current) =>
        current.filter((item) => item.id !== id)
      );

      alert("Discount deleted successfully!");
    } catch (error) {
      alert(error.message);
    }
  };

  // ==========================================
  // GAMER REWARDS MANAGEMENT
  // ==========================================

  const [rewardMessage, setRewardMessage] = useState("");

  const adjustCustomerCoins = async (account, coins) => {
    try {
      const data = await apiRequest(
        `/customers/${account.id}/coins`,
        {
          method: "PUT",
          body: JSON.stringify({ coins }),
        }
      );

      setAccounts((current) =>
        current.map((item) =>
          item.id === account.id
            ? { ...item, coins: data.customer.coins }
            : item
        )
      );

      setRewardMessage(
        `${data.customer.name} now has ${data.customer.coins} coins.`
      );
    } catch (error) {
      setRewardMessage(error.message);
    }
  };

  const promptCoinAdjustment = (account) => {
    const answer = window.prompt(
      `Enter coins to add to ${account.name} (use a negative number to remove coins):`,
      "50"
    );

    if (answer === null) return;

    const coins = Number(answer);

    if (
      !Number.isInteger(coins) ||
      coins === 0 ||
      Math.abs(coins) > 100000
    ) {
      alert("Please enter a non-zero whole number.");
      return;
    }

    adjustCustomerCoins(account, coins);
  };

  // ==========================================
  // DASHBOARD
  // ==========================================

  const renderDashboard = () => (
    <>
      <div className="mb-8">
        <p className="mb-2 text-sm text-purple-300">
          Welcome to your control center
        </p>

        <h2 className="text-3xl font-bold tracking-tight text-white">
          Store Overview
        </h2>

        <p className="mt-2 text-sm text-zinc-400">
          Here's what's happening with GAMEZONE.
        </p>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total Revenue",
            value: `$${orders.reduce(
              (sum, order) => sum + Number(order.total || 0),
              0
            ).toFixed(2)}`,
            detail: "From loaded orders",
            icon: DollarSign,
            color: "text-emerald-400",
          },
          {
            label: "Total Orders",
            value: orders.length,
            detail: "Loaded orders",
            icon: ShoppingCart,
            color: "text-blue-400",
          },
          {
            label: "Customers",
            value: accounts.length,
            detail: "Current customer records",
            icon: Users,
            color: "text-purple-400",
          },
          {
            label: "Products",
            value: products.length,
            detail: "Products in your catalog",
            icon: Package,
            color: "text-orange-400",
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.label}
              className="rounded-2xl border border-white/10 bg-[#11111b] p-5 transition hover:border-purple-500/40"
            >
              <div className="mb-5 flex items-center justify-between">
                <span className="text-sm text-zinc-400">
                  {stat.label}
                </span>

                <div className="rounded-xl bg-white/5 p-3">
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
              </div>

              <h3 className="text-3xl font-bold text-white">
                {stat.value}
              </h3>

              <p className="mt-2 text-xs text-zinc-500">
                {stat.detail}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-[#11111b] p-6 xl:col-span-2">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-white">
                Sales Overview
              </h3>

              <p className="mt-1 text-xs text-zinc-500">
                Store revenue
              </p>
            </div>

            <TrendingUp className="h-5 w-5 text-purple-400" />
          </div>

          <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-center">
            <TrendingUp className="mb-3 h-9 w-9 text-purple-400" />

            <p className="font-medium text-zinc-300">
              Sales chart coming soon
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#11111b] p-6">
          <h3 className="font-semibold text-white">Quick Actions</h3>

          <div className="mt-6 space-y-3">
            {[
              { label: "Manage Products", page: "products", icon: Package },
              { label: "View Orders", page: "orders", icon: ShoppingBag },
              { label: "View Customers", page: "customers", icon: Users },
              { label: "Manage Discounts", page: "discounts", icon: TicketPercent },
            ].map((action) => {
              const Icon = action.icon;

              return (
                <button
                  key={action.page}
                  onClick={() => setActivePage(action.page)}
                  className="flex w-full items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-3 text-left transition hover:border-purple-500/40 hover:bg-purple-500/10"
                >
                  <span className="flex items-center gap-3 text-sm text-zinc-300">
                    <Icon className="h-4 w-4 text-purple-400" />
                    {action.label}
                  </span>

                  <ChevronRight className="h-4 w-4 text-zinc-500" />
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-white/10 bg-[#11111b] p-6">
        <div className="mb-5 flex items-center justify-between">
          <h3 className="font-semibold text-white">Recent Orders</h3>

          <button
            onClick={() => setActivePage("orders")}
            className="text-sm text-purple-400 hover:text-purple-300"
          >
            View all
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-400">
            Open Orders to load your saved orders.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.slice(-5).reverse().map((order) => (
              <div
                key={order.orderNumber}
                className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-semibold text-white">
                    {order.orderNumber}
                  </p>

                  <p className="text-sm text-zinc-400">
                    {order.customer?.fullName || "Guest Customer"}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="font-bold text-purple-300">
                    ${Number(order.total || 0).toFixed(2)}
                  </p>

                  <p className="text-xs text-zinc-500">
                    {order.status || "Pending"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );

  // ==========================================
  // PRODUCT FORM
  // ==========================================

  const renderProductForm = () => (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4">
      <form
        onSubmit={handleSaveProduct}
        className="my-auto w-full max-w-2xl space-y-5 rounded-2xl border border-white/10 bg-[#151522] p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-white">
              {editingProduct ? "Edit Product" : "Add New Product"}
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Enter your product information.
            </p>
          </div>

          <button
            type="button"
            onClick={resetProductForm}
            className="rounded-lg p-2 text-gray-400 hover:bg-white/10 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: "Product Name *", name: "name", placeholder: "Phantom Gaming Mouse" },
            { label: "Category *", name: "category", placeholder: "Gaming Mouse" },
            { label: "Price ($) *", name: "price", type: "number" },
            { label: "Old Price ($)", name: "oldPrice", type: "number" },
            { label: "Rating", name: "rating", type: "number" },
            { label: "Product Tag", name: "tag", placeholder: "BEST SELLER" },
            { label: "Stock Quantity", name: "stock", type: "number" },
          ].map((field) => (
            <div key={field.name}>
              <label className="mb-2 block text-sm text-gray-300">
                {field.label}
              </label>

              <input
                name={field.name}
                type={field.type || "text"}
                value={productForm[field.name]}
                onChange={handleProductFormChange}
                placeholder={field.placeholder || ""}
                min={field.type === "number" ? "0" : undefined}
                step={field.name === "rating" ? "0.1" : field.type === "number" ? "0.01" : undefined}
                required={field.name === "name" || field.name === "category" || field.name === "price"}
                className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
              />
            </div>
          ))}

          <div className="sm:col-span-2">
            <label className="mb-2 block text-sm text-gray-300">
              Product Image URL
            </label>

            <input
              name="image"
              value={productForm.image}
              onChange={handleProductFormChange}
              placeholder="https://example.com/product-image.jpg"
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>
        </div>

        {productForm.image && (
          <img
            src={productForm.image}
            alt="Product preview"
            className="h-28 w-28 rounded-xl border border-white/10 object-cover"
          />
        )}

        <div className="flex justify-end gap-3 border-t border-white/10 pt-5">
          <button
            type="button"
            onClick={resetProductForm}
            className="rounded-xl border border-white/10 px-5 py-3 text-gray-300 hover:bg-white/5"
          >
            Cancel
          </button>

          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-500"
          >
            {editingProduct ? "Save Changes" : "Create Product"}
          </button>
        </div>
      </form>
    </div>
  );

  // ==========================================
  // PRODUCTS PAGE
  // ==========================================

  const renderProducts = () => {
    const filteredProducts = products.filter((product) =>
      `${product.name || ""} ${product.category || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return (
      <div className="space-y-6">
        {showProductForm && renderProductForm()}

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold text-white">
              Product Management
            </h2>

            <p className="mt-1 text-sm text-gray-400">
              Manage your GAMEZONE store products.
            </p>
          </div>

          <button
            onClick={handleAddProduct}
            className="flex items-center justify-center gap-2 rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-500"
          >
            <Plus size={18} />
            Add Product
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-semibold text-white">All Products</h3>

            <span className="text-sm text-gray-400">
              {products.length} products
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <p className="py-12 text-center text-gray-400">
              No products found.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex flex-col gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:flex-row sm:items-center"
                >
                  <img
                    src={
                      product.image ||
                      "https://placehold.co/100x100/171727/ffffff?text=GAME"
                    }
                    alt={product.name}
                    className="h-16 w-16 rounded-lg object-cover"
                  />

                  <div className="min-w-0 flex-1">
                    <h4 className="truncate font-semibold text-white">
                      {product.name}
                    </h4>

                    <p className="mt-1 text-sm text-gray-400">
                      {product.category}
                    </p>

                    <p className="mt-1 font-semibold text-purple-400">
                      ${Number(product.price || 0).toFixed(2)}
                    </p>

                    <p className="mt-1 text-sm text-gray-400">
                      Stock: {product.stock ?? 0} units
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleEditProduct(product)}
                      className="flex items-center gap-2 rounded-lg border border-blue-500/30 px-4 py-2 text-sm text-blue-400 hover:bg-blue-500/10"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteProduct(product)}
                      className="flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==========================================
  // ORDERS PAGE
  // ==========================================

  const renderOrders = () => {
    const filteredOrders = orders.filter((order) => {
      const name = order.customer?.fullName || "";
      const number = order.orderNumber || "";
      const email = order.accountEmail || order.customer?.email || "";

      return (
        number.toLowerCase().includes(search.toLowerCase()) ||
        name.toLowerCase().includes(search.toLowerCase()) ||
        email.toLowerCase().includes(search.toLowerCase())
      );
    });

    const visibleOrders = filteredOrders.filter((order) =>
      orderStatusFilter === "All"
        ? true
        : (order.status || "Pending") === orderStatusFilter
    );

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-white">
            Orders Management
          </h2>

          <p className="mt-1 text-sm text-gray-400">
            View customer purchases and manage delivery statuses.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-gray-400">Total Orders</p>
            <p className="mt-2 text-3xl font-bold text-white">
              {orders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-gray-400">Pending Orders</p>
            <p className="mt-2 text-3xl font-bold text-yellow-400">
              {orders.filter(
                (order) => !order.status || order.status === "Pending"
              ).length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h3 className="font-semibold text-white">All Orders</h3>

            <select
              value={orderStatusFilter}
              onChange={(event) =>
                setOrderStatusFilter(event.target.value)
              }
              className="rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-2 text-sm text-white outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Processing">Processing</option>
              <option value="Shipped">Shipped</option>
              <option value="Delivered">Delivered</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {loading ? (
            <p className="py-10 text-center text-gray-400">
              Loading orders...
            </p>
          ) : visibleOrders.length === 0 ? (
            <p className="py-12 text-center text-gray-400">
              No orders found.
            </p>
          ) : (
            <div className="space-y-4">
              {visibleOrders.map((order) => (
                <div
                  key={order.orderNumber}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row">
                    <div>
                      <p className="font-bold text-white">
                        {order.orderNumber}
                      </p>

                      <p className="mt-1 text-sm text-gray-400">
                        {order.customer?.fullName || "Guest Customer"}
                      </p>

                      <p className="text-sm text-gray-500">
                        {order.accountEmail ||
                          order.customer?.email ||
                          "No email"}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        {order.date
                          ? new Date(order.date).toLocaleString()
                          : "Date unavailable"}
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-purple-400">
                        ${Number(order.total || 0).toFixed(2)}
                      </p>

                      <div className="mt-2 space-y-1">
                        {order.items?.map((item, index) => (
                          <p
                            key={`${item.id || item.name}-${index}`}
                            className="text-sm text-gray-300"
                          >
                            {item.name} × {item.quantity || 1}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                      value={order.status || "Pending"}
                      onChange={(event) =>
                        updateOrderStatus(
                          order.orderNumber,
                          event.target.value
                        )
                      }
                      className="rounded-lg border border-white/10 bg-[#0b0b13] px-3 py-2 text-sm text-white outline-none focus:border-purple-500"
                    >
                      <option value="Pending">Pending</option>
                      <option value="Processing">Processing</option>
                      <option value="Shipped">Shipped</option>
                      <option value="Delivered">Delivered</option>
                      <option value="Cancelled">Cancelled</option>
                      <option value="Completed">Completed</option>
                    </select>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          order.paymentStatus === "paid"
                            ? "bg-green-500/10 text-green-400"
                            : order.paymentStatus === "failed"
                              ? "bg-red-500/10 text-red-400"
                              : "bg-yellow-500/10 text-yellow-300"
                        }`}
                      >
                        {(order.paymentStatus || "unpaid").toUpperCase()}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          handleDeleteOrder(order.orderNumber)
                        }
                        className="rounded-lg border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-400 hover:bg-red-500/10"
                      >
                        Delete Order
                      </button>

                      <button
                        onClick={() =>
                          updateOrderStatus(order.orderNumber, "Completed")
                        }
                        disabled={order.status === "Completed"}
                        className="rounded-lg border border-green-500/30 px-4 py-2 text-sm font-semibold text-green-400 hover:bg-green-500/10 disabled:opacity-40"
                      >
                        {order.status === "Completed"
                          ? "Completed ✓"
                          : "Mark as Done"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==========================================
  // CUSTOMERS PAGE
  // ==========================================

  const renderCustomers = () => {
    const filteredCustomers = accounts.filter((account) =>
      `${account.name || ""} ${account.email || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    const orderCount = (email) =>
      orders.filter(
        (order) =>
          order.accountEmail?.toLowerCase() === email?.toLowerCase()
      ).length;

    const totalSpent = (email) =>
      orders
        .filter(
          (order) =>
            order.accountEmail?.toLowerCase() === email?.toLowerCase()
        )
        .reduce(
          (sum, order) => sum + Number(order.total || 0),
          0
        );

    return (
      <div>
        <div className="mb-8">
          <p className="mb-2 text-sm text-purple-300">
            GAMEZONE MANAGEMENT
          </p>

          <h2 className="text-3xl font-bold text-white">Customers</h2>

          <p className="mt-2 text-sm text-zinc-400">
            View registered customers and their shopping activity.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">Registered Customers</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {accounts.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">Customers Who Purchased</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {accounts.filter((account) =>
                orders.some(
                  (order) =>
                    order.accountEmail?.toLowerCase() ===
                    account.email?.toLowerCase()
                )
              ).length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">Never Purchased</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {accounts.filter(
                (account) =>
                  !orders.some(
                    (order) =>
                      order.accountEmail?.toLowerCase() ===
                      account.email?.toLowerCase()
                  )
              ).length}
            </p>
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111b]">
          <div className="border-b border-white/10 p-5">
            <h3 className="text-lg font-semibold text-white">
              Customer List
            </h3>
          </div>

          {filteredCustomers.length === 0 ? (
            <p className="p-8 text-center text-zinc-400">
              No customers found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-zinc-400">
                  <tr>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Coins</th>
                    <th className="p-4">Orders</th>
                    <th className="p-4">Total Spent</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredCustomers.map((account) => (
                    <tr
                      key={account.id}
                      className="border-t border-white/10 text-zinc-300"
                    >
                      <td className="p-4 font-medium text-white">
                        {account.name}
                      </td>

                      <td className="p-4">{account.email}</td>

                      <td className="p-4">
                        <span className="font-semibold text-yellow-300">
                          {Number(account.coins ?? 0)}
                        </span>
                      </td>

                      <td className="p-4">
                        {orderCount(account.email)}
                      </td>

                      <td className="p-4 text-purple-300">
                        ${totalSpent(account.email).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==========================================
  // DISCOUNTS PAGE
  // ==========================================

  const renderDiscounts = () => (
    <div>
      <div className="mb-8">
        <p className="mb-2 text-sm text-purple-300">
          GAMEZONE MANAGEMENT
        </p>

        <h2 className="text-3xl font-bold text-white">
          Discounts & Flash Sales
        </h2>

        <p className="mt-2 text-sm text-zinc-400">
          Create and manage promotional offers for your customers.
        </p>
      </div>

      <div className="mb-8 rounded-2xl border border-white/10 bg-[#11111b] p-6">
        <h3 className="mb-6 text-xl font-semibold text-white">
          Create New Discount
        </h3>

        <form onSubmit={addDiscount} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm text-zinc-300">
              Coupon Code
            </label>

            <input
              value={discountCode}
              onChange={(event) => setDiscountCode(event.target.value)}
              placeholder="Example: GAMING20"
              required
              className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm text-zinc-300">
                Discount Type
              </label>

              <select
                value={discountType}
                onChange={(event) => setDiscountType(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-white outline-none"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount ($)</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm text-zinc-300">
                Discount Value
              </label>

              <input
                type="number"
                min="0.01"
                step="0.01"
                value={discountValue}
                onChange={(event) => setDiscountValue(event.target.value)}
                placeholder="Example: 20"
                required
                className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm text-zinc-300">
              Expiration Date
            </label>

            <input
              type="date"
              value={discountExpiry}
              onChange={(event) => setDiscountExpiry(event.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#09090f] px-4 py-3 text-white outline-none"
            />
          </div>

          <label className="flex items-center gap-3 text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={discountIsFlashSale}
              onChange={(event) =>
                setDiscountIsFlashSale(event.target.checked)
              }
              className="h-4 w-4 accent-purple-500"
            />

            Mark as Flash Sale
          </label>

          {discountMessage && (
            <p className="text-sm text-purple-300">
              {discountMessage}
            </p>
          )}

          <button
            type="submit"
            className="rounded-xl bg-purple-600 px-6 py-3 font-semibold text-white transition hover:bg-purple-500"
          >
            Create Discount
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#11111b] p-6">
        <h3 className="mb-6 text-xl font-semibold text-white">
          Existing Discounts ({discounts.length})
        </h3>

        {loading ? (
          <p className="py-8 text-center text-gray-400">
            Loading discounts...
          </p>
        ) : discounts.length === 0 ? (
          <p className="text-sm text-zinc-400">
            No discounts have been created yet.
          </p>
        ) : (
          <div className="space-y-4">
            {discounts.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-[#09090f] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-lg font-bold text-white">
                      {item.code}
                    </h4>

                    {item.flashSale && (
                      <span className="rounded-full bg-orange-500/10 px-3 py-1 text-xs text-orange-400">
                        FLASH SALE
                      </span>
                    )}

                    <span
                      className={`rounded-full px-3 py-1 text-xs ${
                        item.enabled
                          ? "bg-green-500/10 text-green-400"
                          : "bg-zinc-500/10 text-zinc-400"
                      }`}
                    >
                      {item.enabled ? "Active" : "Disabled"}
                    </span>
                  </div>

                  <p className="mt-2 text-sm text-purple-300">
                    {item.type === "percentage"
                      ? `${item.value}% OFF`
                      : `$${Number(item.value).toFixed(2)} OFF`}
                  </p>

                  <p className="mt-1 text-xs text-zinc-500">
                    Expires: {item.expiresAt || "No expiration date"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => toggleDiscount(item)}
                    className="rounded-lg border border-purple-500/30 px-4 py-2 text-sm text-purple-300 hover:bg-purple-500/10"
                  >
                    {item.enabled ? "Disable" : "Enable"}
                  </button>

                  <button
                    type="button"
                    onClick={() => editDiscount(item)}
                    className="rounded-lg border border-blue-500/30 px-4 py-2 text-sm text-blue-400 hover:bg-blue-500/10"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteDiscount(item.id)}
                    className="rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  // ==========================================
  // REWARDS PAGE
  // ==========================================

  const renderRewards = () => {
    const totalCoins = accounts.reduce(
      (sum, account) => sum + Number(account.coins ?? 0),
      0
    );

    const averageCoins = accounts.length
      ? Math.round(totalCoins / accounts.length)
      : 0;

    return (
      <div>
        <div className="mb-8">
          <p className="mb-2 text-sm text-purple-300">
            GAMEZONE MANAGEMENT
          </p>

          <h2 className="text-3xl font-bold text-white">
            Gamer Rewards
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            Customers earn 50 welcome coins at registration and 10 coins for
            every $10 spent. 100 coins equal $1 at checkout.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">Coins In Circulation</p>
            <p className="mt-3 text-3xl font-bold text-yellow-300">
              {totalCoins}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">Average Balance</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {averageCoins}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">Reward Members</p>
            <p className="mt-3 text-3xl font-bold text-white">
              {accounts.length}
            </p>
          </div>
        </div>

        {rewardMessage && (
          <p className="mb-5 rounded-xl bg-purple-500/10 p-4 text-sm text-purple-300">
            {rewardMessage}
          </p>
        )}

        <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#11111b]">
          <div className="border-b border-white/10 p-5">
            <h3 className="text-lg font-semibold text-white">
              Customer Coin Balances
            </h3>
          </div>

          {loading ? (
            <p className="p-8 text-center text-zinc-400">
              Loading customers...
            </p>
          ) : accounts.length === 0 ? (
            <p className="p-8 text-center text-zinc-400">
              No registered customers yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-zinc-400">
                  <tr>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Email</th>
                    <th className="p-4">Coin Balance</th>
                    <th className="p-4">Adjust Coins</th>
                  </tr>
                </thead>

                <tbody>
                  {accounts.map((account) => (
                    <tr
                      key={account.id}
                      className="border-t border-white/10 text-zinc-300"
                    >
                      <td className="p-4 font-medium text-white">
                        {account.name}
                      </td>

                      <td className="p-4">{account.email}</td>

                      <td className="p-4 font-semibold text-yellow-300">
                        {Number(account.coins ?? 0)}
                      </td>

                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => promptCoinAdjustment(account)}
                            className="rounded-lg border border-purple-500/30 px-3 py-1.5 text-xs text-purple-300 hover:bg-purple-500/10"
                          >
                            Custom Amount
                          </button>

                          <button
                            onClick={() =>
                              adjustCustomerCoins(account, 100)
                            }
                            className="rounded-lg border border-green-500/30 px-3 py-1.5 text-xs text-green-400 hover:bg-green-500/10"
                          >
                            +100 Coins
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ==========================================
  // PLACEHOLDER PAGE
  // ==========================================

  const renderPlaceholder = () => {
    const Icon = activeNavigation?.icon || Package;

    return (
      <div>
        <div className="mb-8">
          <p className="mb-2 text-sm text-purple-300">
            GAMEZONE MANAGEMENT
          </p>

          <h2 className="text-3xl font-bold text-white">
            {pageTitle}
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            {sectionDescriptions[activePage]}
          </p>
        </div>

        <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-white/10 bg-[#11111b] p-8 text-center">
          <div className="mb-5 rounded-2xl border border-purple-500/20 bg-purple-500/10 p-5">
            <Icon className="h-10 w-10 text-purple-400" />
          </div>

          <h3 className="text-xl font-semibold text-white">
            {pageTitle} Management
          </h3>

          <p className="mt-3 max-w-md text-sm leading-6 text-zinc-400">
            This section is ready for future development.
          </p>

          <div className="mt-6 rounded-full border border-purple-500/20 bg-purple-500/10 px-4 py-2 text-xs text-purple-300">
            Interface under construction
          </div>
        </div>
      </div>
    );
  };

  // ==========================================
  // MAIN ADMIN LAYOUT
  // ==========================================

  return (
    <div className="min-h-screen bg-[#090910] text-white">
      {sidebarOpen && (
        <button
          aria-label="Close sidebar"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-white/10 bg-[#10101a] transition-transform duration-300 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } lg:translate-x-0`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
          <div className="rounded-xl bg-purple-600 p-2.5 shadow-lg shadow-purple-600/20">
            <Gamepad2 className="h-6 w-6 text-white" />
          </div>

          <div>
            <h1 className="text-lg font-black tracking-wider">
              GAMEZONE
            </h1>

            <p className="text-[10px] font-semibold tracking-[0.25em] text-purple-400">
              ADMIN PANEL
            </p>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto text-zinc-400 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-6">
          <p className="mb-3 px-3 text-[10px] font-bold tracking-[0.2em] text-zinc-500">
            MAIN MENU
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon;
              const selected = activePage === item.id;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActivePage(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition ${
                    selected
                      ? "bg-purple-600 text-white shadow-lg shadow-purple-600/20"
                      : "text-zinc-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  <Icon className="h-5 w-5" />

                  {item.label}

                  {selected && (
                    <ArrowUpRight className="ml-auto h-4 w-4" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-auto border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
            <div className="rounded-full bg-purple-500/20 p-2">
              <ShieldCheck className="h-5 w-5 text-purple-400" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">
                Store Administrator
              </p>

              <p className="text-xs text-zinc-500">
                Admin preview
              </p>
            </div>
          </div>

          <button
            onClick={onBackToStore}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-5 w-5" />
            Back to Store
          </button>
        </div>
      </aside>

      <main className="min-h-screen lg:ml-72">
        <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-white/10 bg-[#090910]/90 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-white/10 p-2 text-zinc-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div>
              <p className="text-xs text-zinc-500">
                GAMEZONE / ADMIN
              </p>

              <h2 className="font-semibold text-white">
                {pageTitle}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 md:flex">
              <Search className="h-4 w-4 text-zinc-500" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search..."
                className="w-32 bg-transparent text-sm text-white outline-none placeholder:text-zinc-600"
              />
            </div>

            <button
              aria-label="Notifications"
              className="relative rounded-xl border border-white/10 p-2.5 text-zinc-400 hover:bg-white/5"
            >
              <Bell className="h-5 w-5" />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-purple-500" />
            </button>

            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-blue-600 font-bold sm:flex">
              A
            </div>
          </div>
        </header>

        <div className="p-4 sm:p-8">
          {activePage === "dashboard"
            ? renderDashboard()
            : activePage === "products"
              ? renderProducts()
              : activePage === "orders"
                ? renderOrders()
                : activePage === "customers"
                  ? renderCustomers()
                  : activePage === "rewards"
                    ? renderRewards()
                    : activePage === "discounts"
                      ? renderDiscounts()
                      : renderPlaceholder()}
        </div>

        <footer className="border-t border-white/10 px-8 py-5 text-center text-xs text-zinc-600">
          GAMEZONE ADMIN · Store Management
        </footer>
      </main>
    </div>
  );
}

export default AdminDashboard;