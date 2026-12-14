import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, SafeAreaView, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View
} from 'react-native';
import { supabase } from './lib/supabase';

type Profile = { id: string; username: string; phone: string; coins: number };
type Room = { id: string; code: string; host_id: string; status: string; created_at: string };

export default function App() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadProfile();
      loadRooms();
      const channel = supabase.channel('football-rooms')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'football_rooms' },
          () => loadRooms())
        .subscribe();
      return () => { supabase.removeChannel(channel); };
    } else {
      setProfile(null);
      setRooms([]);
    }
  }, [session?.user?.id]);

  async function loadProfile() {
    const { data, error } = await supabase.from('profiles')
      .select('id, username, phone, coins').eq('id', session.user.id).single();
    if (error) Alert.alert('Profile', error.message);
    else setProfile(data);
  }

  async function loadRooms() {
    const { data, error } = await supabase.from('football_rooms')
      .select('*').eq('status', 'waiting').order('created_at', { ascending: false }).limit(20);
    if (error) Alert.alert('Rooms', error.message);
    else setRooms(data ?? []);
  }

  async function authenticate() {
    if (!email.trim() || !password) return Alert.alert('Missing details', 'Enter your email and password.');
    if (mode === 'signup' && (!username.trim() || !phone.trim())) {
      return Alert.alert('Missing details', 'Enter a username and phone number.');
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { username: username.trim(), phone: phone.trim() } }
        });
        if (error) throw error;
        if (!data.session) Alert.alert('Check your email', 'Confirm your email address, then sign in.');
        else Alert.alert('Welcome', 'Your account was created.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(), password
        });
        if (error) throw error;
      }
    } catch (e: any) {
      Alert.alert('Account error', e.message ?? 'Something went wrong.');
    } finally { setBusy(false); }
  }

  async function createRoom() {
    if (!session?.user) return;
    setBusy(true);
    try {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      const { error } = await supabase.from('football_rooms').insert({
        code, host_id: session.user.id, status: 'waiting', game_mode: 'penalty_duel'
      });
      if (error) throw error;
      Alert.alert('Room created', `Share this room code: ${code}`);
      await loadRooms();
    } catch (e: any) { Alert.alert('Could not create room', e.message); }
    finally { setBusy(false); }
  }

  async function joinRoom(room: Room) {
    Alert.alert('Room selected', `Room ${room.code} is listed. Player joining and live match state are the next development step.`);
  }

  async function signOut() {
    await supabase.auth.signOut();
  }

  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator color={GOLD} /></SafeAreaView>;

  if (!session) return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.authWrap}>
        <Text style={styles.brand}>G-WORLD</Text>
        <Text style={styles.tagline}>PLAY. COMPETE. CONNECT.</Text>
        <Text style={styles.heading}>{mode === 'signup' ? 'Create your account' : 'Welcome back'}</Text>
        {mode === 'signup' && <>
          <Field label="Username" value={username} onChange={setUsername} placeholder="Your player name" />
          <Field label="Phone number" value={phone} onChange={setPhone} placeholder="+234..." keyboardType="phone-pad" />
        </>}
        <Field label="Email" value={email} onChange={setEmail} placeholder="you@example.com" keyboardType="email-address" />
        <Field label="Password" value={password} onChange={setPassword} placeholder="At least 8 characters" secureTextEntry />
        <GoldButton title={busy ? 'PLEASE WAIT...' : mode === 'signup' ? 'CREATE ACCOUNT' : 'SIGN IN'} onPress={authenticate} disabled={busy} />
        <TouchableOpacity onPress={() => setMode(mode === 'signup' ? 'login' : 'signup')}>
          <Text style={styles.switch}>{mode === 'signup' ? 'Already registered? Sign in' : 'New player? Create an account'}</Text>
        </TouchableOpacity>
        <Text style={styles.note}>Phone number is collected for the profile in this starter. SMS ownership verification must be added before launch.</Text>
      </ScrollView>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topRow}>
          <View><Text style={styles.brandSmall}>G-WORLD</Text><Text style={styles.tagline}>FOOTBALL ARENA</Text></View>
          <TouchableOpacity onPress={signOut}><Text style={styles.link}>SIGN OUT</Text></TouchableOpacity>
        </View>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>WELCOME TO THE ARENA</Text>
          <Text style={styles.heroTitle}>{profile?.username ?? 'Player'}</Text>
          <Text style={styles.coins}>{profile?.coins ?? 0} GC</Text>
          <Text style={styles.note}>Free demo coins · no cash value</Text>
        </View>
        <Text style={styles.section}>FOOTBALL MULTIPLAYER</Text>
        <Text style={styles.body}>Create a room and invite a friend. This first release scaffold sets up the online lobby; the playable football engine and real-time match controls are not included yet.</Text>
        <GoldButton title={busy ? 'PLEASE WAIT...' : 'CREATE MATCH ROOM'} onPress={createRoom} disabled={busy} />
        <Text style={styles.section}>OPEN ROOMS</Text>
        {rooms.length === 0 ? <Text style={styles.empty}>No open rooms yet. Create one to get started.</Text> :
          rooms.map(room => <TouchableOpacity key={room.id} style={styles.room} onPress={() => joinRoom(room)}>
            <View><Text style={styles.roomTitle}>Room {room.code}</Text><Text style={styles.note}>Penalty duel · Waiting for player</Text></View>
            <Text style={styles.link}>JOIN</Text>
          </TouchableOpacity>)}
        <GoldButton title="REFRESH ROOMS" onPress={loadRooms} secondary />
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, placeholder, secureTextEntry, keyboardType }: any) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder}
      placeholderTextColor="#82775F" secureTextEntry={secureTextEntry}
      keyboardType={keyboardType} autoCapitalize="none" style={styles.input} />
  </View>;
}

function GoldButton({ title, onPress, disabled, secondary }: any) {
  return <TouchableOpacity onPress={onPress} disabled={disabled}
    style={[styles.button, secondary && styles.buttonSecondary, disabled && { opacity: 0.5 }]}>
    <Text style={styles.buttonText}>{title}</Text>
  </TouchableOpacity>;
}

const GOLD = '#D6B15D';
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0D0D0E' },
  center: { flex: 1, backgroundColor: '#0D0D0E', alignItems: 'center', justifyContent: 'center' },
  authWrap: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  content: { padding: 20, paddingBottom: 48 },
  brand: { color: GOLD, fontSize: 38, fontWeight: '900', letterSpacing: 4, textAlign: 'center' },
  brandSmall: { color: GOLD, fontSize: 25, fontWeight: '900', letterSpacing: 3 },
  tagline: { color: '#BBA36C', fontSize: 10, letterSpacing: 3, marginTop: 5 },
  heading: { color: '#F4E9CE', fontSize: 24, fontWeight: '800', marginTop: 45, marginBottom: 22 },
  field: { marginBottom: 16 },
  label: { color: '#D7C9A8', fontSize: 12, marginBottom: 7 },
  input: { backgroundColor: '#1B1A17', color: '#FFF7E5', borderWidth: 1, borderColor: '#66552F', borderRadius: 10, padding: 14 },
  button: { backgroundColor: GOLD, borderRadius: 10, padding: 16, alignItems: 'center', marginTop: 12 },
  buttonSecondary: { backgroundColor: '#25221B', borderWidth: 1, borderColor: GOLD },
  buttonText: { color: '#17130B', fontWeight: '900', letterSpacing: 1 },
  switch: { color: GOLD, textAlign: 'center', marginTop: 22 },
  note: { color: '#968B73', fontSize: 11, marginTop: 8 },
  hero: { backgroundColor: '#211C12', borderColor: '#6E572A', borderWidth: 1, borderRadius: 18, padding: 20, marginTop: 26, marginBottom: 28 },
  eyebrow: { color: GOLD, fontSize: 10, letterSpacing: 2 },
  heroTitle: { color: '#FFF1D0', fontSize: 28, fontWeight: '900', marginTop: 8 },
  coins: { color: GOLD, fontSize: 22, fontWeight: '800', marginTop: 12 },
  section: { color: GOLD, fontSize: 13, fontWeight: '900', letterSpacing: 2, marginTop: 22, marginBottom: 10 },
  body: { color: '#C4BBA8', lineHeight: 21, marginBottom: 10 },
  empty: { color: '#A99E88', paddingVertical: 18 },
  room: { backgroundColor: '#1B1A17', borderColor: '#554626', borderWidth: 1, borderRadius: 12, padding: 15, marginVertical: 6, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roomTitle: { color: '#F3E5C4', fontWeight: '800' },
  link: { color: GOLD, fontWeight: '900', letterSpacing: 1 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
});
