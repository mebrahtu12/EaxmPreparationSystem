import { API_BASE_URL } from "../config/api";

const getHeaders = () => {
  const token = sessionStorage.getItem("access_token");

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
};

const getBaseUrl = () => API_BASE_URL.replace(/\/+$/, "");

const request = async (endpoint, options = {}) => {
  const response = await fetch(`${getBaseUrl()}${endpoint}`, {
    ...options,
    headers: {
      ...getHeaders(),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

export const getConversations = () => request("/ai/conversations");

export const createConversation = (title = "New conversation") =>
  request("/ai/conversations", {
    method: "POST",
    body: JSON.stringify({ title }),
  });

export const getConversation = (conversationId) =>
  request(`/ai/conversations/${conversationId}`);

export const deleteConversation = (conversationId) =>
  request(`/ai/conversations/${conversationId}`, {
    method: "DELETE",
  });

export const sendAiMessage = (payload) =>
  request("/ai/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
