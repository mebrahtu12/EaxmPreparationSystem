import { useRef, useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import "./departmentPage.css";
import applogo from "../assets/images/Study Smarter Not Harder.png";
import camera from "../assets/icons/camera-regular-full.svg";
import homeico from "../assets/icons/home.svg";
import bookico from "../assets/icons/book-open.svg";
import { getDepartment } from "../services/departmentService";
import { getProgramsByDepartment } from "../services/programService";

function DepartmentPage() {
  const { departmentId } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [department, setDepartment] = useState(null);
  const [programs, setPrograms] = useState([]);

  const [search] = useState("");
  // const [showSettings, setShowSettings] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [message, setMessage] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch department and its programs
  useEffect(() => {
    let isMounted = true;

    const loadDepartmentData = async () => {
      try {
        setLoading(true);
        setError("");

        const [departmentResult, programsResult] = await Promise.all([
          getDepartment(departmentId),
          getProgramsByDepartment(departmentId),
        ]);

        if (!isMounted) return;

        // Department API returns { message, department }
        const departmentData = departmentResult.department || departmentResult;

        // Programs API returns { message, total, programs }
        const programsData = programsResult.programs || [];

        if (!departmentData || !departmentData.id) {
          throw new Error("Department not found.");
        }

        setDepartment(departmentData);
        setPrograms(programsData);
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load department information.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (departmentId) {
      loadDepartmentData();
    }

    return () => {
      isMounted = false;
    };
  }, [departmentId]);

  // Filter programs
  const filteredPrograms = programs.filter((program) =>
    program.name.toLowerCase().includes(search.toLowerCase()),
  );

  // Handle question image upload
  const handleImage = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please select an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setMessage("Please choose an image smaller than 10 MB.");
      event.target.value = "";
      return;
    }

    if (selectedImage) {
      URL.revokeObjectURL(selectedImage);
    }

    setSelectedImage(URL.createObjectURL(file));
    setMessage(
      "Image selected. Connect your question-solving backend to analyze it.",
    );

    event.target.value = "";
  };

  // Open selected program
  const openProgram = (program) => {
    navigate(
      `/department/${departmentId}/program/${encodeURIComponent(program.name)}`,
    );
  };

  // Loading state
  if (loading) {
    return (
      <main className="department-not-found">
        <h2>Loading department...</h2>
      </main>
    );
  }

  // Error state
  if (error || !department) {
    return (
      <main className="department-not-found">
        <h1>Department not found</h1>
        <p>{error || "Please choose a department from the home page."}</p>
        <Link to="/naturalHome">Back to departments</Link>
      </main>
    );
  }

  return (
    <div className="department-layout">
      <aside className="department-sidebar">
        <Link to="/naturalHome" className="department-brand">
          <img
            className="department-brand-icon"
            src={applogo}
            alt="UniExam logo"
          />
          <span>UniExam</span>
        </Link>

        <p className="sidebar-label">WORKSPACE</p>

        <Link to="/naturalHome" className="sidebar-link">
          <img src={homeico} alt="home_icon" />
          Dashboard
        </Link>

        <div className="sidebar-link active">
          <span>
            <img src={bookico} alt="book icon" />
          </span>{" "}
          {department.name}
        </div>

        <button
          className="sidebar-link sidebar-button"
          // onClick={() => setShowSettings(true)}
        >
          <span>⚙</span> Settings
        </button>

        <div className="sidebar-bottom">
          {" "}
          <div className="sidebar-avatar">s</div>
          <div>
            <strong>Student</strong>
            <p>Exam preparation</p>
          </div>
        </div>
      </aside>

      <main className="department-main">
        <section
          className="department-welcome"
          style={{
            backgroundImage: department.imageUrl
              ? `url("${department.imageUrl}")`
              : "none",
          }}
        ></section>

        <p className="department-breadcrumb">School of {department.name}</p>

        <section className="program-section">
          <div className="section-heading">
            <div>
              <h2>Choose your program</h2>
              <p>Select a field to explore its courses.</p>
            </div>

            <span className="program-count">
              {filteredPrograms.length} programs
            </span>
          </div>

          <div className="program-grid">
            {filteredPrograms.map((program) => (
              <button
                key={program.id}
                className="program-card"
                onClick={() => openProgram(program)}
              >
                <span className="program-icon">
                  {program.name
                    .split(" ")
                    .map((word) => word[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase()}
                </span>

                <span className="program-card-title">{program.name}</span>

                <span className="program-card-description">
                  Explore courses and study materials in {program.name}.
                </span>

                <span className="program-card-action">Explore program →</span>
              </button>
            ))}
          </div>

          {filteredPrograms.length === 0 && (
            <p className="empty-search">
              No programs available in this department yet.
            </p>
          )}
        </section>

        <section className="question-upload">
          <div>
            <span className="section-eyebrow">NEED HELP WITH A QUESTION?</span>

            <h2>Bring your exam question</h2>

            <p>Take a photo or upload an image of a question to get started.</p>
          </div>

          <input
            ref={fileInputRef}
            className="visually-hidden"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleImage}
          />

          <div className="upload-actions">
            <button
              className="primary-button"
              onClick={() => fileInputRef.current?.click()}
            >
              <img src={camera} alt="" />
              Scan Question
            </button>

            <button
              className="secondary-button"
              onClick={() => fileInputRef.current?.click()}
            >
              ↑ Upload image
            </button>
          </div>

          {message && <p className="upload-message">{message}</p>}

          {selectedImage && (
            <div className="image-preview">
              <img src={selectedImage} alt="Selected exam question" />

              <button
                className="secondary-button"
                onClick={() => {
                  URL.revokeObjectURL(selectedImage);
                  setSelectedImage(null);
                  setMessage("");
                }}
              >
                Remove image
              </button>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default DepartmentPage;
