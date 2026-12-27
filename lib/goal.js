// Add the import for the storage library you choose above this line.
import AsyncStorage from "@react-native-async-storage/async-storage";

export const DEFAULT_GOAL = 12000;

// TODO 1: Remember the daily step goal between launches.
//
// Outcome: loadGoal() resolves to the goal the user saved last, or DEFAULT_GOAL when nothing valid
//          is saved (including when the stored text is not a positive whole number). saveGoal(n)
//          stores n so the next launch reads it back. The goal is a preference, not health data.
// Verify:  type 8000, save, fully close the app and reopen it: the box and the ring show 8000.
// Reflect (in your Notes doc): why is this fine in plain storage when step records are not?
//
// Your code below ↓
export async function loadGoal() {
  try {
    let goal = await AsyncStorage.getItem('goal');
    if (goal) {
      return parseInt(goal, 10) || DEFAULT_GOAL;
    }
    return DEFAULT_GOAL;
  } catch (error) {
    console.error('Error loading goal:', error);
    return DEFAULT_GOAL;
  }
}

export async function saveGoal(goal) {
  try {
    await AsyncStorage.setItem('goal', goal.toString());
  } catch (error) {
    console.error('Error saving goal:', error);
  }
}
