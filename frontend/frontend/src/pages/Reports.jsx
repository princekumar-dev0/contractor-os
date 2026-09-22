import React, { useEffect, useState } from "react";
import { getReportsSummary } from "../services/api";

const Reports = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getReportsSummary();

      if (!data || !data.success) {
        throw new Error(
          data?.message || "Failed to load reports"
        );
      }

      setSummary(data.summary || {});
    } catch (err) {
      console.error("Reports Error:", err);
      setError(
        err?.message || "Failed to load reports"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  const formatNumber = (value) => {
    return Number(value || 0).toLocaleString("en-IN");
  };

  const formatCurrency = (value) => {
    return `₹${Number(value || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  if (loading) {
    return (
      <div style={styles.page}>
        <div style={styles.loading}>
          Loading Reports...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div style={styles.page}>
        <div style={styles.header}>
          <div>
            <h1 style={styles.title}>
              Reports & Analytics
            </h1>

            <p style={styles.subtitle}>
              Overview of your contractor operations
            </p>
          </div>

          <button
            onClick={loadReports}
            style={styles.refreshButton}
          >
            ↻ Retry
          </button>
        </div>

        <div style={styles.errorBox}>
          <strong>Error:</strong> {error}
        </div>
      </div>
    );
  }

  return (
    <div style={styles.page}>

      {/* HEADER */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.title}>
            Reports & Analytics
          </h1>

          <p style={styles.subtitle}>
            Overview of your contractor operations
          </p>
        </div>

        <button
          onClick={loadReports}
          style={styles.refreshButton}
        >
          ↻ Refresh
        </button>
      </div>


      {/* MAIN STAT CARDS */}
      <div style={styles.grid}>

        {/* VEHICLES */}
        <div style={styles.card}>
          <div style={styles.icon}>🚛</div>

          <div>
            <p style={styles.cardLabel}>
              Total Vehicles
            </p>

            <h2 style={styles.cardValue}>
              {formatNumber(
                summary?.vehicles?.total
              )}
            </h2>
          </div>
        </div>


        {/* DRIVERS */}
        <div style={styles.card}>
          <div style={styles.icon}>👨‍🔧</div>

          <div>
            <p style={styles.cardLabel}>
              Total Drivers
            </p>

            <h2 style={styles.cardValue}>
              {formatNumber(
                summary?.drivers?.total
              )}
            </h2>

            <span style={styles.smallText}>
              {formatNumber(
                summary?.drivers?.active
              )} active
            </span>
          </div>
        </div>


        {/* CONTRACTS */}
        <div style={styles.card}>
          <div style={styles.icon}>📄</div>

          <div>
            <p style={styles.cardLabel}>
              Total Contracts
            </p>

            <h2 style={styles.cardValue}>
              {formatNumber(
                summary?.contracts?.total
              )}
            </h2>

            <span style={styles.smallText}>
              {formatNumber(
                summary?.contracts?.active
              )} active
            </span>
          </div>
        </div>


        {/* TRIPS */}
        <div style={styles.card}>
          <div style={styles.icon}>🛣️</div>

          <div>
            <p style={styles.cardLabel}>
              Total Trips
            </p>

            <h2 style={styles.cardValue}>
              {formatNumber(
                summary?.trips?.total
              )}
            </h2>

            <span style={styles.smallText}>
              {formatNumber(
                summary?.trips?.total_distance
              )} km
            </span>
          </div>
        </div>

      </div>


      {/* FINANCIAL SECTION */}
      <div style={styles.sectionTitle}>
        Financial Overview
      </div>

      <div style={styles.grid}>

        {/* FUEL */}
        <div style={styles.card}>
          <div style={styles.icon}>⛽</div>

          <div style={{ flex: 1 }}>
            <p style={styles.cardLabel}>
              Fuel Records
            </p>

            <h2 style={styles.cardValue}>
              {formatNumber(
                summary?.fuel?.total_records
              )}
            </h2>

            <div style={styles.details}>
              <span>
                Litres:{" "}
                <strong>
                  {formatNumber(
                    summary?.fuel?.total_litres
                  )}
                </strong>
              </span>

              <span>
                Amount:{" "}
                <strong>
                  {formatCurrency(
                    summary?.fuel?.total_amount
                  )}
                </strong>
              </span>
            </div>
          </div>
        </div>


        {/* MAINTENANCE */}
        <div style={styles.card}>
          <div style={styles.icon}>🔧</div>

          <div style={{ flex: 1 }}>
            <p style={styles.cardLabel}>
              Maintenance
            </p>

            <h2 style={styles.cardValue}>
              {formatNumber(
                summary?.maintenance?.total_records
              )}
            </h2>

            <div style={styles.details}>
              <span>
                Total Cost:
              </span>

              <strong>
                {formatCurrency(
                  summary?.maintenance?.total_cost
                )}
              </strong>
            </div>
          </div>
        </div>


        {/* EXPENSES */}
        <div style={styles.card}>
          <div style={styles.icon}>💰</div>

          <div style={{ flex: 1 }}>
            <p style={styles.cardLabel}>
              Total Expenses
            </p>

            <h2 style={styles.cardValue}>
              {formatCurrency(
                summary?.expenses?.total_amount
              )}
            </h2>

            <div style={styles.details}>
              <span>
                Records:{" "}
                <strong>
                  {formatNumber(
                    summary?.expenses?.total_records
                  )}
                </strong>
              </span>

              <span>
                Pending:{" "}
                <strong>
                  {formatCurrency(
                    summary?.expenses?.pending_amount
                  )}
                </strong>
              </span>

              <span>
                Approved:{" "}
                <strong>
                  {formatCurrency(
                    summary?.expenses?.approved_amount
                  )}
                </strong>
              </span>
            </div>
          </div>
        </div>

      </div>


      {/* EXPENSE STATUS */}
      <div style={styles.sectionTitle}>
        Expense Status
      </div>

      <div style={styles.statusGrid}>

        <div style={styles.statusCard}>
          <div style={styles.statusIcon}>
            ⏳
          </div>

          <div>
            <p style={styles.cardLabel}>
              Pending Expenses
            </p>

            <h2 style={styles.statusValue}>
              {formatCurrency(
                summary?.expenses?.pending_amount
              )}
            </h2>
          </div>
        </div>


        <div style={styles.statusCard}>
          <div style={styles.statusIcon}>
            ✅
          </div>

          <div>
            <p style={styles.cardLabel}>
              Approved Expenses
            </p>

            <h2 style={styles.statusValue}>
              {formatCurrency(
                summary?.expenses?.approved_amount
              )}
            </h2>
          </div>
        </div>

      </div>


      {/* SYSTEM SUMMARY */}
      <div style={styles.sectionTitle}>
        System Summary
      </div>

      <div style={styles.summaryBox}>

        <div style={styles.summaryRow}>
          <span>Vehicles</span>

          <strong>
            {formatNumber(
              summary?.vehicles?.total
            )}
          </strong>
        </div>

        <div style={styles.summaryRow}>
          <span>Drivers</span>

          <strong>
            {formatNumber(
              summary?.drivers?.total
            )}
          </strong>
        </div>

        <div style={styles.summaryRow}>
          <span>Contracts</span>

          <strong>
            {formatNumber(
              summary?.contracts?.total
            )}
          </strong>
        </div>

        <div style={styles.summaryRow}>
          <span>Trips</span>

          <strong>
            {formatNumber(
              summary?.trips?.total
            )}
          </strong>
        </div>

        <div style={styles.summaryRow}>
          <span>Fuel Records</span>

          <strong>
            {formatNumber(
              summary?.fuel?.total_records
            )}
          </strong>
        </div>

        <div style={styles.summaryRow}>
          <span>Maintenance Records</span>

          <strong>
            {formatNumber(
              summary?.maintenance?.total_records
            )}
          </strong>
        </div>

        <div
          style={{
            ...styles.summaryRow,
            borderBottom: "none",
          }}
        >
          <span>Expense Records</span>

          <strong>
            {formatNumber(
              summary?.expenses?.total_records
            )}
          </strong>
        </div>

      </div>

    </div>
  );
};


const styles = {

  page: {
    padding: "24px",
    minHeight: "100vh",
    background: "#f5f7fb",
    boxSizing: "border-box",
  },

  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "20px",
    marginBottom: "28px",
    flexWrap: "wrap",
  },

  title: {
    margin: 0,
    fontSize: "28px",
    fontWeight: "700",
    color: "#1f2937",
  },

  subtitle: {
    marginTop: "6px",
    marginBottom: 0,
    color: "#6b7280",
    fontSize: "14px",
  },

  refreshButton: {
    border: "none",
    background: "#111827",
    color: "#fff",
    padding: "11px 18px",
    borderRadius: "8px",
    cursor: "pointer",
    fontSize: "14px",
    fontWeight: "600",
  },

  grid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(240px, 1fr))",
    gap: "18px",
    marginBottom: "28px",
  },

  card: {
    background: "#fff",
    borderRadius: "14px",
    padding: "22px",
    display: "flex",
    alignItems: "flex-start",
    gap: "16px",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
    border: "1px solid #e5e7eb",
    boxSizing: "border-box",
  },

  icon: {
    width: "48px",
    height: "48px",
    borderRadius: "12px",
    background: "#f3f4f6",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "23px",
    flexShrink: 0,
  },

  cardLabel: {
    margin: "0 0 6px",
    color: "#6b7280",
    fontSize: "13px",
    fontWeight: "500",
  },

  cardValue: {
    margin: 0,
    color: "#111827",
    fontSize: "25px",
    fontWeight: "700",
  },

  smallText: {
    display: "inline-block",
    marginTop: "5px",
    color: "#16a34a",
    fontSize: "12px",
    fontWeight: "600",
  },

  details: {
    display: "flex",
    flexDirection: "column",
    gap: "5px",
    marginTop: "9px",
    color: "#6b7280",
    fontSize: "12px",
  },

  sectionTitle: {
    fontSize: "18px",
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: "14px",
    marginTop: "10px",
  },

  statusGrid: {
    display: "grid",
    gridTemplateColumns:
      "repeat(auto-fit, minmax(280px, 1fr))",
    gap: "18px",
    marginBottom: "28px",
  },

  statusCard: {
    background: "#fff",
    borderRadius: "14px",
    padding: "22px",
    display: "flex",
    alignItems: "center",
    gap: "16px",
    border: "1px solid #e5e7eb",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
  },

  statusIcon: {
    width: "48px",
    height: "48px",
    borderRadius: "50%",
    background: "#f3f4f6",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "21px",
  },

  statusValue: {
    margin: 0,
    fontSize: "22px",
    fontWeight: "700",
    color: "#111827",
  },

  summaryBox: {
    background: "#fff",
    borderRadius: "14px",
    border: "1px solid #e5e7eb",
    boxShadow:
      "0 2px 10px rgba(0,0,0,0.06)",
    overflow: "hidden",
    maxWidth: "700px",
  },

  summaryRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    padding: "15px 20px",
    borderBottom: "1px solid #f0f0f0",
    color: "#4b5563",
    fontSize: "14px",
  },

  loading: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "300px",
    fontSize: "18px",
    color: "#6b7280",
  },

  errorBox: {
    background: "#fef2f2",
    border: "1px solid #fecaca",
    color: "#b91c1c",
    padding: "18px",
    borderRadius: "10px",
    marginTop: "20px",
  },
};

export default Reports;