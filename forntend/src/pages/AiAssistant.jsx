import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import moonicon from "../assets/icons/moon-regular-full.svg";
import sunicon from "../assets/icons/sun-solid-full.svg";
import message from "../assets/icons/message-regular-full.svg";
import deleteicon from "../assets/icons/trash-can-solid-full.svg";

import {
  getConversations,
  createConversation,
  getConversation,
  deleteConversation,
  sendAiMessage,
} from "../services/aiService";

import "./ai-assistant.css";

function AiAssistant() {
  const navigate = useNavigate();

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [language, setLanguage] = useState("en");

  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [showDeletePopup, setShowDeletePopup] = useState(false);
  const [conversationToDelete, setConversationToDelete] = useState(null);

  // Independent AI theme: light or dark
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem("ai-theme") || "light";
  });

  const toggleTheme = () => {
    setTheme((currentTheme) => {
      const newTheme = currentTheme === "light" ? "dark" : "light";

      localStorage.setItem("ai-theme", newTheme);

      return newTheme;
    });
  };

  const loadConversations = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await getConversations();
      const items = result.conversations || [];

      setConversations(items);

      return items;
    } catch (err) {
      setError(err.message || "Could not load conversations.");
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const openConversation = async (conversationId) => {
    try {
      setError("");
      setLoading(true);

      const result = await getConversation(conversationId);

      setActiveConversationId(conversationId);
      setMessages(result.conversation.messages || []);
    } catch (err) {
      setError(err.message || "Could not open this conversation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadConversations();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadConversations]);

  const handleNewChat = async () => {
    try {
      setError("");
      setLoading(true);

      const result = await createConversation();
      const conversation = result.conversation;

      setActiveConversationId(conversation.id);
      setMessages([]);
      setInput("");

      await loadConversations();
    } catch (err) {
      setError(err.message || "Could not create a new conversation.");
    } finally {
      setLoading(false);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();

    const message = input.trim();

    if (!message || sending) return;

    let conversationId = activeConversationId;

    try {
      setError("");
      setSending(true);
      setInput("");

      if (!conversationId) {
        const created = await createConversation();
        conversationId = created.conversation.id;

        setActiveConversationId(conversationId);
      }

      setMessages((previous) => [
        ...previous,
        {
          id: `temporary-${Date.now()}`,
          role: "USER",
          content: message,
        },
      ]);

      const result = await sendAiMessage({
        conversationId,
        message,
        language,
      });

      setMessages((previous) => [
        ...previous,
        {
          id: `assistant-${Date.now()}`,
          role: "ASSISTANT",
          content: result.reply,
        },
      ]);

      await loadConversations();
    } catch (err) {
      setError(err.message || "Could not send your message.");
      setInput(message);
    } finally {
      setSending(false);
    }
  };

  const handleDeleteConversation = (conversationId) => {
    setConversationToDelete(conversationId);
    setShowDeletePopup(true);
  };

  const confirmDeleteConversation = async () => {
    if (!conversationToDelete) return;

    try {
      await deleteConversation(conversationToDelete);

      setConversations((previous) =>
        previous.filter((item) => item.id !== conversationToDelete),
      );

      if (activeConversationId === conversationToDelete) {
        setActiveConversationId(null);
        setMessages([]);
      }

      setShowDeletePopup(false);
      setConversationToDelete(null);
    } catch (error) {
      setError(error.message || "Failed to delete conversation.");
      setShowDeletePopup(false);
      setConversationToDelete(null);
    }
  };

  const cancelDeleteConversation = () => {
    setShowDeletePopup(false);
    setConversationToDelete(null);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage(event);
    }
  };

  return (
    <div className={`ai-assistant-page ${theme}`}>
      {/* SIDEBAR */}
      <aside className="ai-sidebar">
        <div className="ai-sidebar-header">
          <div className="ai-brand">
            <div className="ai-brand-icon">AI</div>

            <div>
              <h2>UniExam AI</h2>
              <span>Your study assistant</span>
            </div>
          </div>

          <button
            className="ai-back-button"
            onClick={() => navigate("/naturalHome")}
          >
            ← Back to Home
          </button>

          <button
            className="ai-new-chat"
            onClick={handleNewChat}
            disabled={loading}
          >
            + New Chat
          </button>
        </div>

        <div className="ai-history">
          <h3>Recent conversations</h3>

          {conversations.length === 0 && !loading && (
            <p className="ai-empty-history">No conversations yet.</p>
          )}

          {conversations.map((conversation) => (
            <div
              key={conversation.id}
              className={`ai-history-item ${
                activeConversationId === conversation.id ? "active" : ""
              }`}
            >
              <button
                className="ai-history-title"
                onClick={() => openConversation(conversation.id)}
              >
                <img src={message} alt="message icon" />
                <span>{conversation.title}</span>
              </button>

              <button
                className="ai-delete-button"
                title="Delete conversation"
                onClick={() => handleDeleteConversation(conversation.id)}
              >
                ×
              </button>
            </div>
          ))}

          {showDeletePopup && (
            <div
              className="ai-modal-overlay"
              onClick={cancelDeleteConversation}
            >
              <div
                className="ai-delete-modal"
                onClick={(event) => event.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-modal-title"
              >
                <div className="ai-delete-icon">
                  <img src={deleteicon} alt="delete icon" />
                </div>

                <h3 id="delete-modal-title">Delete conversation?</h3>

                <p>
                  Are you sure you want to delete this conversation? This action
                  cannot be undone.
                </p>

                <div className="ai-delete-actions">
                  <button
                    type="button"
                    className="ai-cancel-delete"
                    onClick={cancelDeleteConversation}
                  >
                    Cancel
                  </button>

                  <button
                    type="button"
                    className="ai-confirm-delete"
                    onClick={confirmDeleteConversation}
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* MAIN CHAT AREA */}
      <main className="ai-main">
        <header className="ai-topbar">
          <div className="ai-topbar-title">
            <h2>AI Study Assistant</h2>
            <p>Learn, understand and prepare for your exams.</p>
          </div>

          <div className="ai-topbar-actions">
            {/* LANGUAGE SELECTOR */}
            <select
              className="ai-language-select"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              aria-label="Response language"
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
            </select>

            {/* DARK/LIGHT THEME TOGGLE */}
            <button
              className="ai-theme-toggle"
              onClick={toggleTheme}
              title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              aria-label="Toggle AI theme"
              type="button"
            >
              <img
                src={theme === "light" ? moonicon : sunicon}
                alt="dark mode toggle icons"
              />
            </button>
          </div>
        </header>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="ai-error">
            {error}

            <button onClick={() => setError("")} aria-label="Close error">
              ×
            </button>
          </div>
        )}

        {/* MESSAGES */}
        <section className="ai-messages">
          {messages.length === 0 && !loading && (
            <div className="ai-welcome">
              <div className="ai-welcome-icon">✦</div>

              <h1>How can I help you study?</h1>

              <p>
                Ask me about university subjects, study materials, academic
                concepts or practice questions.
              </p>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={`ai-message ${
                message.role === "USER" ? "user-message" : "assistant-message"
              }`}
            >
              <div className="ai-message-avatar">
                {message.role === "USER" ? "YOU" : "AI"}
              </div>

              <div className="ai-message-content">
                <strong>
                  {message.role === "USER" ? "You" : "UniExam AI"}
                </strong>
                <p>{message.content}</p>
              </div>
            </div>
          ))}

          {sending && (
            <div className="ai-typing">UniExam AI is thinking...</div>
          )}
        </section>

        {/* MESSAGE INPUT */}
        <form className="ai-input-area" onSubmit={handleSendMessage}>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask UniExam AI anything..."
            rows={2}
            disabled={sending}
          />

          <div className="ai-input-footer">
            <span>Enter to send · Shift + Enter for a new line</span>

            <button type="submit" disabled={!input.trim() || sending}>
              {sending ? "Sending..." : "Send ↑"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default AiAssistant;
