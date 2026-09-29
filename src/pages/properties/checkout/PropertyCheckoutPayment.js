import React, { useState, useEffect, useMemo } from "react";
import {
  Box,
  Typography,
  Paper,
  Button,
  TextField,
  CircularProgress,
  Chip,
  Divider,
} from "@mui/material";
import {
  ArrowBack,
  LocationOnOutlined,
  VerifiedUserOutlined,
  ShieldOutlined,
  ChevronRight,
  PhoneOutlined,
} from "@mui/icons-material";
import { useParams, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import axios from "axios";
import { decodePropertyId } from "../../../utils/idObfuscator";
import Navbar from "../../../components/Navbar";
import PropertyNotFound from "../details/components/PropertyNotFound";

const PropertyCheckoutPayment = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const uri = useSelector((state) => state.UriReducer?.uri);
  const token = sessionStorage.getItem("userToken");

  const [loading, setLoading] = useState(true);
  const [property, setProperty] = useState(null);
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  // Dynamic Duration States
  const [durationValue, setDurationValue] = useState(1);
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState("");

  // 1. Auth Guard
  useEffect(() => {
    if (!token) {
      navigate("/login", {
        state: { returnUrl: `/property/${id}/checkout` },
        replace: true,
      });
    }
  }, [token, id, navigate]);

  // 2. Fetch Property
  useEffect(() => {
    if (!id) return;
    try {
      const realId = decodePropertyId(id);
      if (!realId || isNaN(Number(realId))) {
        navigate("/properties");
        return;
      }

      setLoading(true);
      axios
        .get(`${uri}property/${realId}`)
        .then((res) => {
          const propData = res.data?.data || res.data;
          setProperty(propData);
          setLoading(false);
        })
        .catch((err) => {
          console.error("Failed to load property for checkout:", err);
          setLoading(false);
        });
    } catch {
      navigate("/properties");
    }
  }, [id, uri, navigate]);

  // 3. Category & Duration rules
  const category = (property?.category || "").toLowerCase();
  const propertyType = (property?.type || "").toLowerCase();

  const isSale = category === "sale";
  const isDayBased =
    category === "shortlet" ||
    propertyType === "event_center" ||
    propertyType === "hotel";

  const durationUnit = isSale ? "outright" : isDayBased ? "days" : "years";

  useEffect(() => {
    if (isDayBased && startDate) {
      const start = new Date(startDate);
      start.setDate(start.getDate() + Number(durationValue || 1));
      setEndDate(start.toISOString().split("T")[0]);
    }
  }, [startDate, durationValue, isDayBased]);

  // 4. Calculations
  const basePrice = Number(property?.base_price);

  const calculatedTotal = useMemo(() => {
    if (isSale) return basePrice;
    return basePrice * Math.max(1, Number(durationValue || 1));
  }, [basePrice, isSale, durationValue]);

  const agentFee = Number(property?.agent_fee)
  const cautionFee = Number(property?.security_deposit)
  const serviceFee = Math.round(calculatedTotal * 0.025);
  const grandTotal = calculatedTotal + serviceFee + agentFee + cautionFee;

  // 5. Paystack Initiation
  const handleProceedToPayment = async () => {
    try {
      setPaymentProcessing(true);

      const payload = {
        propertyId: Number(property.id),
        amount: Number(grandTotal),
        currency: "NGN",
        [isDayBased ? "durationDays" : "durationMonths"]: isDayBased ? Number(durationValue) : Number(durationValue) * 12
      };

      const res = await axios.post(
        `${uri}payment/property/initialize`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const checkoutUrl = res.data.paymentLink;

      if (checkoutUrl) {        
        // console.log(payload)
        window.location.href = checkoutUrl;
      } else {
        alert("Unable to redirect to payment gateway. Please check with support.");
      }
    } catch (err) {
      console.error("Payment initialization error:", err);
      alert(
        err.response?.data?.message ||
          "Failed to initiate payment. Please try again."
      );
    } finally {
      setPaymentProcessing(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: "#FFFFFF" }}>
        <Navbar />
        <Box sx={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "65vh" }}>
          <CircularProgress sx={{ color: "#017E53" }} />
        </Box>
      </Box>
    );
  }

  if (!property) {
    return (
      <Box sx={{ minHeight: "100vh", bgcolor: "#FAFBFC" }}>
        <Navbar />
        <PropertyNotFound />
      </Box>
    );
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#F9FAFB" }}>
      <Navbar />

      <Box sx={{ maxWidth: 1200, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, py: 3, mt: 5 }}>
        <Button
          startIcon={<ArrowBack sx={{ fontSize: 16 }} />}
          onClick={() => navigate(-1)}
          sx={{
            color: "#64748B",
            fontWeight: 700,
            fontSize: "13px",
            textTransform: "none",
            p: 0,
            mt: 5,
            mb: 2.5,
            "&:hover": { bgcolor: "transparent", color: "#0F172A" },
          }}
        >
          Back to property details
        </Button>

        <Typography variant="h4" sx={{ fontWeight: 900, color: "#0F172A", fontSize: { xs: "24px", sm: "28px" }, mb: 0.5 }}>
          Checkout & Settlement
        </Typography>
        <Typography variant="body2" sx={{ color: "#64748B", mb: 3 }}>
          Configure your booking period and proceed to the secured payment gateway.
        </Typography>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "1.45fr 1fr" },
            gap: 3.5,
            alignItems: "start",
          }}
        >
          {/* LEFT: Details & Duration */}
          <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {/* Property Card */}
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: "16px",
                border: "1px solid #E2E8F0",
                bgcolor: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Box
                component="img"
                src={property?.main_photo || "/placeholder-property.jpg"}
                alt={property?.name}
                sx={{
                  width: 80,
                  height: 80,
                  borderRadius: "12px",
                  objectFit: "cover",
                  flexShrink: 0,
                }}
              />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Chip
                  label={`${property?.category?.toUpperCase()} • ${property?.type?.toUpperCase()}`}
                  size="small"
                  sx={{
                    bgcolor: "#ECFDF5",
                    color: "#017E53",
                    fontWeight: 800,
                    fontSize: "10px",
                    height: 20,
                    borderRadius: "4px",
                    mb: 0.5,
                  }}
                />
                <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0F172A", fontSize: "15px", lineHeight: 1.2 }} noWrap>
                  {property?.name}
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "#64748B", mt: 0.5 }}>
                  <LocationOnOutlined sx={{ fontSize: 14, color: "#017E53" }} />
                  <Typography variant="caption" noWrap sx={{ fontSize: "12px" }}>
                    {property?.address || "Lagos, Nigeria"}
                  </Typography>
                </Box>
              </Box>
              <Box sx={{ textAlign: "right", display: { xs: "none", sm: "block" } }}>
                <Typography variant="caption" sx={{ color: "#94A3B8", fontWeight: 700, textTransform: "uppercase" }}>
                  Base Rate
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 900, color: "#017E53", fontSize: "16px" }}>
                  ₦{basePrice.toLocaleString()}
                  <span style={{ fontSize: "11px", color: "#64748B", fontWeight: 500 }}>
                    {isSale ? "" : ` / ${isDayBased ? "day" : "year"}`}
                  </span>
                </Typography>
              </Box>
            </Paper>

            {/* Booking Duration */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 2.5, sm: 3 },
                borderRadius: "16px",
                border: "1px solid #E2E8F0",
                bgcolor: "#FFFFFF",
              }}
            >
              <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0F172A", mb: 2 }}>
                Booking Duration
              </Typography>

              {isSale ? (
                <Box sx={{ p: 2, bgcolor: "#F8FAFC", borderRadius: "10px", border: "1px solid #E2E8F0" }}>
                  <Typography variant="body2" sx={{ color: "#334155", fontWeight: 600 }}>
                    Outright Purchase
                  </Typography>
                  <Typography variant="caption" sx={{ color: "#64748B" }}>
                    This is an outright acquisition. Full title deeds and contract of sale are issued upon successful settlement.
                  </Typography>
                </Box>
              ) : (
                <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                  {isDayBased ? (
                    <>
                      <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                          Check-in Date
                        </label>
                        <TextField
                          type="date"
                          fullWidth
                          size="small"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#F8FAFC" } }}
                        />
                      </div>
                      <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                          Duration (Days)
                        </label>
                        <TextField
                          type="number"
                          fullWidth
                          size="small"
                          inputProps={{ min: 1 }}
                          value={durationValue}
                          onChange={(e) => setDurationValue(Math.max(1, Number(e.target.value)))}
                          sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#F8FAFC" } }}
                        />
                      </div>
                    </>
                  ) : (
                    <div>
                      <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                        Rental Period (Years)
                      </label>
                      <TextField
                        type="number"
                        fullWidth
                        size="small"
                        inputProps={{ min: 1 }}
                        value={durationValue}
                        onChange={(e) => setDurationValue(Math.max(1, Number(e.target.value)))}
                        sx={{ "& .MuiOutlinedInput-root": { borderRadius: "10px", bgcolor: "#F8FAFC" } }}
                      />
                    </div>
                  )}
                </Box>
              )}
            </Paper>

            {/* Escrow Guarantee */}
            <Box
              sx={{
                p: 2,
                borderRadius: "12px",
                border: "1px solid #DCFCE7",
                bgcolor: "#F0FDF4",
                display: "flex",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <ShieldOutlined sx={{ color: "#017E53", fontSize: 24 }} />
              <Typography variant="caption" sx={{ color: "#166534", fontWeight: 600, fontSize: "12px" }}>
                Funds are held in secure escrow and handled by Paystack before vendor disbursement.
              </Typography>
            </Box>
          </Box>

          {/* RIGHT: Checkout Summary */}
          <Box sx={{ position: { lg: "sticky" }, top: 24 }}>
            <Paper
              elevation={0}
              sx={{
                p: 3,
                borderRadius: "20px",
                border: "1px solid #E2E8F0",
                bgcolor: "#FFFFFF",
              }}
            >
              <Typography
                variant="subtitle1"
                sx={{ fontWeight: 800, color: "#0F172A", display: "flex", alignItems: "center", gap: 1, mb: 2.5 }}
              >
                <VerifiedUserOutlined sx={{ color: "#017E53", fontSize: 20 }} />
                Checkout Summary
              </Typography>

              <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, mb: 2.5 }}>
                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                    Property Type
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "#0F172A", fontSize: "13px", textTransform: "capitalize" }}>
                    {property?.type}
                  </Typography>
                </Box>

                {!isSale && (
                  <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                    <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                      Duration
                    </Typography>
                    <Typography variant="body2" sx={{ fontWeight: 700, color: "#0F172A", fontSize: "13px" }}>
                      {durationValue} {durationUnit}
                    </Typography>
                  </Box>
                )}

                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                    Subtotal
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "#0F172A", fontSize: "13px" }}>
                    ₦{calculatedTotal.toLocaleString()}
                  </Typography>
                </Box>

                {
                  agentFee !== 0 && (
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                      <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                        Agent Fee
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: "#0F172A", fontSize: "13px" }}>
                        ₦{agentFee.toLocaleString()}
                      </Typography>
                    </Box>
                  )
                }

                {
                  cautionFee !== 0 && (
                    <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                      <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                        Caution Fee
                      </Typography>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: "#0F172A", fontSize: "13px" }}>
                        ₦{cautionFee.toLocaleString()}
                      </Typography>
                    </Box>
                  )
                }

                <Box sx={{ display: "flex", justifyContent: "space-between" }}>
                  <Typography variant="body2" sx={{ color: "#64748B", fontSize: "13px" }}>
                    Processing & Gateway Fee
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: "#0F172A", fontSize: "13px" }}>
                    ₦{serviceFee.toLocaleString()}
                  </Typography>
                </Box>

                <Divider sx={{ my: 1 }} />

                <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 800, color: "#0F172A" }}>
                    Total Fee
                  </Typography>
                  <Typography variant="h5" sx={{ fontWeight: 900, color: "#017E53", fontSize: "20px" }}>
                    ₦{grandTotal.toLocaleString()}
                  </Typography>
                </Box>
              </Box>

              <Button
                fullWidth
                variant="contained"
                disabled={paymentProcessing}
                onClick={handleProceedToPayment}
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
                {paymentProcessing ? (
                  <CircularProgress size={22} sx={{ color: "#FFFFFF" }} />
                ) : (
                  `Proceed to Pay ₦${grandTotal.toLocaleString()}`
                )}
              </Button>

              <Paper
                elevation={0}
                sx={{
                  mt: 3,
                  p: 1.5,
                  borderRadius: "12px",
                  border: "1px solid #E2E8F0",
                  bgcolor: "#F8FAFC",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <PhoneOutlined sx={{ fontSize: 18, color: "#64748B" }} />
                  <div>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: "#0F172A", display: "block" }}>
                      Need assistance?
                    </Typography>
                    <Typography variant="caption" sx={{ color: "#64748B", fontSize: "11px" }}>
                      Contact our support desk
                    </Typography>
                  </div>
                </Box>
                <ChevronRight sx={{ fontSize: 18, color: "#94A3B8" }} />
              </Paper>
            </Paper>
          </Box>
        </Box>
      </Box>
    </Box>
  );
};

export default PropertyCheckoutPayment;