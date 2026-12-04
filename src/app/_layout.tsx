import {
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
} from '@expo-google-fonts/bricolage-grotesque';
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, useFonts } from '@expo-google-fonts/geist';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '@/auth/AuthProvider';
import { ToastProvider } from '@/components/Toast';
import { useColors } from '@/theme';

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    Geist_400Regular,
    Geist_500Medium,
    Geist_600SemiBold,
  });

  return <AuthProvider>{fontsLoaded && <App />}</AuthProvider>;
}

function App() {
  return (
    <ToastProvider>
      <StatusBar style="auto" />
      <RootStack />
    </ToastProvider>
  );
}

function RootStack() {
  const colors = useColors();
  const { ready, loggedIn } = useAuth();

  if (!ready) return null;

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Protected guard={loggedIn}>
        <Stack.Screen name="index" options={{ title: 'Libreta' }} />
        <Stack.Screen name="movement" options={{ presentation: 'modal', title: 'Movimiento' }} />
      </Stack.Protected>
      <Stack.Protected guard={!loggedIn}>
        <Stack.Screen name="login" options={{ title: 'Iniciar sesión' }} />
      </Stack.Protected>
    </Stack>
  );
}
