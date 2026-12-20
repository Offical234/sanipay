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
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card, Badge } from '../../src/components/ui/Card';
import { Colors } from '../../src/theme/colors';
import {
  useTransactionsStore,
  Transaction,
} from '../../src/stores/transactionsStore';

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
            onPress={() => setSelectedTx(item)}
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
        onRequestClose={() => setSelectedTx(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Transaction Details</Text>
              <TouchableOpacity onPress={() => setSelectedTx(null)}>
                <Ionicons name="close" size={24} color={Colors.textLightSecondary} />
              </TouchableOpacity>
            </View>

            {selectedTx && (
              <View style={styles.modalBody}>
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount</Text>
                  <Text style={styles.detailAmount}>{selectedTx.amountFormatted}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Status</Text>
                  <Badge
                    label={selectedTx.status}
                    variant={getStatusBadgeVariant(selectedTx.status)}
                  />
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Type</Text>
                  <Text style={styles.detailValue}>{selectedTx.type}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Description</Text>
                  <Text style={[styles.detailValue, { flex: 1, textAlign: 'right' }]}>
                    {selectedTx.description || 'N/A'}
                  </Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Reference</Text>
                  <Text style={styles.detailRef}>{selectedTx.reference}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>
                    {new Date(selectedTx.createdAt).toLocaleString('en-NG')}
                  </Text>
                </View>
              </View>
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
});
