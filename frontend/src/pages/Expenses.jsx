import React, { useEffect, useMemo, useState } from "react";

import {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getVehicles,
  getContracts,
} from "../services/api";

// ============================================================
// INITIAL FORM
// ============================================================

const initialForm = {
  vehicle_id: "",
  contract_id: "",
  category: "",
  amount: "",
  expense_date: "",
  description: "",
  receipt: "",
  status: "pending",
  approved_by: "",
};

function Expenses() {
  // ==========================================================
  // STATE
  // ==========================================================

  const [expenses, setExpenses] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [contracts, setContracts] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(initialForm);

  const [search, setSearch] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [currentPage, setCurrentPage] = useState(1);

  const recordsPerPage = 8;

  // ==========================================================
  // LOAD EXPENSES
  // ==========================================================

  const loadExpenses = async () => {
    try {
      setLoading(true);

      const data = await getExpenses();

      console.log("Expenses API response:", data);

      if (!data.success) {
        throw new Error(
          data.message || "Failed to load expenses"
        );
      }

      setExpenses(
        data.expenses ||
          data.data ||
          []
      );
    } catch (error) {
      console.error(
        "Expenses loading error:",
        error
      );

      alert(
        error.message ||
          "Unable to load expenses"
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // LOAD VEHICLES
  // ==========================================================

  const loadVehicles = async () => {
    try {
      const data = await getVehicles();

      console.log("Vehicles API response:", data);

      if (data.success) {
        setVehicles(
          data.vehicles ||
            data.data ||
            []
        );
      } else {
        console.error(
          "Vehicle API error:",
          data.message
        );

        setVehicles([]);
      }
    } catch (error) {
      console.error(
        "Vehicle loading error:",
        error
      );

      setVehicles([]);
    }
  };

  // ==========================================================
  // LOAD CONTRACTS
  // ==========================================================

  const loadContracts = async () => {
    try {
      const data = await getContracts();

      console.log(
        "Contracts API response:",
        data
      );

      if (!data.success) {
        throw new Error(
          data.message ||
            "Failed to load contracts"
        );
      }

      setContracts(
        data.contracts ||
          data.data ||
          []
      );
    } catch (error) {
      console.error(
        "Contract loading error:",
        error
      );

      setContracts([]);
    }
  };

  // ==========================================================
  // INITIAL LOAD
  // ==========================================================

  useEffect(() => {
    loadExpenses();
    loadVehicles();
    loadContracts();
  }, []);

  // ==========================================================
  // REFRESH ALL DATA
  // ==========================================================

  const refreshAll = async () => {
    await Promise.all([
      loadExpenses(),
      loadVehicles(),
      loadContracts(),
    ]);
  };

  // ==========================================================
  // VEHICLE DISPLAY NAME
  // ==========================================================

  const getVehicleName = (vehicleId) => {
    const vehicle = vehicles.find(
      (item) =>
        Number(item.id) ===
        Number(vehicleId)
    );

    if (!vehicle) {
      return vehicleId
        ? `Vehicle #${vehicleId}`
        : "General";
    }

    return (
      vehicle.vehicle_number ||
      vehicle.registration_number ||
      vehicle.registration_no ||
      vehicle.vehicle_no ||
      vehicle.name ||
      vehicle.number ||
      `Vehicle #${vehicleId}`
    );
  };

  // ==========================================================
  // CONTRACT DISPLAY NAME
  // ==========================================================

  const getContractName = (contractId) => {
    if (!contractId) {
      return "No Contract";
    }

    const contract = contracts.find(
      (item) =>
        Number(item.id) ===
        Number(contractId)
    );

    if (!contract) {
      return `Contract #${contractId}`;
    }

    return (
      contract.contract_number ||
      contract.contract_no ||
      `Contract #${contractId}`
    );
  };

  // ==========================================================
  // FORM CHANGE
  // ==========================================================

  const handleChange = (e) => {
    const {
      name,
      value,
    } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // ==========================================================
  // OPEN ADD MODAL
  // ==========================================================

  const openAddModal = () => {
    setEditingId(null);

    setForm({
      ...initialForm,

      expense_date:
        new Date()
          .toISOString()
          .split("T")[0],
    });

    setShowModal(true);
  };

  // ==========================================================
  // OPEN EDIT MODAL
  // ==========================================================

  const openEditModal = (expense) => {
    setEditingId(expense.id);

    setForm({
      vehicle_id:
        expense.vehicle_id ?? "",

      contract_id:
        expense.contract_id ?? "",

      category:
        expense.category ?? "",

      amount:
        expense.amount ?? "",

      expense_date:
        expense.expense_date ?? "",

      description:
        expense.description ?? "",

      receipt:
        expense.receipt ?? "",

      status:
        expense.status ||
        "pending",

      approved_by:
        expense.approved_by ?? "",
    });

    setShowModal(true);
  };

  // ==========================================================
  // CLOSE MODAL
  // ==========================================================

  const closeModal = () => {
    if (saving) {
      return;
    }

    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
  };

  // ==========================================================
  // CREATE / UPDATE EXPENSE
  // ==========================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    // --------------------------------------------------------
    // VALIDATION
    // --------------------------------------------------------

    if (!form.category.trim()) {
      alert(
        "Expense category is required."
      );
      return;
    }

    if (
      !form.amount ||
      Number(form.amount) <= 0
    ) {
      alert(
        "Expense amount must be greater than 0."
      );
      return;
    }

    if (!form.expense_date) {
      alert(
        "Expense date is required."
      );
      return;
    }

    // --------------------------------------------------------
    // PAYLOAD
    // --------------------------------------------------------

    const payload = {
      ...(editingId
        ? {
            id: Number(editingId),
          }
        : {}),

      vehicle_id:
        form.vehicle_id
          ? Number(form.vehicle_id)
          : null,

      contract_id:
        form.contract_id
          ? Number(form.contract_id)
          : null,

      category:
        form.category.trim(),

      amount:
        Number(form.amount),

      expense_date:
        form.expense_date,

      description:
        form.description.trim(),

      receipt:
        form.receipt.trim(),

      status:
        form.status,

      approved_by:
        form.approved_by
          ? Number(
              form.approved_by
            )
          : null,
    };

    console.log(
      "Expense payload:",
      payload
    );

    try {
      setSaving(true);

      let data;

      // ------------------------------------------------------
      // UPDATE
      // ------------------------------------------------------

      if (editingId) {
        data = await updateExpense(
          payload
        );
      }

      // ------------------------------------------------------
      // CREATE
      // ------------------------------------------------------

      else {
        data = await createExpense(
          payload
        );
      }

      console.log(
        "Expense save response:",
        data
      );

      if (!data.success) {
        throw new Error(
          data.message ||
            "Failed to save expense"
        );
      }

      alert(
        data.message ||
          (editingId
            ? "Expense updated successfully"
            : "Expense created successfully")
      );

      setShowModal(false);
      setEditingId(null);
      setForm(initialForm);

      await loadExpenses();
    } catch (error) {
      console.error(
        "Expense save error:",
        error
      );

      alert(
        error.message ||
          "Failed to save expense"
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================================
  // DELETE EXPENSE
  // ==========================================================

  const handleDelete = async (id) => {
    const confirmed =
      window.confirm(
        "Are you sure you want to delete this expense?"
      );

    if (!confirmed) {
      return;
    }

    try {
      const data =
        await deleteExpense(id);

      console.log(
        "Expense delete response:",
        data
      );

      if (!data.success) {
        throw new Error(
          data.message ||
            "Failed to delete expense"
        );
      }

      alert(
        data.message ||
          "Expense deleted successfully"
      );

      await loadExpenses();
    } catch (error) {
      console.error(
        "Expense delete error:",
        error
      );

      alert(
        error.message ||
          "Failed to delete expense"
      );
    }
  };

  // ==========================================================
  // FILTER EXPENSES
  // ==========================================================

  const filteredExpenses = useMemo(() => {
    const searchText =
      search
        .trim()
        .toLowerCase();

    return expenses.filter(
      (expense) => {
        const vehicleName =
          getVehicleName(
            expense.vehicle_id
          ).toLowerCase();

        const contractName =
          getContractName(
            expense.contract_id
          ).toLowerCase();

        const category =
          (
            expense.category ||
            ""
          ).toLowerCase();

        const description =
          (
            expense.description ||
            ""
          ).toLowerCase();

        const receipt =
          (
            expense.receipt ||
            ""
          ).toLowerCase();

        const matchesSearch =
          !searchText ||
          vehicleName.includes(
            searchText
          ) ||
          contractName.includes(
            searchText
          ) ||
          category.includes(
            searchText
          ) ||
          description.includes(
            searchText
          ) ||
          receipt.includes(
            searchText
          );

        const matchesVehicle =
          !vehicleFilter ||
          Number(
            expense.vehicle_id
          ) ===
            Number(
              vehicleFilter
            );

        const matchesCategory =
          !categoryFilter ||
          expense.category ===
            categoryFilter;

        const matchesStatus =
          !statusFilter ||
          expense.status ===
            statusFilter;

        return (
          matchesSearch &&
          matchesVehicle &&
          matchesCategory &&
          matchesStatus
        );
      }
    );
  }, [
    expenses,
    search,
    vehicleFilter,
    categoryFilter,
    statusFilter,
    vehicles,
    contracts,
  ]);

  // ==========================================================
  // CATEGORY LIST
  // ==========================================================

  const categories = useMemo(() => {
    return [
      ...new Set(
        expenses
          .map(
            (expense) =>
              expense.category
          )
          .filter(Boolean)
      ),
    ];
  }, [expenses]);

  // ==========================================================
  // PAGINATION
  // ==========================================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredExpenses.length /
        recordsPerPage
    )
  );

  const safePage = Math.min(
    currentPage,
    totalPages
  );

  const startIndex =
    (safePage - 1) *
    recordsPerPage;

  const currentExpenses =
    filteredExpenses.slice(
      startIndex,
      startIndex +
        recordsPerPage
    );

  // Reset page when filters change

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    vehicleFilter,
    categoryFilter,
    statusFilter,
  ]);

  // ==========================================================
  // STATISTICS
  // ==========================================================

  const totalAmount =
    filteredExpenses.reduce(
      (total, expense) =>
        total +
        Number(
          expense.amount || 0
        ),
      0
    );

  const pendingAmount =
    filteredExpenses
      .filter(
        (expense) =>
          expense.status ===
          "pending"
      )
      .reduce(
        (total, expense) =>
          total +
          Number(
            expense.amount || 0
          ),
        0
      );

  const approvedAmount =
    filteredExpenses
      .filter(
        (expense) =>
          expense.status ===
          "approved"
      )
      .reduce(
        (total, expense) =>
          total +
          Number(
            expense.amount || 0
          ),
        0
      );

  const rejectedAmount =
    filteredExpenses
      .filter(
        (expense) =>
          expense.status ===
          "rejected"
      )
      .reduce(
        (total, expense) =>
          total +
          Number(
            expense.amount || 0
          ),
        0
      );

  // ==========================================================
  // STYLES
  // ==========================================================

  const pageStyle = {
    padding: "25px",
    background: "#f5f6fa",
    minHeight: "100vh",
    boxSizing: "border-box",
  };

  const headerStyle = {
    display: "flex",
    justifyContent:
      "space-between",
    alignItems: "center",
    gap: "15px",
    flexWrap: "wrap",
    marginBottom: "25px",
  };

  const titleStyle = {
    margin: 0,
    fontSize: "28px",
    color: "#1f2937",
  };

  const subtitleStyle = {
    margin: "6px 0 0",
    color: "#6b7280",
    fontSize: "14px",
  };

  const buttonStyle = {
    border: "none",
    background: "#2563eb",
    color: "#fff",
    padding: "11px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  };

  const refreshButtonStyle = {
    border:
      "1px solid #d1d5db",
    background: "#fff",
    color: "#374151",
    padding: "10px 15px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  };

  const statsGrid = {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "15px",
    marginBottom: "20px",
  };

  const statCard = {
    background: "#fff",
    borderRadius: "12px",
    padding: "18px",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  };

  const statTitle = {
    color: "#6b7280",
    fontSize: "13px",
    marginBottom: "8px",
  };

  const statNumber = {
    color: "#111827",
    fontSize: "25px",
    fontWeight: "700",
  };

  const filterBox = {
    background: "#fff",
    padding: "18px",
    borderRadius: "12px",
    marginBottom: "18px",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  };

  const filterGrid = {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(180px, 1fr))",
    gap: "12px",
  };

  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    padding: "11px 12px",
    border:
      "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "14px",
    background: "#fff",
    outline: "none",
  };

  const tableBox = {
    background: "#fff",
    borderRadius: "12px",
    overflow: "auto",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  };

  const tableStyle = {
    width: "100%",
    minWidth: "1250px",
    borderCollapse:
      "collapse",
  };

  const thStyle = {
    padding: "14px 12px",
    background: "#f9fafb",
    borderBottom:
      "1px solid #e5e7eb",
    textAlign: "left",
    fontSize: "13px",
    color: "#4b5563",
    whiteSpace: "nowrap",
  };

  const tdStyle = {
    padding: "13px 12px",
    borderBottom:
      "1px solid #f0f0f0",
    fontSize: "14px",
    color: "#374151",
  };

  const editButton = {
    border: "none",
    background: "#f59e0b",
    color: "#fff",
    padding: "7px 10px",
    borderRadius: "6px",
    cursor: "pointer",
    marginRight: "5px",
  };

  const deleteButton = {
    border: "none",
    background: "#dc2626",
    color: "#fff",
    padding: "7px 10px",
    borderRadius: "6px",
    cursor: "pointer",
  };

  const modalOverlay = {
    position: "fixed",
    inset: 0,
    background:
      "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent:
      "center",
    alignItems: "center",
    padding: "20px",
    zIndex: 9999,
    overflowY: "auto",
  };

  const modal = {
    background: "#fff",
    width: "100%",
    maxWidth: "720px",
    borderRadius: "14px",
    padding: "25px",
    boxSizing: "border-box",
  };

  const formGrid = {
    display: "grid",
    gridTemplateColumns:
      "repeat(2, minmax(0, 1fr))",
    gap: "15px",
  };

  const field = {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  };

  const label = {
    fontSize: "13px",
    fontWeight: "600",
    color: "#374151",
  };

  const fullWidth = {
    gridColumn: "1 / -1",
  };

  const textareaStyle = {
    ...inputStyle,
    minHeight: "90px",
    resize: "vertical",
  };

  const badge = (status) => ({
    display: "inline-block",
    padding: "5px 9px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",

    background:
      status === "approved"
        ? "#dcfce7"
        : status === "rejected"
        ? "#fee2e2"
        : "#fef3c7",

    color:
      status === "approved"
        ? "#166534"
        : status === "rejected"
        ? "#991b1b"
        : "#92400e",
  });

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <div style={pageStyle}>

      {/* =====================================================
          HEADER
          ===================================================== */}

      <div style={headerStyle}>

        <div>
          <h1 style={titleStyle}>
            Expense Management
          </h1>

          <p style={subtitleStyle}>
            Manage and track all
            vehicle and contractor
            expenses.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >

          <button
            style={refreshButtonStyle}
            onClick={refreshAll}
          >
            🔄 Refresh
          </button>

          <button
            style={buttonStyle}
            onClick={openAddModal}
          >
            + Add Expense
          </button>

        </div>

      </div>

      {/* =====================================================
          STATISTICS
          ===================================================== */}

      <div style={statsGrid}>

        <div style={statCard}>
          <div style={statTitle}>
            Total Expenses
          </div>

          <div style={statNumber}>
            ₹{totalAmount.toFixed(2)}
          </div>
        </div>

        <div style={statCard}>
          <div style={statTitle}>
            Pending Amount
          </div>

          <div style={statNumber}>
            ₹{pendingAmount.toFixed(2)}
          </div>
        </div>

        <div style={statCard}>
          <div style={statTitle}>
            Approved Amount
          </div>

          <div style={statNumber}>
            ₹{approvedAmount.toFixed(2)}
          </div>
        </div>

        <div style={statCard}>
          <div style={statTitle}>
            Rejected Amount
          </div>

          <div style={statNumber}>
            ₹{rejectedAmount.toFixed(2)}
          </div>
        </div>

        <div style={statCard}>
          <div style={statTitle}>
            Total Records
          </div>

          <div style={statNumber}>
            {filteredExpenses.length}
          </div>
        </div>

      </div>

      {/* =====================================================
          FILTERS
          ===================================================== */}

      <div style={filterBox}>

        <div style={filterGrid}>

          <input
            type="text"
            placeholder="🔎 Search expenses..."
            value={search}
            onChange={(e) =>
              setSearch(
                e.target.value
              )
            }
            style={inputStyle}
          />

          <select
            value={vehicleFilter}
            onChange={(e) =>
              setVehicleFilter(
                e.target.value
              )
            }
            style={inputStyle}
          >

            <option value="">
              All Vehicles
            </option>

            {vehicles.map(
              (vehicle) => (
                <option
                  key={vehicle.id}
                  value={vehicle.id}
                >
                  {getVehicleName(
                    vehicle.id
                  )}
                </option>
              )
            )}

          </select>

          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(
                e.target.value
              )
            }
            style={inputStyle}
          >

            <option value="">
              All Categories
            </option>

            {categories.map(
              (category) => (
                <option
                  key={category}
                  value={category}
                >
                  {category}
                </option>
              )
            )}

          </select>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(
                e.target.value
              )
            }
            style={inputStyle}
          >

            <option value="">
              All Status
            </option>

            <option value="pending">
              Pending
            </option>

            <option value="approved">
              Approved
            </option>

            <option value="rejected">
              Rejected
            </option>

          </select>

          <button
            style={refreshButtonStyle}
            onClick={() => {
              setSearch("");
              setVehicleFilter("");
              setCategoryFilter("");
              setStatusFilter("");
            }}
          >
            Clear Filters
          </button>

        </div>

      </div>

      {/* =====================================================
          RECORD COUNT
          ===================================================== */}

      <div
        style={{
          marginBottom: "15px",
          color: "#666",
          fontSize: "14px",
        }}
      >

        Showing{" "}

        <strong>
          {filteredExpenses.length === 0
            ? 0
            : startIndex + 1}
        </strong>

        {" "} - {" "}

        <strong>
          {Math.min(
            startIndex +
              recordsPerPage,
            filteredExpenses.length
          )}
        </strong>

        {" "} of {" "}

        <strong>
          {filteredExpenses.length}
        </strong>

        {" "} records

      </div>

      {/* =====================================================
          TABLE
          ===================================================== */}

      <div style={tableBox}>

        {loading ? (

          <div
            style={{
              padding: "50px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            Loading expenses...
          </div>

        ) : currentExpenses.length === 0 ? (

          <div
            style={{
              padding: "50px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >

            <div
              style={{
                fontSize: "35px",
                marginBottom: "10px",
              }}
            >
              💰
            </div>

            <strong>
              No expenses found.
            </strong>

            <div
              style={{
                marginTop: "8px",
                fontSize: "13px",
              }}
            >
              Add an expense record
              to get started.
            </div>

          </div>

        ) : (

          <table style={tableStyle}>

            <thead>

              <tr>

                <th style={thStyle}>
                  #
                </th>

                <th style={thStyle}>
                  Vehicle
                </th>

                <th style={thStyle}>
                  Contract
                </th>

                <th style={thStyle}>
                  Category
                </th>

                <th style={thStyle}>
                  Amount
                </th>

                <th style={thStyle}>
                  Date
                </th>

                <th style={thStyle}>
                  Description
                </th>

                <th style={thStyle}>
                  Status
                </th>

                <th style={thStyle}>
                  Receipt
                </th>

                <th style={thStyle}>
                  Actions
                </th>

              </tr>

            </thead>

            <tbody>

              {currentExpenses.map(
                (expense, index) => (

                  <tr
                    key={expense.id}
                  >

                    <td style={tdStyle}>
                      {startIndex +
                        index +
                        1}
                    </td>

                    <td
                      style={{
                        ...tdStyle,
                        fontWeight: "600",
                      }}
                    >
                      {getVehicleName(
                        expense.vehicle_id
                      )}
                    </td>

                    <td style={tdStyle}>
                      {getContractName(
                        expense.contract_id
                      )}
                    </td>

                    <td style={tdStyle}>
                      {expense.category}
                    </td>

                    <td
                      style={{
                        ...tdStyle,
                        fontWeight: "600",
                      }}
                    >
                      ₹
                      {Number(
                        expense.amount ||
                          0
                      ).toFixed(2)}
                    </td>

                    <td style={tdStyle}>
                      {expense.expense_date}
                    </td>

                    <td style={tdStyle}>
                      {expense.description ||
                        "—"}
                    </td>

                    <td style={tdStyle}>

                      <span
                        style={badge(
                          expense.status
                        )}
                      >
                        {expense.status
                          ? expense.status
                              .charAt(0)
                              .toUpperCase() +
                            expense.status.slice(
                              1
                            )
                          : "Pending"}
                      </span>

                    </td>

                    <td style={tdStyle}>
                      {expense.receipt ||
                        "—"}
                    </td>

                    <td
                      style={{
                        ...tdStyle,
                        whiteSpace:
                          "nowrap",
                      }}
                    >

                      <button
                        style={editButton}
                        onClick={() =>
                          openEditModal(
                            expense
                          )
                        }
                      >
                        ✏️ Edit
                      </button>

                      <button
                        style={deleteButton}
                        onClick={() =>
                          handleDelete(
                            expense.id
                          )
                        }
                      >
                        🗑️ Delete
                      </button>

                    </td>

                  </tr>

                )
              )}

            </tbody>

          </table>

        )}

        {/* ===================================================
            PAGINATION
            =================================================== */}

        {!loading &&
          filteredExpenses.length > 0 && (

            <div
              style={{
                display: "flex",
                justifyContent:
                  "space-between",
                alignItems: "center",
                padding: "18px",
                flexWrap: "wrap",
                gap: "10px",
              }}
            >

              <div
                style={{
                  color: "#6b7280",
                  fontSize: "14px",
                }}
              >

                Page{" "}

                <strong>
                  {safePage}
                </strong>

                {" "} of {" "}

                <strong>
                  {totalPages}
                </strong>

              </div>

              <div
                style={{
                  display: "flex",
                  gap: "6px",
                  flexWrap: "wrap",
                }}
              >

                <button
                  style={{
                    ...refreshButtonStyle,
                    opacity:
                      safePage === 1
                        ? 0.5
                        : 1,
                    cursor:
                      safePage === 1
                        ? "not-allowed"
                        : "pointer",
                  }}
                  disabled={
                    safePage === 1
                  }
                  onClick={() =>
                    setCurrentPage(
                      (page) =>
                        Math.max(
                          1,
                          page - 1
                        )
                    )
                  }
                >
                  ← Previous
                </button>

                {Array.from(
                  {
                    length: totalPages,
                  },
                  (_, index) => (

                    <button
                      key={
                        index + 1
                      }
                      style={{
                        ...refreshButtonStyle,
                        fontWeight:
                          safePage ===
                          index + 1
                            ? "700"
                            : "400",
                        background:
                          safePage ===
                          index + 1
                            ? "#f3f4f6"
                            : "#fff",
                      }}
                      onClick={() =>
                        setCurrentPage(
                          index + 1
                        )
                      }
                    >
                      {index + 1}
                    </button>

                  )
                )}

                <button
                  style={{
                    ...refreshButtonStyle,
                    opacity:
                      safePage ===
                      totalPages
                        ? 0.5
                        : 1,
                    cursor:
                      safePage ===
                      totalPages
                        ? "not-allowed"
                        : "pointer",
                  }}
                  disabled={
                    safePage ===
                    totalPages
                  }
                  onClick={() =>
                    setCurrentPage(
                      (page) =>
                        Math.min(
                          totalPages,
                          page + 1
                        )
                    )
                  }
                >
                  Next →
                </button>

              </div>

            </div>

          )}

      </div>

      {/* =====================================================
          ADD / EDIT MODAL
          ===================================================== */}

      {showModal && (

        <div
          style={modalOverlay}
          onMouseDown={(e) => {
            if (
              e.target ===
              e.currentTarget
            ) {
              closeModal();
            }
          }}
        >

          <div style={modal}>

            {/* MODAL HEADER */}

            <div
              style={{
                display: "flex",
                justifyContent:
                  "space-between",
                alignItems: "center",
                marginBottom: "20px",
              }}
            >

              <div>

                <h2
                  style={{
                    margin: 0,
                    color: "#111827",
                  }}
                >
                  {editingId
                    ? "Edit Expense"
                    : "Add Expense"}
                </h2>

                <p
                  style={{
                    margin:
                      "5px 0 0",
                    color: "#6b7280",
                    fontSize: "13px",
                  }}
                >
                  Enter expense
                  information below.
                </p>

              </div>

              <button
                onClick={closeModal}
                style={{
                  border: "none",
                  background:
                    "#f3f4f6",
                  width: "35px",
                  height: "35px",
                  borderRadius:
                    "50%",
                  cursor:
                    "pointer",
                  fontSize: "18px",
                }}
              >
                ×
              </button>

            </div>

            {/* FORM */}

            <form
              onSubmit={
                handleSubmit
              }
            >

              <div style={formGrid}>

                {/* VEHICLE */}

                <div style={field}>

                  <label style={label}>
                    Vehicle
                  </label>

                  <select
                    name="vehicle_id"
                    value={
                      form.vehicle_id
                    }
                    onChange={
                      handleChange
                    }
                    style={
                      inputStyle
                    }
                  >

                    <option value="">
                      General Expense
                    </option>

                    {vehicles.map(
                      (vehicle) => (

                        <option
                          key={
                            vehicle.id
                          }
                          value={
                            vehicle.id
                          }
                        >
                          {getVehicleName(
                            vehicle.id
                          )}
                        </option>

                      )
                    )}

                  </select>

                </div>

                {/* CONTRACT */}

                <div style={field}>

                  <label style={label}>
                    Contract
                  </label>

                  <select
                    name="contract_id"
                    value={
                      form.contract_id
                    }
                    onChange={
                      handleChange
                    }
                    style={
                      inputStyle
                    }
                  >

                    <option value="">
                      No Contract / Optional
                    </option>

                    {contracts.map(
                      (contract) => (

                        <option
                          key={
                            contract.id
                          }
                          value={
                            contract.id
                          }
                        >
                          {contract.contract_number ||
                            contract.contract_no ||
                            `Contract #${contract.id}`}
                          {" - "}
                          {contract.client_name ||
                            contract.client ||
                            ""}
                        </option>

                      )
                    )}

                  </select>

                </div>

                {/* CATEGORY */}

                <div style={field}>

                  <label style={label}>
                    Category *
                  </label>

                  <input
                    type="text"
                    name="category"
                    value={
                      form.category
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="e.g. Repair, Toll, Insurance"
                    maxLength={100}
                    style={
                      inputStyle
                    }
                    required
                  />

                </div>

                {/* AMOUNT */}

                <div style={field}>

                  <label style={label}>
                    Amount (₹) *
                  </label>

                  <input
                    type="number"
                    name="amount"
                    value={
                      form.amount
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="e.g. 2500"
                    min="0.01"
                    step="0.01"
                    style={
                      inputStyle
                    }
                    required
                  />

                </div>

                {/* DATE */}

                <div style={field}>

                  <label style={label}>
                    Expense Date *
                  </label>

                  <input
                    type="date"
                    name="expense_date"
                    value={
                      form.expense_date
                    }
                    onChange={
                      handleChange
                    }
                    style={
                      inputStyle
                    }
                    required
                  />

                </div>

                {/* STATUS */}

                <div style={field}>

                  <label style={label}>
                    Status
                  </label>

                  <select
                    name="status"
                    value={
                      form.status
                    }
                    onChange={
                      handleChange
                    }
                    style={
                      inputStyle
                    }
                  >

                    <option value="pending">
                      Pending
                    </option>

                    <option value="approved">
                      Approved
                    </option>

                    <option value="rejected">
                      Rejected
                    </option>

                  </select>

                </div>

                {/* APPROVED BY */}

                <div style={field}>

                  <label style={label}>
                    Approved By
                  </label>

                  <input
                    type="number"
                    name="approved_by"
                    value={
                      form.approved_by
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="User ID (optional)"
                    min="1"
                    style={
                      inputStyle
                    }
                  />

                </div>

                {/* RECEIPT */}

                <div style={field}>

                  <label style={label}>
                    Receipt
                  </label>

                  <input
                    type="text"
                    name="receipt"
                    value={
                      form.receipt
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Receipt number / file reference"
                    maxLength={255}
                    style={
                      inputStyle
                    }
                  />

                </div>

                {/* DESCRIPTION */}

                <div
                  style={{
                    ...field,
                    ...fullWidth,
                  }}
                >

                  <label style={label}>
                    Description
                  </label>

                  <textarea
                    name="description"
                    value={
                      form.description
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Describe the expense..."
                    style={
                      textareaStyle
                    }
                  />

                </div>

              </div>

              {/* MODAL FOOTER */}

              <div
                style={{
                  display: "flex",
                  justifyContent:
                    "flex-end",
                  gap: "10px",
                  marginTop: "22px",
                }}
              >

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  style={
                    refreshButtonStyle
                  }
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    ...buttonStyle,
                    opacity:
                      saving
                        ? 0.7
                        : 1,
                    cursor:
                      saving
                        ? "not-allowed"
                        : "pointer",
                  }}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Expense"
                    : "Save Expense"}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  );
}

export default Expenses;