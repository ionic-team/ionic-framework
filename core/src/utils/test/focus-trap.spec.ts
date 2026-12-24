import {
  canReceiveFocus,
  focusFirstDescendant,
  focusLastDescendant,
  getElementToFocus,
  getInnerFocusable,
} from '../focus-trap';

const createHost = (shadowHtml?: string) => {
  const host = document.createElement('div');
  if (shadowHtml !== undefined) {
    host.attachShadow({ mode: 'open' }).innerHTML = shadowHtml;
  }

  return host;
};

describe('getInnerFocusable', () => {
  it('should return null for a host without a shadow root', () => {
    expect(getInnerFocusable(createHost())).toBeNull();
  });

  it('should return a link when it is the only focusable element', () => {
    const host = createHost('<a href="#">Link</a>');

    expect(getInnerFocusable(host)).toBe(host.shadowRoot!.querySelector('a'));
  });

  it('should prefer a focusable element over a link rendered before it', () => {
    const host = createHost('<a href="#">Link</a><button>Button</button>');

    expect(getInnerFocusable(host)).toBe(host.shadowRoot!.querySelector('button'));
  });

  it('should ignore a link with a negative tabindex', () => {
    const host = createHost('<a href="#" tabindex="-1">Link</a>');

    expect(getInnerFocusable(host)).toBeNull();
  });
});

describe('getElementToFocus', () => {
  it('should return a host with a tabindex instead of its hidden input', () => {
    const host = createHost('<input type="checkbox" />');
    host.setAttribute('tabindex', '0');

    expect(getElementToFocus(host)).toBe(host);
  });

  it('should return the focusable element in the shadow root of a host with a negative tabindex', () => {
    const host = createHost('<div tabindex="0"></div>');
    host.setAttribute('tabindex', '-1');

    expect(getElementToFocus(host)).toBe(host.shadowRoot!.querySelector('div'));
  });

  it('should return the focusable element in the shadow root of a host without a tabindex', () => {
    const host = createHost('<a href="#">Link</a>');

    expect(getElementToFocus(host)).toBe(host.shadowRoot!.querySelector('a'));
  });

  it('should return the host when nothing in its shadow root can take focus', () => {
    const host = createHost('<span>Label</span>');

    expect(getElementToFocus(host)).toBe(host);
  });
});

describe('canReceiveFocus', () => {
  it('should keep an element without a shadow root', () => {
    expect(canReceiveFocus(createHost())).toBe(true);
  });

  it('should keep a shadow host with a tabindex', () => {
    const host = createHost('<span>Label</span>');
    host.setAttribute('tabindex', '0');

    expect(canReceiveFocus(host)).toBe(true);
  });

  it('should skip a shadow host with nothing focusable in it', () => {
    expect(canReceiveFocus(createHost('<span>Label</span>'))).toBe(false);
  });
});

describe('focusFirstDescendant and focusLastDescendant', () => {
  /**
   * Builds a container with three buttons. The first and last are not
   * rendered, like the contents of a closed inline modal or a collapsed
   * accordion, so only the middle one can take focus.
   */
  const createContainer = () => {
    const container = document.createElement('div');
    const buttons = ['hidden-first', 'rendered', 'hidden-last'].map((id) => {
      const button = document.createElement('button');
      button.id = id;
      button.focus = jest.fn();
      container.appendChild(button);
      return button;
    });

    // The test DOM has no checkVisibility(), so the middle button stays rendered through the fallback.
    buttons[0].checkVisibility = () => false;
    buttons[2].checkVisibility = () => false;

    return { container, buttons };
  };

  it('should focus the first rendered descendant', () => {
    const { container, buttons } = createContainer();

    focusFirstDescendant(container);

    expect(buttons[0].focus).not.toHaveBeenCalled();
    expect(buttons[1].focus).toHaveBeenCalled();
  });

  it('should focus the last rendered descendant', () => {
    const { container, buttons } = createContainer();

    focusLastDescendant(container);

    expect(buttons[2].focus).not.toHaveBeenCalled();
    expect(buttons[1].focus).toHaveBeenCalled();
  });

  it('should focus the fallback when no descendant is rendered', () => {
    const container = document.createElement('div');
    const fallback = document.createElement('div');
    fallback.focus = jest.fn();
    const button = document.createElement('button');
    button.focus = jest.fn();
    button.checkVisibility = () => false;
    container.appendChild(button);

    focusFirstDescendant(container, fallback);
    focusLastDescendant(container, fallback);

    expect(button.focus).not.toHaveBeenCalled();
    expect(fallback.focus).toHaveBeenCalledTimes(2);
  });

  it('should keep a descendant when checkVisibility is not supported', () => {
    const container = document.createElement('div');
    const button = document.createElement('button');
    button.focus = jest.fn();
    container.appendChild(button);
    expect(button.checkVisibility).toBeUndefined();

    focusFirstDescendant(container);

    expect(button.focus).toHaveBeenCalled();
  });
});
