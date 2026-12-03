import { API_BASE_URL } from "../config/api";

export async function getCourses() {
  const response = await fetch(`${API_BASE_URL}/courses`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load courses.");
  }

  return data;
}

export async function createCourse(courseData) {
  const response = await fetch(`${API_BASE_URL}/courses`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(courseData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to create course.");
  }

  return data;
}
