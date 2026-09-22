import React, { useEffect, useMemo, useState } from "react";
import {
  getFuelRecords,
  createFuelRecord,
  updateFuelRecord,
  deleteFuelRecord,
  getVehicles,
} from "../services/api";

const emptyForm = {
  vehicle_id: "", date: "", odometer: "", litres: "", amount: "",
  fuel_station: "", receipt: "", notes: "",
};

function Fuel() {
  const [fuelRecords, setFuelRecords] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const [searchTerm, setSearchTerm] = useState("");
  const [filterVehicle, setFilterVehicle] = useState("");
  const [filterDate, setFilterDate] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 8;

  // =====================================================
  // LOAD DATA
  // =====================================================

  const loadFuelRecords = async () => {
    try {
      setLoading(true);
      const data = await getFuelRecords();
      if (!data.success) throw new Error(data.message || "Failed to load fuel records");
      setFuelRecords(data.fuel_records || []);
    } catch (error) {
      console.error("Fuel list error:", error);
      alert(error.message || "Unable to load fuel records");
    } finally {
      setLoading(false);
    }
  };

  const loadVehicles = async () => {
    try {
      const data = await getVehicles();
      if (!data.success) throw new Error(data.message || "Failed to load vehicles");
      setVehicles(data.vehicles || []);
    } catch (error) {
      console.error("Vehicle loading error:", error);
    }
  };

  useEffect(() => {
    loadFuelRecords();
    loadVehicles();
  }, []);

  // =====================================================
  // VEHICLE NAME
  // =====================================================

  const getVehicleName = (vehicleId) => {
    const vehicle = vehicles.find(
      (v) =>
        Number(v.id) ===
        Number(vehicleId)
    );

    if (!vehicle) {
      return `Vehicle #${vehicleId}`;
    }

    return (
      vehicle.vehicle_number ||
      vehicle.registration_number ||
      vehicle.registration_no ||
      vehicle.vehicle_no ||
      vehicle.name ||
      `Vehicle #${vehicleId}`
    );
  };

  // =====================================================
  // FORM CHANGE
  // =====================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =====================================================
  // OPEN ADD
  // =====================================================

  const openAddModal = () => {
    setEditingId(null);

    setForm({
      ...emptyForm,
      date: new Date()
        .toISOString()
        .split("T")[0],
    });

    setShowModal(true);
  };

  // =====================================================
  // OPEN EDIT
  // =====================================================

  const openEditModal = (record) => {
    setEditingId(record.id);

    setForm({
      vehicle_id:
        record.vehicle_id || "",
      date:
        record.date || "",
      odometer:
        record.odometer || "",
      litres:
        record.litres || "",
      amount:
        record.amount || "",
      fuel_station:
        record.fuel_station || "",
      receipt:
        record.receipt || "",
      notes:
        record.notes || "",
    });

    setShowModal(true);
  };

  // =====================================================
  // CLOSE MODAL
  // =====================================================

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  // =====================================================
  // SAVE
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.vehicle_id) return alert("Please select a vehicle");
    if (!form.date) return alert("Please select fuel date");
    if (form.odometer === "" || Number(form.odometer) < 0) return alert("Please enter a valid odometer");
    if (Number(form.litres) <= 0) return alert("Fuel litres must be greater than 0");
    if (Number(form.amount) <= 0) return alert("Fuel amount must be greater than 0");

    const payload = {
      ...(editingId ? { id: Number(editingId) } : {}),
      vehicle_id: Number(form.vehicle_id),
      date: form.date, odometer: Number(form.odometer),
      litres: Number(form.litres), amount: Number(form.amount),
      fuel_station: form.fuel_station.trim(), receipt: form.receipt.trim(), notes: form.notes.trim(),
    };
    try {
      setSaving(true);
      const data = editingId ? await updateFuelRecord(payload) : await createFuelRecord(payload);
      if (!data.success) throw new Error(data.message || "Operation failed");
      alert(data.message || (editingId ? "Fuel record updated successfully" : "Fuel record created successfully"));
      setShowModal(false); setEditingId(null); setForm(emptyForm);
      await loadFuelRecords();
    } catch (error) {
      console.error("Fuel save error:", error);
      alert(error.message || "Failed to save fuel record");
    } finally { setSaving(false); }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this fuel record?")) return;
    try {
      const data = await deleteFuelRecord(id);
      if (!data.success) throw new Error(data.message || "Failed to delete record");
      alert(data.message || "Fuel record deleted successfully");
      await loadFuelRecords();
    } catch (error) {
      console.error("Fuel delete error:", error);
      alert(error.message || "Failed to delete fuel record");
    }
  };

  // =====================================================
  // FILTER
  // =====================================================

  const filteredRecords = useMemo(() => {
    const search =
      searchTerm
        .trim()
        .toLowerCase();

    return fuelRecords.filter(
      (record) => {
        const vehicleName =
          getVehicleName(
            record.vehicle_id
          ).toLowerCase();

        const station = (
          record.fuel_station ||
          ""
        ).toLowerCase();

        const receipt = (
          record.receipt ||
          ""
        ).toLowerCase();

        const matchesSearch =
          !search ||
          vehicleName.includes(
            search
          ) ||
          station.includes(search) ||
          receipt.includes(search);

        const matchesVehicle =
          !filterVehicle ||
          Number(
            record.vehicle_id
          ) ===
            Number(filterVehicle);

        const matchesDate =
          !filterDate ||
          record.date === filterDate;

        return (
          matchesSearch &&
          matchesVehicle &&
          matchesDate
        );
      }
    );
  }, [
    fuelRecords,
    searchTerm,
    filterVehicle,
    filterDate,
    vehicles,
  ]);

  // =====================================================
  // PAGINATION
  // =====================================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredRecords.length /
        recordsPerPage
    )
  );

  const safeCurrentPage = Math.min(
    currentPage,
    totalPages
  );

  const startIndex =
    (safeCurrentPage - 1) *
    recordsPerPage;

  const currentRecords =
    filteredRecords.slice(
      startIndex,
      startIndex + recordsPerPage
    );

  // =====================================================
  // RESET PAGE WHEN FILTER CHANGES
  // =====================================================

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    filterVehicle,
    filterDate,
  ]);

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalLitres =
    filteredRecords.reduce(
      (sum, record) =>
        sum +
        Number(
          record.litres || 0
        ),
      0
    );

  const totalAmount =
    filteredRecords.reduce(
      (sum, record) =>
        sum +
        Number(
          record.amount || 0
        ),
      0
    );

  const averagePrice =
    totalLitres > 0
      ? totalAmount / totalLitres
      : 0;

  // =====================================================
  // STYLES
  // =====================================================

  const pageStyle = {
    padding: "25px",
    background: "#f5f6fa",
    minHeight: "100vh",
    boxSizing: "border-box",
  };

  const headerStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "15px",
    marginBottom: "25px",
    flexWrap: "wrap",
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

  const primaryButtonStyle = {
    border: "none",
    background: "#2563eb",
    color: "#fff",
    padding: "11px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
    fontSize: "14px",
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

  const statsGridStyle = {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(190px, 1fr))",
    gap: "15px",
    marginBottom: "20px",
  };

  const statCardStyle = {
    background: "#fff",
    borderRadius: "12px",
    padding: "18px",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  };

  const statTitleStyle = {
    fontSize: "13px",
    color: "#6b7280",
    marginBottom: "8px",
  };

  const statValueStyle = {
    fontSize: "25px",
    fontWeight: "700",
    color: "#111827",
  };

  const filterBoxStyle = {
    background: "#fff",
    padding: "18px",
    borderRadius: "12px",
    marginBottom: "20px",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  };

  const filterGridStyle = {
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
    outline: "none",
    fontSize: "14px",
    background: "#fff",
  };

  const tableContainerStyle = {
    background: "#fff",
    borderRadius: "12px",
    overflow: "auto",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  };

  const tableStyle = {
    width: "100%",
    borderCollapse: "collapse",
    minWidth: "1100px",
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

  const editButtonStyle = {
    border: "none",
    background: "#f59e0b",
    color: "#fff",
    padding: "7px 11px",
    borderRadius: "6px",
    cursor: "pointer",
    marginRight: "6px",
  };

  const deleteButtonStyle = {
    border: "none",
    background: "#dc2626",
    color: "#fff",
    padding: "7px 11px",
    borderRadius: "6px",
    cursor: "pointer",
  };

  const modalOverlayStyle = {
    position: "fixed",
    inset: 0,
    background:
      "rgba(0,0,0,0.5)",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: "20px",
    zIndex: 9999,
    overflowY: "auto",
  };

  const modalStyle = {
    background: "#fff",
    width: "100%",
    maxWidth: "720px",
    borderRadius: "14px",
    padding: "25px",
    boxSizing: "border-box",
    margin: "auto",
  };

  const modalHeaderStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "20px",
  };

  const closeButtonStyle = {
    border: "none",
    background: "#f3f4f6",
    width: "35px",
    height: "35px",
    borderRadius: "50%",
    cursor: "pointer",
    fontSize: "18px",
  };

  const formGridStyle = {
    display: "grid",
    gridTemplateColumns:
      "repeat(2, minmax(0, 1fr))",
    gap: "15px",
  };

  const fieldStyle = {
    display: "flex",
    flexDirection: "column",
    gap: "6px",
  };

  const labelStyle = {
    fontSize: "13px",
    fontWeight: "600",
    color: "#374151",
  };

  const fullWidthStyle = {
    gridColumn: "1 / -1",
  };

  const textareaStyle = {
    ...inputStyle,
    minHeight: "85px",
    resize: "vertical",
  };

  const modalFooterStyle = {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "22px",
  };

  const cancelButtonStyle = {
    border:
      "1px solid #d1d5db",
    background: "#fff",
    padding: "10px 18px",
    borderRadius: "8px",
    cursor: "pointer",
  };

  const paginationStyle = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "18px",
    gap: "10px",
    flexWrap: "wrap",
  };

  const paginationButtonsStyle = {
    display: "flex",
    gap: "6px",
  };

  const pageButtonStyle = {
    border:
      "1px solid #d1d5db",
    background: "#fff",
    padding: "7px 11px",
    borderRadius: "6px",
    cursor: "pointer",
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div style={pageStyle}>

      {/* HEADER */}

      <div style={headerStyle}>

        <div>
          <h1 style={titleStyle}>
            Fuel Management
          </h1>

          <p style={subtitleStyle}>
            Track vehicle fuel usage,
            expenses and fuel stations.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: "10px",
          }}
        >
          <button
            style={refreshButtonStyle}
            onClick={loadFuelRecords}
          >
            🔄 Refresh
          </button>

          <button
            style={primaryButtonStyle}
            onClick={openAddModal}
          >
            + Add Fuel
          </button>
        </div>

      </div>


      {/* STATISTICS */}

      <div style={statsGridStyle}>

        <div style={statCardStyle}>
          <div style={statTitleStyle}>
            Total Records
          </div>

          <div style={statValueStyle}>
            {filteredRecords.length}
          </div>
        </div>


        <div style={statCardStyle}>
          <div style={statTitleStyle}>
            Total Fuel
          </div>

          <div style={statValueStyle}>
            {totalLitres.toFixed(2)} L
          </div>
        </div>


        <div style={statCardStyle}>
          <div style={statTitleStyle}>
            Total Expense
          </div>

          <div style={statValueStyle}>
            ₹{totalAmount.toFixed(2)}
          </div>
        </div>


        <div style={statCardStyle}>
          <div style={statTitleStyle}>
            Average Price / Litre
          </div>

          <div style={statValueStyle}>
            ₹{averagePrice.toFixed(2)}
          </div>
        </div>

      </div>


      {/* FILTERS */}

      <div style={filterBoxStyle}>

        <div style={filterGridStyle}>

          <input
            type="text"
            placeholder="🔎 Search vehicle, station..."
            value={searchTerm}
            onChange={(e) =>
              setSearchTerm(
                e.target.value
              )
            }
            style={inputStyle}
          />


          <select
            value={filterVehicle}
            onChange={(e) =>
              setFilterVehicle(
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


          <input
            type="date"
            value={filterDate}
            onChange={(e) =>
              setFilterDate(
                e.target.value
              )
            }
            style={inputStyle}
          />


          <button
            style={refreshButtonStyle}
            onClick={() => {
              setSearchTerm("");
              setFilterVehicle("");
              setFilterDate("");
            }}
          >
            Clear Filters
          </button>

        </div>

      </div>


      {/* SHOWING RECORDS */}

      <div
        style={{
          marginBottom: "15px",
          color: "#666",
          fontSize: "14px",
        }}
      >
        Showing{" "}
        <strong>
          {filteredRecords.length === 0
            ? 0
            : startIndex + 1}
        </strong>{" "}
        -{" "}
        <strong>
          {Math.min(
            startIndex +
              recordsPerPage,
            filteredRecords.length
          )}
        </strong>{" "}
        of{" "}
        <strong>
          {filteredRecords.length}
        </strong>{" "}
        records
      </div>


      {/* TABLE */}

      <div style={tableContainerStyle}>

        {loading ? (
          <div
            style={{
              padding: "50px",
              textAlign: "center",
              color: "#6b7280",
            }}
          >
            Loading fuel records...
          </div>
        ) : currentRecords.length === 0 ? (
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
              ⛽
            </div>

            <strong>
              No fuel records found.
            </strong>

            <div
              style={{
                marginTop: "8px",
                fontSize: "13px",
              }}
            >
              Add a fuel record to
              get started.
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
                  Date
                </th>

                <th style={thStyle}>
                  Odometer
                </th>

                <th style={thStyle}>
                  Litres
                </th>

                <th style={thStyle}>
                  Amount
                </th>

                <th style={thStyle}>
                  Price/L
                </th>

                <th style={thStyle}>
                  Fuel Station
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

              {currentRecords.map(
                (record, index) => {

                  const pricePerLitre =
                    Number(
                      record.litres
                    ) > 0
                      ? Number(
                          record.amount
                        ) /
                        Number(
                          record.litres
                        )
                      : 0;

                  return (
                    <tr
                      key={record.id}
                    >

                      <td
                        style={tdStyle}
                      >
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
                          record.vehicle_id
                        )}
                      </td>


                      <td style={tdStyle}>
                        {record.date}
                      </td>


                      <td style={tdStyle}>
                        {Number(
                          record.odometer
                        ).toFixed(2)}{" "}
                        km
                      </td>


                      <td style={tdStyle}>
                        {Number(
                          record.litres
                        ).toFixed(2)}{" "}
                        L
                      </td>


                      <td
                        style={{
                          ...tdStyle,
                          fontWeight: "600",
                        }}
                      >
                        ₹
                        {Number(
                          record.amount
                        ).toFixed(2)}
                      </td>


                      <td style={tdStyle}>
                        ₹
                        {pricePerLitre.toFixed(
                          2
                        )}
                      </td>


                      <td style={tdStyle}>
                        {record.fuel_station ||
                          "—"}
                      </td>


                      <td style={tdStyle}>
                        {record.receipt ||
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
                          style={
                            editButtonStyle
                          }
                          onClick={() =>
                            openEditModal(
                              record
                            )
                          }
                        >
                          ✏️ Edit
                        </button>


                        <button
                          style={
                            deleteButtonStyle
                          }
                          onClick={() =>
                            handleDelete(
                              record.id
                            )
                          }
                        >
                          🗑️ Delete
                        </button>

                      </td>

                    </tr>
                  );
                }
              )}

            </tbody>

          </table>
        )}


        {/* PAGINATION */}

        {!loading &&
          filteredRecords.length >
            0 && (
            <div
              style={
                paginationStyle
              }
            >

              <div
                style={{
                  color: "#6b7280",
                  fontSize: "14px",
                }}
              >
                Page{" "}
                <strong>
                  {safeCurrentPage}
                </strong>{" "}
                of{" "}
                <strong>
                  {totalPages}
                </strong>
              </div>


              <div
                style={
                  paginationButtonsStyle
                }
              >

                <button
                  style={{
                    ...pageButtonStyle,
                    opacity:
                      safeCurrentPage ===
                      1
                        ? 0.5
                        : 1,
                  }}
                  disabled={
                    safeCurrentPage ===
                    1
                  }
                  onClick={() =>
                    setCurrentPage(
                      (prev) =>
                        Math.max(
                          1,
                          prev - 1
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
                      key={index + 1}
                      style={{
                        ...pageButtonStyle,
                        fontWeight:
                          safeCurrentPage ===
                          index + 1
                            ? "700"
                            : "400",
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
                    ...pageButtonStyle,
                    opacity:
                      safeCurrentPage ===
                      totalPages
                        ? 0.5
                        : 1,
                  }}
                  disabled={
                    safeCurrentPage ===
                    totalPages
                  }
                  onClick={() =>
                    setCurrentPage(
                      (prev) =>
                        Math.min(
                          totalPages,
                          prev + 1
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


      {/* ADD / EDIT MODAL */}

      {showModal && (
        <div
          style={modalOverlayStyle}
          onMouseDown={(e) => {
            if (
              e.target ===
              e.currentTarget
            ) {
              closeModal();
            }
          }}
        >

          <div style={modalStyle}>

            <div
              style={
                modalHeaderStyle
              }
            >

              <div>

                <h2
                  style={{
                    margin: 0,
                    color:
                      "#111827",
                  }}
                >
                  {editingId
                    ? "Edit Fuel Record"
                    : "Add Fuel Record"}
                </h2>

                <p
                  style={{
                    margin:
                      "5px 0 0",
                    color:
                      "#6b7280",
                    fontSize:
                      "13px",
                  }}
                >
                  Enter vehicle fuel
                  information below.
                </p>

              </div>


              <button
                style={
                  closeButtonStyle
                }
                onClick={closeModal}
              >
                ×
              </button>

            </div>


            <form
              onSubmit={
                handleSubmit
              }
            >

              <div
                style={
                  formGridStyle
                }
              >

                {/* VEHICLE */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Vehicle *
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
                    required
                  >

                    <option value="">
                      Select Vehicle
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


                {/* DATE */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Fuel Date *
                  </label>

                  <input
                    type="date"
                    name="date"
                    value={
                      form.date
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


                {/* ODOMETER */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Odometer (KM) *
                  </label>

                  <input
                    type="number"
                    name="odometer"
                    value={
                      form.odometer
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="e.g. 45250"
                    min="0"
                    step="0.01"
                    style={
                      inputStyle
                    }
                    required
                  />

                </div>


                {/* LITRES */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Fuel (Litres) *
                  </label>

                  <input
                    type="number"
                    name="litres"
                    value={
                      form.litres
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="e.g. 45.50"
                    min="0.01"
                    step="0.01"
                    style={
                      inputStyle
                    }
                    required
                  />

                </div>


                {/* AMOUNT */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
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
                    placeholder="e.g. 4500"
                    min="0.01"
                    step="0.01"
                    style={
                      inputStyle
                    }
                    required
                  />

                </div>


                {/* CALCULATED PRICE */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Price / Litre
                  </label>

                  <input
                    type="text"
                    value={
                      form.litres > 0 &&
                      form.amount > 0
                        ? `₹${(
                            Number(
                              form.amount
                            ) /
                            Number(
                              form.litres
                            )
                          ).toFixed(2)}`
                        : "—"
                    }
                    readOnly
                    style={{
                      ...inputStyle,
                      background:
                        "#f9fafb",
                    }}
                  />

                </div>


                {/* FUEL STATION */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Fuel Station
                  </label>

                  <input
                    type="text"
                    name="fuel_station"
                    value={
                      form.fuel_station
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="e.g. Indian Oil"
                    maxLength={150}
                    style={
                      inputStyle
                    }
                  />

                </div>


                {/* RECEIPT */}

                <div
                  style={fieldStyle}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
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
                    placeholder="Receipt number / reference"
                    maxLength={255}
                    style={
                      inputStyle
                    }
                  />

                </div>


                {/* NOTES */}

                <div
                  style={{
                    ...fieldStyle,
                    ...fullWidthStyle,
                  }}
                >

                  <label
                    style={
                      labelStyle
                    }
                  >
                    Notes
                  </label>

                  <textarea
                    name="notes"
                    value={
                      form.notes
                    }
                    onChange={
                      handleChange
                    }
                    placeholder="Additional notes..."
                    style={
                      textareaStyle
                    }
                  />

                </div>

              </div>


              {/* MODAL BUTTONS */}

              <div
                style={
                  modalFooterStyle
                }
              >

                <button
                  type="button"
                  style={
                    cancelButtonStyle
                  }
                  onClick={
                    closeModal
                  }
                  disabled={saving}
                >
                  Cancel
                </button>


                <button
                  type="submit"
                  style={{
                    ...primaryButtonStyle,
                    opacity: saving
                      ? 0.7
                      : 1,
                  }}
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Fuel"
                    : "Save Fuel"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

    </div>
  );
}

export default Fuel;