import { useCallback, useEffect, useState } from "react";
import {
  getActivity,
  removeActivityCourse,
  restoreActivityCourse,
  saveExamSchedule,
  deleteExamSchedule,
  getMaterialProgress,
} from "../services/activityService";
import "./activity.css";

const DAY_MS = 24 * 60 * 60 * 1000;

const getLocalDate = (date) => {
  const value = new Date(date);
  value.setHours(0, 0, 0, 0);
  return value;
};

const getExamMetrics = (examDate, enrolledAt, preparationPercent) => {
  if (!examDate) return null;

  const today = getLocalDate(new Date());
  const examDay = getLocalDate(`${examDate}T00:00:00`);
  const daysLeft = Math.ceil((examDay - today) / DAY_MS);

  let timePercent = 0;

  if (enrolledAt) {
    const startDay = getLocalDate(enrolledAt);
    const totalDays = Math.max(1, Math.ceil((examDay - startDay) / DAY_MS));
    const elapsedDays = Math.ceil((today - startDay) / DAY_MS);

    timePercent = Math.min(100, Math.max(0, (elapsedDays / totalDays) * 100));
  }

  const status =
    daysLeft < 0
      ? "Exam date passed"
      : preparationPercent >= timePercent
        ? "On track"
        : "Needs attention";

  return {
    daysLeft,
    timePercent: Math.round(timePercent),
    status,
  };
};

function Activity() {
  const [enrollments, setEnrollments] = useState([]);
  const [selectedEnrollmentId, setSelectedEnrollmentId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [examDateEdits, setExamDateEdits] = useState({});
  const [learningProgress, setLearningProgress] = useState(null);
  const [progressLoading, setProgressLoading] = useState(true);

  const loadActivity = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getActivity();
      const results = Array.isArray(data) ? data : [];

      setEnrollments(results);

      setSelectedEnrollmentId((current) => {
        if (results.some((item) => item.id === current)) {
          return current;
        }

        return results[0]?.id || "";
      });
    } catch (err) {
      setError(err.message || "Failed to load activity.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadActivity();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadActivity]);

  useEffect(() => {
    let isMounted = true;

    const loadProgress = async () => {
      try {
        setProgressLoading(true);
        const response = await getMaterialProgress();

        if (isMounted) {
          setLearningProgress(response);
        }
      } catch (err) {
        console.error("Failed to load learning progress:", err);
      } finally {
        if (isMounted) {
          setProgressLoading(false);
        }
      }
    };

    loadProgress();

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedEnrollment = enrollments.find(
    (item) => item.id === selectedEnrollmentId,
  );

  const schedules = selectedEnrollment?.examSchedules || [];

  const examDates = {
    MIDTERM:
      examDateEdits[selectedEnrollmentId]?.MIDTERM ??
      schedules
        .find((item) => item.examType === "MIDTERM")
        ?.examDate?.slice(0, 10) ??
      "",
    FINAL:
      examDateEdits[selectedEnrollmentId]?.FINAL ??
      schedules
        .find((item) => item.examType === "FINAL")
        ?.examDate?.slice(0, 10) ??
      "",
  };

  const activeCourseIds =
    selectedEnrollment?.activityCourses
      ?.filter((item) => item.isActive)
      .map((item) => item.courseId) || [];

  const enrollmentProgressCourses =
    learningProgress?.courses?.filter((course) =>
      activeCourseIds.includes(course.courseId),
    ) || [];

  const openedMaterials = enrollmentProgressCourses.reduce(
    (total, course) => total + (course.openedMaterials || 0),
    0,
  );

  const completedMaterials = enrollmentProgressCourses.reduce(
    (total, course) => total + (course.completedMaterials || 0),
    0,
  );

  const preparationPercent =
    openedMaterials > 0
      ? Math.round((completedMaterials / openedMaterials) * 100)
      : 0;

  const handleCourseStatus = async (courseId, isActive) => {
    try {
      setError("");
      setSuccess("");

      if (isActive) {
        await removeActivityCourse(selectedEnrollmentId, courseId);
        setSuccess("Course removed from your Activity list.");
      } else {
        await restoreActivityCourse(selectedEnrollmentId, courseId);
        setSuccess("Course restored successfully.");
      }

      await loadActivity();
    } catch (err) {
      setError(err.message || "Failed to update course.");
    }
  };

  const handleSaveExam = async (examType) => {
    if (!examDates[examType]) {
      setError("Please select an exam date.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await saveExamSchedule(
        selectedEnrollmentId,
        examType,
        new Date(`${examDates[examType]}T00:00:00`).toISOString(),
      );

      setSuccess(`${examType} exam date saved successfully.`);
      await loadActivity();
    } catch (err) {
      setError(err.message || "Failed to save exam date.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExam = async (examType) => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await deleteExamSchedule(selectedEnrollmentId, examType);

      setExamDateEdits((current) => ({
        ...current,
        [selectedEnrollmentId]: {
          ...current[selectedEnrollmentId],
          [examType]: "",
        },
      }));

      setSuccess(`${examType} exam date deleted.`);
      await loadActivity();
    } catch (err) {
      setError(err.message || "Failed to delete exam date.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="activity-loading">
        <div className="activity-spinner" />
        <p>Loading your activity...</p>
      </div>
    );
  }

  if (error && enrollments.length === 0) {
    return (
      <main className="activity-page">
        <p className="activity-alert activity-alert-error">{error}</p>
        <button className="activity-primary-button" onClick={loadActivity}>
          Try again
        </button>
      </main>
    );
  }

  return (
    <main className="activity-page">
      <header className="activity-header">
        <div>
          <span className="activity-eyebrow">YOUR LEARNING JOURNEY</span>
          <h1>My Activity</h1>
          <p>
            Stay organized, monitor your preparation, and get ready for your
            exams.
          </p>
        </div>
      </header>

      {error && <p className="activity-alert activity-alert-error">{error}</p>}
      {success && (
        <p className="activity-alert activity-alert-success">{success}</p>
      )}

      {enrollments.length === 0 ? (
        <section className="activity-empty">
          <div className="activity-empty-icon">📚</div>
          <h2>No enrollment found</h2>
          <p>Enroll in a semester to start tracking your learning activity.</p>
        </section>
      ) : (
        <>
          <section className="activity-enrollment">
            <label htmlFor="activity-enrollment">
              Current academic enrollment
            </label>

            <select
              id="activity-enrollment"
              value={selectedEnrollmentId}
              onChange={(event) => setSelectedEnrollmentId(event.target.value)}
            >
              {enrollments.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.program?.name} · {item.academicYear?.name} ·{" "}
                  {item.semester === "FIRST" ? "First" : "Second"} Semester
                </option>
              ))}
            </select>
          </section>

          {selectedEnrollment && (
            <>
              <section className="activity-overview">
                <article className="activity-stat">
                  <span className="activity-stat-icon">📚</span>
                  <div>
                    <p>Total courses</p>
                    <strong>
                      {selectedEnrollment.activityCourses?.length || 0}
                    </strong>
                  </div>
                </article>

                <article className="activity-stat">
                  <span className="activity-stat-icon">✓</span>
                  <div>
                    <p>Active courses</p>
                    <strong>
                      {selectedEnrollment.activityCourses?.filter(
                        (item) => item.isActive,
                      ).length || 0}
                    </strong>
                  </div>
                </article>

                <article className="activity-stat">
                  <span className="activity-stat-icon">🗓️</span>
                  <div>
                    <p>Upcoming exams</p>
                    <strong>
                      {selectedEnrollment.examSchedules?.filter(
                        (exam) =>
                          new Date(exam.examDate) >= getLocalDate(new Date()),
                      ).length || 0}
                    </strong>
                  </div>
                </article>
              </section>

              {/* Exam Preparation Tracker */}
              <section className="activity-section">
                <div className="activity-section-heading">
                  <div>
                    <span className="activity-eyebrow">PLAN YOUR SUCCESS</span>
                    <h2>Exam Preparation</h2>
                    <p>
                      Monitor your study progress and the time remaining before
                      each exam.
                    </p>
                  </div>
                </div>

                <div className="activity-exam-grid">
                  {["MIDTERM", "FINAL"].map((examType) => {
                    const savedExam = schedules.find(
                      (exam) => exam.examType === examType,
                    );

                    const date = examDates[examType];

                    const metrics = getExamMetrics(
                      date,
                      selectedEnrollment.enrolledAt,
                      preparationPercent,
                    );

                    const examName =
                      examType === "MIDTERM" ? "Midterm" : "Final";

                    return (
                      <article
                        className={`exam-tracker-card ${
                          examType === "FINAL" ? "exam-tracker-final" : ""
                        }`}
                        key={examType}
                      >
                        <div className="exam-tracker-top">
                          <div className="exam-tracker-icon">
                            {examType === "MIDTERM" ? "✏️" : "🎓"}
                          </div>

                          <div className="exam-tracker-heading">
                            <span>{examType} EXAM</span>
                            <h3>{examName} Preparation</h3>
                          </div>

                          {metrics && (
                            <span
                              className={`exam-status ${
                                metrics.status === "On track"
                                  ? "exam-status-good"
                                  : metrics.status === "Needs attention"
                                    ? "exam-status-warning"
                                    : "exam-status-neutral"
                              }`}
                            >
                              {metrics.status}
                            </span>
                          )}
                        </div>

                        {!date ? (
                          <div className="exam-date-empty">
                            <div className="exam-date-empty-icon">📅</div>
                            <h4>No {examName} date set</h4>
                            <p>
                              Please enter your {examName} exam date to start
                              tracking your preparation.
                            </p>
                          </div>
                        ) : (
                          <div className="exam-countdown">
                            <div>
                              <span>
                                {metrics.daysLeft < 0
                                  ? "Exam date has passed"
                                  : metrics.daysLeft === 0
                                    ? "Exam is today"
                                    : "Time remaining"}
                              </span>
                              <div className="exam-days">
                                <strong>{Math.max(0, metrics.daysLeft)}</strong>
                                <span>
                                  {metrics.daysLeft === 1 ? "day" : "days"}
                                  left
                                </span>
                              </div>
                            </div>
                            <div className="exam-date-display">
                              <span>EXAM DATE</span>
                              <strong>
                                {new Date(
                                  `${date}T00:00:00`,
                                ).toLocaleDateString(undefined, {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </strong>
                            </div>
                          </div>
                        )}

                        <div className="exam-progress-group">
                          <div className="exam-progress-label">
                            <span>
                              <i className="progress-dot preparation-dot" />
                              Preparation progress
                            </span>
                            <strong>
                              {progressLoading
                                ? "..."
                                : `${preparationPercent}%`}
                            </strong>
                          </div>

                          <div className="exam-progress-track">
                            <div
                              className="exam-progress-fill preparation-fill"
                              style={{ width: `${preparationPercent}%` }}
                            />
                          </div>
                          <p>
                            {completedMaterials} of {openedMaterials} opened
                            materials completed
                          </p>
                        </div>

                        <div className="exam-progress-group">
                          <div className="exam-progress-label">
                            <span>
                              <i className="progress-dot time-dot" />
                              Time elapsed
                            </span>
                            <strong>
                              {metrics ? `${metrics.timePercent}%` : "--"}
                            </strong>
                          </div>

                          <div className="exam-progress-track">
                            <div
                              className="exam-progress-fill time-fill"
                              style={{
                                width: `${metrics?.timePercent || 0}%`,
                              }}
                            />
                          </div>
                          <p>
                            {metrics
                              ? "Time passed since your enrollment"
                              : "Set your exam date to track time"}
                          </p>
                        </div>

                        <div className="exam-date-form">
                          <label htmlFor={`exam-date-${examType}`}>
                            {savedExam ? "Change exam date" : "Enter exam date"}
                          </label>

                          <input
                            id={`exam-date-${examType}`}
                            type="date"
                            value={date}
                            onChange={(event) =>
                              setExamDateEdits((current) => ({
                                ...current,
                                [selectedEnrollmentId]: {
                                  ...current[selectedEnrollmentId],
                                  [examType]: event.target.value,
                                },
                              }))
                            }
                          />

                          <div className="activity-exam-actions">
                            <button
                              className="activity-primary-button"
                              disabled={saving || !date}
                              onClick={() => handleSaveExam(examType)}
                            >
                              {saving
                                ? "Saving..."
                                : savedExam
                                  ? "Update date"
                                  : "Save exam date"}
                            </button>

                            {savedExam && (
                              <button
                                className="activity-delete-button"
                                disabled={saving}
                                onClick={() => handleDeleteExam(examType)}
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Learning Progress */}
              <section className="activity-section">
                <div className="activity-section-heading">
                  <div>
                    <span className="activity-eyebrow">
                      YOUR STUDY PERFORMANCE
                    </span>
                    <h2>Learning Progress</h2>
                    <p>
                      See how much of your study material you have completed.
                    </p>
                  </div>
                </div>

                {progressLoading ? (
                  <div className="activity-empty">
                    Loading learning progress...
                  </div>
                ) : (
                  <>
                    <div className="progress-summary">
                      <article className="progress-stat">
                        <span>Materials opened</span>
                        <strong>{openedMaterials}</strong>
                      </article>

                      <article className="progress-stat">
                        <span>Materials completed</span>
                        <strong>{completedMaterials}</strong>
                      </article>

                      <article className="progress-stat">
                        <span>Completion rate</span>
                        <strong>{preparationPercent}%</strong>
                      </article>
                    </div>

                    <div className="course-progress-list">
                      {enrollmentProgressCourses.length > 0 ? (
                        enrollmentProgressCourses.map((course) => (
                          <article
                            className="course-progress-card"
                            key={course.courseId}
                          >
                            <div className="course-progress-header">
                              <div>
                                <h3>{course.courseTitle}</h3>
                                <span>{course.courseCode}</span>
                              </div>
                              <strong>{course.completionRate || 0}%</strong>
                            </div>

                            <div className="course-progress-track">
                              <div
                                className="course-progress-fill"
                                style={{
                                  width: `${course.completionRate || 0}%`,
                                }}
                              />
                            </div>

                            <p className="progress-description">
                              {course.completedMaterials} of{" "}
                              {course.openedMaterials} opened materials
                              completed
                            </p>

                            <div className="completed-materials">
                              <h4>Completed materials</h4>

                              {course.materials?.filter(
                                (material) => material.isCompleted,
                              ).length > 0 ? (
                                course.materials
                                  .filter((material) => material.isCompleted)
                                  .map((material) => (
                                    <div
                                      className="completed-material-item"
                                      key={material.id}
                                    >
                                      <span>✓</span>
                                      <p>
                                        {material.material?.title ||
                                          "Untitled material"}
                                      </p>
                                    </div>
                                  ))
                              ) : (
                                <p>No completed materials yet.</p>
                              )}
                            </div>
                          </article>
                        ))
                      ) : (
                        <div className="activity-empty">
                          <div className="activity-empty-icon">📖</div>
                          <h3>No learning progress yet</h3>
                          <p>
                            Open and complete study materials to see your
                            progress here.
                          </p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>

              {/* Course Management */}
              <section className="activity-section">
                <div className="activity-section-heading">
                  <div>
                    <span className="activity-eyebrow">YOUR SEMESTER</span>
                    <h2>My Courses</h2>
                    <p>Manage the courses you are currently studying.</p>
                  </div>
                </div>

                <div className="activity-course-list">
                  {selectedEnrollment.activityCourses?.map((item) => (
                    <article
                      className={`activity-course ${
                        !item.isActive ? "inactive" : ""
                      }`}
                      key={item.id}
                    >
                      <div className="activity-course-info">
                        <span className="activity-course-code">
                          {item.course?.code}
                        </span>
                        <h3>{item.course?.title}</h3>
                        <span
                          className={`activity-status ${
                            item.isActive ? "active" : "removed"
                          }`}
                        >
                          {item.isActive ? "Active course" : "Removed"}
                        </span>
                      </div>

                      <button
                        className={
                          item.isActive
                            ? "activity-remove-button"
                            : "activity-restore-button"
                        }
                        onClick={() =>
                          handleCourseStatus(item.courseId, item.isActive)
                        }
                      >
                        {item.isActive ? "Remove" : "Restore"}
                      </button>
                    </article>
                  ))}

                  {!selectedEnrollment.activityCourses?.length && (
                    <div className="activity-empty">
                      No assigned courses found for this enrollment.
                    </div>
                  )}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}

export default Activity;
