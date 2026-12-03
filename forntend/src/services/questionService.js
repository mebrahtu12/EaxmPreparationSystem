import { API_BASE_URL } from "../config/api";

async function handleResponse(response, defaultMessage) {
  const data = await response.json();

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message;

    throw new Error(message || defaultMessage);
  }

  return data;
}

export async function getAllQuestions() {
  const response = await fetch(`${API_BASE_URL}/questions`);

  return handleResponse(response, "Failed to load questions.");
}

export async function getQuestionsByCourse(courseId) {
  const response = await fetch(`${API_BASE_URL}/questions/course/${courseId}`);

  return handleResponse(response, "Failed to load questions.");
}

export async function createQuestion(questionData) {
  const response = await fetch(`${API_BASE_URL}/questions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(questionData),
  });

  return handleResponse(response, "Failed to create question.");
}

export async function updateQuestion(id, questionData) {
  const response = await fetch(`${API_BASE_URL}/questions/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(questionData),
  });

  return handleResponse(response, "Failed to update question.");
}

export async function deleteQuestion(id) {
  const response = await fetch(`${API_BASE_URL}/questions/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    const data = await response.json();
    const message = Array.isArray(data.message)
      ? data.message.join(", ")
      : data.message;

    throw new Error(message || "Failed to delete question.");
  }

  return true;
}
