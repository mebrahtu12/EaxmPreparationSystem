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
import { getCourses, createCourse } from "../services/courseService";
import { getAcademicYears } from "../services/academicYearService";
import {
  getDepartments,
  createDepartment,
  deleteDepartment,
} from "../services/departmentService";
import {
  getMaterials,
  createMaterial,
  updateMaterial,
  deleteMaterial,
} from "../services/materialsService";
import { getTopicsByCourse } from "../services/topicService";
import { getAllQuestions } from "../services/questionService";
import QuestionsSection from "../components/QuestionsSection";

function AdminDashboard() {
  // GENERAL DASHBOARD STATE
  // -------------------------------------------------
  const [darkMode, setDarkMode] = useState(false);
  const [activeSection, setActiveSection] = useState("Overview");
  const [notice, setNotice] = useState("");

  // DATABASE DATA
  // -------------------------------------------------
  const [departments, setDepartments] = useState([]);
  const [programs, setPrograms] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);

  // LOADING AND ERROR STATES
  // --------------------------------------------------
  const [loading, setLoading] = useState(true);
  const [savingDepartment, setSavingDepartment] = useState(false);
  const [savingProgram, setSavingProgram] = useState(false);
  const [error, setError] = useState("");
  const [savingCourse, setSavingCourse] = useState(false);
  const [courseSearch, setCourseSearch] = useState("");
  const [courses, setCourses] = useState([]);

  // SEARCH
  // --------------------------------------------------
  const [departmentSearch, setDepartmentSearch] = useState("");
  const filteredDepartments = departments.filter((department) =>
    department.name.toLowerCase().includes(departmentSearch.toLowerCase()),
  );
  const filteredCourses = courses.filter((item) => {
    const search = courseSearch.toLowerCase();

    return (
      item.course?.title?.toLowerCase().includes(search) ||
      item.course?.code?.toLowerCase().includes(search) ||
      item.program?.name?.toLowerCase().includes(search)
    );
  });

  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [isDeletingDepartment, setIsDeletingDepartment] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // DEPARTMENT FORM
  // --------------------------------------------------
  const [departmentForm, setDepartmentForm] = useState({
    name: "",
    status: "ACTIVE",
  });
  const [departmentImage, setDepartmentImage] = useState(null);
  const [imageInputKey, setImageInputKey] = useState(0);

  // PROGRAM FORM
  // ------------------------------ ------------------

  const [programName, setProgramName] = useState("");
  const [selectedDepartmentId, setSelectedDepartmentId] = useState("");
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
  const coursePrograms = programs.filter(
    (program) => program.departmentId === courseForm.departmentId,
  );

  // Materials and questions
  const [materials, setMaterials] = useState([]);
  const [topics, setTopics] = useState([]);

  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [materialsError, setMaterialsError] = useState("");
  const [materialsMessage, setMaterialsMessage] = useState("");
  const [questions, setQuestions] = useState([]);

  const [materialForm, setMaterialForm] = useState({
    departmentId: "",
    programId: "",
    courseId: "",
    topicId: "",
    title: "",
    file: null,
  });

  const [editingMaterialId, setEditingMaterialId] = useState(null);

  const [editMaterialForm, setEditMaterialForm] = useState({
    title: "",
    topicId: "",
  });

  const [editTopics, setEditTopics] = useState([]);
  const [updatingMaterial, setUpdatingMaterial] = useState(false);
  const [deletingMaterialId, setDeletingMaterialId] = useState(null);

  // SIDE BAR
  // --------------------------------------------------
  const sections = [
    { name: "Overview", icon: homeico },
    { name: "Departments", icon: departmentico },
    { name: "Courses", icon: bookico },
    { name: "Materials & Notes", icon: fileico },
    { id: "questions", name: "Questions", icon: questionico },
  ];

  // NOTIFICATION
  // --------------------------------------------------
  const loadAcademicData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [
        departmentResult,
        programResult,
        courseResult,
        materialResult,
        questionResult,
        academicYearResult,
      ] = await Promise.all([
        getDepartments(),
        getPrograms(),
        getCourses(),
        getMaterials(),
        getAllQuestions(),
        getAcademicYears(),
      ]);

      setDepartments(departmentResult.departments || []);
      setPrograms(programResult.programs || []);
      setCourses(courseResult.courses || []);
      setMaterials(materialResult.materials || []);
      setQuestions(questionResult.questions || []);
      setAcademicYears(academicYearResult.academicYears || []);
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

  const handleConfirmDelete = async (departmentId) => {
    if (!selectedDepartment || isDeletingDepartment) return;

    try {
      setIsDeletingDepartment(true);
      setDeleteError("");

      await deleteDepartment(departmentId);

      // Remove the department from the displayed list.
      setDepartments((previous) =>
        previous.filter((department) => department.id !== departmentId),
      );

      // Remove its programs from the displayed list.
      setPrograms((previous) =>
        previous.filter((program) => program.departmentId !== departmentId),
      );

      setSelectedDepartment(null);

      showNotice("Department deleted successfully.");
    } catch (error) {
      setDeleteError(error.message || "Unable to delete this department.");
      showNotice(error.message || "Unable to delete this department.");
    } finally {
      setIsDeletingDepartment(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadAcademicData();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadAcademicData]);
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
      data.append("stream", departmentForm.stream);

      if (departmentImage) {
        data.append("image", departmentImage);
      }

      await createDepartment(data);

      setDepartmentForm({
        name: "",
        status: "ACTIVE",
        stream: "NATURAL",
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

  const loadMaterials = useCallback(async () => {
    try {
      setLoadingMaterials(true);
      setMaterialsError("");

      const result = await getMaterials();

      setMaterials(result.materials || []);
    } catch (error) {
      setMaterialsError(error.message);
    } finally {
      setLoadingMaterials(false);
    }
  }, []);

  useEffect(() => {
    if (activeSection !== "materials") return;

    const timer = setTimeout(() => {
      loadMaterials();
    }, 0);

    return () => clearTimeout(timer);
  }, [activeSection, loadMaterials]);

  async function handleMaterialChange(event) {
    const { name, value, files } = event.target;

    // Handle file selection
    if (name === "file") {
      const file = files?.[0];

      if (!file) return;

      const allowedTypes = {
        ".pdf": "application/pdf",
        ".ppt": "application/vnd.ms-powerpoint",
        ".pptx":
          "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      };

      const extension = file.name
        .substring(file.name.lastIndexOf("."))
        .toLowerCase();

      if (!allowedTypes[extension] || file.type !== allowedTypes[extension]) {
        showNotice("Only PDF, PPT, and PPTX files are allowed.");
        event.target.value = "";
        return;
      }

      if (file.size > 20 * 1024 * 1024) {
        showNotice("File size must not exceed 20 MB.");
        event.target.value = "";
        return;
      }

      setMaterialsError("");

      setMaterialForm((previous) => ({
        ...previous,
        file,
      }));

      return;
    }

    // Handle other form fields
    setMaterialsError("");

    setMaterialForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (name === "departmentId") {
      setMaterialForm((previous) => ({
        ...previous,
        programId: "",
        courseId: "",
        topicId: "",
      }));

      setTopics([]);
    }

    if (name === "programId") {
      setMaterialForm((previous) => ({
        ...previous,
        courseId: "",
        topicId: "",
      }));

      setTopics([]);
    }

    if (name === "courseId") {
      setMaterialForm((previous) => ({
        ...previous,
        topicId: "",
      }));

      setTopics([]);

      if (value) {
        try {
          const result = await getTopicsByCourse(value);
          setTopics(result.topics || []);
        } catch (error) {
          setMaterialsError(error.message);
        }
      }
    }
  }

  async function handleCreateMaterial(event) {
    event.preventDefault();

    if (
      !materialForm.departmentId ||
      !materialForm.programId ||
      !materialForm.courseId ||
      !materialForm.title.trim() ||
      !materialForm.file
    ) {
      setMaterialsError("Please complete all required fields.");
      return;
    }

    try {
      setSavingMaterial(true);
      setMaterialsError("");
      setMaterialsMessage("");

      await createMaterial({
        courseId: materialForm.courseId,
        topicId: materialForm.topicId || null,
        title: materialForm.title.trim(),
        file: materialForm.file,
      });

      setMaterialForm({
        departmentId: "",
        programId: "",
        courseId: "",
        topicId: "",
        title: "",
        file: null,
      });

      setTopics([]);

      const fileInput = document.getElementById("material-file");

      if (fileInput) {
        fileInput.value = "";
      }

      setMaterialsMessage("Material uploaded successfully.");

      await loadMaterials();
    } catch (error) {
      setMaterialsError(error.message);
    } finally {
      setSavingMaterial(false);
    }
  }

  async function handleEditMaterial(material) {
    setEditingMaterialId(material.id);

    setEditMaterialForm({
      title: material.title,
      topicId: material.topicId || "",
    });

    try {
      const result = await getTopicsByCourse(material.courseId);
      setEditTopics(result.topics || []);
    } catch (error) {
      setMaterialsError(error.message);
      setEditTopics([]);
    }
  }

  async function handleUpdateMaterial(event) {
    event.preventDefault();

    if (!editMaterialForm.title.trim()) {
      setMaterialsError("Material title is required.");
      return;
    }

    try {
      setUpdatingMaterial(true);
      setMaterialsError("");

      await updateMaterial(editingMaterialId, {
        title: editMaterialForm.title.trim(),
        topicId: editMaterialForm.topicId || null,
      });

      setEditingMaterialId(null);
      setEditTopics([]);

      setMaterialsMessage("Material updated successfully.");

      await loadMaterials();
    } catch (error) {
      setMaterialsError(error.message);
    } finally {
      setUpdatingMaterial(false);
    }
  }

  async function handleDeleteMaterial(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this material?",
    );

    if (!confirmed) return;

    try {
      setDeletingMaterialId(id);
      setMaterialsError("");

      await deleteMaterial(id);

      setMaterialsMessage("Material deleted successfully.");

      await loadMaterials();
    } catch (error) {
      setMaterialsError(error.message);
    } finally {
      setDeletingMaterialId(null);
    }
  }

  // Programs belonging to the selected department
  const materialPrograms = programs.filter(
    (program) => program.departmentId === materialForm.departmentId,
  );

  // Courses belonging to the selected program
  const materialCourses = courses
    .filter(
      (item) =>
        item.program?.id === materialForm.programId ||
        item.programId === materialForm.programId,
    )
    .filter(
      (item, index, array) =>
        array.findIndex(
          (candidate) => candidate.course?.id === item.course?.id,
        ) === index,
    );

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
                <img src={section.icon} alt="icon of side bar" />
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
                  alt="dark mode toggle icons"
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
                  count: materials.length,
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

                <label htmlFor="department-status">
                  Stream
                  <select
                    id="department-status"
                    name="stream"
                    value={departmentForm.status}
                    onChange={handleDepartmentChange}
                    required
                  >
                    <option value="NATURAL">NATURAL</option>
                    <option value="SOCIAL">SOCIAL</option>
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
                    {[...departments]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((department) => (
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
          </>
        )}
        {/* COURSES */}
        {activeSection === "Courses" && (
          <section className="admin-panel">
            {/* ADD COURSE */}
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
                    {[...departments]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((department) => (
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

                    {[...coursePrograms]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((program) => (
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

            {/* COURSE RECORDS */}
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
          </section>
        )}

        {/* MATERIALS */}
        {activeSection === "Materials & Notes" && (
          <section className="materials-section">
            {/* UPLOAD FORM */}
            <div className="materials-card">
              <h3>Upload New Material</h3>

              <form onSubmit={handleCreateMaterial}>
                <div className="materials-form-grid">
                  <div className="materials-field">
                    <label>
                      Department <span className="star_color">*</span>
                    </label>

                    <select
                      name="departmentId"
                      value={materialForm.departmentId}
                      onChange={handleMaterialChange}
                      required
                    >
                      <option value="">Select Department</option>

                      {departments.map((department) => (
                        <option key={department.id} value={department.id}>
                          {department.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="materials-field">
                    <label>
                      Program <span className="star_color">*</span>
                    </label>

                    <select
                      name="programId"
                      value={materialForm.programId}
                      onChange={handleMaterialChange}
                      disabled={!materialForm.departmentId}
                      required
                    >
                      <option value="">Select Program</option>

                      {materialPrograms.map((program) => (
                        <option key={program.id} value={program.id}>
                          {program.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="materials-field">
                    <label>
                      Course <span className="star_color">*</span>
                    </label>

                    <select
                      name="courseId"
                      value={materialForm.courseId}
                      onChange={handleMaterialChange}
                      disabled={!materialForm.programId}
                      required
                    >
                      <option value="">Select Course</option>

                      {materialCourses.map((item) => (
                        <option key={item.course.id} value={item.course.id}>
                          {item.course.title} ({item.course.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="materials-field">
                    <label>Topic (Optional)</label>

                    <select
                      name="topicId"
                      value={materialForm.topicId}
                      onChange={handleMaterialChange}
                      disabled={!materialForm.courseId}
                    >
                      <option value="">General Course Material</option>

                      {topics.map((topic) => (
                        <option key={topic.id} value={topic.id}>
                          {topic.title}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="materials-field materials-full-width">
                    <label>
                      Material Title <span className="star_color">*</span>
                    </label>

                    <input
                      type="text"
                      name="title"
                      value={materialForm.title}
                      onChange={handleMaterialChange}
                      placeholder="Enter material title"
                      maxLength={150}
                      required
                    />
                  </div>

                  <div className="materials-field materials-full-width">
                    <label>
                      PDF File <span className="star_color">*</span>
                      (Maximum 20MB)
                    </label>

                    <input
                      id="material-file"
                      type="file"
                      name="file"
                      accept=".pdf,.ppt,.pptx,application/pdf,application/vnd.ms-powerpoint,
                      application/vnd.openxmlformats-officedocument.presentationml.presentation"
                      onChange={handleMaterialChange}
                      required
                    />

                    {materialForm.file && (
                      <small>Selected file: {materialForm.file.name}</small>
                    )}
                  </div>
                </div>

                {materialsError && (
                  <p className="materials-error">{materialsError}</p>
                )}

                {materialsMessage && (
                  <p className="materials-success">{materialsMessage}</p>
                )}

                <button
                  type="submit"
                  className="materials-submit"
                  disabled={savingMaterial}
                >
                  {savingMaterial ? "Uploading..." : "Upload Material"}
                </button>
              </form>
            </div>

            {/* MATERIALS TABLE */}
            <div className="materials-card">
              <div className="materials-table-heading">
                <div className="materials-heading">
                  <span className="materials-count">
                    {materials.length} Materials Uploaded
                  </span>
                </div>

                <button
                  type="button"
                  className="admin-primary-button"
                  onClick={loadMaterials}
                  disabled={loadingMaterials}
                >
                  {loadingMaterials ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              {loadingMaterials ? (
                <p>Loading materials...</p>
              ) : materials.length === 0 ? (
                <p>No materials have been uploaded yet.</p>
              ) : (
                <div className="materials-table-wrapper">
                  <table className="materials-table">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Course</th>
                        <th>Topic</th>
                        <th>File</th>
                        <th>Uploaded</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {materials.map((material) => (
                        <tr key={material.id}>
                          <td>
                            {editingMaterialId === material.id ? (
                              <form
                                onSubmit={handleUpdateMaterial}
                                className="materials-edit-form"
                              >
                                <input
                                  type="text"
                                  value={editMaterialForm.title}
                                  onChange={(event) =>
                                    setEditMaterialForm((previous) => ({
                                      ...previous,
                                      title: event.target.value,
                                    }))
                                  }
                                  maxLength={150}
                                  required
                                />

                                <select
                                  value={editMaterialForm.topicId}
                                  onChange={(event) =>
                                    setEditMaterialForm((previous) => ({
                                      ...previous,
                                      topicId: event.target.value,
                                    }))
                                  }
                                >
                                  <option value="">
                                    General Course Material
                                  </option>

                                  {editTopics.map((topic) => (
                                    <option key={topic.id} value={topic.id}>
                                      {topic.title}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="submit"
                                  disabled={updatingMaterial}
                                >
                                  {updatingMaterial ? "Saving..." : "Save"}
                                </button>

                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingMaterialId(null);
                                    setEditTopics([]);
                                  }}
                                >
                                  Cancel
                                </button>
                              </form>
                            ) : (
                              material.title
                            )}
                          </td>

                          <td>{material.course?.title || "—"}</td>

                          <td>{material.topic?.title || "General"}</td>

                          <td>
                            <a
                              href={material.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              View PDF
                            </a>
                          </td>

                          <td>
                            {new Date(material.createdAt).toLocaleDateString()}
                          </td>

                          <td>
                            {editingMaterialId !== material.id && (
                              <div className="materials-actions">
                                <button
                                  type="button"
                                  onClick={() => handleEditMaterial(material)}
                                >
                                  Edit
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteMaterial(material.id)
                                  }
                                  disabled={deletingMaterialId === material.id}
                                >
                                  {deletingMaterialId === material.id
                                    ? "Deleting..."
                                    : "Delete"}
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
        {/* Questions */}
        {activeSection === "Questions" && (
          <QuestionsSection
            departments={departments}
            programs={programs}
            courses={courses}
          />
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
