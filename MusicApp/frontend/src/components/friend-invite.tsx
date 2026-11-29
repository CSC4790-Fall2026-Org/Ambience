import { useCallback, useState } from 'react';
import {
  ActivityIndicator, Alert, Image, Pressable, Share,
  StyleSheet, Switch, Text, TextInput, View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { addFriend, getFeed, getMe, setSharing, type Friend } from '../lib/social';

//invite friends page, shows your invite code and lets you add friends by their code
export function FriendInvite({ onFriendAdded }: { onFriendAdded?: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [sharing, setSharingState] = useState(true);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const me = await getMe();
      setCode(me.inviteCode);
      setSharingState(me.shareActivity);
      const feed = await getFeed();
      setFriends(feed.friends);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const onAdd = async () => {
    if (!input.trim()) return;
    setBusy(true);
    try {
      const { friend } = await addFriend(input);
      setInput('');
      await load();
      onFriendAdded?.();
      Alert.alert('Friend added', `You're now connected with ${friend.displayName}.`);
    } catch (e: any) {
      Alert.alert('Could not add friend', e.message);
    } finally {
      setBusy(false);
    }
  };

  const onToggle = async (value: boolean) => {
    setSharingState(value);
    try {
      await setSharing(value);
    } catch (e: any) {
      setSharingState(!value);
      Alert.alert('Could not update sharing', e.message);
    }
  };

  const onShare = () =>
    Share.share({ message: `Add me on Ambience! My invite code is ${code}` });

  if (error) return <Text style={styles.note}>{error}</Text>;
  if (!code) return <ActivityIndicator color="#9267DC" style={{ margin: 24 }} />;

  return (
    <View style={styles.card}>
      <Text style={styles.label}>Your invite code</Text>
      <Text selectable style={styles.code}>{code}</Text>
      <Pressable style={styles.button} onPress={onShare}>
        <Text style={styles.buttonText}>Share my code</Text>
      </Pressable>

      <View style={styles.row}>
        <Text style={styles.rowText}>Share what I'm listening to</Text>
        <Switch value={sharing} onValueChange={onToggle} trackColor={{ true: '#9267DC' }} />
      </View>

      <Text style={styles.label}>Add a friend</Text>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={(t) => setInput(t.toUpperCase())}
          placeholder="Enter their code"
          placeholderTextColor="#C9ADF5"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={16}
        />
        <Pressable style={[styles.button, styles.addButton, busy && { opacity: 0.6 }]} onPress={onAdd} disabled={busy}>
          <Text style={styles.buttonText}>Add</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { 
    margin: 24, padding: 20, borderRadius: 16, backgroundColor: '#E7E6FF', gap: 12 
  },
  label: { 
    fontWeight: '400',
    fontFamily: 'Intel One Mono', fontSize: 14, color: '#9267DC' 
  },
  code: { 
    fontFamily: 'Intel One Mono', fontSize: 32, letterSpacing: 4, color: '#4491E9' 
  },
  button: { 
    fontFamily: 'Intel One Mono', height: 44, borderRadius: 12, backgroundColor: '#9463DC', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 
  },
  addButton: { 
    fontFamily: 'Intel One Mono', marginLeft: 8 
  },
  buttonText: { 
    color: '#fff', fontFamily: 'Intel One Mono', fontSize: 15, fontWeight: '400' 
  },
  row: { 
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' 
  },
  rowText: { 
     fontSize: 14, color: '#494064', flex: 1, paddingRight: 12 
  },
  input: { 
    fontFamily: 'Intel One Mono', flex: 1, height: 44, borderWidth: 1.5, borderColor: '#9860FF', borderRadius: 12, paddingHorizontal: 12, backgroundColor: '#F0EDFF', color: '#6E43B5' 
  },
  friendRow: { 
    flexDirection: 'row', alignItems: 'center', gap: 12 
  },
  avatar: { 
    width: 36, height: 36, borderRadius: 18 
  },
  avatarFallback: { 
    backgroundColor: '#DCE6FF', alignItems: 'center', justifyContent: 'center' 
  },
  avatarText: { 
    fontSize: 13, fontWeight: '700', color: '#1A1A1A' 
  },
  friendName: { 
    fontFamily: 'Intel One Mono', fontWeight: '700', fontSize: 15, color: '#1A1A1A' 
  },
  note: { 
    margin: 24, color: '#4491E9', fontFamily: 'Intel One Mono',
  },
});