import { canReceiveFocus, getElementToFocus, getInnerFocusable } from '../focus-trap';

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
