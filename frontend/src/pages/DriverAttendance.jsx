import { useEffect, useMemo, useState } from "react";

import {
  getDriverAttendance,
  createDriverAttendance,
  updateDriverAttendance,
  deleteDriverAttendance,
  getDrivers,
} from "../services/api";

function DriverAttendance() {
  // =====================================================
  // STATE
  // =====================================================

  const [attendance, setAttendance] = useState([]);
  const [drivers, setDrivers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // =====================================================
  // FILTER STATE
  // =====================================================

  const [searchTerm, setSearchTerm] = useState("");
  const [filterDate, setFilterDate] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // =====================================================
  // PAGINATION
  // =====================================================

  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  // =====================================================
  // FORM
  // =====================================================

  const emptyForm = {
    driver_id: "",
    attendance_date: "",
    status: "present",
    check_in: "",
    check_out: "",
    remarks: "",
  };

  const [form, setForm] = useState(emptyForm);

  // =====================================================
  // LOAD DATA
  // =====================================================

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [attendanceData, driversData] = await Promise.all([
        getDriverAttendance(),
        getDrivers(),
      ]);

      setAttendance(
        Array.isArray(attendanceData)
          ? attendanceData
          : attendanceData?.attendance || []
      );

      setDrivers(
        Array.isArray(driversData)
          ? driversData
          : driversData?.drivers || []
      );
    } catch (err) {
      console.error(err);
      setError(
        err.message || "Failed to load driver attendance."
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // INPUT CHANGE
  // =====================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!form.driver_id) {
      setError("Please select a driver.");
      return;
    }

    if (!form.attendance_date) {
      setError("Please select attendance date.");
      return;
    }

    if (!form.status) {
      setError("Please select attendance status.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        driver_id: Number(form.driver_id),
        attendance_date: form.attendance_date,
        status: form.status,
        check_in: form.check_in || null,
        check_out: form.check_out || null,
        remarks: form.remarks.trim() || null,
      };

      if (editingId) {
        await updateDriverAttendance({
          id: editingId,
          ...payload,
        });

        setSuccess(
          "Driver attendance updated successfully."
        );
      } else {
        await createDriverAttendance(payload);

        setSuccess(
          "Driver attendance created successfully."
        );
      }

      setForm(emptyForm);
      setEditingId(null);

      await reloadAttendance();

      setCurrentPage(1);
    } catch (err) {
      console.error(err);

      setError(
        err.message || "Failed to save attendance."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // RELOAD ATTENDANCE
  // =====================================================

  const reloadAttendance = async () => {
    const data = await getDriverAttendance();

    setAttendance(
      Array.isArray(data)
        ? data
        : data?.attendance || []
    );
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = (record) => {
    setError("");
    setSuccess("");

    setEditingId(record.id);

    setForm({
      driver_id: record.driver_id ?? "",
      attendance_date:
        record.attendance_date ?? "",
      status:
        record.status ?? "present",
      check_in:
        record.check_in ?? "",
      check_out:
        record.check_out ?? "",
      remarks:
        record.remarks ?? "",
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =====================================================
  // CANCEL EDIT
  // =====================================================

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this attendance record?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteDriverAttendance(id);

      setAttendance((prev) =>
        prev.filter(
          (item) => String(item.id) !== String(id)
        )
      );

      setSuccess(
        "Driver attendance deleted successfully."
      );

      // Keep pagination valid
      setCurrentPage((page) => {
        const remaining = attendance.length - 1;
        const pages = Math.max(
          1,
          Math.ceil(remaining / recordsPerPage)
        );

        return Math.min(page, pages);
      });
    } catch (err) {
      console.error(err);

      setError(
        err.message || "Failed to delete attendance."
      );
    }
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const handleRefresh = async () => {
    setError("");
    setSuccess("");

    try {
      await reloadAttendance();

      setSuccess("Attendance refreshed.");
    } catch (err) {
      console.error(err);

      setError(
        err.message || "Failed to refresh attendance."
      );
    }
  };

  // =====================================================
  // DRIVER NAME
  // =====================================================

  const getDriverName = (record) => {
    if (record.driver_name) {
      return record.driver_name;
    }

    if (record.driver?.name) {
      return record.driver.name;
    }

    const driver = drivers.find(
      (item) =>
        Number(item.id) ===
        Number(record.driver_id)
    );

    if (driver?.name) {
      return driver.name;
    }

    return `Driver #${record.driver_id}`;
  };

  // =====================================================
  // FILTERED ATTENDANCE
  // =====================================================

  const filteredAttendance = useMemo(() => {
    const search = searchTerm
      .trim()
      .toLowerCase();

    return attendance.filter((record) => {
      const driverName = getDriverName(record)
        .toLowerCase();

      const matchesSearch =
        search === "" ||
        driverName.includes(search);

      const matchesDate =
        filterDate === "" ||
        record.attendance_date === filterDate;

      const matchesStatus =
        filterStatus === "" ||
        record.status === filterStatus;

      return (
        matchesSearch &&
        matchesDate &&
        matchesStatus
      );
    });
  }, [
    attendance,
    drivers,
    searchTerm,
    filterDate,
    filterStatus,
  ]);

  // =====================================================
  // RESET PAGE WHEN FILTER CHANGES
  // =====================================================

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    filterDate,
    filterStatus,
  ]);

  // =====================================================
  // ATTENDANCE STATISTICS
  // =====================================================

  const totalAttendance =
    filteredAttendance.length;

  const presentCount =
    filteredAttendance.filter(
      (record) =>
        record.status === "present"
    ).length;

  const absentCount =
    filteredAttendance.filter(
      (record) =>
        record.status === "absent"
    ).length;

  const leaveCount =
    filteredAttendance.filter(
      (record) =>
        record.status === "leave"
    ).length;

  const attendancePercentage =
    totalAttendance > 0
      ? Math.round(
          (presentCount /
            totalAttendance) *
            100
        )
      : 0;

  // =====================================================
  // PAGINATION
  // =====================================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredAttendance.length /
        recordsPerPage
    )
  );

  const startIndex =
    (currentPage - 1) *
    recordsPerPage;

  const currentRecords =
    filteredAttendance.slice(
      startIndex,
      startIndex + recordsPerPage
    );

  // =====================================================
  // PAGINATION FUNCTIONS
  // =====================================================

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) {
      return;
    }

    setCurrentPage(page);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setFilterDate("");
    setFilterStatus("");
    setCurrentPage(1);
  };

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div
      style={{
        padding: "24px",
        maxWidth: "1400px",
        margin: "0 auto",
        boxSizing: "border-box",
      }}
    >
      {/* =================================================
          HEADER
      ================================================= */}

      <div style={headerStyle}>
        <div>
          <h1 style={{ margin: 0 }}>
            Driver Attendance
          </h1>

          <p style={subtitleStyle}>
            Manage daily driver attendance
            records.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          style={buttonStyle}
        >
          ↻ Refresh
        </button>
      </div>

      {/* =================================================
          MESSAGES
      ================================================= */}

      {error && (
        <div style={errorStyle}>
          {error}
        </div>
      )}

      {success && (
        <div style={successStyle}>
          {success}
        </div>
      )}

      {/* =================================================
          FORM
      ================================================= */}

      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>
          {editingId
            ? "Edit Attendance"
            : "Add Driver Attendance"}
        </h2>

        <form onSubmit={handleSubmit}>
          <div style={gridStyle}>

            {/* DRIVER */}

            <div>
              <label style={labelStyle}>
                Driver
              </label>

              <select
                name="driver_id"
                value={form.driver_id}
                onChange={handleChange}
                required
                style={inputStyle}
              >
                <option value="">
                  Select Driver
                </option>

                {drivers.map((driver) => (
                  <option
                    key={driver.id}
                    value={driver.id}
                  >
                    {driver.name}
                  </option>
                ))}
              </select>
            </div>

            {/* DATE */}

            <div>
              <label style={labelStyle}>
                Attendance Date
              </label>

              <input
                type="date"
                name="attendance_date"
                value={
                  form.attendance_date
                }
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </div>

            {/* STATUS */}

            <div>
              <label style={labelStyle}>
                Status
              </label>

              <select
                name="status"
                value={form.status}
                onChange={handleChange}
                required
                style={inputStyle}
              >
                <option value="present">
                  Present
                </option>

                <option value="absent">
                  Absent
                </option>

                <option value="leave">
                  Leave
                </option>
              </select>
            </div>

            {/* CHECK IN */}

            <div>
              <label style={labelStyle}>
                Check In
              </label>

              <input
                type="time"
                name="check_in"
                value={form.check_in}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>

            {/* CHECK OUT */}

            <div>
              <label style={labelStyle}>
                Check Out
              </label>

              <input
                type="time"
                name="check_out"
                value={form.check_out}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>

            {/* REMARKS */}

            <div>
              <label style={labelStyle}>
                Remarks
              </label>

              <input
                type="text"
                name="remarks"
                value={form.remarks}
                onChange={handleChange}
                placeholder="Optional remarks"
                style={inputStyle}
              />
            </div>
          </div>

          {/* FORM BUTTONS */}

          <div
            style={{
              marginTop: "20px",
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <button
              type="submit"
              disabled={saving}
              style={{
                ...buttonStyle,
                opacity: saving ? 0.7 : 1,
              }}
            >
              {saving
                ? "Saving..."
                : editingId
                ? "Update Attendance"
                : "Save Attendance"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                style={{
                  ...buttonStyle,
                  background: "#777",
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* =================================================
          STATISTICS
      ================================================= */}

      <div style={statsGridStyle}>
        <div style={summaryCardStyle}>
          <span style={summaryLabelStyle}>
            Total Records
          </span>

          <strong style={summaryNumberStyle}>
            {totalAttendance}
          </strong>
        </div>

        <div style={summaryCardStyle}>
          <span style={summaryLabelStyle}>
            Present
          </span>

          <strong
            style={{
              ...summaryNumberStyle,
              color: "#28a745",
            }}
          >
            {presentCount}
          </strong>
        </div>

        <div style={summaryCardStyle}>
          <span style={summaryLabelStyle}>
            Absent
          </span>

          <strong
            style={{
              ...summaryNumberStyle,
              color: "#dc3545",
            }}
          >
            {absentCount}
          </strong>
        </div>

        <div style={summaryCardStyle}>
          <span style={summaryLabelStyle}>
            Leave
          </span>

          <strong
            style={{
              ...summaryNumberStyle,
              color: "#d39e00",
            }}
          >
            {leaveCount}
          </strong>
        </div>

        <div style={summaryCardStyle}>
          <span style={summaryLabelStyle}>
            Attendance %
          </span>

          <strong
            style={{
              ...summaryNumberStyle,
              color: "#007bff",
            }}
          >
            {attendancePercentage}%
          </strong>
        </div>
      </div>

      {/* =================================================
          ATTENDANCE OVERVIEW
      ================================================= */}

      <div style={cardStyle}>
        <h2 style={{ marginTop: 0 }}>
          Attendance Overview
        </h2>

        {/* PRESENT */}

        <div style={barSectionStyle}>
          <div style={barHeaderStyle}>
            <strong>Present</strong>

            <span>
              {presentCount} /{" "}
              {totalAttendance}
            </span>
          </div>

          <div style={barBackgroundStyle}>
            <div
              style={{
                ...barStyle,
                background: "#28a745",
                width:
                  totalAttendance > 0
                    ? `${
                        (presentCount /
                          totalAttendance) *
                        100
                      }%`
                    : "0%",
              }}
            />
          </div>
        </div>

        {/* ABSENT */}

        <div style={barSectionStyle}>
          <div style={barHeaderStyle}>
            <strong>Absent</strong>

            <span>
              {absentCount} /{" "}
              {totalAttendance}
            </span>
          </div>

          <div style={barBackgroundStyle}>
            <div
              style={{
                ...barStyle,
                background: "#dc3545",
                width:
                  totalAttendance > 0
                    ? `${
                        (absentCount /
                          totalAttendance) *
                        100
                      }%`
                    : "0%",
              }}
            />
          </div>
        </div>

        {/* LEAVE */}

        <div style={barSectionStyle}>
          <div style={barHeaderStyle}>
            <strong>Leave</strong>

            <span>
              {leaveCount} /{" "}
              {totalAttendance}
            </span>
          </div>

          <div style={barBackgroundStyle}>
            <div
              style={{
                ...barStyle,
                background: "#ffc107",
                width:
                  totalAttendance > 0
                    ? `${
                        (leaveCount /
                          totalAttendance) *
                        100
                      }%`
                    : "0%",
              }}
            />
          </div>
        </div>
      </div>

      {/* =================================================
          ATTENDANCE RECORDS
      ================================================= */}

      <div style={cardStyle}>
        <div style={recordsHeaderStyle}>
          <div>
            <h2 style={{ margin: 0 }}>
              Attendance Records
            </h2>

            <p
              style={{
                margin: "6px 0 0",
                color: "#777",
              }}
            >
              View and manage driver attendance.
            </p>
          </div>
        </div>

        {/* =================================================
            FILTERS
        ================================================= */}

        <div style={filterGridStyle}>
          {/* SEARCH */}

          <input
            type="text"
            placeholder="🔎 Search driver..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(
                e.target.value
              );
            }}
            style={inputStyle}
          />

          {/* DATE FILTER */}

          <input
            type="date"
            value={filterDate}
            onChange={(e) => {
              setFilterDate(
                e.target.value
              );
            }}
            style={inputStyle}
          />

          {/* STATUS FILTER */}

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(
                e.target.value
              );
            }}
            style={inputStyle}
          >
            <option value="">
              All Status
            </option>

            <option value="present">
              Present
            </option>

            <option value="absent">
              Absent
            </option>

            <option value="leave">
              Leave
            </option>
          </select>

          {/* CLEAR FILTER */}

          <button
            type="button"
            onClick={clearFilters}
            style={{
              ...buttonStyle,
              background: "#777",
            }}
          >
            Clear Filters
          </button>
        </div>

        {/* =================================================
            RECORD COUNTER
        ================================================= */}

        <div style={recordCounterStyle}>
          Showing{" "}
          <strong>
            {filteredAttendance.length === 0
              ? 0
              : startIndex + 1}
          </strong>{" "}
          -{" "}
          <strong>
            {Math.min(
              startIndex +
                recordsPerPage,
              filteredAttendance.length
            )}
          </strong>{" "}
          of{" "}
          <strong>
            {filteredAttendance.length}
          </strong>{" "}
          records
        </div>

        {/* =================================================
            TABLE
        ================================================= */}

        {loading ? (
          <p>Loading attendance...</p>
        ) : currentRecords.length === 0 ? (
          <div style={emptyStyle}>
            <h3>
              No attendance records found
            </h3>

            <p>
              Try changing your filters or
              add a new attendance record.
            </p>
          </div>
        ) : (
          <div
            style={{
              overflowX: "auto",
            }}
          >
            <table
              style={{
                width: "100%",
                borderCollapse:
                  "collapse",
                minWidth: "950px",
              }}
            >
              <thead>
                <tr>
                  <th style={thStyle}>
                    ID
                  </th>

                  <th style={thStyle}>
                    Driver
                  </th>

                  <th style={thStyle}>
                    Date
                  </th>

                  <th style={thStyle}>
                    Status
                  </th>

                  <th style={thStyle}>
                    Check In
                  </th>

                  <th style={thStyle}>
                    Check Out
                  </th>

                  <th style={thStyle}>
                    Remarks
                  </th>

                  <th style={thStyle}>
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {currentRecords.map(
                  (record) => (
                    <tr
                      key={record.id}
                    >
                      <td style={tdStyle}>
                        #{record.id}
                      </td>

                      <td style={tdStyle}>
                        <strong>
                          {getDriverName(
                            record
                          )}
                        </strong>
                      </td>

                      <td style={tdStyle}>
                        {
                          record.attendance_date
                        }
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={getStatusStyle(
                            record.status
                          )}
                        >
                          {formatStatus(
                            record.status
                          )}
                        </span>
                      </td>

                      <td style={tdStyle}>
                        {record.check_in ||
                          "-"}
                      </td>

                      <td style={tdStyle}>
                        {record.check_out ||
                          "-"}
                      </td>

                      <td style={tdStyle}>
                        {record.remarks ||
                          "-"}
                      </td>

                      <td style={tdStyle}>
                        <div
                          style={{
                            display:
                              "flex",
                            gap: "8px",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(
                                record
                              )
                            }
                            style={{
                              ...smallButtonStyle,
                              background:
                                "#007bff",
                              color:
                                "#fff",
                            }}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(
                                record.id
                              )
                            }
                            style={{
                              ...smallButtonStyle,
                              background:
                                "#dc3545",
                              color:
                                "#fff",
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* =================================================
            PAGINATION
        ================================================= */}

        {filteredAttendance.length >
          recordsPerPage && (
          <div style={paginationStyle}>
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() =>
                goToPage(
                  currentPage - 1
                )
              }
              style={paginationButtonStyle}
            >
              ← Previous
            </button>

            <div
              style={{
                display: "flex",
                gap: "6px",
                flexWrap: "wrap",
                justifyContent:
                  "center",
              }}
            >
              {Array.from(
                {
                  length: totalPages,
                },
                (_, index) =>
                  index + 1
              ).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() =>
                    goToPage(page)
                  }
                  style={{
                    ...paginationNumberStyle,
                    background:
                      page ===
                      currentPage
                        ? "#333"
                        : "#fff",
                    color:
                      page ===
                      currentPage
                        ? "#fff"
                        : "#333",
                  }}
                >
                  {page}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={
                currentPage ===
                totalPages
              }
              onClick={() =>
                goToPage(
                  currentPage + 1
                )
              }
              style={paginationButtonStyle}
            >
              Next →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================
// HELPERS
// =====================================================

function formatStatus(status) {
  if (!status) return "-";

  return (
    status.charAt(0).toUpperCase() +
    status.slice(1)
  );
}

function getStatusStyle(status) {
  if (status === "present") {
    return {
      display: "inline-block",
      padding: "5px 10px",
      borderRadius: "20px",
      background: "#e5f7e5",
      color: "#176b17",
      fontWeight: "600",
      fontSize: "13px",
    };
  }

  if (status === "absent") {
    return {
      display: "inline-block",
      padding: "5px 10px",
      borderRadius: "20px",
      background: "#ffe5e5",
      color: "#b00020",
      fontWeight: "600",
      fontSize: "13px",
    };
  }

  return {
    display: "inline-block",
    padding: "5px 10px",
    borderRadius: "20px",
    background: "#fff4cc",
    color: "#856404",
    fontWeight: "600",
    fontSize: "13px",
  };
}

// =====================================================
// STYLES
// =====================================================

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "24px",
  gap: "15px",
  flexWrap: "wrap",
};

const subtitleStyle = {
  marginTop: "6px",
  color: "#666",
};

const cardStyle = {
  background: "#fff",
  padding: "22px",
  borderRadius: "10px",
  marginBottom: "25px",
  boxShadow:
    "0 2px 10px rgba(0,0,0,0.08)",
  boxSizing: "border-box",
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "15px",
};

const filterGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "12px",
  marginTop: "20px",
  marginBottom: "20px",
};

const inputStyle = {
  width: "100%",
  padding: "10px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  boxSizing: "border-box",
  background: "#fff",
};

const labelStyle = {
  display: "block",
  fontWeight: "600",
  marginBottom: "6px",
};

const buttonStyle = {
  padding: "10px 18px",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  background: "#333",
  color: "#fff",
  fontWeight: "600",
};

const smallButtonStyle = {
  padding: "7px 12px",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer",
  fontWeight: "600",
};

const errorStyle = {
  padding: "12px",
  marginBottom: "15px",
  borderRadius: "6px",
  background: "#ffe5e5",
  color: "#b00020",
};

const successStyle = {
  padding: "12px",
  marginBottom: "15px",
  borderRadius: "6px",
  background: "#e5f7e5",
  color: "#176b17",
};

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(180px, 1fr))",
  gap: "15px",
  marginBottom: "25px",
};

const summaryCardStyle = {
  background: "#fff",
  padding: "20px",
  borderRadius: "10px",
  boxShadow:
    "0 2px 10px rgba(0,0,0,0.08)",
  display: "flex",
  flexDirection: "column",
  gap: "8px",
};

const summaryLabelStyle = {
  color: "#666",
  fontSize: "14px",
};

const summaryNumberStyle = {
  fontSize: "28px",
  fontWeight: "700",
};

const barSectionStyle = {
  marginBottom: "18px",
};

const barHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  marginBottom: "7px",
};

const barBackgroundStyle = {
  width: "100%",
  height: "10px",
  background: "#eee",
  borderRadius: "10px",
  overflow: "hidden",
};

const barStyle = {
  height: "100%",
  borderRadius: "10px",
  transition:
    "width 0.3s ease",
};

const recordsHeaderStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const recordCounterStyle = {
  marginBottom: "15px",
  color: "#666",
  fontSize: "14px",
};

const emptyStyle = {
  textAlign: "center",
  padding: "40px 20px",
  color: "#777",
};

const thStyle = {
  textAlign: "left",
  padding: "12px",
  borderBottom:
    "2px solid #ddd",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "12px",
  borderBottom:
    "1px solid #eee",
  whiteSpace: "nowrap",
};

const paginationStyle = {
  marginTop: "20px",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  flexWrap: "wrap",
};

const paginationButtonStyle = {
  padding: "8px 14px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  background: "#fff",
  cursor: "pointer",
};

const paginationNumberStyle = {
  width: "36px",
  height: "36px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  cursor: "pointer",
};

export default DriverAttendance;