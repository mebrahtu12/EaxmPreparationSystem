import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./AdminDashboard.css";
import applogo from "../assets/images/Study Smarter Not Harder.png";
import moonico from "../assets/icons/moon-regular-full.svg";
import sunico from "../assets/icons/sun-solid-full.svg";
import homeico from "../assets/icons/home.svg";
import bookico from "../assets/icons/book-open.svg";
import fileico from "../assets/icons/file.svg";
import departmentico from "../assets/icons/department.svg";
import questionico from "../assets/icons/question.svg";
import plus from "../assets/icons/pus-icon.svg";
import { getPrograms, createProgram } from "../services/programService";

import {
  getDepartments,
  createDepartment,
  deleteDepartment,
} from "../services/departmentService";

function AdminDashboard() {
  // General dashboard state
  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState("Overview");
  const [notice, setNotice] = useState("");

  // Backend data
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);

  // Loading states
  const [loading, setLoading] = useState(true);
  const [savingDepartment, setSavingDepartment] = useState(false);
  const [savingProgram, setSavingProgram] = useState(false);
  const [error, setError] = useState("");
  // search departments
  const [departmentSearch, setDepartmentSearch] = useState("");
  const filteredDepartments = departments.filter((department) =>
    department.name.toLowerCase().includes(departmentSearch.toLowerCase()),
  );

  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [isDeletingDepartment, setIsDeletingDepartment] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Department form
  const [departmentForm, setDepartmentForm] = useState({
    name: "",
    status: "ACTIVE",
  });
  const [departmentImage, setDepartmentImage] = useState(null);
  const [imageInputKey, setImageInputKey] = useState(0);

  // Program form
  const [programName, setProgramName] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");

  // These sections are not connected to backend APIs yet.
  // Do not add demo records here.
  const courses = [];
  const resources = [];
  const questions = [];

  const sections = [
    { name: "Overview", icon: homeico },
    { name: "Departments", icon: departmentico },
    { name: "Courses", icon: bookico },
    { name: "Materials & Notes", icon: fileico },
    { name: "Questions", icon: questionico },
  ];

  // Load departments and programs from the backend.
  const loadAcademicData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [departmentResult, programResult] = await Promise.all([
        getDepartments(),
        getPrograms(),
      ]);

      setDepartments(departmentResult.departments || []);
      setPrograms(programResult.programs || []);
    } catch (err) {
      setError(err.message || "Could not load academic data.");
    } finally {
      setLoading(false);
    }
  }, []);

  const openDeleteDialog = (department) => {
    setSelectedDepartment(department);
    setDeleteError("");
  };

  const closeDeleteDialog = () => {
    if (isDeletingDepartment) return;

    setSelectedDepartment(null);
    setDeleteError("");
  };

  const handleConfirmDelete = async () => {
    if (!selectedDepartment || isDeletingDepartment) return;

    try {
      setIsDeletingDepartment(true);
      setDeleteError("");

      await deleteDepartment(selectedDepartment.id);

      // Remove the department from the displayed list.
      setDepartments((previous) =>
        previous.filter(
          (department) => department.id !== selectedDepartment.id,
        ),
      );

      // Remove its programs from the displayed list too.
      setPrograms((previous) =>
        previous.filter(
          (program) => program.departmentId !== selectedDepartment.id,
        ),
      );

      setSelectedDepartment(null);
    } catch (err) {
      setDeleteError(err.message || "Unable to delete this department.");
    } finally {
      setIsDeletingDepartment(false);
    }
  };

  useEffect(() => {
    async function loadAcademicData() {
      try {
        setLoading(true);
        setError("");

        const [departmentResult, programResult] = await Promise.all([
          getDepartments(),
          getPrograms(),
        ]);

        setDepartments(departmentResult.departments || []);
        setPrograms(programResult.programs || []);
      } catch (err) {
        setError(err.message || "Failed to load academic data.");
      } finally {
        setLoading(false);
      }
    }

    loadAcademicData();
  }, []);
  // Get the programs belonging to one department.
  const departmentPrograms = (departmentId) =>
    programs.filter((program) => program.departmentId === departmentId);

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3000);
  }

  // Department form input changes.
  function handleDepartmentChange(event) {
    const { name, value } = event.target;

    setDepartmentForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // Create a department through the backend.
  async function handleCreateDepartment(event) {
    event.preventDefault();

    if (!departmentForm.name.trim()) {
      showNotice("Please enter a department name.");
      return;
    }

    try {
      setSavingDepartment(true);
      setError("");

      const data = new FormData();

      data.append("name", departmentForm.name.trim());
      data.append("status", departmentForm.status);

      if (departmentImage) {
        data.append("image", departmentImage);
      }

      await createDepartment(data);

      setDepartmentForm({
        name: "",
        status: "ACTIVE",
      });

      setDepartmentImage(null);
      setImageInputKey((current) => current + 1);

      await loadAcademicData();

      showNotice("Department created successfully.");
    } catch (err) {
      showNotice(err.message || "Failed to create department.");
    } finally {
      setSavingDepartment(false);
    }
  }

  // Create a program through the backend.
  async function handleCreateProgram(event) {
    event.preventDefault();

    if (!selectedDepartmentId) {
      showNotice("Please select a department.");
      return;
    }

    if (!programName.trim()) {
      showNotice("Please enter a program name.");
      return;
    }

    try {
      setSavingProgram(true);
      setError("");

      await createProgram({
        departmentId: selectedDepartmentId,
        name: programName.trim(),
      });

      setProgramName("");

      await loadAcademicData();

      showNotice("Program created successfully.");
    } catch (err) {
      showNotice(err.message || "Failed to create program.");
    } finally {
      setSavingProgram(false);
    }
  }

  return (
    <div className={`admin-layout ${darkMode ? "dark-mode" : "light-mode"}`}>
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <img className="admin-brand-icon" src={applogo} alt="UniExam logo" />

          <span>
            UniExam
            <small>ADMIN PANEL</small>
          </span>
        </Link>

        <p className="admin-nav-label">WORKSPACE</p>

        <nav className="admin-nav">
          {sections.map((section) => (
            <button
              key={section.name}
              type="button"
              className={
                activeSection === section.name
                  ? "admin-nav-item active"
                  : "admin-nav-item"
              }
              onClick={() => setActiveSection(section.name)}
            >
              <span className="admin-nav-icon">
                <img src={section.icon} alt="" />
              </span>

              {section.name}
            </button>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="sidebar-footer admin-nav-item">
            <div>
              <span className="admin-avatar">A</span>
            </div>

            <div>
              <strong>Administrator</strong>
              <small>Content management</small>
            </div>
          </div>

          <div className="admin-nav-item">
            <span>-&gt; Logout</span>
          </div>
        </div>
      </aside>

      {/* Main dashboard */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">UniExam / Admin</p>
            <h1>{activeSection}</h1>
          </div>

          <div className="top-buttons">
            <div>
              <button
                type="button"
                className="theme-toggle"
                onClick={() => setDarkMode((current) => !current)}
                aria-label={
                  darkMode ? "Switch to light mode" : "Switch to dark mode"
                }
              >
                <img
                  className="darkmode"
                  src={darkMode ? sunico : moonico}
                  alt=""
                />
              </button>
            </div>

            <div>
              <Link to="/naturalHome" className="admin-home-link">
                View Users Page
              </Link>
            </div>
          </div>
        </header>

        {notice && <div className="admin-notice">{notice}</div>}

        {error && (
          <div className="admin-notice">
            {error}
            <button type="button" onClick={loadAcademicData}>
              Retry
            </button>
          </div>
        )}

        {/* OVERVIEW */}
        {activeSection === "Overview" && (
          <>
            <section className="admin-welcome">
              <div>
                <p>CONTENT MANAGEMENT</p>
                <h2>Manage your learning platform</h2>
                <span>
                  Organize academic content for students in one place.
                </span>
              </div>
            </section>

            <section className="admin-stat-grid">
              {[
                {
                  label: "Departments",
                  count: departments.length,
                  icon: homeico,
                },
                {
                  label: "Programs",
                  count: programs.length,
                  icon: departmentico,
                },
                {
                  label: "Courses",
                  count: courses.length,
                  icon: bookico,
                },
                {
                  label: "Resources",
                  count: resources.length,
                  icon: fileico,
                },
                {
                  label: "Questions",
                  count: questions.length,
                  icon: questionico,
                },
              ].map((stat) => (
                <article
                  className="admin-stat-card stat-card-flex"
                  key={stat.label}
                >
                  <div className="admin-stat-icon">
                    <img src={stat.icon} alt="" />
                  </div>

                  <div>
                    <p>{stat.label}</p>
                    <strong>{loading ? "..." : stat.count}</strong>
                  </div>
                </article>
              ))}
            </section>

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Quick actions</h2>
                  <p>Choose what you want to manage.</p>
                </div>
              </div>

              <div className="admin-quick-grid">
                {[
                  ["Departments", "Add departments and programs", plus],
                  ["Courses", "Create courses by semester", bookico],
                  ["Materials & Notes", "Organize PDFs and notes", fileico],
                  ["Questions", "Prepare practice questions", questionico],
                ].map(([name, description, icon]) => (
                  <button
                    type="button"
                    className="admin-quick-card"
                    key={name}
                    onClick={() => setActiveSection(name)}
                  >
                    <div className="admin-quick-icons">
                      <img src={icon} alt="" />
                    </div>

                    <strong>{name}</strong>
                    <small>{description}</small>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {/* DEPARTMENTS AND PROGRAMS */}
        {activeSection === "Departments" && (
          <>
            {/* Create department */}
            <section className="admin-panel">
              <h2>Add a department</h2>

              <p className="admin-muted">
                Create a department and optionally upload its background image.
              </p>

              <form className="admin-form" onSubmit={handleCreateDepartment}>
                <label>
                  Department Name
                  <input
                    type="text"
                    name="name"
                    value={departmentForm.name}
                    onChange={handleDepartmentChange}
                    placeholder="e.g. Computing"
                    required
                  />
                </label>

                <label>
                  Background Image
                  <input
                    key={imageInputKey}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) =>
                      setDepartmentImage(event.target.files?.[0] || null)
                    }
                  />
                </label>

                <label htmlFor="department-status">
                  Department Status
                  <select
                    id="department-status"
                    name="status"
                    value={departmentForm.status}
                    onChange={handleDepartmentChange}
                    required
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>

                <button
                  className="admin-primary-button"
                  type="submit"
                  disabled={savingDepartment}
                >
                  {savingDepartment ? "Saving..." : "Add Department"}
                </button>
              </form>
            </section>

            {/* Create program */}
            <section className="admin-panel">
              <h2>Add a program</h2>
              <p className="admin-muted">
                Select an existing department and add a program to it.
              </p>

              <form className="admin-form" onSubmit={handleCreateProgram}>
                <label>
                  Department
                  <select
                    value={selectedDepartmentId}
                    onChange={(event) =>
                      setSelectedDepartmentId(event.target.value)
                    }
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Program Name
                  <input
                    type="text"
                    value={programName}
                    onChange={(event) => setProgramName(event.target.value)}
                    placeholder="e.g. Software Engineering"
                    required
                  />
                </label>

                <button
                  className="admin-primary-button"
                  type="submit"
                  disabled={savingProgram || departments.length === 0}
                >
                  {savingProgram ? "Saving..." : "Add Program"}
                </button>
              </form>
            </section>

            {/* Backend department and program list */}
            <section className="admin-panel">
              <div className="flexSearch">
                <div className="admin-panel-heading">
                  <div>
                    <h2>Departments and programs</h2>
                    <p>Records loaded from the database.</p>
                  </div>

                  <button
                    type="button"
                    className="admin-primary-button"
                    onClick={loadAcademicData}
                    disabled={loading}
                  >
                    {loading ? "Loading..." : "Refresh"}
                  </button>
                </div>

                {/* Search departments */}
                <div className="admin-search-container">
                  <input
                    type="text"
                    placeholder="Search departments..."
                    value={departmentSearch}
                    onChange={(e) => setDepartmentSearch(e.target.value)}
                    className="admin-search-input"
                  />
                </div>
              </div>
              {error && <p className="admin-error">{error}</p>}

              {loading ? (
                <p className="admin-muted">Loading departments...</p>
              ) : filteredDepartments.length === 0 ? (
                <p className="admin-muted">
                  {departmentSearch
                    ? "No matching departments found."
                    : "No departments have been created yet."}
                </p>
              ) : (
                filteredDepartments.map((department) => {
                  const departmentProgramList = departmentPrograms(
                    department.id,
                  );

                  return (
                    <article className="admin-list-card" key={department.id}>
                      <div className="admin-list-flex">
                        <div>
                          <strong>{department.name}</strong>
                          <p>Programs: {departmentProgramList.length}</p>
                          {department.imageUrl && (
                            <img
                              src={department.imageUrl}
                              alt={`${department.name} department`}
                              style={{
                                width: "90px",
                                height: "65px",
                                objectFit: "cover",
                                borderRadius: "8px",
                                marginTop: "8px",
                              }}
                            />
                          )}

                          <div>
                            {departmentProgramList.length > 0 ? (
                              departmentProgramList.map((program) => (
                                <div
                                  key={program.id}
                                  className="admin-program-item"
                                >
                                  <span>{program.name}</span>
                                </div>
                              ))
                            ) : (
                              <p>No programs added yet.</p>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="admin-remove-button"
                          onClick={() => openDeleteDialog(department)}
                        >
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })
              )}
            </section>

            {/* Backend department and program list
            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Departments and programs</h2>
                  <p>Records loaded from the database.</p>
                </div>

                <button
                  type="button"
                  className="admin-primary-button"
                  onClick={loadAcademicData}
                  disabled={loading}
                >
                  {loading ? "Loading..." : "Refresh"}
                </button>
              </div>

              {loading ? (
                <p className="admin-muted">Loading departments...</p>
              ) : departments.length === 0 ? (
                <p className="admin-muted">
                  No departments have been created yet.
                </p>
              ) : (
                departments.map((department) => {
                  const departmentProgramList = departmentPrograms(
                    department.id,
                  );

                  return (
                    <article className="admin-list-card" key={department.id}>
                      <div>
                        <strong>{department.name}</strong>

                        <p>
                          Status: {department.status || "Not provided"}
                          {" · "}
                          Programs: {departmentProgramList.length}
                        </p>

                        {department.imageUrl && (
                          <img
                            src={department.imageUrl}
                            alt={`${department.name} department`}
                            style={{
                              width: "90px",
                              height: "65px",
                              objectFit: "cover",
                              borderRadius: "8px",
                              marginTop: "8px",
                            }}
                          />
                        )}

                        <p>
                          {departmentProgramList.length > 0
                            ? departmentProgramList
                                .map((program) => program.name)
                                .join(" · ")
                            : "No programs added yet."}
                        </p>
                      </div>
                    </article>
                  );
                })
              )}
            </section> */}
          </>
        )}

        {/* COURSES */}
        {activeSection === "Courses" && (
          <section className="admin-panel">
            <h2>Courses</h2>

            <p className="admin-muted">
              Course management will be connected after the Course and
              ProgramCourse backend endpoints are implemented.
            </p>

            <p className="admin-muted">
              There are no course records being displayed from the database yet.
            </p>
          </section>
        )}

        {/* MATERIALS AND NOTES */}
        {activeSection === "Materials & Notes" && (
          <section className="admin-panel">
            <h2>Materials & Notes</h2>

            <p className="admin-muted">
              Material and note management will be connected after the backend
              models and endpoints are implemented.
            </p>

            <p className="admin-muted">
              There are no material records being displayed from the database
              yet.
            </p>
          </section>
        )}

        {/* QUESTIONS */}
        {activeSection === "Questions" && (
          <section className="admin-panel">
            <h2>Practice Questions</h2>

            <p className="admin-muted">
              Question management will be connected after the question backend
              endpoints are implemented.
            </p>

            <p className="admin-muted">
              There are no question records being displayed from the database
              yet.
            </p>
          </section>
        )}

        {selectedDepartment && (
          <div
            className="delete-modal-overlay"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closeDeleteDialog();
              }
            }}
          >
            <div
              className="delete-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-modal-title"
            >
              <div className="delete-modal-icon">
                <span>!</span>
              </div>

              <h2 id="delete-modal-title">Delete Department?</h2>

              <p className="delete-modal-description">
                Are you sure you want to delete
                <strong> {selectedDepartment.name}</strong>?
              </p>

              <div className="delete-warning">
                <strong>Warning: This action cannot be undone.</strong>
                <p>
                  All programs and other related records configured with
                  database cascade deletion will also be permanently deleted.
                </p>
              </div>

              {deleteError && (
                <p className="delete-modal-error">{deleteError}</p>
              )}

              <div className="delete-modal-actions">
                <button
                  type="button"
                  className="delete-cancel-button"
                  onClick={closeDeleteDialog}
                  disabled={isDeletingDepartment}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="delete-confirm-button"
                  onClick={handleConfirmDelete}
                  disabled={isDeletingDepartment}
                >
                  {isDeletingDepartment ? "Deleting..." : "Delete Department"}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default AdminDashboard;
