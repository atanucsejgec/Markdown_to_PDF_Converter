/* ═══════════════════════════════════════════════════════
   history-manager.js — Undo / Redo Stack
   ═══════════════════════════════════════════════════════ */

'use strict';

const HistoryManager = (() => {

  var MAX_HISTORY  = 100;
  var stack        = [];
  var pointer      = -1;
  var locked       = false;
  var savedPointer = -1;

  function init(initialValue) {
    initialValue = initialValue || '';
    stack        = [];
    pointer      = -1;
    locked       = false;
    savedPointer = -1;
    record(initialValue, 0, 0);
    savedPointer = 0;
  }

  function record(value, selStart, selEnd) {
    if (locked) return;
    selStart = selStart || 0;
    selEnd   = selEnd   || 0;

    /* Truncate forward history */
    if (pointer < stack.length - 1) {
      stack = stack.slice(0, pointer + 1);
    }

    /* Skip duplicate */
    var last = stack[pointer];
    if (last && last.value === value) {
      last.selStart = selStart;
      last.selEnd   = selEnd;
      return;
    }

    stack.push({
      value:    value,
      selStart: selStart,
      selEnd:   selEnd,
      ts:       Date.now()
    });
    pointer = stack.length - 1;

    if (stack.length > MAX_HISTORY) {
      stack.shift();
      pointer--;
      if (savedPointer > 0) savedPointer--;
    }
  }

  function undo(textarea) {
    if (!canUndo()) return false;
    locked = true;
    pointer--;
    applyState(textarea, stack[pointer]);
    locked = false;
    return true;
  }

  function redo(textarea) {
    if (!canRedo()) return false;
    locked = true;
    pointer++;
    applyState(textarea, stack[pointer]);
    locked = false;
    return true;
  }

  function applyState(textarea, state) {
    if (!textarea || !state) return;
    textarea.value = state.value;
    try {
      textarea.setSelectionRange(state.selStart, state.selEnd);
    } catch(e) { /* ignore */ }
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function canUndo() { return pointer > 0; }
  function canRedo() { return pointer < stack.length - 1; }

  function markSaved() { savedPointer = pointer; }
  function isDirty()   { return pointer !== savedPointer; }

  function clear() {
    stack        = [];
    pointer      = -1;
    savedPointer = -1;
  }

  return {
    init:     init,
    record:   record,
    undo:     undo,
    redo:     redo,
    canUndo:  canUndo,
    canRedo:  canRedo,
    markSaved:markSaved,
    isDirty:  isDirty,
    clear:    clear
  };

})();