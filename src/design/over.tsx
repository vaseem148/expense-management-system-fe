import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import Animated, {
  FadeIn,
  FadeOut,
  SlideInDown,
  SlideInLeft,
  SlideInRight,
} from 'react-native-reanimated';

import { useBarTop } from './bars';
import { useInsets } from './frame';
import { TornEdge } from './paper';
import { Button, IconButton } from './press';
import { useColors, useDesign, useReduceMotion, useScreen, webDir } from './provider';
import { Txt } from './text';
import { floating, size, time } from './tokens';

/** In the browser the focus goes back to where it was when something over the page closes. */
function useReturnFocus(open: boolean) {
  const before = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (Platform.OS !== 'web' || !open) return;
    before.current = document.activeElement as HTMLElement | null;
    return () => before.current?.focus?.();
  }, [open]);
}

/**
 * The darkened page behind. No button in the browser: whatever opens there puts the focus on the first thing that takes it, and that has to
 * be something a screen reader can say.
 */
function Shade({ onPress }: { onPress: () => void }) {
  const style = { flex: 1, backgroundColor: 'rgba(30, 25, 26, 0.5)' };
  if (Platform.OS === 'web')
    return <View aria-hidden style={style} {...({ onClick: onPress } as object)} />;
  return <Pressable aria-hidden onPress={onPress} style={style} />;
}

/**
 * One thing over the page: from below on the phone, a panel at the end side on a wide screen. Esc, the button and a press beside
 * it close it.
 */
export function Sheet({
  open,
  title,
  onClose,
  closeLabel,
  foot,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  /** "Close" */
  closeLabel: string;
  /** Buttons that stay visible below the content. */
  foot?: ReactNode;
  children?: ReactNode;
}) {
  const colors = useColors();
  const { dir } = useDesign();
  const { wide } = useScreen();
  const still = useReduceMotion();
  const insets = useInsets();
  useReturnFocus(open);
  const entering = still
    ? FadeIn.duration(time.fade)
    : (wide ? (dir === 'rtl' ? SlideInLeft : SlideInRight) : SlideInDown).duration(time.sheet);
  return (
    <Modal transparent visible={open} onRequestClose={onClose} statusBarTranslucent>
      <View
        {...webDir(dir)}
        style={{
          flex: 1,
          direction: dir,
          flexDirection: wide ? 'row' : 'column',
          justifyContent: 'flex-end',
        }}
      >
        <Animated.View
          entering={FadeIn.duration(time.fade)}
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
        >
          <Shade onPress={onClose} />
        </Animated.View>
        <Animated.View
          entering={entering}
          role="dialog"
          aria-modal
          aria-label={title}
          accessibilityViewIsModal
          style={[
            { backgroundColor: colors.paper, boxShadow: floating },
            wide
              ? { width: size.panel, maxWidth: '92%', height: '100%' }
              : {
                  maxHeight: '90%',
                  borderTopLeftRadius: 22,
                  borderTopRightRadius: 22,
                  overflow: 'hidden',
                },
          ]}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
              paddingStart: wide ? 28 : 20,
              paddingEnd: wide ? 16 : 10,
              paddingTop: wide ? 20 : 12,
              paddingBottom: 6,
            }}
          >
            <Txt variant="heading" level={2} style={{ flex: 1 }}>
              {title}
            </Txt>
            <IconButton icon="close" label={closeLabel} onPress={onClose} />
          </View>
          <ScrollView
            style={{ flexGrow: wide ? 1 : 0, flexShrink: 1 }}
            contentContainerStyle={{
              paddingHorizontal: wide ? 28 : 20,
              paddingTop: 6,
              paddingBottom: foot ? 16 : 24 + insets.bottom,
              gap: 16,
            }}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
          {foot ? (
            <View
              style={{
                flexDirection: 'row',
                gap: 10,
                paddingHorizontal: wide ? 28 : 20,
                paddingTop: 12,
                paddingBottom: Math.max(16, insets.bottom),
                borderTopWidth: 1,
                borderTopColor: colors.line,
              }}
            >
              {foot}
            </View>
          ) : null}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Asks before something that cannot be undone. The sentence says what will happen; the way back is always there. */
export function Confirm({
  open,
  title,
  text,
  action,
  keep,
  danger = false,
  busy = false,
  onAction,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  text?: string;
  /** The verb: "Delete". */
  action: string;
  /** The way back: "Keep it". */
  keep: string;
  danger?: boolean;
  busy?: boolean;
  onAction: () => void;
  onClose: () => void;
  children?: ReactNode;
}) {
  const colors = useColors();
  const { dir } = useDesign();
  useReturnFocus(open);
  return (
    <Modal transparent visible={open} onRequestClose={onClose} statusBarTranslucent>
      <View
        {...webDir(dir)}
        style={{
          flex: 1,
          direction: dir,
          alignItems: 'center',
          justifyContent: 'center',
          padding: 20,
        }}
      >
        <Animated.View
          entering={FadeIn.duration(time.fade)}
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }}
        >
          <Shade onPress={onClose} />
        </Animated.View>
        <Animated.View
          entering={FadeIn.duration(time.fade)}
          role="alertdialog"
          aria-modal
          aria-label={title}
          accessibilityViewIsModal
          style={{ width: '100%', maxWidth: 420 }}
        >
          <View style={{ backgroundColor: colors.paper, padding: 24, gap: 12 }}>
            <Txt variant="heading" level={2}>
              {title}
            </Txt>
            {text ? <Txt>{text}</Txt> : null}
            {children}
            <View style={{ flexDirection: 'row', gap: 10, paddingTop: 8 }}>
              <Button label={keep} kind="quiet" grow onPress={onClose} disabled={busy} />
              <Button
                label={action}
                kind={danger ? 'danger' : 'primary'}
                grow
                busy={busy}
                onPress={onAction}
              />
            </View>
          </View>
          <TornEdge color={colors.paper} />
        </Animated.View>
      </View>
    </Modal>
  );
}

export type Toast = {
  text: string;
  /** "Undo": then the toast stays 8 instead of 5 seconds. */
  action?: { label: string; onPress: () => void };
};

type Shown = Toast & { id: number };

const ToastContext = createContext<(toast: Toast) => void>(() => undefined);

/** `const toast = useToast(); toast({ text: 'Pinned', action: { label: 'Undo', onPress } })` */
export const useToast = () => useContext(ToastContext);

/** Stands once around the app, inside of `DesignProvider`. One toast at a time: a new one takes the place of the old one. */
export function Toasts({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const next = useRef(0);
  const colors = useColors();
  const { wide } = useScreen();
  const insets = useInsets();
  const bar = useBarTop();
  const show = useCallback((toast: Toast) => {
    next.current += 1;
    setShown({ ...toast, id: next.current });
  }, []);
  useEffect(() => {
    if (!shown) return;
    const timer = setTimeout(() => setShown(null), shown.action ? 8000 : 5000);
    return () => clearTimeout(timer);
  }, [shown]);
  const value = useMemo(() => show, [show]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <View
        role="status"
        aria-live="polite"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: bar ? bar + 12 : insets.bottom + (wide ? 28 : 96),
          alignItems: 'center',
          paddingHorizontal: 16,
          pointerEvents: 'box-none',
        }}
      >
        {shown ? (
          <Animated.View
            key={shown.id}
            entering={FadeIn.duration(time.fade)}
            exiting={FadeOut.duration(time.fade)}
            {...{ dataSet: { machine: 'true' } }}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              maxWidth: 480,
              minHeight: 48,
              paddingHorizontal: 18,
              paddingVertical: 8,
              borderRadius: 14,
              backgroundColor: colors.machine,
              boxShadow: floating,
            }}
          >
            <Txt variant="strong" tone="on-machine" style={{ flexShrink: 1 }}>
              {shown.text}
            </Txt>
            {shown.action ? (
              <Pressable
                role="button"
                hitSlop={12}
                onPress={() => {
                  shown.action?.onPress();
                  setShown(null);
                }}
              >
                <Txt variant="strong" tone="flamingo" style={{ fontFamily: 'Cairo-700' }}>
                  {shown.action.label}
                </Txt>
              </Pressable>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </ToastContext.Provider>
  );
}
