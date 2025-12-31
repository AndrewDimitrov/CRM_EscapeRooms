"use client";

import React, { useState, useEffect } from "react";
import {
  Sun,
  Moon,
  Download,
  Upload,
  Edit2,
  Trash2,
  X,
  Check,
  Search,
  Copy,
} from "lucide-react";

const PROVIDERS = ["WordPress", "Wix", "Squarespace", "Other"];
const STAGES = [
  "Contacted",
  "Currently Discussing",
  "Maybe in the future",
  "Users",
  "Unsubscribed/Not Interested",
  "Unresponsive",
];

const STAGE_COLORS = {
  "Contacted": "#3b82f6",
  "Currently Discussing": "#8b5cf6",
  "Maybe in the future": "#f59e0b",
  Users: "#10b981",
  "Unsubscribed/Not Interested": "#ef4444",
  Unresponsive: "#9ca3af",
};

const CARD_COLORS = [
  "#3b82f6",
  "#8b5cf6",
  "#f59e0b",
  "#10b981",
  "#ef4444",
  "#06b6d4",
  "#ec4899",
  "#f97316",
  "#14b8a6",
  "#a855f7",
];

// Function to get consistent color for a contact
const getContactColor = (contactId) => {
  return CARD_COLORS[contactId % CARD_COLORS.length];
};

export default function CRMTracker() {
  const [theme, setTheme] = useState("light");
  const [contacts, setContacts] = useState([]);
  const [filteredContacts, setFilteredContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedContact, setDraggedContact] = useState(null);
  const [editingContact, setEditingContact] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState(null);
  const [showLogs, setShowLogs] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [touchStartPos, setTouchStartPos] = useState(null);
  const [isDraggingTouch, setIsDraggingTouch] = useState(false);
  const [copiedContactId, setCopiedContactId] = useState(null);

  const [formData, setFormData] = useState({
    name: "",
    url: "",
    provider: "WordPress",
    otherProvider: "",
    additionalInfo: "",
  });

  const [filters, setFilters] = useState({
    name: "",
    url: "",
    provider: "",
    additionalInfo: "",
  });

  useEffect(() => {
    const token = sessionStorage.getItem("crm_token");
    if (!token) {
      window.location.href = "/login";
      return;
    }
    setAuthToken(token);
    setIsAuthenticated(true);
  }, []);

  useEffect(() => {
    if (authToken) {
      loadContacts();
      const interval = setInterval(loadContacts, 3000);
      return () => clearInterval(interval);
    }
  }, [authToken]);

  useEffect(() => {
    document.body.className = theme === "light" ? "light-theme" : "";
  }, [theme]);

  useEffect(() => {
    applyFilters();
  }, [contacts, filters]);

  const applyFilters = () => {
    let filtered = [...contacts];

    if (filters.name) {
      filtered = filtered.filter((c) =>
        c.name.toLowerCase().includes(filters.name.toLowerCase())
      );
    }
    if (filters.url) {
      filtered = filtered.filter((c) =>
        c.url.toLowerCase().includes(filters.url.toLowerCase())
      );
    }
    if (filters.provider) {
      filtered = filtered.filter(
        (c) =>
          c.provider &&
          c.provider.toLowerCase().includes(filters.provider.toLowerCase())
      );
    }
    if (filters.additionalInfo) {
      filtered = filtered.filter(
        (c) =>
          c.additionalInfo &&
          c.additionalInfo
            .toLowerCase()
            .includes(filters.additionalInfo.toLowerCase())
      );
    }

    setFilteredContacts(filtered);
  };

  const handleTouchStart = (e, contact) => {
    if (editingContact === contact.id) return;

    const touch = e.touches[0];
    setTouchStartPos({ x: touch.clientX, y: touch.clientY });
    setDraggedContact(contact);
    setIsDraggingTouch(false);
  };

  const handleTouchMove = (e) => {
    if (!draggedContact || !touchStartPos) return;

    const touch = e.touches[0];
    const deltaX = Math.abs(touch.clientX - touchStartPos.x);
    const deltaY = Math.abs(touch.clientY - touchStartPos.y);

    // Start dragging if moved more than 10px
    if (deltaX > 10 || deltaY > 10) {
      setIsDraggingTouch(true);
    }
  };

  const handleTouchEnd = (e, newStage) => {
    if (!draggedContact || !isDraggingTouch) {
      setDraggedContact(null);
      setTouchStartPos(null);
      setIsDraggingTouch(false);
      return;
    }

    const touch = e.changedTouches[0];
    const element = document.elementFromPoint(touch.clientX, touch.clientY);

    // Find the stage column
    let stageColumn = element;
    while (stageColumn && !stageColumn.dataset.stage) {
      stageColumn = stageColumn.parentElement;
    }

    if (stageColumn && stageColumn.dataset.stage) {
      const targetStage = stageColumn.dataset.stage;
      if (draggedContact.stage !== targetStage) {
        updateContactStage(draggedContact.id, targetStage);
      }
    }

    setDraggedContact(null);
    setTouchStartPos(null);
    setIsDraggingTouch(false);
  };

  const loadContacts = async () => {
    try {
      const response = await fetch("/api/contacts", {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await response.json();

      if (response.status === 401) {
        // Unauthorized - redirect to login
        sessionStorage.removeItem("crm_token");
        window.location.href = "/login";
        return;
      }

      setContacts(data.contacts || []);
    } catch (error) {
      console.error("Error loading contacts:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveContact = async (contact) => {
    try {
      await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ action: "add", contact }),
      });
      await loadContacts();
    } catch (error) {
      console.error("Error saving contact:", error);
      alert("Failed to save contact");
    }
  };

  const updateContact = async (contact) => {
    try {
      await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ action: "updateFull", contact }),
      });
      await loadContacts();
      setEditingContact(null);
    } catch (error) {
      console.error("Error updating contact:", error);
      alert("Failed to update contact");
    }
  };

  const deleteContact = async (contactId) => {
    if (!confirm("Are you sure you want to delete this contact?")) return;

    try {
      await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ action: "delete", contactId }),
      });
      await loadContacts();
    } catch (error) {
      console.error("Error deleting contact:", error);
      alert("Failed to delete contact");
    }
  };

  const updateContactStage = async (contactId, newStage) => {
    try {
      await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          action: "update",
          contact: { id: contactId, stage: newStage },
        }),
      });
      await loadContacts();
    } catch (error) {
      console.error("Error updating contact:", error);
    }
  };

  const handleAdd = () => {
    if (!formData.name || !formData.url) {
      alert("Please fill in Name and URL fields");
      return;
    }

    const newContact = {
      id: Date.now(),
      name: formData.name,
      url: formData.url,
      provider:
        formData.provider === "Other"
          ? formData.otherProvider
          : formData.provider,
      additionalInfo: formData.additionalInfo,
      stage: STAGES[0],
    };

    saveContact(newContact);
    setFormData({
      name: "",
      url: "",
      provider: "",
      otherProvider: "",
      additionalInfo: "",
    });
  };

  const startEditing = (contact) => {
    setEditingContact(contact.id);
    setEditForm({
      name: contact.name,
      url: contact.url,
      provider: PROVIDERS.includes(contact.provider)
        ? contact.provider
        : "Other",
      otherProvider: !PROVIDERS.includes(contact.provider)
        ? contact.provider
        : "",
      additionalInfo: contact.additionalInfo || "",
      stage: contact.stage,
    });
  };

  const saveEdit = () => {
    const updatedContact = {
      id: editingContact,
      name: editForm.name,
      url: editForm.url,
      provider:
        editForm.provider === "Other"
          ? editForm.otherProvider
          : editForm.provider,
      additionalInfo: editForm.additionalInfo,
      stage: editForm.stage,
    };
    updateContact(updatedContact);
  };

  const handleDragStart = (e, contact) => {
    setDraggedContact(contact);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e, newStage) => {
    e.preventDefault();
    if (draggedContact && draggedContact.stage !== newStage) {
      updateContactStage(draggedContact.id, newStage);
      setDraggedContact(null);
    }
  };

  const exportData = () => {
    const dataStr = JSON.stringify(contacts, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "crm-contacts.json";
    link.click();
  };

  const importData = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          await fetch("/api/contacts", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ action: "replace", contacts: imported }),
          });
          await loadContacts();
          alert("Data imported successfully!");
        } catch (error) {
          alert("Error importing data");
        }
      };
      reader.readAsText(file);
    }
  };

  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const response = await fetch("/api/logs", {
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
      });
      const data = await response.json();
      setLogs(data.logs || []);
    } catch (error) {
      console.error("Error loading logs:", error);
    } finally {
      setLoadingLogs(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getActionColor = (action) => {
    switch (action) {
      case "ADD_CONTACT":
        return "#10b981";
      case "UPDATE_CONTACT":
        return "#3b82f6";
      case "UPDATE_STAGE":
        return "#8b5cf6";
      case "DELETE_CONTACT":
        return "#ef4444";
      case "IMPORT_DATA":
        return "#f59e0b";
      default:
        return "var(--text-secondary)";
    }
  };

  const copyContactInfo = (contact) => {
    const info = `Name: ${contact.name}
URL: ${contact.url}
Provider: ${contact.provider || "N/A"}
Additional Info: ${contact.additionalInfo || "N/A"}
Stage: ${contact.stage}`;

    navigator.clipboard
      .writeText(info)
      .then(() => {
        setCopiedContactId(contact.id);
        setTimeout(() => {
          setCopiedContactId(null);
        }, 2000); // Show tick for 2 seconds
      })
      .catch((err) => {
        console.error("Failed to copy:", err);
        alert("Failed to copy to clipboard");
      });
  };

  if (loading || !isAuthenticated) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-primary)",
        }}
      >
        <div style={{ fontSize: "1.25rem" }}>Loading...</div>
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        padding: "3rem 2rem",
        position: "relative",
        zIndex: 1,
      }}
    >
      <div style={{ maxWidth: "1600px", margin: "0 auto" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "3rem",
          }}
        >
          <h1
            style={{
              fontSize: "2.5rem",
              fontWeight: "600",
              letterSpacing: "0.1em",
              color: "var(--text-primary)",
            }}
          >
            CRM TRACKER
          </h1>
          <button
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            style={{
              padding: "0.75rem",
              borderRadius: "0.5rem",
              background: "var(--surface-color)",
              border: "1px solid var(--border-color)",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--text-primary)",
              transition: "all 0.2s",
            }}
            onMouseOver={(e) =>
              (e.currentTarget.style.background = "var(--hover-bg)")
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.background = "var(--surface-color)")
            }
          >
            {theme === "light" ? <Moon size={20} /> : <Sun size={20} />}
          </button>
        </div>

        {/* Form */}
        <div
          style={{
            padding: "2rem",
            borderRadius: "0.75rem",
            background: "var(--surface-color)",
            border: "1px solid var(--border-color)",
            marginBottom: "2rem",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "1rem",
              alignItems: "end",
            }}
          >
            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  marginBottom: "0.5rem",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: "500",
                }}
              >
                NAME
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter name..."
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  border: "1px solid var(--border-color)",
                  borderRadius: "0.5rem",
                  background: "var(--bg-color)",
                  color: "var(--text-primary)",
                  fontSize: "0.95rem",
                  outline: "none",
                  transition: "border 0.2s",
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--text-secondary)")
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = "var(--border-color)")
                }
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  marginBottom: "0.5rem",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: "500",
                }}
              >
                URL
              </label>
              <input
                type="text"
                value={formData.url}
                onChange={(e) =>
                  setFormData({ ...formData, url: e.target.value })
                }
                placeholder="Enter URL..."
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  border: "1px solid var(--border-color)",
                  borderRadius: "0.5rem",
                  background: "var(--bg-color)",
                  color: "var(--text-primary)",
                  fontSize: "0.95rem",
                  outline: "none",
                  transition: "border 0.2s",
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--text-secondary)")
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = "var(--border-color)")
                }
              />
            </div>

            <div>
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  marginBottom: "0.5rem",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: "500",
                }}
              >
                PROVIDER
              </label>
              <select
                value={formData.provider}
                onChange={(e) =>
                  setFormData({ ...formData, provider: e.target.value })
                }
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  border: "1px solid var(--border-color)",
                  borderRadius: "0.5rem",
                  background: "var(--bg-color)",
                  color: "var(--text-primary)",
                  fontSize: "0.95rem",
                  outline: "none",
                  cursor: "pointer",
                  transition: "border 0.2s",
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--text-secondary)")
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = "var(--border-color)")
                }
              >
                <option value="">Select...</option>
                {PROVIDERS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            {formData.provider === "Other" && (
              <div>
                <label
                  style={{
                    display: "block",
                    fontSize: "0.75rem",
                    marginBottom: "0.5rem",
                    color: "var(--text-secondary)",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                    fontWeight: "500",
                  }}
                >
                  OTHER PROVIDER
                </label>
                <input
                  type="text"
                  value={formData.otherProvider}
                  onChange={(e) =>
                    setFormData({ ...formData, otherProvider: e.target.value })
                  }
                  placeholder="Specify provider..."
                  style={{
                    width: "100%",
                    padding: "0.75rem",
                    border: "1px solid var(--border-color)",
                    borderRadius: "0.5rem",
                    background: "var(--bg-color)",
                    color: "var(--text-primary)",
                    fontSize: "0.95rem",
                    outline: "none",
                    transition: "border 0.2s",
                  }}
                  onFocus={(e) =>
                    (e.target.style.borderColor = "var(--text-secondary)")
                  }
                  onBlur={(e) =>
                    (e.target.style.borderColor = "var(--border-color)")
                  }
                />
              </div>
            )}

            <div
              style={{
                gridColumn: formData.provider === "Other" ? "auto" : "span 2",
              }}
            >
              <label
                style={{
                  display: "block",
                  fontSize: "0.75rem",
                  marginBottom: "0.5rem",
                  color: "var(--text-secondary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                  fontWeight: "500",
                }}
              >
                ADDITIONAL INFO
              </label>
              <input
                type="text"
                value={formData.additionalInfo}
                onChange={(e) =>
                  setFormData({ ...formData, additionalInfo: e.target.value })
                }
                placeholder="Any notes..."
                style={{
                  width: "100%",
                  padding: "0.75rem",
                  border: "1px solid var(--border-color)",
                  borderRadius: "0.5rem",
                  background: "var(--bg-color)",
                  color: "var(--text-primary)",
                  fontSize: "0.95rem",
                  outline: "none",
                  transition: "border 0.2s",
                }}
                onFocus={(e) =>
                  (e.target.style.borderColor = "var(--text-secondary)")
                }
                onBlur={(e) =>
                  (e.target.style.borderColor = "var(--border-color)")
                }
              />
            </div>

            <button
              onClick={handleAdd}
              style={{
                padding: "0.75rem 2rem",
                borderRadius: "0.5rem",
                background: "var(--accent-color)",
                color: theme === "light" ? "#ffffff" : "#000000",
                border: "none",
                cursor: "pointer",
                fontWeight: "600",
                fontSize: "0.95rem",
                transition: "opacity 0.2s",
                letterSpacing: "0.02em",
              }}
              onMouseOver={(e) => (e.currentTarget.style.opacity = "0.8")}
              onMouseOut={(e) => (e.currentTarget.style.opacity = "1")}
            >
              Add
            </button>
          </div>
        </div>

        {/* Export/Import Buttons */}
        <div
          style={{
            display: "flex",
            gap: "1rem",
            justifyContent: "center",
            marginBottom: "2rem",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={exportData}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.875rem 1.75rem",
              borderRadius: "0.5rem",
              background: "var(--surface-color)",
              border: "1px solid var(--border-color)",
              color: "var(--text-primary)",
              cursor: "pointer",
              fontWeight: "500",
              fontSize: "0.95rem",
              transition: "all 0.2s",
            }}
            onMouseOver={(e) =>
              (e.currentTarget.style.background = "var(--hover-bg)")
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.background = "var(--surface-color)")
            }
          >
            <Download size={18} />
            Export Data
          </button>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.875rem 1.75rem",
              borderRadius: "0.5rem",
              background: "var(--surface-color)",
              border: "1px solid var(--border-color)",
              color: "var(--text-primary)",
              cursor: "pointer",
              fontWeight: "500",
              fontSize: "0.95rem",
              transition: "all 0.2s",
            }}
            onMouseOver={(e) =>
              (e.currentTarget.style.background = "var(--hover-bg)")
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.background = "var(--surface-color)")
            }
          >
            <Upload size={18} />
            Import Data
            <input
              type="file"
              accept=".json"
              onChange={importData}
              style={{ display: "none" }}
            />
          </label>

          <button
            onClick={() => {
              setShowLogs(!showLogs);
              if (!showLogs) loadLogs();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              padding: "0.875rem 1.75rem",
              borderRadius: "0.5rem",
              background: showLogs
                ? "var(--accent-color)"
                : "var(--surface-color)",
              border: "1px solid var(--border-color)",
              color: showLogs
                ? theme === "light"
                  ? "#ffffff"
                  : "#000000"
                : "var(--text-primary)",
              cursor: "pointer",
              fontWeight: "500",
              fontSize: "0.95rem",
              transition: "all 0.2s",
            }}
            onMouseOver={(e) => {
              if (!showLogs)
                e.currentTarget.style.background = "var(--hover-bg)";
            }}
            onMouseOut={(e) => {
              if (!showLogs)
                e.currentTarget.style.background = "var(--surface-color)";
            }}
          >
            <Search size={18} />
            {showLogs ? "Hide Logs" : "View Logs"}
          </button>
        </div>

        {/* Logs Panel */}
        {showLogs && (
          <div
            style={{
              padding: "2rem",
              borderRadius: "0.75rem",
              background: "var(--surface-color)",
              border: "1px solid var(--border-color)",
              marginBottom: "2rem",
              maxHeight: "500px",
              overflowY: "auto",
            }}
          >
            <h3
              style={{
                fontSize: "1.25rem",
                fontWeight: "600",
                marginBottom: "1.5rem",
                color: "var(--text-primary)",
              }}
            >
              Activity Logs
            </h3>
            {loadingLogs ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "var(--text-secondary)",
                }}
              >
                Loading logs...
              </div>
            ) : logs.length === 0 ? (
              <div
                style={{
                  textAlign: "center",
                  padding: "2rem",
                  color: "var(--text-secondary)",
                }}
              >
                No activity logged yet
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "1rem",
                }}
              >
                {logs.map((log, index) => (
                  <div
                    key={index}
                    style={{
                      padding: "1rem",
                      borderRadius: "0.5rem",
                      background: "var(--bg-color)",
                      border: "1px solid var(--border-color)",
                      borderLeftWidth: "4px",
                      borderLeftColor: getActionColor(log.action),
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "start",
                        marginBottom: "0.5rem",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: "600",
                          color: getActionColor(log.action),
                          fontSize: "0.875rem",
                        }}
                      >
                        {log.action.replace(/_/g, " ")}
                      </span>
                      <span
                        style={{
                          fontSize: "0.75rem",
                          color: "var(--text-secondary)",
                        }}
                      >
                        {formatDate(log.timestamp)}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: "0.875rem",
                        color: "var(--text-primary)",
                        marginBottom: "0.5rem",
                      }}
                    >
                      {log.details.contactName && (
                        <div>Contact: {log.details.contactName}</div>
                      )}
                      {log.details.newStage && (
                        <div>New Stage: {log.details.newStage}</div>
                      )}
                      {log.details.contactCount && (
                        <div>Contacts Imported: {log.details.contactCount}</div>
                      )}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "var(--text-secondary)",
                        display: "flex",
                        gap: "1rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <span>IP: {log.ipAddress}</span>
                      <span style={{ opacity: 0.7 }}>
                        Device:{" "}
                        {log.details.userAgent?.includes("Mobile")
                          ? "Mobile"
                          : "Desktop"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Filters */}
        <div
          style={{
            padding: "1.5rem",
            borderRadius: "0.75rem",
            background: "var(--surface-color)",
            border: "1px solid var(--border-color)",
            marginBottom: "2rem",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.5rem",
              marginBottom: "1rem",
            }}
          >
            <Search size={18} style={{ color: "var(--text-secondary)" }} />
            <span
              style={{
                fontSize: "0.875rem",
                fontWeight: "600",
                color: "var(--text-primary)",
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Filter Contacts
            </span>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "1rem",
            }}
          >
            <input
              type="text"
              placeholder="Filter by name..."
              value={filters.name}
              onChange={(e) => setFilters({ ...filters, name: e.target.value })}
              style={{
                padding: "0.625rem",
                border: "1px solid var(--border-color)",
                borderRadius: "0.5rem",
                background: "var(--bg-color)",
                color: "var(--text-primary)",
                fontSize: "0.875rem",
                outline: "none",
              }}
            />
            <input
              type="text"
              placeholder="Filter by URL..."
              value={filters.url}
              onChange={(e) => setFilters({ ...filters, url: e.target.value })}
              style={{
                padding: "0.625rem",
                border: "1px solid var(--border-color)",
                borderRadius: "0.5rem",
                background: "var(--bg-color)",
                color: "var(--text-primary)",
                fontSize: "0.875rem",
                outline: "none",
              }}
            />
            <input
              type="text"
              placeholder="Filter by provider..."
              value={filters.provider}
              onChange={(e) =>
                setFilters({ ...filters, provider: e.target.value })
              }
              style={{
                padding: "0.625rem",
                border: "1px solid var(--border-color)",
                borderRadius: "0.5rem",
                background: "var(--bg-color)",
                color: "var(--text-primary)",
                fontSize: "0.875rem",
                outline: "none",
              }}
            />
            <input
              type="text"
              placeholder="Filter by info..."
              value={filters.additionalInfo}
              onChange={(e) =>
                setFilters({ ...filters, additionalInfo: e.target.value })
              }
              style={{
                padding: "0.625rem",
                border: "1px solid var(--border-color)",
                borderRadius: "0.5rem",
                background: "var(--bg-color)",
                color: "var(--text-primary)",
                fontSize: "0.875rem",
                outline: "none",
              }}
            />
          </div>
        </div>

        {/* Kanban Board */}
        <div
          className="kanban-container"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(272px, 1fr))",
            gap: "1.5rem",
            marginBottom: "2rem",
            overflowX: "auto",
            overflowY: "visible",
            paddingBottom: "1rem",
          }}
        >
          {STAGES.map((stage) => (
            <div
              key={stage}
              className="kanban-column"
              data-stage={stage}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, stage)}
              style={{
                minHeight: "600px",
                minWidth: "240px",
                padding: "1.5rem",
                borderRadius: "1rem",
                background: "var(--surface-color)",
                border: "2px solid var(--border-color)",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: "4px",
                  background: STAGE_COLORS[stage],
                  borderRadius: "1rem 1rem 0 0",
                }}
              />
              <h3
                style={{
                  fontWeight: "600",
                  marginBottom: "1.5rem",
                  textAlign: "center",
                  paddingBottom: "1rem",
                  borderBottom: "1px solid var(--border-color)",
                  fontSize: "1rem",
                  color: "var(--text-primary)",
                  letterSpacing: "0.02em",
                }}
              >
                {stage}
              </h3>
              <div
                style={{
                  fontSize: "0.75rem",
                  color: "var(--text-secondary)",
                  textAlign: "center",
                  marginBottom: "1rem",
                }}
              >
                {filteredContacts.filter((c) => c.stage === stage).length}{" "}
                contacts
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "1rem",
                }}
              >
                {filteredContacts
                  .filter((c) => c.stage === stage)
                  .map((contact) => (
                    <div
                      key={contact.id}
                      draggable={editingContact !== contact.id}
                      onDragStart={(e) => handleDragStart(e, contact)}
                      onTouchStart={(e) => handleTouchStart(e, contact)}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      style={{
                        padding: "1.25rem",
                        borderRadius: "0.75rem",
                        cursor:
                          editingContact === contact.id ? "default" : "move",
                        background: "var(--bg-color)",
                        border: "2px solid var(--border-color)",
                        borderLeftColor: getContactColor(contact.id),
                        borderLeftWidth: "4px",
                        transition: "all 0.2s",
                        position: "relative",
                        opacity:
                          draggedContact?.id === contact.id && isDraggingTouch
                            ? 0.5
                            : 1,
                        touchAction:
                          editingContact === contact.id ? "auto" : "none",
                      }}
                      onMouseOver={(e) => {
                        if (editingContact !== contact.id) {
                          e.currentTarget.style.background = "var(--hover-bg)";
                          e.currentTarget.style.transform = "translateY(-2px)";
                          e.currentTarget.style.boxShadow =
                            "0 4px 12px rgba(0,0,0,0.1)";
                        }
                      }}
                      onMouseOut={(e) => {
                        if (editingContact !== contact.id) {
                          e.currentTarget.style.background = "var(--bg-color)";
                          e.currentTarget.style.transform = "translateY(0)";
                          e.currentTarget.style.boxShadow = "none";
                        }
                      }}
                    >
                      {editingContact !== contact.id && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            copyContactInfo(contact);
                          }}
                          style={{
                            position: "absolute",
                            top: "0.75rem",
                            right: "0.75rem",
                            padding: "0.4rem",
                            borderRadius: "0.375rem",
                            background:
                              copiedContactId === contact.id
                                ? "#10b981"
                                : "var(--surface-color)",
                            border: "1px solid var(--border-color)",
                            color:
                              copiedContactId === contact.id
                                ? "white"
                                : "var(--text-primary)",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            transition: "all 0.2s",
                            zIndex: 10,
                          }}
                          onMouseOver={(e) => {
                            if (copiedContactId !== contact.id) {
                              e.currentTarget.style.background = "#10b981";
                              e.currentTarget.style.color = "white";
                              e.currentTarget.style.borderColor = "#10b981";
                            }
                          }}
                          onMouseOut={(e) => {
                            if (copiedContactId !== contact.id) {
                              e.currentTarget.style.background =
                                "var(--surface-color)";
                              e.currentTarget.style.color =
                                "var(--text-primary)";
                              e.currentTarget.style.borderColor =
                                "var(--border-color)";
                            }
                          }}
                        >
                          {copiedContactId === contact.id ? (
                            <Check size={14} />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                      )}
                      {editingContact === contact.id ? (
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.75rem",
                          }}
                        >
                          <input
                            type="text"
                            value={editForm.name}
                            onChange={(e) =>
                              setEditForm({ ...editForm, name: e.target.value })
                            }
                            style={{
                              padding: "0.5rem",
                              border: "1px solid var(--border-color)",
                              borderRadius: "0.375rem",
                              background: "var(--surface-color)",
                              color: "var(--text-primary)",
                              fontSize: "0.875rem",
                              outline: "none",
                            }}
                          />
                          <input
                            type="text"
                            value={editForm.url}
                            onChange={(e) =>
                              setEditForm({ ...editForm, url: e.target.value })
                            }
                            style={{
                              padding: "0.5rem",
                              border: "1px solid var(--border-color)",
                              borderRadius: "0.375rem",
                              background: "var(--surface-color)",
                              color: "var(--text-primary)",
                              fontSize: "0.875rem",
                              outline: "none",
                            }}
                          />
                          <select
                            value={editForm.provider}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                provider: e.target.value,
                              })
                            }
                            style={{
                              padding: "0.5rem",
                              border: "1px solid var(--border-color)",
                              borderRadius: "0.375rem",
                              background: "var(--surface-color)",
                              color: "var(--text-primary)",
                              fontSize: "0.875rem",
                              outline: "none",
                            }}
                          >
                            {PROVIDERS.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                          {editForm.provider === "Other" && (
                            <input
                              type="text"
                              value={editForm.otherProvider}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  otherProvider: e.target.value,
                                })
                              }
                              placeholder="Specify provider..."
                              style={{
                                padding: "0.5rem",
                                border: "1px solid var(--border-color)",
                                borderRadius: "0.375rem",
                                background: "var(--surface-color)",
                                color: "var(--text-primary)",
                                fontSize: "0.875rem",
                                outline: "none",
                              }}
                            />
                          )}
                          <input
                            type="text"
                            value={editForm.additionalInfo}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                additionalInfo: e.target.value,
                              })
                            }
                            placeholder="Additional info..."
                            style={{
                              padding: "0.5rem",
                              border: "1px solid var(--border-color)",
                              borderRadius: "0.375rem",
                              background: "var(--surface-color)",
                              color: "var(--text-primary)",
                              fontSize: "0.875rem",
                              outline: "none",
                            }}
                          />

                          {/* ADD THIS SELECT DROPDOWN */}
                          <select
                            value={editForm.stage}
                            onChange={(e) =>
                              setEditForm({
                                ...editForm,
                                stage: e.target.value,
                              })
                            }
                            style={{
                              padding: "0.5rem",
                              border: "1px solid var(--border-color)",
                              borderRadius: "0.375rem",
                              background: "var(--surface-color)",
                              color: "var(--text-primary)",
                              fontSize: "0.875rem",
                              outline: "none",
                            }}
                          >
                            {STAGES.map((stage) => (
                              <option key={stage} value={stage}>
                                {stage}
                              </option>
                            ))}
                          </select>

                          <div
                            style={{
                              display: "flex",
                              gap: "0.5rem",
                              marginTop: "0.5rem",
                            }}
                          >
                            <button
                              onClick={saveEdit}
                              style={{
                                flex: 1,
                                padding: "0.5rem",
                                borderRadius: "0.375rem",
                                background: "#10b981",
                                color: "white",
                                border: "none",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.25rem",
                                fontSize: "0.875rem",
                                fontWeight: "500",
                              }}
                            >
                              <Check size={16} />
                              Save
                            </button>
                            <button
                              onClick={() => setEditingContact(null)}
                              style={{
                                flex: 1,
                                padding: "0.5rem",
                                borderRadius: "0.375rem",
                                background: "#ef4444",
                                color: "white",
                                border: "none",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.25rem",
                                fontSize: "0.875rem",
                                fontWeight: "500",
                              }}
                            >
                              <X size={16} />
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div
                            style={{
                              fontWeight: "600",
                              fontSize: "1rem",
                              marginBottom: "0.75rem",
                              color: "var(--text-primary)",
                            }}
                          >
                            {contact.name}
                          </div>
                          <div
                            style={{
                              fontSize: "0.875rem",
                              color: "var(--text-secondary)",
                              marginBottom: "0.75rem",
                              wordBreak: "break-all",
                            }}
                          >
                            {contact.url}
                          </div>
                          {contact.provider && (
                            <div
                              style={{
                                fontSize: "0.875rem",
                                color: getContactColor(contact.id),
                                marginBottom: "0.5rem",
                                fontWeight: "500",
                              }}
                            >
                              {contact.provider}
                            </div>
                          )}
                          {contact.additionalInfo && (
                            <div
                              style={{
                                fontSize: "0.875rem",
                                color: "var(--text-secondary)",
                                fontStyle: "italic",
                                marginBottom: "0.75rem",
                              }}
                            >
                              {contact.additionalInfo}
                            </div>
                          )}
                          <div
                            style={{
                              display: "flex",
                              gap: "0.5rem",
                              marginTop: "0.75rem",
                              paddingTop: "0.75rem",
                              borderTop: "1px solid var(--border-color)",
                            }}
                          >
                            <button
                              onClick={() => startEditing(contact)}
                              style={{
                                flex: 1,
                                padding: "0.5rem",
                                borderRadius: "0.375rem",
                                background: "var(--surface-color)",
                                border: "1px solid var(--border-color)",
                                color: "var(--text-primary)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.375rem",
                                fontSize: "0.8rem",
                                fontWeight: "500",
                                transition: "all 0.2s",
                              }}
                              onMouseOver={(e) => {
                                e.currentTarget.style.background = "#3b82f6";
                                e.currentTarget.style.color = "white";
                                e.currentTarget.style.borderColor = "#3b82f6";
                              }}
                              onMouseOut={(e) => {
                                e.currentTarget.style.background =
                                  "var(--surface-color)";
                                e.currentTarget.style.color =
                                  "var(--text-primary)";
                                e.currentTarget.style.borderColor =
                                  "var(--border-color)";
                              }}
                            >
                              <Edit2 size={14} />
                              Edit
                            </button>
                            <button
                              onClick={() => deleteContact(contact.id)}
                              style={{
                                flex: 1,
                                padding: "0.5rem",
                                borderRadius: "0.375rem",
                                background: "var(--surface-color)",
                                border: "1px solid var(--border-color)",
                                color: "var(--text-primary)",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "0.375rem",
                                fontSize: "0.8rem",
                                fontWeight: "500",
                                transition: "all 0.2s",
                              }}
                              onMouseOver={(e) => {
                                e.currentTarget.style.background = "#ef4444";
                                e.currentTarget.style.color = "white";
                                e.currentTarget.style.borderColor = "#ef4444";
                              }}
                              onMouseOut={(e) => {
                                e.currentTarget.style.background =
                                  "var(--surface-color)";
                                e.currentTarget.style.color =
                                  "var(--text-primary)";
                                e.currentTarget.style.borderColor =
                                  "var(--border-color)";
                              }}
                            >
                              <Trash2 size={14} />
                              Delete
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: "2rem",
            textAlign: "center",
            fontSize: "0.875rem",
            color: "var(--text-secondary)",
          }}
        >
          <p>Drag and drop contacts between columns to update their stage</p>
        </div>
      </div>
    </div>
  );
}
