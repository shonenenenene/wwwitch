// Освобождение курсора при открытии полки не равно нажатию Esc в игре.
export function createPickerPointerGate() {
  let releasedForPicker = false
  return {
    releaseForPicker() { releasedForPicker = true },
    shouldPause(captured: boolean, pickerOpen: boolean) {
      const expected = releasedForPicker
      releasedForPicker = false
      return !captured && !expected && !pickerOpen
    },
  }
}
