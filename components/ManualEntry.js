import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

// Provided: a tiny form for typing in a day's steps when Health Connect is not an option.
export default function ManualEntry({ onAdd }) {
  const [text, setText] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!/^\d+$/.test(text)) {
      setError('Enter a whole number greater than zero.');
      return;
    }
    const steps = Number(text);
    if (!Number.isSafeInteger(steps) || steps <= 0) {
      setError('Enter a whole number greater than zero.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onAdd(new Date().toISOString(), steps);
      setText('');
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : 'Steps could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={(value) => {
            setText(value);
            setError(null);
          }}
          keyboardType="number-pad"
          placeholder="Steps today"
          accessibilityLabel="Steps to add"
        />
        <Pressable style={styles.button} onPress={submit} disabled={saving}>
          <Text style={styles.buttonText}>{saving ? 'Saving…' : 'Add Steps'}</Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 12 },
  row: { flexDirection: 'row', marginBottom: 12 },
  input: { flex: 1, borderWidth: 1, borderColor: '#c4c7c5', borderRadius: 8, paddingHorizontal: 12, height: 44 },
  button: { marginLeft: 8, backgroundColor: '#188038', paddingHorizontal: 18, justifyContent: 'center', borderRadius: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: '#b3261e', fontSize: 12, marginTop: -6 },
});
