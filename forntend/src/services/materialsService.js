import { API_BASE_URL } from "../config/api";

// Get all materials
export async function getMaterials() {
  const response = await fetch(`${API_BASE_URL}/materials`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load materials.");
  }

  return data;
}

// Get materials by course
export async function getMaterialsByCourse(courseId) {
  const response = await fetch(`${API_BASE_URL}/materials/course/${courseId}`);

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to load course materials.");
  }

  return data;
}

// Upload a new material
export async function createMaterial(materialData) {
  const formData = new FormData();

  formData.append("courseId", materialData.courseId);
  formData.append("title", materialData.title);
  formData.append("file", materialData.file);

  if (materialData.topicId) {
    formData.append("topicId", materialData.topicId);
  }

  const response = await fetch(`${API_BASE_URL}/materials`, {
    method: "POST",
    body: formData,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to upload material.");
  }

  return data;
}

// Update material details
export async function updateMaterial(id, materialData) {
  const response = await fetch(`${API_BASE_URL}/materials/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(materialData),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to update material.");
  }

  return data;
}

// Delete material
export async function deleteMaterial(id) {
  const response = await fetch(`${API_BASE_URL}/materials/${id}`, {
    method: "DELETE",
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Failed to delete material.");
  }

  return data;
}
