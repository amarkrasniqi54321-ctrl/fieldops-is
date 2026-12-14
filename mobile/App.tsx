import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ApiError, Asset, FieldOpsApi, qrAssetId, Technician, Ticket, User } from './src/api';
import { session } from './src/session';

const c = { green: '#123d2e', accent: '#206d51', pale: '#eaf3ed', ink: '#1b2923', muted: '#64746b', line: '#dce6df', white: '#fff', red: '#a53b32' };
type Screen = 'home' | 'asset' | 'ticket' | 'form' | 'scan';
const statusNames = { OPEN: 'Odprta', IN_PROGRESS: 'V obravnavi', RESOLVED: 'Zaključena' };
const priorities: Ticket['priority'][] = ['LOW', 'MEDIUM', 'HIGH'];
const priorityNames = { LOW: 'Nizka', MEDIUM: 'Srednja', HIGH: 'Visoka' };
const categories: Ticket['category'][] = ['MECHANICAL', 'ELECTRICAL', 'SOFTWARE', 'OTHER'];
const categoryNames = { MECHANICAL: 'Mehanska', ELECTRICAL: 'Električna', SOFTWARE: 'Programska', OTHER: 'Drugo' };

function Button({ label, onPress, outline = false, disabled = false }: { label: string; onPress: () => void; outline?: boolean; disabled?: boolean }) {
  return <Pressable onPress={onPress} disabled={disabled} style={[s.button, outline && s.buttonOutline, disabled && s.disabled]}><Text style={[s.buttonText, outline && s.buttonOutlineText]}>{label}</Text></Pressable>;
}
function Field({ label, value, onChange, multiline = false, secure = false, email = false }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; secure?: boolean; email?: boolean }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput style={[s.input, multiline && s.multiline]} value={value} onChangeText={onChange} multiline={multiline} secureTextEntry={secure} keyboardType={email ? 'email-address' : 'default'} autoCapitalize={email ? 'none' : 'sentences'} /></View>;
}
function Choice<T extends string>({ label, options, names, value, onChange }: { label: string; options: T[]; names: Record<T, string>; value: T; onChange: (value: T) => void }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><View style={s.choices}>{options.map(option => <Pressable key={option} onPress={() => onChange(option)} style={[s.choice, value === option && s.choiceActive]}><Text style={value === option ? s.choiceTextActive : s.choiceText}>{names[option]}</Text></Pressable>)}</View></View>;
}

function MobileApp() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [assets, setAssets] = useState<Asset[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [screen, setScreen] = useState<Screen>('home');
  const [asset, setAsset] = useState<Asset | null>(null);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [assetId, setAssetId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Ticket['priority']>('MEDIUM');
  const [category, setCategory] = useState<Ticket['category']>('OTHER');
  const [scanLocked, setScanLocked] = useState(false);
  const [uncertainAction, setUncertainAction] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const api = new FieldOpsApi(token || undefined);

  async function expire() {
    await session.clear(); setToken(null); setUser(null); setAssets([]); setTickets([]); setTechnicians([]); setEmail(''); setPassword(''); setScreen('home');
    setError('Prijava je potekla. Prijavi se znova.');
  }
  function showError(reason: unknown) {
    if (reason instanceof ApiError && reason.status === 401) { void expire(); return; }
    setError(reason instanceof Error ? reason.message : 'Prišlo je do napake. Poskusi znova.');
  }
  async function refresh(activeToken: string, role: User['role']) {
    const client = new FieldOpsApi(activeToken);
    const [allAssets, allTickets, allTechnicians] = await Promise.all([client.allAssets(), client.allTickets(), role === 'admin' ? client.allTechnicians() : Promise.resolve([])]);
    setAssets(allAssets); setTickets(allTickets); setTechnicians(allTechnicians);
  }
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const saved = await session.read();
        if (!saved) return;
        const client = new FieldOpsApi(saved);
        const profile = await client.me();
        if (!active) return;
        setToken(saved); setUser(profile);
        await refresh(saved, profile.role);
      } catch (reason) {
        if (reason instanceof ApiError && reason.status === 401) {
          await session.clear();
          if (active) setError('Prijava je potekla. Prijavi se znova.');
        } else if (active) setError(reason instanceof Error ? reason.message : 'Prišlo je do napake. Poskusi znova.');
      } finally { if (active) setBooting(false); }
    })();
    return () => { active = false; };
  }, []);

  async function login() {
    if (!email.trim() || !password) { setError('Vnesi e-poštni naslov in geslo.'); return; }
    setBusy(true); setError('');
    try {
      const result = await new FieldOpsApi().login(email, password);
      await session.save(result.accessToken);
      setToken(result.accessToken); setUser(result.user); setEmail(''); setPassword('');
      await refresh(result.accessToken, result.user.role);
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) setError('Napačen e-poštni naslov ali geslo.');
      else showError(reason);
    }
    finally { setBusy(false); }
  }
  async function logout() { await session.clear(); setToken(null); setUser(null); setAssets([]); setTickets([]); setTechnicians([]); setEmail(''); setPassword(''); setScreen('home'); setError(''); }
  async function reload() {
    if (!token) return;
    setBusy(true); setError('');
    try { await refresh(token, user!.role); } catch (reason) { showError(reason); }
    finally { setBusy(false); }
  }
  async function openAsset(input: string) {
    const id = qrAssetId(input);
    if (!id) { setAsset(null); setError('QR mora vsebovati UUID naprave. Vnesi ga ročno ali poskusi znova.'); setScreen('asset'); return; }
    setBusy(true); setError(''); setAssetId(id); setScreen('asset');
    try { setAsset(await api.asset(id)); }
    catch (reason) { setAsset(null); showError(reason); }
    finally { setBusy(false); }
  }
  function newTicket(selectedAsset: Asset) {
    setTicket(null); setAsset(selectedAsset); setAssetId(selectedAsset.id);
    setTitle(''); setDescription(''); setPriority('MEDIUM'); setCategory('OTHER'); setError(''); setUncertainAction(false); setScreen('form');
  }
  function editTicket(selected: Ticket) {
    setTicket(selected); setAssetId(selected.assetId); setTitle(selected.title); setDescription(selected.description);
    setPriority(selected.priority); setCategory(selected.category); setError(''); setUncertainAction(false); setScreen('form');
  }
  async function saveTicket() {
    if (title.trim().length < 3 || title.trim().length > 120 || description.trim().length < 10 || description.trim().length > 2000) {
      setError('Naslov naj ima 3–120 znakov, opis pa 10–2000 znakov.'); return;
    }
    setBusy(true); setError('');
    try {
      const saved = ticket
        ? await api.updateTicket(ticket.id, { title: title.trim(), description: description.trim(), priority, category })
        : await api.createTicket({ assetId, title: title.trim(), description: description.trim(), priority, category });
      setTicket(saved); setTickets(current => [saved, ...current.filter(item => item.id !== saved.id)]); setScreen('ticket');
    } catch (reason) { if (reason instanceof ApiError && reason.uncertain) setUncertainAction(true); showError(reason); }
    finally { setBusy(false); }
  }
  async function advanceStatus(next: 'IN_PROGRESS' | 'RESOLVED') {
    if (!ticket) return;
    setBusy(true); setError('');
    try { const updated = await api.changeStatus(ticket.id, next); setTicket(updated); setTickets(current => current.map(item => item.id === updated.id ? updated : item)); }
    catch (reason) { if (reason instanceof ApiError && reason.uncertain) setUncertainAction(true); showError(reason); }
    finally { setBusy(false); }
  }
  async function reloadTicket() {
    if (!ticket) return;
    setBusy(true); setError('');
    try { const updated = await api.ticket(ticket.id); setTicket(updated); setTickets(current => current.map(item => item.id === updated.id ? updated : item)); setUncertainAction(false); }
    catch (reason) { showError(reason); }
    finally { setBusy(false); }
  }
  async function assignTechnician(technicianId: string) {
    if (!ticket) return;
    setBusy(true); setError('');
    try {
      await api.assignTechnician(ticket.id, technicianId);
      setUncertainAction(true);
      const updated = await api.ticket(ticket.id);
      setTicket(updated); setTickets(current => current.map(item => item.id === updated.id ? updated : item)); setUncertainAction(false);
    } catch (reason) { if (reason instanceof ApiError && (reason.uncertain || reason.status === 409)) setUncertainAction(true); showError(reason); }
    finally { setBusy(false); }
  }
  const canEdit = ticket?.status === 'OPEN' && (user?.role === 'admin' || ticket.reporterId === user?.id);
  const canAdvance = user?.role === 'technician' && ticket?.assignedTechnicianIds.includes(user.id);

  if (booting) return <SafeAreaView style={s.center}><ActivityIndicator color={c.accent} /><Text style={s.muted}>Preverjam prijavo ...</Text></SafeAreaView>;
  if (!user || !token) return <SafeAreaView style={s.root}><StatusBar style="dark" /><ScrollView contentContainerStyle={s.login} keyboardShouldPersistTaps="handled">
    <Text style={s.brand}>FieldOps</Text><Text style={s.eyebrow}>VZDRŽEVANJE OPREME</Text><Text style={s.hero}>Prijava</Text>
    <Text style={s.subtitle}>Prijavi se s svojim FieldOps računom.</Text>
    {error ? <Text style={s.error}>{error}</Text> : null}
    <Field label="E-poštni naslov" value={email} onChange={setEmail} email />
    <Field label="Geslo" value={password} onChange={setPassword} secure />
    <Button label={busy ? 'Prijavljam ...' : 'Prijava'} onPress={() => void login()} disabled={busy} />
  </ScrollView></SafeAreaView>;

  return <SafeAreaView style={s.root}><StatusBar style="dark" /><View style={s.header}><View><Text style={s.brand}>FieldOps</Text><Text style={s.muted}>{user.displayName}</Text></View><Pressable onPress={() => void logout()}><Text style={s.link}>Odjava</Text></Pressable></View>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      {screen !== 'home' && <Pressable onPress={() => { setError(''); setUncertainAction(false); setScreen('home'); }}><Text style={s.back}>← Nazaj na pregled</Text></Pressable>}
      {error ? <Text style={s.error}>{error}</Text> : null}
      {busy && <ActivityIndicator color={c.accent} style={s.spinner} />}
      {screen === 'home' && <><Text style={s.eyebrow}>DELOVNI PROSTOR</Text><Text style={s.hero}>Pregled</Text>
        <View style={s.actions}><Button label="Skeniraj QR" onPress={() => { setScanLocked(false); setError(''); setScreen('scan'); }} /><Button label="Vnesi UUID" outline onPress={() => { setAsset(null); setAssetId(''); setError(''); setScreen('asset'); }} /></View>
        <View style={s.sectionHeader}><Text style={s.sectionTitle}>Oprema</Text><Pressable onPress={() => void reload()}><Text style={s.link}>Osveži</Text></Pressable></View>
        {assets.length === 0 && <Text style={s.muted}>Ni prikazane opreme.</Text>}
        {assets.map(item => <Pressable key={item.id} style={s.card} onPress={() => void openAsset(item.id)}><Text style={s.cardTitle}>{item.name}</Text><Text style={s.muted}>{item.inventoryCode} · {item.location}</Text></Pressable>)}
        <Text style={s.sectionTitle}>Prijave</Text>
        {tickets.length === 0 && <Text style={s.muted}>Ni prikazanih prijav.</Text>}
        {tickets.map(item => <Pressable key={item.id} style={s.card} onPress={() => { setTicket(item); setError(''); setScreen('ticket'); }}><Text style={s.cardTitle}>{item.title}</Text><Text style={s.muted}>{statusNames[item.status]} · {priorityNames[item.priority]}</Text></Pressable>)}
      </>}
      {screen === 'asset' && <><Text style={s.eyebrow}>OPREMA</Text><Text style={s.hero}>Poišči napravo</Text>
        <Field label="UUID naprave" value={assetId} onChange={setAssetId} /><Button label="Poišči" onPress={() => void openAsset(assetId)} disabled={busy} />
        {asset && <View style={s.detail}><Text style={s.sectionTitle}>{asset.name}</Text><Text style={s.muted}>{asset.inventoryCode} · {asset.location}</Text><Text style={s.body}>{asset.description || 'Brez opisa.'}</Text>
          {user.role === 'technician' && <Button label="Prijavi okvaro" onPress={() => newTicket(asset)} />}</View>}
      </>}
      {screen === 'ticket' && ticket && <><Text style={s.eyebrow}>PRIJAVA</Text><Text style={s.hero}>{ticket.title}</Text><Text style={s.pill}>{statusNames[ticket.status]}</Text>
        <Text style={s.body}>{ticket.description}</Text><Text style={s.muted}>Prednost: {priorityNames[ticket.priority]} · Kategorija: {categoryNames[ticket.category]}</Text>
        {ticket.assignedTechnicianIds.length > 0 && <Text style={s.muted}>Dodeljeni: {ticket.assignedTechnicianIds.map(id => technicians.find(item => item.id === id)?.displayName || (id === user.id ? user.displayName : id)).join(', ')}</Text>}
        <View style={s.actions}>{canEdit && <Button label="Uredi prijavo" outline onPress={() => editTicket(ticket)} />}
          {canAdvance && ticket.status === 'OPEN' && <Button label="Začni obravnavo" onPress={() => Alert.alert('Začni obravnavo?', 'Status se spremeni v V obravnavi.', [{ text: 'Prekliči' }, { text: 'Potrdi', onPress: () => void advanceStatus('IN_PROGRESS') }])} disabled={busy || uncertainAction} />}
          {canAdvance && ticket.status === 'IN_PROGRESS' && <Button label="Zaključi prijavo" onPress={() => Alert.alert('Zaključi prijavo?', 'Status se spremeni v Zaključena.', [{ text: 'Prekliči' }, { text: 'Potrdi', onPress: () => void advanceStatus('RESOLVED') }])} disabled={busy || uncertainAction} />}
          <Button label="Osveži prijavo" outline onPress={() => void reloadTicket()} disabled={busy} /></View>
        {user.role === 'admin' && ticket.status !== 'RESOLVED' && <View style={s.actions}><Text style={s.sectionTitle}>Dodeli tehnika</Text>
          {technicians.filter(item => !ticket.assignedTechnicianIds.includes(item.id)).map(item => <Button key={item.id} label={`${item.displayName} · ${item.activeTicketCount} aktivnih`} outline disabled={busy || uncertainAction} onPress={() => Alert.alert('Dodeli tehnika?', item.displayName, [{ text: 'Prekliči' }, { text: 'Dodeli', onPress: () => void assignTechnician(item.id) }])} />)}
          {technicians.length > 0 && technicians.every(item => ticket.assignedTechnicianIds.includes(item.id)) && <Text style={s.muted}>Vsi tehniki so že dodeljeni.</Text>}
        </View>}
      </>}
      {screen === 'form' && <><Text style={s.eyebrow}>PRIJAVA OKVARE</Text><Text style={s.hero}>{ticket ? 'Uredi prijavo' : 'Nova prijava'}</Text>
        <Field label="Naslov" value={title} onChange={setTitle} /><Field label="Opis" value={description} onChange={setDescription} multiline />
        <Choice label="Prednost" options={priorities} names={priorityNames} value={priority} onChange={setPriority} />
        <Choice label="Kategorija" options={categories} names={categoryNames} value={category} onChange={setCategory} />
        <Button label={busy ? 'Shranjujem ...' : 'Shrani prijavo'} onPress={() => void saveTicket()} disabled={busy || uncertainAction} />
      </>}
      {screen === 'scan' && <><Text style={s.eyebrow}>OPREMA</Text><Text style={s.hero}>Skeniraj QR</Text><Text style={s.subtitle}>Koda mora vsebovati UUID naprave.</Text>
        {!permission?.granted ? <><Text style={s.body}>Za skeniranje dovoli uporabo kamere. Napravo lahko poiščeš tudi ročno.</Text><Button label="Dovoli kamero" onPress={() => void requestPermission()} /></>
          : <CameraView style={s.camera} barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={scanLocked ? undefined : ({ data }) => { setScanLocked(true); void openAsset(data); }} />}
        <Button label="Vnesi UUID ročno" outline onPress={() => { setAsset(null); setAssetId(''); setScreen('asset'); }} />
      </>}
    </ScrollView>
  </SafeAreaView>;
}

export default function App() { return <SafeAreaProvider><MobileApp /></SafeAreaProvider>; }

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.white }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, backgroundColor: c.white },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 24, paddingVertical: 16, borderBottomWidth: 1, borderColor: c.line },
  content: { padding: 24, paddingBottom: 48, gap: 14 }, login: { flexGrow: 1, padding: 28, paddingTop: 80, gap: 14 },
  brand: { color: c.green, fontWeight: '800', fontSize: 22 }, eyebrow: { color: c.accent, fontSize: 12, fontWeight: '800', letterSpacing: 1.5, marginTop: 12 },
  hero: { color: c.ink, fontSize: 34, fontWeight: '800', letterSpacing: -1 }, subtitle: { color: c.muted, fontSize: 16, marginBottom: 12 },
  field: { gap: 7, marginBottom: 8 }, label: { color: c.ink, fontWeight: '700', fontSize: 14 }, input: { borderWidth: 1, borderColor: c.line, borderRadius: 12, minHeight: 50, paddingHorizontal: 14, color: c.ink, fontSize: 16, backgroundColor: c.white }, multiline: { minHeight: 110, textAlignVertical: 'top', paddingTop: 12 },
  button: { minHeight: 50, backgroundColor: c.accent, borderRadius: 12, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 18, marginVertical: 3 }, buttonText: { color: c.white, fontWeight: '800', fontSize: 15 }, buttonOutline: { backgroundColor: c.white, borderWidth: 1, borderColor: c.accent }, buttonOutlineText: { color: c.accent }, disabled: { opacity: 0.55 },
  link: { color: c.accent, fontWeight: '700' }, back: { color: c.accent, fontWeight: '700', marginBottom: 8 }, muted: { color: c.muted, fontSize: 14 }, body: { color: c.ink, fontSize: 16, lineHeight: 24, marginVertical: 10 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }, sectionTitle: { color: c.ink, fontWeight: '800', fontSize: 20, marginTop: 12 },
  card: { padding: 16, borderWidth: 1, borderColor: c.line, borderRadius: 14, gap: 5 }, cardTitle: { color: c.ink, fontSize: 16, fontWeight: '700' }, detail: { padding: 16, backgroundColor: c.pale, borderRadius: 14, gap: 5 }, pill: { alignSelf: 'flex-start', backgroundColor: c.pale, color: c.green, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, fontWeight: '700' },
  actions: { gap: 6, marginVertical: 10 }, error: { color: c.red, backgroundColor: '#fdf0ed', borderRadius: 10, padding: 12, lineHeight: 20 }, spinner: { marginVertical: 8 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, choice: { borderColor: c.line, borderWidth: 1, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 }, choiceActive: { backgroundColor: c.pale, borderColor: c.accent }, choiceText: { color: c.muted }, choiceTextActive: { color: c.accent, fontWeight: '700' }, camera: { height: 320, borderRadius: 14, overflow: 'hidden' },
});
