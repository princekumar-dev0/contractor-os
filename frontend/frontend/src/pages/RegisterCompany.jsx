import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { registerCompany } from "../services/api";

function RegisterCompany() {

    const navigate = useNavigate();

    // ============================================================
    // FORM DATA
    // ============================================================

    const [formData, setFormData] = useState({
        company_name: "",
        company_email: "",
        company_phone: "",
        company_address: "",

        owner_name: "",
        owner_email: "",
        owner_password: "",
        owner_phone: ""
    });

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // ============================================================
    // HANDLE INPUT
    // ============================================================

    const handleChange = (e) => {

        const {
            name,
            value
        } = e.target;

        setFormData((prev) => ({
            ...prev,
            [name]: value
        }));

    };

    // ============================================================
    // SUBMIT REGISTRATION
    // ============================================================

    const handleSubmit = async (e) => {

        e.preventDefault();

        setError("");
        setSuccess("");

        // --------------------------------------------------------
        // BASIC VALIDATION
        // --------------------------------------------------------

        if (
            !formData.company_name.trim() ||
            !formData.company_email.trim() ||
            !formData.owner_name.trim() ||
            !formData.owner_email.trim() ||
            !formData.owner_password
        ) {

            setError(
                "Please fill in all required fields."
            );

            return;
        }

        if (formData.owner_password.length < 6) {

            setError(
                "Owner password must be at least 6 characters."
            );

            return;
        }

        setLoading(true);

        try {

            // ----------------------------------------------------
            // SEND REGISTRATION TO PHP
            // ----------------------------------------------------

            const data =
                await registerCompany({
                    ...formData,

                    company_name:
                        formData.company_name.trim(),

                    company_email:
                        formData.company_email.trim(),

                    company_phone:
                        formData.company_phone.trim(),

                    company_address:
                        formData.company_address.trim(),

                    owner_name:
                        formData.owner_name.trim(),

                    owner_email:
                        formData.owner_email.trim(),

                    owner_phone:
                        formData.owner_phone.trim()
                });

            // ----------------------------------------------------
            // CHECK API RESPONSE
            // ----------------------------------------------------

            if (!data || !data.success) {

                throw new Error(
                    data?.message ||
                    "Company registration failed."
                );

            }

            // ----------------------------------------------------
            // SUCCESS
            // ----------------------------------------------------

            setSuccess(
                data.message ||
                "Company registered successfully!"
            );

            // ----------------------------------------------------
            // REDIRECT TO LOGIN
            // ----------------------------------------------------

            setTimeout(() => {

                navigate("/login", {
                    replace: true,
                    state: {
                        registered: true,
                        email: formData.owner_email
                    }
                });

            }, 1500);

        } catch (err) {

            console.error(
                "Company Registration Error:",
                err
            );

            setError(
                err.message ||
                "Unable to register company."
            );

        } finally {

            setLoading(false);

        }

    };

    // ============================================================
    // STYLES
    // ============================================================

    const pageStyle = {

        minHeight: "100vh",

        background:
            "linear-gradient(135deg, #eef2ff 0%, #f8fafc 50%, #e0f2fe 100%)",

        display: "flex",

        justifyContent: "center",

        alignItems: "center",

        padding: "30px",

        boxSizing: "border-box"

    };

    const cardStyle = {

        width: "100%",

        maxWidth: "720px",

        background: "#ffffff",

        padding: "35px",

        borderRadius: "18px",

        boxSizing: "border-box",

        boxShadow:
            "0 15px 45px rgba(0,0,0,0.10)"

    };

    const logoStyle = {

        width: "60px",

        height: "60px",

        borderRadius: "15px",

        background:
            "linear-gradient(135deg, #2563eb, #1d4ed8)",

        color: "#ffffff",

        display: "flex",

        alignItems: "center",

        justifyContent: "center",

        fontSize: "26px",

        fontWeight: "800",

        marginBottom: "18px"

    };

    const titleStyle = {

        margin: 0,

        color: "#111827",

        fontSize: "30px",

        fontWeight: "800"

    };

    const subtitleStyle = {

        marginTop: "8px",

        marginBottom: "30px",

        color: "#6b7280",

        lineHeight: "1.6"

    };

    const sectionTitleStyle = {

        marginTop: "25px",

        marginBottom: "15px",

        color: "#111827",

        fontSize: "18px",

        fontWeight: "700"

    };

    const inputStyle = {

        width: "100%",

        boxSizing: "border-box",

        padding: "13px",

        marginBottom: "13px",

        border: "1px solid #d1d5db",

        borderRadius: "9px",

        fontSize: "14px",

        outline: "none"

    };

    const textareaStyle = {

        ...inputStyle,

        minHeight: "90px",

        resize: "vertical",

        fontFamily: "inherit"

    };

    const submitButtonStyle = {

        width: "100%",

        padding: "14px",

        border: "none",

        borderRadius: "9px",

        background:
            loading
                ? "#93c5fd"
                : "#2563eb",

        color: "#ffffff",

        fontWeight: "700",

        fontSize: "15px",

        cursor:
            loading
                ? "not-allowed"
                : "pointer",

        marginTop: "10px"

    };

    const secondaryButtonStyle = {

        width: "100%",

        padding: "13px",

        marginTop: "10px",

        background: "#ffffff",

        color: "#374151",

        border: "1px solid #d1d5db",

        borderRadius: "9px",

        cursor: "pointer",

        fontWeight: "600",

        fontSize: "14px"

    };

    // ============================================================
    // UI
    // ============================================================

    return (

        <div style={pageStyle}>

            <div style={cardStyle}>

                {/* =================================================
                    LOGO
                ================================================= */}

                <div style={logoStyle}>
                    C
                </div>


                {/* =================================================
                    TITLE
                ================================================= */}

                <h1 style={titleStyle}>
                    Create Your Company
                </h1>

                <p style={subtitleStyle}>
                    Create your organization and owner
                    account to start using ContractorOS.
                </p>


                {/* =================================================
                    ERROR
                ================================================= */}

                {error && (

                    <div
                        style={{
                            background: "#fef2f2",
                            border:
                                "1px solid #fecaca",
                            color: "#b91c1c",
                            padding: "12px 14px",
                            borderRadius: "9px",
                            marginBottom: "18px",
                            fontSize: "14px"
                        }}
                    >
                        ⚠️ {error}
                    </div>

                )}


                {/* =================================================
                    SUCCESS
                ================================================= */}

                {success && (

                    <div
                        style={{
                            background: "#f0fdf4",
                            border:
                                "1px solid #bbf7d0",
                            color: "#166534",
                            padding: "12px 14px",
                            borderRadius: "9px",
                            marginBottom: "18px",
                            fontSize: "14px"
                        }}
                    >
                        ✅ {success}
                    </div>

                )}


                {/* =================================================
                    REGISTRATION FORM
                ================================================= */}

                <form
                    onSubmit={handleSubmit}
                >

                    {/* =================================================
                        COMPANY INFORMATION
                    ================================================= */}

                    <h3
                        style={sectionTitleStyle}
                    >
                        🏢 Company Information
                    </h3>


                    <input
                        type="text"
                        name="company_name"
                        placeholder="Company Name *"
                        value={
                            formData.company_name
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="organization"
                        required
                    />


                    <input
                        type="email"
                        name="company_email"
                        placeholder="Company Email *"
                        value={
                            formData.company_email
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="email"
                        required
                    />


                    <input
                        type="tel"
                        name="company_phone"
                        placeholder="Company Phone"
                        value={
                            formData.company_phone
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="tel"
                    />


                    <textarea
                        name="company_address"
                        placeholder="Company Address"
                        value={
                            formData.company_address
                        }
                        onChange={handleChange}
                        style={textareaStyle}
                    />


                    {/* =================================================
                        OWNER ACCOUNT
                    ================================================= */}

                    <h3
                        style={sectionTitleStyle}
                    >
                        👤 Owner Account
                    </h3>


                    <input
                        type="text"
                        name="owner_name"
                        placeholder="Owner Full Name *"
                        value={
                            formData.owner_name
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="name"
                        required
                    />


                    <input
                        type="email"
                        name="owner_email"
                        placeholder="Owner Email *"
                        value={
                            formData.owner_email
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="email"
                        required
                    />


                    <input
                        type="password"
                        name="owner_password"
                        placeholder="Owner Password *"
                        value={
                            formData.owner_password
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="new-password"
                        minLength={6}
                        required
                    />


                    <input
                        type="tel"
                        name="owner_phone"
                        placeholder="Owner Phone"
                        value={
                            formData.owner_phone
                        }
                        onChange={handleChange}
                        style={inputStyle}
                        autoComplete="tel"
                    />


                    {/* =================================================
                        SUBMIT
                    ================================================= */}

                    <button
                        type="submit"
                        disabled={loading}
                        style={submitButtonStyle}
                    >

                        {loading
                            ? "Creating Company..."
                            : "Create Company & Owner"
                        }

                    </button>

                </form>


                {/* =================================================
                    LOGIN
                ================================================= */}

                <button
                    type="button"
                    onClick={() =>
                        navigate("/login")
                    }
                    style={secondaryButtonStyle}
                >
                    Already have an account? Login
                </button>


                {/* =================================================
                    FOOTER
                ================================================= */}

                <div
                    style={{
                        marginTop: "22px",
                        textAlign: "center",
                        color: "#9ca3af",
                        fontSize: "12px",
                        lineHeight: "1.6"
                    }}
                >
                    ContractorOS
                    <br />
                    Fleet & Contractor Management System
                </div>

            </div>

        </div>

    );

}

export default RegisterCompany;