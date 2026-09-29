import React, { useEffect, useState } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  CircularProgress,
  Chip,
  Divider,
} from "@mui/material";
import {
  ArrowForwardRounded,
  RefreshRounded,
  HomeOutlined,
  ReceiptLongOutlined,
  ShieldOutlined,
} from "@mui/icons-material";
import { useNavigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";

// Original Assets Restored
import Paid from "../assets/paid.png";
import PaidFail from "../assets/paid-fail.png";
import Navbar from "../components/Navbar";

const TransactionStatus = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const uri = useSelector((state) => state.UriReducer.uri);

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [reference, setReference] = useState("");
  const [tryAgain, setTryAgain] = useState(false);

  useEffect(() => {
    document.title = "CV Properties - Transaction Status";

    // Extract reference or trxref from query parameters
    const queryParams = new URLSearchParams(location.search);
    const ref = queryParams.get("reference") || queryParams.get("trxref");
    setReference(ref || "");

    if (!ref) {
      setLoading(false);
      setSuccess(false);
      return;
    }

    setLoading(true);
    const token = sessionStorage.getItem("userToken");

    axios
      .get(`${uri}payment/verify/${ref}`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        console.log("Payment verification response:", res.data);
        const isSuccessful =
          res.data?.status === "success" ||
          res.data?.data?.status === "success" ||
          res.data?.message?.toLowerCase().includes("success");

        setSuccess(Boolean(isSuccessful));
        setPaymentData(res.data?.data || res.data);
      })
      .catch((error) => {
        console.error("Error verifying payment:", error);
        setSuccess(false);
      })
      .finally(() => {
        setLoading(false);
      });
  }, [tryAgain, uri, location.search]);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F8FAFC" }}>
      {/* <Navbar /> */}

      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          px: { xs: 2, sm: 3 },
          py: { xs: 4, sm: 7 },
        }}
      >
        <Paper
          elevation={0}
          sx={{
            width: "100%",
            maxWidth: 520,
            borderRadius: "24px",
            border: "1px solid #E2E8F0",
            bgcolor: "#FFFFFF",
            p: { xs: 3, sm: 4.5 },
            textAlign: "center",
            boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.05)",
          }}
        >
          {loading ? (
            /* Loading State */
            <Box sx={{ py: 6 }}>
              <CircularProgress sx={{ color: "#017E53", mb: 3 }} size={48} thickness={4} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: "#0F172A", mb: 1 }}>
                Verifying Payment
              </Typography>
              <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                Confirming settlement details with the payment gateway. Please wait...
              </Typography>
            </Box>
          ) : success ? (
            /* Success State with Paid Asset */
            <Box>
              <Box
                component="img"
                src={Paid}
                alt="Payment Successful"
                sx={{
                  width: { xs: 120, sm: 140 },
                  height: "auto",
                  mx: "auto",
                  mb: 2.5,
                  display: "block",
                }}
              />

              <Chip
                label="TRANSACTION COMPLETE"
                size="small"
                sx={{
                  bgcolor: "#DCFCE7",
                  color: "#166534",
                  fontWeight: 800,
                  fontSize: "11px",
                  mb: 1.5,
                  borderRadius: "6px",
                }}
              />

              <Typography variant="h5" sx={{ fontWeight: 900, color: "#0F172A", mb: 0.5 }}>
                Congratulations!
              </Typography>
              <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px", mb: 3.5 }}>
                We've received your payment and are processing your property reservation.
              </Typography>

              {/* Receipt Summary Box */}
              <Box
                sx={{
                  bgcolor: "#F8FAFC",
                  borderRadius: "16px",
                  border: "1px solid #E2E8F0",
                  p: 2.5,
                  mb: 3.5,
                  textAlign: "left",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                  <ReceiptLongOutlined sx={{ fontSize: 18, color: "#017E53" }} />
                  <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#0F172A", fontSize: "13px" }}>
                    Transaction Details
                  </Typography>
                </Box>

                <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="caption" sx={{ color: "#64748B", fontSize: "12px" }}>
                      Transaction Reference
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ fontWeight: 700, color: "#0F172A", fontSize: "12px", fontFamily: "monospace" }}
                    >
                      {reference || "N/A"}
                    </Typography>
                  </Box>

                  {paymentData?.amount && (
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <Typography variant="caption" sx={{ color: "#64748B", fontSize: "12px" }}>
                        Amount Paid
                      </Typography>
                      <Typography variant="subtitle2" sx={{ fontWeight: 800, color: "#017E53", fontSize: "14px" }}>
                        ₦{Number(paymentData.amount).toLocaleString()}
                      </Typography>
                    </Box>
                  )}

                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <Typography variant="caption" sx={{ color: "#64748B", fontSize: "12px" }}>
                      Status
                    </Typography>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: "#166534", fontSize: "12px" }}>
                      Successful
                    </Typography>
                  </Box>
                </Box>
              </Box>

              {/* Action Buttons */}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => navigate("/user/bookings")}
                  endIcon={<ArrowForwardRounded sx={{ fontSize: 16 }} />}
                  sx={{
                    bgcolor: "#017E53",
                    color: "#FFFFFF",
                    fontWeight: 800,
                    fontSize: "14px",
                    borderRadius: "12px",
                    py: 1.4,
                    textTransform: "none",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#016744" },
                  }}
                >
                  View My Bookings
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate("/user")}
                  startIcon={<HomeOutlined sx={{ fontSize: 18 }} />}
                  sx={{
                    borderColor: "#E2E8F0",
                    color: "#475569",
                    fontWeight: 700,
                    fontSize: "13px",
                    borderRadius: "12px",
                    py: 1.2,
                    textTransform: "none",
                    "&:hover": { borderColor: "#CBD5E1", bgcolor: "#F8FAFC" },
                  }}
                >
                  Go to Dashboard
                </Button>
              </Box>
            </Box>
          ) : (
            /* Failed State with PaidFail Asset */
            <Box>
              <Box
                component="img"
                src={PaidFail}
                alt="Payment Failed"
                sx={{
                  width: { xs: 120, sm: 140 },
                  height: "auto",
                  mx: "auto",
                  mb: 2.5,
                  display: "block",
                }}
              />

              <Chip
                label="TRANSACTION FAILED"
                size="small"
                sx={{
                  bgcolor: "#FEE2E2",
                  color: "#991B1B",
                  fontWeight: 800,
                  fontSize: "11px",
                  mb: 1.5,
                  borderRadius: "6px",
                }}
              />

              <Typography variant="h5" sx={{ fontWeight: 900, color: "#0F172A", mb: 0.5 }}>
                Oops! Payment Unsuccessful
              </Typography>
              <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px", mb: 3 }}>
                Unfortunately, we couldn't complete your transaction. Please try again or reach out to support.
              </Typography>

              {/* Reference Box */}
              {reference && (
                <Box
                  sx={{
                    bgcolor: "#F8FAFC",
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    p: 2,
                    mb: 3.5,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Typography variant="caption" sx={{ color: "#64748B", fontWeight: 600 }}>
                    Reference Code:
                  </Typography>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: "#0F172A", fontFamily: "monospace" }}>
                    {reference}
                  </Typography>
                </Box>
              )}

              {/* Action Buttons */}
              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => setTryAgain((prev) => !prev)}
                  startIcon={<RefreshRounded sx={{ fontSize: 18 }} />}
                  sx={{
                    bgcolor: "#017E53",
                    color: "#FFFFFF",
                    fontWeight: 800,
                    fontSize: "14px",
                    borderRadius: "12px",
                    py: 1.4,
                    textTransform: "none",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#016744" },
                  }}
                >
                  Try Again
                </Button>

                <Button
                  fullWidth
                  variant="outlined"
                  onClick={() => navigate("/user")}
                  startIcon={<HomeOutlined sx={{ fontSize: 18 }} />}
                  sx={{
                    borderColor: "#E2E8F0",
                    color: "#475569",
                    fontWeight: 700,
                    fontSize: "13px",
                    borderRadius: "12px",
                    py: 1.2,
                    textTransform: "none",
                    "&:hover": { borderColor: "#CBD5E1", bgcolor: "#F8FAFC" },
                  }}
                >
                  Return to Dashboard
                </Button>
              </Box>
            </Box>
          )}

          {/* Footer Security Guarantee */}
          <Divider sx={{ my: 3 }} />
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 1, color: "#94A3B8" }}>
            <ShieldOutlined sx={{ fontSize: 15 }} />
            <Typography variant="caption" sx={{ fontSize: "11px", fontWeight: 600 }}>
              CV Properties Secured Escrow Settlement
            </Typography>
          </Box>
        </Paper>
      </Box>
    </Box>
  );
};

export default TransactionStatus;