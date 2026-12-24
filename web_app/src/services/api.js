const API_URL = typeof window !== "undefined" && window.location.hostname === "localhost" 
  ? "http://localhost:8000" 
  : "https://saleagent-0fnd.onrender.com";

const getHeaders = () => {
  const token = localStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { "Authorization": `Bearer ${token}` } : {})
  };
};

async function parseError(res, fallback) {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) return data.detail[0].msg;
  } catch {}
  return fallback;
}

export const api = {
  async login(username, password) {
    const formData = new URLSearchParams();
    formData.append("username", username);
    formData.append("password", password);

    const res = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: formData
    });
    if (!res.ok) throw new Error(await parseError(res, "Login failed"));
    const data = await res.json();
    localStorage.setItem("token", data.access_token);
    return data;
  },

  async signup(username, email, password) {
    const res = await fetch(`${API_URL}/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password })
    });
    if (!res.ok) throw new Error(await parseError(res, "Signup failed"));
    return await this.login(username, password);
  },

  logout() {
    localStorage.removeItem("token");
    window.location.href = "/";
  },

  async fetchProducts() {
    const res = await fetch(`${API_URL}/products/`, { headers: getHeaders() });
    if (!res.ok) {
      if (res.status === 401) this.logout();
      return [];
    }
    return await res.json();
  },

  async trackProduct(data) {
    const res = await fetch(`${API_URL}/products/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not track product"));
    return res.json();
  },

  async deleteProduct(id) {
    const res = await fetch(`${API_URL}/products/${id}`, {
      method: "DELETE",
      headers: getHeaders()
    });
    if (!res.ok && res.status !== 204) throw new Error("Could not delete product");
    return true;
  },

  async refreshPrices() {
    const res = await fetch(`${API_URL}/products/refresh`, {
      method: "POST",
      headers: getHeaders()
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not refresh prices"));
    return res.json();
  },

  async fetchGroups() {
    const res = await fetch(`${API_URL}/groups/`, { headers: getHeaders() });
    if (!res.ok) return [];
    return await res.json();
  },

  async createGroup(name) {
    const res = await fetch(`${API_URL}/groups/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ name })
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not create group"));
    return res.json();
  },

  async deleteGroup(id) {
    const res = await fetch(`${API_URL}/groups/${id}`, {
      method: "DELETE",
      headers: getHeaders()
    });
    if (!res.ok && res.status !== 204) throw new Error("Could not delete group");
    return true;
  },

  async assignProductGroup(productId, groupId, action = "add") {
    const res = await fetch(`${API_URL}/products/${productId}/group`, {
      method: "PATCH",
      headers: getHeaders(),
      body: JSON.stringify({ group_id: groupId, action })
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not update product group"));
    return res.json();
  },

  async fetchCodes() {
    const res = await fetch(`${API_URL}/discount_codes/`, { headers: getHeaders() });
    if (!res.ok) return [];
    return await res.json();
  },

  async saveCode(data) {
    const res = await fetch(`${API_URL}/discount_codes/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not save discount code"));
    return res.json();
  },

  async deleteCode(id) {
    const res = await fetch(`${API_URL}/discount_codes/${id}`, {
      method: "DELETE",
      headers: getHeaders()
    });
    if (!res.ok && res.status !== 204) throw new Error("Could not delete discount code");
  },

  async fetchNotifications() {
    const res = await fetch(`${API_URL}/notifications/`, { headers: getHeaders() });
    if (!res.ok) return [];
    return await res.json();
  },

  async forgotPassword(email) {
    const res = await fetch(`${API_URL}/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    if (!res.ok) throw new Error("Forgot password request failed");
    return res.json();
  },

  async resetPassword(token, newPassword) {
    const res = await fetch(`${API_URL}/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, new_password: newPassword })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || "Reset password failed");
    }
    return res.json();
  },

  async submitFeedback(payload) {
    const res = await fetch(`${API_URL}/feedback/`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error(await parseError(res, "Failed to submit feedback"));
    return res.json();
  },

  async checkAdmin(adminKey = "") {
    const res = await fetch(`${API_URL}/admin/me`, {
      headers: {
        ...getHeaders(),
        ...(adminKey ? { "X-Admin-Key": adminKey } : {})
      }
    });
    if (!res.ok) return { is_admin: false };
    return res.json();
  },

  async fetchAdminFeedback(adminKey = "") {
    const res = await fetch(`${API_URL}/admin/feedback`, {
      headers: {
        ...getHeaders(),
        ...(adminKey ? { "X-Admin-Key": adminKey } : {})
      }
    });
    if (!res.ok) throw new Error(await parseError(res, "Admin access required"));
    return res.json();
  },

  async resolveAdminFeedback(id, adminKey = "") {
    const res = await fetch(`${API_URL}/admin/feedback/${id}/resolve`, {
      method: "PATCH",
      headers: {
        ...getHeaders(),
        ...(adminKey ? { "X-Admin-Key": adminKey } : {})
      }
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not resolve feedback"));
    return res.json();
  },

  async deleteAdminFeedback(id, adminKey = "") {
    const res = await fetch(`${API_URL}/admin/feedback/${id}`, {
      method: "DELETE",
      headers: {
        ...getHeaders(),
        ...(adminKey ? { "X-Admin-Key": adminKey } : {})
      }
    });
    if (!res.ok) throw new Error(await parseError(res, "Could not delete feedback"));
    return true;
  }
};
