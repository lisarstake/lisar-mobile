/**
 * EarningsBreakdownDrawer – React Native version
 * Shows daily / weekly / monthly projections with a visual breakdown.
 */
import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
} from 'react-native';
import Svg, { Circle as SvgCircle } from 'react-native-svg';
import { COLORS } from '../../theme/colors';

interface EarningsBreakdownDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    balance: number;
    apyPercent: string | number;
    displayCurrency: 'USD' | 'NGN';
    displayFiatSymbol: string;
    isEarningsProvided?: boolean;
    actualEarnings?: number;
    cardType?: 'savings' | 'staking';
}

export const EarningsBreakdownDrawer: React.FC<EarningsBreakdownDrawerProps> = ({
    isOpen,
    onClose,
    balance,
    apyPercent,
    displayCurrency,
    displayFiatSymbol,
    isEarningsProvided,
    actualEarnings,
    cardType,
}) => {
    const apy = typeof apyPercent === 'string' ? parseFloat(apyPercent) : apyPercent;
    const yearly = !isNaN(apy) && apy > 0 ? balance * (apy / 100) : 0;
    const monthly = yearly / 12;
    const weekly = yearly / 52;
    const daily = yearly / 365;

    const totalAmount =
        isEarningsProvided && actualEarnings !== undefined ? actualEarnings : yearly;

    const formatValue = (val: number) =>
        val.toLocaleString(undefined, {
            minimumFractionDigits: displayCurrency === 'NGN' ? 2 : 3,
            maximumFractionDigits: displayCurrency === 'NGN' ? 2 : 3,
        });

    const accent = cardType === 'staking' ? COLORS.accent : '#86B3F7';
    const r = 36;
    const c = 2 * Math.PI * r;

    return (
        <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
            <TouchableOpacity style={s.overlay} activeOpacity={1} onPress={onClose}>
                <View style={s.sheet} onStartShouldSetResponder={() => true}>
                    <Text style={s.drawerTitle}>Earnings Breakdown</Text>

                    {/* Donut chart */}
                    <View style={s.chartWrap}>
                        <View style={s.svgWrap}>
                            <Svg viewBox="0 0 100 100" width={200} height={200}>
                                {/* Background ring */}
                                <SvgCircle
                                    cx="50" cy="50" r={r}
                                    fill="none" stroke="#222" strokeWidth={14}
                                />
                                {/* Monthly segment */}
                                <SvgCircle
                                    cx="50" cy="50" r={r}
                                    fill="none"
                                    stroke={accent}
                                    strokeWidth={14}
                                    strokeDasharray={`${c * 0.45} ${c}`}
                                    strokeLinecap="round"
                                    opacity={1}
                                    rotation={-90}
                                    origin="50,50"
                                />
                                {/* Weekly segment */}
                                <SvgCircle
                                    cx="50" cy="50" r={r}
                                    fill="none"
                                    stroke={accent}
                                    strokeWidth={14}
                                    strokeDasharray={`${c * 0.25} ${c}`}
                                    strokeLinecap="round"
                                    opacity={0.6}
                                    rotation={80}
                                    origin="50,50"
                                />
                                {/* Daily segment */}
                                <SvgCircle
                                    cx="50" cy="50" r={r}
                                    fill="none"
                                    stroke={accent}
                                    strokeWidth={14}
                                    strokeDasharray={`${c * 0.10} ${c}`}
                                    strokeLinecap="round"
                                    opacity={0.3}
                                    rotation={180}
                                    origin="50,50"
                                />
                            </Svg>

                            {/* Center text */}
                            <View style={s.centerText}>
                                <Text style={s.centerLabel}>Total</Text>
                                <Text style={s.centerValue}>
                                    {displayFiatSymbol}{formatValue(totalAmount)}
                                </Text>
                            </View>
                        </View>
                    </View>

                    {/* Bottom breakdown */}
                    <View style={s.breakdownRow}>
                        <BreakdownItem
                            label="Daily"
                            value={`${displayFiatSymbol}${formatValue(daily)}`}
                            accent={accent}
                            barWidth="15%"
                            opacity={0.3}
                        />
                        <BreakdownItem
                            label="Weekly"
                            value={`${displayFiatSymbol}${formatValue(weekly)}`}
                            accent={accent}
                            barWidth="45%"
                            opacity={0.6}
                        />
                        <BreakdownItem
                            label="Monthly"
                            value={`${displayFiatSymbol}${formatValue(monthly)}`}
                            accent={accent}
                            barWidth="100%"
                            opacity={1}
                        />
                    </View>

                    <TouchableOpacity style={s.closeButton} onPress={onClose}>
                        <Text style={s.closeBtnText}>Close</Text>
                    </TouchableOpacity>
                </View>
            </TouchableOpacity>
        </Modal>
    );
};

/* ─── helper ─── */
const BreakdownItem = ({
    label,
    value,
    accent,
    barWidth,
    opacity,
}: {
    label: string;
    value: string;
    accent: string;
    barWidth: string;
    opacity: number;
}) => (
    <View style={bd.col}>
        <Text style={bd.label}>{label}</Text>
        <Text style={bd.value} numberOfLines={1}>{value}</Text>
        <View style={bd.barTrack}>
            <View style={[bd.barFill, { width: barWidth as any, backgroundColor: accent, opacity }]} />
        </View>
    </View>
);

const bd = StyleSheet.create({
    col: { flex: 1 },
    label: { color: '#9ca3af', fontSize: 11, fontWeight: '500', marginBottom: 2 },
    value: { color: '#fff', fontSize: 14, fontWeight: '600', marginBottom: 6 },
    barTrack: { height: 5, backgroundColor: '#2a2a2a', borderRadius: 3, overflow: 'hidden' },
    barFill: { height: '100%', borderRadius: 3 },
});

/* ─── main styles ─── */
const s = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'flex-end',
    },
    sheet: {
        backgroundColor: '#121212',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        paddingHorizontal: 24,
        paddingTop: 20,
        paddingBottom: 36,
    },
    drawerTitle: {
        color: 'rgba(255,255,255,0.9)',
        fontSize: 17,
        fontWeight: '600',
        textAlign: 'center',
        marginBottom: 8,
    },
    chartWrap: { alignItems: 'center', marginBottom: 8 },
    svgWrap: { width: 200, height: 200, position: 'relative' },
    centerText: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        justifyContent: 'center',
        alignItems: 'center',
    },
    centerLabel: {
        color: '#9ca3af',
        fontSize: 11,
        fontWeight: '500',
        textTransform: 'uppercase',
        letterSpacing: 1.2,
        marginBottom: 2,
    },
    centerValue: { color: '#fff', fontSize: 18, fontWeight: '600' },

    breakdownRow: {
        flexDirection: 'row',
        gap: 16,
        paddingHorizontal: 4,
        marginTop: 4,
        marginBottom: 20,
    },

    closeButton: {
        backgroundColor: COLORS.accent,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
    },
    closeBtnText: { color: '#000', fontSize: 16, fontWeight: '600' },
});
