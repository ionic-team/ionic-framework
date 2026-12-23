describe('Inputs', () => {
  beforeEach(() => {
    cy.visit('/inputs')
  })

  describe('basic functionality', () => {
    it('should have default value', () => {
      cy.get('ion-checkbox').should('have.prop', 'checked').and('eq', false);
      cy.get('ion-toggle').should('have.prop', 'checked').and('eq', false);
      cy.get('ion-input').should('have.prop', 'value').and('eq', '');
      cy.get('ion-input-otp').should('have.prop', 'value').and('eq', '');
      cy.get('ion-range').should('have.prop', 'value').and('deep.eq', { lower: 30, upper: 70 });
      cy.get('ion-textarea').should('have.prop', 'value').and('eq', '');
      cy.get('ion-searchbar').should('have.prop', 'value').and('eq', '');
      cy.get('ion-datetime').should('have.prop', 'value').and('eq', '');
      cy.get('ion-radio-group').should('have.prop', 'value').and('eq', 'red');
      cy.get('ion-segment').should('have.prop', 'value').and('eq', 'dogs');
      cy.get('ion-select').should('have.prop', 'value').and('eq', 'apples');
    });

    it('should set/reset values', () => {
      cy.get('ion-button#set').click();

      cy.get('ion-checkbox').should('have.prop', 'checked').and('eq', true);
      cy.get('ion-toggle').should('have.prop', 'checked').and('eq', true);
      cy.get('ion-input').should('have.prop', 'value').and('eq', 'Hello World');
      cy.get('ion-input-otp').should('have.prop', 'value').and('eq', '1234');
      cy.get('ion-range').should('have.prop', 'value').and('deep.eq', { lower: 10, upper: 90 });
      cy.get('ion-textarea').should('have.prop', 'value').and('eq', 'Lorem Ipsum');
      cy.get('ion-searchbar').should('have.prop', 'value').and('eq', 'Search Query');
      cy.get('ion-datetime').should('have.prop', 'value').and('eq', '2019-01-31');
      cy.get('ion-radio-group').should('have.prop', 'value').and('eq', 'blue');
      cy.get('ion-segment').should('have.prop', 'value').and('eq', 'cats');
      cy.get('ion-select').should('have.prop', 'value').and('eq', 'bananas');

      cy.get('ion-button#reset').click();

      cy.get('ion-checkbox').should('have.prop', 'checked').and('eq', false);
      cy.get('ion-toggle').should('have.prop', 'checked').and('eq', false);
      cy.get('ion-input').should('have.prop', 'value').and('eq', '');
      cy.get('ion-input-otp').should('have.prop', 'value').and('eq', '');
      cy.get('ion-range').should('have.prop', 'value').and('deep.eq', { lower: 30, upper: 70 });
      cy.get('ion-textarea').should('have.prop', 'value').and('eq', '');
      cy.get('ion-searchbar').should('have.prop', 'value').and('eq', '');
      cy.get('ion-datetime').should('have.prop', 'value').and('eq', '');
      cy.get('ion-radio-group').should('have.prop', 'value').and('eq', 'red');
      cy.get('ion-segment').should('have.prop', 'value').and('eq', 'dogs');
      cy.get('ion-select').should('have.prop', 'value').and('eq', 'apples');
    });

    it('should reflect props when component has a default value', () => {
      // Disable inputs
      cy.get('ion-button#disable').click();

      // Disabled prop
      cy.get('ion-input').should('have.attr', 'disabled');
      cy.get('ion-input-otp').should('have.attr', 'disabled');
      cy.get('ion-textarea').should('have.attr', 'disabled');

      // Reset disabled state and set readonly state
      cy.get('ion-button#disable').click();
      cy.get('ion-button#readonly').click();

      // Readonly prop
      cy.get('ion-input').should('have.attr', 'readonly');
      cy.get('ion-input-otp').should('have.attr', 'readonly');
      cy.get('ion-textarea').should('have.attr', 'readonly');
    });
  });

  describe('updating text input refs', () => {
    it('typing into input should update ref', () => {
      cy.get('ion-input').shadow().find('input').type('Hello Input', { scrollBehavior: false });

      cy.get('#input-ref').should('have.text', 'Hello Input');
    });

    it('typing into input-otp should update ref', () => {
      cy.get('ion-input-otp').shadow().find('input').eq(0).focus();
      cy.get('ion-input-otp').shadow().find('input').eq(0).type('1', { scrollBehavior: false });
      cy.get('ion-input-otp').shadow().find('input').eq(1).type('2', { scrollBehavior: false });
      cy.get('ion-input-otp').shadow().find('input').eq(2).type('3', { scrollBehavior: false });
      cy.get('ion-input-otp').shadow().find('input').eq(3).type('4', { scrollBehavior: false });

      cy.get('#input-otp-ref').should('have.text', '1234');
    });

    it('typing into searchbar should update ref', () => {
      cy.get('ion-searchbar').shadow().find('input').type('Hello Searchbar', { scrollBehavior: false });

      cy.get('#searchbar-ref').should('have.text', 'Hello Searchbar');
    });

    it('typing into textarea should update ref', () => {
      cy.get('ion-textarea').shadow().find('textarea').type('Hello Textarea', { scrollBehavior: false });

      cy.get('#textarea-ref').should('have.text', 'Hello Textarea');
    });
  });

  describe('validation', () => {
    it('should show invalid state for required inputs when empty and touched', () => {
      // Use cy.focused().blur() instead of directly targeting the component or
      // its native element because:
      // React 17/18 moves focus to the ion-input/ion-textarea component
      // React 19 moves focus to the native input/textarea element
      // cy.focused() adapts to whichever element is actually focused
      cy.get('ion-input').shadow().find('input').focus();
      cy.focused().blur();
      cy.get('ion-input').should('have.class', 'ion-invalid');

      cy.get('ion-textarea').shadow().find('textarea').focus();
      cy.focused().blur();
      cy.get('ion-textarea').should('have.class', 'ion-invalid');
    });

    it('should show valid state for required inputs when filled', () => {
      cy.get('ion-input').shadow().find('input').type('Test value', { scrollBehavior: false });
      cy.get('ion-input').should('have.class', 'ion-valid');

      cy.get('ion-textarea').shadow().find('textarea').type('Test value', { scrollBehavior: false });
      cy.get('ion-textarea').should('have.class', 'ion-valid');
    });
  });
})
