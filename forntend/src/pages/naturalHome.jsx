import { useRef, useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./naturalHome.css";
import "./Notifications.css";
import applogo from "../assets/images/Study Smarter Not Harder.png";
import bell from "../assets/icons/bell-solid-full.svg";
import email from "../assets/icons/envelope-regular-full.svg";
import user from "../assets/icons/user-solid-full.svg";
import bellslash from "../assets/icons/bell-slash-solid-full.svg";
import department from "../assets/icons/graduation.svg";
import timer from "../assets/icons/timer-clock.svg";
import checkmark from "../assets/icons/check-solid-full.svg";
import scanphoto from "../assets/icons/camera-regular-full.svg";
import bookico from "../assets/icons/book-open.svg";
import homeico from "../assets/icons/home.svg";
import { getDepartments } from "../services/departmentService";
import { API_BASE_URL } from "../config/api";

import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/notificationService";

function Home() {
  const navigate = useNavigate();
  const fileInput = useRef(null);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [activeLink, setActiveLink] = useState("home");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [notificationError, setNotificationError] = useState("");
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [departmentError, setDepartmentError] = useState("");
  const [depts, setDepts] = useState([]);
  const loadUnreadCount = useCallback(async () => {
    try {
      const result = await getUnreadNotificationCount();
      setUnreadCount(result.unreadCount);
    } catch (error) {
      console.error("Failed to load unread count:", error);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoadingNotifications(true);
    setNotificationError("");
    try {
      const result = await getNotifications();
      setNotifications(Array.isArray(result) ? result : []);
    } catch (error) {
      setNotificationError(error.message);
    } finally {
      setLoadingNotifications(false);
    }
  }, []);

  const categories = [
    { label: "All", value: "All" },
    { label: "Natural Sciences", value: "NATURAL" },
    { label: "Social Sciences", value: "SOCIAL" },
  ];

  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const profileRef = useRef(null);

  // Get authenticated user information
  const [studentUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem("user") || "{}");
    } catch {
      return {};
    }
  });

  const studentName =
    studentUser.username ||
    studentUser.name ||
    studentUser.fullName ||
    studentUser.email?.split("@")[0] ||
    "Student";

  const studentEmail = studentUser.email || "Student account";

  const studentInitial = studentName.trim().charAt(0).toUpperCase() || "S";

  // Close profile menu when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
    };
  }, []);

  // Logout
  const handleLogout = () => {
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("user");

    navigate("/login", { replace: true });
  };

  useEffect(() => {
    const initialLoadId = setTimeout(loadUnreadCount, 0);
    const intervalId = setInterval(loadUnreadCount, 120000);
    return () => {
      clearTimeout(initialLoadId);
      clearInterval(intervalId);
    };
  }, [loadUnreadCount]);

  useEffect(() => {
    async function loadDepartments() {
      try {
        setLoadingDepartments(true);
        setDepartmentError("");

        const result = await getDepartments();

        setDepts(Array.isArray(result) ? result : result.departments || []);
      } catch (error) {
        setDepartmentError(error.message || "Failed to load departments.");
      } finally {
        setLoadingDepartments(false);
      }
    }

    loadDepartments();
  }, []);

  const handleNotificationClick = async (notification) => {
    try {
      if (!notification.isRead) {
        await markNotificationAsRead(notification.id);

        setNotifications((previous) =>
          previous.map((item) =>
            item.id === notification.id ? { ...item, isRead: true } : item,
          ),
        );

        setUnreadCount((previous) => Math.max(0, previous - 1));
      }

      // We'll add navigation to the material page here.
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  const handleNotificationButtonClick = async () => {
    const nextState = !showNotifications;

    setShowNotifications(nextState);

    if (nextState) {
      await Promise.all([loadNotifications(), loadUnreadCount()]);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllNotificationsAsRead();

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          isRead: true,
        })),
      );

      setUnreadCount(0);
    } catch (error) {
      setNotificationError(error.message);
    }
  };

  async function handleDeleteNotification(id) {
    try {
      const token = sessionStorage.getItem("access_token");

      const response = await fetch(`${API_BASE_URL}/notifications/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Unable to dismiss notification.");
      }

      setNotifications((previous) => previous.filter((item) => item.id !== id));

      await loadUnreadCount();
    } catch (error) {
      console.error(error);
    }
  }

  const filtereddept = depts.filter((dept) => {
    const matchesCategory =
      activeCategory === "All" || dept.stream === activeCategory;

    const matchesSearch = dept.name
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  let availableCourse = 0;
  depts.forEach((dept) => {
    dept.code;
    availableCourse++;
  });

  function handleFileChange(event) {
    const file = event.target.files?.[0];

    if (file) {
      setSelectedFile(file);
    }
  }

  function handleScan() {
    if (!selectedFile) {
      fileInput.current?.click();
      return;
    }

    alert(
      `Selected: ${selectedFile.name}. Question scanning will be connected to the backend next.`,
    );
  }

  return (
    <div className="home-layout">
      <aside className="home-sidebar">
        <Link to="/" className="home-brand">
          <div className="applogo-bgc">
            <img className="brand-icon" src={applogo} />
          </div>
          <span className="logotext">UniExam</span>
        </Link>

        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <Link
            to="/naturalHome"
            className={`sidebar-link ${activeLink === "naturalHome" ? "active" : ""}`}
            onClick={() => {
              window.scrollTo({
                top: 0,
                behavior: "smooth",
              });
            }}
          >
            <span>
              <img src={homeico} alt="" />
            </span>{" "}
            Overview
          </Link>

          <button
            className={`sidebar-link ${activeLink === "courses" ? "active" : ""}`}
            onClick={() => {
              document.getElementById("courses")?.scrollIntoView({
                behavior: "smooth",
              });
              setActiveLink("courses");
            }}
          >
            <span>
              <img src={bookico} alt="book icon" />
            </span>{" "}
            My Courses
          </button>

          <button
            className={`sidebar-link ${activeLink === "History" ? "active" : ""}`}
            onClick={() => {
              navigate("/activity");
            }}
          >
            <span>◷</span> Study History
          </button>

          <button
            className="sidebar-link"
            onClick={() => {
              navigate("/ai-assistant");
            }}
          >
            <span className="menu-item-icon">✦</span>
            UniEaxm ai
          </button>
        </nav>
      </aside>

      <main className="home-main">
        <header className="home-topbar">
          <div>
            <p className="topbar-caption">YOUR LEARNING SPACE</p>
          </div>

          <div className="topbar-actions notification-wrapper">
            <button
              className="notification-button"
              aria-label="Notifications"
              title="Notifications"
              onClick={handleNotificationButtonClick}
            >
              <img src={bell} alt="Notifications icon" />

              {unreadCount > 0 && (
                <span className="notification-badge">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="notification-dropdown">
                <div className="notification-header">
                  <div className="notification-heading">
                    <h3>Notifications</h3>
                    <span className="notification-count">
                      {unreadCount} unread
                    </span>
                  </div>

                  <button
                    type="button"
                    className="notification-close"
                    aria-label="Close notifications"
                    onClick={() => setShowNotifications(false)}
                  >
                    &times;
                  </button>
                </div>

                {unreadCount > 0 && (
                  <div className="notification-toolbar">
                    <button type="button" onClick={handleMarkAllAsRead}>
                      Mark all as read
                    </button>
                  </div>
                )}

                {loadingNotifications ? (
                  <p className="notification-state">Loading notifications...</p>
                ) : notificationError ? (
                  <p className="notification-state notification-error">
                    {notificationError}
                  </p>
                ) : notifications.length === 0 ? (
                  <div className="notification-empty">
                    <div className="notification-empty-icon">
                      <img src={bellslash} alt="bellslash icon" />
                    </div>
                    <strong>Stay Tuned!!</strong>
                    <p>New study materials and questions will appear here.</p>
                  </div>
                ) : (
                  <div className="notification-list">
                    {notifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`notification-item ${
                          notification.isRead ? "read" : "unread"
                        }`}
                      >
                        <button
                          type="button"
                          className="notification-content"
                          onClick={() => handleNotificationClick(notification)}
                        >
                          <div className="notification-type-icon">
                            {notification.type === "MATERIAL" ? "📘" : "❓"}
                          </div>

                          <div className="notification-details">
                            <div className="notification-title-row">
                              <strong>{notification.title}</strong>
                              {!notification.isRead && (
                                <span className="unread-indicator" />
                              )}
                            </div>

                            <p>{notification.message}</p>

                            <small>
                              {new Date(
                                notification.createdAt,
                              ).toLocaleString()}
                            </small>
                          </div>
                        </button>

                        <button
                          type="button"
                          className="notification-dismiss"
                          aria-label="Dismiss notification"
                          title="Dismiss notification"
                          onClick={() =>
                            handleDeleteNotification(notification.id)
                          }
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="student-profile-wrapper" ref={profileRef}>
              <button
                className={`profile-button ${showProfileMenu ? "profile-active" : ""}`}
                onClick={() => setShowProfileMenu((previous) => !previous)}
                aria-expanded={showProfileMenu}
                aria-label="Open student profile menu"
              >
                <span className="profile-avatar">{studentInitial}</span>

                <span className="profile-info">
                  <span className="profile-name">{studentName}</span>
                  <span className="profile-role">Student account</span>
                </span>
              </button>

              {showProfileMenu && (
                <div className="profile-dropdown">
                  {/* Profile header */}
                  <div className="profile-dropdown-header">
                    <div className="profile-dropdown-avatar">
                      {studentInitial}
                    </div>

                    <div className="profile-dropdown-user">
                      <h3>{studentName}</h3>
                      <p>{studentEmail}</p>
                      <span className="profile-status">
                        <span className="status-dot"></span>
                        Active student
                      </span>
                    </div>
                  </div>

                  <div className="profile-dropdown-divider"></div>

                  {/* Account information */}
                  <div className="profile-account-info">
                    <span className="profile-section-label">MY ACCOUNT</span>

                    <div className="profile-detail-row">
                      <span className="profile-detail-icon">
                        <img src={user} alt="user icon" />
                      </span>
                      <div>
                        <small>Username</small>
                        <p>{studentName}</p>
                      </div>
                    </div>

                    <div className="profile-detail-row">
                      <span className="profile-detail-icon">
                        <img src={email} alt="email icon" />
                      </span>
                      <div>
                        <small>Email address</small>
                        <p>{studentEmail}</p>
                      </div>
                    </div>
                  </div>

                  <div className="profile-dropdown-divider"></div>

                  {/* Quick actions */}
                  <div className="profile-menu-actions">
                    <button
                      className="profile-menu-item"
                      onClick={() => {
                        setShowProfileMenu(false);
                        navigate("/ai-assistant");
                      }}
                    >
                      <span className="menu-item-icon">✦</span>
                      <span>UniExam AI Assistant</span>
                      <span className="menu-item-arrow">›</span>
                    </button>

                    <button
                      className="profile-menu-item logout-item"
                      onClick={handleLogout}
                    >
                      <span className="menu-item-icon">↪</span>
                      <span>Sign out</span>
                    </button>
                  </div>

                  <div className="profile-dropdown-footer">
                    UniExam · Student Portal
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <section className="home-welcome" id="topHome">
          <div className="welcome-content">
            <span className="welcome-badge">
              <span>✦</span> YOUR NEXT CHAPTER STARTS HERE
            </span>

            <h2>
              Learn with purpose.
              <br />
              <span>Achieve more.</span>
            </h2>

            <p>
              Your learning journey, all in one place. Explore courses, practice
              questions, and prepare for your exams.
            </p>

            <div className="welcome-actions">
              <button
                className="primary-home-button"
                onClick={() =>
                  document.getElementById("courses")?.scrollIntoView({
                    behavior: "smooth",
                  })
                }
              >
                Explore Courses
              </button>

              <button className="secondary-home-button" onClick={handleScan}>
                <img src={scanphoto} /> Scan a Question
              </button>

              <input
                ref={fileInput}
                type="file"
                accept="image/*,.pdf"
                className="home-file-input"
                onChange={handleFileChange}
              />
            </div>

            {selectedFile && (
              <p className="selected-file">Selected: {selectedFile.name}</p>
            )}
          </div>

          <div className="welcome-art" aria-hidden="true">
            <div className="art-orbit orbit-one" />
            <div className="art-orbit orbit-two" />

            <div className="art-book">
              <div className="book-spine" />
              <span className="book-symbol">UniExam</span>
              <span className="book-lines" />
              <span className="book-lines short" />
              <span className="book-lines" />
            </div>

            <div className="floating-note note-top">
              <span>✦</span> Keep growing
            </div>

            <div className="floating-note note-bottom">
              <span>✓</span> You've got this!
            </div>

            <span className="art-star star-one">✦</span>
            <span className="art-star star-two">✧</span>
          </div>
        </section>

        <section className="home-stats" aria-label="Study statistics">
          <article className="stat-card">
            <img className="stat-card-icon stat-violet" src={department} />
            <div>
              <p>Available departments</p>
              <h3>{availableCourse}</h3>
              <span className="stat-note">Explore your field</span>
            </div>
          </article>

          <article className="stat-card">
            <img className="stat-card-icon stat-green" src={checkmark} />
            <div>
              <p>Questions practiced</p>
              <h3>0</h3>
              <span className="stat-note">Your journey starts now</span>
            </div>
          </article>

          <article className="stat-card">
            <img className="stat-card-icon stat-or" src={timer} />
            <div>
              <p>Study time</p>
              <h3>0 hrs</h3>
              <span className="stat-note">Every minute counts</span>
            </div>
          </article>
        </section>

        <section className="courses-section" id="courses">
          <div className="section-heading">
            <div>
              <h2>Explore departments</h2>
              <p className="section-description">
                Choose your field and discover courses to study.
              </p>
            </div>
          </div>

          <div className="course-toolbar">
            <div className="course-search">
              <span>⌕</span>
              <input
                type="search"
                placeholder="Search departments..."
                aria-label="Search departments"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="category-filters" aria-label="Filter departments">
              {categories.map((category) => (
                <button
                  key={category.value}
                  className={`filter-button ${
                    activeCategory === category.value ? "selected" : ""
                  }`}
                  onClick={() => setActiveCategory(category.value)}
                  aria-pressed={activeCategory === category.value}
                >
                  {category.label}
                </button>
              ))}
            </div>
          </div>
          {loadingDepartments && <p>Loading departments...</p>}

          {departmentError && <p>{departmentError}</p>}
          <div className="course-grid">
            {filtereddept.map((dept) => (
              <button
                key={dept.id}
                onClick={() => navigate(`/department/${dept.id}`)}
              >
                <article
                  className="course-card"
                  style={{
                    backgroundImage: dept.imageUrl
                      ? `linear-gradient(rgba(0, 0, 0, 0.45), rgba(0, 0, 0, 0.65)), url("${dept.imageUrl}")`
                      : "none",
                  }}
                >
                  <h3>{dept.name}</h3>
                  <p>Explore available courses</p>
                </article>
              </button>
            ))}
          </div>

          {filtereddept.length === 0 && (
            <div className="empty-courses">
              <span>⌕</span>
              <h3>No departments found</h3>
              <p>Try a different search or category.</p>
              <button
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All");
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>

        <section className="home-bottom-banner">
          <div>
            <h3>Ready to test your knowledge?</h3>
            <p>Practice quizzes and mock exams are coming to UniExam.</p>
          </div>
        </section>

        <footer className="home-footer">
          <span>© {new Date().getFullYear()} UniExam</span>
          <span>Making Every Study Session Count.</span>
        </footer>
      </main>
    </div>
  );
}

export default Home;
