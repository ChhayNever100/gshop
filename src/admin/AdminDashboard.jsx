
import { useState } from "react";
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

function AdminDashboard({
  onBackToStore,
  products = [],
  onProductsChange = () => {},
  orders = [],
  accounts = [],
  onOrdersChange = () => {},
  discounts = [],
  onDiscountsChange = () => {},
}) {
  // Navigation and general UI
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState("");

  // Order management
  const [orderStatusFilter, setOrderStatusFilter] = useState("All");

  // Product management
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

  // Discount management
  const [discountCode, setDiscountCode] = useState("");
  const [discountType, setDiscountType] = useState("percentage");
  const [discountValue, setDiscountValue] = useState("");
  const [discountExpiry, setDiscountExpiry] = useState("");
  const [discountIsFlashSale, setDiscountIsFlashSale] = useState(false);
  const [discountMessage, setDiscountMessage] = useState("");

  const activeNavigation = navigation.find(
    (item) => item.id === activePage
  );

  const pageTitle =
    activePage === "dashboard"
      ? "Dashboard Overview"
      : activeNavigation?.label || "Dashboard";

  // ==========================================
  // PRODUCT MANAGEMENT FUNCTIONS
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

  const handleSaveProduct = (event) => {
    event.preventDefault();

    if (
      !productForm.name.trim() ||
      !productForm.category.trim() ||
      productForm.price === "" ||
      !Number.isFinite(Number(productForm.price)) ||
      Number(productForm.price) < 0
    ) {
      alert("Please enter a product name, category, and valid price.");
      return;
    }

    const productData = {
      ...productForm,
      name: productForm.name.trim(),
      category: productForm.category.trim(),
      price: Number(productForm.price),
      oldPrice: Number(productForm.oldPrice) || 0,
      rating: Number(productForm.rating) || 5,
      stock: Math.max(0, Number(productForm.stock) || 0),
    };

    if (editingProduct) {
      onProductsChange((currentProducts) =>
        currentProducts.map((product) =>
          product.id === editingProduct.id
            ? { ...product, ...productData }
            : product
        )
      );
    } else {
      onProductsChange((currentProducts) => [
        ...currentProducts,
        {
          ...productData,
          id: Date.now(),
        },
      ]);
    }

    resetProductForm();
  };

  const handleDeleteProduct = (product) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"?`
    );

    if (!confirmed) return;

    onProductsChange((currentProducts) =>
      currentProducts.filter((item) => item.id !== product.id)
    );
  };

  // ==========================================
  // ORDER MANAGEMENT FUNCTIONS
  // ==========================================

  const updateOrderStatus = (orderNumber, newStatus) => {
    onOrdersChange((currentOrders) =>
      currentOrders.map((order) =>
        order.orderNumber === orderNumber
          ? { ...order, status: newStatus }
          : order
      )
    );
  };

  const handleDeleteOrder = (orderNumber) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete order ${orderNumber}?`
    );

    if (!confirmed) return;

    onOrdersChange((currentOrders) =>
      currentOrders.filter(
        (order) => order.orderNumber !== orderNumber
      )
    );
  };

  // ==========================================
  // DISCOUNT MANAGEMENT FUNCTIONS
  // ==========================================

  const addDiscount = (event) => {
    event.preventDefault();

    const code = discountCode.trim().toUpperCase();
    const value = Number(discountValue);

    if (!code || !Number.isFinite(value) || value <= 0) {
      setDiscountMessage(
        "Please enter a valid code and discount value."
      );
      return;
    }

    if (
      discounts.some(
        (item) => item.code?.trim().toUpperCase() === code
      )
    ) {
      setDiscountMessage("This discount code already exists.");
      return;
    }

    if (discountType === "percentage" && value > 100) {
      setDiscountMessage(
        "Percentage cannot be greater than 100."
      );
      return;
    }

    const newDiscount = {
      id: Date.now(),
      code,
      type: discountType,
      value,
      expiresAt: discountExpiry,
      enabled: true,
      flashSale: discountIsFlashSale,
    };

    onDiscountsChange((currentDiscounts) => [
      ...currentDiscounts,
      newDiscount,
    ]);

    setDiscountCode("");
    setDiscountValue("");
    setDiscountExpiry("");
    setDiscountIsFlashSale(false);
    setDiscountMessage("Discount created successfully!");
  };

  const editDiscount = (discount) => {
    const newValue = window.prompt(
      "Enter the new discount value:",
      String(discount.value)
    );

    if (newValue === null) return;

    const value = Number(newValue);

    if (!Number.isFinite(value) || value <= 0) {
      alert("Please enter a valid discount value.");
      return;
    }

    if (discount.type === "percentage" && value > 100) {
      alert("Percentage cannot be greater than 100.");
      return;
    }

    onDiscountsChange((currentDiscounts) =>
      currentDiscounts.map((item) =>
        item.id === discount.id
          ? { ...item, value }
          : item
      )
    );
  };

  const toggleDiscount = (id) => {
    onDiscountsChange((currentDiscounts) =>
      currentDiscounts.map((item) =>
        item.id === id
          ? { ...item, enabled: !item.enabled }
          : item
      )
    );
  };

  const deleteDiscount = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this discount?"
    );

    if (!confirmed) return;

    onDiscountsChange((currentDiscounts) =>
      currentDiscounts.filter((item) => item.id !== id)
    );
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
            value: "—",
            detail: "Waiting for order data",
            icon: DollarSign,
            color: "text-emerald-400",
          },
          {
            label: "Total Orders",
            value: "—",
            detail: "Waiting for order data",
            icon: ShoppingCart,
            color: "text-blue-400",
          },
          {
            label: "Customers",
            value: "—",
            detail: "Waiting for account data",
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
                Revenue analytics
              </p>
            </div>

            <TrendingUp className="h-5 w-5 text-purple-400" />
          </div>

          <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] p-6 text-center">
            <TrendingUp className="mb-3 h-9 w-9 text-purple-400" />

            <p className="font-medium text-zinc-300">
              Your sales chart will appear here
            </p>

            <p className="mt-2 max-w-sm text-xs text-zinc-500">
              Once we connect real orders and revenue data,
              this area will show your store performance.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#11111b] p-6">
          <h3 className="font-semibold text-white">
            Quick Actions
          </h3>

          <p className="mt-1 text-xs text-zinc-500">
            Manage your store
          </p>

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
          <div>
            <h3 className="font-semibold text-white">
              Recent Orders
            </h3>

            <p className="mt-1 text-xs text-zinc-500">
              Latest customer purchases
            </p>
          </div>

          <button
            onClick={() => setActivePage("orders")}
            className="text-sm text-purple-400 hover:text-purple-300"
          >
            View all
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 p-8 text-center">
            <ShoppingBag className="mx-auto mb-3 h-8 w-8 text-zinc-600" />

            <p className="text-sm text-zinc-400">
              No order data connected yet
            </p>

            <p className="mt-1 text-xs text-zinc-600">
              Customer orders will appear here when available.
            </p>
          </div>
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
          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Product Name *
            </label>

            <input
              name="name"
              value={productForm.name}
              onChange={handleProductFormChange}
              placeholder="Phantom Gaming Mouse"
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Category *
            </label>

            <input
              name="category"
              value={productForm.category}
              onChange={handleProductFormChange}
              placeholder="Gaming Mouse"
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Price ($) *
            </label>

            <input
              type="number"
              name="price"
              value={productForm.price}
              onChange={handleProductFormChange}
              min="0"
              step="0.01"
              required
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Old Price ($)
            </label>

            <input
              type="number"
              name="oldPrice"
              value={productForm.oldPrice}
              onChange={handleProductFormChange}
              min="0"
              step="0.01"
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Rating
            </label>

            <input
              type="number"
              name="rating"
              value={productForm.rating}
              onChange={handleProductFormChange}
              min="0"
              max="5"
              step="0.1"
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Product Tag
            </label>

            <input
              name="tag"
              value={productForm.tag}
              onChange={handleProductFormChange}
              placeholder="BEST SELLER"
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm text-gray-300">
              Stock Quantity
            </label>

            <input
              type="number"
              name="stock"
              value={productForm.stock}
              onChange={handleProductFormChange}
              min="0"
              step="1"
              placeholder="10"
              className="w-full rounded-xl border border-white/10 bg-[#0b0b13] px-4 py-3 text-white outline-none focus:border-purple-500"
            />
          </div>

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
          <div>
            <p className="mb-2 text-sm text-gray-400">
              Image preview
            </p>

            <img
              src={productForm.image}
              alt="Product preview"
              className="h-28 w-28 rounded-xl border border-white/10 object-cover"
            />
          </div>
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
    const filteredAdminProducts = products.filter((product) =>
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
            <h3 className="font-semibold text-white">
              All Products
            </h3>

            <span className="text-sm text-gray-400">
              {products.length} products
            </span>
          </div>

          {filteredAdminProducts.length === 0 ? (
            <div className="py-12 text-center">
              <Package
                size={36}
                className="mx-auto mb-3 text-gray-500"
              />

              <p className="font-medium text-gray-300">
                No products found
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Try another search or add a new product.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAdminProducts.map((product) => (
                <div
                  key={product.id || product.name}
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

                    <p
                      className={`mt-1 text-sm font-medium ${
                        Number(product.stock ?? 0) === 0
                          ? "text-red-400"
                          : Number(product.stock ?? 0) <= 5
                            ? "text-yellow-400"
                            : "text-green-400"
                      }`}
                    >
                      Stock: {product.stock ?? 0} units
                      {Number(product.stock ?? 0) === 0
                        ? " · Out of Stock"
                        : Number(product.stock ?? 0) <= 5
                          ? " · Low Stock"
                          : " · In Stock"}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleEditProduct(product)}
                      className="flex items-center gap-2 rounded-lg border border-blue-500/30 px-4 py-2 text-sm text-blue-400 transition hover:bg-blue-500/10"
                    >
                      <Pencil size={15} />
                      Edit
                    </button>

                    <button
                      onClick={() => handleDeleteProduct(product)}
                      className="flex items-center gap-2 rounded-lg border border-red-500/30 px-4 py-2 text-sm text-red-400 transition hover:bg-red-500/10"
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
      const customerName = order.customer?.fullName || "";
      const orderNumber = order.orderNumber || "";
      const email =
        order.accountEmail || order.customer?.email || "";

      return (
        orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        customerName.toLowerCase().includes(search.toLowerCase()) ||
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
            <p className="text-sm text-gray-400">
              Total Orders
            </p>

            <p className="mt-2 text-3xl font-bold text-white">
              {orders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-gray-400">
              Pending Orders
            </p>

            <p className="mt-2 text-3xl font-bold text-yellow-400">
              {
                orders.filter(
                  (order) =>
                    !order.status || order.status === "Pending"
                ).length
              }
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <h3 className="font-semibold text-white">
              All Orders
            </h3>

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

          {visibleOrders.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag
                size={36}
                className="mx-auto mb-3 text-gray-500"
              />

              <p className="font-medium text-gray-300">
                No orders found
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Customer orders will appear here when available.
              </p>
            </div>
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
                        {order.date || "Date unavailable"}
                      </p>

                      <p className="mt-1 text-xs text-purple-300">
                        {order.accountEmail
                          ? "Registered Account Order"
                          : "Guest Checkout Order"}
                      </p>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-lg font-bold text-purple-400">
                        ${Number(order.total || 0).toFixed(2)}
                      </p>

                      <div className="mt-2 space-y-1">
                        <p className="text-sm text-gray-400">
                          {order.items?.length || 0} product types
                        </p>

                        {order.items?.map((item) => (
                          <p
                            key={item.id || item.name}
                            className="text-sm text-gray-300"
                          >
                            {item.name} × {item.quantity || 1}
                            {" — "}
                            $
                            {(
                              Number(item.price || 0) *
                              Number(item.quantity || 1)
                            ).toFixed(2)}
                          </p>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <span className="text-sm text-gray-400">
                      Order Status
                    </span>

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

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          handleDeleteOrder(order.orderNumber)
                        }
                        className="rounded-lg border border-red-500/30 px-4 py-2 text-sm font-semibold text-red-400 transition hover:bg-red-500/10"
                      >
                        Delete Order
                      </button>

                      <button
                        onClick={() =>
                          updateOrderStatus(
                            order.orderNumber,
                            "Completed"
                          )
                        }
                        disabled={order.status === "Completed"}
                        className="rounded-lg border border-green-500/30 px-4 py-2 text-sm font-semibold text-green-400 transition hover:bg-green-500/10 disabled:cursor-not-allowed disabled:opacity-40"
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
    const totalCustomers = accounts.length;

    const customersWithOrders = accounts.filter((account) =>
      orders.some(
        (order) =>
          order.accountEmail?.toLowerCase() ===
          account.email?.toLowerCase()
      )
    );

    const customersWithoutOrders =
      totalCustomers - customersWithOrders.length;

    const totalSpent = (email) =>
      orders
        .filter(
          (order) =>
            order.accountEmail?.toLowerCase() ===
            email?.toLowerCase()
        )
        .reduce(
          (sum, order) => sum + Number(order.total || 0),
          0
        );

    const orderCount = (email) =>
      orders.filter(
        (order) =>
          order.accountEmail?.toLowerCase() ===
          email?.toLowerCase()
      ).length;

    const filteredCustomers = accounts.filter((account) =>
      `${account.name || ""} ${account.email || ""}`
        .toLowerCase()
        .includes(search.toLowerCase())
    );

    return (
      <div>
        <div className="mb-8">
          <p className="mb-2 text-sm text-purple-300">
            GAMEZONE MANAGEMENT
          </p>

          <h2 className="text-3xl font-bold text-white">
            Customers
          </h2>

          <p className="mt-2 text-sm text-zinc-400">
            View registered customers and their shopping activity.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">
              Registered Customers
            </p>

            <p className="mt-3 text-3xl font-bold text-white">
              {totalCustomers}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">
              Customers Who Purchased
            </p>

            <p className="mt-3 text-3xl font-bold text-white">
              {customersWithOrders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#11111b] p-5">
            <p className="text-sm text-zinc-400">
              Never Purchased
            </p>

            <p className="mt-3 text-3xl font-bold text-white">
              {customersWithoutOrders}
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
            <div className="p-8 text-center text-zinc-400">
              {accounts.length === 0
                ? "No registered customers yet."
                : "No customers match your search."}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-white/5 text-zinc-400">
                  <tr>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Email</th>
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

                      <td className="p-4">
                        {account.email}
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
              onChange={(event) =>
                setDiscountCode(event.target.value)
              }
              placeholder="Example: GAMING20"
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
                onChange={(event) =>
                  setDiscountType(event.target.value)
                }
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
                onChange={(event) =>
                  setDiscountValue(event.target.value)
                }
                placeholder="Example: 20"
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
              onChange={(event) =>
                setDiscountExpiry(event.target.value)
              }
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

        {discounts.length === 0 ? (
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
                    onClick={() => toggleDiscount(item.id)}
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
  // PLACEHOLDER PAGES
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
            This section is ready for development. We'll connect
            it to your actual GAMEZONE store data and build its
            management tools step by step.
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
