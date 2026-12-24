import { type ComponentRef, useRef, useState } from 'react';
import { type TextInput, View } from 'react-native';

import { asProblem, type Problem } from '@/api/problem';
import { signIn, useSession } from '@/api/session';
import { Button, Field, IconButton } from '@/design';
import { t } from '@/i18n/texts';

import { Refusal } from './Refusal';

type Input = ComponentRef<typeof TextInput>;

/** Email and password. After it worked the page around it goes away by itself, so nothing happens here then. */
export function SignInForm({ email: known = '' }: { email?: string }) {
  const [email, setEmail] = useState(known);
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [tried, setTried] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const busy = useSession((session) => session.opening === 'email');
  const emailInput = useRef<Input>(null);
  const passwordInput = useRef<Input>(null);

  const emailError = !email.trim()
    ? t.signIn.emailNeeded
    : /^\S+@\S+\.\S+$/.test(email.trim())
      ? null
      : t.signIn.emailWrong;
  const passwordError = password ? null : t.signIn.passwordNeeded;

  async function send(): Promise<void> {
    setTried(true);
    setProblem(null);
    if (emailError) return emailInput.current?.focus();
    if (passwordError) return passwordInput.current?.focus();
    try {
      await signIn(email, password);
    } catch (error) {
      setProblem(asProblem(error));
      passwordInput.current?.focus();
    }
  }

  return (
    <View role="form" aria-label={t.signIn.title} className="gap-4">
      <Field
        ref={emailInput}
        label={t.signIn.email}
        value={email}
        onChangeText={setEmail}
        error={tried ? emailError : null}
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        blurOnSubmit={false}
        onSubmitEditing={() => passwordInput.current?.focus()}
      />
      <Field
        ref={passwordInput}
        label={t.signIn.password}
        value={password}
        onChangeText={setPassword}
        error={tried ? passwordError : null}
        secureTextEntry={!visible}
        autoComplete="current-password"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        blurOnSubmit={false}
        onSubmitEditing={() => void send()}
        after={
          <IconButton
            icon={visible ? 'eye-off' : 'eye'}
            label={visible ? t.signIn.hidePassword : t.signIn.showPassword}
            onPress={() => setVisible(!visible)}
          />
        }
      />
      <Refusal problem={problem} />
      <Button label={t.signIn.button} busy={busy} onPress={() => void send()} />
    </View>
  );
}
