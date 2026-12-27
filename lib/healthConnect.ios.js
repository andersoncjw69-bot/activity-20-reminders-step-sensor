export async function prepareHealthConnect() {
  return false;
}

export async function readStepRecords() {
  throw new Error('Health Connect is only available on Android.');
}
