import { API_BASE_URL } from "../config/api";

// Get all topics
export async function getTopics() {
  const response = await fetch(`${API_BASE_URL}/topics`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load topics.");
  }

  return data;
}

// Get topics belonging to a specific course
export async function getTopicsByCourse(courseId) {
  const response = await fetch(`${API_BASE_URL}/topics/course/${courseId}`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load topics.");
  }

  return data;
}
