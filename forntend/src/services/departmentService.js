import { apiRequest } from "./api";
import { API_BASE_URL } from "../config/api";

export const getDepartments = () => apiRequest("/departments");

export async function getDepartment(id) {
  return apiRequest(`/departments/${id}`);
}

export const createDepartment = (formData) =>
  apiRequest("/departments", {
    method: "POST",
    body: formData,
  });

export const updateDepartment = (id, data) =>
  apiRequest(`/departments/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

export async function deleteDepartment(id) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_BASE_URL}/departments/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete department.");
  }

  return data;
}

export async function createProgram(programData) {
  const token = localStorage.getItem("token");

  const response = await fetch(`${API_BASE_URL}/programs`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(programData),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      Array.isArray(data.message)
        ? data.message.join(", ")
        : data.message || "Failed to create program.",
    );
  }

  return data;
}
