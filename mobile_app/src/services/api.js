const API_URL = process.env.EXPO_PUBLIC_API_URL || "https://saleagent-0fnd.onrender.com";

async function request(path, options = {}, token) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    const message = await response.text();
    const error = new Error(message || "Request failed");
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function login(username, password) {
  const formData = new URLSearchParams();
  formData.append("username", username);
  formData.append("password", password);

  const response = await fetch(`${API_URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData,
  });

  if (!response.ok) {
    throw new Error("Login failed");
  }

  return response.json();
}

export async function signup(username, email, password) {
  return request("/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, email, password }),
  });
}

export async function fetchProducts(token) {
  return request("/products/", {}, token);
}

export async function trackProduct(token, data) {
  return request(
    "/products/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    token,
  );
}

export async function deleteProduct(token, id) {
  return request(`/products/${id}`, { method: "DELETE" }, token);
}

export async function refreshPrices(token) {
  return request("/products/refresh", { method: "POST" }, token);
}

export async function fetchGroups(token) {
  return request("/groups/", {}, token);
}

export async function createGroup(token, name) {
  return request(
    "/groups/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    },
    token,
  );
}

export async function deleteGroup(token, id) {
  return request(`/groups/${id}`, { method: "DELETE" }, token);
}

export async function assignProductGroup(token, productId, groupId, action = "add") {
  return request(
    `/products/${productId}/group`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ group_id: groupId, action }),
    },
    token,
  );
}

export async function fetchCodes(token) {
  return request("/discount_codes/", {}, token);
}

export async function saveCode(token, data) {
  return request(
    "/discount_codes/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    token,
  );
}

export async function deleteCode(token, id) {
  return request(`/discount_codes/${id}`, { method: "DELETE" }, token);
}

export async function fetchNotifications(token) {
  return request("/notifications/", {}, token);
}

export async function markNotificationsRead(token) {
  return request("/notifications/mark-read", { method: "POST" }, token);
}

export async function markNotificationRead(token, id) {
  return request(`/notifications/${id}/read`, { method: "PATCH" }, token);
}

export async function deleteNotification(token, id) {
  return request(`/notifications/${id}`, { method: "DELETE" }, token);
}

export async function clearReadNotifications(token) {
  return request("/notifications/read", { method: "DELETE" }, token);
}

export async function forgotPassword(email) {
  return request("/forgot-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
}

export async function resetPassword(token, newPassword) {
  return request("/reset-password", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, new_password: newPassword }),
  });
}

export async function registerPushToken(token, payload) {
  return request(
    "/push-tokens/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    token,
  );
}

export async function submitFeedback(token, payload) {
  return request(
    "/feedback/",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    },
    token,
  );
}