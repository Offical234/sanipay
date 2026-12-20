import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ScreenWrapper } from '../../src/components/layout/ScreenWrapper';
import { Card, Badge } from '../../src/components/ui/Card';
import { Input } from '../../src/components/ui/Input';
import { Button } from '../../src/components/ui/Button';
import { Colors } from '../../src/theme/colors';
import { api } from '../../src/api/client';
import { Endpoints } from '../../src/api/endpoints';

interface TicketMessage {
  id: string;
  senderType: 'USER' | 'ADMIN';
  message: string;
  createdAt: string;
}

interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: string;
  createdAt: string;
  messages?: TicketMessage[];
}

export default function SupportScreen() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  // New ticket state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('TRANSACTION_ISSUE');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reply message in open ticket
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ items: SupportTicket[] } | SupportTicket[]>(
        Endpoints.supportTickets
      );
      if (Array.isArray(res)) {
        setTickets(res);
      } else if (res && Array.isArray(res.items)) {
        setTickets(res.items);
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchTickets();
    }, [fetchTickets]),
  );

  const handleOpenTicketDetails = async (ticket: SupportTicket) => {
    setSelectedTicket(ticket);
    try {
      const res = await api.get<SupportTicket>(`${Endpoints.supportTickets}/${ticket.id}`);
      setSelectedTicket(res);
    } catch {
      // Keep existing data
    }
  };

  const handleCreateTicket = async () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Incomplete Form', 'Please provide both subject and description.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post(Endpoints.supportTickets, {
        subject: subject.trim(),
        category,
        message: message.trim(),
      });

      setShowCreateModal(false);
      setSubject('');
      setMessage('');
      Alert.alert('Ticket Created', 'Your support ticket has been submitted. Our team will review shortly.');
      await fetchTickets();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not submit ticket.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;

    setReplying(true);
    try {
      await api.post(`${Endpoints.supportTickets}/${selectedTicket.id}/messages`, {
        message: replyText.trim(),
      });
      setReplyText('');
      const updated = await api.get<SupportTicket>(`${Endpoints.supportTickets}/${selectedTicket.id}`);
      setSelectedTicket(updated);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to send reply.');
    } finally {
      setReplying(false);
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'RESOLVED' || status === 'CLOSED') return 'success';
    if (status === 'IN_PROGRESS') return 'warning';
    return 'info';
  };

  return (
    <ScreenWrapper title="Support & Help" showBack>
      <View style={styles.headerAction}>
        <Button
          title="+ New Support Ticket"
          onPress={() => setShowCreateModal(true)}
          style={{ width: '100%' }}
        />
      </View>

      <FlatList
        data={tickets}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchTickets}
            tintColor={Colors.primary}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="chatbubbles-outline" size={54} color={Colors.textLightSecondary + '60'} />
              <Text style={styles.emptyTitle}>No Support Tickets</Text>
              <Text style={styles.emptySubtitle}>
                Have an inquiry or issue with a transaction? Create a ticket and we will assist you.
              </Text>
            </View>
          ) : undefined
        }
        renderItem={({ item }) => (
          <TouchableOpacity activeOpacity={0.7} onPress={() => handleOpenTicketDetails(item)}>
            <Card style={styles.ticketCard}>
              <View style={styles.ticketHeader}>
                <Text style={styles.ticketSubject} numberOfLines={1}>
                  {item.subject}
                </Text>
                <Badge label={item.status} variant={getStatusBadge(item.status) as any} />
              </View>

              <Text style={styles.ticketCategory}>{item.category}</Text>

              <View style={styles.ticketFooter}>
                <Text style={styles.ticketDate}>
                  {new Date(item.createdAt).toLocaleDateString('en-NG', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
                <View style={styles.viewThreadRow}>
                  <Text style={styles.viewThreadText}>View Thread</Text>
                  <Ionicons name="chevron-forward" size={14} color={Colors.primary} />
                </View>
              </View>
            </Card>
          </TouchableOpacity>
        )}
      />

      {/* Create Ticket Modal */}
      <Modal visible={showCreateModal} animationType="slide" transparent>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Open Support Ticket</Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={Colors.textLightSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <Input
                label="Subject"
                placeholder="Brief summary of your issue"
                value={subject}
                onChangeText={setSubject}
              />

              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.categoryRow}>
                {['TRANSACTION_ISSUE', 'WALLET_FUNDING', 'ACCOUNT', 'GENERAL'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[styles.categoryChip, category === cat && styles.categoryChipActive]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        category === cat && styles.categoryTextActive,
                      ]}
                    >
                      {cat.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Input
                label="Detailed Description"
                placeholder="Explain the issue with relevant references/dates"
                value={message}
                onChangeText={setMessage}
                multiline
                numberOfLines={4}
                style={{ height: 100, textAlignVertical: 'top' }}
              />

              <Button
                title={submitting ? 'Submitting...' : 'Submit Ticket'}
                onPress={handleCreateTicket}
                loading={submitting}
                disabled={submitting || !subject || !message}
                style={{ marginTop: 12 }}
              />
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Ticket Details & Thread Modal */}
      <Modal visible={!!selectedTicket} animationType="slide">
        <ScreenWrapper
          title={selectedTicket ? selectedTicket.subject : 'Support Thread'}
          showBack
          onBackPress={() => setSelectedTicket(null)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}
          >
            <FlatList
              data={selectedTicket?.messages || []}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ padding: 16, gap: 12 }}
              ListHeaderComponent={
                selectedTicket ? (
                  <View style={styles.threadHeader}>
                    <Badge
                      label={selectedTicket.status}
                      variant={getStatusBadge(selectedTicket.status) as any}
                    />
                    <Text style={styles.threadCategory}>{selectedTicket.category}</Text>
                  </View>
                ) : undefined
              }
              renderItem={({ item }) => {
                const isUser = item.senderType === 'USER';
                return (
                  <View style={[styles.messageBubble, isUser ? styles.bubbleUser : styles.bubbleAdmin]}>
                    <Text style={styles.messageSender}>{isUser ? 'You' : 'SaniPay Support'}</Text>
                    <Text style={styles.messageText}>{item.message}</Text>
                    <Text style={styles.messageTime}>
                      {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                  </View>
                );
              }}
            />

            {/* Reply Input Bar */}
            <View style={styles.replyBar}>
              <View style={{ flex: 1 }}>
                <Input
                  placeholder="Type a message..."
                  value={replyText}
                  onChangeText={setReplyText}
                  containerStyle={{ marginBottom: 0 }}
                />
              </View>
              <TouchableOpacity
                style={[styles.sendBtn, (!replyText.trim() || replying) && styles.sendBtnDisabled]}
                onPress={handleSendReply}
                disabled={!replyText.trim() || replying}
              >
                <Ionicons name="send" size={18} color={Colors.black} />
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </ScreenWrapper>
      </Modal>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  headerAction: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  ticketCard: {
    padding: 18,
    borderRadius: 16,
    marginBottom: 12,
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  ticketSubject: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: Colors.textLightPrimary,
    marginRight: 8,
  },
  ticketCategory: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
    marginBottom: 12,
  },
  ticketFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: Colors.darkBorder,
    paddingTop: 10,
  },
  ticketDate: {
    fontSize: 12,
    color: Colors.textLightSecondary,
  },
  viewThreadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewThreadText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    paddingHorizontal: 30,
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
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: Colors.darkSurface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textLightPrimary,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textLightSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  categoryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  categoryChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: Colors.darkBackground,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
  },
  categoryChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primary + '20',
  },
  categoryText: {
    fontSize: 11,
    color: Colors.textLightSecondary,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  threadHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.darkBorder,
    marginBottom: 12,
  },
  threadCategory: {
    fontSize: 13,
    color: Colors.textLightSecondary,
    fontWeight: '600',
  },
  messageBubble: {
    padding: 14,
    borderRadius: 16,
    maxWidth: '85%',
  },
  bubbleUser: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary + '25',
    borderBottomRightRadius: 4,
  },
  bubbleAdmin: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.darkSurface,
    borderWidth: 1,
    borderColor: Colors.darkBorder,
    borderBottomLeftRadius: 4,
  },
  messageSender: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 4,
  },
  messageText: {
    fontSize: 14,
    color: Colors.textLightPrimary,
    lineHeight: 19,
  },
  messageTime: {
    fontSize: 10,
    color: Colors.textLightSecondary,
    alignSelf: 'flex-end',
    marginTop: 6,
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.darkBorder,
    backgroundColor: Colors.darkSurface,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.5,
  },
});
