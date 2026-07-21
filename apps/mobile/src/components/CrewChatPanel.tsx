/**
 * CrewChatPanel — the shared crew-chat surface: message list + composer + keyboard
 * handling. Used by BOTH the standalone crew chat (Crews tab → crew page) and the
 * "Crew chat" tab inside the quest detail, so the two behave identically and can't
 * drift apart. The caller passes a `crewId`; messages come from the shared chat
 * store (src/data/chatStore.tsx) so both entry points read/write the same thread.
 *
 * Keyboard: KeyboardAvoidingView (iOS padding). The composer's safe-area bottom
 * padding is dropped while the keyboard is open, so the input sits directly above
 * the keyboard with no gap; it returns when the keyboard closes.
 */
import { Feather } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatMsg } from '@/data/crews';
import { useChat } from '@/data/chatStore';
import { nw } from '@/theme/natureWarm';

export function CrewChatPanel({
  crewId,
  placeholder,
  keyboardVerticalOffset = 0,
}: {
  crewId: string;
  placeholder: string;
  keyboardVerticalOffset?: number;
}) {
  const insets = useSafeAreaInsets();
  const { messagesFor, send: sendToStore } = useChat();
  const messages = messagesFor(crewId);
  const [kbVisible, setKbVisible] = useState(false);
  const [draft, setDraft] = useState('');
  const scrollRef = useRef<ScrollView>(null);
  const canSend = draft.trim().length > 0;

  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const s = Keyboard.addListener(showEvt, () => setKbVisible(true));
    const h = Keyboard.addListener(hideEvt, () => setKbVisible(false));
    return () => {
      s.remove();
      h.remove();
    };
  }, []);

  const send = () => {
    if (!canSend) return; // empty messages blocked here and in the store
    sendToStore(crewId, draft);
    setDraft('');
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={keyboardVerticalOffset}>
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.messages}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}>
        {messages.map((m) => (
          <Bubble key={m.id} msg={m} />
        ))}
      </ScrollView>

      {/* composer — safe-area padding only while the keyboard is hidden */}
      <View style={[styles.composer, { paddingBottom: kbVisible ? 10 : insets.bottom + 10 }]}>
        <View style={styles.inputWrap}>
          <TextInput
            style={styles.input}
            placeholder={placeholder}
            placeholderTextColor={nw.color.sage}
            value={draft}
            onChangeText={setDraft}
            multiline
            onSubmitEditing={send}
            returnKeyType="send"
            blurOnSubmit={false}
          />
          <Pressable style={[styles.send, !canSend && styles.sendOff]} onPress={send} disabled={!canSend}>
            <Feather name="arrow-up" size={18} color={nw.color.emberInk} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ msg }: { msg: ChatMsg }) {
  if (msg.system) {
    return (
      <View style={styles.systemWrap}>
        <Text style={styles.systemTxt}>{msg.text}</Text>
        <Text style={styles.systemAt}>{msg.at}</Text>
      </View>
    );
  }
  if (msg.you) {
    return (
      <View style={styles.rowRight}>
        <View style={[styles.bubble, styles.bubbleYou]}>
          <Text style={styles.bubbleTxtYou}>{msg.text}</Text>
        </View>
        <Text style={styles.atRight}>{msg.at}</Text>
      </View>
    );
  }
  return (
    <View style={styles.rowLeft}>
      <View style={styles.avatar}>
        <Text style={styles.avatarTxt}>{msg.initials}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.author}>{msg.name}</Text>
        <View style={[styles.bubble, styles.bubbleThem]}>
          <Text style={styles.bubbleTxt}>{msg.text}</Text>
        </View>
        <Text style={styles.atLeft}>{msg.at}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  messages: { padding: 18, gap: 4, paddingBottom: 8 },

  systemWrap: { alignItems: 'center', marginVertical: 10, paddingHorizontal: 20 },
  systemTxt: {
    fontFamily: nw.font.body,
    fontSize: 12.5,
    color: nw.color.creamDim,
    textAlign: 'center',
    backgroundColor: nw.color.surface,
    borderRadius: nw.radius.tile,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    paddingHorizontal: 14,
    paddingVertical: 9,
    overflow: 'hidden',
  },
  systemAt: { fontFamily: nw.font.body, fontSize: 10, color: nw.color.sage, marginTop: 5 },

  rowLeft: { flexDirection: 'row', gap: 10, marginTop: 12, maxWidth: '86%' },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: nw.color.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  avatarTxt: { fontFamily: nw.font.bodyBold, fontSize: 11, color: nw.color.cream },
  author: { fontFamily: nw.font.bodyMed, fontSize: 11.5, color: nw.color.sage, marginBottom: 4, marginLeft: 2 },

  rowRight: { alignSelf: 'flex-end', alignItems: 'flex-end', marginTop: 12, maxWidth: '86%' },

  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleThem: { backgroundColor: nw.color.surface, borderTopLeftRadius: 6, alignSelf: 'flex-start' },
  bubbleYou: { backgroundColor: nw.color.ember, borderTopRightRadius: 6 },
  bubbleTxt: { fontFamily: nw.font.body, fontSize: 14.5, lineHeight: 20, color: nw.color.cream },
  bubbleTxtYou: { fontFamily: nw.font.bodyMed, fontSize: 14.5, lineHeight: 20, color: nw.color.emberInk },
  atLeft: { fontFamily: nw.font.body, fontSize: 10, color: nw.color.sage, marginTop: 4, marginLeft: 2 },
  atRight: { fontFamily: nw.font.body, fontSize: 10, color: nw.color.sage, marginTop: 4, marginRight: 2 },

  composer: {
    paddingHorizontal: 14,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: nw.color.line,
    backgroundColor: nw.color.base,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    backgroundColor: nw.color.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: nw.color.line,
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
  },
  input: {
    flex: 1,
    fontFamily: nw.font.body,
    fontSize: 15,
    color: nw.color.cream,
    maxHeight: 120,
    paddingTop: 8,
    paddingBottom: 8,
  },
  send: { width: 38, height: 38, borderRadius: 19, backgroundColor: nw.color.ember, alignItems: 'center', justifyContent: 'center' },
  sendOff: { opacity: 0.4 },
});
