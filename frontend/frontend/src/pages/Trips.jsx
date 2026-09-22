import React, {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    getTrips,
    createTrip,
    updateTrip,
    deleteTrip,
    getVehicles,
    getDrivers,
    getContracts
} from "../services/api";
import { useAuth } from "../context/AuthContext";


const emptyForm = {
    vehicle_id: "",
    contract_id: "",
    driver_id: "",
    driver_name: "",
    trip_date: "",
    start_location: "",
    end_location: "",
    start_odometer: "",
    end_odometer: "",
    purpose: "",
    status: "draft",
    notes: ""
};


function Trips() {

    const { user, isDriver } = useAuth();

    const [trips, setTrips] = useState([]);
    const [vehicles, setVehicles] = useState([]);
    const [contracts, setContracts] = useState([]);
    const [drivers, setDrivers] = useState([]);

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

    const [filterVehicle, setFilterVehicle] =
        useState("");

    const [currentPage, setCurrentPage] =
        useState(1);

    const recordsPerPage = 8;


    // ============================================================
    // LOAD TRIPS
    // ============================================================

    const loadTrips = async () => {

        try {

            setLoading(true);
            setError("");

            const data = await getTrips();

            if (Array.isArray(data)) {

                setTrips(data);

            } else if (
                data &&
                Array.isArray(data.trips)
            ) {

                setTrips(data.trips);

            } else {

                setTrips([]);

            }

        } catch (err) {

            console.error(
                "Load Trips Error:",
                err
            );

            setError(
                err.message ||
                "Unable to load trips."
            );

        } finally {

            setLoading(false);

        }

    };


    // ============================================================
    // LOAD VEHICLES
    // ============================================================

    const loadVehicles = async () => {

        try {

            const data =
                await getVehicles();

            if (Array.isArray(data)) {

                setVehicles(data);

            } else if (
                data &&
                Array.isArray(data.vehicles)
            ) {

                setVehicles(data.vehicles);

            } else {

                setVehicles([]);

            }

        } catch (err) {

            console.error(
                "Load Vehicles Error:",
                err
            );

        }

    };


    // ============================================================
    // LOAD CONTRACTS
    // ============================================================

    const loadContracts = async () => {

        try {

            const data =
                await getContracts();

            if (Array.isArray(data)) {

                setContracts(data);

            } else if (
                data &&
                Array.isArray(data.contracts)
            ) {

                setContracts(
                    data.contracts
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
    // LOAD DRIVERS
    // ============================================================

    const loadDrivers = async () => {
        try {
            const data = await getDrivers();
            setDrivers(data?.drivers || []);
        } catch (err) {
            console.error("Load Drivers Error:", err);
            setDrivers([]);
        }
    };


    // ============================================================
    // INITIAL LOAD
    // ============================================================

    useEffect(() => {

        loadTrips();
        loadVehicles();
        loadDrivers();
        if (!isDriver) loadContracts();

    }, [isDriver]);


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

        const ownDriver = isDriver ? drivers[0] : null;
        setFormData({
            ...emptyForm,
            driver_id: ownDriver?.id ? String(ownDriver.id) : "",
            driver_name: ownDriver?.name || user?.name || "",
            status: "draft"
        });

        setShowModal(true);

    };


    // ============================================================
    // OPEN EDIT MODAL
    // ============================================================

    const openEditModal = (trip) => {

        setEditingId(trip.id);

        setMessage("");
        setError("");

        setFormData({

            vehicle_id:
                trip.vehicle_id ||
                "",

            contract_id:
                trip.contract_id ||
                "",

            driver_id:
                trip.driver_id ||
                "",

            driver_name:
                trip.driver_name ||
                "",

            trip_date:
                trip.start_time
                    ? String(trip.start_time).slice(0, 10)
                    : (trip.trip_date || ""),

            start_location:
                trip.start_location ||
                "",

            end_location:
                trip.destination || trip.end_location ||
                "",

            start_odometer:
                trip.start_odometer ??
                "",

            end_odometer:
                trip.end_odometer ??
                "",

            purpose:
                trip.purpose ||
                "",

            status:
                trip.status ||
                "draft",

            notes:
                trip.notes ||
                ""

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
    // SAVE TRIP
    // ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");
        setError("");


        // --------------------------------------------------------
        // VALIDATION
        // --------------------------------------------------------

        if (!formData.vehicle_id) {

            setError(
                "Please select a vehicle."
            );

            return;

        }


        if (!formData.trip_date) {

            setError(
                "Trip date is required."
            );

            return;

        }


        if (
            formData.start_odometer !== "" &&
            Number(formData.start_odometer) < 0
        ) {

            setError(
                "Starting odometer cannot be negative."
            );

            return;

        }


        if (
            formData.end_odometer !== "" &&
            Number(formData.end_odometer) < 0
        ) {

            setError(
                "Ending odometer cannot be negative."
            );

            return;

        }


        if (
            formData.start_odometer !== "" &&
            formData.end_odometer !== "" &&
            Number(formData.end_odometer) <
                Number(formData.start_odometer)
        ) {

            setError(
                "Ending odometer cannot be less than starting odometer."
            );

            return;

        }


        // --------------------------------------------------------
        // PAYLOAD
        // --------------------------------------------------------

        const payload = {

            vehicle_id:
                Number(formData.vehicle_id),

            contract_id:
                formData.contract_id
                    ? Number(
                        formData.contract_id
                    )
                    : null,

            driver_id:
                formData.driver_id
                    ? Number(formData.driver_id)
                    : (drivers.find(d => d.name === formData.driver_name)?.id || null),

            passenger_name:
                null,

            start_time:
                formData.trip_date ? `${formData.trip_date} 00:00:00` : null,

            end_time:
                formData.trip_date ? `${formData.trip_date} 23:59:59` : null,

            start_location:
                formData.start_location.trim(),

            destination:
                formData.end_location.trim(),

            start_odometer:
                formData.start_odometer !== ""
                    ? Number(
                        formData.start_odometer
                    )
                    : null,

            end_odometer:
                formData.end_odometer !== ""
                    ? Number(
                        formData.end_odometer
                    )
                    : null,

            purpose:
                formData.purpose.trim(),

            status:
                formData.status,

            notes:
                formData.notes.trim()

        };


        try {

            setSaving(true);


            let data;


            // ----------------------------------------------------
            // UPDATE
            // ----------------------------------------------------

            if (editingId) {

                data =
                    await updateTrip({

                        id:
                            Number(
                                editingId
                            ),

                        ...payload

                    });

            }


            // ----------------------------------------------------
            // CREATE
            // ----------------------------------------------------

            else {

                data =
                    await createTrip(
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
                            ? "Failed to update trip."
                            : "Failed to create trip."
                    )
                );

            }


            setMessage(
                data.message ||
                (
                    editingId
                        ? "Trip updated successfully!"
                        : "Trip created successfully!"
                )
            );


            closeModal();

            await loadTrips();


        } catch (err) {

            console.error(
                "Trip save error:",
                err
            );

            setError(
                err.message ||
                "Failed to save trip."
            );

        } finally {

            setSaving(false);

        }

    };


    // ============================================================
    // DELETE TRIP
    // ============================================================

    const handleDelete = async (id) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to delete this trip?"
            );


        if (!confirmed) return;


        try {

            setError("");
            setMessage("");

            const data =
                await deleteTrip(id);


            if (!data.success) {

                throw new Error(
                    data.message ||
                    "Failed to delete trip."
                );

            }


            setMessage(
                data.message ||
                "Trip deleted successfully."
            );


            await loadTrips();


        } catch (err) {

            console.error(
                "Delete Trip Error:",
                err
            );

            setError(
                err.message ||
                "Failed to delete trip."
            );

        }

    };


    // ============================================================
    // GET VEHICLE NAME
    // ============================================================

    const getVehicleName = (trip) => {

        if (trip.registration_no) {

            return trip.registration_no;

        }


        const vehicle =
            vehicles.find(
                item =>
                    Number(item.id) ===
                    Number(trip.vehicle_id)
            );


        return vehicle
            ? vehicle.registration_no
            : "Unassigned";

    };


    // ============================================================
    // FILTER TRIPS
    // ============================================================

    const filteredTrips = useMemo(() => {

        const search =
            searchTerm
                .trim()
                .toLowerCase();


        return trips.filter(trip => {

            const registration =
                (
                    trip.registration_no ||
                    ""
                ).toLowerCase();


            const driver =
                (
                    trip.driver_name ||
                    ""
                ).toLowerCase();


            const start =
                (
                    trip.start_location ||
                    ""
                ).toLowerCase();


            const end =
                (
                    trip.destination || trip.end_location ||
                    ""
                ).toLowerCase();


            const purpose =
                (
                    trip.purpose ||
                    ""
                ).toLowerCase();


            const contract =
                (
                    trip.contract_number ||
                    ""
                ).toLowerCase();


            const matchesSearch =
                !search ||
                registration.includes(search) ||
                driver.includes(search) ||
                start.includes(search) ||
                end.includes(search) ||
                purpose.includes(search) ||
                contract.includes(search);


            const matchesStatus =
                !filterStatus ||
                trip.status === filterStatus;


            const matchesVehicle =
                !filterVehicle ||
                Number(trip.vehicle_id) ===
                Number(filterVehicle);


            return (
                matchesSearch &&
                matchesStatus &&
                matchesVehicle
            );

        });

    }, [
        trips,
        searchTerm,
        filterStatus,
        filterVehicle
    ]);


    // ============================================================
    // PAGINATION
    // ============================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredTrips.length /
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


    const currentTrips =
        filteredTrips.slice(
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
        filterVehicle
    ]);


    // ============================================================
    // STATISTICS
    // ============================================================

    const totalTrips =
        filteredTrips.length;


    const plannedTrips =
        filteredTrips.filter(
            trip =>
                trip.status ===
                "draft"
        ).length;


    const ongoingTrips = 0;


    const completedTrips =
        filteredTrips.filter(
            trip =>
                trip.status ===
                "completed"
        ).length;


    const cancelledTrips =
        filteredTrips.filter(
            trip =>
                trip.status ===
                "cancelled"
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
            "repeat(auto-fit, minmax(160px, 1fr))",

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

        minWidth: "1250px"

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

        maxWidth: "760px",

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
                        Trip Management
                    </h1>

                    <p style={subtitleStyle}>
                        Manage vehicle trips,
                        drivers, routes,
                        odometer readings
                        and trip status.
                    </p>

                </div>


                <div
                    style={{
                        display: "flex",
                        gap: "10px"
                    }}
                >

                    <button
                        style={
                            refreshButtonStyle
                        }
                        onClick={loadTrips}
                    >
                        🔄 Refresh
                    </button>


                    <button
                        style={
                            primaryButtonStyle
                        }
                        onClick={
                            openAddModal
                        }
                    >
                        + Add Trip
                    </button>

                </div>

            </div>


            {/* MESSAGES */}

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


            {/* STATISTICS */}

            <div style={statsGridStyle}>

                <div style={statCardStyle}>
                    <div style={statTitleStyle}>
                        Total Trips
                    </div>

                    <div style={statValueStyle}>
                        {totalTrips}
                    </div>
                </div>


                <div style={statCardStyle}>
                    <div style={statTitleStyle}>
                        Planned
                    </div>

                    <div style={statValueStyle}>
                        {plannedTrips}
                    </div>
                </div>


                <div style={statCardStyle}>
                    <div style={statTitleStyle}>
                        Ongoing
                    </div>

                    <div style={statValueStyle}>
                        {ongoingTrips}
                    </div>
                </div>


                <div style={statCardStyle}>
                    <div style={statTitleStyle}>
                        Completed
                    </div>

                    <div style={statValueStyle}>
                        {completedTrips}
                    </div>
                </div>


                <div style={statCardStyle}>
                    <div style={statTitleStyle}>
                        Cancelled
                    </div>

                    <div style={statValueStyle}>
                        {cancelledTrips}
                    </div>
                </div>

            </div>


            {/* FILTERS */}

            <div style={filterBoxStyle}>

                <div style={filterGridStyle}>

                    <input
                        type="text"
                        placeholder="🔎 Search vehicle, driver, route..."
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

                        <option value="draft">
                                            Draft
                                        </option>

                        <option value="completed">
                            Completed
                        </option>

                        <option value="cancelled">
                            Cancelled
                        </option>

                    </select>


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

                        {vehicles.map(vehicle => (

                            <option
                                key={vehicle.id}
                                value={vehicle.id}
                            >
                                {
                                    vehicle.registration_no
                                }
                            </option>

                        ))}

                    </select>


                    <button
                        style={
                            refreshButtonStyle
                        }
                        onClick={() => {

                            setSearchTerm("");
                            setFilterStatus("");
                            setFilterVehicle("");

                        }}
                    >
                        Clear Filters
                    </button>

                </div>

            </div>


            {/* RECORD COUNT */}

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
                        filteredTrips.length === 0
                            ? 0
                            : startIndex + 1
                    }
                </strong>

                {" - "}

                <strong>
                    {Math.min(
                        startIndex +
                            recordsPerPage,
                        filteredTrips.length
                    )}
                </strong>

                {" of "}

                <strong>
                    {filteredTrips.length}
                </strong>

                {" trips"}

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
                        Loading trips...
                    </div>

                ) : currentTrips.length === 0 ? (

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
                            No trips found.
                        </strong>

                        <div
                            style={{
                                marginTop: "8px",
                                fontSize: "13px"
                            }}
                        >
                            Add a trip or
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
                                    Date
                                </th>

                                <th style={thStyle}>
                                    Vehicle
                                </th>

                                <th style={thStyle}>
                                    Driver
                                </th>

                                <th style={thStyle}>
                                    Route
                                </th>

                                <th style={thStyle}>
                                    Distance
                                </th>

                                <th style={thStyle}>
                                    Contract
                                </th>

                                <th style={thStyle}>
                                    Purpose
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

                            {currentTrips.map(
                                (
                                    trip,
                                    index
                                ) => {

                                    const start =
                                        Number(
                                            trip.start_odometer ||
                                            0
                                        );

                                    const end =
                                        Number(
                                            trip.end_odometer ||
                                            0
                                        );

                                    const distance =
                                        end > start
                                            ? end - start
                                            : 0;


                                    return (

                                        <tr
                                            key={
                                                trip.id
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
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    (trip.start_time ? String(trip.start_time).slice(0, 10) : trip.trip_date) ||
                                                    "—"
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
                                                    getVehicleName(
                                                        trip
                                                    )
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    trip.driver_name ||
                                                    "—"
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >

                                                <div>
                                                    {
                                                        trip.start_location ||
                                                        "—"
                                                    }
                                                </div>

                                                <div
                                                    style={{
                                                        color:
                                                            "#6b7280",
                                                        fontSize:
                                                            "12px",
                                                        marginTop:
                                                            "3px"
                                                    }}
                                                >
                                                    ↓{" "}
                                                    {
                                                        trip.destination || trip.end_location ||
                                                        "—"
                                                    }
                                                </div>

                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    distance.toLocaleString(
                                                        "en-IN"
                                                    )
                                                }
                                                {" km"}
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    trip.contract_number ||
                                                    "Unassigned"
                                                }
                                            </td>


                                            <td
                                                style={
                                                    tdStyle
                                                }
                                            >
                                                {
                                                    trip.purpose ||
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
                                                            trip.status ===
                                                            "completed"
                                                                ? "#dcfce7"
                                                                : trip.status ===
                                                                  "ongoing"
                                                                ? "#dbeafe"
                                                                : trip.status ===
                                                                  "draft"
                                                                ? "#fef3c7"
                                                                : "#fee2e2",
                                                        color:
                                                            trip.status ===
                                                            "completed"
                                                                ? "#166534"
                                                                : trip.status ===
                                                                  "ongoing"
                                                                ? "#1d4ed8"
                                                                : trip.status ===
                                                                  "draft"
                                                                ? "#92400e"
                                                                : "#991b1b"
                                                    }}
                                                >
                                                    {
                                                        trip.status === "draft" ? "Planned" : (trip.status || "unknown")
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
                                                            trip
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
                                                            trip.id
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
                    filteredTrips.length >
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
                                    {
                                        editingId
                                            ? "Edit Trip"
                                            : "Add Trip"
                                    }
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
                                    {
                                        editingId
                                            ? "Update trip information below."
                                            : "Enter trip information below."
                                    }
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
                                        Vehicle *
                                    </label>

                                    <select
                                        name="vehicle_id"
                                        value={
                                            formData.vehicle_id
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
                                            Select vehicle
                                        </option>

                                        {vehicles.map(
                                            vehicle => (

                                                <option
                                                    key={
                                                        vehicle.id
                                                    }
                                                    value={
                                                        vehicle.id
                                                    }
                                                >
                                                    {
                                                        vehicle.registration_no
                                                    }

                                                    {" — "}

                                                    {
                                                        vehicle.make ||
                                                        ""
                                                    }

                                                    {" "}

                                                    {
                                                        vehicle.model ||
                                                        ""
                                                    }
                                                </option>

                                            )
                                        )}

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
                                        Contract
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


                                {/* DRIVER */}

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
                                        Driver Name
                                    </label>

                                    {isDriver ? (
                                        <input
                                            type="text"
                                            value={user?.name || formData.driver_name}
                                            readOnly
                                            style={inputStyle}
                                        />
                                    ) : (
                                        <select
                                            name="driver_id"
                                            value={formData.driver_id}
                                            onChange={(e) => {
                                                const driver = drivers.find(d => String(d.id) === String(e.target.value));
                                                setFormData(prev => ({ ...prev, driver_id: e.target.value, driver_name: driver?.name || "" }));
                                            }}
                                            style={inputStyle}
                                        >
                                            <option value="">Select driver</option>
                                            {drivers.map(driver => (
                                                <option key={driver.id} value={driver.id}>{driver.name}</option>
                                            ))}
                                        </select>
                                    )}

                                </div>


                                {/* DATE */}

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
                                        Trip Date *
                                    </label>

                                    <input
                                        type="date"
                                        name="trip_date"
                                        value={
                                            formData.trip_date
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


                                {/* START LOCATION */}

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
                                        Start Location
                                    </label>

                                    <input
                                        type="text"
                                        name="start_location"
                                        value={
                                            formData.start_location
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Jamshedpur"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* END LOCATION */}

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
                                        End Location
                                    </label>

                                    <input
                                        type="text"
                                        name="end_location"
                                        value={
                                            formData.end_location
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Ranchi"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* START ODOMETER */}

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
                                        Starting Odometer (KM)
                                    </label>

                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        name="start_odometer"
                                        value={
                                            formData.start_odometer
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


                                {/* END ODOMETER */}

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
                                        Ending Odometer (KM)
                                    </label>

                                    <input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        name="end_odometer"
                                        value={
                                            formData.end_odometer
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="45450"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* PURPOSE */}

                                <div
                                    style={{
                                        ...fieldStyle,
                                        ...fullWidthStyle
                                    }}
                                >

                                    <label
                                        style={
                                            labelStyle
                                        }
                                    >
                                        Trip Purpose
                                    </label>

                                    <input
                                        type="text"
                                        name="purpose"
                                        value={
                                            formData.purpose
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Client visit / Delivery / Business travel"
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

                                        <option value="draft">
                                            Draft
                                        </option>

                                        <option value="completed">
                                            Completed
                                        </option>

                                        <option value="cancelled">
                                            Cancelled
                                        </option>

                                    </select>

                                </div>


                                {/* NOTES */}

                                <div
                                    style={{
                                        ...fieldStyle,
                                        ...fullWidthStyle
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
                                            formData.notes
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Additional trip notes..."
                                        style={{
                                            ...inputStyle,
                                            minHeight:
                                                "90px",
                                            resize:
                                                "vertical"
                                        }}
                                    />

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
                                    {
                                        saving
                                            ? "Saving..."
                                            : editingId
                                                ? "Update Trip"
                                                : "Save Trip"
                                    }
                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            )}

        </div>

    );

}


export default Trips;