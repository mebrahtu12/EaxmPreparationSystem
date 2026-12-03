import { useEffect, useMemo, useState } from "react";

import { getTopicsByCourse } from "../services/topicService";

import {
  getQuestionsByCourse,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from "../services/questionService";

import "./QuestionsSection.css";

const emptyForm = {
  topicId: "",
  questionText: "",
  questionType: "MCQ",
  marks: 1,
  explanation: "",
  correctBoolean: true,
  expectedAnswer: "",
};

function getCourseInfo(item) {
  const course = item.course || item;
  const program = item.program || {};

  return {
    id: course.id || item.courseId,
    title: course.title || course.name || "Untitled course",
    code: course.code || "",
    programId: program.id || item.programId || "",
  };
}

export default function QuestionsSection({
  departments = [],
  programs = [],
  courses = [],
}) {
  const [departmentId, setDepartmentId] = useState("");
  const [programId, setProgramId] = useState("");
  const [courseId, setCourseId] = useState("");

  const [topics, setTopics] = useState([]);
  const [questions, setQuestions] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [options, setOptions] = useState([
    { optionText: "", order: 1, isCorrect: true },
    { optionText: "", order: 2, isCorrect: false },
  ]);

  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const departmentPrograms = useMemo(
    () => programs.filter((program) => program.departmentId === departmentId),
    [programs, departmentId],
  );

  const courseOptions = useMemo(() => {
    const result = courses
      .map(getCourseInfo)
      .filter((course) => course.id && course.programId === programId);

    // Avoid showing duplicate courses when a course is assigned
    // to more than one academic year or semester.
    return result.filter(
      (course, index, array) =>
        array.findIndex((item) => item.id === course.id) === index,
    );
  }, [courses, programId]);

  useEffect(() => {
    let active = true;

    if (!courseId) {
      const timer = setTimeout(() => {
        if (active) {
          setTopics([]);
          setQuestions([]);
        }
      }, 0);

      return () => {
        active = false;
        clearTimeout(timer);
      };
    }

    async function loadCourseData() {
      setLoading(true);
      setError("");

      try {
        const [topicResult, questionResult] = await Promise.all([
          getTopicsByCourse(courseId),
          getQuestionsByCourse(courseId),
        ]);

        if (!active) return;

        setTopics(topicResult.topics || []);
        setQuestions(questionResult.questions || []);
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadCourseData();

    return () => {
      active = false;
    };
  }, [courseId]);

  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: name === "marks" ? value : value,
    }));
  }

  function handleOptionChange(index, value) {
    setOptions((previous) =>
      previous.map((option, optionIndex) =>
        optionIndex === index ? { ...option, optionText: value } : option,
      ),
    );
  }

  function handleCorrectOption(index) {
    setOptions((previous) =>
      previous.map((option, optionIndex) => ({
        ...option,
        isCorrect: optionIndex === index,
      })),
    );
  }

  function addOption() {
    setOptions((previous) => [
      ...previous,
      {
        optionText: "",
        order: previous.length + 1,
        isCorrect: false,
      },
    ]);
  }

  function removeOption(index) {
    setOptions((previous) =>
      previous
        .filter((_, optionIndex) => optionIndex !== index)
        .map((option, optionIndex) => ({
          ...option,
          order: optionIndex + 1,
          isCorrect: option.isCorrect,
        })),
    );
  }

  function resetForm() {
    setForm(emptyForm);
    setOptions([
      { optionText: "", order: 1, isCorrect: true },
      { optionText: "", order: 2, isCorrect: false },
    ]);
    setEditingId(null);
  }

  async function refreshQuestions() {
    if (!courseId) return;

    const result = await getQuestionsByCourse(courseId);
    setQuestions(result.questions || []);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setNotice("");

    if (!courseId) {
      setError("Please select a course.");
      return;
    }

    if (!form.questionText.trim()) {
      setError("Please enter the question text.");
      return;
    }

    if (Number(form.marks) <= 0) {
      setError("Marks must be greater than zero.");
      return;
    }

    const payload = {
      courseId,
      questionText: form.questionText.trim(),
      questionType: form.questionType,
      marks: Number(form.marks),
      explanation: form.explanation.trim() || undefined,
      topicId: form.topicId || undefined,
    };

    if (form.questionType === "MCQ") {
      if (options.length < 2) {
        setError("An MCQ needs at least two options.");
        return;
      }

      if (options.some((option) => !option.optionText.trim())) {
        setError("Please fill in every option.");
        return;
      }

      if (options.filter((option) => option.isCorrect).length !== 1) {
        setError("Please select exactly one correct option.");
        return;
      }

      payload.options = options.map((option, index) => ({
        optionText: option.optionText.trim(),
        order: index + 1,
        isCorrect: option.isCorrect,
      }));
    }

    if (form.questionType === "TRUE_FALSE") {
      payload.correctBoolean = form.correctBoolean;
    }

    if (form.questionType === "SHORT_ANSWER") {
      if (!form.expectedAnswer.trim()) {
        setError("Please enter the expected answer.");
        return;
      }

      payload.expectedAnswer = form.expectedAnswer.trim();
    }

    setSaving(true);

    try {
      if (editingId) {
        // The question type is not changed during editing.
        await updateQuestion(editingId, payload);
        setNotice("Question updated successfully.");
      } else {
        await createQuestion(payload);
        setNotice("Question created successfully.");
      }

      resetForm();
      await refreshQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(question) {
    setError("");
    setNotice("");

    setEditingId(question.id);

    setForm({
      topicId: question.topicId || "",
      questionText: question.questionText || "",
      questionType: question.questionType,
      marks: question.marks ?? 1,
      explanation: question.explanation || "",
      correctBoolean: question.answer?.correctBoolean ?? true,
      expectedAnswer: question.answer?.expectedAnswer || "",
    });

    if (question.questionType === "MCQ") {
      setOptions(
        question.options
          ?.slice()
          .sort((a, b) => a.order - b.order)
          .map((option) => ({
            optionText: option.optionText,
            order: option.order,
            isCorrect: option.isCorrect,
          })) || [
          { optionText: "", order: 1, isCorrect: true },
          { optionText: "", order: 2, isCorrect: false },
        ],
      );
    } else {
      setOptions([
        { optionText: "", order: 1, isCorrect: true },
        { optionText: "", order: 2, isCorrect: false },
      ]);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this question?",
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    setNotice("");

    try {
      await deleteQuestion(id);

      if (editingId === id) resetForm();

      setNotice("Question deleted successfully.");
      await refreshQuestions();
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="questions-section">
      <div className="questions-header">
        <div className="question-total">
          <span>Total Questions: </span>
          <strong>{questions.length}</strong>
        </div>
      </div>

      {error && <div className="question-alert error">{error}</div>}
      {notice && <div className="question-alert success">{notice}</div>}

      <div className="question-selection">
        <h3>Select course</h3>

        <div className="question-selection-grid">
          <div>
            <label>Department</label>
            <select
              value={departmentId}
              onChange={(event) => {
                setDepartmentId(event.target.value);
                setProgramId("");
                setCourseId("");
                resetForm();
              }}
            >
              <option value="">Select department</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Program</label>
            <select
              value={programId}
              disabled={!departmentId}
              onChange={(event) => {
                setProgramId(event.target.value);
                setCourseId("");
                resetForm();
              }}
            >
              <option value="">Select program</option>
              {departmentPrograms.map((program) => (
                <option key={program.id} value={program.id}>
                  {program.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Course</label>
            <select
              value={courseId}
              disabled={!programId}
              onChange={(event) => {
                setCourseId(event.target.value);
                resetForm();
              }}
            >
              <option value="">Select course</option>
              {courseOptions.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title} {course.code ? `(${course.code})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {!courseId ? (
        <div className="question-empty">
          <h3>Select a course to manage questions</h3>
          <p>Choose a department, program, and course to continue.</p>
        </div>
      ) : (
        <>
          <form className="question-form" onSubmit={handleSubmit}>
            <div className="question-form-heading">
              <div>
                <h3>{editingId ? "Edit Question" : "Add New Question"}</h3>
                <p>
                  {editingId
                    ? "Update the selected question."
                    : "Enter the question details below."}
                </p>
              </div>

              {editingId && (
                <button
                  type="button"
                  className="question-cancel"
                  onClick={resetForm}
                >
                  Cancel editing
                </button>
              )}
            </div>

            <div className="question-field">
              <label>Topic (optional)</label>
              <select
                name="topicId"
                value={form.topicId}
                onChange={handleFormChange}
              >
                <option value="">General course question</option>
                {topics.map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="question-field">
              <label>Question text</label>
              <textarea
                name="questionText"
                value={form.questionText}
                onChange={handleFormChange}
                placeholder="Enter your question..."
                rows={3}
                required
              />
            </div>

            <div className="question-form-grid">
              <div className="question-field">
                <label>Question type</label>
                <select
                  name="questionType"
                  value={form.questionType}
                  onChange={handleFormChange}
                  disabled={Boolean(editingId)}
                >
                  <option value="MCQ">Multiple Choice (MCQ)</option>
                  <option value="TRUE_FALSE">True / False</option>
                  <option value="SHORT_ANSWER">Short Answer</option>
                </select>
                {editingId && (
                  <small>Question type cannot be changed while editing.</small>
                )}
              </div>

              <div className="question-field">
                <label>Marks</label>
                <input
                  type="number"
                  name="marks"
                  min="0.1"
                  step="0.1"
                  value={form.marks}
                  onChange={handleFormChange}
                  required
                />
              </div>
            </div>

            {form.questionType === "MCQ" && (
              <div className="question-options">
                <div className="question-options-heading">
                  <div>
                    <h4>Answer options</h4>
                    <p>Select one correct answer.</p>
                  </div>

                  <button type="button" onClick={addOption}>
                    + Add option
                  </button>
                </div>

                {options.map((option, index) => (
                  <div className="question-option-row" key={index}>
                    <input
                      type="radio"
                      name="correctOption"
                      checked={option.isCorrect}
                      onChange={() => handleCorrectOption(index)}
                      aria-label={`Mark option ${index + 1} as correct`}
                    />

                    <input
                      type="text"
                      value={option.optionText}
                      onChange={(event) =>
                        handleOptionChange(index, event.target.value)
                      }
                      placeholder={`Option ${index + 1}`}
                    />

                    <span>
                      {option.isCorrect ? "Correct answer" : "Incorrect"}
                    </span>

                    <button
                      type="button"
                      className="question-remove-option"
                      disabled={options.length <= 2}
                      onClick={() => removeOption(index)}
                      title="Remove option"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}

            {form.questionType === "TRUE_FALSE" && (
              <div className="question-field">
                <label>Correct answer</label>
                <select
                  value={String(form.correctBoolean)}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      correctBoolean: event.target.value === "true",
                    }))
                  }
                >
                  <option value="true">True</option>
                  <option value="false">False</option>
                </select>
              </div>
            )}

            {form.questionType === "SHORT_ANSWER" && (
              <div className="question-field">
                <label>Expected answer</label>
                <textarea
                  name="expectedAnswer"
                  value={form.expectedAnswer}
                  onChange={handleFormChange}
                  placeholder="Enter the expected answer..."
                  rows={3}
                />
              </div>
            )}

            <div className="question-field">
              <label>Explanation (optional)</label>
              <textarea
                name="explanation"
                value={form.explanation}
                onChange={handleFormChange}
                placeholder="Explain why this answer is correct..."
                rows={2}
              />
            </div>

            <button type="submit" className="question-submit" disabled={saving}>
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Question"
                  : "Create Question"}
            </button>
          </form>

          <div className="question-list">
            <div className="question-list-heading">
              <div>
                <h3>Course Questions</h3>
                <p>Questions available for this course.</p>
              </div>

              <span>{questions.length} total</span>
            </div>

            {loading ? (
              <p className="question-loading">Loading questions...</p>
            ) : questions.length === 0 ? (
              <div className="question-empty">
                <h3>No questions yet</h3>
                <p>Create the first question for this course.</p>
              </div>
            ) : (
              <div className="question-list-items">
                {questions.map((question, index) => (
                  <article className="question-card" key={question.id}>
                    <div className="question-card-top">
                      <span className="question-number">
                        Question {index + 1}
                      </span>

                      <span className="question-type-badge">
                        {question.questionType.replace("_", " ")}
                      </span>

                      <span className="question-marks">
                        {question.marks} marks
                      </span>
                    </div>

                    <h4>{question.questionText}</h4>

                    {question.topic && (
                      <p className="question-topic">
                        Topic: {question.topic.title}
                      </p>
                    )}

                    {question.questionType === "MCQ" && (
                      <div className="question-answer-list">
                        {question.options
                          ?.slice()
                          .sort((a, b) => a.order - b.order)
                          .map((option) => (
                            <div
                              key={option.id}
                              className={
                                option.isCorrect
                                  ? "question-answer correct"
                                  : "question-answer"
                              }
                            >
                              <span>{option.optionText}</span>
                              {option.isCorrect && <strong>Correct</strong>}
                            </div>
                          ))}
                      </div>
                    )}

                    {question.questionType === "TRUE_FALSE" && (
                      <p className="question-correct-answer">
                        Correct answer:{" "}
                        <strong>
                          {question.answer?.correctBoolean ? "True" : "False"}
                        </strong>
                      </p>
                    )}

                    {question.questionType === "SHORT_ANSWER" && (
                      <p className="question-correct-answer">
                        Expected answer:{" "}
                        <strong>
                          {question.answer?.expectedAnswer || "Not provided"}
                        </strong>
                      </p>
                    )}

                    {question.explanation && (
                      <p className="question-explanation">
                        Explanation: {question.explanation}
                      </p>
                    )}

                    <div className="question-actions">
                      <button
                        type="button"
                        onClick={() => handleEdit(question)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="question-delete"
                        disabled={deletingId === question.id}
                        onClick={() => handleDelete(question.id)}
                      >
                        {deletingId === question.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
