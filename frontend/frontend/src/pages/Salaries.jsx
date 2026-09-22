import React, { useEffect, useMemo, useState } from "react";

import {
    getSalaries,
    getDrivers,
    createSalary,
    updateSalary,
    deleteSalary,
} from "../services/api";


// ============================================================
// SALARIES
// ============================================================

function Salaries() {

    // ============================================================
    // STATE
    // ============================================================

    const [salaries, setSalaries] = useState([]);
    const [drivers, setDrivers] = useState([]);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [showForm, setShowForm] = useState(false);
    const [editingId, setEditingId] = useState(null);

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");

    const [currentPage, setCurrentPage] = useState(1);

    const recordsPerPage = 10;


    const [formData, setFormData] = useState({
        driver_id: "",
        month: "",
        basic_salary: "",
        overtime: "",
        advance: "",
        adjustment: "",
        payment_status: "pending",
        paid_date: "",
    });


    // ============================================================
    // LOAD DATA
    // ============================================================

    useEffect(() => {
        loadData();
    }, []);


    const loadData = async () => {

        setLoading(true);
        setError("");

        try {

            const [salaryResponse, driverResponse] =
                await Promise.all([
                    getSalaries(),
                    getDrivers(),
                ]);


            // ======================================================
            // SALARIES
            // ======================================================

            if (salaryResponse?.success) {

                setSalaries(
                    salaryResponse.salaries || []
                );

            } else {

                throw new Error(
                    salaryResponse?.message ||
                    "Failed to load salaries"
                );

            }


            // ======================================================
            // DRIVERS
            // ======================================================

            let driverList = [];

            if (Array.isArray(driverResponse)) {

                driverList = driverResponse;

            } else if (
                Array.isArray(driverResponse?.drivers)
            ) {

                driverList = driverResponse.drivers;

            } else if (
                Array.isArray(driverResponse?.data)
            ) {

                driverList = driverResponse.data;

            }

            setDrivers(driverList);

        } catch (err) {

            console.error("Salary Load Error:", err);

            setError(
                err.message ||
                "Failed to load salary data"
            );

        } finally {

            setLoading(false);

        }

    };


    // ============================================================
    // FORM CHANGE
    // ============================================================

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value,
        }));

    };


    // ============================================================
    // NET SALARY
    // ============================================================

    const calculatedNetSalary = useMemo(() => {

        const basic =
            Number(formData.basic_salary) || 0;

        const overtime =
            Number(formData.overtime) || 0;

        const advance =
            Number(formData.advance) || 0;

        const adjustment =
            Number(formData.adjustment) || 0;

        return (
            basic +
            overtime +
            adjustment -
            advance
        );

    }, [
        formData.basic_salary,
        formData.overtime,
        formData.advance,
        formData.adjustment,
    ]);


    // ============================================================
    // RESET FORM
    // ============================================================

    const resetForm = () => {

        setFormData({
            driver_id: "",
            month: "",
            basic_salary: "",
            overtime: "",
            advance: "",
            adjustment: "",
            payment_status: "pending",
            paid_date: "",
        });

        setEditingId(null);
        setShowForm(false);

    };


    // ============================================================
    // ADD
    // ============================================================

    const handleAdd = () => {

        setError("");
        setSuccess("");

        setEditingId(null);

        setFormData({
            driver_id: "",
            month: "",
            basic_salary: "",
            overtime: "",
            advance: "",
            adjustment: "",
            payment_status: "pending",
            paid_date: "",
        });

        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });

    };


    // ============================================================
    // EDIT
    // ============================================================

    const handleEdit = (salary) => {

        setError("");
        setSuccess("");

        setEditingId(salary.id);

        setFormData({
            driver_id: salary.driver_id || "",
            month: salary.month || "",
            basic_salary: salary.basic_salary ?? "",
            overtime: salary.overtime ?? "",
            advance: salary.advance ?? "",
            adjustment: salary.adjustment ?? "",
            payment_status:
                salary.payment_status || "pending",
            paid_date: salary.paid_date || "",
        });

        setShowForm(true);

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });

    };


    // ============================================================
    // SUBMIT
    // ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setSaving(true);
        setError("");
        setSuccess("");

        try {

            if (!formData.driver_id) {
                throw new Error("Please select a driver");
            }

            if (!formData.month) {
                throw new Error("Please select salary month");
            }


            const payload = {

                driver_id:
                    Number(formData.driver_id),

                month:
                    formData.month,

                basic_salary:
                    Number(formData.basic_salary) || 0,

                overtime:
                    Number(formData.overtime) || 0,

                advance:
                    Number(formData.advance) || 0,

                adjustment:
                    Number(formData.adjustment) || 0,

                payment_status:
                    formData.payment_status,

                paid_date:
                    formData.payment_status === "paid"
                        ? formData.paid_date || null
                        : null,
            };


            let response;


            // UPDATE
            if (editingId) {

                response = await updateSalary({
                    id: Number(editingId),
                    ...payload,
                });

            }

            // CREATE
            else {

                response =
                    await createSalary(payload);

            }


            if (!response?.success) {

                throw new Error(
                    response?.message ||
                    "Failed to save salary"
                );

            }


            setSuccess(
                editingId
                    ? "Salary updated successfully."
                    : "Salary created successfully."
            );


            resetForm();

            await loadData();

        } catch (err) {

            console.error(
                "Salary Save Error:",
                err
            );

            setError(
                err.message ||
                "Something went wrong"
            );

        } finally {

            setSaving(false);

        }

    };


    // ============================================================
    // DELETE
    // ============================================================

    const handleDelete = async (id) => {

        const confirmed =
            window.confirm(
                "Are you sure you want to delete this salary record?"
            );

        if (!confirmed) {
            return;
        }


        setError("");
        setSuccess("");

        try {

            const response =
                await deleteSalary(id);


            if (!response?.success) {

                throw new Error(
                    response?.message ||
                    "Failed to delete salary"
                );

            }


            setSuccess(
                "Salary deleted successfully."
            );

            await loadData();

        } catch (err) {

            console.error(
                "Salary Delete Error:",
                err
            );

            setError(
                err.message ||
                "Failed to delete salary"
            );

        }

    };


    // ============================================================
    // FILTER
    // ============================================================

    const filteredSalaries = useMemo(() => {

        const searchText =
            search.toLowerCase().trim();


        return salaries.filter((salary) => {

            const driverName =
                String(
                    salary.driver_name || ""
                ).toLowerCase();


            const driverId =
                String(
                    salary.driver_id || ""
                ).toLowerCase();


            const month =
                String(
                    salary.month || ""
                ).toLowerCase();


            const matchesSearch =
                !searchText ||
                driverName.includes(searchText) ||
                driverId.includes(searchText) ||
                month.includes(searchText);


            const matchesStatus =
                statusFilter === "all" ||
                salary.payment_status === statusFilter;


            return (
                matchesSearch &&
                matchesStatus
            );

        });

    }, [
        salaries,
        search,
        statusFilter,
    ]);


    // ============================================================
    // PAGINATION
    // ============================================================

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredSalaries.length /
                recordsPerPage
            )
        );


    useEffect(() => {

        if (currentPage > totalPages) {
            setCurrentPage(totalPages);
        }

    }, [
        currentPage,
        totalPages,
    ]);


    const paginatedSalaries =
        filteredSalaries.slice(
            (currentPage - 1) *
                recordsPerPage,

            currentPage *
                recordsPerPage
        );


    const startRecord =
        filteredSalaries.length === 0
            ? 0
            : (currentPage - 1) *
                    recordsPerPage +
                1;


    const endRecord =
        Math.min(
            currentPage *
                recordsPerPage,
            filteredSalaries.length
        );


    // ============================================================
    // CLEAR FILTERS
    // ============================================================

    const clearFilters = () => {

        setSearch("");
        setStatusFilter("all");
        setCurrentPage(1);

    };


    // ============================================================
    // TOTALS
    // ============================================================

    const totalSalary =
        salaries.reduce(
            (total, salary) =>
                total +
                Number(
                    salary.net_salary || 0
                ),
            0
        );


    const paidSalary =
        salaries
            .filter(
                (salary) =>
                    salary.payment_status ===
                    "paid"
            )
            .reduce(
                (total, salary) =>
                    total +
                    Number(
                        salary.net_salary || 0
                    ),
                0
            );


    const pendingSalary =
        salaries
            .filter(
                (salary) =>
                    salary.payment_status ===
                    "pending"
            )
            .reduce(
                (total, salary) =>
                    total +
                    Number(
                        salary.net_salary || 0
                    ),
                0
            );


    // ============================================================
    // FORMAT MONEY
    // ============================================================

    const formatMoney = (amount) => {

        return new Intl.NumberFormat(
            "en-IN",
            {
                style: "currency",
                currency: "INR",
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
            }
        ).format(
            Number(amount || 0)
        );

    };


    // ============================================================
    // UI
    // ============================================================

    return (

        <div className="salary-page">

            {/* ==================================================
                HEADER
            ================================================== */}

            <div className="salary-header">

                <div>

                    <h1>
                        Salary Management
                    </h1>

                    <p>
                        Manage and track driver salaries and payments.
                    </p>

                </div>


                <div className="salary-header-actions">

                    <button
                        className="salary-refresh-btn"
                        onClick={loadData}
                    >
                        🔄 Refresh
                    </button>


                    <button
                        className="salary-add-btn"
                        onClick={handleAdd}
                    >
                        + Add Salary
                    </button>

                </div>

            </div>


            {/* ==================================================
                ALERTS
            ================================================== */}

            {success && (

                <div className="salary-success">
                    ✅ {success}
                </div>

            )}


            {error && (

                <div className="salary-error">
                    ❌ {error}
                </div>

            )}


            {/* ==================================================
                SUMMARY CARDS
            ================================================== */}

            <div className="salary-summary-grid">

                <div className="salary-card">

                    <span>
                        Total Salary
                    </span>

                    <strong>
                        {formatMoney(totalSalary)}
                    </strong>

                </div>


                <div className="salary-card">

                    <span>
                        Pending Amount
                    </span>

                    <strong>
                        {formatMoney(pendingSalary)}
                    </strong>

                </div>


                <div className="salary-card">

                    <span>
                        Paid Amount
                    </span>

                    <strong>
                        {formatMoney(paidSalary)}
                    </strong>

                </div>


                <div className="salary-card">

                    <span>
                        Total Records
                    </span>

                    <strong>
                        {salaries.length}
                    </strong>

                </div>

            </div>


            {/* ==================================================
                ADD / EDIT FORM
            ================================================== */}

            {showForm && (

                <div className="salary-form-card">

                    <div className="salary-form-header">

                        <div>

                            <h2>
                                {editingId
                                    ? "Edit Salary"
                                    : "Add Salary"}
                            </h2>

                            <p>
                                Enter driver salary and payment details.
                            </p>

                        </div>


                        <button
                            className="salary-close-btn"
                            onClick={resetForm}
                        >
                            ✕
                        </button>

                    </div>


                    <form
                        onSubmit={handleSubmit}
                    >

                        <div className="salary-form-grid">

                            {/* DRIVER */}

                            <div className="salary-field">

                                <label>
                                    Driver *
                                </label>

                                <select
                                    name="driver_id"
                                    value={
                                        formData.driver_id
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    required
                                >

                                    <option value="">
                                        Select Driver
                                    </option>

                                    {drivers.map(
                                        (driver) => (

                                            <option
                                                key={
                                                    driver.id
                                                }
                                                value={
                                                    driver.id
                                                }
                                            >
                                                {
                                                    driver.name ||
                                                    driver.driver_name ||
                                                    `Driver #${driver.id}`
                                                }
                                            </option>

                                        )
                                    )}

                                </select>

                            </div>


                            {/* MONTH */}

                            <div className="salary-field">

                                <label>
                                    Salary Month *
                                </label>

                                <input
                                    type="month"
                                    name="month"
                                    value={
                                        formData.month
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    required
                                />

                            </div>


                            {/* BASIC */}

                            <div className="salary-field">

                                <label>
                                    Basic Salary
                                </label>

                                <input
                                    type="number"
                                    name="basic_salary"
                                    value={
                                        formData.basic_salary
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                />

                            </div>


                            {/* OVERTIME */}

                            <div className="salary-field">

                                <label>
                                    Overtime
                                </label>

                                <input
                                    type="number"
                                    name="overtime"
                                    value={
                                        formData.overtime
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                />

                            </div>


                            {/* ADVANCE */}

                            <div className="salary-field">

                                <label>
                                    Advance
                                </label>

                                <input
                                    type="number"
                                    name="advance"
                                    value={
                                        formData.advance
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                />

                            </div>


                            {/* ADJUSTMENT */}

                            <div className="salary-field">

                                <label>
                                    Adjustment
                                </label>

                                <input
                                    type="number"
                                    name="adjustment"
                                    value={
                                        formData.adjustment
                                    }
                                    onChange={
                                        handleChange
                                    }
                                    step="0.01"
                                    placeholder="0.00"
                                />

                            </div>


                            {/* STATUS */}

                            <div className="salary-field">

                                <label>
                                    Payment Status
                                </label>

                                <select
                                    name="payment_status"
                                    value={
                                        formData.payment_status
                                    }
                                    onChange={
                                        handleChange
                                    }
                                >

                                    <option value="pending">
                                        Pending
                                    </option>

                                    <option value="paid">
                                        Paid
                                    </option>

                                </select>

                            </div>


                            {/* PAID DATE */}

                            {formData.payment_status ===
                                "paid" && (

                                <div className="salary-field">

                                    <label>
                                        Paid Date
                                    </label>

                                    <input
                                        type="date"
                                        name="paid_date"
                                        value={
                                            formData.paid_date
                                        }
                                        onChange={
                                            handleChange
                                        }
                                    />

                                </div>

                            )}

                        </div>


                        {/* NET SALARY */}

                        <div className="net-salary-box">

                            <div>

                                <span>
                                    Net Salary
                                </span>

                                <small>
                                    Basic + Overtime + Adjustment − Advance
                                </small>

                            </div>


                            <strong>
                                {formatMoney(
                                    calculatedNetSalary
                                )}
                            </strong>

                        </div>


                        {/* FORM BUTTONS */}

                        <div className="salary-form-actions">

                            <button
                                type="submit"
                                className="salary-save-btn"
                                disabled={saving}
                            >
                                {saving
                                    ? "Saving..."
                                    : editingId
                                    ? "Update Salary"
                                    : "Save Salary"}
                            </button>


                            <button
                                type="button"
                                className="salary-cancel-btn"
                                onClick={resetForm}
                            >
                                Cancel
                            </button>

                        </div>

                    </form>

                </div>

            )}


            {/* ==================================================
                FILTER CARD
            ================================================== */}

            <div className="salary-filter-card">

                <input
                    type="text"
                    placeholder="🔎 Search salaries..."
                    value={search}
                    onChange={(e) => {

                        setSearch(
                            e.target.value
                        );

                        setCurrentPage(1);

                    }}
                />


                <select
                    value={statusFilter}
                    onChange={(e) => {

                        setStatusFilter(
                            e.target.value
                        );

                        setCurrentPage(1);

                    }}
                >

                    <option value="all">
                        All Status
                    </option>

                    <option value="pending">
                        Pending
                    </option>

                    <option value="paid">
                        Paid
                    </option>

                </select>


                <button
                    onClick={clearFilters}
                >
                    Clear Filters
                </button>

            </div>


            {/* ==================================================
                RECORD COUNT
            ================================================== */}

            <div className="salary-record-count">

                Showing{" "}

                <strong>
                    {startRecord}
                </strong>

                {" - "}

                <strong>
                    {endRecord}
                </strong>

                {" "}of{" "}

                <strong>
                    {filteredSalaries.length}
                </strong>

                {" "}records

            </div>


            {/* ==================================================
                TABLE
            ================================================== */}

            <div className="salary-table-card">

                {loading ? (

                    <div className="salary-empty">

                        <div className="salary-loading">
                            ⏳
                        </div>

                        <h3>
                            Loading salaries...
                        </h3>

                    </div>

                ) : filteredSalaries.length === 0 ? (

                    <div className="salary-empty">

                        <div className="salary-empty-icon">
                            💰
                        </div>

                        <h3>
                            No salary records found
                        </h3>

                        <p>
                            Add your first salary record using the button above.
                        </p>

                    </div>

                ) : (

                    <div className="salary-table-wrapper">

                        <table className="salary-table">

                            <thead>

                                <tr>

                                    <th>#</th>

                                    <th>
                                        DRIVER
                                    </th>

                                    <th>
                                        MONTH
                                    </th>

                                    <th>
                                        BASIC
                                    </th>

                                    <th>
                                        OVERTIME
                                    </th>

                                    <th>
                                        ADVANCE
                                    </th>

                                    <th>
                                        ADJUSTMENT
                                    </th>

                                    <th>
                                        NET SALARY
                                    </th>

                                    <th>
                                        STATUS
                                    </th>

                                    <th>
                                        PAID DATE
                                    </th>

                                    <th>
                                        ACTIONS
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                {paginatedSalaries.map(
                                    (salary, index) => (

                                        <tr
                                            key={
                                                salary.id
                                            }
                                        >

                                            <td>
                                                {
                                                    (currentPage -
                                                        1) *
                                                        recordsPerPage +
                                                    index +
                                                    1
                                                }
                                            </td>


                                            <td>

                                                <strong>
                                                    {
                                                        salary.driver_name ||
                                                        `Driver #${salary.driver_id}`
                                                    }
                                                </strong>

                                            </td>


                                            <td>
                                                {
                                                    salary.month ||
                                                    "—"
                                                }
                                            </td>


                                            <td>
                                                {formatMoney(
                                                    salary.basic_salary
                                                )}
                                            </td>


                                            <td>
                                                {formatMoney(
                                                    salary.overtime
                                                )}
                                            </td>


                                            <td>
                                                {formatMoney(
                                                    salary.advance
                                                )}
                                            </td>


                                            <td>
                                                {formatMoney(
                                                    salary.adjustment
                                                )}
                                            </td>


                                            <td>

                                                <strong>
                                                    {formatMoney(
                                                        salary.net_salary
                                                    )}
                                                </strong>

                                            </td>


                                            <td>

                                                <span
                                                    className={
                                                        salary.payment_status ===
                                                        "paid"
                                                            ? "salary-status paid"
                                                            : "salary-status pending"
                                                    }
                                                >
                                                    {
                                                        salary.payment_status ===
                                                        "paid"
                                                            ? "Paid"
                                                            : "Pending"
                                                    }
                                                </span>

                                            </td>


                                            <td>
                                                {
                                                    salary.paid_date ||
                                                    "—"
                                                }
                                            </td>


                                            <td>

                                                <div className="salary-actions">

                                                    <button
                                                        className="salary-edit-btn"
                                                        onClick={() =>
                                                            handleEdit(
                                                                salary
                                                            )
                                                        }
                                                    >
                                                        ✏️ Edit
                                                    </button>


                                                    <button
                                                        className="salary-delete-btn"
                                                        onClick={() =>
                                                            handleDelete(
                                                                salary.id
                                                            )
                                                        }
                                                    >
                                                        🗑 Delete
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


                {/* ==================================================
                    PAGINATION
                ================================================== */}

                {!loading &&
                    filteredSalaries.length > 0 && (

                        <div className="salary-pagination">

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


                            <div className="salary-pagination-buttons">

                                <button
                                    disabled={
                                        currentPage ===
                                        1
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


                                <button className="salary-current-page">
                                    {currentPage}
                                </button>


                                <button
                                    disabled={
                                        currentPage ===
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


            {/* ==================================================
                PAGE CSS
            ================================================== */}

            <style>{`

                .salary-page {
                    min-height: calc(100vh - 80px);
                    background: #f5f7fb;
                    padding: 30px 25px 50px;
                    box-sizing: border-box;
                    color: #172b4d;
                }


                /* HEADER */

                .salary-header {
                    max-width: 1500px;
                    margin: 0 auto 25px;

                    display: flex;
                    align-items: center;
                    justify-content: space-between;

                    gap: 20px;
                    flex-wrap: wrap;
                }


                .salary-header h1 {
                    margin: 0;

                    font-size: 30px;
                    font-weight: 700;

                    color: #172b4d;
                }


                .salary-header p {
                    margin: 8px 0 0;

                    font-size: 14px;
                    color: #718096;
                }


                .salary-header-actions {
                    display: flex;
                    gap: 10px;
                    align-items: center;
                }


                .salary-refresh-btn,
                .salary-add-btn {
                    height: 42px;

                    padding: 0 18px;

                    border-radius: 8px;

                    font-size: 14px;
                    font-weight: 600;

                    cursor: pointer;
                }


                .salary-refresh-btn {
                    background: #fff;

                    color: #29415f;

                    border: 1px solid #d5dce5;
                }


                .salary-add-btn {
                    background: #2563eb;

                    color: #fff;

                    border: 1px solid #2563eb;
                }


                .salary-add-btn:hover {
                    background: #1d4ed8;
                }


                /* ALERTS */

                .salary-success,
                .salary-error {
                    max-width: 1500px;

                    margin: 0 auto 20px;

                    padding: 13px 16px;

                    border-radius: 8px;

                    font-size: 14px;

                    border: 1px solid;
                }


                .salary-success {
                    background: #ecfdf3;
                    color: #16794c;
                    border-color: #b7ebcf;
                }


                .salary-error {
                    background: #fff1f2;
                    color: #be123c;
                    border-color: #fecdd3;
                }


                /* SUMMARY */

                .salary-summary-grid {
                    max-width: 1500px;

                    margin: 0 auto 20px;

                    display: grid;

                    grid-template-columns:
                        repeat(4, minmax(0, 1fr));

                    gap: 16px;
                }


                .salary-card {
                    background: #fff;

                    border: 1px solid #edf0f4;

                    border-radius: 12px;

                    min-height: 95px;

                    padding: 20px;

                    box-sizing: border-box;

                    box-shadow:
                        0 3px 12px
                        rgba(16, 24, 40, 0.06);

                    display: flex;

                    flex-direction: column;

                    justify-content: center;
                }


                .salary-card span {
                    font-size: 13px;

                    color: #718096;

                    margin-bottom: 9px;
                }


                .salary-card strong {
                    font-size: 25px;

                    color: #172b4d;

                    font-weight: 700;
                }


                /* FORM */

                .salary-form-card {
                    max-width: 1500px;

                    margin: 0 auto 20px;

                    background: #fff;

                    border: 1px solid #e5e9ef;

                    border-radius: 12px;

                    padding: 24px;

                    box-sizing: border-box;

                    box-shadow:
                        0 3px 12px
                        rgba(16, 24, 40, 0.06);
                }


                .salary-form-header {
                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    padding-bottom: 18px;

                    margin-bottom: 20px;

                    border-bottom: 1px solid #edf0f4;
                }


                .salary-form-header h2 {
                    margin: 0;

                    font-size: 21px;

                    color: #172b4d;
                }


                .salary-form-header p {
                    margin: 5px 0 0;

                    font-size: 13px;

                    color: #718096;
                }


                .salary-close-btn {
                    width: 36px;
                    height: 36px;

                    border-radius: 7px;

                    border: 1px solid #d8dee7;

                    background: #fff;

                    cursor: pointer;

                    font-size: 17px;

                    color: #64748b;
                }


                .salary-form-grid {
                    display: grid;

                    grid-template-columns:
                        repeat(4, minmax(0, 1fr));

                    gap: 18px;
                }


                .salary-field {
                    display: flex;

                    flex-direction: column;
                }


                .salary-field label {
                    font-size: 13px;

                    font-weight: 600;

                    color: #334155;

                    margin-bottom: 7px;
                }


                .salary-field input,
                .salary-field select {
                    width: 100%;

                    height: 43px;

                    box-sizing: border-box;

                    padding: 0 12px;

                    border: 1px solid #d5dce5;

                    border-radius: 7px;

                    background: #fff;

                    color: #172b4d;

                    font-size: 14px;

                    outline: none;
                }


                .salary-field input:focus,
                .salary-field select:focus {
                    border-color: #2563eb;

                    box-shadow:
                        0 0 0 3px
                        rgba(37, 99, 235, 0.08);
                }


                .net-salary-box {
                    margin-top: 22px;

                    padding: 17px 20px;

                    border: 1px solid #dce3ec;

                    border-radius: 9px;

                    background: #f8fafc;

                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    gap: 20px;
                }


                .net-salary-box span {
                    display: block;

                    font-weight: 700;

                    font-size: 15px;

                    color: #334155;
                }


                .net-salary-box small {
                    display: block;

                    margin-top: 5px;

                    color: #718096;

                    font-size: 12px;
                }


                .net-salary-box strong {
                    font-size: 23px;

                    color: #172b4d;
                }


                .salary-form-actions {
                    margin-top: 20px;

                    padding-top: 18px;

                    border-top: 1px solid #edf0f4;

                    display: flex;

                    gap: 10px;
                }


                .salary-save-btn,
                .salary-cancel-btn {
                    height: 42px;

                    padding: 0 20px;

                    border-radius: 7px;

                    font-weight: 600;

                    cursor: pointer;
                }


                .salary-save-btn {
                    border: 1px solid #16a34a;

                    background: #16a34a;

                    color: #fff;
                }


                .salary-cancel-btn {
                    border: 1px solid #d5dce5;

                    background: #fff;

                    color: #334155;
                }


                /* FILTER */

                .salary-filter-card {
                    max-width: 1500px;

                    margin: 0 auto 20px;

                    padding: 18px;

                    box-sizing: border-box;

                    background: #fff;

                    border: 1px solid #edf0f4;

                    border-radius: 12px;

                    box-shadow:
                        0 3px 12px
                        rgba(16, 24, 40, 0.06);

                    display: grid;

                    grid-template-columns:
                        1.4fr
                        1fr
                        1fr;

                    gap: 12px;
                }


                .salary-filter-card input,
                .salary-filter-card select,
                .salary-filter-card button {
                    height: 44px;

                    box-sizing: border-box;

                    border-radius: 8px;

                    border: 1px solid #d5dce5;

                    background: #fff;

                    padding: 0 14px;

                    font-size: 14px;

                    color: #172b4d;
                }


                .salary-filter-card input:focus,
                .salary-filter-card select:focus {
                    outline: none;

                    border-color: #2563eb;
                }


                .salary-filter-card button {
                    cursor: pointer;

                    font-weight: 600;
                }


                .salary-filter-card button:hover {
                    background: #f8fafc;
                }


                /* RECORD COUNT */

                .salary-record-count {
                    max-width: 1500px;

                    margin: 0 auto 12px;

                    color: #718096;

                    font-size: 13px;
                }


                .salary-record-count strong {
                    color: #334155;
                }


                /* TABLE */

                .salary-table-card {
                    max-width: 1500px;

                    margin: 0 auto;

                    background: #fff;

                    border: 1px solid #edf0f4;

                    border-radius: 12px;

                    overflow: hidden;

                    box-shadow:
                        0 3px 12px
                        rgba(16, 24, 40, 0.06);
                }


                .salary-table-wrapper {
                    width: 100%;

                    overflow-x: auto;
                }


                .salary-table {
                    width: 100%;

                    min-width: 1150px;

                    border-collapse: collapse;
                }


                .salary-table thead {
                    background: #f8fafc;
                }


                .salary-table th {
                    padding: 15px 13px;

                    text-align: left;

                    border-bottom: 1px solid #e5e9ef;

                    color: #41556f;

                    font-size: 12px;

                    font-weight: 700;

                    letter-spacing: 0.02em;

                    white-space: nowrap;
                }


                .salary-table td {
                    padding: 15px 13px;

                    border-bottom: 1px solid #edf0f4;

                    color: #334155;

                    font-size: 13px;

                    white-space: nowrap;
                }


                .salary-table tbody tr:hover {
                    background: #fafcff;
                }


                .salary-table td strong {
                    color: #243b5a;
                }


                /* STATUS */

                .salary-status {
                    display: inline-flex;

                    align-items: center;

                    justify-content: center;

                    min-width: 65px;

                    padding: 6px 11px;

                    border-radius: 20px;

                    font-size: 12px;

                    font-weight: 600;
                }


                .salary-status.pending {
                    background: #fff3cd;

                    color: #a16207;
                }


                .salary-status.paid {
                    background: #dcfce7;

                    color: #15803d;
                }


                /* ACTIONS */

                .salary-actions {
                    display: flex;

                    gap: 7px;
                }


                .salary-actions button {
                    height: 32px;

                    padding: 0 11px;

                    border-radius: 6px;

                    border: none;

                    cursor: pointer;

                    font-size: 12px;

                    font-weight: 600;

                    white-space: nowrap;
                }


                .salary-edit-btn {
                    background: #fff0c2;

                    color: #a16207;
                }


                .salary-delete-btn {
                    background: #fee2e2;

                    color: #dc2626;
                }


                .salary-edit-btn:hover {
                    background: #fde68a;
                }


                .salary-delete-btn:hover {
                    background: #fecaca;
                }


                /* EMPTY */

                .salary-empty {
                    padding: 65px 20px;

                    text-align: center;

                    color: #718096;
                }


                .salary-empty-icon,
                .salary-loading {
                    font-size: 42px;

                    margin-bottom: 12px;
                }


                .salary-empty h3 {
                    margin: 0 0 7px;

                    color: #334155;

                    font-size: 17px;
                }


                .salary-empty p {
                    margin: 0;

                    font-size: 13px;
                }


                /* PAGINATION */

                .salary-pagination {
                    min-height: 72px;

                    padding: 0 18px;

                    border-top: 1px solid #edf0f4;

                    display: flex;

                    align-items: center;

                    justify-content: space-between;

                    gap: 15px;
                }


                .salary-pagination > span {
                    color: #718096;

                    font-size: 13px;
                }


                .salary-pagination-buttons {
                    display: flex;

                    gap: 7px;
                }


                .salary-pagination-buttons button {
                    height: 40px;

                    padding: 0 13px;

                    background: #fff;

                    border: 1px solid #d5dce5;

                    border-radius: 8px;

                    color: #334155;

                    cursor: pointer;

                    font-size: 13px;

                    font-weight: 500;
                }


                .salary-pagination-buttons button:hover:not(:disabled) {
                    background: #f8fafc;
                }


                .salary-pagination-buttons button:disabled {
                    opacity: 0.45;

                    cursor: not-allowed;
                }


                .salary-pagination-buttons
                .salary-current-page {
                    min-width: 40px;

                    background: #f8fafc;

                    font-weight: 700;

                    color: #172b4d;
                }


                /* RESPONSIVE */

                @media (max-width: 1100px) {

                    .salary-summary-grid {
                        grid-template-columns:
                            repeat(2, 1fr);
                    }


                    .salary-form-grid {
                        grid-template-columns:
                            repeat(2, 1fr);
                    }

                }


                @media (max-width: 750px) {

                    .salary-page {
                        padding: 20px 14px 35px;
                    }


                    .salary-header h1 {
                        font-size: 25px;
                    }


                    .salary-header-actions {
                        width: 100%;
                    }


                    .salary-refresh-btn,
                    .salary-add-btn {
                        flex: 1;
                    }


                    .salary-summary-grid {
                        grid-template-columns: 1fr;
                    }


                    .salary-filter-card {
                        grid-template-columns: 1fr;
                    }


                    .salary-form-grid {
                        grid-template-columns: 1fr;
                    }


                    .net-salary-box {
                        align-items: flex-start;

                        flex-direction: column;
                    }


                    .salary-pagination {
                        align-items: flex-start;

                        flex-direction: column;

                        padding: 15px;

                        box-sizing: border-box;
                    }


                    .salary-pagination-buttons {
                        width: 100%;
                    }


                    .salary-pagination-buttons button {
                        flex: 1;
                    }

                }

            `}</style>

        </div>

    );

}


export default Salaries;