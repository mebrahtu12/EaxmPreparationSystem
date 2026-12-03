import { useCallback, useEffect, useMemo, useState } from "react";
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

import {
  getDepartments,
  createDepartment,
  deleteDepartment,
} from "../services/departmentService";

import { getPrograms, createProgram } from "../services/programService";

import { getCourses, createCourse } from "../services/courseService";

import { getAcademicYears } from "../services/academicYearService";

function AdminDashboard() {
  // --------------------------------------------------
  // GENERAL DASHBOARD STATE
  // --------------------------------------------------

  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState("Overview");
  const [notice, setNotice] = useState("");

  // --------------------------------------------------
  // DATABASE DATA
  // --------------------------------------------------

  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [courses, setCourses] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);

  // --------------------------------------------------
  // LOADING AND ERROR STATES
  // --------------------------------------------------

  const [loading, setLoading] = useState(true);
  const [savingDepartment, setSavingDepartment] = useState(false);
  const [savingProgram, setSavingProgram] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);

  const [error, setError] = useState("");

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const [departmentSearch, setDepartmentSearch] = useState("");
  const [courseSearch, setCourseSearch] = useState("");

  const filteredDepartments = useMemo(
    () =>
      departments.filter((department) =>
        department.name.toLowerCase().includes(departmentSearch.toLowerCase()),
      ),
    [departments, departmentSearch],
  );

  const filteredCourses = useMemo(
    () =>
      courses.filter((item) => {
        const title = item.course?.title || "";
        const code = item.course?.code || "";
        const program = item.program?.name || "";

        const search = courseSearch.toLowerCase();

        return (
          title.toLowerCase().includes(search) ||
          code.toLowerCase().includes(search) ||
          program.toLowerCase().includes(search)
        );
      }),
    [courses, courseSearch],
  );

  // --------------------------------------------------
  // DEPARTMENT FORM
  // --------------------------------------------------

  const [departmentForm, setDepartmentForm] = useState({
    name: "",
    status: "ACTIVE",
  });

  const [departmentImage, setDepartmentImage] = useState(null);
  const [imageInputKey, setImageInputKey] = useState(0);

  // --------------------------------------------------
  // PROGRAM FORM
  // --------------------------------------------------

  const [programName, setProgramName] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");

  // --------------------------------------------------
  // COURSE FORM
  // --------------------------------------------------

  const [courseForm, setCourseForm] = useState({
    title: "",
    code: "",
    departmentId: "",
    programId: "",
    academicYearId: "",
    semester: "FIRST",
  });

  // --------------------------------------------------
  // DEPARTMENT DELETE DIALOG
  // --------------------------------------------------

  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [isDeletingDepartment, setIsDeletingDepartment] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // --------------------------------------------------
  // SIDEBAR
  // --------------------------------------------------

  const sections = [
    { name: "Overview", icon: homeico },
    { name: "Departments", icon: departmentico },
    { name: "Courses", icon: bookico },
    { name: "Materials & Notes", icon: fileico },
    { name: "Questions", icon: questionico },
  ];

  // --------------------------------------------------
  // NOTIFICATION
  // --------------------------------------------------

  function showNotice(message) {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  }

  // --------------------------------------------------
  // LOAD DASHBOARD DATA
  // --------------------------------------------------

  const loadAcademicData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [departmentResult, programResult, courseResult, yearResult] =
        await Promise.all([
          getDepartments(),
          getPrograms(),
          getCourses(),
          getAcademicYears(),
        ]);

      setDepartments(departmentResult.departments || []);
      setPrograms(programResult.programs || []);
      setCourses(courseResult.courses || []);
      setAcademicYears(yearResult.academicYears || []);
    } catch (err) {
      setError(err.message || "Could not load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadAcademicData);
  }, [loadAcademicData]);

  // --------------------------------------------------
  // DERIVED DATA
  // --------------------------------------------------

  function departmentPrograms(departmentId) {
    return programs.filter((program) => program.departmentId === departmentId);
  }

  const coursePrograms = programs.filter(
    (program) => program.departmentId === courseForm.departmentId,
  );

  // --------------------------------------------------
  // DEPARTMENT INPUT
  // --------------------------------------------------

  function handleDepartmentChange(event) {
    const { name, value } = event.target;

    setDepartmentForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // --------------------------------------------------
  // CREATE DEPARTMENT
  // --------------------------------------------------

  async function handleCreateDepartment(event) {
    event.preventDefault();

    if (!departmentForm.name.trim()) {
      showNotice("Please enter a department name.");
      return;
    }

    try {
      setSavingDepartment(true);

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
      setImageInputKey((previous) => previous + 1);

      await loadAcademicData();

      showNotice("Department created successfully.");
    } catch (err) {
      showNotice(err.message || "Failed to create department.");
    } finally {
      setSavingDepartment(false);
    }
  }

  // --------------------------------------------------
  // CREATE PROGRAM
  // --------------------------------------------------

  async function handleCreateProgram(event) {
    event.preventDefault();

    if (!selectedDepartmentId || !programName.trim()) {
      showNotice("Please select a department and enter a program name.");
      return;
    }

    try {
      setSavingProgram(true);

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

  // --------------------------------------------------
  // COURSE INPUT
  // --------------------------------------------------

  function handleCourseChange(event) {
    const { name, value } = event.target;

    setCourseForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      // Changing department resets the selected program.
      if (name === "departmentId") {
        updated.programId = "";
      }

      return updated;
    });
  }

  // --------------------------------------------------
  // CREATE COURSE
  // --------------------------------------------------

  async function handleCreateCourse(event) {
    event.preventDefault();

    if (
      !courseForm.title.trim() ||
      !courseForm.code.trim() ||
      !courseForm.departmentId ||
      !courseForm.programId ||
      !courseForm.academicYearId
    ) {
      showNotice("Please complete all course fields.");
      return;
    }

    try {
      setSavingCourse(true);

      await createCourse({
        title: courseForm.title.trim(),
        code: courseForm.code.trim().toUpperCase(),
        programId: courseForm.programId,
        academicYearId: courseForm.academicYearId,
        semester: courseForm.semester,
      });

      setCourseForm({
        title: "",
        code: "",
        departmentId: "",
        programId: "",
        academicYearId: "",
        semester: "FIRST",
      });

      await loadAcademicData();

      showNotice("Course created successfully.");
    } catch (err) {
      showNotice(err.message || "Failed to create course.");
    } finally {
      setSavingCourse(false);
    }
  }

  // --------------------------------------------------
  // DELETE DEPARTMENT
  // --------------------------------------------------

  function openDeleteDialog(department) {
    setSelectedDepartment(department);
    setDeleteError("");
  }

  function closeDeleteDialog() {
    if (isDeletingDepartment) return;

    setSelectedDepartment(null);
    setDeleteError("");
  }

  async function handleConfirmDelete() {
    if (!selectedDepartment || isDeletingDepartment) return;

    try {
      setIsDeletingDepartment(true);
      setDeleteError("");

      await deleteDepartment(selectedDepartment.id);

      setSelectedDepartment(null);

      await loadAcademicData();

      showNotice("Department deleted successfully.");
    } catch (err) {
      setDeleteError(err.message || "Unable to delete department.");
    } finally {
      setIsDeletingDepartment(false);
    }
  }

  // --------------------------------------------------
  // DASHBOARD
  // --------------------------------------------------

  return (
    <div className={`admin-layout ${darkMode ? "dark-mode" : "light-mode"}`}>
      {/* SIDEBAR */}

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
            <span className="admin-avatar">A</span>

            <div>
              <strong>Administrator</strong>
              <small>Content management</small>
            </div>
          </div>

          <Link to="/login" className="admin-nav-item">
            Logout
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">
        {/* TOPBAR */}

        <header className="admin-topbar">
          <div>
            <p className="admin-breadcrumb">UniExam / Admin</p>
            <h1>{activeSection}</h1>
          </div>

          <div className="top-buttons">
            <button
              type="button"
              className="theme-toggle"
              onClick={() => setDarkMode((previous) => !previous)}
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

            <Link to="/naturalHome" className="admin-home-link">
              View Users Page
            </Link>
          </div>
        </header>

        {/* NOTIFICATIONS */}

        {notice && (
          <div className="admin-notice" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div className="admin-notice" role="alert">
            {error}

            <button type="button" onClick={loadAcademicData} disabled={loading}>
              Retry
            </button>
          </div>
        )}

        {/* =========================================
            OVERVIEW
        ========================================= */}

        {activeSection === "Overview" && (
          <>
            <section className="admin-welcome">
              <div>
                <p>CONTENT MANAGEMENT</p>
                <h2>Manage your learning platform</h2>

                <span>
                  Organize departments, programs, and learning content for your
                  students.
                </span>
              </div>
            </section>

            <section className="admin-stat-grid">
              {[
                {
                  label: "Departments",
                  count: departments.length,
                  icon: departmentico,
                },
                {
                  label: "Programs",
                  count: programs.length,
                  icon: homeico,
                },
                {
                  label: "Courses",
                  count: courses.length,
                  icon: bookico,
                },
                {
                  label: "Materials",
                  count: "—",
                  icon: fileico,
                },
                {
                  label: "Questions",
                  count: "—",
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
                  ["Departments", "Manage departments and programs", plus],
                  ["Courses", "Add courses by program and semester", bookico],
                  [
                    "Materials & Notes",
                    "Manage PDFs and study materials",
                    fileico,
                  ],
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

        {/* =========================================
            DEPARTMENTS AND PROGRAMS
        ========================================= */}

        {activeSection === "Departments" && (
          <>
            <section className="admin-panel">
              <h2>Add a department</h2>

              <p className="admin-muted">
                Create a department and optionally upload its image.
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
                  Department Image
                  <input
                    key={imageInputKey}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(event) =>
                      setDepartmentImage(event.target.files?.[0] || null)
                    }
                  />
                </label>

                <label>
                  Department Status
                  <select
                    name="status"
                    value={departmentForm.status}
                    onChange={handleDepartmentChange}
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

            <section className="admin-panel">
              <h2>Add a program</h2>

              <p className="admin-muted">
                Every program belongs to a department.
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
                    <option value="">Select department</option>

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

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Departments and programs</h2>
                  <p>Manage your existing academic departments.</p>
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

              <div className="admin-search-container">
                <input
                  type="search"
                  placeholder="Search departments..."
                  value={departmentSearch}
                  onChange={(event) => setDepartmentSearch(event.target.value)}
                  className="admin-search-input"
                />
              </div>

              {loading ? (
                <p className="admin-muted">Loading departments...</p>
              ) : filteredDepartments.length === 0 ? (
                <p className="admin-muted">
                  {departmentSearch
                    ? "No matching departments found."
                    : "No departments created yet."}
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

                          <p>Status: {department.status}</p>

                          <p>Programs: {departmentProgramList.length}</p>

                          {department.imageUrl && (
                            <img
                              src={department.imageUrl}
                              alt={`${department.name} department`}
                              className="admin-department-image"
                            />
                          )}

                          <div>
                            {departmentProgramList.length > 0 ? (
                              departmentProgramList.map((program) => (
                                <div
                                  key={program.id}
                                  className="admin-program-item"
                                >
                                  {program.name}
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
          </>
        )}

        {/* =========================================
            COURSES
        ========================================= */}

        {activeSection === "Courses" && (
          <>
            <section className="admin-panel">
              <h2>Add a course</h2>

              <p className="admin-muted">
                Assign a course to a program, academic year, and semester.
              </p>

              <form className="admin-form" onSubmit={handleCreateCourse}>
                <label>
                  Department
                  <select
                    name="departmentId"
                    value={courseForm.departmentId}
                    onChange={handleCourseChange}
                    required
                  >
                    <option value="">Select department</option>

                    {departments.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Program
                  <select
                    name="programId"
                    value={courseForm.programId}
                    onChange={handleCourseChange}
                    disabled={!courseForm.departmentId}
                    required
                  >
                    <option value="">Select program</option>

                    {coursePrograms.map((program) => (
                      <option key={program.id} value={program.id}>
                        {program.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Course Title
                  <input
                    type="text"
                    name="title"
                    value={courseForm.title}
                    onChange={handleCourseChange}
                    placeholder="e.g. Introduction to Programming"
                    required
                  />
                </label>

                <label>
                  Course Code
                  <input
                    type="text"
                    name="code"
                    value={courseForm.code}
                    onChange={handleCourseChange}
                    placeholder="e.g. SE101"
                    required
                  />
                </label>

                <label>
                  Academic Year
                  <select
                    name="academicYearId"
                    value={courseForm.academicYearId}
                    onChange={handleCourseChange}
                    required
                  >
                    <option value="">Select academic year</option>

                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Semester
                  <select
                    name="semester"
                    value={courseForm.semester}
                    onChange={handleCourseChange}
                    required
                  >
                    <option value="FIRST">First Semester</option>
                    <option value="SECOND">Second Semester</option>
                  </select>
                </label>

                <button
                  className="admin-primary-button"
                  type="submit"
                  disabled={
                    savingCourse ||
                    departments.length === 0 ||
                    academicYears.length === 0
                  }
                >
                  {savingCourse ? "Saving course..." : "Add Course"}
                </button>
              </form>

              {academicYears.length === 0 && !loading && (
                <p className="admin-error">
                  No academic years were found. Add academic years before
                  creating courses.
                </p>
              )}
            </section>

            <section className="admin-panel">
              <div className="admin-panel-heading">
                <div>
                  <h2>Course records</h2>
                  <p>
                    Courses and their academic assignments from the database.
                  </p>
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

              <div className="admin-search-container">
                <input
                  type="search"
                  className="admin-search-input"
                  placeholder="Search by course, code, or program..."
                  value={courseSearch}
                  onChange={(event) => setCourseSearch(event.target.value)}
                />
              </div>

              {loading ? (
                <p className="admin-muted">Loading courses...</p>
              ) : filteredCourses.length === 0 ? (
                <p className="admin-muted">
                  {courseSearch
                    ? "No matching courses found."
                    : "No courses have been created yet."}
                </p>
              ) : (
                <div className="admin-course-list">
                  {filteredCourses.map((item) => (
                    <article className="admin-list-card" key={item.id}>
                      <div className="admin-course-heading">
                        <div>
                          <strong>{item.course?.title}</strong>
                          <p>{item.course?.code}</p>
                        </div>

                        <span className="admin-course-semester">
                          {item.semester === "FIRST"
                            ? "First Semester"
                            : "Second Semester"}
                        </span>
                      </div>

                      <div className="admin-course-details">
                        <span>
                          <strong>Department:</strong>{" "}
                          {item.program?.department?.name || "—"}
                        </span>

                        <span>
                          <strong>Program:</strong> {item.program?.name || "—"}
                        </span>

                        <span>
                          <strong>Academic Year:</strong>{" "}
                          {item.academicYear?.name || "—"}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* =========================================
            MATERIALS
        ========================================= */}

        {activeSection === "Materials & Notes" && (
          <section className="admin-panel">
            <h2>Materials & Notes</h2>

            <p className="admin-muted">
              Material management will be connected to your Material model and
              file-storage service in the next implementation.
            </p>
          </section>
        )}

        {/* =========================================
            QUESTIONS
        ========================================= */}

        {activeSection === "Questions" && (
          <section className="admin-panel">
            <h2>Practice Questions</h2>

            <p className="admin-muted">
              Question management will be connected to your Question,
              QuestionOption, and QuestionAnswer models next.
            </p>
          </section>
        )}

        {/* =========================================
            DELETE DEPARTMENT DIALOG
        ========================================= */}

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
                  Related records configured with database cascade deletion may
                  also be permanently deleted.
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

// // function addDepartment(event) {
// //   event.preventDefault();

// //   const name = departmentName.trim();
// //   const program = programName.trim();

// //   if (!name || !program) return;

// //   const existing = departments.find(
// //     (item) => item.name.toLowerCase() === name.toLowerCase(),
// //   );

// //   if (existing) {
// //     if (
// //       existing.programs.some(
// //         (item) => item.toLowerCase() === program.toLowerCase(),
// //       )
// //     ) {
// //       showNotice("That program already exists in this department.");
// //       return;
// //     }

// //     setDepartments((current) =>
// //       current.map((item) =>
// //         item.id === existing.id
// //           ? { ...item, programs: [...item.programs, program] }
// //           : item,
// //       ),
// //     );
// //   } else {
// //     setDepartments((current) => [
// //       ...current,
// //       {
// //         id: Date.now(),
// //         name,
// //         programs: [program],
// //       },
// //     ]);
// //   }

// //   setDepartmentName("");
// //   setProgramName("");
// //   showNotice("Department and program added.");
// // }

// // import { useState } from "react";
// // import { API_BASE_URL } from "../config/api";

// // function AddDepartment() {
// //   const [formData, setFormData] = useState({
// //     name: "",
// //     status: "ACTIVE",
// //   });

// //   const [image, setImage] = useState(null);
// //   const [loading, setLoading] = useState(false);

// //   const handleChange = (e) => {
// //     setFormData({
// //       ...formData,
// //       [e.target.name]: e.target.value,
// //     });
// //   };

// //   const handleSubmit = async (e) => {
// //     e.preventDefault();

// //     const data = new FormData();

// //     data.append("name", formData.name);
// //     data.append("status", formData.status);

// //     if (image) {
// //       data.append("image", image);
// //     }

// //     try {
// //       setLoading(true);

// //       const token = localStorage.getItem("token");

// //       const response = await fetch(`${API_BASE_URL}/departments`, {
// //         method: "POST",
// //         headers: {
// //           Authorization: `Bearer ${token}`,
// //         },
// //         body: data,
// //       });

// //       const result = await response.json();

// //       if (!response.ok) {
// //         throw new Error(result.message || "Failed to create department");
// //       }

// //       alert("Department created successfully!");

// //       setFormData({
// //         name: "",
// //         status: "ACTIVE",
// //       });

// //       setImage(null);
// //     } catch (error) {
// //       alert(error.message);
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   return (
// //     <form onSubmit={handleSubmit}>
// //       <label>Department Name</label>
// //       <input
// //         type="text"
// //         name="name"
// //         value={formData.name}
// //         onChange={handleChange}
// //         placeholder="Enter department name"
// //         required
// //       />

// //       <label>Department Image</label>
// //       <input
// //         type="file"
// //         accept="image/png,image/jpeg,image/webp"
// //         onChange={(e) => setImage(e.target.files[0] || null)}
// //       />

// //       <label>Department Status</label>
// //       <select name="status" value={formData.status} onChange={handleChange}>
// //         <option value="ACTIVE">Active</option>
// //         <option value="INACTIVE">Inactive</option>
// //       </select>

// //       <button type="submit" disabled={loading}>
// //         {loading ? "Saving..." : "Add Department"}
// //       </button>
// //     </form>
// //   );
// // }

// // export default AddDepartment;

// import { useState } from "react";
// import { Link } from "react-router-dom";
// import "./AdminDashboard.css";
// import applogo from "../assets/images/Study Smarter Not Harder.png";
// import moonico from "../assets/icons/moon-regular-full.svg";
// import sunico from "../assets/icons/sun-solid-full.svg";
// import homeico from "../assets/icons/home.svg";
// import bookico from "../assets/icons/book-open.svg";
// import fileico from "../assets/icons/file.svg";
// import departmentico from "../assets/icons/department.svg";
// import questionico from "../assets/icons/question.svg";
// import plus from "../assets/icons/pus-icon.svg";
// import { API_BASE_URL } from "../config/api";

// const initialDepartments = [
//   {
//     id: 1,
//     name: "Computing",
//     programs: ["Software Engineering", "Information Technology"],
//   },
//   {
//     id: 2,
//     name: "Electrical Engineering",
//     programs: ["Power Engineering", "Electronics"],
//   },
// ];

// const initialCourses = [
//   {
//     id: 1,
//     department: "Computing",
//     program: "Software Engineering",
//     semester: "First Semester",
//     name: "Object-Oriented Programming",
//     code: "OOP101",
//   },
//   {
//     id: 2,
//     department: "Computing",
//     program: "Software Engineering",
//     semester: "First Semester",
//     name: "Database Systems",
//     code: "DB102",
//   },
// ];

// const initialResources = [
//   {
//     id: 1,
//     course: "Object-Oriented Programming",
//     title: "Introduction to OOP",
//     type: "PDF",
//     fileName: "oop-introduction.pdf",
//   },
//   {
//     id: 2,
//     course: "Database Systems",
//     title: "Database Short Notes",
//     type: "Short Notes",
//     fileName: "—",
//   },
// ];

// const initialQuestions = [
//   {
//     id: 1,
//     course: "Object-Oriented Programming",
//     question: "What is encapsulation?",
//     answer:
//       "Encapsulation bundles data and methods and controls access to an object's state.",
//   },
// ];
// function AdminDashboard() {
//   const [darkMode, setDarkMode] = useState(false);
//   const [activeSection, setActiveSection] = useState("Overview");
//   const [departments, setDepartments] = useState(initialDepartments);
//   const [courses, setCourses] = useState(initialCourses);
//   const [resources, setResources] = useState(initialResources);
//   const [questions, setQuestions] = useState(initialQuestions);
//   const [notice, setNotice] = useState("");

//   const [departmentName] = useState("");
//   const [programName, setProgramName] = useState("");
//   const [selectedDepartment, setSelectedDepartment] = useState("Computing");

//   const [courseName, setCourseName] = useState("");
//   const [courseCode, setCourseCode] = useState("");
//   const [courseProgram, setCourseProgram] = useState("Software Engineering");
//   const [semester, setSemester] = useState("First Semester");

//   const [resourceCourse, setResourceCourse] = useState(
//     "Object-Oriented Programming",
//   );
//   const [resourceTitle, setResourceTitle] = useState("");
//   const [resourceType, setResourceType] = useState("PDF");
//   const [resourceFile, setResourceFile] = useState(null);

//   const [questionCourse, setQuestionCourse] = useState(
//     "Object-Oriented Programming",
//   );
//   const [questionText, setQuestionText] = useState("");
//   const [answerText, setAnswerText] = useState("");

//   const sections = [
//     { name: "Overview", icon: homeico },
//     { name: "Departments", icon: departmentico },
//     { name: "Courses", icon: bookico },
//     { name: "Materials & Notes", icon: fileico },
//     { name: "Questions", icon: questionico },
//   ];

//   const allPrograms = departments.flatMap((department) =>
//     department.programs.map((program) => ({
//       name: program,
//       department: department.name,
//     })),
//   );

//   function showNotice(message) {
//     setNotice(message);
//     window.setTimeout(() => setNotice(""), 3000);
//   }
//   //💠💠💠💠💠💠💠💠💠💠💠💠
//   const [formData, setFormData] = useState({
//     name: "",
//     status: "ACTIVE",
//   });

//   const [image, setImage] = useState(null);
//   const [loading, setLoading] = useState(false);

//   const handleChange = (e) => {
//     setFormData({
//       ...formData,
//       [e.target.name]: e.target.value,
//     });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     const data = new FormData();

//     data.append("name", formData.name);
//     data.append("status", formData.status);

//     if (image) {
//       data.append("image", image);
//     }

//     try {
//       setLoading(true);

//       const token = localStorage.getItem("token");

//       const response = await fetch(`${API_BASE_URL}/departments`, {
//         method: "POST",
//         headers: {
//           Authorization: `Bearer ${token}`,
//         },
//         body: data,
//       });

//       const result = await response.json();

//       if (!response.ok) {
//         throw new Error(result.message || "Failed to create department");
//       }

//       alert("Department created successfully!");

//       setFormData({
//         name: "",
//         status: "ACTIVE",
//       });

//       setImage(null);
//     } catch (error) {
//       alert(error.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   function addCourse(event) {
//     event.preventDefault();

//     if (!courseName.trim() || !courseCode.trim()) return;

//     setCourses((current) => [
//       ...current,
//       {
//         id: Date.now(),
//         department: selectedDepartment,
//         program: courseProgram,
//         semester,
//         name: courseName.trim(),
//         code: courseCode.trim(),
//       },
//     ]);

//     setCourseName("");
//     setCourseCode("");
//     showNotice("Course added.");
//   }

//   function addResource(event) {
//     event.preventDefault();

//     if (!resourceTitle.trim()) return;

//     setResources((current) => [
//       ...current,
//       {
//         id: Date.now(),
//         course: resourceCourse,
//         title: resourceTitle.trim(),
//         type: resourceType,
//         fileName:
//           resourceType === "PDF"
//             ? resourceFile?.name || "No file selected"
//             : "—",
//       },
//     ]);

//     setResourceTitle("");
//     setResourceFile(null);
//     event.currentTarget.reset();
//     showNotice("Resource added to the list.");
//   }

//   function addQuestion(event) {
//     event.preventDefault();

//     if (!questionText.trim() || !answerText.trim()) return;

//     setQuestions((current) => [
//       ...current,
//       {
//         id: Date.now(),
//         course: questionCourse,
//         question: questionText.trim(),
//         answer: answerText.trim(),
//       },
//     ]);

//     setQuestionText("");
//     setAnswerText("");
//     showNotice("Practice question added.");
//   }

//   function deleteItem(section, id) {
//     const config = {
//       Departments: [departments, setDepartments],
//       Courses: [courses, setCourses],
//       "Materials & Notes": [resources, setResources],
//       Questions: [questions, setQuestions],
//     };

//     const entry = config[section];
//     if (!entry) return;

//     entry[1](entry[0].filter((item) => item.id !== id));
//     showNotice("Item removed from this demo.");
//   }

//   return (
//     <div className={`admin-layout ${darkMode ? "dark-mode" : "light-mode"}`}>
//       <aside className="admin-sidebar">
//         <Link to="/" className="admin-brand">
//           <img className="admin-brand-icon" src={applogo} />
//           <span>
//             UniExam<small>ADMIN PANEL</small>
//           </span>
//         </Link>

//         <p className="admin-nav-label">WORKSPACE</p>

//         <nav className="admin-nav">
//           {sections.map((section) => (
//             <button
//               key={section.name}
//               className={
//                 activeSection === section.name
//                   ? "admin-nav-item active"
//                   : "admin-nav-item"
//               }
//               onClick={() => setActiveSection(section.name)}
//             >
//               <span className="admin-nav-icon">
//                 <img src={section.icon} alt="sidebar icons" />
//               </span>
//               {section.name}
//             </button>
//           ))}
//         </nav>

//         <div className="admin-sidebar-bottom">
//           <div className="sidebar-footer admin-nav-item">
//             <div>
//               {" "}
//               <span className="admin-avatar">A</span>
//             </div>
//             <div>
//               <strong>Administrator</strong>
//               <small>Content management</small>
//             </div>
//           </div>
//           <div className="admin-nav-item">
//             <span>-&gt;Logout</span>
//           </div>
//         </div>
//       </aside>

//       <main className="admin-main">
//         <header className="admin-topbar">
//           <div>
//             <p className="admin-breadcrumb">UniExam / Admin</p>
//             <h1>{activeSection}</h1>
//           </div>
//           <div className="top-buttons">
//             <div>
//               <button
//                 type="button"
//                 className="theme-toggle"
//                 onClick={() => setDarkMode((current) => !current)}
//                 aria-label={
//                   darkMode ? "Switch to light mode" : "Switch to dark mode"
//                 }
//               >
//                 <img className="darkmode" src={darkMode ? sunico : moonico} />
//               </button>
//             </div>

//             <div>
//               <Link to="/naturalHome" className="admin-home-link">
//                 View Users Page
//               </Link>
//             </div>
//           </div>
//         </header>

//         {notice && <div className="admin-notice">{notice}</div>}

//         {activeSection === "Overview" && (
//           <>
//             <section className="admin-welcome">
//               <div>
//                 <p>CONTENT MANAGEMENT</p>
//                 <h2>Manage your learning platform</h2>
//                 <span>
//                   Organize academic content for students in one place.
//                 </span>
//               </div>
//             </section>

//             <section className="admin-stat-grid">
//               {[
//                 {
//                   label: "Departments",
//                   count: departments.length,
//                   icon: homeico,
//                 },
//                 {
//                   label: "Programs",
//                   count: allPrograms.length,
//                   icon: departmentico,
//                 },
//                 { label: "Courses", count: courses.length, icon: bookico },
//                 { label: "Resources", count: resources.length, icon: fileico },
//                 {
//                   label: "Questions",
//                   count: questions.length,
//                   icon: questionico,
//                 },
//               ].map((stat) => (
//                 <article
//                   className="admin-stat-card stat-card-flex"
//                   key={stat.label}
//                 >
//                   <div className="admin-stat-icon">
//                     <img src={stat.icon} alt="icons of stat card" />
//                   </div>
//                   <div>
//                     <p>{stat.label}</p>
//                     <strong>{stat.count}</strong>
//                   </div>
//                 </article>
//               ))}
//             </section>

//             <section className="admin-panel">
//               <div className="admin-panel-heading">
//                 <div>
//                   <h2>Quick actions</h2>
//                   <p>Choose what you want to manage.</p>
//                 </div>
//               </div>

//               <div className="admin-quick-grid">
//                 {[
//                   ["Departments", "Add departments and programs", plus],
//                   ["Courses", "Create courses by semester", bookico],
//                   ["Materials & Notes", "Organize PDFs and notes", fileico],
//                   ["Questions", "Prepare practice questions", questionico],
//                 ].map(([name, description, icon]) => (
//                   <button
//                     className="admin-quick-card"
//                     key={name}
//                     onClick={() => setActiveSection(name)}
//                   >
//                     <div className="admin-quick-icons">
//                       <img src={icon} alt="icon images" />
//                     </div>
//                     <strong>{name}</strong>
//                     <small>{description}</small>
//                   </button>
//                 ))}
//               </div>
//             </section>
//           </>
//         )}

//         {activeSection === "Departments" && (
//           <>
//             <section className="admin-panel">
//               <h2>Add a department or program</h2>
//               <p className="admin-muted">
//                 Add a new department with its first program, or add a program to
//                 an existing department.
//               </p>

//               <form className="admin-form" onSubmit={handleSubmit}>
//                 <label>
//                   Department Name
//                   <input
//                     value={departmentName}
//                     //onChange={(event) => setDepartmentName(event.target.value)}
//                     onChange={handleChange}
//                     placeholder="e.g. Computing"
//                     required
//                   />
//                 </label>
//                 <label>
//                   Program name
//                   <input
//                     value={programName}
//                     onChange={(event) => setProgramName(event.target.value)}
//                     placeholder="e.g. Software Engineering"
//                     required
//                   />
//                 </label>

//                 <label>
//                   Background Image
//                   <input
//                     type="file"
//                     accept="image/png,image/jpeg,image/webp,image/jpg"
//                     value={programName}
//                     onChange={(event) =>
//                       setImage(event.target.files[0] || null)
//                     }
//                     placeholder="e.g. image of a department"
//                     required
//                   />
//                 </label>

//                 <label htmlFor="status">
//                   Department Status
//                   <select
//                     id="status"
//                     name="status"
//                     value={formData.status}
//                     onChange={handleChange}
//                     required
//                   >
//                     <option value="ACTIVE">Active</option>
//                     <option value="INACTIVE">Inactive</option>
//                   </select>
//                 </label>
//                 <button
//                   className="admin-primary-button"
//                   type="submit"
//                   disabled={loading}
//                 >
//                   {loading ? "saving...." : " Add Department"}
//                 </button>
//               </form>
//             </section>

//             <section className="admin-panel">
//               <h2>Departments and programs</h2>
//               {departments.map((department) => (
//                 <article className="admin-list-card" key={department.id}>
//                   <div>
//                     <strong>{department.name}</strong>
//                     <p>{department.programs.join(" · ")}</p>
//                   </div>
//                   <button
//                     className="admin-delete-button"
//                     onClick={() => deleteItem("Departments", department.id)}
//                   >
//                     Remove
//                   </button>
//                 </article>
//               ))}
//             </section>
//           </>
//         )}

//         {activeSection === "Courses" && (
//           <>
//             <section className="admin-panel">
//               <h2>Add a course</h2>
//               <form className="admin-form" onSubmit={addCourse}>
//                 <label>
//                   Department
//                   <select
//                     value={selectedDepartment}
//                     onChange={(event) => {
//                       const name = event.target.value;
//                       setSelectedDepartment(name);
//                       const item = departments.find((d) => d.name === name);
//                       setCourseProgram(item?.programs[0] || "");
//                     }}
//                   >
//                     {departments.map((item) => (
//                       <option key={item.id} value={item.name}>
//                         {item.name}
//                       </option>
//                     ))}
//                   </select>
//                 </label>

//                 <label>
//                   Program
//                   <select
//                     value={courseProgram}
//                     onChange={(event) => setCourseProgram(event.target.value)}
//                     required
//                   >
//                     {(
//                       departments.find((d) => d.name === selectedDepartment)
//                         ?.programs || []
//                     ).map((program) => (
//                       <option key={program} value={program}>
//                         {program}
//                       </option>
//                     ))}
//                   </select>
//                 </label>

//                 <label>
//                   Semester
//                   <select
//                     value={semester}
//                     onChange={(event) => setSemester(event.target.value)}
//                   >
//                     <option>First Semester</option>
//                     <option>Second Semester</option>
//                   </select>
//                 </label>

//                 <label>
//                   Course name
//                   <input
//                     value={courseName}
//                     onChange={(event) => setCourseName(event.target.value)}
//                     placeholder="e.g. Database Systems"
//                     required
//                   />
//                 </label>

//                 <label>
//                   Course code
//                   <input
//                     value={courseCode}
//                     onChange={(event) => setCourseCode(event.target.value)}
//                     placeholder="e.g. DB102"
//                     required
//                   />
//                 </label>

//                 <button className="admin-primary-button">Add Course</button>
//               </form>
//             </section>

//             <section className="admin-panel">
//               <h2>Course list</h2>
//               {courses.map((course) => (
//                 <article className="admin-list-card" key={course.id}>
//                   <div>
//                     <strong>{course.name}</strong>
//                     <p>
//                       {course.code} · {course.program} · {course.semester}
//                     </p>
//                   </div>
//                   <button
//                     className="admin-delete-button"
//                     onClick={() => deleteItem("Courses", course.id)}
//                   >
//                     Remove
//                   </button>
//                 </article>
//               ))}
//             </section>
//           </>
//         )}

//         {activeSection === "Materials & Notes" && (
//           <>
//             <section className="admin-panel">
//               <h2>Add learning material</h2>
//               <p className="admin-muted">
//                 Choose a course and add a PDF reference or short note.
//               </p>
//               <form className="admin-form" onSubmit={addResource}>
//                 <label>
//                   Course
//                   <select
//                     value={resourceCourse}
//                     onChange={(event) => setResourceCourse(event.target.value)}
//                     required
//                   >
//                     {courses.map((course) => (
//                       <option key={course.id} value={course.name}>
//                         {course.name}
//                       </option>
//                     ))}
//                   </select>
//                 </label>

//                 <label>
//                   Resource type
//                   <select
//                     value={resourceType}
//                     onChange={(event) => setResourceType(event.target.value)}
//                   >
//                     <option>PDF</option>
//                     <option>Short Notes</option>
//                   </select>
//                 </label>

//                 <label>
//                   Title
//                   <input
//                     value={resourceTitle}
//                     onChange={(event) => setResourceTitle(event.target.value)}
//                     placeholder="e.g. Chapter One Notes"
//                     required
//                   />
//                 </label>

//                 {resourceType === "PDF" ? (
//                   <label>
//                     Choose PDF file
//                     <input
//                       type="file"
//                       accept=".pdf,application/pdf"
//                       onChange={(event) =>
//                         setResourceFile(event.target.files?.[0] || null)
//                       }
//                     />
//                   </label>
//                 ) : (
//                   <p className="admin-muted">
//                     Short-note text editing and saving will be added in the next
//                     iteration.
//                   </p>
//                 )}

//                 <button className="admin-primary-button">Add Resource</button>
//               </form>
//             </section>

//             <section className="admin-panel">
//               <h2>Learning resources</h2>
//               {resources.map((resource) => (
//                 <article className="admin-list-card" key={resource.id}>
//                   <div>
//                     <strong>{resource.title}</strong>
//                     <p>
//                       {resource.course} · {resource.type} · {resource.fileName}
//                     </p>
//                   </div>
//                   <button
//                     className="admin-delete-button"
//                     onClick={() => deleteItem("Materials & Notes", resource.id)}
//                   >
//                     Remove
//                   </button>
//                 </article>
//               ))}
//             </section>
//           </>
//         )}

//         {activeSection === "Questions" && (
//           <>
//             <section className="admin-panel">
//               <h2>Add a practice question</h2>
//               <form className="admin-form" onSubmit={addQuestion}>
//                 <label>
//                   Course
//                   <select
//                     value={questionCourse}
//                     onChange={(event) => setQuestionCourse(event.target.value)}
//                     required
//                   >
//                     {courses.map((course) => (
//                       <option key={course.id} value={course.name}>
//                         {course.name}
//                       </option>
//                     ))}
//                   </select>
//                 </label>

//                 <label>
//                   Question
//                   <textarea
//                     value={questionText}
//                     onChange={(event) => setQuestionText(event.target.value)}
//                     placeholder="Write the question..."
//                     rows="3"
//                     required
//                   />
//                 </label>

//                 <label>
//                   Answer or explanation
//                   <textarea
//                     value={answerText}
//                     onChange={(event) => setAnswerText(event.target.value)}
//                     placeholder="Write the correct answer..."
//                     rows="4"
//                     required
//                   />
//                 </label>

//                 <button className="admin-primary-button">Add Question</button>
//               </form>
//             </section>

//             <section className="admin-panel">
//               <h2>Practice questions</h2>
//               {questions.map((question) => (
//                 <article className="admin-list-card" key={question.id}>
//                   <div>
//                     <strong>{question.question}</strong>
//                     <p>
//                       {question.course} · {question.answer}
//                     </p>
//                   </div>
//                   <button
//                     className="admin-delete-button"
//                     onClick={() => deleteItem("Questions", question.id)}
//                   >
//                     Remove
//                   </button>
//                 </article>
//               ))}
//             </section>
//           </>
//         )}
//       </main>
//     </div>
//   );
// }

// export default AdminDashboard;

// {
//   activeSection === "Materials &Notes" && (
//     <section className="materials-section">
//       <div className="materials-heading">
//         <div>
//           <h2>Learning Materials</h2>
//           <p>Upload and manage course learning materials.</p>
//         </div>

//         <span className="materials-count">{materials.length} Materials</span>
//       </div>

//       {/* UPLOAD FORM */}
//       <div className="materials-card">
//         <h3>Upload New Material</h3>

//         <form onSubmit={handleCreateMaterial}>
//           <div className="materials-form-grid">
//             <div className="materials-field">
//               <label>Department *</label>

//               <select
//                 name="departmentId"
//                 value={materialForm.departmentId}
//                 onChange={handleMaterialChange}
//                 required
//               >
//                 <option value="">Select Department</option>

//                 {departments.map((department) => (
//                   <option key={department.id} value={department.id}>
//                     {department.name}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="materials-field">
//               <label>Program *</label>

//               <select
//                 name="programId"
//                 value={materialForm.programId}
//                 onChange={handleMaterialChange}
//                 disabled={!materialForm.departmentId}
//                 required
//               >
//                 <option value="">Select Program</option>

//                 {materialPrograms.map((program) => (
//                   <option key={program.id} value={program.id}>
//                     {program.name}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="materials-field">
//               <label>Course *</label>

//               <select
//                 name="courseId"
//                 value={materialForm.courseId}
//                 onChange={handleMaterialChange}
//                 disabled={!materialForm.programId}
//                 required
//               >
//                 <option value="">Select Course</option>

//                 {materialCourses.map((item) => (
//                   <option key={item.course.id} value={item.course.id}>
//                     {item.course.title} ({item.course.code})
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="materials-field">
//               <label>Topic (Optional)</label>

//               <select
//                 name="topicId"
//                 value={materialForm.topicId}
//                 onChange={handleMaterialChange}
//                 disabled={!materialForm.courseId}
//               >
//                 <option value="">General Course Material</option>

//                 {topics.map((topic) => (
//                   <option key={topic.id} value={topic.id}>
//                     {topic.title}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div className="materials-field materials-full-width">
//               <label>Material Title *</label>

//               <input
//                 type="text"
//                 name="title"
//                 value={materialForm.title}
//                 onChange={handleMaterialChange}
//                 placeholder="Enter material title"
//                 maxLength={150}
//                 required
//               />
//             </div>

//             <div className="materials-field materials-full-width">
//               <label>PDF File * (Maximum 20 MB)</label>

//               <input
//                 id="material-file"
//                 type="file"
//                 name="file"
//                 accept=".pdf,application/pdf"
//                 onChange={handleMaterialChange}
//                 required
//               />

//               {materialForm.file && (
//                 <small>Selected file: {materialForm.file.name}</small>
//               )}
//             </div>
//           </div>

//           {materialsError && (
//             <p className="materials-error">{materialsError}</p>
//           )}

//           {materialsMessage && (
//             <p className="materials-success">{materialsMessage}</p>
//           )}

//           <button
//             type="submit"
//             className="materials-submit"
//             disabled={savingMaterial}
//           >
//             {savingMaterial ? "Uploading..." : "Upload Material"}
//           </button>
//         </form>
//       </div>

//       {/* MATERIALS TABLE */}
//       <div className="materials-card">
//         <div className="materials-table-heading">
//           <h3>Uploaded Materials</h3>

//           <button
//             type="button"
//             onClick={loadMaterials}
//             disabled={loadingMaterials}
//           >
//             {loadingMaterials ? "Refreshing..." : "Refresh"}
//           </button>
//         </div>

//         {loadingMaterials ? (
//           <p>Loading materials...</p>
//         ) : materials.length === 0 ? (
//           <p>No materials have been uploaded yet.</p>
//         ) : (
//           <div className="materials-table-wrapper">
//             <table className="materials-table">
//               <thead>
//                 <tr>
//                   <th>Title</th>
//                   <th>Course</th>
//                   <th>Topic</th>
//                   <th>File</th>
//                   <th>Uploaded</th>
//                   <th>Actions</th>
//                 </tr>
//               </thead>

//               <tbody>
//                 {materials.map((material) => (
//                   <tr key={material.id}>
//                     <td>
//                       {editingMaterialId === material.id ? (
//                         <form
//                           onSubmit={handleUpdateMaterial}
//                           className="materials-edit-form"
//                         >
//                           <input
//                             type="text"
//                             value={editMaterialForm.title}
//                             onChange={(event) =>
//                               setEditMaterialForm((previous) => ({
//                                 ...previous,
//                                 title: event.target.value,
//                               }))
//                             }
//                             maxLength={150}
//                             required
//                           />

//                           <select
//                             value={editMaterialForm.topicId}
//                             onChange={(event) =>
//                               setEditMaterialForm((previous) => ({
//                                 ...previous,
//                                 topicId: event.target.value,
//                               }))
//                             }
//                           >
//                             <option value="">General Course Material</option>

//                             {editTopics.map((topic) => (
//                               <option key={topic.id} value={topic.id}>
//                                 {topic.title}
//                               </option>
//                             ))}
//                           </select>

//                           <button type="submit" disabled={updatingMaterial}>
//                             {updatingMaterial ? "Saving..." : "Save"}
//                           </button>

//                           <button
//                             type="button"
//                             onClick={() => {
//                               setEditingMaterialId(null);
//                               setEditTopics([]);
//                             }}
//                           >
//                             Cancel
//                           </button>
//                         </form>
//                       ) : (
//                         material.title
//                       )}
//                     </td>

//                     <td>{material.course?.title || "—"}</td>

//                     <td>{material.topic?.title || "General"}</td>

//                     <td>
//                       <a
//                         href={material.fileUrl}
//                         target="_blank"
//                         rel="noopener noreferrer"
//                       >
//                         View PDF
//                       </a>
//                     </td>

//                     <td>
//                       {new Date(material.createdAt).toLocaleDateString()}
//                     </td>

//                     <td>
//                       {editingMaterialId !== material.id && (
//                         <div className="materials-actions">
//                           <button
//                             type="button"
//                             onClick={() => handleEditMaterial(material)}
//                           >
//                             Edit
//                           </button>

//                           <button
//                             type="button"
//                             onClick={() => handleDeleteMaterial(material.id)}
//                             disabled={deletingMaterialId === material.id}
//                           >
//                             {deletingMaterialId === material.id
//                               ? "Deleting..."
//                               : "Delete"}
//                           </button>
//                         </div>
//                       )}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </div>
//     </section>
//   );
// }

// import { useRef, useState } from "react";
// import { Link, useNavigate, useParams } from "react-router-dom";
// import "./departmentPage.css";
// import applogo from "../assets/images/Study Smarter Not Harder.png";
// import software from "../assets/images/softwareimage.jpg";
// import electrical from "../assets/images/elecimg.jpg";
// import logistics from "../assets/images/logisticsimage.jpg";
// import economis from "../assets/images/Economicimage.jpg";
// import camera from "../assets/icons/camera-regular-full.svg";

// const depts = {
//   computing: {
//     name: "Computing",
//     description: "Explore computing fields and prepare for your exams.",
//     image: software,
//     programs: [
//       { name: "Software Engineering", icon: "SE", description: "Programming, software design and development." },
//       { name: "Information Technology", icon: "IT", description: "Networks, systems and IT infrastructure." },
//       { name: "Computer Science", icon: "CS", description: "Algorithms, computation and theory." },
//     ],
//   },
//   electrical: {
//     name: "Electrical Eng.",
//     description: "Explore electrical engineering fields and study resources.",
//     image: electrical,
//     programs: [
//       { name: "Power Engineering", icon: "🔌", description: "Power systems and electrical machines." },
//       { name: "Electronics", icon: "🔋", description: "Electronic circuits and devices." },
//       { name: "Communication Engineering", icon: "📡", description: "Signals and communication systems." },
//     ],
//   },

//   economics: {
//     name: "Economics",
//     description: "Explore electrical engineering fields and study resources.",
//     image: economis,
//     programs: [
//       { name: "Power Engineering", icon: "🔌", description: "Power systems and electrical machines." },
//       { name: "Electronics", icon: "🔋", description: "Electronic circuits and devices." },
//       { name: "Communication Engineering", icon: "📡", description: "Signals and communication systems." },
//     ],
//   },
//   logistics: {
//     name: "Logistics",
//     description: "Explore electrical engineering fields and study resources.",
//     image: logistics,
//     programs: [
//       { name: "Power Engineering", icon: "🔌", description: "Power systems and electrical machines." },
//       { name: "Electronics", icon: "🔋", description: "Electronic circuits and devices." },
//       { name: "Communication Engineering", icon: "📡", description: "Signals and communication systems." },
//     ],
//   },
// };

// function DepartmentPage() {
//   const { departmentSlug } = useParams();
//   const navigate = useNavigate();
//   const fileInputRef = useRef(null);
//   const [search] = useState("");
//   const [setShowSettings] = useState(false);
//   const [selectedImage, setSelectedImage] = useState(null);
//   const [message, setMessage] = useState("");

//   const department = depts[departmentSlug];

//   if (!department) {
//     return (
//       <main className="department-not-found">
//         <h1>Department not found</h1>
//         <p>Please choose a department from the home page.</p>
//         <Link to="/naturalHome">Back to departments</Link>
//       </main>
//     );
//   }

//   const filteredPrograms = department.programs.filter((program) =>
//     program.name.toLowerCase().includes(search.toLowerCase())
//   );

//   const handleImage = (event) => {
//     const file = event.target.files?.[0];
//     if (!file) return;

//     if (!file.type.startsWith("image/")) {
//       setMessage("Please select an image file.");
//       return;
//     }

//     if (file.size > 10 * 1024 * 1024) {
//       setMessage("Please choose an image smaller than 10 MB.");
//       return;
//     }

//     setSelectedImage(URL.createObjectURL(file));
//     setMessage("Image selected. Connect your question-solving backend to analyze it.");
//     event.target.value = "";
//   };

//   const openProgram = (program) => {
//     navigate(
//       `/department/${departmentSlug}/program/${encodeURIComponent(program.name)}`
//     );
//   };

//   return (
//     <div className="department-layout">
//       <aside className="department-sidebar">
//         <Link to="/naturalHome" className="department-brand">
//           <img className="department-brand-icon" src={applogo} />
//           <span>UniExam</span>
//         </Link>

//         <p className="sidebar-label">WORKSPACE</p>

//         <Link to="/naturalHome" className="sidebar-link">
//           <span>⌂</span> Dashboard
//         </Link>

//         <div className="sidebar-link active">
//           <span>{department.icon}</span> {department.name}
//         </div>

//         <button
//           className="sidebar-link sidebar-button"
//           onClick={() => setShowSettings(true)}
//         >
//           <span>⚙</span> Settings
//         </button>

//         <div className="sidebar-bottom">
//           <div className="sidebar-avatar">S</div>
//           <div>
//             <strong>Student</strong>
//             <p>Exam preparation</p>
//           </div>
//         </div>
//       </aside>

//       <main className="department-main">

//         <section className="department-welcome"
//           style=
//           {{ backgroundImage: `url("${department.image}")` }} >

//         </section>
//         <p className="department-breadcrumb">
//           Shcool of {department.name}
//         </p>
//         <section className="program-section">
//           <div className="section-heading">
//             <div>
//               <h2>Choose your program</h2>
//               <p>Select a field to explore its courses.</p>
//             </div>
//             <span className="program-count">
//               {filteredPrograms.length} programs
//             </span>
//           </div>

//           <div className="program-grid">
//             {filteredPrograms.map((program) => (
//               <button
//                 key={program.name}
//                 className="program-card"
//                 onClick={() => openProgram(program)}
//               >
//                 <span className="program-icon">{program.icon}</span>
//                 <span className="program-card-title">{program.name}</span>
//                 <span className="program-card-description">
//                   {program.description}
//                 </span>
//                 <span className="program-card-action">Explore program →</span>
//               </button>
//             ))}
//           </div>

//           {filteredPrograms.length === 0 && (
//             <p className="empty-search">No programs match your search.</p>
//           )}
//         </section>

//         <section className="question-upload">
//           <div>
//             <span className="section-eyebrow">NEED HELP WITH A QUESTION?</span>
//             <h2>Bring your exam question</h2>
//             <p>Take a photo or upload an image of a question to get started.</p>
//           </div>

//           <input
//             ref={fileInputRef}
//             className="visually-hidden"
//             type="file"
//             accept="image/*"
//             capture="environment"
//             onChange={handleImage}
//           />

//           <div className="upload-actions">
//             <button
//               className="primary-button"
//               onClick={() => fileInputRef.current?.click()}
//             >
//               <img src={camera} />Scan Qestion
//             </button>
//             <button
//               className="secondary-button"
//               onClick={() => fileInputRef.current?.click()}
//             >
//               ↑ Upload image
//             </button>
//           </div>

//           {message && <p className="upload-message">{message}</p>}

//           {selectedImage && (
//             <div className="image-preview">
//               <img src={selectedImage} alt="Selected exam question" />
//               <button
//                 className="secondary-button"
//                 onClick={() => {
//                   URL.revokeObjectURL(selectedImage);
//                   setSelectedImage(null);
//                   setMessage("");
//                 }}
//               >
//                 Remove image
//               </button>
//             </div>
//           )}
//         </section>
//       </main>
//     </div>
//   );
// }

// export default DepartmentPage;
