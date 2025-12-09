"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (data.success) {
        // Store the token in sessionStorage
        sessionStorage.setItem("crm_token", data.token);
        router.push("/");
      } else {
        setError("Incorrect password");
      }
    } catch (err) {
      setError("Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#000",
        color: "#fff",
      }}
    >
      <div
        style={{
          padding: "2.5rem",
          borderRadius: "1rem",
          background: "#1a1a1a",
          border: "1px solid #333",
          minWidth: "350px",
          boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
        }}
      >
        <h2
          style={{
            marginBottom: "2rem",
            textAlign: "center",
            fontSize: "1.75rem",
            letterSpacing: "0.05em",
          }}
        >
          CRM TRACKER
        </h2>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyPress={(e) => e.key === "Enter" && !loading && handleLogin()}
          placeholder="Enter password"
          disabled={loading}
          style={{
            width: "100%",
            padding: "0.875rem",
            marginBottom: "1rem",
            border: "1px solid #333",
            borderRadius: "0.5rem",
            background: "#000",
            color: "#fff",
            outline: "none",
            fontSize: "1rem",
            transition: "border 0.2s",
          }}
          onFocus={(e) => (e.target.style.borderColor = "#666")}
          onBlur={(e) => (e.target.style.borderColor = "#333")}
        />
        {error && (
          <p
            style={{
              color: "#ef4444",
              fontSize: "0.875rem",
              marginBottom: "1rem",
              textAlign: "center",
            }}
          >
            {error}
          </p>
        )}
        <button
          onClick={handleLogin}
          disabled={loading}
          style={{
            width: "100%",
            padding: "0.875rem",
            borderRadius: "0.5rem",
            background: loading ? "#666" : "#fff",
            color: "#000",
            border: "none",
            cursor: loading ? "not-allowed" : "pointer",
            fontWeight: "600",
            fontSize: "1rem",
            transition: "background 0.2s",
          }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </div>
    </div>
  );
}
