import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    getVehicles,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    getContracts
} from "../services/api";


const emptyForm = {
    registration_no: "",
    model: "",
    make: "",
    year: "",
    vehicle_type: "",
    current_odometer: "",
    status: "active",
    contract_id: ""
};


function Vehicles() {

    const [vehicles, setVehicles] = useState([]);
    const [contracts, setContracts] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [formData, setFormData] =
        useState(emptyForm);

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const [searchTerm, setSearchTerm] =
        useState("");

    const [filterStatus, setFilterStatus] =
        useState("");

    const [filterType, setFilterType] =
        useState("");

    const [currentPage, setCurrentPage] =
        useState(1);

    const recordsPerPage = 8;


    // ============================================================
    // LOAD VEHICLES
    // ============================================================

    const loadVehicles = async () => {

    try {

        setLoading(true);
        setError("");

        const data = await getVehicles();

        console.log("Vehicles API Response:", data);

        // API response:
        // {
        //   success: true,
        //   vehicles: [...]
        // }

        if (Array.isArray(data)) {

            setVehicles(data);

        } else if (
            data &&
            Array.isArray(data.vehicles)
        ) {

            setVehicles(data.vehicles);

        } else {

            console.warn(
                "Unexpected vehicles API response:",
                data
            );

            setVehicles([]);

        }

    } catch (err) {

        console.error(
            "Load Vehicles Error:",
            err
        );

        setVehicles([]);

        setError(
            err.message ||
            "Unable to load vehicles."
        );

    } finally {

        setLoading(false);

    }

};

    // ============================================================
    // LOAD CONTRACTS
    // ============================================================

    const loadContracts = async () => {

        try {

            const data =
                await getContracts();

            if (data.success) {

                setContracts(
                    data.contracts || []
                );

            }

        } catch (err) {

            console.error(
                "Load Contracts Error:",
                err
            );

        }

    };


    // ============================================================
    // INITIAL LOAD
    // ============================================================

    useEffect(() => {

        loadVehicles();
        loadContracts();

    }, []);


    // ============================================================
    // FORM CHANGE
    // ============================================================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

    };


    // ============================================================
    // OPEN ADD MODAL
    // ============================================================

    const openAddModal = () => {

        setEditingId(null);

        setMessage("");
        setError("");

        setFormData({
            ...emptyForm
        });

        setShowModal(true);

    };


    // ============================================================
    // OPEN EDIT MODAL
    // ============================================================

    const openEditModal = (vehicle) => {

        setEditingId(vehicle.id);

        setMessage("");
        setError("");

        setFormData({

            registration_no:
                vehicle.registration_no || "",

            model:
                vehicle.model || "",

            make:
                vehicle.make || "",

            year:
                vehicle.year || "",

            vehicle_type:
                vehicle.vehicle_type || "",

            current_odometer:
                vehicle.current_odometer || "",

            status:
                vehicle.status || "active",

            contract_id:
                vehicle.contract_id || ""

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

        setFormData({
            ...emptyForm
        });

    };


    // ============================================================
    // SAVE VEHICLE
    // ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setError("");


        // --------------------------------------------------------
        // VALIDATION
        // --------------------------------------------------------

        if (
            !formData.registration_no.trim()
        ) {

            setError(
                "Vehicle registration number is required."
            );

            return;

        }


        if (
            formData.year &&
            (
                Number(formData.year) < 1900 ||
                Number(formData.year) >
                    new Date().getFullYear() + 1
            )
        ) {

            setError(
                "Please enter a valid manufacturing year."
            );

            return;

        }


        if (
            formData.current_odometer &&
            Number(formData.current_odometer) < 0
        ) {

            setError(
                "Odometer cannot be negative."
            );

            return;

        }


        // --------------------------------------------------------
        // PAYLOAD
        // --------------------------------------------------------

        const payload = {

            registration_no:
                formData.registration_no.trim(),

            model:
                formData.model.trim(),

            make:
                formData.make.trim(),

            year:
                Number(formData.year || 0),

            vehicle_type:
                formData.vehicle_type,

            current_odometer:
                Number(
                    formData.current_odometer || 0
                ),

            status:
                formData.status,

            contract_id:
                formData.contract_id
                    ? Number(
                        formData.contract_id
                    )
                    : null

        };


        try {

            setSaving(true);


            let data;


            // ----------------------------------------------------
            // UPDATE
            // ----------------------------------------------------

            if (editingId) {

                data = await updateVehicle({

                    id: Number(editingId),

                    ...payload

                });

            }

            // ----------------------------------------------------
            // CREATE
            // ----------------------------------------------------

            else {

                data =
                    await createVehicle(
                        payload
                    );

            }


            // ----------------------------------------------------
            // RESPONSE
            // ----------------------------------------------------

            if (!data.success) {

                throw new Error(
                    data.message ||
                    (
                        editingId
                            ? "Failed to update vehicle."
                            : "Failed to create vehicle."
                    )
                );

            }


            setMessage(
                data.message ||
                (
                    editingId
                        ? "Vehicle updated successfully!"
                        : "Vehicle created successfully!"
                )
            );


            closeModal();


            await loadVehicles();


        } catch (err) {

            console.error(
                "Vehicle save error:",
                err
            );

            setError(
                err.message ||
                "Failed to save vehicle."
            );

        } finally {

            setSaving(false);

        }

    };


    // ============================================================
    // DELETE VEHICLE
    // ============================================================

    const handleDelete = async (id) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to delete this vehicle?"
            );


        if (!confirmed) return;


        try {

            setError("");
            setMessage("");

            const data =
                await deleteVehicle(id);


            if (!data.success) {

                throw new Error(
                    data.message ||
                    "Failed to delete vehicle."
                );

            }


            setMessage(
                data.message ||
                "Vehicle deleted successfully."
            );


            await loadVehicles();


        } catch (err) {

            console.error(
                "Delete Vehicle Error:",
                err
            );

            setError(
                err.message ||
                "Failed to delete vehicle."
            );

        }

    };


    // ============================================================
    // FILTER VEHICLES
    // ============================================================

    const filteredVehicles = useMemo(() => {

        const search =
            searchTerm
                .trim()
                .toLowerCase();


        return vehicles.filter(
            vehicle => {

                const registration =
                    (
                        vehicle.registration_no ||
                        ""
                    ).toLowerCase();


                const make =
                    (
                        vehicle.make ||
                        ""
                    ).toLowerCase();


                const model =
                    (
                        vehicle.model ||
                        ""
                    ).toLowerCase();


                const type =
                    (
                        vehicle.vehicle_type ||
                        ""
                    ).toLowerCase();


                const contract =
                    (
                        vehicle.contract_number ||
                        ""
                    ).toLowerCase();


                const matchesSearch =
                    !search ||
                    registration.includes(search) ||
                    make.includes(search) ||
                    model.includes(search) ||
                    type.includes(search) ||
                    contract.includes(search);


                const matchesStatus =
                    !filterStatus ||
                    vehicle.status ===
                        filterStatus;


                const matchesType =
                    !filterType ||
                    vehicle.vehicle_type ===
                        filterType;


                return (
                    matchesSearch &&
                    matchesStatus &&
                    matchesType
                );

            }
        );

    }, [
        vehicles,
        searchTerm,
        filterStatus,
        filterType
    ]);


    // ============================================================
    // PAGINATION
    // ============================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredVehicles.length /
                recordsPerPage
            )
        );


    const safeCurrentPage =
        Math.min(
            currentPage,
            totalPages
        );


    const startIndex =
        (
            safeCurrentPage - 1
        ) *
        recordsPerPage;


    const currentVehicles =
        filteredVehicles.slice(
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
        filterStatus,
        filterType
    ]);


    // ============================================================
    // STATISTICS
    // ============================================================

    const totalVehicles =
        filteredVehicles.length;


    const activeVehicles =
        filteredVehicles.filter(
            vehicle =>
                vehicle.status ===
                "active"
        ).length;


    const maintenanceVehicles =
        filteredVehicles.filter(
            vehicle =>
                vehicle.status ===
                "maintenance"
        ).length;


    const inactiveVehicles =
        filteredVehicles.filter(
            vehicle =>
                vehicle.status ===
                "inactive"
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
            "repeat(auto-fit, minmax(180px, 1fr))",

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
            "repeat(auto-fit, minmax(180px, 1fr))",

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

        minWidth: "1050px"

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

        gap: "6px"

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

            {/* ==================================================
                HEADER
            ================================================== */}

            <div style={headerStyle}>

                <div>

                    <h1 style={titleStyle}>
                        Vehicle Management
                    </h1>

                    <p style={subtitleStyle}>
                        Manage fleet vehicles,
                        contracts and odometer
                        information.
                    </p>

                </div>


                <div
                    style={{
                        display: "flex",
                        gap: "10px"
                    }}
                >

                    <button
                        style={refreshButtonStyle}
                        onClick={loadVehicles}
                    >
                        🔄 Refresh
                    </button>


                    <button
                        style={primaryButtonStyle}
                        onClick={
                            openAddModal
                        }
                    >
                        + Add Vehicle
                    </button>

                </div>

            </div>


            {/* ==================================================
                MESSAGES
            ================================================== */}

            {message && (

                <div
                    style={{
                        background: "#ecfdf5",
                        color: "#047857",
                        border:
                            "1px solid #a7f3d0",
                        padding: "12px 15px",
                        borderRadius: "8px",
                        marginBottom: "15px",
                        fontSize: "14px"
                    }}
                >
                    ✓ {message}
                </div>

            )}


            {error && (

                <div
                    style={{
                        background: "#fef2f2",
                        color: "#b91c1c",
                        border:
                            "1px solid #fecaca",
                        padding: "12px 15px",
                        borderRadius: "8px",
                        marginBottom: "15px",
                        fontSize: "14px"
                    }}
                >
                    ⚠ {error}
                </div>

            )}


            {/* ==================================================
                STATISTICS
            ================================================== */}

            <div style={statsGridStyle}>

                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Total Vehicles
                    </div>

                    <div style={statValueStyle}>
                        {totalVehicles}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Active
                    </div>

                    <div style={statValueStyle}>
                        {activeVehicles}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Maintenance
                    </div>

                    <div style={statValueStyle}>
                        {maintenanceVehicles}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Inactive
                    </div>

                    <div style={statValueStyle}>
                        {inactiveVehicles}
                    </div>

                </div>

            </div>


            {/* ==================================================
                FILTERS
            ================================================== */}

            <div style={filterBoxStyle}>

                <div style={filterGridStyle}>

                    <input
                        type="text"
                        placeholder="🔎 Search registration, make, model..."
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

                        <option value="maintenance">
                            Maintenance
                        </option>

                        <option value="inactive">
                            Inactive
                        </option>

                    </select>


                    <select
                        value={filterType}
                        onChange={(e) =>
                            setFilterType(
                                e.target.value
                            )
                        }
                        style={inputStyle}
                    >

                        <option value="">
                            All Vehicle Types
                        </option>

                        <option value="SUV">
                            SUV
                        </option>

                        <option value="Sedan">
                            Sedan
                        </option>

                        <option value="Hatchback">
                            Hatchback
                        </option>

                        <option value="MPV">
                            MPV
                        </option>

                        <option value="Bus">
                            Bus
                        </option>

                        <option value="Other">
                            Other
                        </option>

                    </select>


                    <button
                        style={
                            refreshButtonStyle
                        }
                        onClick={() => {

                            setSearchTerm("");
                            setFilterStatus("");
                            setFilterType("");

                        }}
                    >
                        Clear Filters
                    </button>

                </div>

            </div>


            {/* ==================================================
                RECORD COUNT
            ================================================== */}

            <div
                style={{
                    marginBottom: "15px",
                    color: "#666",
                    fontSize: "14px"
                }}
            >

                Showing{" "}

                <strong>
                    {
                        filteredVehicles.length === 0
                            ? 0
                            : startIndex + 1
                    }
                </strong>

                {" - "}

                <strong>
                    {Math.min(
                        startIndex +
                            recordsPerPage,
                        filteredVehicles.length
                    )}
                </strong>

                {" of "}

                <strong>
                    {filteredVehicles.length}
                </strong>

                {" vehicles"}

            </div>


            {/* ==================================================
                TABLE
            ================================================== */}

            <div style={tableContainerStyle}>

                {loading ? (

                    <div
                        style={{
                            padding: "50px",
                            textAlign: "center",
                            color: "#6b7280"
                        }}
                    >
                        Loading vehicles...
                    </div>

                ) : currentVehicles.length === 0 ? (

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
                            🚗
                        </div>

                        <strong>
                            No vehicles found.
                        </strong>

                        <div
                            style={{
                                marginTop: "8px",
                                fontSize: "13px"
                            }}
                        >
                            Add a vehicle or
                            change your filters.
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
                                    Type
                                </th>

                                <th style={thStyle}>
                                    Make / Model
                                </th>

                                <th style={thStyle}>
                                    Odometer
                                </th>

                                <th style={thStyle}>
                                    Contract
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

                            {currentVehicles.map(
                                (
                                    vehicle,
                                    index
                                ) => (

                                    <tr
                                        key={
                                            vehicle.id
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
                                                vehicle.registration_no ||
                                                "—"
                                            }

                                        </td>


                                        <td
                                            style={
                                                tdStyle
                                            }
                                        >

                                            {
                                                vehicle.vehicle_type ||
                                                "—"
                                            }

                                        </td>


                                        <td
                                            style={
                                                tdStyle
                                            }
                                        >

                                            {
                                                vehicle.make ||
                                                ""
                                            }

                                            {" "}

                                            {
                                                vehicle.model ||
                                                ""
                                            }

                                            {vehicle.year && (

                                                <span
                                                    style={{
                                                        color:
                                                            "#6b7280",
                                                        fontSize:
                                                            "12px"
                                                    }}
                                                >
                                                    {" "}
                                                    (
                                                    {
                                                        vehicle.year
                                                    }
                                                    )
                                                </span>

                                            )}

                                            {!vehicle.make &&
                                                !vehicle.model &&
                                                !vehicle.year &&
                                                "—"}

                                        </td>


                                        <td
                                            style={
                                                tdStyle
                                            }
                                        >

                                            {Number(
                                                vehicle.current_odometer ||
                                                0
                                            ).toLocaleString(
                                                "en-IN"
                                            )}

                                            {" km"}

                                        </td>


                                        <td
                                            style={
                                                tdStyle
                                            }
                                        >

                                            {
                                                vehicle.contract_number ||
                                                "Unassigned"
                                            }

                                        </td>


                                        <td
                                            style={
                                                tdStyle
                                            }
                                        >

                                            <span
                                                style={{
                                                    display:
                                                        "inline-block",
                                                    padding:
                                                        "5px 9px",
                                                    borderRadius:
                                                        "20px",
                                                    fontSize:
                                                        "12px",
                                                    fontWeight:
                                                        "600",
                                                    background:
                                                        vehicle.status ===
                                                        "active"
                                                            ? "#dcfce7"
                                                            : vehicle.status ===
                                                              "maintenance"
                                                            ? "#fef3c7"
                                                            : "#fee2e2",
                                                    color:
                                                        vehicle.status ===
                                                        "active"
                                                            ? "#166534"
                                                            : vehicle.status ===
                                                              "maintenance"
                                                            ? "#92400e"
                                                            : "#991b1b"
                                                }}
                                            >
                                                {
                                                    vehicle.status ||
                                                    "unknown"
                                                }
                                            </span>

                                        </td>


                                        <td
                                            style={{
                                                ...tdStyle,
                                                whiteSpace:
                                                    "nowrap"
                                            }}
                                        >

                                            <button
                                                style={
                                                    editButtonStyle
                                                }
                                                onClick={() =>
                                                    openEditModal(
                                                        vehicle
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
                                                        vehicle.id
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


                {/* ==================================================
                    PAGINATION
                ================================================== */}

                {!loading &&
                    filteredVehicles.length >
                        0 && (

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
                                {
                                    safeCurrentPage
                                }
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
                                                prev - 1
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
                                            index + 1
                                        }
                                        style={{
                                            ...pageButtonStyle,
                                            fontWeight:
                                                safeCurrentPage ===
                                                index + 1
                                                    ? "700"
                                                    : "400"
                                        }}
                                        onClick={() =>
                                            setCurrentPage(
                                                index + 1
                                            )
                                        }
                                    >
                                        {
                                            index + 1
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
                                        ? "Edit Vehicle"
                                        : "Add Vehicle"}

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
                                        ? "Update vehicle information below."
                                        : "Enter vehicle information below."}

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

                                {/* REGISTRATION */}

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
                                        Registration Number *
                                    </label>

                                    <input
                                        type="text"
                                        name="registration_no"
                                        value={
                                            formData.registration_no
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="JH05AB1234"
                                        style={
                                            inputStyle
                                        }
                                        required
                                    />

                                </div>


                                {/* VEHICLE TYPE */}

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
                                        Vehicle Type
                                    </label>

                                    <select
                                        name="vehicle_type"
                                        value={
                                            formData.vehicle_type
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        style={
                                            inputStyle
                                        }
                                    >

                                        <option value="">
                                            Select type
                                        </option>

                                        <option value="SUV">
                                            SUV
                                        </option>

                                        <option value="Sedan">
                                            Sedan
                                        </option>

                                        <option value="Hatchback">
                                            Hatchback
                                        </option>

                                        <option value="MPV">
                                            MPV
                                        </option>

                                        <option value="Bus">
                                            Bus
                                        </option>

                                        <option value="Other">
                                            Other
                                        </option>

                                    </select>

                                </div>


                                {/* MAKE */}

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
                                        Make
                                    </label>

                                    <input
                                        type="text"
                                        name="make"
                                        value={
                                            formData.make
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Mahindra"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* MODEL */}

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
                                        Model
                                    </label>

                                    <input
                                        type="text"
                                        name="model"
                                        value={
                                            formData.model
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Scorpio"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* YEAR */}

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
                                        Manufacturing Year
                                    </label>

                                    <input
                                        type="number"
                                        name="year"
                                        value={
                                            formData.year
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="2025"
                                        min="1900"
                                        max={
                                            new Date().getFullYear() +
                                            1
                                        }
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* ODOMETER */}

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
                                        Current Odometer (KM)
                                    </label>

                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        name="current_odometer"
                                        value={
                                            formData.current_odometer
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="45200"
                                        style={
                                            inputStyle
                                        }
                                    />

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
                                            formData.status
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

                                        <option value="maintenance">
                                            Maintenance
                                        </option>

                                        <option value="inactive">
                                            Inactive
                                        </option>

                                    </select>

                                </div>


                                {/* CONTRACT */}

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
                                        Assign Contract
                                    </label>

                                    <select
                                        name="contract_id"
                                        value={
                                            formData.contract_id
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        style={
                                            inputStyle
                                        }
                                    >

                                        <option value="">
                                            No Contract
                                        </option>


                                        {contracts.map(
                                            contract => (

                                                <option
                                                    key={
                                                        contract.id
                                                    }
                                                    value={
                                                        contract.id
                                                    }
                                                >

                                                    {
                                                        contract.contract_number
                                                    }

                                                    {" — "}

                                                    {
                                                        contract.client_name
                                                    }

                                                </option>

                                            )
                                        )}

                                    </select>

                                </div>

                            </div>


                            {/* MODAL FOOTER */}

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
                                            ? "Update Vehicle"
                                            : "Save Vehicle"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    );

}


export default Vehicles;