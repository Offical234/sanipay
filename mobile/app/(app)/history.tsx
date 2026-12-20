import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  Platform,
  ScrollView,
  Share,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card, Badge } from '../../src/components/ui/Card';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';
import {
  useTransactionsStore,
  Transaction,
} from '../../src/stores/transactionsStore';

interface DigitalReceipt {
  receiptNumber: string;
  transactionId: string;
  status: string;
  type: string;
  faceValueFormatted?: string;
  feeFormatted?: string;
  discountFormatted?: string;
  totalPaidFormatted?: string;
  createdAt: string;
  verificationSeal?: string;
  serviceDetails?: {
    category?: string;
    network?: string;
    recipientPhone?: string;
    planName?: string;
    validity?: string;
    discoName?: string;
    meterNumber?: string;
    meterType?: string;
    customerName?: string;
    token?: string;
    units?: string;
    providerName?: string;
    smartcardNumber?: string;
    packageName?: string;
    renewalMonths?: number;
    gateway?: string;
    channel?: string;
  };
}

const FILTERS = ['ALL', 'AIRTIME', 'DATA', 'TRANSFER', 'ELECTRICITY', 'CABLE'];

export default function HistoryScreen() {
  const {
    transactions,
    isLoading,
    hasMore,
    fetchTransactions,
  } = useTransactionsStore();

  const [activeFilter, setActiveFilter] = useState('ALL');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [receipt, setReceipt] = useState<DigitalReceipt | null>(null);
  const [loadingReceipt, setLoadingReceipt] = useState(false);

  const handleSelectTx = async (tx: Transaction) => {
    setSelectedTx(tx);
    setReceipt(null);
    setLoadingReceipt(true);
    try {
      const detail = await api.get<DigitalReceipt>(
        `${Endpoints.transactions}/${encodeURIComponent(tx.id || tx.reference)}`,
      );
      setReceipt(detail);
    } catch {
      // Fall back to summary fields in selectedTx
    } finally {
      setLoadingReceipt(false);
    }
  };

  const handleShareReceipt = async () => {
    if (!selectedTx) return;
    const sd = receipt?.serviceDetails;
    const lines = [
      'SaniPay Digital Receipt',
      `Amount: ${receipt?.totalPaidFormatted || selectedTx.amountFormatted}`,
      `Status: ${receipt?.status || selectedTx.status}`,
      `Type: ${receipt?.type || selectedTx.type}`,
      `Reference: ${receipt?.receiptNumber || selectedTx.reference}`,
      `Date: ${new Date(receipt?.createdAt || selectedTx.createdAt).toLocaleString('en-NG')}`,
    ];
    if (sd?.token) lines.push(`Electricity Token: ${sd.token}`);
    if (sd?.units) lines.push(`Units: ${sd.units}`);
    if (sd?.meterNumber) lines.push(`Meter: ${sd.meterNumber}`);
    if (sd?.smartcardNumber) lines.push(`Smartcard/IUC: ${sd.smartcardNumber}`);
    if (sd?.recipientPhone) lines.push(`Phone: ${sd.recipientPhone}`);
    if (receipt?.verificationSeal) lines.push(`Seal: ${receipt.verificationSeal}`);
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      // User cancelled share
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTransactions(true);
    }, [fetchTransactions]),
  );

  const filteredTransactions = transactions.filter((tx) => {
    if (activeFilter === 'ALL') return true;
    const typeUpper = (tx.type || '').toUpperCase();
    return typeUpper.includes(activeFilter);
  });

  const getTxIcon = (type: string) => {
    const t = type.toUpperCase();
    if (t.includes('AIRTIME')) return 'call-outline';
    if (t.includes('DATA')) return 'wifi-outline';
    if (t.includes('ELECTRIC')) return 'flash-outline';
    if (t.includes('CABLE')) return 'tv-outline';
    if (t.includes('TRANSFER')) return 'paper-plane-outline';
    return 'card-outline';
  };

  const getStatusBadgeVariant = (status: string) => {
    const s = status.toUpperCase();
    if (s === 'SUCCESS' || s === 'COMPLETED' || s === 'SUCCESSFUL') return 'success';
    if (s === 'PENDING' || s === 'PROCESSING') return 'warning';
    return 'danger';
  };

  return (
    <ScreenWrapper title="Transaction History">
      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={(item) => item}
          renderItem={({ item }) => {
            const isActive = activeFilter === item;
            return (
              <TouchableOpacity
                style={[styles.filterChip, isActive && styles.filterChipActive]}
                onPress={() => setActiveFilter(item)}
              >
                <Text
                  style={[styles.filterChipText, isActive && styles.filterChipTextActive]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
        />
      </View>

      {/* Transaction List */}
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id || item.reference}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && transactions.length === 0}
            onRefresh={() => fetchTransactions(true)}
            tintColor={Colors.primary}
          />
        }
        onEndReached={() => {
          if (hasMore && !isLoading) {
            fetchTransactions(false);
          }
        }}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          isLoading && transactions.length > 0 ? (
            <ActivityIndicator style={{ marginVertical: 20 }} color={Colors.primary} />
          ) : undefined
        }
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={54} color={Colors.textLightSecondary + '60'} />
              <Text style={styles.emptyTitle}>No Transactions Yet</Text>
              <Text style={styles.emptySubtitle}>
                Your recharge, transfers, and bill payment history will appear here.
              </Text>
            </View>
          ) : undefined
        }
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleSelectTx(item)}
          >
            <Card style={styles.txCard}>
              <View style={styles.txIconBox}>
                <Ionicons name={getTxIcon(item.type) as any} size={20} color={Colors.primary} />
              </View>

              <View style={styles.txDetails}>
                <Text style={styles.txDesc} numberOfLines={1}>
                  {item.description || item.type}
                </Text>
                <Text style={styles.txDate}>
                  {new Date(item.createdAt).toLocaleDateString('en-NG', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </Text>
              </View>

              <View style={styles.txRight}>
                <Text style={styles.txAmount}>{item.amountFormatted}</Text>
                <Badge
                  label={item.status}
                  variant={getStatusBadgeVariant(item.status)}
                />
              </View>
            </Card>
          </TouchableOpacity>
        )}
      />

      {/* Transaction Details Modal */}
      <Modal
        visible={!!selectedTx}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setSelectedTx(null);
          setReceipt(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Transaction Receipt</Text>
              <TouchableOpacity
                onPress={() => {
                  setSelectedTx(null);
                  setReceipt(null);
                }}
              >
                <Ionicons name="close" size={24} color={Colors.textLightSecondary} />
              </TouchableOpacity>
            </View>

            {selectedTx && (
              <ScrollView style={{ maxHeight: 460 }} showsVerticalScrollIndicator={false}>
                <View style={styles.modalBody}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Amount</Text>
                    <Text style={styles.detailAmount}>
                      {receipt?.totalPaidFormatted || selectedTx.amountFormatted}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Status</Text>
                    <Badge
                      label={receipt?.status || selectedTx.status}
                      variant={getStatusBadgeVariant(receipt?.status || selectedTx.status)}
                    />
                  </View>

                  {loadingReceipt && (
                    <ActivityIndicator size="small" color={Colors.primary} />
                  )}

                  {receipt?.serviceDetails?.token && (
                    <View style={styles.tokenBox}>
                      <Text style={styles.tokenLabel}>PREPAID METER TOKEN</Text>
                      <Text style={styles.tokenValue} selectable>
                        {receipt.serviceDetails.token}
                      </Text>
                      {receipt.serviceDetails.units ? (
                        <Text style={styles.tokenUnits}>
                          Units: {receipt.serviceDetails.units}
                        </Text>
                      ) : null}
                    </View>
                  )}

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Type</Text>
                    <Text style={styles.detailValue}>{receipt?.type || selectedTx.type}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Description</Text>
                    <Text style={[styles.detailValue, { flex: 1, textAlign: 'right' }]}>
                      {selectedTx.description || 'N/A'}
                    </Text>
                  </View>

                  {receipt?.serviceDetails?.recipientPhone && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Recipient</Text>
                      <Text style={styles.detailValue}>
                        {receipt.serviceDetails.recipientPhone}
                      </Text>
                    </View>
                  )}

                  {receipt?.serviceDetails?.meterNumber && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Meter</Text>
                      <Text style={styles.detailValue}>
                        {receipt.serviceDetails.meterNumber} ({receipt.serviceDetails.meterType})
                      </Text>
                    </View>
                  )}

                  {receipt?.serviceDetails?.smartcardNumber && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Smartcard / IUC</Text>
                      <Text style={styles.detailValue}>
                        {receipt.serviceDetails.smartcardNumber}
                      </Text>
                    </View>
                  )}

                  {receipt?.feeFormatted && receipt.feeFormatted !== '₦0.00' && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Fee</Text>
                      <Text style={styles.detailValue}>{receipt.feeFormatted}</Text>
                    </View>
                  )}

                  {receipt?.discountFormatted && receipt.discountFormatted !== '₦0.00' && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Discount</Text>
                      <Text style={[styles.detailValue, { color: Colors.success }]}>
                        -{receipt.discountFormatted}
                      </Text>
                    </View>
                  )}

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Reference</Text>
                    <Text style={styles.detailRef} selectable>
                      {receipt?.receiptNumber || selectedTx.reference}
                    </Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Date</Text>
                    <Text style={styles.detailValue}>
                      {new Date(receipt?.createdAt || selectedTx.createdAt).toLocaleString('en-NG')}
                    </Text>
                  </View>

                  {receipt?.verificationSeal && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Verification Seal</Text>
                      <Text style={styles.detailRef}>{receipt.verificationSeal}</Text>
                    </View>
                  )}

                  <Button
                    title="Share Receipt"
                    variant="outline"
                    onPress={handleShareReceipt}
                    style={{ marginTop: 8 }}
                  />
                </View>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  filterContainer: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.darkSurface,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textLightSecondary,
  },
  filterChipTextActive: {
    color: Colors.black,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  txCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    marginBottom: 10,
  },
  txIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  txDetails: {
    flex: 1,
  },
  txDesc: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textLightPrimary,
    marginBottom: 4,
  },
  txDate: {
    fontSize: 12,
    color: Colors.textLightSecondary,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  txAmount: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textLightPrimary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textLightPrimary,
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: Colors.textLightSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: Colors.darkSurface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textLightPrimary,
  },
  modalBody: {
    gap: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 13,
    color: Colors.textLightSecondary,
  },
  detailAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.primary,
  },
  detailValue: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textLightPrimary,
  },
  detailRef: {
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    color: Colors.textLightSecondary,
  },
  tokenBox: {
    backgroundColor: Colors.primary + '15',
    borderWidth: 1,
    borderColor: Colors.primary + '40',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 4,
  },
  tokenLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 1,
  },
  tokenValue: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textLightPrimary,
    letterSpacing: 1.5,
  },
  tokenUnits: {
    fontSize: 12,
    color: Colors.textLightSecondary,
    fontWeight: '600',
  },
});
