import { API_BASE_URL } from "../config/api";

export async function getAcademicYears() {
  const response = await fetch(`${API_BASE_URL}/academic-years`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load academic years.");
  }

  return data;
}
