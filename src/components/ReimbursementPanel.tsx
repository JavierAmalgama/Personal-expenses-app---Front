import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { createReimbursement, getMovement } from '@/api/movements';
import type { CreditCard, Movement, PaymentMethod } from '@/api/types';
import { useToast } from '@/components/Toast';
import { Button, Chip, Field } from '@/components/ui';
import { fonts, makeStyles } from '@/theme';
import { CREDIT_CARDS, PAYMENT_METHODS, fmtMoney, paymentLabel, parseAmount, todayISO } from '@/utils/format';

const REIMBURSEMENT_METHODS: Record<PaymentMethod, string> = {
  ...PAYMENT_METHODS,
  credit_card: 'Reintegro en la tarjeta',
};

type Props = { movement: Movement; onChange: (movement: Movement) => void };

export function ReimbursementPanel({ movement, onChange }: Props) {
  if (movement.kind === 'expense') return <ExpenseReimbursements expense={movement} onChange={onChange} />;
  if (movement.offset_data) return <ReimbursementTarget income={movement} />;
  return null;
}

function ExpenseReimbursements({ expense, onChange }: { expense: Movement; onChange: (m: Movement) => void }) {
  const s = useStyles();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [beneficiary, setBeneficiary] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [creditCard, setCreditCard] = useState<CreditCard | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = Number(expense.amount);
  const reimbursed = Number(expense.reimbursed_amount);
  const available = Math.max(total - reimbursed, 0);

  const close = () => {
    setOpen(false);
    setAmount('');
    setBeneficiary('');
    setPaymentMethod(null);
    setCreditCard(null);
    setError(null);
  };

  const submit = async () => {
    const value = parseAmount(amount);
    if (!(value > 0)) return setError('Ingresá un monto mayor a 0.');
    if (value > available) return setError(`Quedan ${fmtMoney(available, expense.currency)} por reintegrar.`);
    if (paymentMethod === 'credit_card' && !creditCard) return setError('Elegí la tarjeta.');

    setSaving(true);
    setError(null);
    try {
      await createReimbursement(expense.id, {
        amount: value,
        date,
        beneficiary: beneficiary.trim() || null,
        payment_method: paymentMethod,
        credit_card: paymentMethod === 'credit_card' ? creditCard : null,
      });
      onChange(await getMovement(expense.id));
      toast('Reintegro guardado');
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar el reintegro');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={s.panel}>
      <View style={s.head}>
        <View style={s.grow}>
          <Text style={s.label}>Reintegros</Text>
          <Text style={s.text}>
            {reimbursed > 0
              ? `Reintegrado ${fmtMoney(reimbursed, expense.currency)} de ${fmtMoney(total, expense.currency)}`
              : 'Sin reintegros todavía'}
          </Text>
        </View>
        {!open && available > 0 && <Button label="Reintegrar" variant="ghost" small onPress={() => setOpen(true)} />}
      </View>

      {open && (
        <>
          <View style={s.row}>
            <Field
              label="Monto del reintegro"
              style={s.grow}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder={fmtMoney(available, expense.currency)}
              autoFocus
            />
            <Field label="Fecha" style={s.date} value={date} onChangeText={setDate} placeholder="AAAA-MM-DD" />
          </View>
          <Field
            label="Quién me reintegra (opcional)"
            value={beneficiary}
            onChangeText={setBeneficiary}
            placeholder="Juan"
          />
          <View style={s.group}>
            <Text style={s.label}>Medio (opcional)</Text>
            <View style={s.chips}>
              {(Object.keys(REIMBURSEMENT_METHODS) as PaymentMethod[]).map((method) => (
                <Chip
                  key={method}
                  label={REIMBURSEMENT_METHODS[method]}
                  selected={paymentMethod === method}
                  onPress={() => setPaymentMethod(paymentMethod === method ? null : method)}
                />
              ))}
            </View>
            {paymentMethod === 'credit_card' && (
              <View style={[s.chips, s.subChips]}>
                {(Object.keys(CREDIT_CARDS) as CreditCard[]).map((card) => (
                  <Chip key={card} label={CREDIT_CARDS[card]} selected={creditCard === card} onPress={() => setCreditCard(card)} />
                ))}
              </View>
            )}
          </View>
          {error && <Text style={s.error}>{error}</Text>}
          <View style={s.actions}>
            <Button label="Cancelar" variant="ghost" small onPress={close} />
            <Button label={saving ? 'Guardando…' : 'Guardar reintegro'} small onPress={submit} disabled={saving} />
          </View>
        </>
      )}
    </View>
  );
}

function ReimbursementTarget({ income }: { income: Movement }) {
  const s = useStyles();
  const offset = income.offset_data!;
  const [target, setTarget] = useState<Movement | null>(null);
  const [targetFailed, setTargetFailed] = useState(false);

  useEffect(() => {
    if (offset.target_type !== 'movement') return;
    getMovement(offset.target_id)
      .then(setTarget)
      .catch(() => setTargetFailed(true));
  }, [offset.target_type, offset.target_id]);

  const label =
    offset.target_type === 'movement'
      ? targetFailed
        ? 'Reintegro de un gasto (no se pudo cargar)'
        : `Reintegro de «${target?.description ?? '…'}»`
      : offset.target_type === 'event'
        ? 'Reintegro sobre un evento'
        : 'Reintegro sobre una categoría';

  return (
    <View style={s.panel}>
      <View style={s.head}>
        <View style={s.grow}>
          <Text style={s.label}>Reintegro</Text>
          <Text style={s.text}>
            {[label, fmtMoney(offset.amount, income.currency), income.beneficiary, paymentLabel(income)]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        {target && (
          <Button
            label="Ver gasto"
            variant="link"
            small
            onPress={() => router.push({ pathname: '/movement', params: { id: target.id } })}
          />
        )}
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  panel: { gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface2 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' },
  grow: { flexGrow: 1, flexBasis: 180 },
  date: { flexBasis: 130, flexGrow: 0 },
  label: { fontFamily: fonts.bodyMedium, fontSize: 12.5, color: c.muted },
  text: { fontFamily: fonts.body, fontSize: 14, color: c.ink2 },
  group: { gap: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  subChips: { paddingLeft: 10, borderLeftWidth: 2, borderLeftColor: c.accentSoft, marginTop: 4 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
  error: {
    fontFamily: fonts.body,
    fontSize: 13.5,
    color: c.danger,
    backgroundColor: c.dangerSoft,
    borderRadius: 9,
    padding: 10,
  },
}));
