
import CustomerOrderHistory from "./CustomerOrderHistory";
import WishlistWidget from "./WishlistWidget";
import AdminGate from "./AdminGate";
import { useEffect, useState } from "react";
import {
  Search,
  ShoppingCart,
  Gamepad2,
  ArrowRight,
  ArrowLeft,
  Star,
  Zap,
  Truck,
  ShieldCheck,
  Headphones,
  X,
  CheckCircle2,
  Package,
  User,
  LogOut,
  Coins,
  Gift,
  TicketPercent,
  Eye,
  EyeOff,
  Award,
  MapPin,
  Scale,
  Trash2,
  Timer,
} from "lucide-react";

const API = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://localhost:5000/api");

const products = [
  {
    id: 1,
    name: "Phantom Gaming Mouse",
    category: "Gaming Mouse",
    price: 49.99,
    oldPrice: 69.99,
    rating: 4.9,
    image: "https://images.unsplash.com/photo-1527814050087-3793815479db?w=700",
    tag: "BEST SELLER",
  },
  {
    id: 2,
    name: "RGB Mechanical Keyboard",
    category: "Gaming Keyboard",
    price: 89.99,
    oldPrice: 109.99,
    rating: 4.8,
    image: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=700",
    tag: "POPULAR",
  },
  {
    id: 3,
    name: "Pro Gaming Headset",
    category: "Gaming Headset",
    price: 74.99,
    oldPrice: 99.99,
    rating: 4.9,
    image: "https://images.unsplash.com/photo-1599669454699-248893623440?w=700",
    tag: "NEW",
  },
  {
    id: 4,
    name: "Ultra Gaming Monitor",
    category: "Gaming Monitor",
    price: 299.99,
    oldPrice: 349.99,
    rating: 4.7,
    image: "https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=700",
    tag: "HOT DEAL",
  },
];

const formatMoney = (amount) => `$${Number(amount ?? 0).toFixed(2)}`;


function App() {
  const [isAdminPage, setIsAdminPage] = useState(
    window.location.pathname === "/admin"
  );

  // Keep the admin route in sync with browser navigation.
  useEffect(() => {
    const syncRoute = () =>
      setIsAdminPage(window.location.pathname === "/admin");

    window.addEventListener("popstate", syncRoute);

    return () =>
      window.removeEventListener("popstate", syncRoute);
  }, []);

  // Shared product data for Store and Admin
  const [storeProducts, setStoreProducts] = useState(products);
// LOAD PRODUCTS FROM POSTGRESQL
useEffect(() => {
  let cancelled = false;

  const loadProducts = async () => {
    try {
      const response = await fetch(
        `${API}/products`
      );

      if (!response.ok) {
        throw new Error("Could not load products.");
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error("Product loading failed.");
      }

      const databaseProducts = data.products.map((product) => {
        const oldProduct = products.find(
          (item) => item.name === product.name
        );

        return {
          ...oldProduct,
          ...product,

          id: product.id,
          name: product.name,
          category: product.category,
          price: Number(product.price),
          stock: Number(product.stock),

          image:
            product.image_url ||
            oldProduct?.image ||
            "",

          oldPrice:
            product.oldPrice !== null &&
            product.oldPrice !== undefined
              ? Number(product.oldPrice)
              : oldProduct?.oldPrice ?? Number(product.price),

          rating: Number(
            product.rating ?? oldProduct?.rating ?? 5
          ),

          tag:
            product.tag ||
            oldProduct?.tag ||
            "NEW",
        };
      });

      if (!cancelled) {
        setStoreProducts(databaseProducts);
      }
    } catch (error) {
      console.error("Product loading error:", error);
    }
  };

  loadProducts();

  return () => {
    cancelled = true;
  };
}, []);
  // STORE
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOrder, setSortOrder] = useState("featured");
  const [selectedProduct, setSelectedProduct] = useState(null);

  // CUSTOMER ACCOUNT

const [customer, setCustomer] = useState(null);

const [accounts, setAccounts] = useState(() => {
  try {
    const savedAccounts = localStorage.getItem("gamezone_accounts");
    return savedAccounts ? JSON.parse(savedAccounts) : [];
  } catch {
    return [];
  }
});

const [discounts, setDiscounts] = useState(() => {
  try {
    const savedDiscounts = localStorage.getItem("gamezone_discounts");

    return savedDiscounts
      ? JSON.parse(savedDiscounts)
      : [
          {
            id: 1,
            code: "GAME10",
            type: "percentage",
            value: 10,
            expiresAt: "",
            enabled: true,
          },
        ];
  } catch {
    return [];
  }
});

  const [accountScreen, setAccountScreen] = useState("");
  const [accountForm, setAccountForm] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");

  // SHOPPING CART
  const [cartItems, setCartItems] = useState([]);

  // PRODUCT COMPARISON
  const [compareIds, setCompareIds] = useState([]);
  const [compareOpen, setCompareOpen] = useState(false);

  // CARD PAYMENTS
  const [paymentsEnabled, setPaymentsEnabled] = useState(false);
  // Shared orders for Store and Admin
const [orders, setOrders] = useState(() => {
  try {
    const savedOrders = localStorage.getItem("gamezone_orders");
    return savedOrders ? JSON.parse(savedOrders) : [];
  } catch {
    return [];
  }
});

useEffect(() => {
  localStorage.setItem("gamezone_orders", JSON.stringify(orders));
}, [orders]);

useEffect(() => {
  localStorage.setItem("gamezone_accounts", JSON.stringify(accounts));
}, [accounts]);
useEffect(() => {
  localStorage.setItem("gamezone_discounts", JSON.stringify(discounts));
}, [discounts]);
// LOAD DISCOUNTS FROM POSTGRESQL
useEffect(() => {
  const loadDiscounts = async () => {
    try {
      const response = await fetch(
        `${API}/discounts`
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Could not load discounts.");
      }

      const databaseDiscounts = data.discounts.map((item) => ({
        id: item.id,
        code: item.code,
        type: item.type,
        value: Number(item.value),
        expiresAt: item.expires_at
          ? String(item.expires_at).slice(0, 10)
          : "",
        enabled: item.enabled,
        flashSale: item.flash_sale,
      }));

      setDiscounts(databaseDiscounts);
    } catch (error) {
      console.error("Discount loading error:", error);
    }
  };

  loadDiscounts();
}, []);

// CHECK WHETHER CARD PAYMENTS ARE CONFIGURED
useEffect(() => {
  let cancelled = false;

  const loadPaymentConfig = async () => {
    try {
      const response = await fetch(`${API}/payments/config`);

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error("Payment configuration could not be loaded.");
      }

      if (!cancelled) {
        setPaymentsEnabled(Boolean(data.paymentsEnabled));
      }
    } catch (error) {
      console.error("Payment configuration error:", error);
    }
  };

  loadPaymentConfig();

  return () => {
    cancelled = true;
  };
}, []);

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutStep, setCheckoutStep] = useState("details");
  const [completedOrder, setCompletedOrder] = useState(null);

// RESTORE THE CONFIRMATION SCREEN AFTER A CARD PAYMENT REDIRECT
useEffect(() => {
  const restorePaymentReturn = async () => {
    const params = new URLSearchParams(window.location.search);

    const payment = params.get("payment");
    const orderNumber = params.get("order");

    if (payment !== "success" || !orderNumber) {
      return;
    }

    window.history.replaceState({}, "", "/");

    try {
      const savedPendingOrder = localStorage.getItem(
        "gamezone_pending_order"
      );

      if (!savedPendingOrder) {
        return;
      }

      const pendingOrder = JSON.parse(savedPendingOrder);

      if (pendingOrder.orderNumber !== orderNumber) {
        return;
      }

      localStorage.removeItem("gamezone_pending_order");

      await Promise.resolve();

      setCompletedOrder(pendingOrder);
      setCheckoutOpen(true);
      setCheckoutStep("success");
    } catch (error) {
      console.error("Payment return error:", error);
    }
  };

  restorePaymentReturn();
}, []);

  // DELIVERY
  const [delivery, setDelivery] = useState({
    fullName: "",
    phone: "",
    email: "",
    address: "",
  });
  const [locationLoading, setLocationLoading] = useState(false);
const [locationError, setLocationError] = useState("");

  // RESTORE CUSTOMER LOGIN AFTER REFRESH
useEffect(() => {
  const token = localStorage.getItem("gamezone_token");

  if (!token) return;

  let cancelled = false;

  const restoreSession = async () => {
    try {
      const response = await fetch(
        `${API}/auth/me`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("gamezone_token");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error("Could not restore your account.");
      }

      if (cancelled) return;

      const restoredCustomer = {
        ...data.user,
        coins: Number(data.user.coins),
        orders: [],
      };

      setCustomer(restoredCustomer);

      setAccounts((current) => [
        ...current.filter(
          (account) => account.id !== restoredCustomer.id
        ),
        restoredCustomer,
      ]);

      setDelivery((current) => ({
        ...current,
        fullName: restoredCustomer.name,
        email: restoredCustomer.email,
      }));

    } catch (error) {
      console.error("Session recovery error:", error);
    }
  };

  restoreSession();

  return () => {
    cancelled = true;
  };
}, []);
  // REWARDS AND DISCOUNTS
  const [coinsToUse, setCoinsToUse] = useState(0);
  const [couponInput, setCouponInput] = useState("");
  const [activeCoupon, setActiveCoupon] = useState("");
  const [couponMessage, setCouponMessage] = useState("");

  const shippingCost = 3;
  const coinValue = 0.01;

  const subtotal = cartItems.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

 const activeDiscount = discounts.find(
  (item) =>
    item.code === activeCoupon &&
    item.enabled &&
    (!item.expiresAt ||
      new Date(item.expiresAt + "T23:59:59") >= new Date())
);

const couponDiscount = activeDiscount
  ? activeDiscount.type === "percentage"
    ? subtotal * (Number(activeDiscount.value) / 100)
    : Math.min(subtotal, Number(activeDiscount.value))
  : 0;

  const maximumRedeemableCoins = customer
    ? Math.min(
        customer.coins,
        Math.floor(Math.max(0, subtotal - couponDiscount) / coinValue)
      )
    : 0;

  const validCoins = Math.min(
    coinsToUse,
    maximumRedeemableCoins
  );

  const coinDiscount = validCoins * coinValue;

  const total = Math.max(
    0,
    subtotal - couponDiscount - coinDiscount + shippingCost
  );

  const cartCount = cartItems.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const filteredProducts = [...storeProducts]
    .filter((product) => {
      const matchesSearch =
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.category.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory =
        selectedCategory === "All" ||
        product.category === selectedCategory;

      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      if (sortOrder === "price-low") return a.price - b.price;
      if (sortOrder === "price-high") return b.price - a.price;
      return 0;
    });

  // ACTIVE FLASH SALES FOR THE STOREFRONT BANNER
  const flashSales = discounts.filter(
    (item) =>
      item.flashSale &&
      item.enabled &&
      (!item.expiresAt ||
        new Date(item.expiresAt + "T23:59:59") >= new Date())
  );

  // ACCOUNT FORM
  const updateAccountForm = (event) => {
    const { name, value } = event.target;

    setAccountForm((current) => ({
      ...current,
      [name]: value,
    }));

    setAccountMessage("");
  };

  // REGISTER
const registerAccount = async (event) => {
  event.preventDefault();

  try {
    const response = await fetch(
      `${API}/auth/register`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: accountForm.name.trim(),
          email: accountForm.email.trim().toLowerCase(),
          password: accountForm.password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Registration failed.");
    }

    const newAccount = {
      ...data.user,
      orders: [],
    };

    localStorage.setItem("gamezone_token", data.token);

    setAccounts((current) => [...current, newAccount]);
    setCustomer(newAccount);

    setDelivery((current) => ({
      ...current,
      fullName: newAccount.name,
      email: newAccount.email,
    }));

    setAccountForm({ name: "", email: "", password: "" });
    setAccountScreen("");
    setAccountMessage("");
  } catch (error) {
    setAccountMessage(error.message);
  }
};

  // LOGIN
const loginAccount = async (event) => {
  event.preventDefault();

  try {
    const response = await fetch(
      `${API}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: accountForm.email.trim().toLowerCase(),
          password: accountForm.password,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Login failed.");
    }

    const loggedInUser = {
      ...data.user,
      coins: Number(data.user.coins),
      orders: [],
    };

    localStorage.setItem("gamezone_token", data.token);

    setCustomer(loggedInUser);

    setAccounts((current) => [
      ...current.filter(
        (account) => account.email.toLowerCase() !== loggedInUser.email.toLowerCase()
      ),
      loggedInUser,
    ]);

    setDelivery((current) => ({
      ...current,
      fullName: loggedInUser.name,
      email: loggedInUser.email,
    }));

    setAccountForm({ name: "", email: "", password: "" });
    setAccountScreen("");
    setAccountMessage("");
  } catch (error) {
    setAccountMessage(error.message);
  }
};

  // LOGOUT
const logoutAccount = () => {
  // Remove saved login session
  localStorage.removeItem("gamezone_token");

  // Clear customer information
  setCustomer(null);
  setCoinsToUse(0);
  setAccountScreen("");
  setAccountMessage("");

  // Clear delivery account details
  setDelivery({
    fullName: "",
    phone: "",
    email: "",
    address: "",
  });
};

  // CART
  const handleAddToCart = (product) => {
    setCartItems((currentItems) => {
      const existing = currentItems.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return currentItems.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...currentItems, { ...product, quantity: 1 }];
    });

    setSelectedProduct(null);
    setCheckoutStep("details");
    setCheckoutOpen(true);
  };

  // PRODUCT COMPARISON
  const toggleCompare = (product) => {
    setCompareIds((currentIds) => {
      const alreadySelected = currentIds.includes(product.id);

      if (alreadySelected) {
        return currentIds.filter((id) => id !== product.id);
      }

      if (currentIds.length >= 3) {
        alert("You can compare up to 3 products at once.");
        return currentIds;
      }

      return [...currentIds, product.id];
    });
  };

  const compareProducts = storeProducts.filter((product) =>
    compareIds.includes(product.id)
  );

  const clearComparison = () => {
    setCompareIds([]);
    setCompareOpen(false);
  };

  const updateDelivery = (event) => {
    const { name, value } = event.target;

    setDelivery((current) => ({
      ...current,
      [name]: value,
    }));
  };
// DETECT CUSTOMER'S CURRENT LOCATION
const useCurrentLocation = () => {
  if (!navigator.geolocation) {
    setLocationError("Your browser does not support GPS location.");
    return;
  }

  setLocationLoading(true);
  setLocationError("");

  navigator.geolocation.getCurrentPosition(
    async (position) => {
      try {
        const { latitude, longitude } = position.coords;

        const response = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`
        );

        if (!response.ok) {
          throw new Error("Unable to retrieve your address.");
        }

        const data = await response.json();

        const address = [
          data.locality,
          data.city,
          data.principalSubdivision,
          data.countryName,
        ]
          .filter(Boolean)
          .filter((value, index, array) => array.indexOf(value) === index)
          .join(", ");

        if (!address) {
          throw new Error("No readable address was found.");
        }

        setDelivery((current) => ({
          ...current,
          address,
        }));
      } catch (error) {
        setLocationError(
          error.message || "Unable to detect your address."
        );
      } finally {
        setLocationLoading(false);
      }
    },
    (error) => {
      setLocationLoading(false);

      if (error.code === 1) {
        setLocationError("Please allow location access in your browser.");
      } else if (error.code === 3) {
        setLocationError("Location request timed out. Please try again.");
      } else {
        setLocationError("Unable to detect your location.");
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0,
    }
  );
};

  // COUPON

const applyCoupon = () => {
  const code = couponInput.trim().toUpperCase();

  const discount = discounts.find(
    (item) =>
      item.code === code &&
      item.enabled &&
      (!item.expiresAt ||
        new Date(item.expiresAt + "T23:59:59") >= new Date())
  );

  if (!discount) {
    setActiveCoupon("");
    setCouponMessage("Invalid, expired, or disabled coupon code.");
    return;
  }

  setActiveCoupon(discount.code);

  if (discount.type === "percentage") {
    setCouponMessage(
      `${discount.code} applied! You saved ${discount.value}%.`
    );
  } else {
    setCouponMessage(
      `${discount.code} applied! You saved $${Number(discount.value).toFixed(2)}.`
    );
  }
};


  const removeCoupon = () => {
    setActiveCoupon("");
    setCouponInput("");
    setCouponMessage("");
  };

  // CHECKOUT
  const continueToPayment = (event) => {
    event.preventDefault();

    if (!delivery.fullName.trim() || !delivery.phone.trim() ||
        !delivery.address.trim()) {
      return;
    }

    setCheckoutStep("payment");
  };

const finishPayment = async () => {
  const token = localStorage.getItem("gamezone_token");

  if (customer && !token) {
    alert("Please log in again before placing your order.");
    return;
  }

  try {
    const response = await fetch(
      `${API}/orders`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token
            ? { Authorization: `Bearer ${token}` }
            : {}),
        },
        body: JSON.stringify({
          customer: delivery,
          accountEmail: customer?.email || null,
          items: cartItems.map((item) => ({
            id: item.id,
            quantity: item.quantity,
          })),
          couponCode: activeCoupon || null,
          coinsUsed: validCoins,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || "Could not save order.");
    }

    const savedOrder = data.order;

    const order = {
      orderNumber: savedOrder.order_number,
      status: savedOrder.status,
      customer: { ...delivery },
      accountEmail: customer?.email || null,
      items: [...cartItems],
      subtotal: Number(savedOrder.subtotal),
      couponDiscount: Number(savedOrder.coupon_discount),
      coinDiscount: Number(savedOrder.coin_discount),
      coinsUsed: Number(savedOrder.coins_used),
      shipping: Number(savedOrder.shipping),
      total: Number(savedOrder.total),
      coinsEarned: Number(savedOrder.coins_earned),
      paymentStatus: savedOrder.payment_status || "unpaid",
      date: new Date().toLocaleString(),
    };

    setOrders((current) => [...current, order]);

    setStoreProducts((current) =>
      current.map((product) => {
        const orderedItem = cartItems.find(
          (item) => item.id === product.id
        );

        return orderedItem
          ? {
              ...product,
              stock: Number(product.stock) - orderedItem.quantity,
            }
          : product;
      })
    );

    if (customer) {
      const updatedAccount = {
        ...customer,
        coins: Number(data.coinsBalance),
        orders: [...(customer.orders || []), order],
      };

      setCustomer(updatedAccount);

      setAccounts((current) =>
        current.map((account) =>
          account.id === customer.id ? updatedAccount : account
        )
      );
    }

    setCompletedOrder(order);
    setCartItems([]);
    setCoinsToUse(0);
    setActiveCoupon("");
    setCouponInput("");
    setCouponMessage("");

    // Send the customer to the secure hosted card payment page.
    if (paymentsEnabled) {
      try {
        const paymentResponse = await fetch(
          `${API}/payments/checkout`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(token
                ? { Authorization: `Bearer ${token}` }
                : {}),
            },
            body: JSON.stringify({
              orderNumber: order.orderNumber,
            }),
          }
        );

        const paymentData = await paymentResponse.json();

        if (
          paymentResponse.ok &&
          paymentData.success &&
          paymentData.url
        ) {
          localStorage.setItem(
            "gamezone_pending_order",
            JSON.stringify(order)
          );

          window.location.assign(paymentData.url);

          return;
        }

        console.error(
          "Payment session error:",
          paymentData.message
        );
      } catch (error) {
        console.error("Payment session error:", error);
      }
    }

    setCheckoutStep("success");

  } catch (error) {
    alert(error.message);
  }
};
  const closeCheckout = () => {
    setCheckoutOpen(false);
    setCheckoutStep("details");
  };

  const continueShopping = () => {
    setCheckoutOpen(false);
    setCheckoutStep("details");
    setCompletedOrder(null);
    setSelectedProduct(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openCheckout = () => {
    if (cartItems.length > 0) {
      setCheckoutStep("details");
      setCheckoutOpen(true);
    }
  };

  // ADMIN PAGE
  if (isAdminPage) {
    return (
<AdminGate
  products={storeProducts}
  onProductsChange={setStoreProducts}
  orders={orders}
  accounts={accounts}
  onOrdersChange={setOrders}  
  discounts={discounts}
onDiscountsChange={setDiscounts}
  onBackToStore={() => {
    window.history.pushState({}, "", "/");
    setIsAdminPage(false);
  }}
/>
    );
  }

  return (
    <div className="min-h-screen bg-[#08080d] text-white">

      {/* NAVIGATION */}
      <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#08080d]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">

          <button
            onClick={continueShopping}
            className="flex shrink-0 items-center gap-2"
          >
            <div className="rounded-xl bg-purple-600 p-2">
              <Gamepad2 size={24} />
            </div>
            <span className="text-xl font-black tracking-wider sm:text-2xl">
              GAME<span className="text-purple-500">ZONE</span>
            </span>
          </button>

          <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 sm:flex">
            <Search size={18} className="text-gray-400" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search gaming gear..."
              className="w-36 bg-transparent text-sm outline-none placeholder:text-gray-500 md:w-48"
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-3">

            {customer ? (
              <>
                <button
                  onClick={() => setAccountScreen("profile")}
                  className="flex items-center gap-2 rounded-xl border border-yellow-500/20 bg-yellow-500/10 px-3 py-2 text-sm font-bold text-yellow-300 hover:bg-yellow-500/20"
                >
                  <Coins size={17} />
                  <span>{customer.coins}</span>
                </button>

                <button
                  onClick={() => setAccountScreen("profile")}
                  className="rounded-xl bg-white/5 p-3 hover:bg-purple-600"
                  title="My Account"
                >
                  <User size={20} />
                </button>
              </>
            ) : (
              <button
                onClick={() => {
                  setAccountScreen("login");
                  setAccountMessage("");
                }}
                className="rounded-xl border border-white/10 px-3 py-2 text-sm font-bold hover:border-purple-500 hover:bg-purple-600"
              >
                <User size={16} className="mr-1 inline" />
                Login
              </button>
            )}

            <button
              onClick={openCheckout}
              className="relative rounded-full bg-white/5 p-3 transition hover:bg-purple-600"
            >
              <ShoppingCart size={20} />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-purple-600 text-xs">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </nav>

      {/* HERO AND STORE */}
      {!selectedProduct && (
        <>
          <section className="relative overflow-hidden">
            <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-purple-700/20 blur-[130px]" />
            <div className="absolute -right-40 top-20 h-96 w-96 rounded-full bg-blue-700/20 blur-[130px]" />

            <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
              <div>
                <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-2 text-sm text-purple-300">
                  <Zap size={15} />
                  LEVEL UP YOUR GAMING
                </div>

                <h1 className="text-5xl font-black leading-tight tracking-tight md:text-7xl">
                  GEAR UP.
                  <br />
                  <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
                    PLAY BETTER.
                  </span>
                </h1>

                <p className="mt-7 max-w-lg text-lg leading-8 text-gray-400">
                  Discover premium gaming gear designed for gamers who
                  demand performance, precision, and style.
                </p>

                <button
                  onClick={() =>
                    document.getElementById("store")?.scrollIntoView({
                      behavior: "smooth",
                    })
                  }
                  className="mt-10 flex items-center gap-3 rounded-xl bg-purple-600 px-7 py-4 font-bold transition hover:bg-purple-500"
                >
                  Shop Now <ArrowRight size={19} />
                </button>

                <div className="mt-14 flex gap-10">
                  <div>
                    <h3 className="text-3xl font-black">500+</h3>
                    <p className="mt-1 text-sm text-gray-500">Products</p>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black">10K+</h3>
                    <p className="mt-1 text-sm text-gray-500">Gamers</p>
                  </div>
                  <div>
                    <h3 className="text-3xl font-black">4.9</h3>
                    <p className="mt-1 text-sm text-gray-500">Rating</p>
                  </div>
                </div>
              </div>

              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-purple-600/20 blur-[100px]" />
                <img
                  src="https://images.unsplash.com/photo-1593305841991-05c297ba4575?w=1000"
                  alt="Gaming setup"
                  className="relative w-full rounded-3xl border border-white/10 object-cover shadow-2xl shadow-purple-900/30"
                />
              </div>
            </div>
          </section>

          {/* REWARDS BANNER */}
          <section className="mx-auto max-w-7xl px-6">
            <div className="relative overflow-hidden rounded-3xl border border-yellow-500/20 bg-gradient-to-r from-[#21180c] via-[#17121b] to-[#11111a] p-7 md:p-10">
              <div className="absolute -right-10 -top-20 h-64 w-64 rounded-full bg-yellow-500/10 blur-3xl" />
              <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2 text-yellow-400">
                    <Coins size={22} />
                    <span className="text-sm font-black tracking-widest">
                      GAMEZONE REWARDS
                    </span>
                  </div>
                  <h2 className="mt-3 text-3xl font-black">
                    PLAY. SHOP. EARN COINS.
                  </h2>
                  <p className="mt-3 max-w-xl text-gray-400">
                    Create an account and get 50 welcome coins.
                    Earn more coins when you shop and redeem them for discounts.
                  </p>
                </div>

                <button
                  onClick={() => {
                    setAccountScreen(customer ? "profile" : "register");
                    setAccountMessage("");
                  }}
                  className="shrink-0 rounded-xl bg-yellow-500 px-6 py-4 font-black text-black transition hover:bg-yellow-400"
                >
                  {customer ? "MY REWARDS" : "JOIN & GET 50 COINS"}
                  <Gift size={18} className="ml-2 inline" />
                </button>
              </div>
            </div>
          </section>

          {/* FLASH SALES */}
          {flashSales.length > 0 && (
            <section className="mx-auto mt-10 max-w-7xl px-6">
              <div className="relative overflow-hidden rounded-3xl border border-blue-500/30 bg-gradient-to-r from-[#0d1424] via-[#12101f] to-[#11111a] p-7 md:p-9">
                <div className="absolute -left-10 -top-24 h-64 w-64 rounded-full bg-blue-600/20 blur-3xl" />

                <div className="relative flex flex-col justify-between gap-6 md:flex-row md:items-center">
                  <div>
                    <div className="flex items-center gap-2 text-blue-400">
                      <Timer size={22} />
                      <span className="text-sm font-black tracking-widest">
                        GAMEZONE FLASH SALE
                      </span>
                    </div>

                    <h2 className="mt-3 text-2xl font-black md:text-3xl">
                      Limited-time gaming deals
                    </h2>

                    <p className="mt-3 text-sm text-gray-400">
                      Apply these coupon codes at checkout before they expire.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {flashSales.map((sale) => (
                      <div
                        key={sale.id}
                        className="rounded-xl border border-blue-500/20 bg-blue-500/10 p-4"
                      >
                        <p className="font-black tracking-widest text-blue-300">
                          {sale.code}
                        </p>

                        <p className="mt-1 text-sm font-bold text-white">
                          {sale.type === "percentage"
                            ? `${sale.value}% OFF`
                            : `$${Number(sale.value).toFixed(2)} OFF`}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {sale.expiresAt
                            ? `Ends ${sale.expiresAt}`
                            : "No expiration date"}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* STORE */}
          <section id="store" className="mx-auto max-w-7xl px-6 py-20">
            <div className="mb-10">
              <p className="text-sm font-bold tracking-widest text-purple-400">
                GAMEZONE STORE
              </p>
              <h2 className="mt-3 text-3xl font-black md:text-4xl">
                Find Your Gaming Gear
              </h2>
            </div>

            <div className="mb-8 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-2">
                  {[
                    "All",
                    "Gaming Mouse",
                    "Gaming Keyboard",
                    "Gaming Headset",
                    "Gaming Monitor",
                  ].map((category) => (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category)}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                        selectedCategory === category
                          ? "bg-purple-600 text-white"
                          : "border border-white/10 bg-[#11111a] text-gray-400 hover:border-purple-500 hover:text-white"
                      }`}
                    >
                      {category === "All"
                        ? "All Products"
                        : category.replace("Gaming ", "")}
                    </button>
                  ))}
                </div>

                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#11111a] px-4 py-3 text-sm text-white outline-none"
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                </select>
              </div>

              <p className="text-sm text-gray-500">
                Showing {filteredProducts.length} products
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="group overflow-hidden rounded-2xl border border-white/10 bg-[#11111a] transition hover:-translate-y-2 hover:border-purple-500/50"
                >
                  <button
                    onClick={() => setSelectedProduct(product)}
                    className="relative block w-full overflow-hidden bg-[#1b1b27] text-left"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-56 w-full object-cover transition duration-500 group-hover:scale-110"
                    />
                    <span className="absolute left-4 top-4 rounded-md bg-purple-600 px-3 py-1 text-xs font-bold">
                      {product.tag}
                    </span>
                  </button>

                  <div className="p-5">
                    <p className="text-xs text-purple-400">{product.category}</p>
                    <button
                      onClick={() => setSelectedProduct(product)}
                      className="mt-2 text-left font-bold hover:text-purple-400"
                    >
                      {product.name}
                    </button>

                    <div className="mt-3 flex items-center gap-2 text-sm">
                      <Star size={15} className="fill-yellow-400 text-yellow-400" />
                      <span>{product.rating}</span>
                    </div>
                    <div className="mt-3 text-sm font-medium">
  {Number(product.stock ?? 10) === 0 ? (
    <span className="text-red-400">Out of Stock</span>
  ) : Number(product.stock ?? 10) <= 5 ? (
    <span className="text-yellow-400">
      Only {product.stock ?? 10} left!
    </span>
  ) : (
    <span className="text-green-400">In Stock</span>
  )}
</div>

                    <div className="mt-5 flex items-center gap-2">
                      <span className="text-xl font-black">
                        {formatMoney(product.price)}
                      </span>
                      <span className="text-sm text-gray-500 line-through">
                        {formatMoney(product.oldPrice)}
                      </span>
                    </div>

<div className="mt-5 flex gap-2">
  <button
    onClick={() => handleAddToCart(product)}
    disabled={Number(product.stock ?? 10) === 0}
    className={`flex-1 rounded-xl py-3 text-sm font-bold transition ${
      Number(product.stock ?? 10) === 0
        ? "cursor-not-allowed bg-gray-700 text-gray-400"
        : "bg-purple-600 hover:bg-purple-500"
    }`}
  >
    <ShoppingCart size={16} className="mr-2 inline" />
    {Number(product.stock ?? 10) === 0 ? "Out of Stock" : "Add to Cart"}
  </button>

  <button
    onClick={() => toggleCompare(product)}
    title="Add to comparison"
    className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
      compareIds.includes(product.id)
        ? "bg-blue-600 text-white hover:bg-blue-500"
        : "border border-blue-500/30 text-blue-400 hover:bg-blue-500/10"
    }`}
  >
    <Scale size={16} />
  </button>
</div>
                  </div>
                </div>
              ))}

              {filteredProducts.length === 0 && (
                <div className="col-span-full rounded-2xl border border-white/10 bg-[#11111a] px-6 py-16 text-center">
                  <Search size={40} className="mx-auto mb-4 text-purple-400" />
                  <h3 className="text-xl font-bold">No products found</h3>
                  <p className="mt-2 text-gray-500">
                    Try another search or change your filters.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* BENEFITS */}
          <section className="border-y border-white/10 bg-[#101019]">
            <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-14 sm:grid-cols-3">
              <div className="flex items-center gap-4">
                <Truck size={35} className="text-purple-400" />
                <div>
                  <h3 className="font-bold">Fast Delivery</h3>
                  <p className="mt-1 text-sm text-gray-500">Convenient shipping</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <ShieldCheck size={35} className="text-purple-400" />
                <div>
                  <h3 className="font-bold">Secure Shopping</h3>
                  <p className="mt-1 text-sm text-gray-500">Shop with confidence</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Headphones size={35} className="text-purple-400" />
                <div>
                  <h3 className="font-bold">Customer Support</h3>
                  <p className="mt-1 text-sm text-gray-500">We're here to help</p>
                </div>
              </div>
            </div>
          </section>

          <footer className="px-6 py-10 text-center text-sm text-gray-500">
            <div className="mb-3 text-xl font-black text-white">
              GAME<span className="text-purple-500">ZONE</span>
            </div>
            Built for gamers. Powered by passion.
            <p className="mt-3">© 2026 GAMEZONE. All rights reserved.</p>
          </footer>
        </>
      )}

      {/* PRODUCT DETAILS */}
      {selectedProduct && (
        <div className="min-h-screen px-6 py-10">
          <div className="mx-auto max-w-7xl">
            <button
              onClick={() => setSelectedProduct(null)}
              className="mb-10 flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-gray-300 transition hover:bg-purple-600 hover:text-white"
            >
              <ArrowLeft size={18} />
              Back to Store
            </button>

            <div className="grid gap-12 md:grid-cols-2">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
                className="h-[450px] w-full rounded-3xl border border-white/10 object-cover"
              />

              <div className="py-5">
                <p className="font-bold tracking-widest text-purple-400">
                  {selectedProduct.category}
                </p>
                <h1 className="mt-5 text-4xl font-black md:text-5xl">
                  {selectedProduct.name}
                </h1>
                <div className="mt-5 flex items-center gap-2">
                  <Star className="fill-yellow-400 text-yellow-400" size={20} />
                  <span className="font-bold">{selectedProduct.rating}</span>
                  <span className="text-gray-500">Customer Rating</span>
                </div>
                <p className="mt-8 text-4xl font-black text-purple-400">
                  {formatMoney(selectedProduct.price)}
                </p>
                <div className="mt-8 rounded-2xl border border-white/10 bg-[#11111a] p-6">
                  <h2 className="text-xl font-bold">Product Information</h2>
                  <p className="mt-4 leading-7 text-gray-400">
                    Discover the {selectedProduct.name}, designed to deliver
                    an excellent gaming experience with style and performance.
                  </p>
                  <p className="mt-5 text-sm text-green-400">
                    ● Available for purchase
                  </p>
                </div>
                <button
                  onClick={() => handleAddToCart(selectedProduct)}
                  className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-purple-600 py-4 font-bold transition hover:bg-purple-500"
                >
                  <ShoppingCart size={20} />
                  Add to Cart
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACCOUNT MODAL */}
      {accountScreen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-md rounded-3xl border border-white/10 bg-[#11111a] p-7 shadow-2xl">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-black tracking-widest text-purple-400">
                  GAMEZONE ACCOUNT
                </p>
                <h2 className="mt-2 text-2xl font-black">
                  {accountScreen === "register" && "Create Account"}
                  {accountScreen === "login" && "Welcome Back"}
                  {accountScreen === "profile" && "My Account"}
                </h2>
              </div>
              <button
                onClick={() => {
                  setAccountScreen("");
                  setAccountMessage("");
                }}
                className="rounded-xl bg-white/5 p-3 hover:bg-red-500"
              >
                <X size={20} />
              </button>
            </div>

            {accountScreen === "profile" && customer && (
              <div>
                <div className="rounded-2xl border border-yellow-500/20 bg-yellow-500/10 p-6">
                  <div className="flex items-center gap-2 text-yellow-400">
                    <Coins size={23} />
                    <span className="font-bold">YOUR COIN BALANCE</span>
                  </div>
                  <h3 className="mt-3 text-5xl font-black text-yellow-300">
                    {customer.coins}
                  </h3>
                  <p className="mt-2 text-sm text-gray-400">
                    Worth {formatMoney(customer.coins * coinValue)} in discounts
                  </p>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-5">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-purple-600/20 p-3 text-purple-400">
                      <User size={22} />
                    </div>
                    <div>
                      <p className="font-bold">{customer.name}</p>
                      <p className="text-sm text-gray-400">{customer.email}</p>
                    </div>
                  </div>
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-400">Completed orders</span>
                      <span className="font-bold">
                        {customer.orders?.length || 0}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 rounded-2xl border border-white/10 p-5">
                  <h3 className="mb-4 flex items-center gap-2 font-bold">
                    <Award size={19} className="text-yellow-400" />
                    How to earn coins
                  </h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Welcome bonus</span>
                      <span className="font-bold text-yellow-400">+50 coins</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Every $10 spent</span>
                      <span className="font-bold text-yellow-400">+10 coins</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">100 coins</span>
                      <span className="font-bold text-yellow-400">$1 discount</span>
                    </div>
                  </div>
                </div>
                <CustomerOrderHistory customer={customer} />
                <button
                  onClick={logoutAccount}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/20 py-3 font-bold text-red-400 hover:bg-red-500/10"
                >
                  <LogOut size={18} />
                  Log Out
                </button>
              </div>
            )}

            {(accountScreen === "register" || accountScreen === "login") && (
              <form
                onSubmit={
                  accountScreen === "register"
                    ? registerAccount
                    : loginAccount
                }
              >
                {accountScreen === "register" && (
                  <>
                    <div className="mb-5 rounded-xl border border-yellow-500/20 bg-yellow-500/10 p-4 text-sm text-yellow-300">
                      <Gift size={18} className="mr-2 inline" />
                      Register and receive 50 welcome coins!
                    </div>

                    <input
                      required
                      name="name"
                      value={accountForm.name}
                      onChange={updateAccountForm}
                      placeholder="Full Name"
                      className="mb-4 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 outline-none focus:border-purple-500"
                    />
                  </>
                )}

                <input
                  required
                  type="email"
                  name="email"
                  value={accountForm.email}
                  onChange={updateAccountForm}
                  placeholder="Email Address"
                  className="mb-4 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 outline-none focus:border-purple-500"
                />

                <div className="relative mb-4">
                  <input
                    required
                    minLength={6}
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={accountForm.password}
                    onChange={updateAccountForm}
                    placeholder="Password (at least 6 characters)"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 pr-12 outline-none focus:border-purple-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>

                {accountMessage && (
                  <p className="mb-4 rounded-lg bg-red-500/10 p-3 text-sm text-red-400">
                    {accountMessage}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full rounded-xl bg-purple-600 py-4 font-bold hover:bg-purple-500"
                >
                  {accountScreen === "register" ? "Create Account" : "Log In"}
                </button>

                <p className="mt-5 text-center text-sm text-gray-400">
                  {accountScreen === "register"
                    ? "Already have an account?"
                    : "Don't have an account?"}
                  <button
                    type="button"
                    onClick={() => {
                      setAccountScreen(
                        accountScreen === "register" ? "login" : "register"
                      );
                      setAccountMessage("");
                      setAccountForm({ name: "", email: "", password: "" });
                    }}
                    className="ml-2 font-bold text-purple-400 hover:text-purple-300"
                  >
                    {accountScreen === "register" ? "Log In" : "Register"}
                  </button>
                </p>

                <p className="mt-5 text-center text-xs leading-5 text-gray-500">
                  Prototype account system. Real password verification and
                  secure sessions will be connected through the backend.
                </p>
              </form>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT PANEL */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-[100] flex justify-end bg-black/80 backdrop-blur-sm">
          <div className="h-full w-full max-w-xl overflow-y-auto border-l border-white/10 bg-[#101019] p-6 shadow-2xl sm:p-8">

            <div className="mb-8 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold tracking-widest text-purple-400">
                  GAMEZONE CHECKOUT
                </p>
                <h2 className="mt-2 text-2xl font-black">
                  {checkoutStep === "details" && "Your Order"}
                  {checkoutStep === "payment" && "Payment"}
                  {checkoutStep === "success" && "Order Confirmed"}
                </h2>
              </div>
              <button
                onClick={closeCheckout}
                className="rounded-xl bg-white/5 p-3 transition hover:bg-red-500"
              >
                <X size={20} />
              </button>
            </div>

            {/* ORDER SUMMARY */}
            {checkoutStep !== "success" && (
              <div className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                <h3 className="mb-5 font-bold">Order Summary</h3>

                <div className="space-y-4">

{cartItems.map((item) => (
  <div key={item.id} className="flex gap-4">
    <img
      src={item.image}
      alt={item.name}
      className="h-16 w-16 rounded-xl object-cover"
    />

    <div className="flex-1">
      <p className="font-semibold">{item.name}</p>

      <div className="mt-2 flex items-center gap-3">
        <button
          onClick={() =>
            setCartItems((currentItems) =>
              currentItems.map((cartItem) =>
                cartItem.id === item.id
                  ? {
                      ...cartItem,
                      quantity: Math.max(1, cartItem.quantity - 1),
                    }
                  : cartItem
              )
            )
          }
          disabled={item.quantity <= 1}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-white hover:bg-white/10 disabled:opacity-30"
        >
          −
        </button>

        <span className="text-sm font-bold">
          {item.quantity}
        </span>

        <button
          onClick={() =>
            setCartItems((currentItems) =>
              currentItems.map((cartItem) =>
                cartItem.id === item.id
                  ? {
                      ...cartItem,
                      quantity: cartItem.quantity + 1,
                    }
                  : cartItem
              )
            )
          }
          disabled={item.quantity >= Number(item.stock ?? 10)}
          className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-white hover:bg-white/10 disabled:opacity-30"
        >
          +
        </button>
      </div>
    </div>

    <p className="font-bold text-purple-400">
      {formatMoney(item.price * item.quantity)}
    </p>
  </div>
))}

                </div>

                {/* COUPON */}
                {checkoutStep === "details" && (
                  <div className="mt-6 border-t border-white/10 pt-5">
                    <h4 className="mb-3 flex items-center gap-2 font-bold">
                      <TicketPercent size={18} className="text-purple-400" />
                      Discount Coupon
                    </h4>
                    <div className="flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        disabled={Boolean(activeCoupon)}
                        placeholder="Enter coupon code"
                        className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm outline-none focus:border-purple-500"
                      />
                      {activeCoupon ? (
                        <button
                          type="button"
                          onClick={removeCoupon}
                          className="rounded-xl bg-red-500/20 px-4 text-sm font-bold text-red-400"
                        >
                          Remove
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={applyCoupon}
                          className="rounded-xl bg-purple-600 px-4 text-sm font-bold hover:bg-purple-500"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                    {couponMessage && (
                      <p className="mt-2 text-xs text-purple-300">
                        {couponMessage}
                      </p>
                    )}
                    <p className="mt-2 text-xs text-gray-500">
                      Try GAME10 for 10% off.
                    </p>
                  </div>
                )}

                {/* COINS */}
                {checkoutStep === "details" && customer && (
                  <div className="mt-6 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
                    <div className="flex items-center justify-between">
                      <h4 className="flex items-center gap-2 font-bold text-yellow-300">
                        <Coins size={19} />
                        Use GAMEZONE Coins
                      </h4>
                      <span className="text-sm font-bold text-yellow-300">
                        {customer.coins} available
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      100 coins = $1 discount
                    </p>

                    <input
                      type="range"
                      min="0"
                      max={maximumRedeemableCoins}
                      step="1"
                      value={validCoins}
                      onChange={(e) => setCoinsToUse(Number(e.target.value))}
                      className="mt-4 w-full accent-yellow-400"
                    />

                    <div className="mt-2 flex justify-between text-sm">
                      <span className="text-gray-400">
                        {validCoins} coins selected
                      </span>
                      <span className="font-bold text-yellow-300">
                        -{formatMoney(coinDiscount)}
                      </span>
                    </div>
                  </div>
                )}

                {checkoutStep === "details" && !customer && (
                  <div className="mt-6 rounded-xl border border-yellow-500/20 bg-yellow-500/5 p-4">
                    <p className="font-bold text-yellow-300">
                      <Coins size={17} className="mr-2 inline" />
                      Want to earn coins?
                    </p>
                    <p className="mt-2 text-sm text-gray-400">
                      Log in or register to earn rewards on purchases.
                      You can still checkout as a guest.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutOpen(false);
                        setAccountScreen("login");
                      }}
                      className="mt-3 text-sm font-bold text-yellow-300 hover:text-yellow-200"
                    >
                      Login / Register <ArrowRight size={15} className="ml-1 inline" />
                    </button>
                  </div>
                )}

                {/* TOTALS */}
                <div className="mt-6 space-y-3 border-t border-white/10 pt-5 text-sm">
                  <div className="flex justify-between text-gray-400">
                    <span>Subtotal</span>
                    <span>{formatMoney(subtotal)}</span>
                  </div>

                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-green-400">
                      <span>Coupon discount</span>
                      <span>-{formatMoney(couponDiscount)}</span>
                    </div>
                  )}

                  {coinDiscount > 0 && (
                    <div className="flex justify-between text-yellow-300">
                      <span>Coin discount</span>
                      <span>-{formatMoney(coinDiscount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-gray-400">
                    <span>Shipping</span>
                    <span>{formatMoney(shippingCost)}</span>
                  </div>

                  <div className="flex justify-between border-t border-white/10 pt-4 text-lg font-black">
                    <span>Total</span>
                    <span className="text-purple-400">
                      {formatMoney(total)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* DELIVERY INFORMATION */}
            {checkoutStep === "details" && (
              <form onSubmit={continueToPayment}>
                <h3 className="mb-2 text-lg font-bold">
                  Delivery Information
                </h3>
                <p className="mb-5 text-sm text-gray-500">
                  {customer
                    ? "Your account information has been filled in. Please confirm your details."
                    : "You can purchase without creating an account."}
                </p>

                <div className="space-y-4">
                  <input
                    required
                    name="fullName"
                    value={delivery.fullName}
                    onChange={updateDelivery}
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 outline-none focus:border-purple-500"
                  />
                  <input
                    required
                    name="phone"
                    value={delivery.phone}
                    onChange={updateDelivery}
                    placeholder="Phone Number"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 outline-none focus:border-purple-500"
                  />
                  <input
                    type="email"
                    name="email"
                    value={delivery.email}
                    onChange={updateDelivery}
                    placeholder="Email Address (Optional)"
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-4 outline-none focus:border-purple-500"
                  />
<div>
  <button
    type="button"
    onClick={useCurrentLocation}
    disabled={locationLoading}
    className="mb-3 flex items-center gap-2 rounded-xl border border-purple-500/40 bg-purple-500/10 px-4 py-3 text-sm font-semibold text-purple-300 transition hover:bg-purple-500/20 disabled:opacity-50"
  >
    <MapPin size={18} />
    {locationLoading
      ? "Detecting your location..."
      : "Use My Current Location"}
  </button>

  {locationError && (
    <p className="mb-3 text-sm text-red-400">
      {locationError}
    </p>
  )}

  <textarea
    required
    name="address"
    value={delivery.address}
    onChange={updateDelivery}
    placeholder="Full Delivery Address"
    rows={4}
    className="w-full resize-none rounded-xl border border-white/10 bg-white/5 px-4 py-4 outline-none focus:border-purple-500"
  />
</div>
                </div>

                <button
                  type="submit"
                  className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-purple-600 py-4 font-bold transition hover:bg-purple-500"
                >
                  Continue to Payment <ArrowRight size={19} />
                </button>
              </form>
            )}

            {/* PAYMENT */}
            {checkoutStep === "payment" && (
              <div>
                <div className="mb-6 rounded-2xl border border-purple-500/20 bg-purple-500/10 p-5">
                  <p className="text-sm text-gray-400">Amount to Pay</p>
                  <h3 className="mt-2 text-4xl font-black text-purple-400">
                    {formatMoney(total)}
                  </h3>
                  <p className="mt-2 text-sm text-gray-400">
                    Please check your order total before continuing.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white p-6 text-center text-black">
                  <p className="font-black tracking-widest">
                    GAMEZONE PAYMENT
                  </p>

                  <div className="mx-auto my-6 flex h-52 w-52 items-center justify-center rounded-xl border-4 border-black bg-white p-3">
                    <div className="grid h-full w-full grid-cols-9 grid-rows-9 gap-[2px]">
                      {Array.from({ length: 81 }, (_, index) => {
                        const row = Math.floor(index / 9);
                        const col = index % 9;
                        const isPattern =
                          (row * 7 + col * 11 + row * col) % 3 !== 0;

                        return (
                          <div
                            key={index}
                            className={isPattern ? "bg-black" : "bg-white"}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <p className="text-sm font-bold">Payment</p>
                  <p className="mt-2 text-xs text-gray-500">
                    {paymentsEnabled
                      ? "You will be redirected to a secure, PCI-compliant card payment page. Your order is confirmed after the payment is verified."
                      : "Card payments are not configured on this store yet. Your order will be saved and marked as unpaid until a payment provider is connected."}
                  </p>

                  <div className="mt-5 flex items-center justify-between rounded-lg bg-gray-100 p-3 text-sm">
                    <span>Amount</span>
                    <strong>{formatMoney(total)}</strong>
                  </div>
                </div>

                <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4">
                  <p className="font-semibold">Customer</p>
                  <p className="mt-1 text-sm text-gray-400">{delivery.fullName}</p>
                  <p className="text-sm text-gray-400">{delivery.phone}</p>
                </div>

                <button
                  onClick={finishPayment}
                  className="mt-7 flex w-full items-center justify-center gap-3 rounded-xl bg-green-600 py-4 font-black transition hover:bg-green-500"
                >
                  <CheckCircle2 size={21} />
                  {paymentsEnabled ? "PAY WITH CARD" : "CONFIRM ORDER"}
                </button>

                <button
                  onClick={() => setCheckoutStep("details")}
                  className="mt-3 w-full rounded-xl border border-white/10 py-3 text-sm font-semibold text-gray-400 hover:bg-white/5"
                >
                  <ArrowLeft size={16} className="mr-2 inline" />
                  Back to Delivery Information
                </button>
              </div>
            )}

            {/* SUCCESS */}
            {checkoutStep === "success" && completedOrder && (
              <div className="py-5 text-center">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-500/15">
                  <CheckCircle2 size={55} className="text-green-400" />
                </div>

                <h2 className="mt-7 text-3xl font-black">
                  Order Confirmed!
                </h2>
                <p className="mt-3 text-gray-400">
                  Thank you for shopping with GAMEZONE.
                </p>

                {completedOrder.coinsEarned > 0 && (
                  <div className="mt-6 rounded-2xl border border-yellow-500/20 bg-yellow-500/10 p-5">
                    <div className="flex items-center justify-center gap-2 text-yellow-300">
                      <Coins size={24} />
                      <span className="font-bold">REWARDS EARNED</span>
                    </div>
                    <h3 className="mt-2 text-4xl font-black text-yellow-300">
                      +{completedOrder.coinsEarned} COINS
                    </h3>
                    <p className="mt-2 text-sm text-gray-400">
                      Added to your GAMEZONE account.
                    </p>
                  </div>
                )}

                {!completedOrder.accountEmail && (
                  <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-gray-400">
                    Guest purchase completed. Register an account to start
                    earning coins on future purchases.
                    <button
                      onClick={() => {
                        setCheckoutOpen(false);
                        setAccountScreen("register");
                      }}
                      className="mt-3 block w-full font-bold text-purple-400"
                    >
                      Create an Account
                    </button>
                  </div>
                )}

                <div className="mt-8 rounded-2xl border border-white/10 bg-white/5 p-6 text-left">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-gray-400">Order Number</span>
                    <span className="font-bold text-purple-400">
                      {completedOrder.orderNumber}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm text-gray-400">
                      Payment status
                    </span>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        completedOrder.paymentStatus === "paid"
                          ? "bg-green-500/10 text-green-400"
                          : "bg-yellow-500/10 text-yellow-300"
                      }`}
                    >
                      {completedOrder.paymentStatus === "paid"
                        ? "Paid"
                        : "Awaiting payment verification"}
                    </span>
                  </div>

                  <div className="my-5 border-t border-white/10" />

                  <p className="mb-4 font-bold">Purchased Products</p>
                  {completedOrder.items.map((item) => (
                    <div
                      key={item.id}
                      className="mb-3 flex justify-between gap-3 text-sm"
                    >
                      <span className="text-gray-300">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="font-semibold">
                        {formatMoney(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}

                  <div className="my-5 border-t border-white/10" />

                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Subtotal</span>
                      <span>{formatMoney(completedOrder.subtotal)}</span>
                    </div>
                    {completedOrder.couponDiscount > 0 && (
                      <div className="flex justify-between text-green-400">
                        <span>Coupon discount</span>
                        <span>-{formatMoney(completedOrder.couponDiscount)}</span>
                      </div>
                    )}
                    {completedOrder.coinDiscount > 0 && (
                      <div className="flex justify-between text-yellow-300">
                        <span>Coin discount</span>
                        <span>-{formatMoney(completedOrder.coinDiscount)}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-gray-400">Shipping</span>
                      <span>{formatMoney(completedOrder.shipping)}</span>
                    </div>
                  </div>

                  <div className="mt-5 flex justify-between border-t border-white/10 pt-5">
                    <span className="text-gray-400">Amount Paid</span>
                    <span className="text-xl font-black text-green-400">
                      {formatMoney(completedOrder.total)}
                    </span>
                  </div>

                  <div className="mt-5">
                    <p className="font-bold">Delivery Information</p>
                    <p className="mt-2 text-sm text-gray-400">
                      {completedOrder.customer.fullName}
                    </p>
                    <p className="text-sm text-gray-400">
                      {completedOrder.customer.phone}
                    </p>
                    <p className="mt-1 text-sm text-gray-400">
                      {completedOrder.customer.address}
                    </p>
                  </div>
                </div>

                <button
                  onClick={continueShopping}
                  className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-purple-600 py-4 font-bold transition hover:bg-purple-500"
                >
                  <Package size={20} />
Continue Shopping
</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* COMPARISON BAR */}
      {compareIds.length > 0 && !compareOpen && (
        <div className="fixed bottom-6 left-6 z-[90] flex max-w-[calc(100vw-3rem)] flex-wrap items-center gap-3 rounded-2xl border border-blue-500/30 bg-[#11111a]/95 p-4 shadow-2xl shadow-blue-900/30 backdrop-blur">
          <span className="flex items-center gap-2 text-xs font-black tracking-widest text-blue-400">
            <Scale size={16} />
            COMPARE
          </span>

          {compareProducts.map((product) => (
            <span
              key={product.id}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-gray-200"
            >
              {product.name}

              <button
                onClick={() => toggleCompare(product)}
                className="text-gray-500 hover:text-red-400"
                aria-label={`Remove ${product.name} from comparison`}
              >
                <X size={13} />
              </button>
            </span>
          ))}

          <button
            onClick={() => setCompareOpen(true)}
            disabled={compareProducts.length < 2}
            className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-500 disabled:opacity-40"
          >
            Compare Now
          </button>

          <button
            onClick={clearComparison}
            className="rounded-xl border border-white/10 px-3 py-2 text-xs font-semibold text-gray-400 hover:bg-white/5"
          >
            Clear
          </button>
        </div>
      )}

      {/* COMPARISON MODAL */}
      {compareOpen && compareProducts.length > 0 && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-4xl rounded-3xl border border-white/10 bg-[#11111a] p-6 shadow-2xl sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <p className="text-xs font-black tracking-widest text-blue-400">
                  GAMEZONE COMPARISON
                </p>

                <h2 className="mt-2 text-2xl font-black">
                  Compare Your Gaming Gear
                </h2>
              </div>

              <button
                onClick={() => setCompareOpen(false)}
                className="rounded-xl bg-white/5 p-3 hover:bg-red-500"
              >
                <X size={20} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-gray-400">
                    <th className="p-3">Feature</th>

                    {compareProducts.map((product) => (
                      <th key={product.id} className="p-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="mb-3 h-24 w-full rounded-xl object-cover"
                        />

                        <span className="block text-white">
                          {product.name}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {[
                    {
                      label: "Category",
                      value: (product) => product.category,
                    },
                    {
                      label: "Price",
                      value: (product) => formatMoney(product.price),
                    },
                    {
                      label: "Old Price",
                      value: (product) =>
                        product.oldPrice
                          ? formatMoney(product.oldPrice)
                          : "N/A",
                    },
                    {
                      label: "Rating",
                      value: (product) =>
                        `${product.rating} / 5`,
                    },
                    {
                      label: "Stock",
                      value: (product) =>
                        Number(product.stock ?? 10) > 0
                          ? `${product.stock ?? 10} units`
                          : "Out of stock",
                    },
                    {
                      label: "Tag",
                      value: (product) => product.tag || "N/A",
                    },
                  ].map((row) => (
                    <tr
                      key={row.label}
                      className="border-t border-white/10"
                    >
                      <td className="p-3 font-semibold text-gray-400">
                        {row.label}
                      </td>

                      {compareProducts.map((product) => (
                        <td
                          key={product.id}
                          className="p-3 text-gray-200"
                        >
                          {row.value(product)}
                        </td>
                      ))}
                    </tr>
                  ))}

                  <tr className="border-t border-white/10">
                    <td className="p-3" />

                    {compareProducts.map((product) => (
                      <td key={product.id} className="p-3">
                        <button
                          onClick={() => handleAddToCart(product)}
                          disabled={
                            Number(product.stock ?? 10) === 0
                          }
                          className="w-full rounded-xl bg-purple-600 py-2 text-xs font-bold hover:bg-purple-500 disabled:bg-gray-700 disabled:text-gray-400"
                        >
                          Add to Cart
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <button
              onClick={clearComparison}
              className="mt-7 w-full rounded-xl border border-white/10 py-3 text-sm font-semibold text-gray-400 hover:bg-white/5"
            >
              <Trash2 size={15} className="mr-2 inline" />
              Clear Comparison
            </button>
          </div>
        </div>
      )}

      {/* WISHLIST */}
      <WishlistWidget
        products={storeProducts}
        customer={customer}
      />

    </div>
  );
}

export default App;
