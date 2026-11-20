import { apiRequest } from "./api";

export const getPrograms = () => apiRequest("/programs");

export const getProgramsByDepartment = (departmentId) =>
  apiRequest(`/programs/department/${departmentId}`);

export const createProgram = (data) =>
  apiRequest("/programs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

export const updateProgram = (id, data) =>
  apiRequest(`/programs/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
