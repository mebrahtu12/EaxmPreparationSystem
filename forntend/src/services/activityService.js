import { API_BASE_URL } from "../config/api";

const getToken = () => sessionStorage.getItem("access_token");

const request = async (endpoint, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
};

export const getActivity = () => request("/activity");

export const removeActivityCourse = (enrollmentId, courseId) =>
  request(`/activity/enrollments/${enrollmentId}/courses/${courseId}/remove`, {
    method: "PATCH",
  });

export const restoreActivityCourse = (enrollmentId, courseId) =>
  request(`/activity/enrollments/${enrollmentId}/courses/${courseId}/restore`, {
    method: "PATCH",
  });

export const saveExamSchedule = (enrollmentId, examType, examDate) =>
  request(`/activity/exams/${enrollmentId}/${examType}`, {
    method: "PUT",
    body: JSON.stringify({ examDate }),
  });

export const deleteExamSchedule = (enrollmentId, examType) =>
  request(`/activity/exams/${enrollmentId}/${examType}`, {
    method: "DELETE",
  });
export const recordMaterialOpen = (materialId) =>
  request(`/activity/materials/${materialId}/open`, {
    method: "POST",
  });

export const completeMaterial = (materialId) =>
  request(`/activity/materials/${materialId}/complete`, {
    method: "PATCH",
  });

export const undoMaterialCompletion = (materialId) =>
  request(`/activity/materials/${materialId}/incomplete`, {
    method: "PATCH",
  });

export const getMaterialProgress = () => request("/activity/progress");
