import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { API_BASE_URL } from "../config/api";
import "./ProgramStudyPage.css";
import {
  recordMaterialOpen,
  completeMaterial,
  undoMaterialCompletion,
  getMaterialProgress,
} from "../services/activityService";
// Reusable API request
async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("access_token");

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data?.message || "Unable to process request.");
  }

  return data;
}

// Handle API responses that return arrays inside objects
function getArray(data, property) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[property])) return data[property];
  return [];
}

function ProgramStudyPage() {
  const { departmentId, programName } = useParams();

  const decodedProgramName = decodeURIComponent(programName || "");

  const [program, setProgram] = useState(null);
  const [academicYears, setAcademicYears] = useState([]);
  const [courses, setCourses] = useState([]);

  const [materials, setMaterials] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [activeTab, setActiveTab] = useState("materials");
  const [selectedFile, setSelectedFile] = useState(null);

  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedSemester, setSelectedSemester] = useState("FIRST");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [loading, setLoading] = useState(true);
  const [resourceLoading, setResourceLoading] = useState(false);
  const [error, setError] = useState("");
  const [resourceError, setResourceError] = useState("");

  const [enrollments, setEnrollments] = useState([]);
  const [showEnrollmentPrompt, setShowEnrollmentPrompt] = useState(false);
  const [savingEnrollment, setSavingEnrollment] = useState(false);
  const [enrollmentError, setEnrollmentError] = useState("");
  const [materialProgress, setMaterialProgress] = useState([]);
  const [showAnswers, setShowAnswers] = useState({});

  // Fetch program and academic years
  useEffect(() => {
    let isMounted = true;

    async function loadStudyData() {
      try {
        setLoading(true);
        setError("");

        const [programsResponse, yearsResponse, enrollmentsResponse] =
          await Promise.all([
            apiRequest(`/programs/department/${departmentId}`),
            apiRequest("/academic-years"),
            apiRequest("/enrollments/my"),
          ]);

        if (!isMounted) return;

        setEnrollments(getArray(enrollmentsResponse, "enrollments"));

        if (!isMounted) return;
        const programs = getArray(programsResponse, "programs");

        const selectedProgram = programs.find(
          (item) =>
            item.name.toLowerCase() === decodedProgramName.toLowerCase(),
        );

        if (!selectedProgram) {
          throw new Error("Program not found.");
        }

        setProgram(selectedProgram);

        const years = getArray(yearsResponse, "academicYears").sort(
          (a, b) => (a.order ?? 0) - (b.order ?? 0),
        );

        setAcademicYears(years);

        if (years.length > 0) {
          setSelectedYear(years[0].id);
        }

        // Fetch full program information, including course assignments
        const programDetailsResponse = await apiRequest(
          `/programs/${selectedProgram.id}`,
        );

        if (!isMounted) return;

        const programDetails =
          programDetailsResponse.program || programDetailsResponse;

        // ProgramCourse records may contain the actual course under "course"
        const assignments = Array.isArray(programDetails.courses)
          ? programDetails.courses
          : [];

        const assignedCourses = assignments
          .map((assignment) => ({
            ...assignment.course,
            academicYearId:
              assignment.academicYearId ||
              assignment.academicYear?.id ||
              assignment.course?.academicYearId,
            academicYear:
              assignment.academicYear || assignment.course?.academicYear,
            semester: assignment.semester || assignment.course?.semester,
          }))

          .filter((item) => item.id);
        setCourses(assignedCourses);

        // Load the student's existing material progress
        const progressResponse = await getMaterialProgress();

        if (!isMounted) return;

        setMaterialProgress(
          (progressResponse.courses || []).flatMap(
            (course) => course.materials || [],
          ),
        );
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load study information.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    if (departmentId && decodedProgramName) {
      loadStudyData();
    }

    return () => {
      isMounted = false;
    };
  }, [departmentId, decodedProgramName]);

  const handleMaterialOpen = async (materialId) => {
    try {
      await recordMaterialOpen(materialId);
    } catch (error) {
      console.error("Failed to record material opening:", error);
    }
  };

  const handleMaterialCompletion = async (materialId) => {
    const isCompleted = materialProgress.some(
      (item) => item.materialId === materialId && item.isCompleted,
    );

    try {
      if (isCompleted) {
        await undoMaterialCompletion(materialId);
      } else {
        await completeMaterial(materialId);
      }

      setMaterialProgress((previous) => {
        const existing = previous.find(
          (item) => item.materialId === materialId,
        );

        if (existing) {
          return previous.map((item) =>
            item.materialId === materialId
              ? {
                  ...item,
                  isCompleted: !isCompleted,
                }
              : item,
          );
        }

        return [
          ...previous,
          {
            materialId,
            isCompleted: true,
          },
        ];
      });
    } catch (error) {
      console.error("Failed to update material completion:", error);
    }
  };

  const [quizAnswers, setQuizAnswers] = useState({});

  const handleAnswerSelect = (questionId, selectedOption) => {
    // Prevent changing an answer after submitting it
    if (quizAnswers[questionId]) return;

    setQuizAnswers((previous) => ({
      ...previous,
      [questionId]: {
        selectedOptionId: selectedOption.id,
        isCorrect: selectedOption.isCorrect,
      },
    }));
  };
  // Get courses for the selected academic year
  const yearCourses = courses.filter(
    (item) => item.academicYearId === selectedYear,
  );

  // Group courses by semester
  const semesterCourses = yearCourses.filter(
    (item) => item.semester === selectedSemester,
  );
  // Fetch materials and questions when a course is selected
  useEffect(() => {
    let isMounted = true;

    async function loadCourseResources() {
      if (!selectedCourse) {
        setMaterials([]);
        setQuestions([]);
        return;
      }

      try {
        setResourceLoading(true);
        setResourceError("");

        const [materialsResponse, questionsResponse] = await Promise.all([
          apiRequest("/materials"),
          apiRequest("/questions"),
        ]);

        if (!isMounted) return;

        const allMaterials = getArray(materialsResponse, "materials");
        const allQuestions = getArray(questionsResponse, "questions");

        setMaterials(
          allMaterials.filter((item) => item.courseId === selectedCourse.id),
        );

        setQuestions(
          allQuestions.filter((item) => item.courseId === selectedCourse.id),
        );
      } catch (err) {
        if (isMounted) {
          setResourceError(err.message || "Failed to load course resources.");
        }
      } finally {
        if (isMounted) {
          setResourceLoading(false);
        }
      }
    }

    loadCourseResources();

    return () => {
      isMounted = false;
    };
  }, [selectedCourse]);

  // Change academic year
  function changeYear(yearId) {
    setSelectedYear(yearId);
    setSelectedSemester("FIRST");
    setSelectedCourse(null);
    setActiveTab("materials");
  }

  // Change semester
  function changeSemester(semesterValue) {
    setSelectedSemester(semesterValue);
    setSelectedCourse(null);
    setActiveTab("materials");
  }

  // Select a course
  function handleCourseSelect(course) {
    setSelectedCourse(course);
    setActiveTab("materials");
    setSelectedFile(null);

    // Check whether the student has already responded
    // for this program, academic year and semester.
    const existingEnrollment = enrollments.find(
      (item) =>
        item.programId === program?.id &&
        item.academicYearId === selectedYear &&
        item.semester === selectedSemester,
    );

    if (!existingEnrollment) {
      setEnrollmentError("");
      setShowEnrollmentPrompt(true);
    }
  }

  async function saveEnrollmentPreference(enabled) {
    try {
      setSavingEnrollment(true);
      setEnrollmentError("");

      const enrollment = await apiRequest("/enrollments", {
        method: "POST",
        body: {
          programId: program.id,
          academicYearId: selectedYear,
          semester: selectedSemester,
          notificationsEnabled: enabled,
        },
      });

      setEnrollments((previous) => [
        ...previous.filter((item) => item.id !== enrollment.id),
        enrollment,
      ]);

      setShowEnrollmentPrompt(false);
    } catch (err) {
      setEnrollmentError(
        err.message || "Unable to save your notification preference.",
      );
    } finally {
      setSavingEnrollment(false);
    }
  }
  // Loading page
  if (loading) {
    return (
      <main className="study-page">
        <h2>Loading study page...</h2>
      </main>
    );
  }

  // Error page
  if (error || !program) {
    return (
      <main className="study-page">
        <h2>Program not found</h2>
        <p>{error || "This program could not be found."}</p>
        <Link to={`/department/${departmentId}`}>Back to Department</Link>
      </main>
    );
  }

  return (
    <main className="study-page">
      <header className="study-header">
        <div>
          <p className="study-eyebrow">UNI EXAM / STUDY CENTER</p>
          <h1>{program.name}</h1>
          <p>Study materials, notes, and exam practice in one place.</p>
        </div>

        <Link className="back-link" to={`/department/${departmentId}`}>
          Back To Department
        </Link>
      </header>

      {/* Academic years */}

      <div className="category-filters">
        {academicYears.map((year) => (
          <button
            key={year.id}
            className={
              selectedYear === year.id
                ? "filter-button selected"
                : "filter-button"
            }
            onClick={() => {
              changeYear(year.id);
            }}
          >
            {year.name}
          </button>
        ))}
      </div>

      {/* Semesters */}
      <section className="semester-section">
        <h2>Choose Your Semester</h2>

        <div className="semester-list">
          {[
            { label: "First Semester", value: "FIRST" },
            { label: "Second Semester", value: "SECOND" },
          ].map((semester) => (
            <button
              key={semester.value}
              className={
                selectedSemester === semester.value
                  ? "semester-button active"
                  : "semester-button"
              }
              onClick={() => {
                changeSemester(semester.value);
              }}
            >
              {semester.label}
            </button>
          ))}
        </div>
      </section>

      <div className="study-layout">
        {/* Course sidebar */}
        <aside className="course-sidebar">
          <h2>Courses</h2>

          {semesterCourses.length > 0 ? (
            semesterCourses.map((item, index) => (
              <button
                key={item.id}
                className={
                  selectedCourse?.id === item.id
                    ? "course-item selected"
                    : "course-item"
                }
                onClick={() => handleCourseSelect(item)}
              >
                <span className="course-number">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <span>
                  <strong>{item.title || item.name}</strong>
                  <small>{item.code}</small>
                </span>
              </button>
            ))
          ) : (
            <p className="empty-course">
              No courses available in this semester.
            </p>
          )}
        </aside>

        {/* Course resources */}
        <section className="course-content">
          {!selectedCourse ? (
            <div className="empty-course">
              <h2>Select a course</h2>
              <p>
                Choose a course to explore its materials, short notes, and
                practice questions.
              </p>
            </div>
          ) : (
            <>
              <div className="course-heading">
                <div>
                  <p>{selectedCourse.code}</p>
                  <h2>{selectedCourse.title || selectedCourse.name}</h2>
                </div>

                <span className="course-badge">Study resources</span>
              </div>

              <nav className="resource-tabs">
                <button
                  className={activeTab === "materials" ? "tab active" : "tab"}
                  onClick={() => setActiveTab("materials")}
                >
                  Materials
                </button>

                <button
                  className={activeTab === "questions" ? "tab active" : "tab"}
                  onClick={() => setActiveTab("questions")}
                >
                  Practice Questions
                </button>

                <button
                  className={activeTab === "ai" ? "tab active" : "tab"}
                  onClick={() => setActiveTab("ai")}
                >
                  AI Study Assistant
                </button>
              </nav>

              {resourceLoading ? (
                <p>Loading course resources...</p>
              ) : resourceError ? (
                <p>{resourceError}</p>
              ) : (
                <>
                  {/* Materials */}
                  {activeTab === "materials" && (
                    <div className="resource-list">
                      {materials.map((material) => {
                        const isCompleted = materialProgress.some(
                          (item) =>
                            item.materialId === material.id && item.isCompleted,
                        );

                        return (
                          <article className="resource-card" key={material.id}>
                            <span className="resource-icon">
                              {material.fileType === "PDF" ||
                              material.type === "PDF"
                                ? "📄"
                                : "📝"}
                            </span>

                            <div className="resource-info">
                              <strong>{material.title}</strong>
                              <small>
                                {material.fileType ||
                                  material.type ||
                                  "Material"}
                              </small>

                              {isCompleted && (
                                <small className="material-completed">
                                  ✓ Completed
                                </small>
                              )}
                            </div>

                            <a
                              href={material.fileUrl || material.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="resource-action"
                              onClick={() => handleMaterialOpen(material.id)}
                            >
                              Open
                            </a>

                            <button
                              type="button"
                              className="material-completion-btn"
                              onClick={() =>
                                handleMaterialCompletion(material.id)
                              }
                            >
                              {isCompleted ? "Undo" : "Complete"}
                            </button>
                          </article>
                        );
                      })}
                      {materials.length === 0 && (
                        <p className="empty-course">
                          No materials have been added to this course yet.
                        </p>
                      )}
                    </div>
                  )}

                  {/* Practice Questions */}
                  {activeTab === "questions" && (
                    <div className="practice-container">
                      <div className="practice-header">
                        <div>
                          <h3>Practice Questions</h3>
                          <p>
                            Test your understanding and improve your knowledge.
                          </p>
                        </div>

                        <div className="practice-score">
                          <span>YOUR SCORE</span>
                          <strong>
                            {
                              Object.values(quizAnswers).filter(
                                (answer) => answer.isCorrect,
                              ).length
                            }
                            /{questions.length}
                          </strong>
                        </div>
                      </div>

                      {questions.length > 0 ? (
                        <div className="practice-question-list">
                          {questions.map((item, index) => {
                            const answer = quizAnswers[item.id];

                            const options = Array.isArray(item.options)
                              ? item.options
                              : [];

                            // Get the correct answer from the available answer fields
                            const rawAnswer =
                              item.questionType === "TRUE_FALSE"
                                ? item.answer?.correctBoolean
                                : item.questionType === "SHORT_ANSWER"
                                  ? item.answer?.expectedAnswer
                                  : "";

                            const correctAnswerText =
                              typeof rawAnswer === "string" ||
                              typeof rawAnswer === "number" ||
                              typeof rawAnswer === "boolean"
                                ? String(rawAnswer)
                                : "";

                            return (
                              <article
                                className="practice-question-card"
                                key={item.id}
                              >
                                <div className="practice-question-top">
                                  <span className="question-number">
                                    Question {index + 1}
                                  </span>

                                  <span className="question-type">
                                    {item.questionType || "Practice"}
                                  </span>
                                </div>

                                <h4 className="practice-question-text">
                                  {item.questionText ||
                                    item.question ||
                                    item.title}
                                </h4>

                                {/* MCQ QUESTIONS */}
                                {item.questionType === "MCQ" && (
                                  <div className="practice-options">
                                    {options.map((option, optionIndex) => {
                                      const optionId =
                                        option.id ?? option.optionText;

                                      const isSelected =
                                        answer?.selectedOptionId === optionId;

                                      const isCorrect = option.isCorrect;

                                      let optionClass = "";

                                      if (answer) {
                                        if (isCorrect) {
                                          optionClass = "correct";
                                        } else if (isSelected) {
                                          optionClass = "incorrect";
                                        }
                                      }

                                      return (
                                        <button
                                          type="button"
                                          key={optionId}
                                          className={`practice-option ${optionClass}`}
                                          disabled={!!answer}
                                          onClick={() =>
                                            handleAnswerSelect(item.id, {
                                              ...option,
                                              id: optionId,
                                            })
                                          }
                                        >
                                          <span className="option-letter">
                                            {String.fromCharCode(
                                              65 + optionIndex,
                                            )}
                                          </span>

                                          <span className="option-text">
                                            {option.optionText}
                                          </span>

                                          <span className="option-indicator">
                                            {answer && isCorrect && "✓"}
                                            {answer &&
                                              isSelected &&
                                              !isCorrect &&
                                              "✕"}
                                          </span>
                                        </button>
                                      );
                                    })}

                                    {options.length === 0 && (
                                      <p className="no-options">
                                        No options available.
                                      </p>
                                    )}
                                  </div>
                                )}

                                {/* TRUE / FALSE QUESTIONS */}
                                {item.questionType === "TRUE_FALSE" && (
                                  <div className="practice-options">
                                    {["True", "False"].map(
                                      (value, optionIndex) => {
                                        const isCorrect =
                                          correctAnswerText
                                            .trim()
                                            .toLowerCase() ===
                                          value.toLowerCase();

                                        const isSelected =
                                          answer?.selectedOptionId === value;

                                        let optionClass = "";

                                        if (answer) {
                                          if (isCorrect) {
                                            optionClass = "correct";
                                          } else if (isSelected) {
                                            optionClass = "incorrect";
                                          }
                                        }

                                        return (
                                          <button
                                            type="button"
                                            key={value}
                                            className={`practice-option ${optionClass}`}
                                            disabled={!!answer}
                                            onClick={() =>
                                              handleAnswerSelect(item.id, {
                                                id: value,
                                                isCorrect,
                                              })
                                            }
                                          >
                                            <span className="option-letter">
                                              {optionIndex === 0 ? "A" : "B"}
                                            </span>

                                            <span className="option-text">
                                              {value}
                                            </span>

                                            <span className="option-indicator">
                                              {answer && isCorrect && "✓"}
                                              {answer &&
                                                isSelected &&
                                                !isCorrect &&
                                                "✕"}
                                            </span>
                                          </button>
                                        );
                                      },
                                    )}
                                  </div>
                                )}

                                {/* SHORT ANSWER QUESTIONS */}
                                {item.questionType === "SHORT_ANSWER" && (
                                  <div className="short-answer-section">
                                    {showAnswers[item.id] ? (
                                      <div className="correct-answer">
                                        <strong>Correct Answer:</strong>
                                        <p>
                                          {correctAnswerText ||
                                            "Answer not available."}
                                        </p>
                                      </div>
                                    ) : (
                                      <button
                                        type="button"
                                        className="show-answer-btn"
                                        onClick={() =>
                                          setShowAnswers((previous) => ({
                                            ...previous,
                                            [item.id]: true,
                                          }))
                                        }
                                      >
                                        Show Answer
                                      </button>
                                    )}
                                  </div>
                                )}

                                {/* ANSWER FEEDBACK */}
                                {answer && (
                                  <div
                                    className={`answer-feedback ${
                                      answer.isCorrect
                                        ? "feedback-correct"
                                        : "feedback-incorrect"
                                    }`}
                                  >
                                    <strong>
                                      {answer.isCorrect
                                        ? "✓ Correct answer!"
                                        : "✕ Incorrect answer"}
                                    </strong>

                                    {!answer.isCorrect && (
                                      <p>
                                        Correct answer:{" "}
                                        {item.questionType === "MCQ"
                                          ? options
                                              .filter(
                                                (option) => option.isCorrect,
                                              )
                                              .map(
                                                (option) => option.optionText,
                                              )
                                              .join(", ") || "Not available."
                                          : correctAnswerText ||
                                            "Not available."}
                                      </p>
                                    )}

                                    {item.explanation && (
                                      <div className="answer-explanation">
                                        <strong>Explanation</strong>
                                        <p>{item.explanation}</p>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* Explanation for short-answer questions */}
                                {item.questionType === "SHORT_ANSWER" &&
                                  item.explanation && (
                                    <div className="answer-feedback feedback-correct">
                                      <div className="answer-explanation">
                                        <strong>Explanation</strong>
                                        <p>{item.explanation}</p>
                                      </div>
                                    </div>
                                  )}
                              </article>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="empty-course">
                          No practice questions are available yet.
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* AI Study Assistant */}
              {activeTab === "ai" && (
                <div className="ai-panel">
                  <div className="ai-heading">
                    <span>✦</span>

                    <div>
                      <h3>AI Study Assistant</h3>
                      <p>
                        Upload a question or a page of your study material to
                        prepare it for AI analysis.
                      </p>
                    </div>
                  </div>

                  <label className="upload-area">
                    <span className="upload-icon">↑</span>
                    <strong>Upload or scan an image</strong>
                    <small>Choose a photo or PDF from your device</small>

                    <input
                      type="file"
                      accept="image/*,.pdf"
                      capture="environment"
                      onChange={(event) =>
                        setSelectedFile(event.target.files?.[0] || null)
                      }
                    />
                  </label>

                  {selectedFile && (
                    <div className="selected-file">
                      <span>📎 {selectedFile.name}</span>

                      <button
                        onClick={() => setSelectedFile(null)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  <button
                    className="analyze-button"
                    disabled={!selectedFile}
                    onClick={() =>
                      alert(
                        "Upload interface ready. Connect the AI backend to analyze this file.",
                      )
                    }
                  >
                    Analyze Material
                  </button>

                  <p className="ai-notice">
                    AI analysis will be enabled when the backend and AI service
                    are connected.
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {showEnrollmentPrompt && (
        <div className="enrollment-modal-overlay">
          <div
            className="enrollment-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="enrollment-modal-title"
          >
            <div className="enrollment-modal-icon">🔔</div>

            <h2 id="enrollment-modal-title">Stay Updated!</h2>

            <p>
              Would you like to receive notifications whenever new study
              materials or practice questions are added to any course in:
            </p>

            <div className="enrollment-details">
              <strong>{program.name}</strong>

              <span>
                {academicYears.find((year) => year.id === selectedYear)?.name}
              </span>

              <span>
                {selectedSemester === "FIRST"
                  ? "First Semester"
                  : "Second Semester"}
              </span>
            </div>

            {enrollmentError && (
              <p className="enrollment-error">{enrollmentError}</p>
            )}

            <div className="enrollment-modal-actions">
              <button
                type="button"
                className="enrollment-accept-button"
                disabled={savingEnrollment}
                onClick={() => saveEnrollmentPreference(true)}
              >
                {savingEnrollment ? "Saving..." : "Yes, notify me"}
              </button>

              <button
                type="button"
                className="enrollment-later-button"
                disabled={savingEnrollment}
                onClick={() => saveEnrollmentPreference(false)}
              >
                Maybe later
              </button>
            </div>

            <small>You can change your notification preference later.</small>
          </div>
        </div>
      )}
    </main>
  );
}

export default ProgramStudyPage;
