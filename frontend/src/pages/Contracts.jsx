import { useEffect, useMemo, useState } from "react";

import {
    getContracts,
    createContract,
    updateContract,
    deleteContract
} from "../services/api";


function Contracts() {

    // ============================================================
    // STATE
    // ============================================================

    const [contracts, setContracts] = useState([]);

    const [showModal, setShowModal] = useState(false);

    const [loading, setLoading] = useState(false);

    const [saving, setSaving] = useState(false);

    const [editingId, setEditingId] = useState(null);

    const [message, setMessage] = useState("");

    const [messageType, setMessageType] = useState("");


    // ============================================================
    // FILTER STATE
    // ============================================================

    const [searchTerm, setSearchTerm] = useState("");

    const [filterStatus, setFilterStatus] = useState("");

    const [filterType, setFilterType] = useState("");


    // ============================================================
    // PAGINATION
    // ============================================================

    const [currentPage, setCurrentPage] = useState(1);

    const recordsPerPage = 8;


    // ============================================================
    // FORM
    // ============================================================

    const emptyForm = {

        contract_number: "",
        client_name: "",
        contract_type: "Vehicle Transportation",

        start_date: "",
        end_date: "",

        vehicle_count: "",

        rate_type: "per_km",
        rate: "",

        fuel_condition: "",
        description: ""

    };


    const [formData, setFormData] = useState(
        emptyForm
    );


    // ============================================================
    // LOAD CONTRACTS
    // ============================================================

    useEffect(() => {

        loadContracts();

    }, []);


    const loadContracts = async () => {

        setLoading(true);

        try {

            const data = await getContracts();

            if (data.success) {

                setContracts(
                    data.contracts || []
                );

            } else {

                showMessage(
                    data.message ||
                    "Failed to load contracts.",
                    "error"
                );

            }

        } catch (error) {

            console.error(
                "Load Contracts Error:",
                error
            );

            showMessage(
                error.message ||
                "Failed to load contracts.",
                "error"
            );

        } finally {

            setLoading(false);

        }

    };


    // ============================================================
    // MESSAGE
    // ============================================================

    const showMessage = (
        text,
        type = "success"
    ) => {

        setMessage(text);

        setMessageType(type);

    };


    // ============================================================
    // INPUT CHANGE
    // ============================================================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;


        setFormData(
            previous => ({
                ...previous,
                [name]: value
            })
        );

    };


    // ============================================================
    // RESET FORM
    // ============================================================

    const resetForm = () => {

        setFormData(emptyForm);

        setEditingId(null);

        setShowModal(false);

    };


    // ============================================================
    // OPEN ADD MODAL
    // ============================================================

    const handleAdd = () => {

        setMessage("");

        setMessageType("");

        setEditingId(null);

        setFormData({

            ...emptyForm,

            start_date: "",
            end_date: ""

        });

        setShowModal(true);

    };


    // ============================================================
    // CREATE / UPDATE
    // ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setMessage("");

        setSaving(true);


        try {

            // ----------------------------------------------------
            // VALIDATION
            // ----------------------------------------------------

            if (
                !formData.contract_number.trim()
            ) {

                showMessage(
                    "Contract number is required.",
                    "error"
                );

                setSaving(false);

                return;

            }


            if (
                !formData.client_name.trim()
            ) {

                showMessage(
                    "Client name is required.",
                    "error"
                );

                setSaving(false);

                return;

            }


            if (!formData.start_date) {

                showMessage(
                    "Start date is required.",
                    "error"
                );

                setSaving(false);

                return;

            }


            if (!formData.end_date) {

                showMessage(
                    "End date is required.",
                    "error"
                );

                setSaving(false);

                return;

            }


            if (
                new Date(formData.end_date) <
                new Date(formData.start_date)
            ) {

                showMessage(
                    "End date cannot be before start date.",
                    "error"
                );

                setSaving(false);

                return;

            }


            // ----------------------------------------------------
            // PAYLOAD
            // ----------------------------------------------------

            const payload = {

                contract_number:
                    formData.contract_number.trim(),

                client_name:
                    formData.client_name.trim(),

                contract_type:
                    formData.contract_type,

                start_date:
                    formData.start_date,

                end_date:
                    formData.end_date,

                vehicle_count:
                    Number(
                        formData.vehicle_count || 0
                    ),

                rate_type:
                    formData.rate_type,

                rate:
                    Number(
                        formData.rate || 0
                    ),

                fuel_condition:
                    formData.fuel_condition.trim(),

                description:
                    formData.description.trim()

            };


            // ====================================================
            // UPDATE
            // ====================================================

            if (editingId) {

                const data =
                    await updateContract({

                        id:
                            Number(editingId),

                        ...payload

                    });


                if (!data.success) {

                    throw new Error(
                        data.message ||
                        "Failed to update contract."
                    );

                }


                showMessage(
                    "Contract updated successfully.",
                    "success"
                );

            }


            // ====================================================
            // CREATE
            // ====================================================

            else {

                const data =
                    await createContract(
                        payload
                    );


                if (!data.success) {

                    throw new Error(
                        data.message ||
                        "Failed to create contract."
                    );

                }


                showMessage(
                    "Contract created successfully.",
                    "success"
                );

            }


            // ====================================================
            // CLOSE MODAL + RELOAD
            // ====================================================

            resetForm();

            await loadContracts();

        } catch (error) {

            console.error(
                "Save Contract Error:",
                error
            );

            showMessage(
                error.message ||
                "Failed to save contract.",
                "error"
            );

        } finally {

            setSaving(false);

        }

    };


    // ============================================================
    // EDIT
    // ============================================================

    const handleEdit = (contract) => {

        setMessage("");

        setMessageType("");

        setEditingId(
            contract.id
        );


        setFormData({

            contract_number:
                contract.contract_number ||
                "",

            client_name:
                contract.client_name ||
                "",

            contract_type:
                contract.contract_type ||
                "Vehicle Transportation",

            start_date:
                contract.start_date ||
                "",

            end_date:
                contract.end_date ||
                "",

            vehicle_count:
                contract.vehicle_count ??
                "",

            rate_type:
                contract.rate_type ||
                "per_km",

            rate:
                contract.rate ??
                "",

            fuel_condition:
                contract.fuel_condition ||
                "",

            description:
                contract.description ||
                ""

        });


        setShowModal(true);

    };


    // ============================================================
    // CANCEL
    // ============================================================

    const handleCancel = () => {

        if (saving) return;

        resetForm();

        setMessage("");

        setMessageType("");

    };


    // ============================================================
    // DELETE
    // ============================================================

    const handleDelete = async (id) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to delete this contract?"
            );


        if (!confirmed) {

            return;

        }


        try {

            const data =
                await deleteContract(id);


            if (data.success) {

                showMessage(
                    "Contract deleted successfully.",
                    "success"
                );


                setContracts(
                    previous =>
                        previous.filter(
                            contract =>
                                Number(
                                    contract.id
                                ) !== Number(id)
                        )
                );

            } else {

                showMessage(
                    data.message ||
                    "Failed to delete contract.",
                    "error"
                );

            }

        } catch (error) {

            console.error(
                "Delete Contract Error:",
                error
            );

            showMessage(
                error.message ||
                "Failed to delete contract.",
                "error"
            );

        }

    };


    // ============================================================
    // FILTER CONTRACTS
    // ============================================================

    const filteredContracts = useMemo(() => {

        const search =
            searchTerm
                .trim()
                .toLowerCase();


        return contracts.filter(
            contract => {

                const contractNumber =
                    (
                        contract.contract_number ||
                        ""
                    ).toLowerCase();


                const clientName =
                    (
                        contract.client_name ||
                        ""
                    ).toLowerCase();


                const contractType =
                    (
                        contract.contract_type ||
                        ""
                    ).toLowerCase();


                const matchesSearch =
                    !search ||
                    contractNumber.includes(search) ||
                    clientName.includes(search) ||
                    contractType.includes(search);


                const status =
                    (
                        contract.status ||
                        "active"
                    ).toLowerCase();


                const matchesStatus =
                    !filterStatus ||
                    status ===
                    filterStatus.toLowerCase();


                const matchesType =
                    !filterType ||
                    (
                        contract.contract_type ||
                        ""
                    ) === filterType;


                return (
                    matchesSearch &&
                    matchesStatus &&
                    matchesType
                );

            }
        );

    }, [
        contracts,
        searchTerm,
        filterStatus,
        filterType
    ]);


    // ============================================================
    // PAGINATION
    // ============================================================

    const totalPages = Math.max(
        1,
        Math.ceil(
            filteredContracts.length /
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


    const currentContracts =
        filteredContracts.slice(
            startIndex,
            startIndex + recordsPerPage
        );


    // ============================================================
    // RESET PAGE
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

    const totalContracts =
        contracts.length;


    const activeContracts =
        contracts.filter(
            contract =>
                (
                    contract.status ||
                    "active"
                ).toLowerCase() ===
                "active"
        ).length;


    const totalVehicles =
        contracts.reduce(
            (sum, contract) =>
                sum +
                Number(
                    contract.vehicle_count || 0
                ),
            0
        );


    const totalContractValue =
        contracts.reduce(
            (sum, contract) =>
                sum +
                Number(
                    contract.rate || 0
                ),
            0
        );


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

        justifyContent: "space-between",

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

        border: "1px solid #d1d5db",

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
            "repeat(auto-fit, minmax(180px, 1fr))",

        gap: "12px"

    };


    const inputStyle = {

        width: "100%",

        boxSizing: "border-box",

        padding: "11px 12px",

        border: "1px solid #d1d5db",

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


    const statusStyle = {

        display: "inline-block",

        padding: "5px 9px",

        borderRadius: "20px",

        background: "#dcfce7",

        color: "#166534",

        fontSize: "12px",

        fontWeight: "600",

        textTransform: "capitalize"

    };


    const paginationStyle = {

        display: "flex",

        justifyContent: "space-between",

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

        border: "1px solid #d1d5db",

        background: "#fff",

        padding: "7px 11px",

        borderRadius: "6px",

        cursor: "pointer"

    };


    // ============================================================
    // MODAL STYLES
    // ============================================================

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

        justifyContent: "space-between",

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


    const textareaStyle = {

        ...inputStyle,

        minHeight: "85px",

        resize: "vertical"

    };


    const modalFooterStyle = {

        display: "flex",

        justifyContent: "flex-end",

        gap: "10px",

        marginTop: "22px"

    };


    const cancelButtonStyle = {

        border: "1px solid #d1d5db",

        background: "#fff",

        padding: "10px 18px",

        borderRadius: "8px",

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
                        Contract Management
                    </h1>

                    <p style={subtitleStyle}>
                        Manage transportation contracts,
                        commercial terms and vehicle assignments.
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
                        onClick={loadContracts}
                        disabled={loading}
                    >
                        🔄 Refresh
                    </button>


                    <button
                        style={primaryButtonStyle}
                        onClick={handleAdd}
                    >
                        + New Contract
                    </button>

                </div>

            </div>


            {/* ==================================================
                MESSAGE
            ================================================== */}

            {message && (

                <div
                    style={{
                        background: "#fff",
                        padding: "14px 16px",
                        borderRadius: "10px",
                        marginBottom: "20px",
                        borderLeft:
                            messageType === "error"
                                ? "4px solid #dc2626"
                                : "4px solid #16a34a",
                        color:
                            messageType === "error"
                                ? "#991b1b"
                                : "#166534",
                        boxShadow:
                            "0 2px 10px rgba(0,0,0,0.05)"
                    }}
                >
                    {message}
                </div>

            )}


            {/* ==================================================
                STATISTICS
            ================================================== */}

            <div style={statsGridStyle}>

                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Total Contracts
                    </div>

                    <div style={statValueStyle}>
                        {totalContracts}
                    </div>

                </div>


                <div style={statCardStyle}>

                    <div style={statTitleStyle}>
                        Active Contracts
                    </div>

                    <div style={statValueStyle}>
                        {activeContracts}
                    </div>

                </div>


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
                        Total Contract Rate
                    </div>

                    <div style={statValueStyle}>
                        ₹
                        {totalContractValue.toLocaleString(
                            "en-IN"
                        )}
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
                        placeholder="🔎 Search contract, client..."
                        value={searchTerm}
                        onChange={(e) =>
                            setSearchTerm(
                                e.target.value
                            )
                        }
                        style={inputStyle}
                    />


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
                            All Contract Types
                        </option>

                        <option value="Vehicle Transportation">
                            Vehicle Transportation
                        </option>

                        <option value="Transport Contract">
                            Transport Contract
                        </option>

                        <option value="Other">
                            Other
                        </option>

                    </select>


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

                        <option value="draft">Draft</option>
                        <option value="active">Active</option>
                        <option value="expired">Expired</option>
                        <option value="terminated">Terminated</option>

                    </select>


                    <button
                        style={refreshButtonStyle}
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
                SHOWING RECORDS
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
                    {filteredContracts.length === 0
                        ? 0
                        : startIndex + 1}
                </strong>

                {" - "}

                <strong>
                    {Math.min(
                        startIndex +
                        recordsPerPage,
                        filteredContracts.length
                    )}
                </strong>

                {" of "}

                <strong>
                    {filteredContracts.length}
                </strong>

                {" "}contracts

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
                        Loading contracts...
                    </div>

                ) : currentContracts.length === 0 ? (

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
                            📄
                        </div>

                        <strong>
                            No contracts found.
                        </strong>

                        <div
                            style={{
                                marginTop: "8px",
                                fontSize: "13px"
                            }}
                        >
                            Create a contract to
                            start managing operations.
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
                                    Contract
                                </th>

                                <th style={thStyle}>
                                    Client
                                </th>

                                <th style={thStyle}>
                                    Period
                                </th>

                                <th style={thStyle}>
                                    Vehicles
                                </th>

                                <th style={thStyle}>
                                    Rate
                                </th>

                                <th style={thStyle}>
                                    Fuel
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

                            {currentContracts.map(
                                (contract, index) => (

                                    <tr
                                        key={
                                            contract.id
                                        }
                                    >

                                        {/* NUMBER */}

                                        <td
                                            style={tdStyle}
                                        >
                                            {startIndex +
                                                index +
                                                1}
                                        </td>


                                        {/* CONTRACT */}

                                        <td
                                            style={{
                                                ...tdStyle,
                                                fontWeight: "600"
                                            }}
                                        >

                                            {contract.contract_number ||
                                                "—"}

                                            <div
                                                style={{
                                                    fontSize: "12px",
                                                    color: "#6b7280",
                                                    marginTop: "3px"
                                                }}
                                            >
                                                {contract.contract_type ||
                                                    "—"}
                                            </div>

                                        </td>


                                        {/* CLIENT */}

                                        <td
                                            style={tdStyle}
                                        >
                                            {contract.client_name ||
                                                "—"}
                                        </td>


                                        {/* PERIOD */}

                                        <td
                                            style={tdStyle}
                                        >

                                            <div>
                                                {contract.start_date ||
                                                    "—"}
                                            </div>

                                            <small
                                                style={{
                                                    color: "#6b7280"
                                                }}
                                            >
                                                to{" "}
                                                {contract.end_date ||
                                                    "—"}
                                            </small>

                                        </td>


                                        {/* VEHICLES */}

                                        <td
                                            style={tdStyle}
                                        >

                                            {contract.vehicle_count ??
                                                0}

                                        </td>


                                        {/* RATE */}

                                        <td
                                            style={tdStyle}
                                        >

                                            <strong>
                                                ₹
                                                {Number(
                                                    contract.rate ||
                                                    0
                                                ).toLocaleString(
                                                    "en-IN"
                                                )}
                                            </strong>

                                            <div
                                                style={{
                                                    fontSize: "12px",
                                                    color: "#6b7280",
                                                    marginTop: "3px"
                                                }}
                                            >
                                                {contract.rate_type ||
                                                    "—"}
                                            </div>

                                        </td>


                                        {/* FUEL */}

                                        <td
                                            style={tdStyle}
                                        >

                                            <span
                                                title={
                                                    contract.fuel_condition ||
                                                    "No fuel condition"
                                                }
                                            >

                                                {contract.fuel_condition
                                                    ? contract.fuel_condition.length >
                                                      30
                                                        ? contract.fuel_condition.substring(
                                                            0,
                                                            30
                                                        ) + "..."
                                                        : contract.fuel_condition
                                                    : "—"}

                                            </span>

                                        </td>


                                        {/* STATUS */}

                                        <td
                                            style={tdStyle}
                                        >

                                            <span
                                                style={
                                                    statusStyle
                                                }
                                            >

                                                {contract.status ||
                                                    "active"}

                                            </span>

                                        </td>


                                        {/* ACTIONS */}

                                        <td
                                            style={{
                                                ...tdStyle,
                                                whiteSpace:
                                                    "nowrap"
                                            }}
                                        >

                                            <button
                                                type="button"
                                                style={
                                                    editButtonStyle
                                                }
                                                onClick={() =>
                                                    handleEdit(
                                                        contract
                                                    )
                                                }
                                            >
                                                ✏️ Edit
                                            </button>


                                            <button
                                                type="button"
                                                style={
                                                    deleteButtonStyle
                                                }
                                                onClick={() =>
                                                    handleDelete(
                                                        contract.id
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
                    filteredContracts.length > 0 && (

                        <div
                            style={
                                paginationStyle
                            }
                        >

                            <div
                                style={{
                                    color: "#6b7280",
                                    fontSize: "14px"
                                }}
                            >

                                Page{" "}

                                <strong>
                                    {safeCurrentPage}
                                </strong>

                                {" "}of{" "}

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
                                            previous =>
                                                Math.max(
                                                    1,
                                                    previous - 1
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
                                                : 1
                                    }}
                                    disabled={
                                        safeCurrentPage ===
                                        totalPages
                                    }
                                    onClick={() =>
                                        setCurrentPage(
                                            previous =>
                                                Math.min(
                                                    totalPages,
                                                    previous + 1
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

                            handleCancel();

                        }

                    }}
                >

                    <div
                        style={modalStyle}
                        onMouseDown={(e) =>
                            e.stopPropagation()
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
                                        color: "#111827"
                                    }}
                                >

                                    {editingId
                                        ? "Edit Contract"
                                        : "Create New Contract"}

                                </h2>


                                <p
                                    style={{
                                        margin:
                                            "5px 0 0",
                                        color: "#6b7280",
                                        fontSize: "13px"
                                    }}
                                >

                                    {editingId
                                        ? "Update the contract information below."
                                        : "Enter the contract's actual commercial terms."}

                                </p>

                            </div>


                            <button
                                style={
                                    closeButtonStyle
                                }
                                onClick={
                                    handleCancel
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

                                {/* CONTRACT NUMBER */}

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
                                        Contract Number *
                                    </label>

                                    <input
                                        type="text"
                                        name="contract_number"
                                        value={
                                            formData.contract_number
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="CCL-2026-001"
                                        required
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* CLIENT */}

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
                                        Client Name *
                                    </label>

                                    <input
                                        type="text"
                                        name="client_name"
                                        value={
                                            formData.client_name
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="CCL"
                                        required
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* CONTRACT TYPE */}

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
                                        Contract Type
                                    </label>

                                    <select
                                        name="contract_type"
                                        value={
                                            formData.contract_type
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        style={
                                            inputStyle
                                        }
                                    >

                                        <option value="Vehicle Transportation">
                                            Vehicle Transportation
                                        </option>

                                        <option value="Transport Contract">
                                            Transport Contract
                                        </option>

                                        <option value="Other">
                                            Other
                                        </option>

                                    </select>

                                </div>


                                {/* VEHICLE COUNT */}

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
                                        Number of Vehicles
                                    </label>

                                    <input
                                        type="number"
                                        name="vehicle_count"
                                        value={
                                            formData.vehicle_count
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        min="0"
                                        placeholder="20"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* START DATE */}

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
                                        Start Date *
                                    </label>

                                    <input
                                        type="date"
                                        name="start_date"
                                        value={
                                            formData.start_date
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        required
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* END DATE */}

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
                                        End Date *
                                    </label>

                                    <input
                                        type="date"
                                        name="end_date"
                                        value={
                                            formData.end_date
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        required
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* RATE TYPE */}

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
                                        Rate Type
                                    </label>

                                    <select
                                        name="rate_type"
                                        value={
                                            formData.rate_type
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        style={
                                            inputStyle
                                        }
                                    >

                                        <option value="per_km">
                                            Per KM
                                        </option>

                                        <option value="per_day">
                                            Per Day
                                        </option>

                                        <option value="fixed">
                                            Fixed
                                        </option>

                                        <option value="custom">
                                            Custom
                                        </option>

                                    </select>

                                </div>


                                {/* RATE */}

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
                                        Rate
                                    </label>

                                    <input
                                        type="number"
                                        step="0.01"
                                        name="rate"
                                        value={
                                            formData.rate
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="30"
                                        style={
                                            inputStyle
                                        }
                                    />

                                </div>


                                {/* FUEL CONDITION */}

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
                                        Fuel Conditions
                                    </label>

                                    <textarea
                                        name="fuel_condition"
                                        value={
                                            formData.fuel_condition
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="As per contract conditions"
                                        rows="3"
                                        style={
                                            textareaStyle
                                        }
                                    />

                                </div>


                                {/* DESCRIPTION */}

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
                                        Description
                                    </label>

                                    <textarea
                                        name="description"
                                        value={
                                            formData.description
                                        }
                                        onChange={
                                            handleChange
                                        }
                                        placeholder="Describe the scope of this contract..."
                                        rows="4"
                                        style={
                                            textareaStyle
                                        }
                                    />

                                </div>

                            </div>


                            {/* FORM BUTTONS */}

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
                                        handleCancel
                                    }
                                    disabled={saving}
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

                                            ? "Update Contract"

                                            : "Create Contract"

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


export default Contracts;