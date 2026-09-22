import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    getDrivers,
    createDriver,
    updateDriver,
    deleteDriver,
    getVehicles
} from "../services/api";


// ============================================================
// EMPTY FORM
// ============================================================

const emptyForm = {
    name: "",
    phone: "",
    license_no: "",
    license_expiry: "",
    joining_date: "",
    salary: "",
    assigned_vehicle_id: "",
    status: "active"
};


// ============================================================
// DRIVERS COMPONENT
// ============================================================

export default function Drivers() {

    const [drivers, setDrivers] = useState([]);
    const [vehicles, setVehicles] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showModal, setShowModal] = useState(false);

    const [editingId, setEditingId] =
        useState(null);

    const [form, setForm] =
        useState(emptyForm);

    const [searchTerm, setSearchTerm] =
        useState("");

    const [filterStatus, setFilterStatus] =
        useState("");

    const [currentPage, setCurrentPage] =
        useState(1);

    const recordsPerPage = 8;


// ============================================================
// LOAD DRIVERS
// ============================================================

    const loadDrivers = async () => {

        try {

            setLoading(true);

            const data =
                await getDrivers();

            if (data.success) {

                setDrivers(
                    data.drivers || []
                );

            } else {

                alert(
                    data.message ||
                    "Unable to load drivers"
                );
            }

        } catch (error) {

            console.error(
                "Load drivers error:",
                error
            );

            alert(
                error.message ||
                "Unable to connect to driver API"
            );

        } finally {

            setLoading(false);
        }
    };


    const loadVehicles = async () => {
        try {
            const data = await getVehicles();
            setVehicles(data?.vehicles || []);
        } catch (error) {
            console.error("Load vehicles error:", error);
            setVehicles([]);
        }
    };

    useEffect(() => {

        loadDrivers();
        loadVehicles();

    }, []);


// ============================================================
// FORM CHANGE
// ============================================================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setForm(prev => ({
            ...prev,
            [name]: value
        }));
    };


// ============================================================
// OPEN ADD MODAL
// ============================================================

    const openAddModal = () => {

        setEditingId(null);

        setForm({
            ...emptyForm,
            joining_date:
                new Date()
                    .toISOString()
                    .split("T")[0]
        });

        setShowModal(true);
    };


// ============================================================
// OPEN EDIT MODAL
// ============================================================

    const openEditModal = (driver) => {

        setEditingId(driver.id);

        setForm({

            name:
                driver.name || "",

            phone:
                driver.phone || "",

            license_no:
                driver.license_no || "",

            license_expiry:
                driver.license_expiry || "",

            joining_date:
                driver.joining_date || "",

            salary:
                driver.salary || "",

            assigned_vehicle_id:
                driver.assigned_vehicle_id || "",

            status:
                driver.status || "active"

        });

        setShowModal(true);
    };


// ============================================================
// CLOSE MODAL
// ============================================================

    const closeModal = () => {

        if (saving) return;

        setShowModal(false);

        setEditingId(null);

        setForm(emptyForm);
    };


// ============================================================
// SAVE DRIVER
// ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (!form.name.trim()) {

            alert(
                "Driver name is required"
            );

            return;
        }


        if (
            form.phone &&
            !/^[0-9+\-\s]{7,15}$/.test(
                form.phone.trim()
            )
        ) {

            alert(
                "Please enter a valid phone number"
            );

            return;
        }


        const payload = {

            name:
                form.name.trim(),

            phone:
                form.phone.trim(),

            license_no:
                form.license_no.trim(),

            license_expiry:
                form.license_expiry || null,

            joining_date:
                form.joining_date || null,

            salary:
                Number(form.salary || 0),

            assigned_vehicle_id:
                form.assigned_vehicle_id
                    ? Number(
                        form.assigned_vehicle_id
                    )
                    : null,

            status:
                form.status

        };


        try {

            setSaving(true);


            let data;


            // ==================================================
            // UPDATE
            // ==================================================

            if (editingId) {

                data =
                    await updateDriver(
                        Number(editingId),
                        payload
                    );

            }

            // ==================================================
            // CREATE
            // ==================================================

            else {

                data =
                    await createDriver(
                        payload
                    );
            }


            if (!data.success) {

                throw new Error(
                    data.message ||
                    (
                        editingId
                            ? "Unable to update driver"
                            : "Unable to create driver"
                    )
                );
            }


            alert(
                data.message ||
                (
                    editingId
                        ? "Driver updated successfully"
                        : "Driver added successfully"
                )
            );


            closeModal();

            await loadDrivers();


        } catch (error) {

            console.error(
                "Save driver error:",
                error
            );

            alert(
                error.message ||
                "Failed to save driver"
            );

        } finally {

            setSaving(false);
        }
    };


// ============================================================
// DELETE DRIVER
// ============================================================

    const handleDelete = async (id) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to delete this driver?"
            );


        if (!confirmed) return;


        try {

            const data =
                await deleteDriver(
                    Number(id)
                );


            if (!data.success) {

                throw new Error(
                    data.message ||
                    "Unable to delete driver"
                );
            }


            alert(
                data.message ||
                "Driver deleted successfully"
            );


            await loadDrivers();


        } catch (error) {

            console.error(
                "Delete driver error:",
                error
            );

            alert(
                error.message ||
                "Failed to delete driver"
            );
        }
    };


// ============================================================
// FILTER
// ============================================================

    const filteredDrivers = useMemo(() => {

        const search =
            searchTerm
                .trim()
                .toLowerCase();


        return drivers.filter(
            (driver) => {

                const name =
                    (
                        driver.name ||
                        ""
                    ).toLowerCase();


                const phone =
                    (
                        driver.phone ||
                        ""
                    ).toLowerCase();


                const license =
                    (
                        driver.license_no ||
                        ""
                    ).toLowerCase();


                const vehicle =
                    (
                        driver.vehicle_number ||
                        driver.assigned_vehicle_id ||
                        ""
                    )
                    .toString()
                    .toLowerCase();


                const matchesSearch =
                    !search ||
                    name.includes(search) ||
                    phone.includes(search) ||
                    license.includes(search) ||
                    vehicle.includes(search);


                const matchesStatus =
                    !filterStatus ||
                    driver.status ===
                        filterStatus;


                return (
                    matchesSearch &&
                    matchesStatus
                );
            }
        );

    }, [
        drivers,
        searchTerm,
        filterStatus
    ]);


// ============================================================
// PAGINATION
// ============================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredDrivers.length /
                recordsPerPage
            )
        );


    const safeCurrentPage =
        Math.min(
            currentPage,
            totalPages
        );


    const startIndex =
        (safeCurrentPage - 1) *
        recordsPerPage;


    const currentDrivers =
        filteredDrivers.slice(
            startIndex,
            startIndex +
            recordsPerPage
        );


// ============================================================
// RESET PAGE WHEN FILTER CHANGES
// ============================================================

    useEffect(() => {

        setCurrentPage(1);

    }, [
        searchTerm,
        filterStatus
    ]);


// ============================================================
// STATISTICS
// ============================================================

    const totalDrivers =
        filteredDrivers.length;


    const activeDrivers =
        filteredDrivers.filter(
            driver =>
                driver.status === "active"
        ).length;


    const inactiveDrivers =
        filteredDrivers.filter(
            driver =>
                driver.status === "inactive"
        ).length;


    const onLeaveDrivers =
        filteredDrivers.filter(
            driver =>
                driver.status === "on_leave"
        ).length;


// ============================================================
// STYLES
// ============================================================

    const pageStyle = {

        padding: "25px",

        background: "#f5f6fa",

        minHeight: "100vh",

        boxSizing: "border-box"

    };


    const headerStyle = {

        display: "flex",

        justifyContent:
            "space-between",

        alignItems: "center",

        gap: "15px",

        marginBottom: "25px",

        flexWrap: "wrap"

    };


    const titleStyle = {

        margin: 0,

        fontSize: "28px",

        color: "#1f2937"

    };


    const subtitleStyle = {

        margin: "6px 0 0",

        color: "#6b7280",

        fontSize: "14px"

    };


    const buttonGroupStyle = {

        display: "flex",

        gap: "10px",

        flexWrap: "wrap"

    };


    const primaryButtonStyle = {

        border: "none",

        background: "#2563eb",

        color: "#fff",

        padding: "11px 18px",

        borderRadius: "8px",

        cursor: "pointer",

        fontWeight: "600",

        fontSize: "14px"

    };


    const refreshButtonStyle = {

        border:
            "1px solid #d1d5db",

        background: "#fff",

        color: "#374151",

        padding: "10px 15px",

        borderRadius: "8px",

        cursor: "pointer",

        fontWeight: "600"

    };


    const statsGridStyle = {

        display: "grid",

        gridTemplateColumns:
            "repeat(auto-fit, minmax(190px, 1fr))",

        gap: "15px",

        marginBottom: "20px"

    };


    const statCardStyle = {

        background: "#fff",

        borderRadius: "12px",

        padding: "18px",

        boxShadow:
            "0 2px 10px rgba(0,0,0,0.06)"

    };


    const statTitleStyle = {

        fontSize: "13px",

        color: "#6b7280",

        marginBottom: "8px"

    };


    const statValueStyle = {

        fontSize: "25px",

        fontWeight: "700",

        color: "#111827"

    };


    const filterBoxStyle = {

        background: "#fff",

        padding: "18px",

        borderRadius: "12px",

        marginBottom: "20px",

        boxShadow:
            "0 2px 10px rgba(0,0,0,0.06)"

    };


    const filterGridStyle = {

        display: "grid",

        gridTemplateColumns:
            "repeat(auto-fit, minmax(200px, 1fr))",

        gap: "12px"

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

        background: "#fff"

    };


    const tableContainerStyle = {

        background: "#fff",

        borderRadius: "12px",

        overflow: "auto",

        boxShadow:
            "0 2px 10px rgba(0,0,0,0.06)"

    };


    const tableStyle = {

        width: "100%",

        borderCollapse: "collapse",

        minWidth: "1000px"

    };


    const thStyle = {

        padding: "14px 12px",

        background: "#f9fafb",

        borderBottom:
            "1px solid #e5e7eb",

        textAlign: "left",

        fontSize: "13px",

        color: "#4b5563",

        whiteSpace: "nowrap"

    };


    const tdStyle = {

        padding: "13px 12px",

        borderBottom:
            "1px solid #f0f0f0",

        fontSize: "14px",

        color: "#374151"

    };


    const editButtonStyle = {

        border: "none",

        background: "#f59e0b",

        color: "#fff",

        padding: "7px 11px",

        borderRadius: "6px",

        cursor: "pointer",

        marginRight: "6px"

    };


    const deleteButtonStyle = {

        border: "none",

        background: "#dc2626",

        color: "#fff",

        padding: "7px 11px",

        borderRadius: "6px",

        cursor: "pointer"

    };


    const statusStyle = {

        display: "inline-block",

        padding:
            "5px 9px",

        borderRadius: "20px",

        fontSize: "12px",

        fontWeight: "600"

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

        overflowY: "auto"

    };


    const modalStyle = {

        background: "#fff",

        width: "100%",

        maxWidth: "720px",

        borderRadius: "14px",

        padding: "25px",

        boxSizing: "border-box",

        margin: "auto"

    };


    const modalHeaderStyle = {

        display: "flex",

        justifyContent:
            "space-between",

        alignItems: "center",

        marginBottom: "20px"

    };


    const closeButtonStyle = {

        border: "none",

        background: "#f3f4f6",

        width: "35px",

        height: "35px",

        borderRadius: "50%",

        cursor: "pointer",

        fontSize: "18px"

    };


    const formGridStyle = {

        display: "grid",

        gridTemplateColumns:
            "repeat(2, minmax(0, 1fr))",

        gap: "15px"

    };


    const fieldStyle = {

        display: "flex",

        flexDirection: "column",

        gap: "6px"

    };


    const labelStyle = {

        fontSize: "13px",

        fontWeight: "600",

        color: "#374151"

    };


    const fullWidthStyle = {

        gridColumn: "1 / -1"

    };


    const modalFooterStyle = {

        display: "flex",

        justifyContent: "flex-end",

        gap: "10px",

        marginTop: "22px"

    };


    const cancelButtonStyle = {

        border:
            "1px solid #d1d5db",

        background: "#fff",

        padding: "10px 18px",

        borderRadius: "8px",

        cursor: "pointer"

    };


    const paginationStyle = {

        display: "flex",

        justifyContent:
            "space-between",

        alignItems: "center",

        padding: "18px",

        gap: "10px",

        flexWrap: "wrap"

    };


    const paginationButtonsStyle = {

        display: "flex",

        gap: "6px",

        flexWrap: "wrap"

    };


    const pageButtonStyle = {

        border:
            "1px solid #d1d5db",

        background: "#fff",

        padding: "7px 11px",

        borderRadius: "6px",

        cursor: "pointer"

    };


// ============================================================
// RENDER
// ============================================================

    return (

        <div style={pageStyle}>

            {/* HEADER */}

            <div style={headerStyle}>

                <div>

                    <h1 style={titleStyle}>
                        Drivers
                    </h1>

                    <p style={subtitleStyle}>
                        Manage drivers, licenses,
                        salaries and vehicle assignments.
                    </p>

                </div>


                <div style={buttonGroupStyle}>

                    <button
                        style={refreshButtonStyle}
                        onClick={loadDrivers}
                    >
                        🔄 Refresh
                    </button>


                    <button
                        style={primaryButtonStyle}
                        onClick={openAddModal}
                    >
                        + Add Driver
                    </button>

                </div>

            </div>


            {/* STATISTICS */}

            <div style={statsGridStyle}>

                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Total Drivers
                    </div>

                    <div style={statValueStyle}>
                        {totalDrivers}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Active Drivers
                    </div>

                    <div style={statValueStyle}>
                        {activeDrivers}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Inactive Drivers
                    </div>

                    <div style={statValueStyle}>
                        {inactiveDrivers}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        On Leave
                    </div>

                    <div style={statValueStyle}>
                        {onLeaveDrivers}
                    </div>

                </div>

            </div>


            {/* FILTERS */}

            <div style={filterBoxStyle}>

                <div style={filterGridStyle}>

                    <input
                        type="text"
                        placeholder="🔎 Search name, phone, license..."
                        value={searchTerm}
                        onChange={(e) =>
                            setSearchTerm(
                                e.target.value
                            )
                        }
                        style={inputStyle}
                    />


                    <select
                        value={filterStatus}
                        onChange={(e) =>
                            setFilterStatus(
                                e.target.value
                            )
                        }
                        style={inputStyle}
                    >

                        <option value="">
                            All Status
                        </option>

                        <option value="active">
                            Active
                        </option>

                        <option value="inactive">
                            Inactive
                        </option>

                        <option value="on_leave">
                            On Leave
                        </option>

                    </select>


                    <button
                        style={refreshButtonStyle}
                        onClick={() => {

                            setSearchTerm("");

                            setFilterStatus("");

                        }}
                    >
                        Clear Filters
                    </button>

                </div>

            </div>


            {/* SHOWING */}

            <div
                style={{
                    marginBottom: "15px",
                    color: "#666",
                    fontSize: "14px"
                }}
            >

                Showing{" "}

                <strong>
                    {filteredDrivers.length === 0
                        ? 0
                        : startIndex + 1}
                </strong>

                {" - "}

                <strong>
                    {Math.min(
                        startIndex +
                        recordsPerPage,
                        filteredDrivers.length
                    )}
                </strong>

                {" of "}

                <strong>
                    {filteredDrivers.length}
                </strong>

                {" drivers"}

            </div>


            {/* TABLE */}

            <div style={tableContainerStyle}>

                {loading ? (

                    <div
                        style={{
                            padding: "50px",
                            textAlign: "center",
                            color: "#6b7280"
                        }}
                    >
                        Loading drivers...
                    </div>

                ) : currentDrivers.length === 0 ? (

                    <div
                        style={{
                            padding: "50px",
                            textAlign: "center",
                            color: "#6b7280"
                        }}
                    >

                        <div
                            style={{
                                fontSize: "35px",
                                marginBottom: "10px"
                            }}
                        >
                            👨‍✈️
                        </div>

                        <strong>
                            No drivers found.
                        </strong>

                        <div
                            style={{
                                marginTop: "8px",
                                fontSize: "13px"
                            }}
                        >
                            Add a driver to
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
                                    Driver
                                </th>

                                <th style={thStyle}>
                                    Phone
                                </th>

                                <th style={thStyle}>
                                    License
                                </th>

                                <th style={thStyle}>
                                    Vehicle
                                </th>

                                <th style={thStyle}>
                                    Salary
                                </th>

                                <th style={thStyle}>
                                    Joining Date
                                </th>

                                <th style={thStyle}>
                                    Status
                                </th>

                                <th style={thStyle}>
                                    Actions
                                </th>

                            </tr>

                        </thead>


                        <tbody>

                            {currentDrivers.map(
                                (driver, index) => {

                                    let statusClass =
                                        driver.status ||
                                        "active";


                                    let statusText =
                                        statusClass
                                            .replace(
                                                "_",
                                                " "
                                            );


                                    return (

                                        <tr
                                            key={
                                                driver.id
                                            }
                                        >

                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    startIndex +
                                                    index +
                                                    1
                                                }
                                            </td>


                                            <td
                                                style={{
                                                    ...tdStyle,
                                                    fontWeight:
                                                        "600"
                                                }}
                                            >
                                                {
                                                    driver.name ||
                                                    "—"
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    driver.phone ||
                                                    "—"
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    driver.license_no ||
                                                    "—"
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >

                                                {
                                                    driver.vehicle_number
                                                        ? driver.vehicle_number
                                                        : driver.assigned_vehicle_id
                                                            ? `Vehicle #${driver.assigned_vehicle_id}`
                                                            : "Not assigned"
                                                }

                                            </td>


                                            <td
                                                style={{
                                                    ...tdStyle,
                                                    fontWeight:
                                                        "600"
                                                }}
                                            >

                                                ₹
                                                {Number(
                                                    driver.salary ||
                                                    0
                                                ).toLocaleString(
                                                    "en-IN"
                                                )}

                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    driver.joining_date ||
                                                    "—"
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >

                                                <span
                                                    style={{
                                                        ...statusStyle,

                                                        background:
                                                            statusClass ===
                                                            "active"
                                                                ? "#dcfce7"
                                                                : statusClass ===
                                                                  "inactive"
                                                                    ? "#fee2e2"
                                                                    : "#fef3c7",

                                                        color:
                                                            statusClass ===
                                                            "active"
                                                                ? "#166534"
                                                                : statusClass ===
                                                                  "inactive"
                                                                    ? "#991b1b"
                                                                    : "#92400e"
                                                    }}
                                                >

                                                    {statusText}

                                                </span>

                                            </td>


                                            <td
                                                style={{
                                                    ...tdStyle,
                                                    whiteSpace:
                                                        "nowrap"
                                                }}
                                            >

                                                {/* EDIT */}

                                                <button
                                                    style={
                                                        editButtonStyle
                                                    }
                                                    onClick={() =>
                                                        openEditModal(
                                                            driver
                                                        )
                                                    }
                                                >
                                                    ✏️ Edit
                                                </button>


                                                {/* DELETE */}

                                                <button
                                                    style={
                                                        deleteButtonStyle
                                                    }
                                                    onClick={() =>
                                                        handleDelete(
                                                            driver.id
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
                    filteredDrivers.length > 0 && (

                        <div
                            style={
                                paginationStyle
                            }
                        >

                            <div
                                style={{
                                    color:
                                        "#6b7280",
                                    fontSize:
                                        "14px"
                                }}
                            >

                                Page{" "}

                                <strong>
                                    {safeCurrentPage}
                                </strong>

                                {" of "}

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
                                                : 1
                                    }}

                                    disabled={
                                        safeCurrentPage ===
                                        1
                                    }

                                    onClick={() =>
                                        setCurrentPage(
                                            prev =>
                                                Math.max(
                                                    1,
                                                    prev -
                                                    1
                                                )
                                        )
                                    }
                                >
                                    ← Previous
                                </button>


                                {Array.from(
                                    {
                                        length:
                                            totalPages
                                    },
                                    (_, index) => (

                                        <button
                                            key={
                                                index +
                                                1
                                            }

                                            style={{
                                                ...pageButtonStyle,

                                                fontWeight:
                                                    safeCurrentPage ===
                                                    index +
                                                    1
                                                        ? "700"
                                                        : "400"
                                            }}

                                            onClick={() =>
                                                setCurrentPage(
                                                    index +
                                                    1
                                                )
                                            }
                                        >
                                            {
                                                index +
                                                1
                                            }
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
                                                : 1
                                    }}

                                    disabled={
                                        safeCurrentPage ===
                                        totalPages
                                    }

                                    onClick={() =>
                                        setCurrentPage(
                                            prev =>
                                                Math.min(
                                                    totalPages,
                                                    prev +
                                                    1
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


            {/* ==================================================
                ADD / EDIT MODAL
            ================================================== */}

            {showModal && (

                <div
                    style={
                        modalOverlayStyle
                    }

                    onMouseDown={(e) => {

                        if (
                            e.target ===
                            e.currentTarget
                        ) {
                            closeModal();
                        }

                    }}
                >

                    <div
                        style={
                            modalStyle
                        }
                    >

                        {/* MODAL HEADER */}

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
                                            "#111827"
                                    }}
                                >

                                    {editingId
                                        ? "Edit Driver"
                                        : "Add Driver"}

                                </h2>


                                <p
                                    style={{
                                        margin:
                                            "5px 0 0",
                                        color:
                                            "#6b7280",
                                        fontSize:
                                            "13px"
                                    }}
                                >

                                    {editingId
                                        ? "Update driver information below."
                                        : "Enter driver information below."}

                                </p>

                            </div>


                            <button
                                style={
                                    closeButtonStyle
                                }
                                onClick={
                                    closeModal
                                }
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

                            <div
                                style={
                                    formGridStyle
                                }
                            >

                                {/* NAME */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Driver Name *
                                    </label>

                                    <input
                                        type="text"
                                        name="name"
                                        value={
                                            form.name
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Rahul Kumar"
                                        style={
                                            inputStyle
                                        }
                                        required
                                    />

                                </div>


                                {/* PHONE */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Phone
                                    </label>

                                    <input
                                        type="text"
                                        name="phone"
                                        value={
                                            form.phone
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="9876543210"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* LICENSE */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        License Number
                                    </label>

                                    <input
                                        type="text"
                                        name="license_no"
                                        value={
                                            form.license_no
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="JH0120260001234"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* LICENSE EXPIRY */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        License Expiry
                                    </label>

                                    <input
                                        type="date"
                                        name="license_expiry"
                                        value={
                                            form.license_expiry
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* JOINING DATE */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Joining Date
                                    </label>

                                    <input
                                        type="date"
                                        name="joining_date"
                                        value={
                                            form.joining_date
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* SALARY */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Monthly Salary
                                    </label>

                                    <input
                                        type="number"
                                        name="salary"
                                        value={
                                            form.salary
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="18000"
                                        min="0"
                                        step="0.01"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* VEHICLE */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Vehicle ID
                                    </label>

                                    <select
                                        name="assigned_vehicle_id"
                                        value={form.assigned_vehicle_id || ""}
                                        onChange={handleChange}
                                        style={inputStyle}
                                    >
                                        <option value="">No vehicle assigned</option>
                                        {vehicles.map(vehicle => (
                                            <option key={vehicle.id} value={vehicle.id}>
                                                {vehicle.registration_no} {vehicle.model ? `— ${vehicle.model}` : ""}
                                            </option>
                                        ))}
                                    </select>

                                </div>


                                {/* STATUS */}

                                <div
                                    style={
                                        fieldStyle
                                    }
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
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

                                        <option value="active">
                                            Active
                                        </option>

                                        <option value="inactive">
                                            Inactive
                                        </option>

                                        <option value="on_leave">
                                            On Leave
                                        </option>

                                    </select>

                                </div>


                                {/* FULL WIDTH INFO */}

                                <div
                                    style={{
                                        ...fieldStyle,
                                        ...fullWidthStyle
                                    }}
                                >

                                    <div
                                        style={{
                                            padding:
                                                "12px",
                                            background:
                                                "#f9fafb",
                                            border:
                                                "1px solid #e5e7eb",
                                            borderRadius:
                                                "8px",
                                            color:
                                                "#6b7280",
                                            fontSize:
                                                "13px"
                                        }}
                                    >

                                        💡 Vehicle ID should
                                        match the ID of the
                                        vehicle assigned to
                                        this driver.

                                    </div>

                                </div>

                            </div>


                            {/* FOOTER */}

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
                                    disabled={
                                        saving
                                    }
                                >
                                    Cancel
                                </button>


                                <button
                                    type="submit"
                                    style={{
                                        ...primaryButtonStyle,

                                        opacity:
                                            saving
                                                ? 0.7
                                                : 1
                                    }}
                                    disabled={
                                        saving
                                    }
                                >

                                    {saving
                                        ? "Saving..."
                                        : editingId
                                            ? "Update Driver"
                                            : "Save Driver"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>
    );
}