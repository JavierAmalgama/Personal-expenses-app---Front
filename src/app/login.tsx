import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { login } from '@/api/auth';
import { loginWithGoogle } from '@/api/googleLogin';
import { GoogleLogo } from '@/components/GoogleLogo';
import { Brand, Button, Card, ErrorText, Field } from '@/components/ui';
import { fonts, makeStyles } from '@/theme';

export default function LoginScreen() {
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const canSubmit = email.trim() !== '' && password !== '' && !sending;

  const submit = async () => {
    if (!canSubmit) return;
    setSending(true);
    setError(null);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión');
      setSending(false);
    }
  };

  const google = async () => {
    setSending(true);
    setError(null);
    try {
      await loginWithGoogle();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo iniciar sesión con Google');
    }
    setSending(false);
  };

  return (
    <KeyboardAvoidingView style={s.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[s.page, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Brand />

        <Card style={s.card}>
          <Text style={s.h1}>Iniciar sesión</Text>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoComplete="email"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            returnKeyType="next"
          />
          <Field
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />
          {error && <ErrorText>{error}</ErrorText>}
          <Button label={sending ? 'Entrando…' : 'Entrar'} onPress={submit} disabled={!canSubmit} />
          <Text style={s.or}>o</Text>
          <Button
            label="Continuar con Google"
            variant="ghost"
            icon={<GoogleLogo />}
            onPress={google}
            disabled={sending}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((c) => ({
  flex: { flex: 1, backgroundColor: c.bg },
  page: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 16, gap: 24 },
  card: { width: '100%', maxWidth: 400, gap: 14, padding: 20 },
  h1: { fontFamily: fonts.displayBold, fontSize: 22, color: c.ink, letterSpacing: -0.3 },
  or: { textAlign: 'center', color: c.muted },
}));
