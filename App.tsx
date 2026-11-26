import React, { useEffect, useState } from 'react';
import BotonRedondo from './BotonRedondo';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  GoogleSignin,
  GoogleSigninButton,
  isSuccessResponse,
} from '@react-native-google-signin/google-signin';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
} from '@react-native-firebase/auth';
import {
  collection,
  doc,
  getFirestore,
  increment,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from '@react-native-firebase/firestore';

import AbrirRealidadAumentada from './AbrirRealidadAumentada';
import UbicacionMuseo from './UbicacionMuseo';

const FOTOS_AR = {
  'arbol-de-la-vida': require('./assets/artesanias/arbol-de-la-vida.jpg'),
  luna: require('./assets/artesanias/luna.jpg'),
  sol: require('./assets/artesanias/sol.jpg'),
  tlanchana: require('./assets/artesanias/tlanchana.jpg'),
};

type PiezaAR = keyof typeof FOTOS_AR;

function identificarPiezaAR(id: string, nombre: string): PiezaAR | undefined {
  const aliases: Record<string, PiezaAR> = {
    'arbol-de-la-vida': 'arbol-de-la-vida',
    'arbol-de-la-vida-tradicional': 'arbol-de-la-vida',
    luna: 'luna',
    'luna-de-barro': 'luna',
    sol: 'sol',
    'sol-de-barro': 'sol',
    tlanchana: 'tlanchana',
    'tlanchana-de-barro': 'tlanchana',
    tlan: 'tlanchana',
  };
  for (const texto of [id, nombre]) {
    const clave = texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-');
    if (Object.hasOwn(aliases, clave)) {
      return aliases[clave];
    }
  }
}
const COLOR_BOTON = '#781B3A';
const LOGO = require('./assets/barro3d-logo.png');

const configuracionFirebase: {
  client: {
    client_info: { android_client_info?: { package_name: string } };
    oauth_client?: { client_type: number; client_id: string }[];
  }[];
} = require('./android/app/google-services.json');
const clienteGoogleWeb = configuracionFirebase.client
  .find(
    cliente =>
      cliente.client_info.android_client_info?.package_name === 'com.barro3d',
  )
  ?.oauth_client?.find(cliente => cliente.client_type === 3)?.client_id;

const erroresAcceso: Record<string, string> = {
  'auth/network-request-failed':
    'Revisa tu conexión a internet e inténtalo de nuevo.',
  'auth/invalid-email': 'Escribe un correo electrónico válido.',
  'auth/email-already-in-use': 'Ya existe una cuenta con ese correo.',
  'auth/weak-password': 'Elige una contraseña más segura.',
  'auth/operation-not-allowed':
    'Este método de acceso todavía no está habilitado.',
  'auth/account-exists-with-different-credential':
    'Ese correo ya está asociado a otro método de acceso.',
};

const esCorreoDeSala = (correo: string) => /@adminsala\.com$/i.test(correo);

type Sesion = {
  uid: string;
  correo: string;
};

type FichaArtesania = {
  id: string;
  nombre: string;
  historia: string;
  sala: string;
  imagenUrl?: string;
  piezaAR?: PiezaAR;
  visible: boolean;
  visitas: number;
};

type Favorito = {
  guardado: boolean;
  pendiente: boolean;
};

function VistaArtesania({
  uid,
  ficha,
}: {
  uid: string;
  ficha: FichaArtesania;
}) {
  const [favorito, setFavorito] = useState<Favorito | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [errorFavorito, setErrorFavorito] = useState('');
  const [imagenFallida, setImagenFallida] = useState<string>();
  const fotoLocal = ficha.piezaAR ? FOTOS_AR[ficha.piezaAR] : undefined;
  const url = ficha.imagenUrl;
  const foto = url && url !== imagenFallida ? { uri: url } : fotoLocal;

  useEffect(() => {
    const referencia = doc(
      getFirestore(),
      'usuarios',
      uid,
      'favoritos',
      ficha.id,
    );

    return onSnapshot(
      referencia,
      { includeMetadataChanges: true },
      documento => {
        setFavorito({
          guardado: documento.data()?.guardado === true,
          pendiente: documento.metadata.hasPendingWrites,
        });
      },
      error => {
        console.warn('Error al leer el favorito:', error.message);
        setErrorFavorito('No se pudo consultar tu favorito.');
      },
    );
  }, [uid, ficha.id]);

  async function guardarFavorito() {
    setGuardando(true);
    setErrorFavorito('');

    try {
      const referencia = doc(
        getFirestore(),
        'usuarios',
        uid,
        'favoritos',
        ficha.id,
      );

      await setDoc(referencia, { guardado: true });
    } catch (error) {
      console.warn('Error al guardar el favorito:', error);
      setErrorFavorito('No se pudo guardar el favorito.');
    } finally {
      setGuardando(false);
    }
  }

  return (
    <View style={styles.ficha}>
      <Text style={styles.texto}>{ficha.sala}</Text>
      <Text style={styles.subtitulo}>{ficha.nombre}</Text>
      {foto ? (
        <Image
          accessibilityLabel={'Foto de ' + ficha.nombre}
          source={foto}
          resizeMode="contain"
          style={styles.fotoArtesania}
          onError={() => setImagenFallida(url)}
        />
      ) : null}
      <Text style={styles.texto}>
        {ficha.historia ||
          'La historia de esta pieza todavía no está disponible.'}
      </Text>

      {ficha.piezaAR ? <AbrirRealidadAumentada /> : null}

      <BotonRedondo
        title={
          favorito?.guardado ? 'Guardado en favoritos' : 'Guardar favorito'
        }
        color={COLOR_BOTON}
        disabled={!favorito || favorito.guardado || guardando}
        onPress={guardarFavorito}
      />
      {favorito?.pendiente ? (
        <Text style={styles.texto}>Pendiente de sincronizar</Text>
      ) : null}
      {errorFavorito ? <Text style={styles.error}>{errorFavorito}</Text> : null}
    </View>
  );
}

function leerFichas(
  documentos: { id: string; data(): Record<string, unknown> }[],
): FichaArtesania[] {
  return documentos.flatMap(documento => {
    const datos = documento.data();
    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';

    if (!nombre) {
      return [];
    }

    const sala =
      typeof datos.sala === 'number'
        ? 'Sala ' + datos.sala
        : typeof datos.sala === 'string'
        ? datos.sala.trim()
        : '';

    const numeroSala = /^(?:sala\s*)?(\d+)$/i.exec(sala)?.[1];

    return [
      {
        id: documento.id,
        nombre,
        visible: datos.visible === true,
        visitas: typeof datos.visitas === 'number' ? datos.visitas : 0,
        piezaAR: identificarPiezaAR(documento.id, nombre),
        imagenUrl:
          typeof datos.imagenUrl === 'string' &&
          /^https:\/\//i.test(datos.imagenUrl.trim())
            ? datos.imagenUrl.trim()
            : undefined,
        historia:
          typeof datos.historia === 'string' ? datos.historia.trim() : '',
        sala: numeroSala
          ? 'Sala ' + Number(numeroSala)
          : sala || 'Sin sala asignada',
      },
    ];
  });
}

function valoresDeSala(sala: number | string) {
  const coincidencia = /^(?:sala\s*)?(\d+)$/i.exec(String(sala).trim());
  if (!coincidencia) {
    return [sala];
  }

  const numero = Number(coincidencia[1]);
  return [
    ...new Set([
      sala,
      numero,
      String(numero),
      'Sala ' + numero,
      'sala ' + numero,
      'SALA ' + numero,
    ]),
  ];
}

function PanelSala({ sesion }: { sesion: Sesion }) {
  const [sala, setSala] = useState<string | number>();
  const [estado, setEstado] = useState('Consultando tu sala…');

  useEffect(() => {
    return onSnapshot(
      doc(getFirestore(), 'administradoresSala', sesion.uid),
      { includeMetadataChanges: true },
      documento => {
        const asignada = documento.data()?.sala;
        if (
          (typeof asignada === 'string' && asignada.trim()) ||
          (typeof asignada === 'number' &&
            Number.isInteger(asignada) &&
            asignada > 0)
        ) {
          setSala(asignada);
          setEstado('');
        } else {
          setSala(undefined);
          setEstado(
            documento.metadata.fromCache
              ? 'Conéctate a internet para consultar tu asignación de sala.'
              : 'Tu cuenta aún no tiene una sala asignada.',
          );
        }
      },
      () => {
        setSala(undefined);
        setEstado('No se pudo consultar tu sala.');
      },
    );
  }, [sesion.uid]);

  return (
    <>
      <View style={styles.introMuseo}>
        <Text style={styles.tituloMuseo} accessibilityRole="header">
          Administración de sala
        </Text>
        {sala !== undefined ? (
          <Text style={styles.textoMuseo}>
            {/^(?:sala\s*)?\d+$/i.test(String(sala))
              ? 'Sala ' + Number(String(sala).replace(/^sala\s*/i, ''))
              : sala}
          </Text>
        ) : null}
      </View>
      {sala === undefined ? (
        <Text style={styles.texto}>{estado}</Text>
      ) : (
        <ArtesaniasAdministradas key={String(sala)} sala={sala} />
      )}
    </>
  );
}

function ArtesaniasAdministradas({ sala }: { sala: number | string }) {
  const [piezas, setPiezas] = useState<FichaArtesania[]>([]);
  const [estado, setEstado] = useState('Cargando artesanías…');
  const [pendientes, setPendientes] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    return onSnapshot(
      query(
        collection(getFirestore(), 'artesanias'),
        where('sala', 'in', valoresDeSala(sala)),
      ),
      { includeMetadataChanges: true },
      snapshot => {
        const fichas = leerFichas(snapshot.docs);
        setPiezas(
          fichas.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
        );
        setEstado(fichas.length ? '' : 'No hay artesanías en esta sala.');
      },
      () => {
        setPiezas([]);
        setEstado('No se pudieron consultar las artesanías de esta sala.');
      },
    );
  }, [sala]);

  async function cambiarVisibilidad(id: string, visible: boolean) {
    setError('');
    setPendientes(ids => [...ids, id]);
    try {
      await updateDoc(doc(getFirestore(), 'artesanias', id), { visible });
    } catch {
      setError('No se pudo guardar la visibilidad. Inténtalo de nuevo.');
    } finally {
      setPendientes(ids => ids.filter(pendiente => pendiente !== id));
    }
  }

  return (
    <>
      {estado ? <Text style={styles.texto}>{estado}</Text> : null}
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
      {piezas.map(pieza => {
        const pendiente = pendientes.includes(pieza.id);
        return (
          <View key={pieza.id} style={styles.plano}>
            <Text style={styles.tituloSala} accessibilityRole="header">
              {pieza.nombre}
            </Text>
            <Text style={styles.texto}>
              {pieza.visitas} {pieza.visitas === 1 ? 'visita' : 'visitas'}
            </Text>
            <View style={styles.filaPieza}>
              <Text style={styles.nombrePieza}>
                {pieza.visible ? 'Visible para visitantes' : 'Oculta'}
              </Text>
              <Switch
                accessibilityLabel={'Mostrar ' + pieza.nombre + ' a visitantes'}
                value={pieza.visible}
                disabled={pendiente}
                onValueChange={visible => cambiarVisibilidad(pieza.id, visible)}
                trackColor={{ false: '#BBAAA0', true: '#BA6C87' }}
                thumbColor={pieza.visible ? COLOR_BOTON : '#FFF8EB'}
              />
            </View>
            {pendiente ? (
              <Text style={styles.texto}>Pendiente de sincronizar</Text>
            ) : null}
          </View>
        );
      })}
    </>
  );
}

function RecorridoMuseo({ sesion }: { sesion: Sesion }) {
  const [artesanias, setArtesanias] = useState<FichaArtesania[]>([]);
  const [estadoCatalogo, setEstadoCatalogo] = useState('Cargando artesanías…');
  const [idSeleccionado, setIdSeleccionado] = useState<string | null>(null);
  const [errorVisita, setErrorVisita] = useState<string>();

  useEffect(() => {
    const catalogo = query(
      collection(getFirestore(), 'artesanias'),
      where('visible', '==', true),
    );

    return onSnapshot(
      catalogo,
      { includeMetadataChanges: true },
      snapshot => {
        const piezas = leerFichas(snapshot.docs);

        setArtesanias(piezas);
        setEstadoCatalogo(
          piezas.length
            ? ''
            : snapshot.metadata.fromCache
            ? 'Todavía no hay artesanías guardadas en este teléfono.'
            : 'Todavía no hay artesanías disponibles.',
        );
      },
      error => {
        console.warn('Error al leer el catálogo:', error.message);
        setArtesanias([]);
        setEstadoCatalogo('No se pudo consultar el catálogo.');
      },
    );
  }, []);

  function abrirFicha(pieza: FichaArtesania) {
    setErrorVisita(undefined);
    setIdSeleccionado(pieza.id);
    updateDoc(doc(getFirestore(), 'artesanias', pieza.id), {
      visitas: increment(1),
    }).catch(error => {
      console.warn('Error al registrar la visita:', pieza.id, error);
      setErrorVisita(pieza.id);
    });
  }

  if (idSeleccionado) {
    const ficha = artesanias.find(pieza => pieza.id === idSeleccionado);
    return (
      <>
        <BotonRedondo
          title="Volver al mapa"
          color={COLOR_BOTON}
          onPress={() => setIdSeleccionado(null)}
        />
        {ficha ? (
          <>
            {errorVisita === ficha.id ? (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                No se pudo guardar esta visita.
              </Text>
            ) : null}
            <VistaArtesania key={ficha.id} uid={sesion.uid} ficha={ficha} />
          </>
        ) : (
          <Text style={styles.texto}>Esta ficha ya no está disponible.</Text>
        )}
      </>
    );
  }

  const salas = new Map<string, FichaArtesania[]>();
  for (const pieza of artesanias) {
    const piezasSala = salas.get(pieza.sala);
    if (piezasSala) {
      piezasSala.push(pieza);
    } else {
      salas.set(pieza.sala, [pieza]);
    }
  }

  return (
    <>
      <View style={styles.introMuseo}>
        <Text style={styles.tituloMuseo} accessibilityRole="header">
          Mapa del museo
        </Text>
        <Text style={styles.textoMuseo}>
          Elige una pieza para conocer su historia.
        </Text>
      </View>
      {estadoCatalogo ? (
        <Text style={styles.texto}>{estadoCatalogo}</Text>
      ) : null}
      {[...salas]
        .sort(([a], [b]) => a.localeCompare(b, 'es', { numeric: true }))
        .map(([sala, piezas]) => (
          <View key={sala} style={styles.plano}>
            <Text style={styles.tituloSala} accessibilityRole="header">
              {sala}
            </Text>
            {piezas
              .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
              .map(pieza => (
                <Pressable
                  key={pieza.id}
                  accessibilityRole="button"
                  accessibilityLabel={pieza.nombre}
                  android_ripple={{ color: '#F2DFE2' }}
                  style={styles.filaPieza}
                  onPress={() => abrirFicha(pieza)}
                >
                  <Text style={styles.nombrePieza}>{pieza.nombre}</Text>
                  <Text style={styles.flechaPieza} accessible={false}>
                    ›
                  </Text>
                </Pressable>
              ))}
          </View>
        ))}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PantallaBarro3D />
    </SafeAreaProvider>
  );
}

function PantallaBarro3D() {
  const [perfilAbierto, setPerfilAbierto] = useState(false);
  const [correo, setCorreo] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [registro, setRegistro] = useState(false);
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [iniciando, setIniciando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    return onAuthStateChanged(getAuth(), usuario => {
      setSesion(
        usuario ? { uid: usuario.uid, correo: usuario.email ?? '' } : null,
      );
      setIniciando(false);
    });
  }, []);

  function cambiarModo() {
    setRegistro(modo => !modo);
    setContrasena('');
    setConfirmacion('');
    setMensaje('');
  }

  async function enviarCorreo() {
    setMensaje('');
    const email = correo.trim();

    if (!email || !contrasena) {
      setMensaje('Escribe tu correo y contraseña.');
      return;
    }
    if (registro && esCorreoDeSala(email)) {
      setMensaje('Las cuentas de sala se habilitan desde Firebase.');
      return;
    }
    if (registro && contrasena.length < 6) {
      setMensaje('Usa al menos 6 caracteres en la contraseña.');
      return;
    }
    if (registro && contrasena !== confirmacion) {
      setMensaje('Las contraseñas no coinciden.');
      return;
    }

    setOcupado(true);
    try {
      const autenticar = registro
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword;
      await autenticar(getAuth(), email, contrasena);
      setContrasena('');
      setConfirmacion('');
      setRegistro(false);
    } catch (error) {
      const codigo = (error as { code?: string }).code ?? '';
      setMensaje(
        erroresAcceso[codigo] ??
          (registro
            ? 'No se pudo crear la cuenta. Inténtalo de nuevo.'
            : 'No se pudo iniciar sesión. Revisa el correo y la contraseña.'),
      );
    } finally {
      setOcupado(false);
    }
  }

  async function entrarConGoogle() {
    setMensaje('');
    if (!clienteGoogleWeb) {
      setMensaje('El acceso con Google aún no está habilitado para Barro3D.');
      return;
    }

    setOcupado(true);
    try {
      GoogleSignin.configure({ webClientId: clienteGoogleWeb });
      await GoogleSignin.hasPlayServices({
        showPlayServicesUpdateDialog: true,
      });
      const resultado = await GoogleSignin.signIn();
      if (!isSuccessResponse(resultado)) {
        return;
      }
      const token = resultado.data.idToken;
      if (!token) {
        setMensaje('Google no pudo validar la cuenta. Inténtalo de nuevo.');
        return;
      }
      await signInWithCredential(
        getAuth(),
        GoogleAuthProvider.credential(token),
      );
      setContrasena('');
      setConfirmacion('');
      setRegistro(false);
    } catch (error) {
      const codigo = (error as { code?: string }).code ?? '';
      setMensaje(
        erroresAcceso[codigo] ?? 'No se pudo iniciar sesión con Google.',
      );
    } finally {
      setOcupado(false);
    }
  }

  async function cerrarSesion() {
    setMensaje('');
    try {
      const auth = getAuth();
      const usaGoogle = auth.currentUser?.providerData.some(
        proveedor => proveedor.providerId === 'google.com',
      );
      await signOut(auth);
      if (usaGoogle) {
        await GoogleSignin.signOut().catch(() => undefined);
      }
      setPerfilAbierto(false);
    } catch {
      setMensaje('No se pudo cerrar la sesión. Inténtalo de nuevo.');
    }
  }

  return (
    <SafeAreaView style={styles.fondo}>
      <View style={styles.encabezado}>
        <View style={styles.marca}>
          <Image source={LOGO} style={styles.logo} />
          <Text style={styles.titulo} accessibilityRole="header">
            Barro3D
          </Text>
        </View>

        {sesion ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Perfil de usuario"
            accessibilityState={{ expanded: perfilAbierto }}
            onPress={() => setPerfilAbierto(abierto => !abierto)}
            style={styles.avatar}
          >
            <View style={styles.avatarCabeza} />
            <View style={styles.avatarCuerpo} />
          </Pressable>
        ) : null}
      </View>

      {sesion && perfilAbierto ? (
        <View style={styles.perfil}>
          <Text style={styles.subtitulo}>Mi cuenta</Text>
          <Text style={styles.texto}>Correo electrónico</Text>
          <Text style={styles.texto}>{sesion.correo}</Text>
          <UbicacionMuseo />
          <BotonRedondo
            title="Cerrar sesión"
            color={COLOR_BOTON}
            onPress={cerrarSesion}
          />
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={[
          styles.pantalla,
          !sesion && styles.pantallaAcceso,
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {sesion ? null : (
          <View style={styles.portada}>
            <Image source={LOGO} style={styles.logoPortada} />
            <Text style={styles.textoPortada}>
              Descubre las artesanías de Metepec
            </Text>
          </View>
        )}

        {iniciando ? (
          <ActivityIndicator color={COLOR_BOTON} />
        ) : sesion ? (
          esCorreoDeSala(sesion.correo) ? (
            <PanelSala key={sesion.uid} sesion={sesion} />
          ) : (
            <RecorridoMuseo key={sesion.uid} sesion={sesion} />
          )
        ) : (
          <>
            <Text style={styles.subtitulo}>
              {registro ? 'Crea tu cuenta' : 'Inicia sesión'}
            </Text>
            <TextInput
              accessibilityLabel="Correo electrónico"
              placeholder="Correo electrónico"
              placeholderTextColor="#74665E"
              style={styles.campo}
              value={correo}
              onChangeText={setCorreo}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TextInput
              accessibilityLabel="Contraseña"
              placeholder="Contraseña"
              placeholderTextColor="#74665E"
              style={styles.campo}
              value={contrasena}
              onChangeText={setContrasena}
              secureTextEntry
            />
            {registro ? (
              <TextInput
                accessibilityLabel="Confirma tu contraseña"
                placeholder="Confirma tu contraseña"
                placeholderTextColor="#74665E"
                style={styles.campo}
                value={confirmacion}
                onChangeText={setConfirmacion}
                secureTextEntry
              />
            ) : null}
            <BotonRedondo
              title={
                ocupado
                  ? 'Espera…'
                  : registro
                  ? 'Registrarme'
                  : 'Iniciar sesión'
              }
              color={COLOR_BOTON}
              disabled={ocupado}
              onPress={enviarCorreo}
            />
            <BotonRedondo
              title={registro ? 'Ya tengo una cuenta' : 'Crear cuenta'}
              color={COLOR_BOTON}
              disabled={ocupado}
              onPress={cambiarModo}
            />
            <View style={styles.botonGoogle}>
              <GoogleSigninButton
                accessibilityLabel="Iniciar sesión con Google"
                size={GoogleSigninButton.Size.Icon}
                color={GoogleSigninButton.Color.Light}
                style={{ width: 52, height: 52 }}
                disabled={ocupado}
                onPress={entrarConGoogle}
              />
            </View>
          </>
        )}

        {mensaje ? <Text style={styles.error}>{mensaje}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: '#F7EEE3',
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  logo: { width: 48, height: 48, borderRadius: 12 },
  portada: { alignItems: 'center', gap: 14, marginBottom: 8 },
  logoPortada: { width: 120, height: 120, borderRadius: 26 },
  textoPortada: { color: '#61473E', fontSize: 16, textAlign: 'center' },
  introMuseo: {
    backgroundColor: '#781B3A',
    borderRadius: 22,
    padding: 22,
    gap: 6,
  },
  tituloMuseo: { color: '#FFF8EB', fontSize: 28, fontWeight: '700' },
  textoMuseo: { color: '#FAE0CF', fontSize: 15, lineHeight: 22 },
  tituloSala: { color: '#781B3A', fontSize: 21, fontWeight: '700' },
  filaPieza: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 12,
    gap: 10,
    borderRadius: 12,
    backgroundColor: '#FAF2EA',
    overflow: 'hidden',
  },
  nombrePieza: { flex: 1, color: '#392622', fontSize: 16, fontWeight: '600' },
  flechaPieza: { color: '#781B3A', fontSize: 25 },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3DDCA',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  avatarCabeza: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#612D1C',
  },
  avatarCuerpo: {
    width: 19,
    height: 10,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    backgroundColor: '#612D1C',
  },
  perfil: {
    alignSelf: 'flex-end',
    marginHorizontal: 24,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: '#B79B8C',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  pantalla: {
    flexGrow: 1,
    padding: 20,
    gap: 16,
  },
  botonGoogle: {
    alignSelf: 'center',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  pantallaAcceso: {
    justifyContent: 'center',
  },
  titulo: {
    fontSize: 30,
    fontWeight: '800',
    color: '#781B3A',
  },
  subtitulo: {
    fontSize: 24,
    fontWeight: '700',
    color: '#612D1C',
  },
  texto: {
    fontSize: 16,
    color: '#49332C',
  },
  campo: {
    borderWidth: 1,
    borderColor: '#B79B8C',
    borderRadius: 8,
    padding: 12,
    color: '#30211A',
    backgroundColor: '#FFFFFF',
  },
  fotoArtesania: {
    width: '100%',
    height: 220,
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
  },
  ficha: {
    padding: 16,
    gap: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  plano: {
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E8D4BF',
    borderRadius: 18,
    backgroundColor: '#FFFCF8',
  },
  error: {
    color: '#9A201B',
  },
});
