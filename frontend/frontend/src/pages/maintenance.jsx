import { useEffect, useMemo, useState } from "react";

import {
  getMaintenance,
  createMaintenance,
  updateMaintenance,
  deleteMaintenance,
  getVehicles,
} from "../services/api";

function Maintenance() {
  // =====================================================
  // STATE
  // =====================================================

  const [maintenance, setMaintenance] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("");
  const [filterVehicle, setFilterVehicle] = useState("");

  const [currentPage, setCurrentPage] = useState(1);
  const recordsPerPage = 10;

  // =====================================================
  // FORM
  // =====================================================

  const emptyForm = {
    vehicle_id: "",
    service_date: "",
    odometer: "",
    maintenance_type: "",
    description: "",
    cost: "",
    next_service_km: "",
    workshop: "",
    receipt: "",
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
      const [maintenanceData, vehiclesData] =
        await Promise.all([
          getMaintenance(),
          getVehicles(),
        ]);

      setMaintenance(
        Array.isArray(maintenanceData)
          ? maintenanceData
          : maintenanceData?.maintenance || []
      );

      setVehicles(
        Array.isArray(vehiclesData)
          ? vehiclesData
          : vehiclesData?.vehicles || []
      );
    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Failed to load maintenance records"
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

    if (!form.vehicle_id) {
      setError("Please select a vehicle.");
      return;
    }

    if (!form.service_date) {
      setError("Please select service date.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        vehicle_id: Number(form.vehicle_id),

        service_date: form.service_date,

        odometer:
          form.odometer === ""
            ? null
            : Number(form.odometer),

        maintenance_type:
          form.maintenance_type.trim() || null,

        description:
          form.description.trim() || null,

        cost:
          form.cost === ""
            ? 0
            : Number(form.cost),

        next_service_km:
          form.next_service_km === ""
            ? null
            : Number(form.next_service_km),

        workshop:
          form.workshop.trim() || null,

        receipt:
          form.receipt.trim() || null,
      };

      if (editingId) {
        await updateMaintenance({
          id: editingId,
          ...payload,
        });

        setSuccess(
          "Maintenance record updated successfully."
        );
      } else {
        await createMaintenance(payload);

        setSuccess(
          "Maintenance record created successfully."
        );
      }

      setForm(emptyForm);
      setEditingId(null);

      await refreshMaintenance();

    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Failed to save maintenance record"
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // REFRESH MAINTENANCE
  // =====================================================

  const refreshMaintenance = async () => {
    const data = await getMaintenance();

    setMaintenance(
      Array.isArray(data)
        ? data
        : data?.maintenance || []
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
      vehicle_id: record.vehicle_id ?? "",
      service_date: record.service_date ?? "",
      odometer: record.odometer ?? "",
      maintenance_type:
        record.maintenance_type ?? "",
      description: record.description ?? "",
      cost: record.cost ?? "",
      next_service_km:
        record.next_service_km ?? "",
      workshop: record.workshop ?? "",
      receipt: record.receipt ?? "",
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
      "Are you sure you want to delete this maintenance record?"
    );

    if (!confirmed) return;

    setError("");
    setSuccess("");

    try {
      await deleteMaintenance(id);

      setMaintenance((prev) =>
        prev.filter(
          (item) => Number(item.id) !== Number(id)
        )
      );

      setSuccess(
        "Maintenance record deleted successfully."
      );

      setCurrentPage(1);

    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Failed to delete maintenance record"
      );
    }
  };

  // =====================================================
  // VEHICLE NAME
  // =====================================================

  const getVehicleName = (record) => {
    if (record.vehicle?.name) {
      return record.vehicle.name;
    }

    const vehicle = vehicles.find(
      (item) =>
        Number(item.id) ===
        Number(record.vehicle_id)
    );

    if (vehicle) {
      return (
        vehicle.vehicle_number ||
        vehicle.registration_number ||
        vehicle.name ||
        `Vehicle #${record.vehicle_id}`
      );
    }

    return `Vehicle #${record.vehicle_id}`;
  };

  // =====================================================
  // FILTER
  // =====================================================

  const filteredMaintenance = useMemo(() => {
    const search = searchTerm
      .trim()
      .toLowerCase();

    return maintenance.filter((record) => {
      const vehicleName =
        getVehicleName(record).toLowerCase();

      const type =
        String(
          record.maintenance_type || ""
        ).toLowerCase();

      const workshop =
        String(
          record.workshop || ""
        ).toLowerCase();

      const description =
        String(
          record.description || ""
        ).toLowerCase();

      const matchesSearch =
        !search ||
        vehicleName.includes(search) ||
        type.includes(search) ||
        workshop.includes(search) ||
        description.includes(search);

      const matchesType =
        !filterType ||
        record.maintenance_type === filterType;

      const matchesVehicle =
        !filterVehicle ||
        Number(record.vehicle_id) ===
          Number(filterVehicle);

      return (
        matchesSearch &&
        matchesType &&
        matchesVehicle
      );
    });
  }, [
    maintenance,
    vehicles,
    searchTerm,
    filterType,
    filterVehicle,
  ]);

  // =====================================================
  // PAGINATION
  // =====================================================

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredMaintenance.length /
        recordsPerPage
    )
  );

  const startIndex =
    (currentPage - 1) *
    recordsPerPage;

  const currentRecords =
    filteredMaintenance.slice(
      startIndex,
      startIndex + recordsPerPage
    );

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalRecords =
    maintenance.length;

  const totalCost = maintenance.reduce(
    (sum, record) =>
      sum + Number(record.cost || 0),
    0
  );

  const thisMonthCount =
    maintenance.filter((record) => {
      if (!record.service_date) return false;

      const date = new Date(
        record.service_date
      );

      const now = new Date();

      return (
        date.getMonth() ===
          now.getMonth() &&
        date.getFullYear() ===
          now.getFullYear()
      );
    }).length;

  // =====================================================
  // PAGE CHANGE
  // =====================================================

  const goToPage = (page) => {
    if (page < 1 || page > totalPages) {
      return;
    }

    setCurrentPage(page);
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const handleRefresh = async () => {
    setError("");
    setSuccess("");

    try {
      await refreshMaintenance();

      setSuccess(
        "Maintenance records refreshed."
      );

    } catch (err) {
      console.error(err);

      setError(
        err.message ||
          "Failed to refresh maintenance records"
      );
    }
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div style={pageStyle}>

      {/* HEADER */}

      <div style={headerStyle}>
        <div>
          <h1 style={titleStyle}>
            Vehicle Maintenance
          </h1>

          <p style={subtitleStyle}>
            Manage vehicle servicing and
            maintenance records.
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

      {/* MESSAGES */}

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

      {/* STATISTICS */}

      <div style={statsGridStyle}>

        <div style={summaryCardStyle}>
          <span>Total Records</span>

          <strong style={summaryNumberStyle}>
            {totalRecords}
          </strong>
        </div>

        <div style={summaryCardStyle}>
          <span>Total Maintenance Cost</span>

          <strong style={summaryNumberStyle}>
            ₹{totalCost.toFixed(2)}
          </strong>
        </div>

        <div style={summaryCardStyle}>
          <span>This Month</span>

          <strong style={summaryNumberStyle}>
            {thisMonthCount}
          </strong>
        </div>

      </div>

      {/* FORM */}

      <div style={cardStyle}>

        <h2 style={sectionTitleStyle}>
          {editingId
            ? "Edit Maintenance"
            : "Add Maintenance"}
        </h2>

        <form onSubmit={handleSubmit}>

          <div style={gridStyle}>

            {/* VEHICLE */}

            <div>
              <label style={labelStyle}>
                Vehicle
              </label>

              <select
                name="vehicle_id"
                value={form.vehicle_id}
                onChange={handleChange}
                required
                style={inputStyle}
              >
                <option value="">
                  Select Vehicle
                </option>

                {vehicles.map((vehicle) => (
                  <option
                    key={vehicle.id}
                    value={vehicle.id}
                  >
                    {vehicle.vehicle_number ||
                      vehicle.registration_number ||
                      vehicle.name ||
                      `Vehicle #${vehicle.id}`}
                  </option>
                ))}
              </select>
            </div>

            {/* DATE */}

            <div>
              <label style={labelStyle}>
                Service Date
              </label>

              <input
                type="date"
                name="service_date"
                value={form.service_date}
                onChange={handleChange}
                required
                style={inputStyle}
              />
            </div>

            {/* ODOMETER */}

            <div>
              <label style={labelStyle}>
                Odometer
              </label>

              <input
                type="number"
                step="0.01"
                name="odometer"
                value={form.odometer}
                onChange={handleChange}
                placeholder="Current KM"
                style={inputStyle}
              />
            </div>

            {/* MAINTENANCE TYPE */}

            <div>
              <label style={labelStyle}>
                Maintenance Type
              </label>

              <input
                type="text"
                name="maintenance_type"
                value={form.maintenance_type}
                onChange={handleChange}
                placeholder="Oil Change, Repair..."
                style={inputStyle}
              />
            </div>

            {/* COST */}

            <div>
              <label style={labelStyle}>
                Cost
              </label>

              <input
                type="number"
                step="0.01"
                min="0"
                name="cost"
                value={form.cost}
                onChange={handleChange}
                placeholder="₹0.00"
                style={inputStyle}
              />
            </div>

            {/* NEXT SERVICE */}

            <div>
              <label style={labelStyle}>
                Next Service KM
              </label>

              <input
                type="number"
                step="0.01"
                name="next_service_km"
                value={form.next_service_km}
                onChange={handleChange}
                placeholder="Next service KM"
                style={inputStyle}
              />
            </div>

            {/* WORKSHOP */}

            <div>
              <label style={labelStyle}>
                Workshop
              </label>

              <input
                type="text"
                name="workshop"
                value={form.workshop}
                onChange={handleChange}
                placeholder="Workshop name"
                style={inputStyle}
              />
            </div>

            {/* RECEIPT */}

            <div>
              <label style={labelStyle}>
                Receipt
              </label>

              <input
                type="text"
                name="receipt"
                value={form.receipt}
                onChange={handleChange}
                placeholder="Receipt number / file"
                style={inputStyle}
              />
            </div>

            {/* DESCRIPTION */}

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={labelStyle}>
                Description
              </label>

              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the maintenance work..."
                rows="4"
                style={{
                  ...inputStyle,
                  resize: "vertical",
                }}
              />
            </div>

          </div>

          {/* FORM BUTTONS */}

          <div style={formButtonsStyle}>

            <button
              type="submit"
              disabled={saving}
              style={buttonStyle}
            >
              {saving
                ? "Saving..."
                : editingId
                ? "Update Maintenance"
                : "Save Maintenance"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                style={cancelButtonStyle}
              >
                Cancel
              </button>
            )}

          </div>

        </form>
      </div>

      {/* FILTERS */}

      <div style={cardStyle}>

        <h2 style={sectionTitleStyle}>
          Maintenance Records
        </h2>

        <div style={filterGridStyle}>

          {/* SEARCH */}

          <input
            type="text"
            placeholder="🔎 Search vehicle, type, workshop..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            style={inputStyle}
          />

          {/* VEHICLE FILTER */}

          <select
            value={filterVehicle}
            onChange={(e) => {
              setFilterVehicle(e.target.value);
              setCurrentPage(1);
            }}
            style={inputStyle}
          >
            <option value="">
              All Vehicles
            </option>

            {vehicles.map((vehicle) => (
              <option
                key={vehicle.id}
                value={vehicle.id}
              >
                {vehicle.vehicle_number ||
                  vehicle.registration_number ||
                  vehicle.name ||
                  `Vehicle #${vehicle.id}`}
              </option>
            ))}
          </select>

          {/* TYPE FILTER */}

          <select
            value={filterType}
            onChange={(e) => {
              setFilterType(e.target.value);
              setCurrentPage(1);
            }}
            style={inputStyle}
          >
            <option value="">
              All Maintenance Types
            </option>

            {[
              ...new Set(
                maintenance
                  .map(
                    (item) =>
                      item.maintenance_type
                  )
                  .filter(Boolean)
              ),
            ].map((type) => (
              <option
                key={type}
                value={type}
              >
                {type}
              </option>
            ))}
          </select>

        </div>

        {/* RECORD COUNT */}

        <div style={recordCountStyle}>
          Showing{" "}
          <strong>
            {filteredMaintenance.length === 0
              ? 0
              : startIndex + 1}
          </strong>{" "}
          -{" "}
          <strong>
            {Math.min(
              startIndex + recordsPerPage,
              filteredMaintenance.length
            )}
          </strong>{" "}
          of{" "}
          <strong>
            {filteredMaintenance.length}
          </strong>{" "}
          records
        </div>

        {/* TABLE */}

        {loading ? (
          <p>Loading maintenance...</p>
        ) : currentRecords.length === 0 ? (
          <p>
            No maintenance records found.
          </p>
        ) : (
          <div style={tableWrapperStyle}>

            <table style={tableStyle}>

              <thead>
                <tr>
                  <th style={thStyle}>
                    ID
                  </th>

                  <th style={thStyle}>
                    Vehicle
                  </th>

                  <th style={thStyle}>
                    Service Date
                  </th>

                  <th style={thStyle}>
                    Type
                  </th>

                  <th style={thStyle}>
                    Odometer
                  </th>

                  <th style={thStyle}>
                    Cost
                  </th>

                  <th style={thStyle}>
                    Next Service
                  </th>

                  <th style={thStyle}>
                    Workshop
                  </th>

                  <th style={thStyle}>
                    Description
                  </th>

                  <th style={thStyle}>
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>

                {currentRecords.map(
                  (record) => (
                    <tr key={record.id}>

                      <td style={tdStyle}>
                        #{record.id}
                      </td>

                      <td style={tdStyle}>
                        {getVehicleName(record)}
                      </td>

                      <td style={tdStyle}>
                        {record.service_date}
                      </td>

                      <td style={tdStyle}>
                        {record.maintenance_type ||
                          "-"}
                      </td>

                      <td style={tdStyle}>
                        {record.odometer !==
                        null &&
                        record.odometer !==
                          undefined
                          ? `${record.odometer} KM`
                          : "-"}
                      </td>

                      <td style={tdStyle}>
                        ₹
                        {Number(
                          record.cost || 0
                        ).toFixed(2)}
                      </td>

                      <td style={tdStyle}>
                        {record.next_service_km !==
                          null &&
                        record.next_service_km !==
                          undefined
                          ? `${record.next_service_km} KM`
                          : "-"}
                      </td>

                      <td style={tdStyle}>
                        {record.workshop ||
                          "-"}
                      </td>

                      <td style={tdStyle}>
                        {record.description ||
                          "-"}
                      </td>

                      <td style={tdStyle}>

                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                          }}
                        >

                          <button
                            type="button"
                            onClick={() =>
                              handleEdit(record)
                            }
                            style={
                              smallButtonStyle
                            }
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
                                "#b00020",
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

        {/* PAGINATION */}

        {filteredMaintenance.length >
          recordsPerPage && (
          <div style={paginationStyle}>

            <button
              type="button"
              onClick={() =>
                goToPage(
                  currentPage - 1
                )
              }
              disabled={currentPage === 1}
              style={pageButtonStyle}
            >
              ← Previous
            </button>

            <span>
              Page{" "}
              <strong>
                {currentPage}
              </strong>{" "}
              of{" "}
              <strong>
                {totalPages}
              </strong>
            </span>

            <button
              type="button"
              onClick={() =>
                goToPage(
                  currentPage + 1
                )
              }
              disabled={
                currentPage ===
                totalPages
              }
              style={pageButtonStyle}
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
// STYLES
// =====================================================

const pageStyle = {
  padding: "24px",
  maxWidth: "1500px",
  margin: "0 auto",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "24px",
  gap: "15px",
  flexWrap: "wrap",
};

const titleStyle = {
  margin: 0,
  fontSize: "30px",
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
};

const sectionTitleStyle = {
  marginTop: 0,
  marginBottom: "20px",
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
    "repeat(auto-fit, minmax(220px, 1fr))",
  gap: "12px",
  marginBottom: "18px",
};

const statsGridStyle = {
  display: "grid",
  gridTemplateColumns:
    "repeat(auto-fit, minmax(200px, 1fr))",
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

const summaryNumberStyle = {
  fontSize: "25px",
  fontWeight: "700",
};

const inputStyle = {
  width: "100%",
  padding: "10px",
  marginTop: "6px",
  border: "1px solid #ccc",
  borderRadius: "6px",
  boxSizing: "border-box",
  fontSize: "14px",
};

const labelStyle = {
  fontWeight: "600",
  fontSize: "14px",
};

const buttonStyle = {
  padding: "10px 18px",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  background: "#333",
  color: "#fff",
};

const cancelButtonStyle = {
  ...buttonStyle,
  background: "#777",
};

const smallButtonStyle = {
  padding: "7px 12px",
  border: "none",
  borderRadius: "5px",
  cursor: "pointer",
  background: "#333",
  color: "#fff",
};

const formButtonsStyle = {
  marginTop: "20px",
  display: "flex",
  gap: "10px",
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

const recordCountStyle = {
  marginBottom: "15px",
  color: "#666",
  fontSize: "14px",
};

const tableWrapperStyle = {
  overflowX: "auto",
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse",
  minWidth: "1200px",
};

const thStyle = {
  textAlign: "left",
  padding: "12px",
  borderBottom: "2px solid #ddd",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "12px",
  borderBottom: "1px solid #eee",
  verticalAlign: "top",
};

const paginationStyle = {
  marginTop: "20px",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
  gap: "20px",
};

const pageButtonStyle = {
  padding: "8px 14px",
  border: "1px solid #ccc",
  borderRadius: "5px",
  background: "#fff",
  cursor: "pointer",
};

export default Maintenance;