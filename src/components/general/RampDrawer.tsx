/**
 * RampDrawer – React Native version
 * Two views: transaction details → confirmation progress.
 * Integrated with ramp API for buy/sell orders.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Image,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { X, CheckCircle2, Circle, Copy } from 'lucide-react-native';
import { formatNumber } from '../../lib/formatters';
import { rampService, OrderData } from '../../services/ramp';
import { COLORS } from '../../theme/colors';

export interface RampTransactionDetails {
    type: 'buy' | 'sell';
    tokenAmount: number;
    tokenName: string;
    fiatAmount: number;
    fiatSymbol: string;
    fiatCurrency: string;
    exchangeRate: number;
    processingTime: string;
    cryptoAddress?: string;
    bankCode?: string;
    bankAccountNumber?: string;
    bankAccountName?: string;
    customerEmail?: string;
    customerName?: string;
    bankName?: string;
    accountName?: string;
    accountNumber?: string;
}

interface RampDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    details: RampTransactionDetails;
    onConfirm: () => void;
    isLoading?: boolean;
}

export const RampDrawer: React.FC<RampDrawerProps> = ({
    isOpen,
    onClose,
    details,
    onConfirm,
    isLoading: externalLoading = false,
}) => {
    const [isConfirming, setIsConfirming] = useState(false);
    const [progressStep, setProgressStep] = useState(0);
    const [orderData, setOrderData] = useState<OrderData | null>(null);
    const [orderError, setOrderError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [timeLeft, setTimeLeft] = useState(1800);
    const [copied, setCopied] = useState(false);
    const [isCreatingOrder, setIsCreatingOrder] = useState(false);
    const pollingRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const hasCreatedOrder = useRef(false);

    const isBuy = details.type === 'buy';

    const stopPolling = useCallback(() => {
        if (pollingRef.current) {
            clearInterval(pollingRef.current);
            pollingRef.current = null;
        }
    }, []);

    // Create order when drawer opens
    useEffect(() => {
        if (isOpen && !hasCreatedOrder.current) {
            hasCreatedOrder.current = true;
            createOrder();
        }
    }, [isOpen]);

    const createOrder = async () => {
        if (!details.cryptoAddress && !isBuy) {
            setOrderError("Wallet address not available. Please try again.");
            return;
        }

        setIsCreatingOrder(true);
        setOrderError("");

        try {
            if (isBuy) {
                const response = await rampService.createBuyOrder({
                    fiatAmount: details.fiatAmount,
                    fiatCurrency: details.fiatCurrency,
                    cryptoCurrency: details.tokenName === "LPT" ? "LPT" : "USDC",
                    cryptoNetwork: details.tokenName === "LPT" ? "arbitrum" : "solana",
                    cryptoAddress: details.cryptoAddress || "",
                    customerEmail: details.customerEmail || "",
                    customerName: details.customerName || "",
                });

                if (response.success && response.data) {
                    setOrderData(response.data);
                    if (response.data.status === "completed") {
                        setProgressStep(2);
                    } else if (response.data.status === "pending" || response.data.status === "processing") {
                        startPolling(response.data.id);
                    }
                } else {
                    setOrderError(response.error?.message || "Failed to create order");
                }
            } else {
                if (!details.bankCode || !details.bankAccountNumber || !details.bankAccountName) {
                    setOrderError("Bank account details not available. Please link your bank account.");
                    setIsCreatingOrder(false);
                    return;
                }

                const response = await rampService.createSellOrder({
                    cryptoAmount: details.tokenAmount,
                    cryptoCurrency: details.tokenName === "LPT" ? "LPT" : "USDC",
                    cryptoNetwork: details.tokenName === "LPT" ? "arbitrum" : "solana",
                    fiatCurrency: details.fiatCurrency,
                    bankAccountNumber: details.bankAccountNumber,
                    bankCode: details.bankCode,
                    bankAccountName: details.bankAccountName,
                    customerEmail: details.customerEmail || "",
                    customerName: details.customerName || "",
                });

                if (response.success && response.data) {
                    setOrderData(response.data);
                    if (response.data.status === "completed") {
                        setProgressStep(2);
                    } else if (response.data.status === "pending" || response.data.status === "processing") {
                        startPolling(response.data.id);
                    }
                } else {
                    setOrderError(response.error?.message || "Failed to create order");
                }
            }
        } catch (error) {
            setOrderError("An error occurred. Please try again.");
        } finally {
            setIsCreatingOrder(false);
        }
    };

    const startPolling = useCallback((orderId: string) => {
        stopPolling();
        
        pollingRef.current = setInterval(async () => {
            try {
                const response = await rampService.getOrder(orderId);
                if (response.success && response.data) {
                    const order = response.data;
                    setOrderData(order);

                    if (order.status === "completed") {
                        setProgressStep(2);
                        stopPolling();
                    } else if (order.status === "failed" || order.status === "cancelled") {
                        setOrderError(`Order ${order.status}. Please try again.`);
                        stopPolling();
                    } else {
                        setProgressStep(1);
                    }
                }
            } catch (error) {
                console.error("Polling error:", error);
            }
        }, 20000);
    }, [stopPolling]);

    // Reset internal state when drawer closes
    useEffect(() => {
        if (!isOpen) {
            const t = setTimeout(() => {
                setIsConfirming(false);
                setProgressStep(0);
                setOrderData(null);
                setOrderError("");
                setTimeLeft(1800);
                setCopied(false);
                hasCreatedOrder.current = false;
            }, 300);
            return () => {
                clearTimeout(t);
                stopPolling();
            };
        }
    }, [isOpen, stopPolling]);

    // Timer for buy flow
    useEffect(() => {
        if (isOpen && details.type === 'buy' && !isConfirming && timeLeft > 0) {
            const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
            return () => clearTimeout(id);
        }
    }, [isOpen, details.type, isConfirming, timeLeft]);

    const formatTime = (s: number) => {
        const m = Math.floor(s / 60).toString().padStart(2, '0');
        const sec = (s % 60).toString().padStart(2, '0');
        return `${m}:${sec}`;
    };

    const handleCopy = async (text: string) => {
        try {
            await Clipboard.setStringAsync(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // ignore
        }
    };

    const handleStartConfirmation = async () => {
        if (!orderData?.id) {
            setOrderError("Order not created yet. Please try again.");
            return;
        }

        setIsSubmitting(true);
        setOrderError("");

        try {
            if (isBuy) {
                // For buy: just start polling to confirm payment
                setIsConfirming(true);
                startPolling(orderData.id);
            } else {
                // For sell: in mobile, we just start polling
                // Token transfer would be handled separately via callback or parent component
                setIsConfirming(true);
                startPolling(orderData.id);
            }
        } catch (error) {
            setOrderError("An error occurred. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleFinish = () => {
        stopPolling();
        onConfirm();
        onClose();
    };

    const bankName = orderData?.paymentAccount?.bankName || details.bankName;
    const accountName = orderData?.paymentAccount?.accountName || orderData?.bankAccount?.accountName || details.accountName || details.bankAccountName;
    const accountNumber = orderData?.paymentAccount?.accountNumber || orderData?.bankAccount?.accountNumber || details.accountNumber || details.bankAccountNumber;

    const title = isBuy ? 'Buy Crypto' : 'Sell Crypto';
    const actionText = isBuy ? 'I have sent' : 'Confirm';

    const Skeleton = ({ width = 80, height = 14 }: { width?: number; height?: number }) => (
        <View style={{ width, height, backgroundColor: '#3a3a3a', borderRadius: 4 }} />
    );

    return (
        <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
            <View style={s.overlay}>
                <View style={s.sheet}>
                    <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                        {/* ───── View 1: Transaction Details ───── */}
                        {!isConfirming && (
                            <>
                                {/* Header */}
                                <View style={s.header}>
                                    <View style={{ width: 40 }} />
                                    <Text style={s.title}>{title}</Text>
                                    <TouchableOpacity onPress={onClose} style={s.closeBtn}>
                                        <X size={20} color="#fff" />
                                    </TouchableOpacity>
                                </View>

                                {/* Icon + amount */}
                                <View style={s.heroWrap}>
                                    <View style={s.heroIcon}>
                                        <Image
                                            source={require('../../../assets/ramp.png')}
                                            style={{ width: '100%', height: '100%' }}
                                            resizeMode="cover"
                                        />
                                    </View>
                                    <Text style={s.heroLabel}>{isBuy ? "You're buying" : "You're selling"}</Text>
                                    <Text style={s.heroAmount}>
                                        {formatNumber(orderData?.cryptoAmount ?? details.tokenAmount, 2)} {orderData?.cryptoCurrency ?? details.tokenName}
                                    </Text>
                                </View>

                                {orderError ? (
                                    <View style={s.errorBox}>
                                        <Text style={s.errorText}>{orderError}</Text>
                                    </View>
                                ) : null}

                                {isCreatingOrder ? (
                                    <View style={s.errorBox}>
                                        <ActivityIndicator size="small" color={COLORS.accent} />
                                        <Text style={[s.errorText, { marginLeft: 8 }]}>Creating order...</Text>
                                    </View>
                                ) : null}

                                    {/* Details card */}
                                <View style={s.card}>
                                    <Row label={isBuy ? "You're spending" : "You're receiving"} value={`${details.fiatCurrency} ${formatNumber(orderData?.fiatAmount ?? details.fiatAmount, 2)}`} />
                                    <Row label={`Price of ${orderData?.cryptoCurrency ?? details.tokenName}`} value={`${details.fiatCurrency} ${formatNumber(orderData?.exchangeRate ?? details.exchangeRate, 2)}`} />
                                    <Row label="Estimated processing time" value={details.processingTime} />

                                    {/* Buy-specific bank info */}
                                    {isBuy && (
                                        isCreatingOrder ? (
                                            <>
                                                <View style={s.divider} />
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Bank Name</Text>
                                                    <Skeleton width={80} height={14} />
                                                </View>
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Account Number</Text>
                                                    <Skeleton width={70} height={14} />
                                                </View>
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Account Name</Text>
                                                    <Skeleton width={100} height={14} />
                                                </View>
                                            </>
                                        ) : bankName && accountNumber ? (
                                            <>
                                                <View style={s.divider} />
                                                <Row label="Bank Name" value={bankName} />
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Account Number</Text>
                                                    <View style={s.copyRow}>
                                                        <Text style={s.rowValue}>{accountNumber}</Text>
                                                        <TouchableOpacity onPress={() => handleCopy(accountNumber)}>
                                                            <Copy size={14} color={copied ? '#fff' : COLORS.accent} />
                                                        </TouchableOpacity>
                                                    </View>
                                                </View>
                                                {accountName && <Row label="Account Name" value={accountName} />}
                                            </>
                                        ) : null
                                    )}

                                    {/* Sell-specific recipient info */}
                                    {!isBuy && (
                                        isCreatingOrder ? (
                                            <>
                                                <View style={s.divider} />
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Recipient Bank</Text>
                                                    <Skeleton width={80} height={14} />
                                                </View>
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Recipient Name</Text>
                                                    <Skeleton width={100} height={14} />
                                                </View>
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Recipient Account</Text>
                                                    <Skeleton width={70} height={14} />
                                                </View>
                                            </>
                                        ) : bankName && accountNumber ? (
                                            <>
                                                <View style={s.divider} />
                                                <Row label="Recipient Bank" value={bankName} />
                                                {accountName && <Row label="Recipient Name" value={accountName} />}
                                                <View style={s.row}>
                                                    <Text style={s.rowLabel}>Recipient Account</Text>
                                                    <View style={s.copyRow}>
                                                        <Text style={s.rowValue}>{accountNumber}</Text>
                                                    </View>
                                                </View>
                                            </>
                                        ) : null
                                    )}

                                    {/* Disclaimer for buy */}
                                    {isBuy && orderData && (
                                        <>
                                            <View style={s.divider} />
                                            <Text style={s.disclaimer}>
                                                Please send exactly {details.fiatSymbol}{formatNumber(details.fiatAmount, 2)}. Valid for {formatTime(timeLeft)}
                                            </Text>
                                        </>
                                    )}
                                </View>

                                {/* Action button */}
                                <TouchableOpacity
                                    style={[s.primaryBtn, (isSubmitting || externalLoading || isCreatingOrder || !orderData) && s.primaryBtnDisabled]}
                                    onPress={handleStartConfirmation}
                                    disabled={isSubmitting || externalLoading || isCreatingOrder || !orderData}
                                    activeOpacity={0.8}
                                >
                                    {isSubmitting ? (
                                        <ActivityIndicator color="#000" />
                                    ) : isCreatingOrder ? (
                                        <Text style={s.primaryBtnText}>Creating order...</Text>
                                    ) : (
                                        <Text style={s.primaryBtnText}>{actionText}</Text>
                                    )}
                                </TouchableOpacity>
                            </>
                        )}

                        {/* ───── View 2: Confirming Payment ───── */}
                        {isConfirming && (
                            <View style={s.confirmWrap}>
                                {/* Icon */}
                                <View style={s.heroIcon}>
                                    <Image
                                        source={require('../../../assets/ramp.png')}
                                        style={{ width: '100%', height: '100%' }}
                                        resizeMode="cover"
                                    />
                                </View>
                                <Text style={s.confirmTitle}>
                                    {orderData?.status === "completed" ? "Payment Complete!" : "Confirming Payment"}
                                </Text>
                                <Text style={s.confirmSub}>
                                    {orderData?.status === "completed" 
                                        ? "Your transaction has been completed successfully."
                                        : "Please do not close or cancel this page"}
                                </Text>

                                {/* Stepper */}
                                <View style={s.stepper}>
                                    {/* Vertical line */}
                                    <View style={s.stepperLine} />

                                    {/* Step 1 */}
                                    <View style={s.stepRow}>
                                        <View style={s.stepCircle}>
                                            {progressStep >= 1 ? (
                                                <View style={s.stepDone}>
                                                    <CheckCircle2 size={22} color="#000" />
                                                </View>
                                            ) : (
                                                <Circle size={28} color="#4b5563" />
                                            )}
                                        </View>
                                        <Text style={[s.stepLabel, progressStep >= 1 && s.stepLabelDone]}>
                                            Processing Payment
                                        </Text>
                                    </View>

                                    {/* Step 2 */}
                                    <View style={[s.stepRow, { marginBottom: 0 }]}>
                                        <View style={s.stepCircle}>
                                            {progressStep >= 2 ? (
                                                <View style={s.stepDone}>
                                                    <CheckCircle2 size={22} color="#000" />
                                                </View>
                                            ) : (
                                                <Circle size={28} color="#4b5563" />
                                            )}
                                        </View>
                                        <Text style={[s.stepLabel, progressStep >= 2 && s.stepLabelDone]}>
                                            Payment Confirmed
                                        </Text>
                                    </View>
                                </View>

                                {orderError ? (
                                    <View style={s.errorBox}>
                                        <Text style={s.errorText}>{orderError}</Text>
                                    </View>
                                ) : null}

                                {/* finish */}
                                <TouchableOpacity
                                    style={[s.primaryBtn, progressStep < 2 && orderData?.status !== "completed" && s.primaryBtnDisabled]}
                                    onPress={handleFinish}
                                    disabled={progressStep < 2 && orderData?.status !== "completed"}
                                    activeOpacity={0.8}
                                >
                                    <Text style={[s.primaryBtnText, progressStep < 2 && orderData?.status !== "completed" && { color: 'rgba(0,0,0,0.4)' }]}>
                                        Finish
                                    </Text>
                                </TouchableOpacity>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
};

/* ─── Helper Row ─── */
const Row = ({ label, value }: { label: string; value: string }) => (
    <View style={s.row}>
        <Text style={s.rowLabel}>{label}</Text>
        <Text style={s.rowValue}>{value}</Text>
    </View>
);

/* ─── Styles ─── */
const s = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#1C1C1E',
        borderTopLeftRadius: 28,
        borderTopRightRadius: 28,
        paddingHorizontal: 20,
        paddingBottom: 40,
        maxHeight: '92%',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: 16,
        marginBottom: 12,
    },
    title: { color: '#fff', fontSize: 18, fontWeight: '600' },
    closeBtn: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#2C2C2E',
        alignItems: 'center',
        justifyContent: 'center',
    },
    heroWrap: { alignItems: 'center', marginBottom: 16 },
    heroIcon: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(199,239,107,0.2)',
        overflow: 'hidden',
        marginBottom: 12,
    },
    heroLabel: { color: '#9ca3af', fontSize: 13, marginBottom: 4 },
    heroAmount: { color: COLORS.accent, fontSize: 22, fontWeight: '700' },
    errorBox: {
        backgroundColor: 'rgba(248,113,113,0.1)',
        borderRadius: 8,
        padding: 12,
        marginBottom: 12,
    },
    errorText: {
        color: '#f87171',
        fontSize: 13,
        textAlign: 'center',
    },

    card: {
        backgroundColor: '#2C2C2E',
        borderRadius: 16,
        padding: 16,
        marginBottom: 20,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 14,
    },
    rowLabel: { color: '#9ca3af', fontSize: 13 },
    rowValue: { color: '#fff', fontSize: 13, fontWeight: '500' },
    copyRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    divider: { height: 1, backgroundColor: '#3a3a3c', marginVertical: 6 },
    disclaimer: {
        color: '#9ca3af',
        fontSize: 11,
        textAlign: 'center',
        marginTop: 4,
    },

    primaryBtn: {
        backgroundColor: COLORS.accent,
        borderRadius: 14,
        paddingVertical: 14,
        alignItems: 'center',
        marginBottom: 16,
    },
    primaryBtnDisabled: { opacity: 0.5 },
    primaryBtnText: { color: '#000', fontSize: 17, fontWeight: '600' },

    // Confirming view
    confirmWrap: { alignItems: 'center', paddingTop: 32 },
    confirmTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginTop: 16, marginBottom: 4 },
    confirmSub: { color: '#9ca3af', fontSize: 13, marginBottom: 32 },

    stepper: { width: '70%', marginBottom: 32, position: 'relative' },
    stepperLine: {
        position: 'absolute',
        left: 13,
        top: 14,
        width: 2,
        height: 56,
        backgroundColor: '#3a3a3c',
    },
    stepRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        marginBottom: 32,
        zIndex: 1,
    },
    stepCircle: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
    stepDone: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: COLORS.accent,
        alignItems: 'center',
        justifyContent: 'center',
    },
    stepLabel: { color: '#6b7280', fontSize: 14, fontWeight: '500' },
    stepLabelDone: { color: COLORS.accent },
});
