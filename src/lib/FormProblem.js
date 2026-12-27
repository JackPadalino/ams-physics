// Something wrong with what was typed in a form, with a message for the person.
export class FormProblem extends Error {
  constructor(message, field) { super(message); this.field = field; }       // field: the name of the box to go back to
}
