import { useEffect, useState } from "react";
import { Lock, Mail, Eye, EyeOff, Gamepad2 } from "lucide-react";
import AdminDashboard from "./admin/AdminDashboard";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function AdminGate(props) {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const verifySession = async () => {
      const token = localStorage.getItem("gamezone_admin_token");

      if (!token) {
        if (!cancelled) setChecking(false);
        return;
      }

      try {
        const response = await fetch(`${API}/auth/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (
          !response.ok ||
          !data.success ||
          data.user.role !== "admin"
        ) {
          localStorage.removeItem("gamezone_admin_token");
        } else if (!cancelled) {
          setAuthenticated(true);
        }
      } catch {
        localStorage.removeItem("gamezone_admin_token");
      } finally {
        if (!cancelled) setChecking(false);
      }
    };

    verifySession();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = async (event) => {
    event.preventDefault();

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Login failed.");
      }

      if (data.user.role !== "admin") {
        throw new Error("You do not have administrator permission.");
      }

      localStorage.setItem(
        "gamezone_admin_token",
        data.token
      );

      setAuthenticated(true);
      setPassword("");
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#08080d] text-white">
        Checking administrator session...
      </div>
    );
  }

  if (authenticated) {
    return <AdminDashboard {...props} />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#08080d] px-5 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#11111a] p-8 shadow-2xl shadow-purple-900/20">

        <div className="mb-8 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-purple-600">
            <Gamepad2 size={35} />
          </div>

          <h1 className="text-3xl font-black">
            GAME<span className="text-purple-500">ZONE</span>
          </h1>

          <p className="mt-2 text-xs font-bold tracking-[0.3em] text-purple-400">
            ADMINISTRATOR LOGIN
          </p>

          <p className="mt-5 text-sm text-gray-400">
            Sign in to manage your GAMEZONE store.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Email Address
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#08080d] px-4 focus-within:border-purple-500">
              <Mail size={19} className="text-gray-500" />

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="admin@example.com"
                required
                className="w-full bg-transparent py-4 text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-300">
              Password
            </label>

            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#08080d] px-4 focus-within:border-purple-500">
              <Lock size={19} className="text-gray-500" />

              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                className="w-full bg-transparent py-4 text-white outline-none"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="text-gray-400 hover:text-white"
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-purple-600 py-4 font-black transition hover:bg-purple-500 disabled:opacity-50"
          >
            {loading ? "SIGNING IN..." : "SIGN IN TO ADMIN"}
          </button>
        </form>

        <p className="mt-7 text-center text-xs text-gray-500">
          GAMEZONE ADMIN · Authorized administrators only
        </p>
      </div>
    </div>
  );
}