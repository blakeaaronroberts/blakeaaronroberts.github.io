// UX2F: side-pane text fields with the SYS1b floating-label layout (shared/src/editor/float-field.css). The label is a real visible
// <label> around the control; markup only, so renderPane can rebuild it. The filled state is CSS (:placeholder-shown, see fsm-editor.css).
export const floatInput = (label, name) =>
  `<label class="ui-label ui-float fsm-float" title="${label}"><span class="ui-float-text">${label}</span><input aria-label="${label}" class="ui-input form-control form-control-sm" data-field="${name}" spellcheck="false" placeholder=" "></label>`;
